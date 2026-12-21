
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
  getDatabase,
  ref,
  push,
  set,
  onValue,
  update
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js";

/* =====================================
   AMANX TOPUP - FIREBASE CONFIGURATION
===================================== */

const firebaseConfig = {
  apiKey: "AIzaSyDsV-mDsLmotLBV3gWNolWWrpvFoN9u1yM",
  authDomain: "amanx-topup.firebaseapp.com",
  databaseURL: "https://amanx-topup-default-rtdb.firebaseio.com",
  projectId: "amanx-topup",
  storageBucket: "amanx-topup.firebasestorage.app",
  messagingSenderId: "85312141367",
  appId: "1:85312141367:web:a09a24498003c8cdd267b2",
  measurementId: "G-5ZZY1YY8R7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const SELLER_WHATSAPP = "9779761622395";

// Your Firebase admin UID
const ADMIN_UID = "y38gzLsjMcV3NCRpJFGsn1CFR0r2";

/* =====================================
   PACKAGES
===================================== */

const packages = [
  {name:"115 Diamonds",price:"NPR 125",type:"Diamond"},
  {name:"240 Diamonds",price:"NPR 270",type:"Diamond"},
  {name:"355 Diamonds",price:"NPR 500",type:"Diamond"},
  {name:"610 Diamonds",price:"NPR 580",type:"Diamond"},
  {name:"850 Diamonds",price:"NPR 790",type:"Diamond"},
  {name:"1090 Diamonds",price:"NPR 1050",type:"Diamond"},
  {name:"1240 Diamonds",price:"NPR 1200",type:"Diamond"},
  {name:"1850 Diamonds",price:"NPR 1700",type:"Diamond"},
  {name:"Weekly Membership",price:"NPR 250",type:"Membership"},
  {name:"Monthly Membership",price:"NPR 1230",type:"Membership"}
];

const $ = id => document.getElementById(id);

/* =====================================
   PACKAGE DISPLAY
===================================== */

const grid = $("packageGrid");
const select = $("bundle");

grid.innerHTML = "";
select.innerHTML = '<option value="">Choose package</option>';

packages.forEach(item => {
  const card = document.createElement("article");
  card.className = "package";

  card.innerHTML = `
    <div style="color:#c18aff;font-size:25px">◆</div>
    <h3>${item.name}</h3>
    <p>${item.type === "Membership"
      ? "Free Fire Membership Top-Up"
      : "Free Fire Diamond Top-Up"}</p>
    <strong>${item.price}</strong>
    <button type="button">Select package</button>
  `;

  card.querySelector("button").addEventListener("click", () => {
    select.value = item.name;
    $("order").scrollIntoView({behavior:"smooth"});
  });

  grid.appendChild(card);

  const option = document.createElement("option");
  option.value = item.name;
  option.textContent = `${item.name} — ${item.price}`;
  select.appendChild(option);
});

/* =====================================
   HELPERS
===================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#039;"
  })[char]);
}

function showMessage(element, message, error = false) {
  if (!element) return;
  element.textContent = message;
  element.style.color = error ? "#ff7777" : "#65ff91";
}

function formatDate(timestamp) {
  return timestamp
    ? new Date(timestamp).toLocaleString("en-NP", {
        dateStyle:"medium",
        timeStyle:"short"
      })
    : "Unknown";
}

/* =====================================
   CUSTOMER ORDER HISTORY
===================================== */

let currentUser = null;
let customerOrdersStarted = false;

function loadCustomerOrders(uid) {
  if (customerOrdersStarted) return;
  customerOrdersStarted = true;

  const container = $("customerOrders");
  const ordersRef = ref(db, `orders/${uid}`);

  onValue(ordersRef, snapshot => {
    container.innerHTML = "";

    if (!snapshot.exists()) {
      container.innerHTML =
        '<p class="hint">No orders found yet.</p>';
      return;
    }

    const orders = Object.entries(snapshot.val())
      .map(([id, order]) => ({id, ...order}))
      .sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));

    orders.forEach(order => {
      const status = order.status === "completed"
        ? "completed"
        : "pending";

      const card = document.createElement("article");
      card.className = "package order-card";

      card.innerHTML = `
        <h3>Order #${escapeHTML(order.orderId || order.id)}</h3>
        <p><strong>Package:</strong> ${escapeHTML(order.bundle)}</p>
        <p><strong>Price:</strong> ${escapeHTML(order.price)}</p>
        <p><strong>Player ID:</strong> ${escapeHTML(order.playerId)}</p>
        <p><strong>Payment:</strong> ${escapeHTML(order.payment)}</p>
        <p><strong>Date:</strong> ${escapeHTML(formatDate(order.createdAt))}</p>
        <p>
          <strong>Status:</strong>
          <span class="order-status ${status}">
            ${status === "completed" ? "Completed" : "Pending"}
          </span>
        </p>
      `;

      container.appendChild(card);
    });
  }, error => {
    container.textContent = "Unable to load orders: " + error.message;
  });
}

/* =====================================
   FIREBASE AUTHENTICATION
===================================== */

onAuthStateChanged(auth, async user => {
  currentUser = user;

  if (!user) {
    customerOrdersStarted = false;

    try {
      await signInAnonymously(auth);
    } catch (error) {
      showMessage(
        $("result"),
        "Customer login error: " + error.message,
        true
      );
    }
    return;
  }

  if (user.uid === ADMIN_UID) {
    $("adminLoginBox").hidden = true;
    $("adminDashboard").hidden = false;
    loadAdminOrders();
  } else {
    $("adminLoginBox").hidden = false;
    $("adminDashboard").hidden = true;

    if (user.isAnonymous) {
      loadCustomerOrders(user.uid);
    }
  }
});

