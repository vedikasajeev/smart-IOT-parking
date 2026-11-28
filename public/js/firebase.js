import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDTp2d0wdeW4Xv01VUe5g7hYzJOH9A60zY",
  authDomain: "mobipark-iot.firebaseapp.com",
  databaseURL: "https://mobipark-iot-default-rtdb.firebaseio.com",
  projectId: "mobipark-iot",
  storageBucket: "mobipark-iot.firebasestorage.app",
  messagingSenderId: "1076807787569",
  appId: "1:1076807787569:web:9bc7169cea1aa059bd6110",
  measurementId: "G-ZCHBQNF9JB"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
