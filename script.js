
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import {
  getAuth,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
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
   AMANX TOPUP - FIREBASE CONFIG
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

const isAdminPage =
  window.location.pathname.toLowerCase().endsWith("/admin.html");
const $ = id => document.getElementById(id);

/* =====================================
   PACKAGES
===================================== */

const packages = [
  { name: "115 Diamonds", price: "NPR 125", type: "Diamond" },
  { name: "240 Diamonds", price: "NPR 270", type: "Diamond" },
  { name: "355 Diamonds", price: "NPR 365", type: "Diamond" },
  { name: "610 Diamonds", price: "NPR 580", type: "Diamond" },
  { name: "850 Diamonds", price: "NPR 790", type: "Diamond" },
  { name: "1090 Diamonds", price: "NPR 1050", type: "Diamond" },
  { name: "1240 Diamonds", price: "NPR 1200", type: "Diamond" },
  { name: "1850 Diamonds", price: "NPR 1700", type: "Diamond" },
  { name: "2530 Diamonds", price: "NPR 2250", type: "Diamond" },
  { name: "5060 Diamonds", price: "NPR 4500", type: "Diamond" },
  { name: "Weekly Membership", price: "NPR 250", type: "Membership" },
  { name: "Monthly Membership", price: "NPR 1150", type: "Membership" }
];

/* =====================================
   HELPERS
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

function stopListener(listener) {
  if (typeof listener === "function") listener();
}

/* =====================================
   CUSTOMER PACKAGE DISPLAY
===================================== */

function loadPackages() {
  const grid = $("packageGrid");
  const select = $("bundle");

  if (!grid || !select) return;

  grid.innerHTML = "";
  select.innerHTML = '<option value="">Choose package</option>';

  packages.forEach(item => {
    const card = document.createElement("article");
    card.className = "package";

    card.innerHTML = `
     <div class="package-diamond-icon">
  <svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true">
    <path d="M16 7h32l12 16-28 35L4 23z" fill="#39bfff"/>
    <path d="M16 7l-12 16h18z" fill="#a8eaff"/>
    <path d="M48 7l12 16H42z" fill="#1688e8"/>
    <path d="M22 23h20L32 58z" fill="#0875d1"/>
    <path d="M16 7h32l-6 16H22z" fill="#62d5ff"/>
  </svg>
</div>
      <h3>${escapeHTML(item.name)}</h3>
      <p>Free Fire ${escapeHTML(item.type)} Top-Up</p>
      <strong>${escapeHTML(item.price)}</strong>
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
   AUTH STATE
===================================== */

let currentUser = null;
let anonymousSignInInProgress = false;
let customerListener = null;
let adminListener = null;
let customerListenerUid = null;

function stopCustomerOrders() {
  stopListener(customerListener);
  customerListener = null;
  customerListenerUid = null;
}

function stopAdminOrders() {
  stopListener(adminListener);
  adminListener = null;
}

/* =====================================
   CUSTOMER ORDER HISTORY
===================================== */


function loadCustomerOrders(uid) {
  const container = $("customerOrders");

  if (!container || !uid || customerListenerUid === uid) return;

  stopCustomerOrders();
  customerListenerUid = uid;

  container.innerHTML = '<p class="hint">Loading your orders...</p>';

  customerListener = onValue(
    ref(db, `orders/${uid}`),

    snapshot => {
      container.innerHTML = "";

      if (!snapshot.exists()) {
        container.innerHTML =
          '<p class="hint">No orders found yet.</p>';
        return;
      }

      const orders = Object.entries(snapshot.val())
        .map(([id, order]) => ({ id, ...order }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      const table = document.createElement("div");
      table.className = "customer-orders-table-wrap";

      table.innerHTML = `
        <table class="customer-orders-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Date</th>
              <th>Status</th>
              <th>Total</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
      `;

      const tbody = table.querySelector("tbody");

      orders.forEach(order => {
        const completed = order.status === "completed";
        const status = order.status || "pending";

        const row = document.createElement("tr");

        row.innerHTML = `
          <td>#${escapeHTML(order.orderId || order.id)}</td>
          <td>${escapeHTML(formatDate(order.createdAt))}</td>
          <td>
            <span class="order-status ${completed ? "completed" : "pending"}">
              ${escapeHTML(status.charAt(0).toUpperCase() + status.slice(1))}
            </span>
          </td>
          <td>${escapeHTML(order.price || "N/A")}</td>
          <td>
            <button type="button" class="btn view-order-btn">
              View
            </button>
          </td>
        `;

        const details = document.createElement("tr");
        details.className = "customer-order-details-row";
        details.hidden = true;

        details.innerHTML = `
          <td colspan="5">
            <div class="customer-order-details">
              <h3>Order Details</h3>
              <p><strong>Order ID:</strong> ${escapeHTML(order.orderId || order.id)}</p>
              <p><strong>Order Date:</strong> ${escapeHTML(formatDate(order.createdAt))}</p>
              <p><strong>Player ID:</strong> ${escapeHTML(order.playerId)}</p>
              <p><strong>Player Name:</strong> ${escapeHTML(order.playerName)}</p>
              <p><strong>Package:</strong> ${escapeHTML(order.bundle)}</p>
              <p><strong>Package Type:</strong> ${escapeHTML(order.type)}</p>
              <p><strong>Contact:</strong> ${escapeHTML(order.contact)}</p>
              <p><strong>Payment Method:</strong> ${escapeHTML(order.payment)}</p>
              <p><strong>Total:</strong> ${escapeHTML(order.price)}</p>
              <p><strong>Status:</strong> ${escapeHTML(status)}</p>
            </div>
          </td>
        `;

        row.querySelector(".view-order-btn").addEventListener("click", event => {
          details.hidden = !details.hidden;
          event.currentTarget.textContent = details.hidden ? "View" : "Close";
        });

        tbody.appendChild(row);
        tbody.appendChild(details);
      });

      container.appendChild(table);
    },

    error => {
      container.textContent = "Unable to load orders: " + error.message;
    }
  );
}


/* =====================================
   ADMIN ORDER DASHBOARD
===================================== */

function loadAdminOrders() {
  const container = $("allOrders");

  if (!container || adminListener) return;

  container.innerHTML = '<p class="hint">Loading orders...</p>';

  adminListener = onValue(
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

      allOrders.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

      allOrders.forEach(order => {
        const completed = order.status === "completed";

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
            <span class="order-status ${completed ? "completed" : "pending"}">
              ${completed ? "Completed" : "Pending"}
            </span>
          </p>
          <button type="button" class="btn status-button">
            Mark as ${completed ? "Pending" : "Completed"}
          </button>
        `;

        const button = card.querySelector(".status-button");

        button.addEventListener("click", async () => {
          if (currentUser?.uid !== ADMIN_UID) {
            alert("Administrator access required.");
            return;
          }

          button.disabled = true;
          button.textContent = "Updating...";

          try {
            await update(
              ref(db, `orders/${order.uid}/${order.id}`),
              { status: completed ? "pending" : "completed" }
            );
          } catch (error) {
            alert("Could not update order: " + error.message);
            button.disabled = false;
            button.textContent =
              `Mark as ${completed ? "Pending" : "Completed"}`;
          }
        });

        container.appendChild(card);
      });
    },

    error => {
      container.textContent = "Admin error: " + error.message;
    }
  );
}

