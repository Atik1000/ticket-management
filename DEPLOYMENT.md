# Deployment runbook — $0 hosting

Three free services hold up the whole stack:

| Layer    | Host              | Cost | Sleep behaviour                                       |
| -------- | ----------------- | ---- | ----------------------------------------------------- |
| Database | **Neon**          | $0   | Auto-pauses after ~5 min idle; first query is ~1 s    |
| Backend  | **Render**        | $0   | Spins down after 15 min idle; first request is ~30 s  |
| Frontend | **Vercel**        | $0   | Edge-cached, no sleep                                 |

Total cost: **$0**. Total clicks: **~25**. Total wait: **~10 minutes**.

Everything below is copy-paste. If your terminal can't paste a block, run the
lines one at a time.

---

## TL;DR runbook

```
1. Push this repo to GitHub                          (you, one command)
2. Click Render Blueprint, point it at the repo     (Render reads render.yaml,
                                                     spins up Postgres + API)
3. Click Vercel Import, point it at the repo        (Vercel auto-detects Next.js)
4. Paste Vercel URL into Render → CORS_ORIGIN + FRONTEND_URL → Save
5. Paste Render URL into Vercel → NEXT_PUBLIC_API_URL → Redeploy
6. Visit your Vercel URL. Sign up. Ship.
```

You're done. Steps below are the detailed version of each click.

---

## 0. Prereqs (one-time)

- GitHub account
- Render account (sign in with GitHub)
- Vercel account (sign in with GitHub)
- *(Optional)* Neon account — **skip if you use Render's bundled Postgres** (the
  blueprint already provisions one for you on the free tier)

---

## 1. Push to GitHub

This repo isn't on GitHub yet. From the project root:

```bash
# create the repo on github.com first (any name, public is fine)
git remote add origin https://github.com/<your-user>/ticket-board.git
git branch -M main
git push -u origin main
```

If you have the `gh` CLI installed and authenticated, this is one command:

```bash
gh repo create ticket-board --public --source=. --remote=origin --push
```

---

## 2. Deploy backend + database — one-click Render Blueprint

This repo ships a [`render.yaml`](./render.yaml) at the root. Render reads it
and provisions **the API and a free Postgres** in one go.

1. Go to **<https://dashboard.render.com/blueprints>**.
2. Click **"New Blueprint Instance"** → connect your GitHub → pick this repo.
3. Render parses `render.yaml` and shows two services:
   - `ticket-board-db` (Postgres)
   - `ticket-board-api` (Web Service)
4. It will ask you to fill the **`sync: false`** envs. Leave them blank for now
   — you'll fill `CORS_ORIGIN` and `FRONTEND_URL` after step 3, and the rest are
   optional.
5. Click **Apply**. Build takes ~3–5 minutes.
6. When it's green, note the service URL — something like
   `https://ticket-board-api-xxxx.onrender.com`.

> Swagger should be live at `https://<that-url>/docs`. If it loads, the API
> works.

### What the blueprint does for you

- Generates `JWT_ACCESS_SECRET` + `JWT_REFRESH_SECRET` automatically.
- Wires `DATABASE_URL` to the bundled Postgres.
- Runs `prisma migrate deploy` on every boot — your schema is always up to date.
- Health check at `/docs` so Render restarts the service if Nest dies.

### Alternative: Railway

The repo also includes `apps/backend/railway.json`. If you prefer Railway:

1. <https://railway.app> → **New Project → Deploy from GitHub repo**.
2. **Root directory:** `apps/backend`.
3. Add a Postgres plugin (or paste a Neon URL into `DATABASE_URL`).
4. Add the same env vars Render uses. Generate a public domain.

---

## 3. Deploy frontend — Vercel

1. <https://vercel.com/new> → **Import** your GitHub repo.
2. **Root Directory:** `apps/frontend` (Vercel detects Next.js automatically).
3. Add the env var:
   | Key                   | Value                                              |
   | --------------------- | -------------------------------------------------- |
   | `NEXT_PUBLIC_API_URL` | the Render URL from step 2, e.g. `https://ticket-board-api-xxxx.onrender.com` |
4. Click **Deploy**. ~90 seconds later you have
   `https://ticket-board-<random>.vercel.app`.

### Alternative: Vercel CLI

If you'd rather deploy from your terminal:

```bash
npm i -g vercel
cd apps/frontend
vercel             # walk through the prompts (creates project)
vercel env add NEXT_PUBLIC_API_URL production
# paste the Render URL
vercel --prod      # promote to production
```

---

## 4. Wire CORS + reset-link base URL

Go back to **Render** → your `ticket-board-api` service → **Environment**:

| Key            | Value                                            |
| -------------- | ------------------------------------------------ |
| `CORS_ORIGIN`  | `https://ticket-board-<random>.vercel.app`       |
| `FRONTEND_URL` | `https://ticket-board-<random>.vercel.app`       |

Save → Render redeploys automatically (~1 min). Visit your Vercel URL, sign up,
create a board. Done.

---

## 5. Seed demo accounts (optional)

The schema starts empty. To get the three demo accounts from the README:

**Render shell**: dashboard → service → **Shell** tab →

```bash
npx prisma db seed
```

**Local against the Neon DB**:

```bash
cd apps/backend
DATABASE_URL='postgresql://...your-prod-url...' npm run db:seed
```

---

## 6. Free domain (optional)

