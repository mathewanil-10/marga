# MARGA — Exercise 8: MongoDB + Express.js Full Stack Integration

**Student Name:** Mathew Anil  
**Student ID:** 2648530  
**Project:** MARGA — Multi-Modal Commute Optimizer  
**Course Exercise:** Exercise 8: MongoDB + Express.js Full Stack Integration  
**Date:** November 30, 2026  

---

## 1. Executive Summary & Architecture Overview

Exercise 8 successfully integrates a dedicated **Node.js + Express.js + Mongoose** backend into the existing **MARGA (Multi-Modal Travel Optimizer)** project while strictly preserving all existing functionality:
- **Preserved Existing Components:**
  - Python FastAPI backend (`backend/server.py`) on port `8000` (remains fully functional with its AI recommendations, geocoding, and `marga_db.journey_history` / `marga_db.users` collections).
  - React + TypeScript frontend (`marga-source/`) on port `5173` (luxury Velvet Dark theme, all UI components, and routing).
  - No existing data, credentials, or API keys were overwritten or hardcoded.
- **Newly Added Components:**
  - `express-server/`: Independent Express.js REST API service running on port `5000`.
  - ODM: Mongoose connected to MongoDB Atlas (`marga_db`, collection: `routes`).
  - Frontend Client: `crudClient.ts` configured with `VITE_EXPRESS_API_URL=http://localhost:5000/api`.
  - Postman / Thunder Client collection: `express-server/routes.postman_collection.json`.

```
                  ┌────────────────────────────────────────────────────────┐
                  │                 MARGA React Frontend                   │
                  │             (Vite + TypeScript · Port 5173)            │
                  └───────────────────────────┬────────────────────────────┘
                                              │
                    ┌─────────────────────────┴─────────────────────────┐
                    │                                                   │
             [Exercise 8 REST API]                              [Journey Planning API]
                    │                                                   │
                    ▼                                                   ▼
┌───────────────────────────────────────┐           ┌───────────────────────────────────────┐
│         Express.js Backend            │           │            FastAPI Backend            │
│       (Node.js · Port 5000)           │           │        (Python 3.12 · Port 8000)      │
│  - Routes CRUD REST Endpoints         │           │  - Multi-Modal Comparison & Routing   │
│  - Mongoose ODM (`routes` collection) │           │  - AI Recommendation Engine           │
│  - Filtering & Query Search           │           │  - Motor Async Atlas Integration      │
└───────────────────┬───────────────────┘           └───────────────────┬───────────────────┘
                    │                                                   │
                    └─────────────────────────┬─────────────────────────┘
                                              ▼
                        ┌───────────────────────────────────────────┐
                        │           MongoDB Atlas Cluster           │
                        │               Database: marga_db          │
                        │  - Collection: routes (Exercise 8)        │
                        │  - Collection: journey_history            │
                        │  - Collection: users                      │
                        └───────────────────────────────────────────┘
```

---

## 2. Directory Structure of `express-server/`

```
express-server/
├── config/
│   └── db.js                 # Asynchronous Mongoose connection with masked logging
├── middleware/
│   └── errorHandler.js       # Centralized 404, Mongoose CastError, and ValidationError handler
├── models/
│   └── Route.js              # Mongoose schema with validations, timestamps, and id virtuals
├── routes/
│   └── routeRoutes.js        # REST controllers: GET, POST, PUT, DELETE, and filtering
├── .env.example              # Template environment variables (safe for git)
├── .env                      # Active local environment configuration
├── package.json              # Node dependencies (express, mongoose, dotenv, cors)
├── routes.postman_collection.json # Exported Postman / Thunder Client test collection
├── server.js                 # Express server bootstrap, middleware, and route mounting
└── test_express_crud.js      # Automated 13-test integration test runner
```

---

## 3. Database & Mongoose Schema (`models/Route.js`)

- **Database Name:** `marga_db`
- **Collection Name:** `routes`
- **Connection Host:** MongoDB Atlas (`cluster01.z2aget7.mongodb.net`)

### Schema Fields & Validations

| Field | Type | Validation & Constraints | Description |
| :--- | :--- | :--- | :--- |
| `origin` | String | Required, trim, minlength: 2 | Starting location of the route |
| `destination` | String | Required, trim, minlength: 2 | Destination location of the route |
| `mode` | String | Required, lowercase, enum: `['metro', 'bus', 'cab', 'auto', 'bike', 'walking']` | Transit vehicle type |
| `cost` | Number | Required, min: 0 | Estimated one-way fare in INR (₹) |
| `duration` | Number | Required, min: 1 | Estimated travel duration in minutes |
| `trafficLevel`| String | Enum: `['low', 'medium', 'high']`, default: `'medium'` | Congestion status |
| `distance` | Number | Optional, min: 0 | Road distance in kilometers |
| `createdAt` | Date | Automatically managed (`timestamps: true`) | Creation timestamp |
| `updatedAt` | Date | Automatically managed (`timestamps: true`) | Last modification timestamp |
| `id` | Virtual | Transformed from `_id.toString()` in JSON output | Normalized frontend identifier |

