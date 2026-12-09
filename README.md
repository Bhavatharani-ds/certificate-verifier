# Student Certificate Verification Portal (SCVP)

**One Platform. Trusted Academic Credentials.**

A full-stack centralized academic credential authentication platform connecting **Colleges**, **Universities**, **Students**, **Companies / Recruiters**, and **Super Administrators**. Built with React.js (Vite + Tailwind CSS), Node.js / Express.js, Supabase PostgreSQL, JWT authentication, bcrypt password hashing, private file storage, immutable audit logging, and byte-level **SHA-256 cryptographic hashing**.

---

## 1. Project Folder Structure

```text
Project/
├── package.json
├── README.md
├── backend/
│   ├── .env.example
│   ├── .gitignore
│   ├── package.json
│   ├── storage/
│   │   └── certificates/          # Private non-public storage (never served statically)
│   ├── src/
│   │   ├── app.js                 # Express app, Helmet, CORS, rate limiters, sanitization
│   │   ├── server.js              # HTTP/HTTPS-ready entrypoint & graceful shutdown
│   │   ├── config/
│   │   │   ├── supabase.js        # Supabase service client and connection check
│   │   │   └── env.js             # Environment config & production secret checks
│   │   ├── controllers/           # Role-specific controllers (auth, superAdmin, college, university, student, company, public)
│   │   ├── middleware/            # JWT auth, RBAC, CAPTCHA, Multer magic-byte upload, rate limiters, NoSQL sanitizer
│   │   ├── routes/                # Express route modules
│   │   ├── seed/seedData.js       # Realistic demo seed script with real PDFs & SHA-256 hashes
│   │   └── utils/                 # SHA-256 hashing, ID counters, bcrypt helpers, audit logging
│   ├── supabase/schema.sql        # PostgreSQL tables, counters, and immutability triggers
│   └── tests/
│       └── scvp.test.js           # Dependency-free Node.js tests for API and certificate utilities
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx                # 18+ connected routes with RBAC & forced password change guards
        ├── index.css
        ├── main.jsx
        ├── api/client.js          # Axios client with Bearer token interceptor
        ├── context/AuthContext.jsx
        ├── components/            # Navbar, Footer, DashboardLayout, ProtectedRoute, CaptchaWidget, StatusBadge, CertificatePreviewModal
        └── pages/                 # All 18+ required pages & role dashboards
```

---

## 2. Prerequisites

- **Node.js** v18+ (LTS v20+ recommended) and **npm**
- A Supabase project with the SQL in `backend/supabase/schema.sql` applied

---

## 3. Environment Configuration

1. **Backend environment variables**:
   Copy `backend/.env.example` to `backend/.env` and update secrets as needed:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Key variables in `backend/.env`:
   - `PORT=5001`
   - `CLIENT_URL=http://localhost:5173`
   - `SUPABASE_URL=https://<project-ref>.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY=<service-role-key>`
   - `JWT_SECRET=<strong-64-char-random-string>`
   - `CAPTCHA_SECRET=<strong-random-string>`
   - `CAPTCHA_PROVIDER=builtin` (`builtin` works offline out-of-the-box; set to `turnstile` or `recaptcha` with respective secret keys for external CAPTCHA providers)
   - `MAX_FILE_SIZE_MB=5`
   - `STORAGE_DIR=./storage/certificates`

2. **Frontend environment variables**:
   Copy `frontend/.env.example` to `frontend/.env` (optional for local dev since Vite proxies `/api` to `http://localhost:5001`):
   ```bash
   cp frontend/.env.example frontend/.env
   ```

---

## 4. Installation & Running Locally

1. **Install dependencies** (from project root):
   ```bash
   npm run install:all
   ```
   *(Or run `npm install` separately inside `backend/` and `frontend/`.)*

2. **Prepare Supabase** by creating a project and running `backend/supabase/schema.sql` in its SQL Editor.

3. **Seed realistic sample data** (clearly marked as demo records):
   ```bash
   npm run seed
   ```

4. **Start the Backend API** (Terminal 1):
   ```bash
   npm run dev:backend
   ```
   Backend runs at `http://localhost:5001`.

5. **Start the Frontend** (Terminal 2):
   ```bash
   npm run dev:frontend
   ```
   Frontend runs at `http://localhost:5173`.

---

## 5. Demo Login Accounts

All seeded demo records and accounts are explicitly tagged as **DEMO** in the database and UI.