You already have working URLs (`*.vercel.app` and `*.onrender.com`). If you
want a friendlier name, here are the actually-free options in 2026 — Freenom
shut down registrations, so the old `.tk`/`.ml` trick is gone.

| Provider                          | TLD          | Cost | Approval | Notes                            |
| --------------------------------- | ------------ | ---- | -------- | -------------------------------- |
| **EU.org**                        | `you.eu.org` | $0   | ~2–3 wks | ICANN-recognized, real DNS       |
| **is-a.dev** (community GitHub)   | `you.is-a.dev` | $0 | minutes  | Free, PR-based, dev-only         |
| **js.org** (open-source projects) | `you.js.org` | $0   | days     | Must be an OSS project           |
| **Cloudflare Pages domain**       | `you.pages.dev` | $0 | instant  | Auto, locked to CF Pages         |
| **Vercel project alias**          | `you-anything.vercel.app` | $0 | instant | Just rename your Vercel project |

### Recommended path: get a real-looking domain in minutes — **is-a.dev**

1. Fork <https://github.com/is-a-dev/register>.
2. Add a file `domains/yourname.json`:
   ```json
   {
     "owner": { "username": "<your-github>", "email": "you@example.com" },
     "record": { "CNAME": "cname.vercel-dns.com" }
   }
   ```
3. Open a PR. Once merged you get `yourname.is-a.dev` pointing at Vercel.
4. In **Vercel → Project → Settings → Domains**, add `yourname.is-a.dev` —
   Vercel auto-issues an SSL cert.
5. Update Render `CORS_ORIGIN` + `FRONTEND_URL` to the new domain and redeploy.

### Subdomain for the API

`api.yourname.is-a.dev` works the same way — add a second `CNAME` record
pointing to `<your-render-app>.onrender.com`, then in Render → Service →
**Settings → Custom Domain**, add `api.yourname.is-a.dev`.

### Cloudflare in front (free, optional)

If you own a domain elsewhere (Namecheap, Porkbun, etc.), point the
nameservers at Cloudflare's free plan, add the CNAMEs above, leave the orange
cloud **off** for the apex initially. Cloudflare gives you free SSL, caching,
and DDoS protection.

---

## 7. Auto-deploys (free, included)

- **Vercel**: every push to `main` deploys to production; every PR gets a
  preview URL. Nothing to configure.
- **Render**: every push to `main` triggers a build. The blueprint set this up
  automatically.

If you want a CI gate before either of those fires, drop the bundled
`.github/workflows/ci.yml` in place (see below).

---

## 8. GitHub Actions CI (optional but cheap)

The repo ships a `.github/workflows/ci.yml` that runs `nest build` and
`next build` on every PR — free on public repos. No setup needed; just push.

---

## 9. Local Docker (no cloud at all)

```bash
docker-compose up --build
```

Postgres + backend + frontend, all on `localhost:3000`/`4000`/`5432`. Useful
for offline demos.

---

## 10. Day-2 ops — env reference

| Env                                | Where        | What it does                                      |
| ---------------------------------- | ------------ | ------------------------------------------------- |
| `DATABASE_URL`                     | backend      | Postgres connection (Neon needs `?sslmode=require`) |
| `JWT_ACCESS_SECRET` / `_REFRESH_`  | backend      | Auto-generated by Render. Rotate to invalidate sessions. |
| `JWT_ACCESS_TTL` / `_REFRESH_TTL`  | backend      | Defaults `15m` / `7d`                             |
| `CORS_ORIGIN`                      | backend      | Comma-separated list of allowed FE origins        |
| `FRONTEND_URL`                     | backend      | Base URL used in password-reset + verify emails   |
| `THROTTLE_TTL` / `THROTTLE_LIMIT`  | backend      | Global rate limit (defaults: 100 req / 60 s)      |
| `UPLOAD_DIR`                       | backend      | Where attachments go on disk (volume-mounted)     |
| `UPLOAD_MAX_BYTES`                 | backend      | Multer file-size cap (default 10 MB)              |
| `SMTP_*`                           | backend      | Real email delivery. Leave `SMTP_HOST` blank to log to stdout. |
| `ANTHROPIC_API_KEY`                | backend      | Enables AI board summaries (`/ai/boards/:id/summary`) |
| `NEXT_PUBLIC_API_URL`              | frontend     | Backend base URL. **Must be set at Vercel build time** — redeploy after changing. |

---

## Troubleshooting

| Symptom                                          | Fix                                                                  |
| ------------------------------------------------ | -------------------------------------------------------------------- |
| `P1001 Can't reach database server`              | Check `DATABASE_URL`. Neon needs `?sslmode=require`.                 |
| `Migration not applied` on first request         | Start command must include `npx prisma migrate deploy`.              |
| `CORS error` in browser console                  | Set `CORS_ORIGIN` to your exact Vercel URL (with `https://`, no trailing `/`). |
| Frontend says "Network error" against the API    | `NEXT_PUBLIC_API_URL` must be set at **build time** in Vercel — redeploy after changing. |
| Render service shows "spinning up" for 30 s      | Free dyno waking from sleep. Hit it more often, upgrade, or move to Railway. |
| Email reset link points to `localhost:3000`      | Set `FRONTEND_URL` in Render to your Vercel URL.                     |
| `bcrypt` build error on Render                   | Handled by the Dockerfile (`apk add python3 make g++`) but Render's native builder also works — try `npm install --build-from-source`. |
| WebSocket fails (`/ws` 400)                      | Make sure `CORS_ORIGIN` allows the Vercel origin. Render free tier supports WS. |
