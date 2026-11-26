/************************************************
 * Vitaran — Order delivery page logic
 ************************************************/

const params = new URLSearchParams(window.location.search);

const orderId = params.get("order") || "0000";
const payment = params.get("payment") || "COD";
const amount = params.get("amount") || "0";
const profit = params.get("profit") || "0";

document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("orderId").textContent = "Order #" + orderId;
  document.getElementById("paymentType").textContent = payment;
  document.getElementById("amount").textContent = amount;
  document.getElementById("profit").textContent = profit;

  const sub = document.getElementById("orderHeadSub");
  if (sub) sub.textContent = payment + " · ₹" + amount;

  initMap();
});

/* ================= LEAFLET MAP ================= */

function initMap() {
  const box = document.getElementById("map");
  if (!box) return;

  if (typeof L === "undefined") {
    box.innerHTML = "<div style='text-align:center;padding:24px'>Map load nahi hua.<br>Internet check karke refresh karein.</div>";
    return;
  }

  const map = L.map("map").setView([28.6139, 77.2090], 13);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "© OpenStreetMap"
  }).addTo(map);

  const you = [28.6139, 77.2090];
  const pickup = [28.6220, 77.2100];
  const drop = [28.6300, 77.2200];

  L.marker(you).addTo(map).bindPopup("You");
  L.marker(pickup).addTo(map).bindPopup("Pickup");
  L.marker(drop).addTo(map).bindPopup("Delivery");

  const line = L.polyline([you, pickup, drop], {
    color: "#2563eb",
    weight: 5,
    opacity: 0.85,
    dashArray: "6,10"
  }).addTo(map);

  map.fitBounds(line.getBounds(), { padding: [40, 40] });
}

/* ================= STEP FLOW ================= */

function markStep(name) {
  const track = document.getElementById("stepTrack");
  if (!track) return;

  const order = ["pickup", "picked", "delivered"];
  const idx = order.indexOf(name);

  track.querySelectorAll(".step-item").forEach(function (el) {
    const i = order.indexOf(el.dataset.step);
    el.classList.toggle("active", i === idx);
    el.classList.toggle("done", i < idx);
  });

  const status = document.getElementById("statusText");
  if (status) {
    status.textContent = name === "pickup" ? "At pickup point"
      : name === "picked" ? "On the way to drop"
      : "Delivered";
  }
}

function arrived() {
  markStep("pickup");
  document.getElementById("pickedBtn").disabled = false;
  showToast("Reached pickup point", "success");
}

function picked() {
  markStep("picked");
  document.getElementById("deliverBtn").disabled = false;
  showToast("Order picked up", "success");
}

function delivered() {
  markStep("delivered");

  if (payment === "COD") {
    openCodModal();
    return;
  }

  finishDelivery("Delivery completed. ₹" + profit + " earned.");
}

/* ================= COD MODAL ================= */

function openCodModal() {
  const modal = document.getElementById("codModal");
  const input = document.getElementById("codAmount");
  if (!modal) return;
  if (input) { input.value = amount; input.focus(); }
  modal.style.display = "flex";
  document.body.classList.add("modal-open");
}

function closeCodModal() {
  const modal = document.getElementById("codModal");
  if (modal) modal.style.display = "none";
  document.body.classList.remove("modal-open");
}

function confirmCod() {
  const input = document.getElementById("codAmount");
  const cash = input ? Number(input.value) : 0;

  if (!cash || cash <= 0) {
    showToast("Enter the cash amount received", "error");
    return;
  }

  closeCodModal();
  finishDelivery("₹" + cash + " cash collected. ₹" + profit + " earned.");
}

function finishDelivery(message) {
  showToast(message, "success");

  const btn = document.getElementById("deliverBtn");
  if (btn) { btn.disabled = true; btn.textContent = "Completed ✓"; }

  setTimeout(function () {
    window.location.href = "dashboard.html";
  }, 1600);
}
