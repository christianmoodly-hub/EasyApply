# ApplyReady

Vite, React, and Firebase site for ApplyReady. The home page sells CV and university-application packages. The free learner journey lives at `/journey`.

## Environment

Create a `.env` file in the repo root with the Firebase web app keys:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Copy the values from Firebase Console → Project settings → Your apps. The site will not sign in, save a journey, or place an order until these are set.

## Run the site

```
npm install
npm install --prefix functions
npm run dev
```

Open `http://127.0.0.1:5173`. `npm run preview` serves the production build after `npm run build`.

## Tests

Unit tests (journey matching, catalogue refresh, statement parsing, and the statement-read limit):

```
npm test
```

Firestore and Storage rules tests. These need the Firebase CLI, Java, and the Firestore and Storage emulators:

```
npm install -g firebase-tools
firebase login
npm run test:rules
```

`npm run test:rules` starts the emulators for project `demo-easyapply` and runs `tests/rules.test.ts`.

## Deploy

Sign in and select the project, then deploy hosting, rules, and the Cloud Functions:

```
firebase login
firebase use easyapply-8d69f
npm run build
firebase deploy --only hosting,firestore:rules,storage,functions
```

`npm run deploy` builds the site and deploys hosting, Firestore rules, and Storage rules. Deploy functions separately with `firebase deploy --only functions` when you use that script.

## Enable the Vision API

Statement reading uses Cloud Vision. Enable it on the same Google Cloud project, with billing on:

```
gcloud services enable vision.googleapis.com --project easyapply-8d69f
```

Or open [Cloud Vision API](https://console.cloud.google.com/apis/library/vision.googleapis.com?project=easyapply-8d69f) and click Enable. Then deploy the functions. Until Vision is on, learners can still type their marks.

## Catalogue

Check the sheets, then import after you have reviewed them:

```
npm run catalogue:check
firebase login
npx vite-node scripts/import-catalogue.ts --import
```

Import uses the Firebase Admin SDK when credentials are available, otherwise the signed-in Firebase CLI session.

Monthly drafts (does not publish):

```
npm run catalogue:refresh
```