/* =====================================
   AUTHENTICATION
===================================== */

onAuthStateChanged(auth, user => {
  currentUser = user;

  if (isAdminPage) {
    if (user?.uid === ADMIN_UID) {
      $("adminLoginBox").hidden = true;
      $("adminDashboard").hidden = false;
      loadAdminOrders();
    } else {
      stopAdminOrders();
      $("adminLoginBox").hidden = false;
      $("adminDashboard").hidden = true;
    }
    return;
  }

  stopAdminOrders();

  const signInButton = $("googleSignIn");
  const orderForm = $("orderForm");

  if (user && !user.isAnonymous) {
   if (signInButton) signInButton.hidden = true;
if ($("customerLogout")) $("customerLogout").hidden = false;
    if (orderForm) orderForm.hidden = false;
    loadCustomerOrders(user.uid);
  } else {
    stopCustomerOrders();

    if (signInButton) signInButton.hidden = false;
if ($("customerLogout")) $("customerLogout").hidden = true;
    if (orderForm) orderForm.hidden = true;

    const container = $("customerOrders");
    if (container) {
      container.innerHTML =
        '<p class="hint">Sign in with Google to view your orders.</p>';
    }
  }
});

/* =====================================
   CUSTOMER ORDER SUBMISSION
===================================== */

