# EstateFlow Real Estate CRM — System Processes & Step-by-Step Guide

> **Scope:** Complete end-to-end operational, technical, security, and client handover guide for the EstateFlow Real Estate CRM (MERN Stack), covering every module, user role, API flow, and verification step.

---

## 1. Architecture & Security Overview

### 1.1 Technology Stack
- **Frontend (`client/`):** React 19, Vite 8 (`vite.config.js` dev server on port `5173`), Material UI (`@mui/material` v9 using `sx` styling), React Router (`BrowserRouter` + lazy route code-splitting in `client/src/App.jsx`).
- **Backend (`server/`):** Node.js (ESM), Express 5 (`server/index.js` on port `5000`), Mongoose 9 (MongoDB), Socket.IO (real-time notifications), Multer (file uploads under `server/uploads/`), Helmet, CORS, Cookie Parser, Express Rate Limit (`/api/auth` limited to 100 requests per 15 minutes).
- **Dev Proxy & Unified Runner:**
  - `scripts/dev.mjs` runs `server` and `client` concurrently via `npm run dev`.
  - `client/vite.config.js` proxies `/api`, `/uploads`, and `/socket.io` (WebSocket) to `http://localhost:5000`.

### 1.2 Security & Multi-Tenant Enforcement
1. **Authentication & Password Policy (`protect` middleware & `server/utils/passwordUtils.js`):**
   - Verifies the `Bearer` JWT access token (`verifyAccessToken`).
   - Ensures the user exists and `isActive === true`.
   - For non-`super_admin` users, verifies linked company exists and `company.status === 'approved'`.
   - **Strong Password Policy:** All password creation, employee onboarding, change-password, and reset-password flows enforce a minimum of **8 characters** with at least one **uppercase letter (`A-Z`)**, one **lowercase letter (`a-z`)**, one **number (`0-9`)**, one **special symbol** (e.g. `@`, `#`, `$`, `!`), and **no spaces** — paired with a real-time strength bar and rule checklist UI (`PasswordStrengthField.jsx`).
2. **Permission Resolution (`resolveEffectivePermissions` in `server/utils/permissionUtils.js`):**
   - Starts from `DEFAULT_ROLE_PERMISSIONS[user.role]` (`server/config/roles.js`).
   - If `user.customRoleId` is assigned to an active `Role`, overrides `financialAccess`, `branchLevelOnly`, and module-level CRUD/approve/export permissions (`view`, `create`, `edit`, `delete`, `approve`, `export`).
3. **Tenant & Branch Isolation (`enforceTenantScope` middleware):**
   - Stamps `req.tenantFilter = { companyId: req.tenantCompanyId }` on every company request.
   - If `branchLevelOnly === true`, automatically restricts `req.tenantFilter.branchId = req.tenantBranchId`.
4. **Repository Secret Hygiene (`.gitignore`):**
   - `.env`, `.env.*` (except `!.env.example`), local `README.md`, `*.pem`, `*.key`, `*.secret`, and `server/uploads/*` (except `!.gitkeep`) are excluded from GitHub tracking.

---

## 2. Environment Setup, Installation & Startup Process

### Step 1: Configure Environment Files
1. **Backend (`server/.env`):** Copy `server/.env.example` to `server/.env` and set production values:
   - `PORT=5000`
   - `NODE_ENV=development` (or `production`)
   - `MONGO_URI=mongodb://127.0.0.1:27017/realestate_crm` (or Atlas URI)
   - `CLIENT_URL=http://localhost:5173` (or live frontend URL)
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` (strong random secrets)
   - `JWT_ACCESS_EXPIRES_IN=15m` & `JWT_REFRESH_EXPIRES_IN=7d`
   - `SUPER_ADMIN_EMAIL` & `SUPER_ADMIN_PASSWORD` (used by `ensureSuperAdmin()` on server boot)
2. **Frontend (`client/.env`):** Copy `client/.env.example` to `client/.env` (`VITE_API_URL=/api`).

### Step 2: Install Dependencies
Run from the workspace root (`f:\dp\Realstate CRM`):
```bash
npm run install:all
```

### Step 3: Start Development Servers
```bash
npm run dev
```
- Backend listens on `http://localhost:5000` (connects MongoDB and runs `ensureSuperAdmin()`).
- Frontend listens on `http://localhost:5173`.
- Health check: `GET /api/health` (or `http://localhost:5173/api/health` through proxy) returns `{ status: "ok", database: "connected" }`.

