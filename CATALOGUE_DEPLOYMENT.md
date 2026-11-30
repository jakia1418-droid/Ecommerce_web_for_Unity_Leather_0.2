# Unity Leather Catalogue Deployment

## Launch scope
This deployment serves the Vite-built public catalogue only. Checkout/order submission remains disabled. The Express server, local JSON database, local uploads, legacy customer/admin sessions, and contact/order APIs are not deployed.

## Build
```bash
npm install
npm run lint
npm run build
```

## Deploy Hosting only
Run from the repository root in Firebase Cloud Shell or another trusted environment authenticated with an account that has access to Firebase project `utilitarian-sled-66shk`:

```bash
firebase deploy --only hosting --project utilitarian-sled-66shk
```

Do not run `firebase deploy` without `--only hosting`. Do not deploy Firestore rules or other Firebase resources as part of this catalogue launch.

## Expected URL
`https://utilitarian-sled-66shk.web.app`

## Launch limitations
- Product entries currently use sample catalogue data. Display them only as showcase/sample styles; confirm product, price, size, and availability with the showroom.
- Checkout and order submission are intentionally disabled.
- Express-backed contact forms, order tracking, account APIs, and admin CRUD are not part of this static hosting deployment.
- No live Firestore rules or Firebase authentication settings are changed by Hosting-only deployment.