---

## 4. REST API Endpoint Reference

All CRUD endpoints are prefixed with `/api/routes`.

| Method | Endpoint | Query Parameters | Description | Status Code |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/routes` | `mode`, `origin`, `destination`, `trafficLevel`, `q` | Retrieve all routes with optional multi-attribute filters | `200 OK` |
| `GET` | `/api/routes/:id` | None | Retrieve a single route by its 24-character hex ObjectId | `200 OK`, `400`, `404` |
| `POST` | `/api/routes` | None | Create and store a new route in MongoDB | `201 Created`, `400` |
| `PUT` | `/api/routes/:id` | None | Update an existing route's attributes | `200 OK`, `400`, `404` |
| `DELETE` | `/api/routes/:id` | None | Remove a route permanently from MongoDB | `200 OK`, `400`, `404` |
| `POST` | `/api/routes/seed` | `force=true` | Populate baseline Bengaluru demo routes if empty | `201 Created` |
| `GET` | `/api/health` | None | Health check & MongoDB Atlas connectivity report | `200 OK` |

### Query Filter Examples:
- Filter by Metro: `GET /api/routes?mode=metro`
- Filter by Origin: `GET /api/routes?origin=Indiranagar`
- Global Search: `GET /api/routes?q=Whitefield`

---

## 5. Sample Request & Response Payloads

### A. Create Route (`POST /api/routes`)
**Request:**
```json
POST /api/routes HTTP/1.1
Host: localhost:5000
Content-Type: application/json

{
  "origin": "Christ University, Hosur Road",
  "destination": "Kempegowda Bus Station, Majestic",
  "mode": "bus",
  "cost": 25,
  "duration": 35,
  "trafficLevel": "medium",
  "distance": 8.5
}
```

**Response (`201 Created`):**
```json
{
  "_id": "6b0cfb7894777dbb14e70b0a",
  "id": "6b0cfb7894777dbb14e70b0a",
  "origin": "Christ University, Hosur Road",
  "destination": "Kempegowda Bus Station, Majestic",
  "mode": "bus",
  "cost": 25,
  "duration": 35,
  "trafficLevel": "medium",
  "distance": 8.5,
  "createdAt": "2026-11-30T04:28:40.380Z",
  "updatedAt": "2026-11-30T04:28:40.380Z",
  "__v": 0
}
```

### B. Update Route (`PUT /api/routes/:id`)
**Request:**
```json
PUT /api/routes/6b0cfb7894777dbb14e70b0a HTTP/1.1
Host: localhost:5000
Content-Type: application/json

{
  "cost": 30,
  "duration": 38,
  "trafficLevel": "high"
}
```

**Response (`200 OK`):**
```json
{
  "_id": "6b0cfb7894777dbb14e70b0a",
  "id": "6b0cfb7894777dbb14e70b0a",
  "origin": "Christ University, Hosur Road",
  "destination": "Kempegowda Bus Station, Majestic",
  "mode": "bus",
  "cost": 30,
  "duration": 38,
  "trafficLevel": "high",
  "distance": 8.5,
  "createdAt": "2026-11-30T04:28:40.380Z",
  "updatedAt": "2026-11-30T04:28:40.580Z",
  "__v": 0
}
```

### C. Error Handling — Invalid ID (`GET /api/routes/invalid-mongo-id-xyz`)
**Response (`400 Bad Request`):**
```json
{
  "success": false,
  "message": "Invalid route ID format: 'invalid-mongo-id-xyz'. Must be a 24-character hexadecimal ObjectId."
}
```

---

## 6. Frontend Integration (`marga-source/`)

1. **Environment Configuration (`marga-source/.env` & `.env.example`):**
   ```env
   VITE_EXPRESS_API_URL=http://localhost:5000/api
   ```
2. **REST Client (`marga-source/src/lib/crudClient.ts`):**
   - Configured with `import.meta.env["VITE_EXPRESS_API_URL"]` pointing to Port 5000.
   - Automatically normalizes `item.id = item._id || item.id` so React components render seamlessly.
   - Built-in graceful fallback to Port 8000/4000 if Express is momentarily offline.
3. **Manage Routes View (`marga-source/src/routes/manage.tsx`):**
   - Live synchronization with `GET /api/routes`, `POST /api/routes`, `PUT /api/routes/:id`, and `DELETE /api/routes/:id`.
   - Real-time client-side and server-side search filter.
   - Preserved luxury Velvet Dark & Ruby Crimson aesthetic.
   - Informative error banners indicating server status.

---

## 7. Verification & Test Results

The automated integration test suite (`express-server/test_express_crud.js`) was executed against the live Express server and MongoDB Atlas:

```
======================================================================
  MARGA EXERCISE 8: MONGODB + EXPRESS.JS FULL STACK CRUD TEST SUITE