### Step 4: Lint & Production Build Verification
```bash
npm run lint
npm run build
```
- Runs ESLint across `client/` and outputs production assets to `client/dist/`.
- Production API start: `npm run start:server`.

---

## 3. Role Architecture & Access Matrix (`server/config/roles.js`)

| Role Key | Label | Branch Scoped (`branchLevelOnly`) | Financial Access | Core Scope |
| :--- | :--- | :---: | :---: | :--- |
| `super_admin` | Super Admin | No | Yes | Global SaaS governance across all tenant companies, plans, coupons, tickets, audit logs, and direct impersonation (`/super-admin/*`). |
| `company_admin` | Company Admin | No | Yes | Full company-wide control: branches, employees, custom roles, inventory, leads, bookings, finance, commissions, documents, settings, and subscriptions. |
| `branch_manager` | Branch Manager | Yes | Yes | Single-branch management (`employees`, `properties`, `leads`, `tasks`, `site_visits`), booking/commission/document approvals, branch finance view/export. |
| `sales_manager` | Sales Manager | Yes | No | Branch sales supervision, full leads/tasks/site-visits CRUD, booking approvals, documents & reports export. |
| `sales_executive` | Sales Executive | Yes | No | Assigned branch operations: properties view, leads/customers/tasks/site-visits create & edit, booking creation, commissions view. |
| `accountant` | Accountant | No | Yes | Company-wide financial access: full payments/expenses & commissions management, booking approvals & exports, document verification. |
| `customer` | Customer | No | No | Self-service Buyer/Tenant portal (`/portal`): browse verified listings, shortlist favourites, submit inquiries, request visits, track bookings/payments, raise support tickets. |
| **Custom Roles** | Company-defined | Configurable | Configurable | Admin builds custom roles on `/settings/roles` selecting checkboxes across **17 modules × 6 actions** (`view`, `create`, `edit`, `delete`, `approve`, `export`) and assigns via Employees page. |

> **Local Demo Accounts:** Showcase demo login credentials for local testing are documented privately in local `README.md` (excluded from GitHub via `.gitignore`).

---

## 4. End-to-End Business Processes & Workflows

### Process A: Public Entry, Company Onboarding & Auth Lifecycle
1. **Landing Page (`/` / `/home`):**
   - Logged-out visitors see `HomePage.jsx` with executive property highlights, public CRM statistics (`GET /api/auth/public-stats`), approved partner showcase, and navigation to **Login**, **Register Company**, and **Customer Sign Up**.
   - Logged-in users on `/` render `AppShell` + role-specific `Dashboard.jsx`.
2. **Company Registration & Instant Activation (`/register-company`, `POST /api/auth/register-company`):**
   - Step 1: Enter company details (Name, Email, Phone, Address, City, State, PIN).
   - Step 2: Provide verification document category (`Registration`, `GST`, `PAN`, `RERA`, `Agreement`, or `Other`) with either a valid alphanumeric document number (`5–30` chars) OR an uploaded verification file (`server/uploads/company-docs/`).
   - Step 3: Enter Primary Admin details & password.
   - Outcome: Backend creates Company with `status: 'approved'` (self-verified via business document), creates the `company_admin` User, logs `COMPANY_REGISTERED_AND_VERIFIED`, and issues immediate JWT `accessToken` + `refreshToken`.
   - *(Fallback route `/api/auth/verify-company-documents` handles document verification if a company is in `pending` state.)*
3. **Login & Session Refresh (`/login`, `POST /api/auth/login` & `/api/auth/refresh`):**
   - Authenticates email + bcrypt password hash, validates company status, stores hashed refresh token (`refreshTokens` array, rolling last 5 sessions), records `loginHistory`, and returns `{ accessToken, refreshToken, user, company, permissions }`.
   - Frontend stores tokens in `localStorage` (`estateflow_auth_tokens`) and automatically refreshes expired access tokens on `401` via `tryRefreshTokens()` (`client/src/api/client.js`).
4. **Password Recovery (`/forgot-password`):**
   - `POST /api/auth/forgot-password` followed by `POST /api/auth/reset-password`.
