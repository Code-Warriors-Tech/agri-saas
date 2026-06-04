# Deploy AgriSaaS to Vercel

## Prerequisites

- GitHub repo: `code-warrior200/agri-saas`
- Vercel project: **agrisas** → https://agrisas.vercel.app
- PostgreSQL database (recommended: [Neon](https://neon.tech) free tier)

## 1. Database (Neon)

### Neon MCP in Cursor (this repo)

Project MCP config: `.cursor/mcp.json` (Neon remote server).

1. **Reload Cursor** (`Developer: Reload Window`)
2. **Settings → Tools & MCP** → enable **Neon**
3. Complete **OAuth** in the browser when prompted
4. In chat, ask: *List my Neon projects* or *Get connection string for my project*

One-command setup (run in your terminal, interactive): `npx neonctl@latest init`

### Manual connection string

1. Create a project at https://console.neon.tech
2. Copy the **connection string** (must include `?sslmode=require`)
3. In Vercel: **Project agrisas → Settings → Environment Variables**
4. Add:

| Name | Value | Environments |
|------|--------|--------------|
| `DATABASE_URL` | `postgresql://...?sslmode=require` | Production, Preview |
| `NEXTAUTH_SECRET` | Random secret (see below) | Production, Preview |

Generate a secret (PowerShell):

```powershell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
```

5. Push schema and seed (from your machine, with `DATABASE_URL` in a local `.env`):

```bash
npm run db:push
npm run db:seed
```

**Signup returns 500?** Usually the Neon schema was never applied. Each Vercel deploy runs `prisma db push` during build (see `vercel-build` in `package.json`). You can also run `npm run db:push` locally, then redeploy.

Use Neon’s **pooled** connection string for `DATABASE_URL` on Vercel. Add **`DIRECT_URL`** in local `.env` (non-pooler host) for `npm run db:push`.

### P1001 / "Can't reach database server" locally

Often caused by **VPN** (ProtonVPN, etc.) or a **cold** Neon compute:

1. Disconnect VPN and run `npm run db:push` again
2. Wake the DB: Neon Console → SQL Editor → `SELECT 1`
3. Ensure `.env` has both `DATABASE_URL` (pooler) and `DIRECT_URL` (direct)
4. Or sync schema from the cloud: `npm run db:push:remote` (runs `prisma db push` on Vercel’s network during deploy)

## 2. Vercel environment variables

**Required**

- `NEXTAUTH_SECRET` — already added via CLI for Production; add the same for **Preview** if you use preview URLs.
- `DATABASE_URL` — your Neon Postgres URL.

**Optional** (Google sign-in)

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

Set Google OAuth redirect URI to:

`https://agrisas.vercel.app/api/auth/callback/google`

## 3. Deploy

### Option A — Git (recommended)

Push to `main`; Vercel redeploys automatically if the repo is connected.

### Option B — Vercel CLI

```bash
npx vercel link --yes --project agrisas --scope abdulrahman-sadiqs-projects-277346a1
npx vercel --prod
```

## 4. Verify

1. Open https://agrisas.vercel.app/api/auth/session — should return JSON, not 500.
2. Sign in: `admin@greenplateau.ng` / `password123`

## Demo logins (after seed)

| Role | Email |
|------|--------|
| Admin | admin@greenplateau.ng |
| Farm Manager | amina@greenplateau.ng |
| Staff | ibrahim@greenplateau.ng |
| Viewer | fatima@greenplateau.ng |

Password: `password123`
