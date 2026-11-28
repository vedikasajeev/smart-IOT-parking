import { auth } from "./firebase.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { showMessage, friendlyError } from "./common.js";

const form = document.getElementById("authForm");
const email = document.getElementById("email");
const password = document.getElementById("password");
const message = document.getElementById("authMessage");
const title = document.getElementById("formTitle");
const submit = document.getElementById("submitAuth");
const loginTab = document.getElementById("showLogin");
const registerTab = document.getElementById("showRegister");
let mode = "login";

function setMode(next) {
  mode = next;
  const registering = mode === "register";
  title.textContent = registering ? "Create your account" : "Welcome back";
  submit.textContent = registering ? "Create account" : "Sign in";
  password.autocomplete = registering ? "new-password" : "current-password";
  loginTab.classList.toggle("active", !registering);
  registerTab.classList.toggle("active", registering);
  showMessage(message, "");
}
loginTab.addEventListener("click", () => setMode("login"));
registerTab.addEventListener("click", () => setMode("register"));

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  submit.disabled = true;
  submit.textContent = mode === "register" ? "Creating account…" : "Signing in…";
  try {
    if (mode === "register") {
      await createUserWithEmailAndPassword(auth, email.value.trim(), password.value);
      showMessage(message, "Account created. Taking you to your booking page…", "success");
    } else {
      await signInWithEmailAndPassword(auth, email.value.trim(), password.value);
      showMessage(message, "Signed in successfully. Redirecting…", "success");
    }
    setTimeout(() => window.location.href = "booking.html", 700);
  } catch (error) {
    showMessage(message, friendlyError(error), "error");
  } finally {
    submit.disabled = false;
    submit.textContent = mode === "register" ? "Create account" : "Sign in";
  }
});