5. **Self-Service Profile & Security Settings (`/profile` & `/settings/security`):**
   - Any authenticated user can update profile fields (`PUT /api/auth/me`), upload or remove profile avatar (`POST/DELETE /api/auth/me/avatar`), change password (`POST /api/auth/change-password`), toggle 2FA (`POST /api/auth/2fa/toggle`), view login sessions (`GET /api/auth/sessions`), and manage notification preferences (`PUT /api/notifications/preferences`).

---

### Process B: Super Admin SaaS Governance (`/super-admin/companies`, `/super-admin/saas`)
1. **Monitor Tenant Companies:** `GET /api/super-admin/overview` & `/companies` filter companies by status/search.
2. **Approve / Suspend / Reactivate Company:** `PATCH /api/super-admin/companies/:id/status`.
3. **Audited Direct Impersonation:** `POST /api/super-admin/companies/:id/impersonate` allows Super Admin to enter a company's workspace (frontend stores `estateflow_superadmin_backup_tokens` to allow instant **Exit to Super Admin** from the warning banner in `AppShell.jsx`).
4. **SaaS Plans & Promo Coupons:** `POST /api/subscriptions/plans`, `GET/POST /api/subscriptions/coupons`.
5. **Support Tickets, Global Settings & Audit Logs:** Resolve customer/company tickets (`PATCH /api/super-admin/tickets/:id`), configure platform defaults (`PUT /api/super-admin/settings`), and inspect security logs (`GET /api/super-admin/audit-logs`).
6. **Company Subscription Checkout (`/subscriptions`):** Companies view active plan (`GET /api/subscriptions/my-subscription`), upgrade via `POST /api/subscriptions/checkout`, or cancel (`POST /api/subscriptions/cancel`).

---

### Process C: Organization, Branches, Custom RBAC & HR (`/branches`, `/settings/roles`, `/employees`, `/hr`, `/company`)
1. **Company Profile & Backup (`/company`):** Update branding/GST rate/currency (`PUT /api/company/profile`), upload logo (`POST /api/company/logo`), manage company documents (`POST/DELETE /api/company/documents`), and export JSON backup (`GET /api/company/backup`).
2. **Branch Setup (`/branches`):** Create branches with City, PIN code, Latitude/Longitude, Working Hours (`start`/`end`), `maxLeadCapacity`, and Branch Manager assignment (`POST /api/branches`); toggle active/holiday status (`PATCH /api/branches/:id/status`).
3. **Custom Role Builder (`/settings/roles`):** Create/edit custom roles (`POST/PUT /api/roles`) configuring `financialAccess`, `branchLevelOnly`, and granular per-module checkboxes (`17` modules).
4. **Employee Onboarding (`/employees`):** Create staff accounts (`POST /api/employees`), assign built-in role + Branch + optional `customRoleId`, upload photo (`POST /api/employees/:id/photo`), inspect activity (`GET /api/employees/:id/activity`), or deactivate/delete.
5. **HR Attendance & Leaves (`/hr`):** Staff perform daily Check-In (`POST /api/hr/attendance/check-in`) & Check-Out (`POST /api/hr/attendance/check-out`) and apply for leave (`POST /api/hr/leaves`); managers/admins approve or reject via `PATCH /api/hr/leaves/:id/review`.

---

### Process D: Owners & Property Inventory Lifecycle (`/owners`, `/properties`)
1. **Property Owner Registry (`/owners`):**
   - Register owners with ownership type, PAN/Aadhaar KYC status, bank/UPI payout details (`POST /api/owners`).
   - Upload owner KYC documents (`POST /api/owners/:id/documents`) and log communication notes (`POST /api/owners/:id/communications`).
2. **Property Inventory (`/properties`):**
   - Create listing (`POST /api/properties`) with transaction type (`Sell`/`Rent`), property type (`Flat / Apartment`, `Villa / House`, `Plot / Land`, `Shop / Office`, `Warehouse`), BHK, area, price, location/city/PIN, linked Owner, Branch, and assigned Advisor.
   - Upload up to **8 gallery images** (`POST /api/properties/:id/images`), floor plan (`POST /api/properties/:id/floor-plan`), and legal documents (`POST /api/properties/:id/documents`).
   - Verify listing (`PATCH /api/properties/:id/verify` by manager/admin to set `verificationStatus: 'verified'`).
   - Compare multiple listings side by side (`GET /api/properties/compare?ids=...`).
   - **Inventory Status Transitions:** `Available` to `Reserved` (upon Booking creation) to `Sold` or `Rented` (upon Deal Closure) or back to `Available` (if Cancelled) or `Archived`.

