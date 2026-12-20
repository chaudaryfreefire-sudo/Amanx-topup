const packages = [
  // DIAMOND TOP UP
  {name:"115 Diamonds",price:"NPR 125",type:"Diamond"},
  {name:"240 Diamonds",price:"NPR 270",type:"Diamond"},
  {name:"355 Diamonds",price:"NPR 500",type:"Diamond"},
  {name:"520 Diamonds",price:"NPR 700",type:"Diamond"},
  {name:"610 Diamonds",price:"NPR 580",type:"Diamond"},
  {name:"850 Diamonds",price:"NPR 790",type:"Diamond"},
  {name:"1090 Diamonds",price:"NPR 1050",type:"Diamond"},
  {name:"1240 Diamonds",price:"NPR 1200",type:"Diamond"},
  {name:"1850 Diamonds",price:"NPR 1700",type:"Diamond"},
  // MEMBERSHIP TOP UP
  {name:"Weekly Membership",price:"NPR 250",type:"Membership"},
  {name:"Monthly Membership",price:"NPR 1230",type:"Membership"}
];
const SELLER_WHATSAPP = "9779761622395";
const grid = document.getElementById("packageGrid");
const select = document.getElementById("bundle");
grid.innerHTML = "";
select.innerHTML = '<option value="">Choose package</option>';
packages.forEach((item) => {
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
    document.getElementById("order").scrollIntoView({
      behavior:"smooth"
    });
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
const message = [
    "AmanX TopUp Order",
    "Game: Free Fire",
    `Order type: ${chosen.type}`,
    `Player ID: ${playerId}`,
    `In-game name: ${playerName}`,
    `Package: ${bundle}`,
    `Price: ${chosen.price}`,
    `Customer contact: ${contact}`,
    `Payment: ${payment}`,
    "Please confirm availability and payment instructions."
  ].join("\n");
 const url = `https://wa.me/${SELLER_WHATSAPP}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank");
});

document.getElementById("year")?.append(new Date().getFullYear());