======================================================================

[Test Server] Listening on http://127.0.0.1:5099
[MongoDB Connected] Host: ac-1aqigpk-shard-00-00.z2aget7.mongodb.net | Database: marga_db

[TEST 1] Root & Health Check Endpoints:
  -> PASS: Health check returned HTTP 200
  -> PASS: Server reports status 'healthy'
  -> PASS: MongoDB Atlas connection verified (Connected: true, DB: marga_db)

[TEST 2] Seed Baseline Bengaluru Routes:
  -> PASS: Seed endpoint returned HTTP 201
  -> PASS: Baseline routes successfully seeded/verified

[TEST 3] GET /api/routes (Retrieve All Routes):
  -> PASS: GET /api/routes returned HTTP 200
  -> PASS: Retrieved 6 saved route records
  -> PASS: Records include normalized identifier (id/_id)

[TEST 4] Query Filtering - By Mode (?mode=metro):
  -> PASS: Filter by mode returned HTTP 200
  -> PASS: All returned records have mode='metro' (1 found)

[TEST 5] Query Filtering - By Origin (?origin=Indiranagar):
  -> PASS: Filter by origin returned HTTP 200
  -> PASS: Found route starting from Indiranagar

[TEST 6] Global Search Query (?q=Electronic):
  -> PASS: Global search returned HTTP 200
  -> PASS: Search query matches expected route(s)

[TEST 7] POST /api/routes (Create New Route):
  -> PASS: POST /api/routes returned HTTP 201 Created
  -> PASS: Saved origin matches payload
  -> PASS: Saved destination matches payload
  -> PASS: Saved cost matches 25
  -> PASS: Assigned MongoDB ObjectId: 6b0cfb7894777dbb14e70b0a

[TEST 8] GET /api/routes/:id (Retrieve Created Route):
  -> PASS: GET /api/routes/6b0cfb7894777dbb14e70b0a returned HTTP 200
  -> PASS: Fetched record matches created route

[TEST 9] PUT /api/routes/:id (Update Route Parameters):
  -> PASS: PUT /api/routes/6b0cfb7894777dbb14e70b0a returned HTTP 200
  -> PASS: Updated cost is now ₹30
  -> PASS: Updated duration is now 38 minutes
  -> PASS: Updated traffic level is now 'high'

[TEST 10] DELETE /api/routes/:id (Remove Route):
  -> PASS: DELETE /api/routes/6b0cfb7894777dbb14e70b0a returned HTTP 200
  -> PASS: Delete response confirms success: true
  -> PASS: Subsequent GET returns HTTP 404 Not Found

[TEST 11] Error Handling - Invalid ObjectId Format:
  -> PASS: Invalid ID rejected with HTTP 400 Bad Request
  -> PASS: Clear error message returned

[TEST 12] Error Handling - Missing Required Fields:
  -> PASS: Incomplete POST rejected with HTTP 400 Bad Request
  -> PASS: Lists missing fields properly

[TEST 13] Error Handling - Invalid Mode Enum:
  -> PASS: Unsupported mode rejected with HTTP 400 Bad Request

======================================================================
  TEST RESULTS: 33 PASSED / 0 FAILED
======================================================================
```

- **Frontend Compilation:** `cd marga-source; npx tsc --noEmit` exited with **0 errors**.
- **Frontend Production Bundle:** `cd marga-source; npm run build` completed successfully.

---

## 8. Exact Execution Commands (Windows PowerShell)

Open two terminal windows in `c:\projects\AI-Commute-Cost-Optimizer`:

### Terminal 1 — Start the Express.js Backend (Port 5000)
```powershell
cd c:\projects\AI-Commute-Cost-Optimizer\express-server
npm start
```
*Alternative from project root:*
```powershell
npm run server:express
```
*Health Check URL:* Open `http://localhost:5000/api/health` in your browser to verify MongoDB Atlas connection.

### Terminal 2 — Start the React Frontend (Port 5173)
```powershell
cd c:\projects\AI-Commute-Cost-Optimizer\marga-source
npm run dev
```
*Frontend URL:* Open `http://localhost:5173/manage` in your browser.

*(Optional) Terminal 3 — Start the FastAPI Backend (Port 8000)*
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.server:app --port 8000 --reload
```

---

## 9. Postman / Thunder Client Import Instructions

1. Open **Postman** or **Thunder Client** in VS Code.
2. Click **Import** -> Select file.
3. Choose: `c:\projects\AI-Commute-Cost-Optimizer\express-server\routes.postman_collection.json`.
4. The 12 pre-configured requests will appear in your workspace with pre-set variables and sample payloads.
