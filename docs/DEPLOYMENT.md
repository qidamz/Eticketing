# Deployment Guide — Google Sheets, Google Apps Script & Vercel

## Step 1: Prepare Google Sheets + Apps Script

1. Create a new Google Sheet (e.g., `NEXORA_3D_BOOKING_DB`).
2. Open **Extensions → Apps Script**.
3. Copy the contents of `gas/Code.gs`, `gas/SetupSheets.gs`, and `gas/appsscript.json` into the Apps Script project.
4. In the Apps Script editor, select `setupNexoraSheets` and click **Run** once to create all 23 sheets and seed demo data safely.
5. (Optional) Open **Project Settings → Script Properties** and set:
   - `SPREADSHEET_ID`: your Google Sheet ID
   - `GAS_API_TOKEN`: a strong random secret string
6. Click **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone`
7. Copy the deployed **Web app URL** (`https://script.google.com/macros/s/.../exec`).

---

## Step 2: Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: NEXORA 3D BOOKING platform"
git branch -M main
git remote add origin https://github.com/<your-username>/nexora-3d-booking.git
git push -u origin main
```

---

## Step 3: Deploy Frontend + Serverless Proxy to Vercel

1. Import your GitHub repository into **Vercel**.
2. Vercel auto-detects `vercel.json` (`vite` framework, `npm run build`, output `dist`, `/api/*` serverless functions).
3. Add **Environment Variables** in Vercel Project Settings:
   - `GAS_WEBAPP_URL` = your Google Apps Script Web App URL
   - `GAS_API_TOKEN` = matching secret if configured in Script Properties
4. Deploy! All browser calls go to `/api/gas` on your Vercel domain and never expose `GAS_WEBAPP_URL` or `GAS_API_TOKEN` in client JavaScript.
