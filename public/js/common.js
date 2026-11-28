export function showMessage(element, message, kind = "") {
  if (!element) return;
  element.textContent = message;
  element.className = `message ${kind}`;
}
export function friendlyError(error) {
  const messages = {
    "auth/email-already-in-use": "This email already has an account. Try signing in.",
    "auth/invalid-email": "Please enter a valid email address.",
    "auth/weak-password": "Use a password with at least 6 characters.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account found for this email.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/operation-not-allowed": "Email/password sign-in is not enabled in Firebase Console.",
    "auth/unauthorized-domain": "Add this website domain to Firebase Authentication → Settings → Authorized domains.",
    "PERMISSION_DENIED": "Firebase denied this action. Check Realtime Database Rules."
  };
  return messages[error?.code] || error?.message || "Something went wrong. Please try again.";
}