function setupOrderForm() {
  const form = $("orderForm");
  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const result = $("result");
    const submitButton = event.submitter ||
      form.querySelector('button[type="submit"]');

    const playerId = $("playerId").value.trim();
    const playerName = $("playerName").value.trim() || "Not provided";
    const bundle = $("bundle").value;
    const contact = $("contact").value.trim();
    const payment = $("payment").value;

    const chosen = packages.find(item => item.name === bundle);

    if (!chosen) {
      showMessage(result, "Please select a valid package.", true);
      return;
    }

    if (!currentUser || currentUser.isAnonymous) {
  showMessage(
    result,
    "Please sign in with Google before ordering.",
    true
  );
  return;
}
    if (!navigator.onLine) {
      showMessage(result, "Please check your internet connection.", true);
      return;
    }

    if (submitButton.disabled) return;

    const whatsappWindow = window.open("about:blank", "_blank");

    if (whatsappWindow) whatsappWindow.opener = null;

    submitButton.disabled = true;
    showMessage(result, "Saving your order...");

    try {
      const uid = currentUser.uid;
      const newOrderRef = push(ref(db, `orders/${uid}`));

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

      form.reset();

      showMessage(result, "Order saved successfully!");

      $("order-history")?.scrollIntoView({ behavior: "smooth" });

      if (whatsappWindow) {
        whatsappWindow.location.href = url;
      } else {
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
      if (whatsappWindow) whatsappWindow.close();

      showMessage(
        result,
        "Order saving failed: " + error.message,
        true
      );

    } finally {
      submitButton.disabled = false;
    }
  });
}

/* =====================================
   ADMIN LOGIN
===================================== */

function setupAdminLogin() {
  const form = $("adminLoginForm");
  if (!form) return;

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("adminEmail").value.trim();
    const password = $("adminPassword").value;
    const message = $("adminMessage");

    const button = event.submitter ||
      form.querySelector('button[type="submit"]');

    button.disabled = true;
    showMessage(message, "Checking administrator account...");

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
}

/* =====================================
   ADMIN LOGOUT
===================================== */

function setupAdminLogout() {
  const button = $("adminLogout");
  if (!button) return;

  button.addEventListener("click", async () => {
    button.disabled = true;
    stopAdminOrders();

    try {
      await signOut(auth);

      $("adminLoginForm")?.reset();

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
    } finally {
      button.disabled = false;
    }
  });
}

/* =====================================
   AUTOMATIC PAYMENT QR SCROLL
===================================== */

function setupPaymentAutoScroll() {
  const paymentSelect = $("payment");

  if (!paymentSelect) return;

  const paymentTargets = {
    "eSewa": $("esewaPayment"),
    "Khalti": $("khaltiPayment"),
    "Nabil Bank": $("nabilPayment")
  };

  paymentSelect.addEventListener("change", () => {
    const selectedCard = paymentTargets[paymentSelect.value];

    // Remove highlight from all payment QR cards.
    Object.values(paymentTargets).forEach(card => {
      card?.classList.remove("payment-selected");
    });

    if (!selectedCard) return;

    // Highlight the selected payment QR.
    selectedCard.classList.add("payment-selected");

    // Automatically scroll to the selected QR.
    selectedCard.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });
}

/* =====================================
   START THE CORRECT PAGE
===================================== */
/* =====================================
   GOOGLE CUSTOMER LOGIN
===================================== */

function setupGoogleLogin() {
  const button = $("googleSignIn");
  if (!button) return;

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Signing in...";

    try {
      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({
        prompt: "select_account"
      });

      await signInWithPopup(auth, provider);

    } catch (error) {
      showMessage(
        $("googleLoginMessage"),
        error.message,
        true
      );
    } finally {
      button.disabled = false;
      button.textContent = "Continue with Google";
    }
  });
}
/* CUSTOMER SIGN OUT */

function setupCustomerLogout() {
  const button = $("customerLogout");
  if (!button) return;

  button.addEventListener("click", async () => {
    button.disabled = true;

    try {
      await signOut(auth);
    } catch (error) {
      alert("Sign out failed: " + error.message);
    } finally {
      button.disabled = false;
    }
  });
}
if (isAdminPage) {
  setupAdminLogin();
  setupAdminLogout();
} else {
  loadPackages();
  setupGoogleLogin();
  setupCustomerLogout();
  setupOrderForm();
  setupPaymentAutoScroll();
}
if ($("year")) {
  $("year").textContent = new Date().getFullYear();
}
