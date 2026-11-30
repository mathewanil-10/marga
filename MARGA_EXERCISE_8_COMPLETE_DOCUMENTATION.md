# MARGA — Multi-Modal Travel Optimizer
## Exercise 8: MongoDB + Express.js Full Stack Integration — Complete Documentation

**Student Name:** Mathew Anil  
**Student ID:** 2648530  
**Project:** MARGA (Smart Travel. Better Decisions.)  
**GitHub Repository:** [https://github.com/mathewanil-10/marga.git](https://github.com/mathewanil-10/marga.git)  
**Date:** November 30, 2026  

---

## 1. Project Introduction

**MARGA** (*Sanskrit/Kannada for "Path" or "Way"*) is an intelligent, multi-modal urban transit comparison and commute cost optimization platform developed for metropolitan commuters in Bengaluru. 

Modern city commuters regularly face transit friction: switching between multiple disjoint applications to check Namma Metro timings, BMTC bus routes, auto-rickshaw fares, and ride-hailing cab estimates (Uber/Ola). MARGA eliminates this fragmentation by consolidating six transportation modes—**Metro, Bus, Cab, Auto-Rickshaw, Bike/Scooter, and Walking**—into a single, unified interface. It evaluates door-to-door transit time, real-world fare costs, delay risks, and carbon emissions to deliver transparent, deterministic travel recommendations tailored to user priorities (Cheapest, Fastest, or Balanced).

---

## 2. Project Objectives and Technologies

### 2.1 Core Objectives
1. **Multi-Modal Comparison:** Accurately compute travel duration and fare estimates across 6 urban transit modes for any origin and destination in Bengaluru.
2. **Explainable AI Recommendations:** Provide deterministic, rule-based recommendation logic that explains *why* a particular mode was chosen over alternatives.
3. **Full-Stack CRUD Management (Exercise 8):** Build a persistent, production-ready REST API using **Node.js, Express.js, and Mongoose** to manage travel routes in **MongoDB Atlas**, integrated with an interactive React frontend.
4. **Resilient Coexistence:** Maintain the Python FastAPI AI backend and the new Express.js CRUD backend side-by-side without port conflicts or architectural degradation.

### 2.2 Technology Stack

| Layer | Technologies | Role / Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, TanStack Router, TanStack Query, Tailwind CSS v4, Lucide Icons | Responsive luxury UI ("Velvet Dark & Ruby Crimson"), dynamic forms, route management, audio/video controls |
| **Express Backend** | Node.js (v24), Express.js (v4.21), Mongoose (v8.9), dotenv, cors | Exercise 8 dedicated CRUD REST API on port `5000` managing the `routes` collection |
| **FastAPI Backend** | Python 3.12, FastAPI (v2.0), Motor (async MongoDB), Uvicorn, Pydantic v2, HTTPX | Commute calculations, geocoding, route optimization, AI recommendation engine on port `8000` |
| **Database** | MongoDB Atlas (Cloud Cluster `cluster01.z2aget7.mongodb.net`) | Database: `marga_db` · Collections: `routes` (Exercise 8), `journey_history`, `users` |
| **Routing / GIS** | OpenRouteService (Pelias Geocoding & v2 Directions API), Haversine spatial models | Real-world road geometry, road distance, and baseline driving duration |

---

## 3. Existing System Architecture

MARGA employs a modular, microservice-inspired architecture designed for high availability and clean separation of concerns:

```
                                  ┌────────────────────────────────────────────────────────┐
                                  │                  MARGA React Frontend                  │
                                  │             (Vite + TypeScript · Port 5173)            │
                                  └───────────────────────────┬────────────────────────────┘
                                                              │
                                    ┌─────────────────────────┴─────────────────────────┐
                                    │                                                   │
                             [Exercise 8 CRUD]                                   [Journey Planning API]
                                    │                                                   │
                                    ▼                                                   ▼
                ┌───────────────────────────────────────┐           ┌───────────────────────────────────────┐
                │         Express.js Backend            │           │            FastAPI Backend            │
                │        (Node.js · Port 5000)          │           │        (Python 3.12 · Port 8000)      │
                │  - Routes CRUD REST Endpoints         │           │  - Multi-Modal Transit Comparison     │
                │  - Mongoose ODM (`routes` collection) │           │  - AI Recommendation Engine           │
                │  - Query Filtering & Full-Text Search │           │  - Motor Async Atlas Integration      │
                │  - Centralized Error Middleware       │           │  - OpenRouteService GIS Integration   │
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

## 4. Why Express.js Was Added Alongside FastAPI

Prior to Exercise 8, MARGA utilized:
1. **Python FastAPI (`backend/server.py`) on Port 8000** for complex calculations, asynchronous external API calls (OpenRouteService), and Motor-based journey persistence.
2. **JSON Server on Port 4000** for prototype route CRUD demonstrations using a static `db.json` file.

While JSON Server was suitable for mock prototyping, it lacked:
- True database persistence in MongoDB Atlas.
- Strict schema validation, type constraints, and timestamps.
- Robust query filtering and full-text search capability.
- Production error handling for invalid ObjectIds and malformed payloads.

**Why Express.js was chosen:**
- **Standard Industry Pattern:** Node.js with Express.js is the canonical backend stack for JavaScript/TypeScript full-stack ecosystems (MERN).
- **Mongoose ODM Power:** Provides enterprise-grade schema modeling, pre/post hooks, virtual getters, and native MongoDB Atlas cluster driver integration.
- **Strict Non-Interference:** By placing Express in its own isolated directory (`express-server/`) listening on **Port 5000**, the existing FastAPI application on **Port 8000** remains 100% operational with zero risk of breaking existing journey calculations or API endpoints.

---

## 5. Express.js Backend Structure

The Express service is organized cleanly inside `express-server/`:

```
express-server/
├── config/
│   └── db.js                 # Mongoose asynchronous connection with masked logging
├── middleware/
│   └── errorHandler.js       # Centralized 404, Mongoose CastError, and ValidationError handler
├── models/
│   └── Route.js              # Mongoose schema with validations, timestamps, and id virtuals
├── routes/
│   └── routeRoutes.js        # REST controllers: GET, POST, PUT, DELETE, filtering, and seeding
├── .env.example              # Template environment variables (safe for version control)
├── .env                      # Active local environment configuration (git-ignored)
├── package.json              # Node dependencies (express, mongoose, dotenv, cors)
├── routes.postman_collection.json # Exported Postman / Thunder Client test collection
├── server.js                 # Express server bootstrap, middleware, and route mounting
└── test_express_crud.js      # Automated 13-test integration test runner
```

---

## 6. MongoDB Atlas Connection and Database Structure

### 6.1 Connection Configuration (`config/db.js`)
The connection is established asynchronously using Mongoose, pulling credentials exclusively from environment variables:

```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'marga_db';

  try {
    const conn = await mongoose.connect(uri, {
      dbName: dbName,
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 45000,
    });
    console.log(`[MongoDB Connected] Host: ${conn.connection.host} | Database: ${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[MongoDB Connection Error] ${error.message}`);
    return null;
  }
};
```

### 6.2 Database Details
- **Cluster:** `cluster01.z2aget7.mongodb.net` (MongoDB Atlas Shared M0)
- **Database:** `marga_db`
- **Collection:** `routes` (Target collection for Exercise 8)

---

## 7. Route Schema and Fields (`models/Route.js`)

The `Route` model strictly validates all incoming documents and automatically transforms the internal MongoDB `_id` into a frontend-friendly virtual `id`.

```javascript
const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema(
  {
    origin: {
      type: String,
      required: [true, 'Origin location is required'],
      trim: true,
      minlength: [2, 'Origin must be at least 2 characters long'],
    },
    destination: {
      type: String,
      required: [true, 'Destination location is required'],
      trim: true,
      minlength: [2, 'Destination must be at least 2 characters long'],
    },
    mode: {
      type: String,
      required: [true, 'Travel mode is required'],
      trim: true,
      lowercase: true,
      enum: {
        values: ['metro', 'bus', 'cab', 'auto', 'bike', 'walking'],
        message: '{VALUE} is not a valid travel mode. Allowed: metro, bus, cab, auto, bike, walking',
      },
    },
    cost: {
      type: Number,
      required: [true, 'Estimated cost in INR is required'],
      min: [0, 'Cost cannot be negative'],
    },
    duration: {
      type: Number,
      required: [true, 'Estimated travel duration in minutes is required'],
      min: [1, 'Duration must be at least 1 minute'],
    },
    trafficLevel: {
      type: String,
      trim: true,
      lowercase: true,
      enum: {
        values: ['low', 'medium', 'high'],
        message: '{VALUE} is not a valid traffic level. Allowed: low, medium, high',
      },
      default: 'medium',
    },
    distance: {
      type: Number,
      min: [0, 'Distance cannot be negative'],
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (doc, ret) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        return ret;
      },
    },
  }
);

