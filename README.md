# MobiPark — IoT Smart Parking (starter project)

MobiPark is a two-slot smart-parking demonstration built with:
- Firebase Authentication (email/password)
- Firebase Realtime Database
- Firebase Hosting
- An ESP32 and two digital IR obstacle sensors (GPIO 25 and GPIO 26)

The website displays live sensor status, lets people register/sign in, and records booking requests. The ESP32 writes the physical sensor state (`empty` / `occupied`) to Firebase.

> **Important scope note:** This starter records booking requests but does not implement a secure, race-proof reservation engine. A production booking system needs a trusted backend (for example, Cloud Functions) to atomically allocate slots and prevent two users booking the same slot. Sensor occupancy is the physical truth and can differ from a booking request.

## 1. Project layout

```text
mobipark_complete/
├── public/
│   ├── index.html
│   ├── login.html
│   ├── booking.html
│   ├── account.html
│   ├── style.css
│   └── js/
│       ├── firebase.js
│       ├── common.js
│       ├── home.js
│       ├── auth.js
│       ├── booking.js
│       └── account.js
├── esp32/
│   ├── mobipark_esp32.ino
│   └── secrets.example.h
├── docs/
│   └── PROJECT_GUIDE.md
├── firebase.json
├── .firebaserc
└── .gitignore
```

## 2. Before you start — secure old credentials

A Firebase **database secret** and Wi-Fi password were pasted into an earlier chat. Treat both as exposed:
1. Change your Wi-Fi password if that network is still in use.
2. In Firebase, revoke/rotate the legacy database secret if one was created. Do not use it in this project.
3. Create a dedicated Firebase Authentication account for the ESP32. Do not reuse your personal account.
4. Never commit `secrets.h` or real passwords to GitHub.

The Firebase web API key in `public/js/firebase.js` is a client configuration value, not an admin secret. Security must come from Firebase Authentication and Database Rules.

## 3. Firebase console setup

Open https://console.firebase.google.com/ and select `mobipark-iot`.

### Authentication
- Authentication → Sign-in method → enable **Email/Password**.
- Authentication → Users → Add user.
- Create a dedicated device user, for example `mobipark-device@example.com`, with a strong unique password. Save its email/password privately; enter them in `esp32/secrets.h`.
- Register normal website users through `login.html`.

### Realtime Database
Create/confirm these nodes (the website can create the sample slots when it first loads if it has permission):

```json
{
  "slots": {
    "slot1": { "status": "empty" },
    "slot2": { "status": "empty" }
  },
  "bookings": {}
}
```

### Database Rules
Get the UID of the dedicated device user from Authentication → Users. Replace `PASTE_DEVICE_USER_UID_HERE` below with that exact UID. These rules let anyone signed in read slots, but only the dedicated device account write sensor status. Each signed-in user can read and create their own booking records. This is a starter ruleset; test it in the Firebase Rules simulator before a public launch.

```json
{
  "rules": {
    ".read": false,
    ".write": false,
    "slots": {
      ".read": "auth != null",
      "$slotId": {
        "status": {
          ".write": "auth != null && auth.uid === 'PASTE_DEVICE_USER_UID_HERE'",
          ".validate": "newData.isString() && (newData.val() === 'empty' || newData.val() === 'occupied')"
        }
      }
    },
    "bookings": {
      ".read": "auth != null",
      "$bookingId": {
        ".write": "auth != null && ((!data.exists() && newData.child('userId').val() === auth.uid) || (data.child('userId').val() === auth.uid && !newData.exists()))",
        ".validate": "!newData.exists() || (newData.hasChildren(['userId','slot','time','carNumber','personName','status']) && newData.child('userId').val() === auth.uid)"
      }
    }
  }
}
```

Note: The rules above deliberately prevent browser users from changing physical slot status. They permit users to create and delete their own booking records. For stronger privacy, change the bookings read rule to a per-user data model or use a backend, because a top-level `.read` exposes all booking records to signed-in users.

## 4. Configure the website

