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

| Route | Screen |
| --- | --- |
| `#home` | Home / dashboard |
| `#notifications` | Notifications |
| `#qr` | My health QR |
| `#family` | Family tree |
| `#dependent` | Dependent details |
| `#vaccination` | Vaccination card |
| `#history` | Medical history |
| `#services` | Health services |
| `#book` | Book appointment |
| `#records` | Health records |
| `#appointments` | My appointments |
| `#profile` | Profile |

The bottom navigation covers Home, Notifications, My QR, and Profile. Detail screens hide the bottom navigation and show a back button, matching the Figma frames.

## Functional flows

- **Appointment booking** — service and patient selection, date/time, symptom checkboxes, notes, consent validation, duplicate-slot guard, confirmation card with reference number and QR.
- **Appointments** — upcoming/past tabs, cancel with confirmation, status badges.
- **Notifications** — category filters, unread-only filter, mark all read, notification detail sheet with contextual actions.
- **Family tree** — connected family cards, shared/dependent record access, pending invitations, add-family-member form.
- **Dependent details** — main info and immunization tracker tabs, QR, vaccination certificate link.
- **Health records** — member switcher, E-Reseta, medical certificate, vaccination record, printable document modal.
- **Vaccination card** — printable/downloadable certificate, print-optimized A4 layout.
- **Profile** — editable personal information, notification settings, privacy sheet, help sheet, data export.
- **My QR** — downloadable health QR.
- **Persistence** — profile, appointments, pending family members, notification reads, and settings are stored in `localStorage` under `bayugo-konsulta-app-v1`.

## Structure

```
bayugo-app/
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
