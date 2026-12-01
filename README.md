# Real Estate CRM (MERN Stack)

Monorepo setup with separate `client/` (React + Vite + Material UI) and `server/` (Node.js + Express + MongoDB/Mongoose).

## Project Structure

```text
Realstate CRM/
├── client/                 # Frontend (React 19, Vite, Material UI)
│   ├── src/
│   │   ├── api/            # API client helpers
│   │   ├── pages/          # Page components
│   │   ├── theme.js        # MUI theme configuration
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vite.config.js      # Proxies /api to http://localhost:5000
├── server/                 # Backend (Express 5, Mongoose 9)
│   ├── config/             # MongoDB connection
│   ├── controllers/        # Request handlers
│   ├── middleware/         # Error & DB readiness middleware
│   ├── models/             # Mongoose schemas (Property, Lead)
│   ├── routes/             # REST API routes
│   ├── utils/              # Shared CRUD handler factory
│   └── index.js            # Express app entry point
├── scripts/dev.mjs         # Runs client and server concurrently
└── package.json            # Root workspace helper scripts
```

## Getting Started

1. Configure environment variables in `server/.env` (see `server/.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/realestate_crm
   CLIENT_URL=http://localhost:5173
   ```
2. Start both frontend and backend from the root folder:
   ```bash
   npm run dev
   ```
   Or run them individually:
   ```bash
   npm run dev:server
   npm run dev:client
   ```

## Available API Endpoints

- `GET /api/health` — Server and MongoDB status
- `GET/POST /api/properties` and `GET/PUT/DELETE /api/properties/:id`
- `GET/POST /api/leads` and `GET/PUT/DELETE /api/leads/:id`