| Role | Login Page | Username / Email | Password | Notes |
|---|---|---|---|---|
| **Super Admin** | `/login/super-admin` | `superadmin@scvp.edu` | `Admin@SCVP2026!` | Full governance, institution approvals, audit logs |
| **University Admin** | `/login/university` | `uniadmin@ntu.edu` | `UniAdmin@2026!` | National Technical University (`INST-00001`) |
| **College Admin (1)** | `/login/college` | `collegeadmin@stxavier.edu` | `College@2026!` | St. Xavier College (`INST-00002`) |
| **College Admin (2)** | `/login/college` | `admin@horizon.edu` | `Horizon@2026!` | Horizon Institute (`INST-00003`) |
| **Company / Recruiter** | `/login/company` | `hr@apexglobal.com` | `Company@2026!` | Apex Global Technologies |
| **Student (Active)** | `/login/student` | `STU2026001` | `Student@2026!` | Aarav Sharma (password already updated) |
| **Student (First Login)** | `/login/student` | `STU2026002` | `Priya Nair` | Temporary password = full name; forces password change |

### Sample Certificate IDs for Verification Testing
- `CERT-SC-2026-00001` — `VERIFIED` (Aarav Sharma, Degree Certificate)
- `CERT-SC-2026-00002` — `PENDING` (Aarav Sharma, Consolidated Marksheet awaiting University Admin approval)
- `CERT-SC-2026-00003` — `REVOKED` (Priya Nair, Provisional Certificate)
- `CERT-SC-2026-00004` — `VERIFIED` (Rohan Verma, Horizon Institute)

---

## 6. Testing Instructions

The backend tests use Node's built-in test runner to check byte-level SHA-256 tamper detection, supported upload signatures, and the health endpoint. They do not require a live Supabase project.

Run the tests:
```bash
npm test
```

---

## 7. Security Architecture Highlights

- **SHA-256 from Exact File Bytes**: Calculated server-side with Node `crypto.createHash('sha256')` on raw uploaded buffers, compared using constant-time `crypto.timingSafeEqual`.
- **Magic-Byte Upload Validation**: Verifies `%PDF-`, PNG, and JPEG file headers before persisting under randomized UUID names in `backend/storage/certificates/` (never served statically).
- **RBAC + Institution Isolation**: Every API endpoint verifies JWT, account status, institution approval status, and ownership scope.
- **Account Lockout & Rate Limiting**: Locks accounts temporarily after 5 failed attempts and applies tiered `express-rate-limit` protections.
- **NoSQL Injection Prevention**: Recursive sanitization strips `$` operators and dotted keys from request inputs.
- **Student Privacy & Consent**: Companies see only essential academic credentials unless the student explicitly approves a consent request for personal contact details.

---

## 8. Production Deployment Instructions

### Deploy to Vercel

1. Push the repository to GitHub and import it into Vercel. Keep the **Root Directory** set to the repository root. The checked-in `vercel.json` installs both workspaces, builds the frontend, deploys `frontend/dist`, and routes `/api/*` to the Express function.
2. In Vercel **Project Settings → Environment Variables**, set the following for Production and Preview as appropriate:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY` (keep this secret; never use a `VITE_` prefix)
   - `JWT_SECRET` (at least 32 characters; use a unique random value)
   - `CAPTCHA_SECRET` (at least 32 characters; use a unique random value)
   - `CLIENT_URL` (the deployed site origin, such as `https://your-project.vercel.app`; comma-separate additional trusted origins if needed)
   - `SUPABASE_STORAGE_BUCKET` (optional; defaults to `certificates`)
3. Before deploying, run `backend/supabase/schema.sql` in the Supabase SQL Editor. It creates the tables and the private `certificates` Storage bucket. If you choose a different bucket name, create it as private and set `SUPABASE_STORAGE_BUCKET` to match.
4. Deploy, then check `https://your-project.vercel.app/api/health`. Keep the frontend API base URL unset or set it to `/api` so browser requests use the same Vercel domain.

Vercel's filesystem is temporary, so certificate uploads and reads use the private Supabase Storage bucket there. Local development continues to use `backend/storage/certificates`. Vercel preview URLs are also allowed by the API CORS configuration; configure `CLIENT_URL` for your production/custom domain.

### Other production deployments

1. **Build Frontend**:
   ```bash
   cd frontend
   npm install
   npm run build
   ```
   Serve `frontend/dist/` via Nginx, Caddy, or a CDN.

2. **Configure Backend Production Environment**:
   - Set `NODE_ENV=production`
   - Provide strong random 64+ char values for `JWT_SECRET` and `CAPTCHA_SECRET`
   - Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for the production Supabase project
   - Set `CLIENT_URL` to your HTTPS frontend origin (e.g., `https://scvp.yourdomain.edu`)
   - Set `TRUST_PROXY=true` and `COOKIE_SECURE=true` behind your HTTPS reverse proxy (Nginx / AWS ALB / Cloudflare)
   - Configure `CAPTCHA_PROVIDER=turnstile` or `recaptcha` with production secret keys
   - Mount `backend/storage/certificates` on a private, encrypted persistent volume

3. **Run Backend with Process Manager**:
   ```bash
   cd backend
   npm ci --omit=dev
   npx pm2 start src/server.js --name scvp-api
   ```