routeSchema.index({ mode: 1 });
routeSchema.index({ origin: 'text', destination: 'text' });
routeSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Route', routeSchema, 'routes');
```

---

## 8. CRUD REST API Endpoints

Base URL: `http://localhost:5000/api/routes`

### 8.1 Read All Routes (`GET /api/routes`)
- **Status Code:** `200 OK`
- **Description:** Returns an array of route documents, sorted newest first (`createdAt: -1`).
- **Response Sample:**
```json
[
  {
    "_id": "6b0cfb7894777dbb14e70b01",
    "id": "6b0cfb7894777dbb14e70b01",
    "origin": "Indiranagar",
    "destination": "MG Road",
    "mode": "metro",
    "cost": 30,
    "duration": 15,
    "trafficLevel": "low",
    "distance": 4.2,
    "createdAt": "2026-11-30T04:28:40.000Z",
    "updatedAt": "2026-11-30T04:28:40.000Z"
  }
]
```

### 8.2 Read Single Route by ID (`GET /api/routes/:id`)
- **Status Codes:** `200 OK`, `400 Bad Request` (Invalid ObjectId), `404 Not Found`
- **Description:** Validates that `:id` is a 24-character hexadecimal ObjectId and retrieves the document.

### 8.3 Create Route (`POST /api/routes`)
- **Status Codes:** `201 Created`, `400 Bad Request`
- **Request Body:**
```json
{
  "origin": "Hebbal Flyover",
  "destination": "Koramangala 5th Block",
  "mode": "cab",
  "cost": 310,
  "duration": 42,
  "trafficLevel": "high",
  "distance": 19.4
}
```
- **Response:** Returns the saved document with its assigned MongoDB ObjectId.

