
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
const ADMIN_UID = "y38gzLsjMcV3NCRpJFGsn1CFR0r2";

/* =====================================
   PACKAGES
===================================== */

const packages = [
  { name: "115 Diamonds", price: "NPR 125", type: "Diamond" },
  { name: "240 Diamonds", price: "NPR 270", type: "Diamond" },
  { name: "355 Diamonds", price: "NPR 500", type: "Diamond" },
  { name: "610 Diamonds", price: "NPR 580", type: "Diamond" },
  { name: "850 Diamonds", price: "NPR 790", type: "Diamond" },
  { name: "1090 Diamonds", price: "NPR 1050", type: "Diamond" },
  { name: "1240 Diamonds", price: "NPR 1200", type: "Diamond" },
  { name: "1850 Diamonds", price: "NPR 1700", type: "Diamond" },
  { name: "Weekly Membership", price: "NPR 250", type: "Membership" },
  { name: "Monthly Membership", price: "NPR 1230", type: "Membership" }
];

const $ = id => document.getElementById(id);

/* =====================================
   PACKAGE DISPLAY
===================================== */

const grid = $("packageGrid");
const select = $("bundle");

if (grid && select) {
  grid.innerHTML = "";
  select.innerHTML = '<option value="">Choose package</option>';

  packages.forEach(item => {
    const card = document.createElement("article");
    card.className = "package";

    card.innerHTML = `
      <div style="color:#ffd700;font-size:25px">◆</div>
      <h3>${item.name}</h3>
      <p>Free Fire ${item.type} Top-Up</p>
      <strong>${item.price}</strong>
      <button type="button" class="btn">Select Package</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      select.value = item.name;
      $("order")?.scrollIntoView({ behavior: "smooth" });
    });

    grid.appendChild(card);

    const option = document.createElement("option");
    option.value = item.name;
    option.textContent = `${item.name} — ${item.price}`;

    select.appendChild(option);
  });
}

/* =====================================
   HELPER FUNCTIONS
===================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showMessage(element, message, error = false) {
  if (!element) return;

  element.textContent = message;
  element.style.color = error ? "#ff7777" : "#65ff91";
}

function formatDate(timestamp) {
  if (!timestamp) return "Unknown";

  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleString("en-NP", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function unsubscribe(listener) {
  if (typeof listener === "function") {
    listener();
  }
}

/* =====================================
   AUTHENTICATION STATE
===================================== */

let currentUser = null;
let anonymousSignInInProgress = false;

let customerOrdersUnsubscribe = null;
let adminOrdersUnsubscribe = null;

let customerOrdersUid = null;

/* =====================================
   CUSTOMER ORDER HISTORY
===================================== */

function stopCustomerOrders() {
  unsubscribe(customerOrdersUnsubscribe);

  customerOrdersUnsubscribe = null;
  customerOrdersUid = null;
}

function loadCustomerOrders(uid) {
  if (!uid || customerOrdersUid === uid) return;

  stopCustomerOrders();

  customerOrdersUid = uid;

  const container = $("customerOrders");

  if (!container) return;

  container.innerHTML = '<p class="hint">Loading your orders...</p>';

  const ordersRef = ref(db, `orders/${uid}`);

  customerOrdersUnsubscribe = onValue(
    ordersRef,

    snapshot => {
      container.innerHTML = "";

      if (!snapshot.exists()) {
        container.innerHTML =
          '<p class="hint">No orders found yet.</p>';
        return;
      }

      const orders = Object.entries(snapshot.val())
        .map(([id, order]) => ({ id, ...order }))
        .sort((a, b) =>
          (b.createdAt || 0) - (a.createdAt || 0)
        );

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
    },

    error => {
      container.textContent =
        "Unable to load orders: " + error.message;
    }
  );
}

/* =====================================
   ADMIN ORDER DASHBOARD
===================================== */

function stopAdminOrders() {
  unsubscribe(adminOrdersUnsubscribe);
  adminOrdersUnsubscribe = null;
}

function loadAdminOrders() {
  if (adminOrdersUnsubscribe) return;

  const container = $("allOrders");

  if (!container) return;

  container.innerHTML = '<p class="hint">Loading orders...</p>';

  adminOrdersUnsubscribe = onValue(
    ref(db, "orders"),

    snapshot => {
      container.innerHTML = "";

      if (!snapshot.exists()) {
        container.innerHTML =
          '<p class="hint">No customer orders yet.</p>';
        return;
      }

      const allOrders = [];

      Object.entries(snapshot.val()).forEach(([uid, userOrders]) => {
        Object.entries(userOrders || {}).forEach(([id, order]) => {
          allOrders.push({ uid, id, ...order });
        });
      });

      allOrders.sort((a, b) =>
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

        const button = card.querySelector(".status-button");

        button.addEventListener("click", async () => {
          if (!currentUser || currentUser.uid !== ADMIN_UID) {
            alert("Administrator access required.");
            return;
          }

          button.disabled = true;

          const newStatus = status === "completed"
            ? "pending"
            : "completed";

          button.textContent = "Updating...";

          try {
            await update(
              ref(db, `orders/${order.uid}/${order.id}`),
              { status: newStatus }
            );

          } catch (error) {
            alert("Could not update order: " + error.message);
            button.disabled = false;
            button.textContent =
              `Mark as ${status === "completed" ? "Pending" : "Completed"}`;
          }
        });

        container.appendChild(card);
      });
    },

    error => {
      container.textContent =
        "Admin error: " + error.message;
    }
  );
}

/* =====================================
   FIREBASE AUTHENTICATION
===================================== */

onAuthStateChanged(auth, async user => {
  currentUser = user;

  if (!user) {
    stopCustomerOrders();
    stopAdminOrders();

    if ($("adminDashboard")) {
      $("adminDashboard").hidden = true;
    }

    if (anonymousSignInInProgress) return;

    anonymousSignInInProgress = true;

    try {
      await signInAnonymously(auth);

    } catch (error) {
      showMessage(
        $("result"),
        "Customer login error: " + error.message,
        true
      );

    } finally {
      anonymousSignInInProgress = false;
    }

    return;
  }

  if (user.uid === ADMIN_UID) {
    stopCustomerOrders();

    $("adminLoginBox").hidden = true;
    $("adminDashboard").hidden = false;

    loadAdminOrders();

  } else {
    stopAdminOrders();

    $("adminLoginBox").hidden = false;
    $("adminDashboard").hidden = true;

    if (user.isAnonymous) {
      loadCustomerOrders(user.uid);
    } else {
      stopCustomerOrders();
    }
  }
});

/* =====================================
   CUSTOMER ORDER SUBMISSION
===================================== */

$("orderForm").addEventListener("submit", async event => {
  event.preventDefault();

  const form = event.currentTarget;
  const result = $("result");
  const submitButton =
    event.submitter || form.querySelector('button[type="submit"]');

  const playerId = $("playerId").value.trim();
  const playerName =
    $("playerName").value.trim() || "Not provided";

  const bundle = select.value;
  const contact = $("contact").value.trim();
  const payment = $("payment").value;

  const chosen = packages.find(item => item.name === bundle);

  if (!chosen) {
    showMessage(result, "Please select a valid package.", true);
    return;
  }

  if (!currentUser || !currentUser.isAnonymous) {
    showMessage(
      result,
      "Customer login is not ready. Please refresh and try again.",
      true
    );
    return;
  }

  if (!navigator.onLine) {
    showMessage(
      result,
      "No internet connection. Please check your internet.",
      true
    );
    return;
  }

  if (submitButton.disabled) return;

  // Open the tab directly during the click to reduce popup blocking.
  const whatsappWindow = window.open("about:blank", "_blank");

  if (whatsappWindow) {
    whatsappWindow.opener = null;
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

    const url =
      `https://wa.me/${SELLER_WHATSAPP}?text=${encodeURIComponent(message)}`;

    showMessage(result, "Order saved successfully!");

    form.reset();

    $("order-history").scrollIntoView({
      behavior: "smooth"
    });

    if (whatsappWindow) {
      whatsappWindow.location.href = url;
    } else {
      showMessage(
        result,
        "Order saved! Click the WhatsApp link below to continue."
      );

      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "btn";
      link.textContent = "Continue to WhatsApp";

      result.appendChild(document.createElement("br"));
      result.appendChild(link);
    }

  } catch (error) {
    if (whatsappWindow) {
      whatsappWindow.close();
    }

    showMessage(
      result,
      "Order saving failed: " + error.message,
      true
    );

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

  const button =
    event.submitter || event.currentTarget.querySelector('button[type="submit"]');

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

      throw new Error(
        "This account is not authorized as administrator."
      );
    }

    showMessage(message, "Admin login successful!");

  } catch (error) {
    showMessage(message, error.message, true);

  } finally {
    button.disabled = false;
  }
});

/* =====================================
   ADMIN LOGOUT
===================================== */

$("adminLogout").addEventListener("click", async () => {
  try {
    stopAdminOrders();

    await signOut(auth);

    $("adminLoginForm").reset();

    showMessage(
      $("adminMessage"),
      "You have logged out successfully."
    );

  } catch (error) {
    showMessage(
      $("adminMessage"),
      "Logout failed: " + error.message,
      true
    );
  }
});

/* =====================================
   FOOTER YEAR
===================================== */

$("year").textContent = new Date().getFullYear();