---

### Process E: Lead Capture, Geo-Routing, Visits & Conversion (`/leads`, `/routing`, `/tasks`, `/site-visits`, `/customers`)
1. **Lead Entry Channels:**
   - Manual CRM entry (`POST /api/leads`), CSV bulk upload up to 200 rows with phone deduplication (`POST /api/leads/import-csv`), public website inquiry (`POST /api/leads/public-inquiry`), or Customer Portal inquiry (`POST /api/portal/inquiries`).
   - Automatically calculates lead score (`computeLeadScore`).
2. **Automated Geo-Routing (`routeLeadToNearestBranch` in `server/services/leadRoutingService.js`):**
   - **Step 1 (Location Resolution):** Uses customer GPS coordinates when permitted, otherwise geocodes `preferredLocation`, `preferredCity`, and `preferredPinCode`.
   - **Step 2 (Branch Scoring):** Evaluates active branches in the same company for open working hours, capacity (`currentActiveLeadCount < maxLeadCapacity`), PIN/city match, and Haversine distance (km).
   - **Step 3 (Workload Balancing):** Selects the eligible active Sales Executive (or Manager) inside the winning branch with the fewest open leads (`pickExecutiveByWorkload`).
   - **Step 4 (Audit & Real-Time Alert):** Creates a `LeadRoutingLog` record and dispatches Socket.IO + DB notification.
   - Managers can also trigger Auto-Route (`POST /api/routing/leads/:leadId/auto-route`), manual Transfer (`POST /api/routing/leads/:leadId/transfer`), or bulk Reassign (`POST /api/routing/reassign-branch`) on `/routing`.
3. **Follow-Ups & Tasks (`/leads`, `/tasks`):**
   - Update stage (`PATCH /api/leads/:id/stage`), log follow-up notes (`POST /api/leads/:id/follow-ups`), and assign due-date tasks (`POST/PATCH/DELETE /api/tasks`).
4. **Site Visits (`/site-visits`):**
   - Schedule property visit (`POST /api/site-visits`), record field **Check-In** (`POST /api/site-visits/:id/check-in`) and **Check-Out** (`POST /api/site-visits/:id/check-out`), and update visit outcome (`PATCH /api/site-visits/:id/status`).
5. **Lead-to-Customer Conversion (`/customers`):**
   - Convert qualified lead (`POST /api/leads/:id/convert`) into a `Customer` record with KYC, preferred property criteria, documents, and communication log.

---

### Process F: Bookings, Negotiation, Finance & Commissions (`/bookings`, `/finance`, `/commissions`)
1. **Create Booking (`POST /api/bookings`):**
   - Validates active Customer + `Available` Property in same company.
   - Computes `finalPayableAmount = Math.max(0, negotiatedPrice - discountAmount)`.
   - Automatically marks Property status as **`Reserved`** and updates linked Lead stage to **`Booking`**.
2. **Price Negotiation (`POST /api/bookings/:id/negotiations`):**
   - Logs multi-round `negotiationHistory` updates until terms stabilize.
3. **Booking Approval (`PATCH /api/bookings/:id/approve`):**
   - Sets status to **`Confirmed`**, generates `receiptNumber` (`RCPT-...`) and `agreementNumber` (`AGR-...`), and notifies the sales executive.
4. **Deal Closure or Cancellation:**
   - **Close (`PATCH /api/bookings/:id/close`):** Sets Booking **`Closed`**, updates Property to **`Sold`** (or **`Rented`**), and moves Lead to **`Closed Won`**.
   - **Cancel (`PATCH /api/bookings/:id/cancel`):** Cancels booking cleanly.
   - Download booking receipt summary (`GET /api/bookings/:id/receipt`).
5. **Payments, GST Invoices & Expenses (`/finance`):**
   - Record installment/token payments (`POST /api/finance/payments`) with automatic company GST calculation.
   - Accountant / Company Admin verifies payment (`PATCH /api/finance/payments/:id/verify`), unlocking GST Invoice (`GET /api/finance/payments/:id/invoice`) and updating outstanding customer ledger balances (`GET /api/finance/ledger/:customerId`).
   - Log and manage branch/company operational expenses (`GET/POST/DELETE /api/finance/expenses`) to compute Net Revenue (`verifiedRevenue - totalExpenses`).