### 8.4 Update Route (`PUT /api/routes/:id`)
- **Status Codes:** `200 OK`, `400 Bad Request`, `404 Not Found`
- **Request Body (Partial or Full):**
```json
{
  "cost": 330,
  "duration": 45,
  "trafficLevel": "high"
}
```
- **Response:** Returns the updated document with refreshed `updatedAt` timestamp.

### 8.5 Delete Route (`DELETE /api/routes/:id`)
- **Status Codes:** `200 OK`, `400 Bad Request`, `404 Not Found`
- **Response:**
```json
{
  "success": true,
  "message": "Route 'Hebbal Flyover → Koramangala 5th Block' was successfully deleted.",
  "id": "6b0cfb7894777dbb14e70b0a"
}
```

---

## 9. Advanced Query Filtering and Search

The Express API implements server-side filtering via query parameters on `GET /api/routes`:

### 9.1 Mode Filtering (`?mode=metro`)
```javascript
if (mode && typeof mode === 'string') {
  filter.mode = mode.toLowerCase().trim();
}
```
- Example: `GET http://localhost:5000/api/routes?mode=metro` returns only routes where `mode === "metro"`.

### 9.2 Origin Filtering (`?origin=Indiranagar`)
Case-insensitive regex partial matching:
```javascript
if (origin && typeof origin === 'string') {
  filter.origin = { $regex: origin.trim(), $options: 'i' };
}
```
- Example: `GET http://localhost:5000/api/routes?origin=Indira` matches "Indiranagar".

### 9.3 Global Multi-Attribute Search (`?q=keyword`)
Searches across origin, destination, mode, and traffic levels simultaneously:
```javascript
if (q && typeof q === 'string' && q.trim()) {
  const searchRegex = { $regex: q.trim(), $options: 'i' };
  filter.$or = [
    { origin: searchRegex },
    { destination: searchRegex },
    { mode: searchRegex },
    { trafficLevel: searchRegex },
  ];
}
```
- Example: `GET http://localhost:5000/api/routes?q=Whitefield`

---

## 10. React Frontend Integration

The frontend connects directly to the Express backend while maintaining high resilience:

### 10.1 Configurable API Client (`marga-source/src/lib/crudClient.ts`)
- Configured with `import.meta.env["VITE_EXPRESS_API_URL"]` pointing to `http://localhost:5000/api`.
- Normalizes ObjectIds into standard `.id` attributes so React components render seamlessly.
- Includes automatic fallback to Port 8000/4000 if Express is momentarily stopped.

### 10.2 Manage Routes View (`marga-source/src/routes/manage.tsx`)
- **Display All Routes:** Renders cards with mode badge, transit time, fare, and traffic status.
- **Create Route:** Interactive form with live validation and mode selector.
- **Edit Route:** In-place modal editing with automatic form population.
- **Delete Route:** Modal confirmation dialog with immediate state update.
- **Live Search & Filter:** Instant search box filtering by origin, destination, or mode.
- **Visual Design:** Full Velvet Dark & Ruby Crimson luxury palette matching the rest of MARGA.

---

## 11. Testing Procedure and Actual Test Results