/* =====================================
   CUSTOMER ORDER SUBMISSION
===================================== */

$("orderForm").addEventListener("submit", async event => {
  event.preventDefault();

  const result = $("result");
  const submitButton = event.submitter;

  const playerId = $("playerId").value.trim();
  const playerName = $("playerName").value.trim() || "Not provided";
  const bundle = select.value;
  const contact = $("contact").value.trim();
  const payment = $("payment").value;

  const chosen = packages.find(p => p.name === bundle);

  if (!chosen) {
    showMessage(result, "Please select a valid package.", true);
    return;
  }

  if (!currentUser || !currentUser.isAnonymous) {
    showMessage(result, "Customer login is not ready. Refresh and try again.", true);
    return;
  }

  submitButton.disabled = true;
  showMessage(result, "Saving your order...");

  try {
    const uid = currentUser.uid;
    const ordersRef = ref(db, `orders/${uid}`);
    const newOrderRef = push(ordersRef);

    const order = {
      orderId: newOrderRef.key,
      playerId,
      playerName,
      bundle,
      price: chosen.price,
      type: chosen.type,
      contact,
      payment,
      status: "pending",
      createdAt: Date.now()
    };

    await set(newOrderRef, order);

    const message = [
      "AMANX TOPUP ORDER",
      `Order ID: ${order.orderId}`,
      "Game: Free Fire",
      `Player ID: ${playerId}`,
      `In-game Name: ${playerName}`,
      `Package: ${bundle}`,
      `Price: ${chosen.price}`,
      `Contact: ${contact}`,
      `Payment: ${payment}`,
      "Status: Pending",
      "Please confirm my order."
    ].join("\n");

    const url = `https://wa.me/${SELLER_WHATSAPP}?text=${encodeURIComponent(message)}`;

    showMessage(result, "Order saved! Opening WhatsApp...");

    $("orderForm").reset();

    $("order-history").scrollIntoView({behavior:"smooth"});

    window.open(url, "_blank", "noopener,noreferrer");

  } catch (error) {
    showMessage(result, "Order saving failed: " + error.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

/* =====================================
   ADMIN LOGIN
===================================== */

$("adminLoginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const email = $("adminEmail").value.trim();
  const password = $("adminPassword").value;
  const message = $("adminMessage");

  const button = event.submitter;
  button.disabled = true;

  showMessage(message, "Checking admin account...");

  try {
    const credential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    if (credential.user.uid !== ADMIN_UID) {
      await signOut(auth);
      throw new Error("This account is not authorized as administrator.");
    }

    showMessage(message, "Admin login successful!");

  } catch (error) {
    showMessage(message, error.message, true);
  } finally {
    button.disabled = false;
  }
});

/* =====================================
   ADMIN ORDER DASHBOARD
===================================== */

let adminListenerStarted = false;

function loadAdminOrders() {
  if (adminListenerStarted) return;
  adminListenerStarted = true;

  const container = $("allOrders");

  onValue(ref(db, "orders"), snapshot => {
    container.innerHTML = "";

    if (!snapshot.exists()) {
      container.innerHTML = '<p class="hint">No customer orders yet.</p>';
      return;
    }

    const allOrders = [];

    Object.entries(snapshot.val()).forEach(([uid, userOrders]) => {
      Object.entries(userOrders || {}).forEach(([id, order]) => {
        allOrders.push({uid, id, ...order});
      });
    });

    allOrders.sort((a,b) =>
      (b.createdAt || 0) - (a.createdAt || 0)
    );

    allOrders.forEach(order => {
      const status = order.status === "completed"
        ? "completed"
        : "pending";

      const card = document.createElement("article");
      card.className = "package order-card";

      card.innerHTML = `
        <h3>Order #${escapeHTML(order.orderId || order.id)}</h3>
        <p><strong>Player ID:</strong> ${escapeHTML(order.playerId)}</p>
        <p><strong>Player Name:</strong> ${escapeHTML(order.playerName)}</p>
        <p><strong>Package:</strong> ${escapeHTML(order.bundle)}</p>
        <p><strong>Price:</strong> ${escapeHTML(order.price)}</p>
        <p><strong>Contact:</strong> ${escapeHTML(order.contact)}</p>
        <p><strong>Payment:</strong> ${escapeHTML(order.payment)}</p>
        <p><strong>Date:</strong> ${escapeHTML(formatDate(order.createdAt))}</p>
        <p>
          <strong>Status:</strong>
          <span class="order-status ${status}">
            ${status === "completed" ? "Completed" : "Pending"}
          </span>
        </p>
        <button type="button" class="btn status-button">
          Mark as ${status === "completed" ? "Pending" : "Completed"}
        </button>
      `;

      card.querySelector(".status-button").addEventListener("click", async buttonEvent => {
        const button = buttonEvent.currentTarget;
        button.disabled = true;

        const newStatus = status === "completed"
          ? "pending"
          : "completed";

        try {
          await update(
            ref(db, `orders/${order.uid}/${order.id}`),
            {status:newStatus}
          );
        } catch (error) {
          alert("Could not update order: " + error.message);
        } finally {
          button.disabled = false;
        }
      });

      container.appendChild(card);
    });

  }, error => {
    container.textContent = "Admin error: " + error.message;
  });
}

/* =====================================
   ADMIN LOGOUT
===================================== */

$("adminLogout").addEventListener("click", async () => {
  try {
    await signOut(auth);
    $("adminLoginForm").reset();
  } catch (error) {
    alert("Logout failed: " + error.message);
  }
});

/* =====================================
   FOOTER YEAR
===================================== */

$("year").textContent = new Date().getFullYear();
