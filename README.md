# Rydex (Ridelog)

**Rydex** is a full-stack vehicle expense, maintenance reminder, and garage management application built with **Expo Router (React Native)** and an **Express + SQLite** backend API. It pairs an offline-first local database (`expo-sqlite` on native, `localStorage` fallback on web) with authenticated cloud persistence (`bcryptjs` + `JWT`), biometric app lock, Indian Rupee (`₹` / `en-IN`) formatting, and local maintenance notifications.

---

## Features

### Authentication, Session Persistence & Biometrics
- **Obsidian-Black Auth Flow**: Dedicated Sign In (`/(auth)/login`) and Create Account (`/(auth)/register`) screens styled with an `#050811` obsidian dark theme and the vector **Rydex** logo (`components/RydexLogo.jsx`).
- **Bcrypt + JWT Backend Auth**: Passwords are hashed with `bcryptjs` and authenticated via signed JSON Web Tokens (`jsonwebtoken`) protected by Bearer-token middleware (`backend/src/middleware/auth.js`).
- **Auto-Login Across Launches**: JWT tokens and user profiles are stored via `expo-secure-store` on iOS/Android (and `localStorage` on web) so returning users skip logging in again (`utils/authStorage.js`).
- **Biometric App Unlock**: Optional Fingerprint / Face ID / device passcode lock (`expo-local-authentication`) configurable during login or from the Profile screen, enforced by `components/BiometricLockScreen.jsx`.
- **Navbar Profile Pill & Profile Screen**: Branded top header with the Rydex logo on the left and a top-right user profile pill navigating to `/profile`, showing account info, vehicle/expense/reminder totals, biometric lock toggle, manual sync trigger, and sign-out.

### Dashboard & Analytics (`/(tabs)/index`)
- **Animated Splash Intro**: Dark `#050811` intro screen showcasing the orbital SVG Rydex logo (`components/SplashScreen.jsx`) before transitioning into the main `#F4F7FB` slate-light interface.
- **Multi-Vehicle Filtering**: Filter dashboard stats, charts, expenses, and reminders across all vehicles or a single selected ride.
- **Interactive Spending Hero & KPIs**: Toggle between total spending and current-month spending formatted in Indian Rupees (`₹`, `en-IN` locale) alongside odometer and upcoming service metrics (`hooks/useVehicleStats.js`, `components/StatCard.jsx`).
- **Tappable 6-Month Bar Chart & Category Drill-Down**: Tap chart bars to inspect monthly spending or tap expense categories (`Fuel`, `Maintenance`, `Repair`, `Insurance`, `Tires`, `Other`) to drill straight into filtered expense records.
- **Pull-to-Refresh & Offline Sync**: Reload local records and trigger background synchronization with the backend API.

### Expense Tracking (`/(tabs)/expenses` & `/add-edit`)
- **Full Expense CRUD**: Log, edit, and delete vehicle expenses with title, amount (`₹`), category, date (`YYYY-MM-DD`), optional odometer reading (`km`), and notes.
- **Search, Filter & Sort**: Instant text search, vehicle and category chip filters, and sort modes (`Newest`, `Highest ₹`, `Lowest ₹`).
- **Quick Presets**: One-tap expense presets (`Fuel Fill-Up`, `Oil & Filter Change`, `Tire Service`, `Insurance Renewal`).

### Maintenance Reminders & Notifications (`/(tabs)/reminders`)
- **Urgency & Status Filtering**: Filter reminders by `Pending` / `Completed` status and urgency chips, plus 1-tap **+7d snooze** on pending tasks.
- **One-Way Task Completion**: Marking a maintenance reminder as done is permanent (no accidental undo) and automatically cancels its scheduled notification; repeating intervals (`Every 3 Months`, `Every 6 Months`, `Yearly`) can be configured per reminder.
- **Local Sound Alerts**: Native local notifications (`expo-notifications`) scheduled at 9:00 AM on the due date with sound enabled (`shouldPlaySound: true`) and safe handling for Expo Go / Android notification channels (`utils/notifications.js`).
- **Quick Service Presets**: One-tap reminder presets (`Oil Change`, `Tire Rotation`, `Brake Inspection`, `Insurance Renewal`).

### Garage Management (`/(tabs)/vehicles`)
- **Multi-Vehicle Garage**: Add, edit, and remove vehicles with name, make/model, year, license plate, fuel type (`Gasoline`, `Diesel`, `Hybrid`, `Electric`), and odometer (`km`).
- **Quick Odometer Modal**: Update a vehicle's current odometer directly from its Garage card without opening the full edit form.
- **Per-Vehicle Summaries**: View total `₹` spent and reminder counts directly on each vehicle card.

