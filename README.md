# ss-social

Anonymous single-college community platform built with **React 19**, **Vite**, **Tailwind CSS v4**, and **Firebase (Auth + Firestore)**.

## Project Structure

```text
ss-social/
├── index.html                  # App entry HTML (dark mode default, Outfit & IBM Plex Mono fonts)
├── package.json                # Scripts & dependencies
├── vite.config.ts              # Vite build & preview config (ESM-safe)
├── tsconfig.json               # TypeScript configuration
├── firebase-applet-config.json # Default Firebase web config (can be overridden via .env)
├── firebase.json               # Firebase Hosting + Firestore deployment config
├── .firebaserc                 # Firebase default project alias
├── firestore.rules             # Deployed Firestore security rules
├── vercel.json                 # Vercel SPA deployment config
├── netlify.toml                # Netlify SPA deployment config
├── .env.example                # Optional environment variable overrides
├── public/
│   └── favicon.svg             # ss-social favicon
└── src/
    ├── main.tsx                # React mount + ErrorBoundary
    ├── App.tsx                 # App shell, routing, auth, and live feed state
    ├── index.css               # Tailwind v4 + light/dark design tokens
    ├── types.ts                # Shared types, limits, and handle helpers
    ├── vite-env.d.ts           # Vite & env type declarations
    ├── lib/
    │   ├── firebase.ts         # Firebase initialization (env vars or JSON fallback)
    │   └── firestoreService.ts # Firestore queries & mutations
    └── components/
        ├── AnonAvatar.tsx
        ├── AuthOnboardingModal.tsx
        ├── BrandLogo.tsx
        ├── Composer.tsx
        ├── EditPostModal.tsx
        ├── ErrorBoundary.tsx
        ├── ExploreGrid.tsx
        ├── GuidelinesView.tsx
        ├── HomeHighlightsRail.tsx
        ├── ModerationConsole.tsx
        ├── PostCard.tsx
        ├── ProfileView.tsx
        ├── ReportModal.tsx
        └── ThreadDrawer.tsx
```

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Optional `.env` Overrides

If you omit `firebase-applet-config.json` or connect your own Firebase project, copy `.env.example` to `.env` and fill in the `VITE_FIREBASE_*` values.

### Verify Before Deploying

```bash
npm run lint
npm run lint:rules
npm run build
```

## Deploy

### Firebase Hosting + Firestore Rules

```bash
npm install -g firebase-tools
firebase login
npm run deploy:firebase
```

### Vercel

Import the repository directly—`vercel.json` configures `npm run build`, `dist`, and SPA rewrites automatically.

### Netlify

Import the repository directly—`netlify.toml` configures `npm run build`, `dist`, and SPA redirects automatically.
