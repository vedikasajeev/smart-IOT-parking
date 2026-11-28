import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { ref, query, orderByChild, equalTo, onValue } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";
import { friendlyError } from "./common.js";

const list = document.getElementById("bookingList");
const emailLabel = document.getElementById("accountEmail");
const logout = document.getElementById("logoutButton");
const message = document.getElementById("accountMessage");

onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  emailLabel.textContent = user.email || "";
  const userBookings = query(ref(db, "bookings"), orderByChild("userId"), equalTo(user.uid));
  onValue(userBookings, (snapshot) => {
    const bookings = snapshot.val() || {};
    list.replaceChildren();
    const entries = Object.entries(bookings).sort((a,b) => (b[1].createdAt || 0) - (a[1].createdAt || 0));
    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "You have not submitted any booking requests yet.";
      list.append(empty);
      return;
    }
    for (const [key, booking] of entries) {
      const card = document.createElement("article");
      card.className = "booking-card";
      const heading = document.createElement("h3");
      heading.textContent = `${booking.slot || "Parking slot"} · ${booking.time || ""}`;
      const details = document.createElement("p");
      details.textContent = `Vehicle: ${booking.carNumber || "—"} · ${booking.carModel || "—"} · ${booking.carColor || "—"}`;
      const person = document.createElement("p");
      person.textContent = `Name: ${booking.personName || "—"} · Contact: ${booking.phoneNumber || "—"}`;
      const tag = document.createElement("span");
      tag.className = "request-tag";
      tag.textContent = `Request status: ${booking.status || "requested"}`;
      card.append(heading, details, person, tag);
      list.append(card);
    }
  }, (error) => { message.textContent = friendlyError(error); });
});

logout.addEventListener("click", async () => {
  try { await signOut(auth); window.location.href = "login.html"; }
  catch (error) { message.textContent = friendlyError(error); }
});
