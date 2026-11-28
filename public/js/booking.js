import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { ref, onValue, push, set } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { showMessage, friendlyError } from "./common.js";

const form = document.getElementById("bookingForm");
const slotSelect = document.getElementById("slot");
const message = document.getElementById("bookingMessage");
const signedInAs = document.getElementById("signedInAs");
let currentUser = null;

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  signedInAs.textContent = `Signed in as ${user.email}`;
});

onValue(ref(db, "slots"), (snapshot) => {
  const slots = snapshot.val() || {};
  slotSelect.replaceChildren();
  for (const id of ["slot1", "slot2"]) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = `${id.replace("slot", "Slot ")} — ${slots[id]?.status || "unknown"}`;
    slotSelect.append(option);
  }
});

const dateInput = document.getElementById("bookingTime");
const localNow = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
dateInput.min = localNow.toISOString().slice(0, 16);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return showMessage(message, "Please sign in first.", "error");
  const bookingTime = dateInput.value;
  if (!bookingTime || new Date(bookingTime).getTime() < Date.now()) {
    return showMessage(message, "Choose a future arrival time.", "error");
  }
  const record = {
    userId: currentUser.uid,
    email: currentUser.email,
    slot: slotSelect.value,
    time: bookingTime,
    personName: document.getElementById("personName").value.trim(),
    carNumber: document.getElementById("carNumber").value.trim(),
    carModel: document.getElementById("carModel").value.trim(),
    carColor: document.getElementById("carColor").value.trim(),
    phoneNumber: document.getElementById("phoneNumber").value.trim(),
    status: "requested",
    createdAt: Date.now()
  };
  const button = document.getElementById("bookButton");
  button.disabled = true;
  try {
    const newBooking = push(ref(db, "bookings"));
    await set(newBooking, record);
    form.reset();
    showMessage(message, "Your booking request has been saved. Check My Account for details.", "success");
  } catch (error) {
    showMessage(message, friendlyError(error), "error");
  } finally {
    button.disabled = false;
  }
});
