// IMPORTANT: Replace these example prices with your actual selling prices.
const packages = [
  {name:"100 Diamonds",price:"NPR 150"},
  {name:"310 Diamonds",price:"NPR 430"},
  {name:"520 Diamonds",price:"NPR 700"},
  {name:"1060 Diamonds",price:"NPR 1,400"}
];
// Add your WhatsApp number with country code, digits only (Nepal example: 97798XXXXXXXX).
// Replace this placeholder before publishing. Orders will not send until you do.
const SELLER_WHATSAPP = "9779761622395";

const grid = document.getElementById("packageGrid");
const select = document.getElementById("bundle");
packages.forEach((item) => {
  const card = document.createElement("article");
  card.className = "package";
  card.innerHTML = `<div style="color:#c18aff;font-size:25px">◆</div><h3>${item.name}</h3><p>Free Fire diamond bundle</p><strong>${item.price}</strong><button type="button">Select package</button>`;
  card.querySelector("button").addEventListener("click", () => {
    select.value = item.name;
    document.getElementById("order").scrollIntoView({behavior:"smooth"});
  });
  grid.appendChild(card);
  const option = document.createElement("option");
  option.value = item.name;
  option.textContent = `${item.name} — ${item.price}`;
  select.appendChild(option);
});
document.getElementById("orderForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const playerId = document.getElementById("playerId").value.trim();
  const playerName = document.getElementById("playerName").value.trim() || "Not provided";
  const bundle = select.value;
  const contact = document.getElementById("contact").value.trim();
  const payment = document.getElementById("payment").value;
  const chosen = packages.find(p => p.name === bundle);
  if (!chosen) return;
  const message = `AmanX TopUp order%0AGame: Free Fire%0APlayer ID: ${encodeURIComponent(playerId)}%0AIn-game name: ${encodeURIComponent(playerName)}%0APackage: ${encodeURIComponent(bundle)}%0APrice shown: ${encodeURIComponent(chosen.price)}%0ACustomer contact: ${encodeURIComponent(contact)}%0APayment method: ${encodeURIComponent(payment)}%0APlease confirm availability and payment instructions.`;
  if (SELLER_WHATSAPP === "9779761622395") {
    document.getElementById("result").textContent = "Website demo is working. Before using orders, edit script.js and replace SELLER_WHATSAPP with your own WhatsApp number (977 followed by your number).";
    return;
  }
  window.open(`https://wa.me/${SELLER_WHATSAPP}?text=${message}`, "_blank", "noopener");
});
document.getElementById("year")?.append(new Date().getFullYear());