### Navigation & Custom UI
- **Floating Interactive Bottom Dock**: Custom animated tab bar (`components/AnimatedTabBar.jsx`) with active pill indicator, scale/bounce transitions, and a central quick-action `+` button opening `/add-edit`.
- **Zero Raster Asset Footprint**: Vector icons via `@expo/vector-icons` (`MaterialCommunityIcons`) and SVG logo rendering via `react-native-svg`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile & Web Client** | Expo SDK 58 (`~58.1.0`), Expo Router (`~58.0.33`), React 19 (`19.3.0`), React Native (`0.88.1`), Zustand (`^5.1.0`), `react-native-svg` |
| **Native Capabilities** | `expo-sqlite`, `expo-secure-store`, `expo-local-authentication`, `expo-notifications`, `expo-splash-screen` |
| **Backend API** | Node.js (ES Modules), Express (`^5.1.0`), CORS, `dotenv`, `node:sqlite` |
| **Security & Auth** | `bcryptjs` (`^3.0.3`), `jsonwebtoken` (`^9.0.3`) |

---

## Project Structure

```text
Ridelog/
├── app/
│   ├── _layout.jsx             # Root stack, splash & biometric lock wrapper
│   ├── index.jsx               # Entry redirect based on auth state
│   ├── add-edit.jsx            # Modal form for vehicles, expenses, and reminders
│   ├── profile.jsx             # Account details, biometric toggle, sync & sign-out
│   ├── (auth)/
│   │   ├── login.jsx           # Obsidian-black sign-in screen
│   │   └── register.jsx        # Obsidian-black registration screen
│   └── (tabs)/
│       ├── _layout.jsx         # Branded Rydex header + profile pill + tab dock
│       ├── index.jsx           # Dashboard & INR analytics
│       ├── expenses.jsx        # Searchable & sortable expense ledger
│       ├── reminders.jsx       # Maintenance schedule & one-way completion
│       └── vehicles.jsx        # Garage & quick odometer modal
├── backend/
│   ├── .env.example            # Backend environment template
│   ├── scripts/init-db.js      # SQLite database initialization helper
│   └── src/
│       ├── server.js           # Express app & route registration (port 4005)
│       ├── db.js               # SQLite schema & user-scoped queries
│       ├── middleware/auth.js  # JWT verification & token signing
│       └── routes/             # /api/auth, /api/vehicles, /api/expenses, /api/reminders
├── components/                 # AnimatedTabBar, BiometricLockScreen, RydexLogo, SplashScreen, cards
├── constants/theme.js          # Color palette, shadows, INR categories & presets
├── database/                   # expo-sqlite (native) & localStorage (web) storage
├── hooks/useVehicleStats.js    # Memoized spending totals, monthly chart & category stats
├── store/useStore.js           # Zustand store bridging local DB and backend sync
└── utils/                      # api.js, authStorage.js, biometrics.js, helpers.js, notifications.js
```

---

## Backend API Endpoints

All resource routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service connectivity check |
| `POST` | `/api/auth/register` | Register account (`name`, `email`, `password` min 6 chars) & issue JWT |
| `POST` | `/api/auth/login` | Authenticate credentials (`bcryptjs`) & issue JWT |
| `GET` | `/api/auth/me` | Fetch current authenticated user profile |
| `GET/POST` | `/api/vehicles` | List or create vehicles for the signed-in user |
| `PUT/DELETE` | `/api/vehicles/:id` | Update or delete a vehicle |
| `GET/POST` | `/api/expenses` | List (optional `?vehicleId=`) or create expenses |
| `PUT/DELETE` | `/api/expenses/:id` | Update or delete an expense |
| `GET/POST` | `/api/reminders` | List or create maintenance reminders |
| `PUT/DELETE` | `/api/reminders/:id` | Update or delete a reminder |

---

## Getting Started

### 1. Start the Backend Server

```bash
cd backend
npm install
cp .env.example .env
# Update JWT_SECRET in backend/.env before deploying
npm run init-db
npm start
```

By default, the Express server listens on `http://0.0.0.0:4005`.

### 2. Start the Expo App

From the repository root:

```bash
npm install
npm start
```

Platform shortcuts:
- `npm run android` — Launch on Android emulator / Expo Go (uses `10.0.2.2:4005` or your LAN Metro host automatically)
- `npm run ios` — Launch on iOS simulator
- `npm run web` — Launch in the browser (`http://localhost:4005/api`)

To point the client to a custom backend URL, set `EXPO_PUBLIC_API_URL` (for example `http://192.168.x.x:4005/api`).