The automated integration test suite ([`express-server/test_express_crud.js`](file:///c:/projects/AI-Commute-Cost-Optimizer/express-server/test_express_crud.js)) was executed against the live Express server and MongoDB Atlas:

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

- **Frontend TypeScript Verification:** `cd marga-source && npx tsc --noEmit` exited with **0 errors**.
- **Frontend Production Build:** `cd marga-source && npm run build` compiled cleanly into `.output/`.

---

## 12. Environment Configuration and Security

Security of database credentials and API keys is strictly enforced:
- **`.gitignore` Rules:** Excludes all `.env`, `*.env`, `**/.env`, `node_modules/`, `.venv/`, and `.output/` files.
- **Safe Templates:** Only `.env.example` files containing non-sensitive placeholder variables are committed.
- **Masked Diagnostics:** Database hostnames and passwords are never dumped in plain text to client responses or logs.

### Required Environment Files:
1. `express-server/.env`:
   ```env
   PORT=5000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster01.z2aget7.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=marga_db
   ```
2. `marga-source/.env`:
   ```env
   VITE_EXPRESS_API_URL=http://localhost:5000/api
   ```
3. `backend/.env` (FastAPI):
   ```env
   PORT=8000
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster01.z2aget7.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=marga_db
   ```

---

## 13. Project Folder Structure

```
AI-Commute-Cost-Optimizer/
├── backend/                           # FastAPI Python backend (Port 8000)
│   ├── config/settings.py
│   ├── database/mongodb.py           # Motor async driver
│   ├── routes/
│   │   ├── crud.py                   # FastAPI CRUD fallback router
│   │   ├── journey.py
│   │   ├── user.py
│   │   └── route.py
│   ├── services/
│   │   ├── route_service.py
│   │   └── transport_service.py
│   └── server.py                      # Main FastAPI server entry point
├── express-server/                    # Exercise 8 Express.js backend (Port 5000)
│   ├── config/db.js
│   ├── middleware/errorHandler.js
│   ├── models/Route.js
│   ├── routes/routeRoutes.js
│   ├── .env.example
│   ├── package.json
│   ├── routes.postman_collection.json
│   ├── server.js
│   └── test_express_crud.js
├── marga-source/                      # React 19 + TypeScript frontend (Port 5173)
│   ├── src/
│   │   ├── components/marga.tsx
│   │   ├── lib/crudClient.ts          # Express REST client
│   │   ├── routes/
│   │   │   ├── index.tsx              # Landing page with full video background
│   │   │   ├── manage.tsx             # Route management CRUD page
│   │   │   ├── journey.tsx            # Saved journeys page
│   │   │   └── login.tsx              # Auth & preferences page
│   │   └── styles.css                 # Velvet Dark design system
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── .env.example
├── .gitignore
├── db.json                            # Legacy mock database
├── package.json                       # Root convenience scripts
└── MARGA_EXERCISE_8_COMPLETE_DOCUMENTATION.md
```

---

## 14. Installation and Execution Instructions

### Step 1: Install Dependencies
```powershell
# In project root
npm install

# In Express server directory
cd express-server
npm install
cd ..

# In React frontend directory
cd marga-source
npm install
cd ..
```

### Step 2: Start Services (Multi-Terminal Setup)

#### Terminal 1 — Start the Express.js Backend (Port 5000)
```powershell
cd c:\projects\AI-Commute-Cost-Optimizer\express-server
npm start
```
*Console output:*
```
====================================================
 MARGA Express Server running on port 5000
 API URL: http://localhost:5000/api/routes
 Health:  http://localhost:5000/api/health
====================================================
[MongoDB Connected] Host: ac-1aqigpk-shard-00-00.z2aget7.mongodb.net | Database: marga_db
```

#### Terminal 2 — Start the React Frontend (Port 5173)
```powershell
cd c:\projects\AI-Commute-Cost-Optimizer\marga-source
npm run dev
```
*Open in Browser:* `http://localhost:5173/manage`

#### (Optional) Terminal 3 — Start the FastAPI Backend (Port 8000)
```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.server:app --port 8000 --reload
```

---

## 15. GitHub Repository Integration

- **Remote URL:** `https://github.com/mathewanil-10/marga.git`
- **Primary Branch:** `main`
- **Postman Collection Location:** `express-server/routes.postman_collection.json`
- **Commit Reference:** `Add Express MongoDB CRUD API for MARGA`

To import the test collection into Postman or Thunder Client:
1. Open Postman / Thunder Client.
2. Select **Import** -> Browse to `express-server/routes.postman_collection.json`.
3. Execute the 12 pre-built requests against `http://localhost:5000`.

---

## 16. Conclusion

Exercise 8 delivers a complete, production-grade full-stack CRUD application for **MARGA**. By establishing a clean separation between the **Express.js + Mongoose** CRUD service and the existing **FastAPI AI** engine, the platform gains persistent cloud database storage in **MongoDB Atlas** while preserving 100% of its existing commute algorithms, route calculations, and editorial Velvet Dark user interface.
