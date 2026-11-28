# Deployment (Gantt 5.3)

Staging uses free tiers and **fake data only**.

| Part | Service | Settings |
|---|---|---|
| Database | MongoDB Atlas (M0, Sydney region `ap-southeast-2`) | Create a database user; allow the Render outbound IPs |
| API | Render web service, root `server/` | Build `npm ci`, start `npm start`. Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (long random), `CLIENT_ORIGIN=https://<your-vercel-app>.vercel.app`, `COOKIE_SECURE=true` |
| Web app | Vercel, root `client/` | Framework Vite, build `npm run build`, output `dist`. Environment: `VITE_API_URL=https://<your-render-service>.onrender.com` |

Because the API and web app are on different domains in staging, the cookie must be `Secure`. If the browser blocks the cross-site cookie, put both behind one domain (for example a Vercel rewrite of `/api/*` to the Render URL) and leave `VITE_API_URL` empty.

After the first deploy, seed staging from your computer (it never uploads the spreadsheet to the repo):

```bash
cd server
MONGODB_URI="<atlas uri>" NODE_ENV=development npm run seed -- --excel /path/to/ALL_DEPT_FAKE_AU.xlsx
```

Local fallback for the Expo: run MongoDB, the API and `npm run build && npm run preview` in `client/` on the demo laptop.
