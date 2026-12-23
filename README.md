# ApplyReady

Vite + React site for CV packages and the Grade 12 learner journey. Firebase holds accounts, orders, files, and the course catalogue.

Local testing uses the Firebase emulators. That is simpler than a second Firebase project: the repo already has emulator rules tests, and the emulators need no extra Google project, billing, or live keys.

## Fresh clone to a working local test

You need Node 22, Java 25, and npm. `firebase-tools` 16 requires Java 25.

1. Install dependencies.

```bash
npm ci
npm ci --prefix functions
```

2. Start the Auth, Firestore, Storage, and Functions emulators. Leave this terminal open.

```bash
npm run emulators
```

3. In a second terminal, load the catalogue into the emulator.

```bash
npm run catalogue:import:emulator
```

4. In a third terminal, start the site against the emulators.

```bash
npm run dev:emulator
```

5. Open [http://127.0.0.1:5173](http://127.0.0.1:5173).

Use email and password on the emulator. Google sign-in needs the live Auth project. Statement reading still calls Cloud Vision, so typed marks are the reliable local path.

## Catalogue commands

Check the sheets without writing:

```bash
npm run catalogue:check
```

Load the catalogue into the emulator you are testing against:

```bash
npm run catalogue:import:emulator
```

Load the catalogue into the live project after Application Default Credentials are set:

```bash
gcloud auth application-default login
npm run catalogue:import
```

Or point `GOOGLE_APPLICATION_CREDENTIALS` at a service-account JSON file. Keep that file out of git. The ignored filename is `service-account.json`.

## Other checks

```bash
npm test
npm run test:rules
npm run build
```

Stop `npm run emulators` before `npm run test:rules`. Both use Firestore port 8080 and Storage port 9199.

## Live Firebase

`npm run dev` talks to the live project. Copy the web app keys into `.env.local`:

```bash
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Do not set `VITE_USE_EMULATORS=true` for that live run.
