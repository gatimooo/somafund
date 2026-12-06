# Deploying the client

The client is a static React (Vite) app hosted on **Vercel**. Live at https://somafund.vercel.app.

## Vercel settings

| Setting | Value |
|---|---|
| Framework preset | Vite |
| Root Directory | `client` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

## Environment variable

| Variable | Value |
|---|---|
| `VITE_API_URL` | `https://somafund.onrender.com` (no trailing slash) |

Vite writes this value into the built files, so **after changing it you must redeploy** the client. For local development, put `VITE_API_URL=http://localhost:3000` in `client/.env.local`.

## vercel.json

`vercel.json` does two jobs:

- **Rewrites** every path to `index.html`, so a page refresh on `/applications/3` or `/bookings` works.
- **Security headers**, including a strict Content-Security-Policy. Its `connect-src` lists the API's address. **If the API address ever changes, update it there too**, or the browser will block every request.

## Deploying changes

Merging to `main` redeploys automatically, usually within a minute.

## Checking it works

```
curl -sI https://somafund.vercel.app | grep -i "content-security-policy\|x-frame-options\|strict-transport"
```

Then open the site, register, and book a slot.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| "Cannot reach the server" | The API is waking up (free plan, up to a minute), or the API's `CORS_ORIGIN` does not match this site's address |
| Pages load but no data appears after changing the API address | `VITE_API_URL` was changed without a redeploy, or `connect-src` in `vercel.json` still has the old address |
| 404 when refreshing a page | The rewrite rule in `vercel.json` is missing |
| Signed out unexpectedly | Sessions last 24 hours. The app then asks you to sign in again |
