# BayuGo-Konsulta — Resident & Health Center Apps

Static front ends for Barangay Bayugo Health Center: a mobile-first **resident app** and a desktop **admin/superadmin workspace**. Both follow the supplied Figma exports, need no build step, and run entirely in the browser.

The resident app is the patient-facing mobile experience. The health center workspace is a separate desktop web app for staff operations and management.

## Run it

No build step or dependencies are required.

```powershell
# From this folder
python -m http.server 4173 --bind 127.0.0.1
```

Then open:

- Resident app — <http://127.0.0.1:4173/index.html>
- Health center workspace — <http://127.0.0.1:4173/admin/index.html> (staff login required)

You can also open the HTML files directly, but a local server is recommended so browser storage, downloads, and print previews behave consistently.

## Resident app screens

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
| `#privacy-policy` | Privacy Policy |
| `#terms` | Terms of Service |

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

## Health center workspace (admin & superadmin)

A desktop web app for staff at `admin/index.html`. It shares the resident app’s Poppins typography, navy/red palette, and seal logo, with a sidebar/topbar shell sized for 1280 × 890 screens.

Open it from the resident welcome screen with **Health center staff log in**, from the resident login screen, or directly at `admin/index.html`. Staff must sign in before the workspace loads.

Each staff account is tied to exactly one role. Select **Admin** or **Superadmin** on the login screen, then sign in with that account. Admin accounts cannot open any `#superadmin/*` route — attempting one redirects to the same screen under `#admin/*` and shows a restriction notice. Superadmin accounts likewise stay inside the superadmin workspace. The role switcher has been removed; signing in with a different account is the only way to change roles.

| Staff account | Password | Workspace |
| --- | --- | --- |
| `maria.santos@bayugo.ph` | `bayugo2026` | Admin |
| `elena.cruz@bayugo.ph` | `bayugo2026` | Superadmin |

| Route | Screen |
| --- | --- |
| `#admin/data` | Admin daily operations dashboard |
| `#admin/stocks` | Admin medicine stocks |
| `#admin/patient-log` | Admin patient log |
| `#superadmin/data` | Superadmin center overview |
| `#superadmin/stocks` | Superadmin medicine stocks |
| `#superadmin/patient-log` | Superadmin patient log |

The workspace includes live search and filters, CSV export, stock editing, patient check-in, record editing, pagination, notifications, date snapshots, settings, and help dialogs. Signing out clears the staff session and returns to the login screen.

The workspace uses sample data held in browser memory and resets on reload. Changes made during a session are reflected immediately across the dashboard, stocks, and patient log.

## Privacy and compliance

- **Privacy Policy** (`#privacy-policy`) and **Terms of Service** (`#terms`) are public screens reachable from the splash screen, login footer, registration form, Profile, Settings, and the staff login footer.
- **Consent** is required before creating an account, booking an appointment, or registering a family member. The registration form links directly to both policy screens.
- **Data minimization** — the complete home address is optional and labelled as such; only details needed to identify the resident, contact them, and manage care are requested.
- **No unsupported claims** — copy avoids guarantees such as “secure”, “tamper-proof”, “official”, or “verified.” The app describes what it does rather than promising outcomes.
- **Alt text** — logos, QR codes, and certificates include descriptive alternative text; the splash photo has a screen-reader description.
- **Data deletion** — Settings → **Delete my account** removes the resident data saved in `localStorage` after an explicit confirmation. The same option is available from the Privacy Policy.

## Demo account

The app is a front-end prototype, so authentication runs locally:

- Choose **Use demo account** on the login screen, or log in with any email/mobile number and password.
- The demo MPIN is **2468**. **Skip for demo** also opens the resident app.
- The verification screen accepts any 6-digit code (**123456** is shown as a hint).
- Account registration and personal-details screens update the local demo profile.
- The health center workspace has its own staff login screen. Each account has a fixed role, so an Admin account cannot open Superadmin routes. Use the demo accounts above or the **Use demo account** button for the selected role.

## Functional flows

- **Appointment booking** — a two-step, service-specific wizard for all six services (General Consultation, Maternal & Child Health, Vaccinations, Family Planning, Maintenance, Dental Care), with patient details, service-specific questions, date/time, review, consent validation, duplicate-slot guard, confirmation card with reference number and QR.
- **Appointments** — upcoming/past tabs, cancel with confirmation, status badges.
- **Notifications** — category filters, unread-only filter, mark all read, notification detail sheet with contextual actions.
- **Messages** — clinic, doctor, and BHW filters, unread state, and full message detail sheet.
- **Family tree** — connected family cards, shared/dependent record access, pending invitations, adult invitation flow, and dependent registration.
- **Dependent details** — main info and immunization tracker tabs, QR, vaccination certificate link.
- **Health records** — member switcher, E-Reseta, medical certificate, vaccination record, printable document modal.
- **Vaccination card** — printable/downloadable certificate, print-optimized A4 layout.
- **Profile** — full profile editor, messages, settings, privacy policy, terms, help sheet, data export.
- **Settings and security** — PIN change, password change sheet, notification preferences, linked-device management, data deletion, logout.
- **My QR** — downloadable health QR.
- **Persistence** — profile, appointments, family members, dependents, devices, notification/message reads, auth state, and settings are stored in `localStorage` under `bayugo-konsulta-app-v1`.

## Structure

```
.
├── index.html          # Resident app screens, SVG icon sprite, sheets/modals
├── styles.css          # Resident design tokens, layout, responsive and print styles
├── app.js              # Resident data, rendering, routing, interactions, persistence
├── admin/
│   ├── index.html      # Health center workspace shell and icon sprite
│   ├── styles.css      # Desktop workspace layout and responsive styling
│   └── app.js          # Workspace routing, sample data, dialogs, filters, exports
├── assets/
│   ├── logo.png
│   ├── qr-katherine.svg
│   └── qr-kiel.svg
├── screenshots/        # 430 × 932 resident app previews
│   └── admin/          # 1280 × 890 workspace previews
└── README.md
```

## Notes

- Sample resident data is used throughout (Katherine C. Salvacion and family). The app is a prototype and has no backend.
- The workspace uses 48 sample visits and 12 tracked medicines, with no backend or cross-reload persistence.
- The QR codes encode demo verification URLs and are static SVG assets.
- To reset all local changes, use **Settings → Delete my account**, clear `bayugo-konsulta-app-v1` from browser storage, or run `localStorage.removeItem('bayugo-konsulta-app-v1')` in the console.
- Print/PDF actions use the browser print dialog. Choose “Save as PDF” to keep a digital copy.
- Design tokens were sampled from the Figma frames: navy `#0b2d8b`, sky `#dff0ff`, `#cce0f0`, peach `#fae1d2`, red `#e10600`.