Open `public/js/firebase.js`. The project configuration below is prefilled with the Firebase web app config supplied in the conversation. Confirm it matches Firebase Console → Project settings → Your apps.

The website uses Firebase's modular SDK loaded from Google's CDN. Do not add old `firebase-app.js` compat scripts to these pages.

## 5. Run locally

You need Node.js and Firebase CLI.

```bash
npm install -g firebase-tools
firebase login
```

From the `mobipark_complete` project folder:

```bash
firebase use --add
# Choose mobipark-iot and give it the alias: default
firebase emulators:start --only hosting
```

Alternatively, use VS Code Live Server for a quick UI preview, but Firebase Authentication authorized-domain settings and database access should be tested on the actual Firebase Hosting domain.

## 6. Deploy

```bash
firebase deploy --only hosting
```

Then open the Hosting URL printed by Firebase.

## 7. ESP32 hardware

For common 3-pin digital IR obstacle modules:
- Sensor 1 VCC → ESP32 3V3
- Sensor 1 GND → ESP32 GND
- Sensor 1 OUT → ESP32 GPIO 25
- Sensor 2 VCC → ESP32 3V3
- Sensor 2 GND → ESP32 GND
- Sensor 2 OUT → ESP32 GPIO 26

Both sensors share the same 3V3 and GND pins electrically. Use a breadboard power rail or a proper splitter; do not force two wires into one header hole. Confirm your exact sensor board supports 3.3V. Never feed 5V logic into an ESP32 GPIO.

Many IR modules are **active LOW** (LOW means obstacle detected). The sketch defaults to that behavior. If your module behaves differently, change `SENSOR_ACTIVE_LEVEL` in the sketch.

## 8. Arduino IDE

1. Install ESP32 board support in Boards Manager.
2. Select your exact ESP32 board and its serial port.
3. Install the **Firebase ESP Client** library by Mobizt from Library Manager (header: `Firebase_ESP_Client.h`).
4. Copy `esp32/secrets.example.h` to `esp32/secrets.h`.
5. Fill in Wi-Fi SSID/password, Firebase Web API key, and the dedicated device user's email/password.
6. Upload `esp32/mobipark_esp32.ino`.
7. Open Serial Monitor at 115200 baud.

This sketch signs the device in with Firebase Email/Password, obtains an ID token, then updates `/slots/slot1/status` and `/slots/slot2/status`. It does **not** use a database secret.

## 9. Test checklist

- [ ] Website loads and the two slots appear.
- [ ] Email/password sign-up creates a user in Firebase Authentication.
- [ ] Sign-in redirects to the booking page.
- [ ] Booking form creates a record under `bookings`.
- [ ] ESP32 connects to Wi-Fi and Firebase.
- [ ] Blocking/unblocking sensor 1 changes `/slots/slot1/status`.
- [ ] Blocking/unblocking sensor 2 changes `/slots/slot2/status`.
- [ ] Home page changes slot cards live.

## 10. Common problems

- `auth/operation-not-allowed`: enable Email/Password provider.
- `auth/invalid-api-key`: verify web config.
- `auth/unauthorized-domain`: add the current domain in Authentication → Settings → Authorized domains.
- `PERMISSION_DENIED`: check Database Rules and confirm the ESP32 UID in the rules exactly matches the device account UID.
- No sensor change: verify common GND, OUT pin wiring, sensor potentiometer/indicator, and active level.
- Wrong status: invert `SENSOR_ACTIVE_LEVEL`.
- ESP32 TLS/network issue: update ESP32 board package and Firebase ESP Client library; check Wi-Fi signal and Serial Monitor.

## 11. Production improvements

Before real-world use:
- Implement booking allocation and expiry on a trusted backend.
- Add transaction/locking logic to prevent double booking.
- Store bookings per-user and enforce strict ownership rules.
- Add QR tokens with server-side validation and one-time redemption.
- Add admin dashboard, audit logs, device heartbeat, offline handling, and monitoring.
- Do not expose phone numbers or vehicle details to other users.
