# BayuGo-Konsulta — Resident App

A static, mobile-first front-end for the **BayuGo-Konsulta resident/user app** of Barangay Bayugo Health Center. The screens and visual language follow the supplied Figma export; the flows are functional and run entirely in the browser.

This is the resident-facing app, not the BHW/admin web dashboard.

## Run it

No build step or dependencies are required.

```powershell
# From this folder
python -m http.server 4173 --bind 127.0.0.1
```

Then open <http://127.0.0.1:4173/index.html>.

You can also open `index.html` directly, but a local server is recommended so browser storage, downloads, and print previews behave consistently.

## Screens

### Onboarding and account

| Route | Screen |
| --- | --- |
| `#splash` | Welcome / splash |
| `#login` | Log in |
| `#register` | Account creation |
| `#verify` | Mobile verification (OTP) |
| `#personal-details` | Personal details |
| `#account-created` | Account created |
| `#pin` | Enter 4-digit MPIN |
| `#pin-creation` | Create / change PIN |
| `#forgot-pin` | Forgot PIN |

### Resident app

| Route | Screen |
| --- | --- |
| `#home` | Home / dashboard |
| `#notifications` | Notifications |
| `#messages` | Messages |
| `#qr` | My health QR |
| `#family` | Family tree |
| `#family-add` | Add family member |
| `#family-register` | Register dependent |
| `#dependent` | Dependent details |
| `#vaccination` | Vaccination card |
| `#history` | Medical history |
| `#services` | Health services |
| `#book` | Book appointment wizard |
| `#records` | Health records |
| `#appointments` | My appointments |
| `#profile` | Profile |
| `#edit-profile` | Edit my profile |
| `#settings` | Settings and security |
| `#manage-notifications` | Manage notifications |
| `#manage-device` | Manage linked device |

The bottom navigation covers Home, Notifications, My QR, and Profile. Detail screens hide the bottom navigation and show a back button, matching the Figma frames. Auth screens hide the app header, tab bar, and floating action button.

## Demo account

The app is a front-end prototype, so authentication runs locally:

- Choose **Use demo account** on the login screen, or log in with any email/mobile number and password.
- The demo MPIN is **2468**. **Skip for demo** also opens the resident app.
- The verification screen accepts any 6-digit code (**123456** is shown as a hint).
- Account registration and personal-details screens update the local demo profile.

## Functional flows

- **Appointment booking** — a two-step, service-specific wizard for all six services (General Consultation, Maternal & Child Health, Vaccinations, Family Planning, Maintenance, Dental Care), with patient details, service-specific questions, date/time, review, consent validation, duplicate-slot guard, confirmation card with reference number and QR.
- **Appointments** — upcoming/past tabs, cancel with confirmation, status badges.
- **Notifications** — category filters, unread-only filter, mark all read, notification detail sheet with contextual actions.
- **Messages** — clinic, doctor, and BHW filters, unread state, and full message detail sheet.
- **Family tree** — connected family cards, shared/dependent record access, pending invitations, adult invitation flow, and dependent registration.
- **Dependent details** — main info and immunization tracker tabs, QR, vaccination certificate link.
- **Health records** — member switcher, E-Reseta, medical certificate, vaccination record, printable document modal.
- **Vaccination card** — printable/downloadable certificate, print-optimized A4 layout.
- **Profile** — full profile editor, messages, settings, privacy sheet, help sheet, data export.
- **Settings and security** — PIN change, password change sheet, notification preferences, linked-device management, logout.
- **My QR** — downloadable health QR.
- **Persistence** — profile, appointments, family members, dependents, devices, notification/message reads, auth state, and settings are stored in `localStorage` under `bayugo-konsulta-app-v1`.

## Structure

```
.
├── index.html          # Screens, SVG icon sprite, sheets/modals
├── styles.css          # Design tokens, layout, responsive and print styles
├── app.js              # Data, rendering, routing, interactions, persistence
├── assets/
│   ├── logo.png
│   ├── qr-katherine.svg
│   └── qr-kiel.svg
├── screenshots/        # 430 × 932 previews of each screen
└── README.md
```

## Notes

- Sample resident data is used throughout (Katherine C. Salvacion and family). The app is a prototype and has no backend.
- The QR codes encode demo verification URLs and are static SVG assets.
- To reset all local changes, clear `bayugo-konsulta-app-v1` from browser storage or run `localStorage.removeItem('bayugo-konsulta-app-v1')` in the console.
- Print/PDF actions use the browser print dialog. Choose “Save as PDF” to keep a digital copy.
- Design tokens were sampled from the Figma frames: navy `#0b2d8b`, sky `#dff0ff`, `#cce0f0`, peach `#fae1d2`, red `#e10600`.
