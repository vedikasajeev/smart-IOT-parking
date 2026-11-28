import { db } from "./firebase.js";
import { ref, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const grid = document.getElementById("slotGrid");
const connection = document.getElementById("connectionMessage");

onValue(ref(db, "slots"), (snapshot) => {
  const slots = snapshot.val() || {};
  if (connection) connection.textContent = "Connected — slot status is synced from Firebase.";
  if (!grid) return;
  grid.replaceChildren();
  const ids = ["slot1", "slot2"];
  for (const id of ids) {
    const status = slots[id]?.status;
    const state = status === "empty" ? "empty" : status === "occupied" ? "occupied" : "unknown";
    const card = document.createElement("article");
    card.className = "slot-card";
    const left = document.createElement("div");
    const name = document.createElement("div");
    name.className = "slot-name";
    name.textContent = id.replace("slot", "Slot ");
    const sub = document.createElement("div");
    sub.className = "slot-sub";
    sub.textContent = "Monitored parking bay";
    left.append(name, sub);
    const badge = document.createElement("span");
    badge.className = `status ${state}`;
    badge.textContent = state === "empty" ? "Available" : state === "occupied" ? "Occupied" : "No sensor data";
    card.append(left, badge);
    grid.append(card);
  }
}, (error) => {
  if (connection) connection.textContent = `Firebase connection error: ${error.message}`;
});
