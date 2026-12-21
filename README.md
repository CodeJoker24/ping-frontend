# PING — Frontend

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socketdotio&logoColor=white)
![Vercel](https://img.shields.io/badge/Hosted%20on-Vercel-000000?logo=vercel&logoColor=white)

**Repository:** https://github.com/CodeJoker24/ping-frontend.git  
**Live app:** https://ping-frontend-two.vercel.app  
**Backend repository:** https://github.com/CodeJoker24/ping-backend.git  
**Live API:** https://ping-backend-f4fe.onrender.com

---

## Overview

PING is a real-time team chat application. This repository contains the React single-page app: an editorial landing page, JWT-based auth screens, and a WhatsApp-inspired chat workspace built around direct messages, channels, groups, reactions, attachments, and live presence.

The frontend never holds the Supabase service-role key. All privileged data access happens through the [PING backend](https://github.com/CodeJoker24/ping-backend.git).

```mermaid
flowchart LR
  Landing[/ and auth routes/] --> Login[Token in localStorage]
  Login --> Chat[/chat protected route/]
  Chat --> REST[Axios + Bearer JWT]
  Chat --> WS[Socket.IO + JWT handshake]
  REST --> API[PING backend]
  WS --> API
```

---

## Table of contents

- [Features](#features)
- [Design system](#design-system)
- [Tech stack](#tech-stack)
- [Repository structure](#repository-structure)
- [Routes](#routes)
- [Local setup](#local-setup)
- [Environment variables](#environment-variables)
- [Authentication and session handling](#authentication-and-session-handling)
- [Chat experience](#chat-experience)
- [Data flow](#data-flow)
- [Deployment on Vercel](#deployment-on-vercel)
- [Troubleshooting](#troubleshooting)
- [Scripts](#scripts)

---

## Features

### Product

- Editorial, asymmetric landing page with a realistic chat mockup and numbered feature strip.
- Login, registration, and password-reset flows on a shared auth shell.
- Responsive chat workspace:
  - **Mobile:** chat list and conversation are separate full-screen views with a back arrow.
  - **Desktop:** chat list and conversation stay side by side, like WhatsApp Web.
- Direct messages, channels, and groups.
- Contacts, channel creation, group creation, and group membership views.
- Profile editing and theme switching.

### Messaging

- Realtime send, edit, delete, and emoji reactions.
- Emoji picker and quick reactions.
- `@mentions` with highlighting and member suggestions.
- Image/file attachments uploaded through the backend.
- Single/double ticks, in-bubble timestamps, and seen-by counts.
- Typing indicators and online presence.
- Desktop notifications with permission handling.
- Infinite scroll for older messages with scroll-position preservation.
- Global search with **This room / All rooms** scope and room labels on results.

### Chat list

- Own `ping` logo/wordmark at the top.
- Search across chats by name or latest message preview.
- Filter chips: **All**, **Unread**, **Favourites**, **Groups**.
- Bottom tabs: **Chats**, **Channels**, **Groups**.
- Floating **+** action for `New chat`, `New channel`, and `New group`.
- Per-room last-message previews, timestamps, unread badges, and favourite stars.
- Favourites persist in `localStorage` per user.

---

## Design system

The app uses a focused three-colour identity:

| Token | Hex | Usage |
|---|---|---|
| Signal blue | `#0057FF` | Primary actions, outgoing bubbles, active states |
| Porcelain | `#F8F7F4` | Light surfaces and landing-page base |
| Soft slate | `#E2E8F0` | Borders, dividers, quiet UI |

Additional notes:

- The landing page stays porcelain in both themes.
- Light auth surfaces use the palette; dark auth uses `#060910` / `#0B1120`.
- Chat colours are scoped through `.ping-chat` CSS variables so the chat can differ from marketing/auth pages.
- Dark mode is the default unless `localStorage.theme` says otherwise.
- Bubble tails, dotted chat wallpaper, date pills, and safe-area padding support the WhatsApp-style mobile arrangement.

---

## Tech stack

| Layer | Technology |
|---|---|
| UI | React 19 |
| Build | Vite 8 |
| Styling | Tailwind CSS 4 + custom CSS variables |
| Routing | React Router 7 |
| HTTP | Axios |
| Realtime | `socket.io-client` 4 |
| Icons | Lucide React |
| Notifications | `react-hot-toast`, Sweetalert2 |
| Supabase | `@supabase/supabase-js` (public/anon use only) |

---

## Repository structure

```text
frontend/
├── index.html                 # Vite entry HTML
├── vercel.json                # SPA rewrite to index.html
├── vite.config.js             # Vite + React plugin
├── tailwind.config.js
├── postcss.config.js
├── eslint.config.js
├── .env.example               # Safe configuration template
└── src/
    ├── main.jsx               # React root
    ├── App.jsx                # Routes, theme bootstrap, online/offline toasts
    ├── index.css              # Palette, chat variables, utility CSS
    ├── App.css
    ├── lib/
    │   ├── api.js             # Axios instance + Bearer interceptor
    │   ├── socket.js          # Single Socket.IO client
    │   ├── db.js              # Public Supabase client
    │   ├── theme.js           # Theme application helpers
    │   └── emojis.js          # Emoji/quick-reaction sets
    ├── components/
    │   ├── AuthShell.jsx      # Shared auth layout
    │   ├── ChatList.jsx       # Logo, search, filters, rows, tabs, FAB
    │   ├── ChatHeader.jsx     # Room header, search, mobile menu
    │   ├── MessageList.jsx    # Bubbles, dividers, receipts, infinite scroll
    │   ├── MessageInput.jsx   # Composer, emoji, attachments, mentions
    │   ├── AddFriendModal.jsx
    │   ├── CreateChannelModal.jsx
    │   ├── CreateGroupModal.jsx
    │   ├── GroupSettingsModal.jsx
    │   ├── EditProfileModal.jsx
    │   ├── EmojiPicker.jsx
    │   └── ProtectedRoute.jsx
    └── pages/
        ├── LandingPage.jsx
        ├── LoginPage.jsx
        ├── RegisterPage.jsx
        ├── ResetPasswordPage.jsx
        └── ChatPage.jsx       # Workspace state and realtime orchestration
```

---

## Routes

| Path | Access | Description |
|---|---|---|
| `/` | Public | Editorial landing page |
| `/login` | Public | Sign in |
| `/register` | Public | Create account |
| `/reset-password` | Public | Redeem reset token and set a new password |
| `/chat` | Protected | Main chat workspace |

`ProtectedRoute` redirects unauthenticated visitors to `/login`.

---

## Local setup

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```

Set `VITE_API_BASE_URL` to your local backend:

```text
VITE_API_BASE_URL=http://localhost:4000
```

Start Vite:

```powershell
npm run dev
```

Open http://localhost:5173.

---

## Environment variables

Copy `.env.example` to `.env`. **Never commit `.env`.**

| Variable | Required | Description |
|---|---:|---|
| `VITE_API_BASE_URL` | Yes | Backend base URL. Production: `https://ping-backend-f4fe.onrender.com`. |
| `VITE_SOCKET_URL` | No | Socket override. Falls back to `VITE_API_BASE_URL`. |
| `VITE_SUPABASE_URL` | Yes | Supabase project URL used by the public client. |
| `VITE_SUPABASE_ANON_KEY` | Yes | Publishable/anon key only. Safe to expose in browser code. |
| `VITE_SUPABASE_STORAGE_BUCKET` | No | Attachment bucket name. Defaults to `attachments`. |

> [!WARNING]
> Never put `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, or any `sb_secret_...` value in a `VITE_` variable. `VITE_*` values are bundled into browser JavaScript.

---

## Authentication and session handling

1. `POST /api/auth/login` or `/api/auth/register` returns a JWT.
2. The token and user are stored in `localStorage`.
3. `src/lib/api.js` attaches `Authorization: Bearer <token>` to every REST request.
4. `src/lib/socket.js` sends the same token in the Socket.IO handshake and `setup` event.
5. Logout clears the local session and disconnects/reconnects the socket as needed.
6. Password reset uses a separate server-issued token and the `/reset-password` route.

---

## Chat experience

### Chat list arrangement

Top to bottom:

1. `ping` logo/wordmark plus theme toggle and account menu.
2. Search input.
3. Filter chips: `All`, `Unread`, `Favourites`, `Groups`.
4. Stacked conversation rows with avatar/icon, name, preview, time, unread badge, and star.
5. Bottom tabs: `Chats`, `Channels`, `Groups`.
6. Floating **+** button with `New chat`, `New channel`, `New group`.

`Chats` is the full list (DMs, channels, and groups). The `Channels` and `Groups` tabs narrow it down. Filters apply on top of the active tab.

### Conversation arrangement

- **Mobile:** selecting a row replaces the chat list with the conversation; the header back arrow returns to the list.
- **Desktop:** both panels remain visible.
- Messages use grouped bubbles with tails, date divider pills, in-bubble timestamps, and ticks.
- The composer supports multiline input, `Enter` to send, `Shift+Enter` for newline, emoji, attachments, mentions, and inline editing.

### Unread behaviour

Unread state is visibility-aware:

- On mobile, a room counts as read only while its conversation screen is open and the tab is visible.
- While on the chat list, incoming messages increment the badge and update the preview.
- Returning to the app with a conversation open clears that room's badge.
- Desktop keeps the conversation visible, so normal read behaviour applies.

### Infinite scroll

`MessageList` watches scroll position near the top and calls the backend history endpoint with `before` and `limit`. Older messages are deduplicated and prepended while scroll height is restored so the view does not jump.

### Global search

The search panel in `ChatHeader` has a scope toggle:

- **This room** — searches the active `roomId`.
- **All rooms** — omits `roomId`; the backend derives accessible rooms from the authenticated user's memberships.

Results include `roomName` / `roomType`. Clicking a result switches rooms, loads history, and scrolls/highlights the message.

---

## Data flow

| Concern | Source of truth |
|---|---|
| Auth token | `localStorage.token` |
| Current user | `localStorage.user` + profile refresh |
| REST data | Axios responses from PING backend |
| Realtime updates | Socket.IO events |
| Unread counts | `localStorage.ping_unread_<userId>` |
| Favourites | `localStorage.ping_favorites_<userId>` |
| Theme | `localStorage.theme` |
| Attachments | Backend upload endpoint → Supabase Storage public URL |

The frontend derives no privileged identity from the client. All user IDs used for REST/Socket operations originate from the stored authenticated user or server responses.

---

## Deployment on Vercel

1. Import this repository into Vercel.
2. Framework preset: **Vite**.
3. Root directory: `frontend`.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Add the [environment variables](#environment-variables).
7. `vercel.json` already rewrites all routes to `/index.html` for client-side routing.

Production values:

```text
VITE_API_BASE_URL=https://ping-backend-f4fe.onrender.com
VITE_SUPABASE_URL=<your-supabase-url>
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

After deployment, hard-refresh the browser to clear stale cached bundles.

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Empty chat list | Backend key is not a secret key, or account has no memberships | Check Render log for `kind":"secret"`, then log out/in |
| `401` from API | Missing/expired token | Log in again |
| CORS error in console | Vercel origin missing from backend `CLIENT_URL` | Add origin to backend env and redeploy |
| Mobile unread badge missing | Old bundle cached | Hard-refresh after Vercel deploy |
| New chat cannot find user | Username search is exact/partial; user not registered | Confirm the other account exists |
| Channel creation fails | Name too long/invalid or duplicate | Use lowercase letters, numbers, hyphens; max 50 chars |
| Attachments fail | File over 10 MB or unsupported type | Use allowed types: images, plain text, PDF, ZIP |
| First request slow | Render free-tier cold start | Retry after about a minute |
| Auth screen looks wrong in light mode | Theme override issue | Clear `localStorage.theme` or toggle twice |

---

## Scripts

```powershell
npm run dev     # Start Vite dev server
npm run build   # Production build into dist/
npm run lint    # ESLint
npm run preview # Preview the production build
```

The build may warn about a chunk larger than 500 kB. This is non-blocking; route-level code splitting can be added later if needed.

---

## License

© PING contributors. All rights reserved.