6. **Sales Commissions (`/commissions`):**
   - Calculate payout for a booking (`POST /api/commissions/calculate` using percentage rule or fixed amount + incentives).
   - Approve (`PATCH /api/commissions/:id/approve`), then Mark Paid with payout reference (`PATCH /api/commissions/:id/pay`) and view Sales Leaderboard (`getCommissionSummary`).

---

### Process G: Documents, Marketing, AI Assistant, Notifications & Reports
1. **Legal Documents Vault (`/documents`):** Upload agreements/KYC docs (`POST /api/documents`), upload revisions (`POST /api/documents/:id/version`), capture e-signature (`PATCH /api/documents/:id/sign`), verify (`PATCH /api/documents/:id/verify`), or access templates (`GET /api/documents/templates`).
2. **Marketing Campaigns (`/marketing`):** Create lead-gen campaigns (`POST /api/campaigns`), record spend/leads/conversions (`POST /api/campaigns/:id/metrics`), edit or delete campaigns.
3. **AI Assistant (`/ai-assistant`):** Lead conversion insights (`POST /api/ai/lead-insights/:leadId`), natural language property search (`POST /api/ai/nl-search`), outreach message drafting (`POST /api/ai/generate-message`), and CRM chat (`POST /api/ai/chat`).
4. **Global Search & Live Notifications (`AppShell.jsx`):**
   - `Ctrl+K` / `⌘K` opens Global Search across pages, properties, leads, and companies.
   - Socket.IO (`user:<id>` rooms) streams live alerts to the notification bell (`GET /api/notifications`, `PATCH /api/notifications/read-all`).
5. **Analytics & CSV Export (`/reports`):**
   - Role dashboard KPIs (`GET /api/reports/dashboard`), analytics charts (`GET /api/reports/analytics`), and CSV downloads (`GET /api/reports/export?type=...`).

---

### Process H: Customer Self-Service Portal (`/register-customer` & `/portal`)
1. **Customer Sign-Up (`/register-customer`, `POST /api/auth/register-customer`):**
   - Buyer/Tenant selects an approved real estate company (`GET /api/auth/public-companies`), enters contact details & password, and creates a `customer` portal account.
2. **Customer Dashboard & Property Marketplace (`/portal`):**
   - **Browse & Filter Listings (`GET /api/portal/properties`):** Filter verified/available properties by keyword, city, property type, or Buy/Rent.
   - **Shortlist Favourites (`POST /api/portal/favourites/:propertyId`):** Bookmark/unbookmark properties.
   - **Submit Inquiry (`POST /api/portal/inquiries`):** Creates an internal Lead in the company CRM and runs `routeLeadToNearestBranch` automatically.
   - **Schedule Site Visit (`POST /api/portal/site-visits`):** Picks preferred date/time and notes to book a guided tour (`SV-...`).
   - **Track Activity (`GET /api/portal/my-overview`):** View live tabs for **Inquiries & Visits**, **Bookings & Payments/Receipts**, and raise **Support Tickets** (`POST /api/portal/tickets`).

---

## 5. Pre-Handover Verification & Security Checklist

Before delivering to the client, execute and confirm all steps below:

| Step | Command / Action | Expected Verified Result |
| :--- | :--- | :--- |
| 1 | `npm run lint` | `eslint .` exits with `0` errors across all `client/src/` files. |
| 2 | `npm run build` | `vite build` succeeds cleanly with production assets in `client/dist/`. |
| 3 | Backend Syntax Check | `node --check` passes with exit code `0` across all `.js` files under `server/`. |
| 4 | API Health Check | `GET /api/health` returns HTTP `200` with `status: "ok"` and `database: "connected"`. |
| 5 | Role & RBAC Smoke Test | Verify login (`POST /api/auth/login`) across Admin, Branch/Sales Managers, Executive, Accountant, Custom Role, and Customer (`403` enforced on restricted Customer paths like `/api/employees`). |
| 6 | Secret & Repo Hygiene Check | Run `git ls-files` and `git status -s` to confirm `.env`, private `README.md`, and `server/uploads/*` are excluded by `.gitignore`. |
| 7 | Client Credentials Handover | Provide private local `README.md` or secure password manager delivery separately from GitHub; instruct client to rotate `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `SUPER_ADMIN_PASSWORD` in production `.env`. |
