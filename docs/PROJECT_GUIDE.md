# MobiPark — Complete Project Explanation

## 1. Project idea

MobiPark is an Internet of Things (IoT) parking prototype. It monitors two parking bays using two IR obstacle sensors connected to an ESP32. The ESP32 sends the sensor readings to Firebase Realtime Database over Wi-Fi. A website listens to Firebase and updates its slot cards without needing a manual page refresh.

The system has four major parts:

1. **Sensing:** IR sensors detect whether an object/vehicle is in front of each sensor.
2. **Controller:** ESP32 reads the digital sensor outputs and maps them to `empty` or `occupied`.
3. **Cloud:** Firebase Authentication identifies users/devices, while Realtime Database stores live slot states and booking records.
4. **Frontend:** The website displays slot availability, supports account creation/sign-in, accepts booking requests, and lists the signed-in user's bookings.

## 2. Architecture and data flow

```text
IR sensor for slot 1 ──GPIO25──┐
                               ├── ESP32 ── Wi-Fi / HTTPS ── Firebase Realtime Database
IR sensor for slot 2 ──GPIO26──┘                                  │
                                                                  │ realtime listener
                                                                  ▼
                                                        MobiPark website
                                                        ├── Home: live slot cards
                                                        ├── Login/register
                                                        ├── Booking request
                                                        └── My account
```

### Sensor flow
- Sensor output is read with `digitalRead()`.
- The default sketch assumes an active-LOW sensor: `LOW` means obstacle detected, `HIGH` means no obstacle.
- Detected obstacle maps to `occupied`; otherwise it maps to `empty`.
- ESP32 writes each state to `/slots/slot1/status` and `/slots/slot2/status`.

### Website flow
- `firebase.js` initializes Firebase app, Authentication, and Realtime Database.
- `home.js` subscribes to `/slots` using `onValue()`. Every database change redraws the slot cards.
- `auth.js` calls Firebase email/password account creation and sign-in functions.
- `booking.js` checks the signed-in user and writes a booking record.
- `account.js` queries bookings for the current user's UID and displays them.

## 3. Firebase database structure

```json
{
  "slots": {
    "slot1": {
      "status": "empty"
    },
    "slot2": {
      "status": "occupied"
    }
  },
  "bookings": {
    "-AUTO_GENERATED_KEY": {
      "userId": "FIREBASE_AUTH_UID",
      "slot": "slot1",
      "time": "2026-11-28T18:30",
      "carNumber": "KL-XX-AB-1234",
      "personName": "Example User",
      "phoneNumber": "0000000000",
      "status": "requested",
      "createdAt": 1795870000000
    }
  }
}
```

The `slots` node represents physical sensor state. The `bookings` node represents requests made by website users. They are intentionally separate: a booking request does not override a physical sensor reading.

## 4. Hardware wiring

Use a common ground and shared 3.3V supply:

| Component | ESP32 |
|---|---|
| IR sensor 1 VCC | 3V3 |
| IR sensor 1 GND | GND |
| IR sensor 1 OUT | GPIO 25 |
| IR sensor 2 VCC | 3V3 |
| IR sensor 2 GND | GND |
| IR sensor 2 OUT | GPIO 26 |

The ESP32 has one 3V3 pin and one or more GND pins depending on the board layout. Two sensors can share the same supply rails using a breadboard or jumper splitter. The sensors must share the ESP32 ground. Verify the module's rated supply voltage and output level before wiring.

## 5. Software files

### `public/index.html`
The landing page. It contains navigation, a live slot display container, and a legend.

### `public/login.html`
Contains email and password fields, registration and sign-in buttons, and a status message.

### `public/booking.html`
Contains the booking form. The page requires an authenticated user.

### `public/account.html`
Displays the current user's email and booking records, with sign-out.

### `public/style.css`
Contains the responsive pastel green, pink, and blue visual theme.

### `public/js/firebase.js`
Initializes the Firebase web app. The web API key is intended to be present in browser code; database access is controlled by rules, not by hiding this key.

### `public/js/home.js`
Listens for live slot changes and renders each slot card.

### `public/js/auth.js`
Creates accounts and signs users in/out with Firebase Authentication.

### `public/js/booking.js`
Writes a booking request under `/bookings`. It does not claim a slot is exclusively reserved.

### `public/js/account.js`
Loads and displays booking records for the signed-in UID.

### `esp32/mobipark_esp32.ino`
Connects to Wi-Fi, authenticates as the dedicated device user, reads GPIO 25 and GPIO 26, and writes string states to Firebase.

### `esp32/secrets.example.h`
Template for private device credentials. Copy it to `secrets.h` and fill in real values. Keep `secrets.h` private.

## 6. Authentication and security

There are two kinds of identities:
- Human users: register through the website.
- Device user: a dedicated Firebase Authentication email/password account used only by the ESP32.

The ESP32 signs in through Firebase Authentication and writes using its short-lived ID token. Database Rules should allow only the device UID to write slot status. Do not use a legacy Realtime Database secret in firmware.

The supplied rules are a teaching baseline, not a full production security review. In particular, a top-level read rule for bookings means signed-in users can read all booking records. A production app should use per-user paths or a trusted backend to enforce privacy.

## 7. Known prototype limitation: booking concurrency

The website saves a booking request, but it does not guarantee exclusive allocation. Two users could submit a request for the same slot at the same time. A production implementation must use a trusted server transaction/Cloud Function that:
1. Checks the requested slot and time window.
2. Confirms the slot is eligible.
3. Atomically creates the reservation.
4. Prevents duplicate active reservations.
5. Expires/cancels reservations safely.

The IR sensors report physical occupancy, not whether a booking is valid. QR entry/exit validation should also be performed by a trusted backend.

## 8. Demo presentation sequence

1. Show the two empty slot cards on the website.
2. Place an object in front of sensor 1.
3. Show slot 1 change to occupied on Firebase and the website.
4. Repeat for sensor 2.
5. Register a website user and show the new account in Firebase Authentication.
6. Sign in and submit a booking request.
7. Open My Account and show the saved request.

## 9. Future scope

- QR code generation and one-time scan validation.
- Admin panel for lot operators.
- Multiple ESP32 devices and parking locations.
- Booking time windows and cancellation policies.
- Payment gateway integration.
- Device heartbeat and last-seen timestamp.
- Offline buffering and retry logic.
- Cloud Functions for secure booking allocation.
- Analytics for utilization and peak parking hours.
