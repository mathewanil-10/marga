# CommuteIQ (MARGA Project)

An AI-powered, multi-modal travel cost and time optimizer that helps commuters make smart travel decisions by comparing various transport options (Bus, Metro, Cab, Auto, Bike, Walking) and providing intelligent recommendations based on user preferences (Cheapest, Fastest, Balanced).

## Features
- **Live Geocoding**: Resolves physical locations to map coordinates using OpenRouteService.
- **Route Calculation**: Determines real-world road distances and estimated travel times.
- **Multi-Modal Comparison**: Compares 6 different travel modes.
- **AI Recommendation Engine**: Recommends the optimal transport mode tailored to user preferences.
- **Data Persistence**: Asynchronously logs journey data to a local MongoDB database for historical tracking.

## Technology Stack
- **Frontend**: HTML5, Tailwind CSS, JavaScript (Vanilla fetch API)
- **Backend**: Python 3, FastAPI, Uvicorn
- **Database**: MongoDB (motor async driver)
- **External API**: OpenRouteService (Geocoding & Directions API)

## Prerequisites
1. **Python 3.8+** installed.
2. **MongoDB** installed and running locally on port 27017.
3. **OpenRouteService API Key**: Get a free key from [openrouteservice.org](https://openrouteservice.org/).

## Setup Instructions

### 1. Environment Variables
1. Ensure the `.env.example` is copied to `.env` inside the `backend` folder (or project root, both are supported).
2. Open your `.env` file.
3. Add your `ORS_API_KEY`:
   ```env
   ORS_API_KEY=your_actual_api_key_here
   MONGODB_URI=mongodb://localhost:27017
   MONGODB_DB_NAME=marga_db
   ```

### 2. Install Dependencies
Open your terminal in the project root directory and run:
```bash
pip install -r requirements.txt
```

### 3. Start the Server
Run the FastAPI backend server using Uvicorn:
```bash
python -m uvicorn backend.server:app --reload
```
Alternatively, you can just run:
```bash
python backend/server.py
```

### 4. Access the Application
- **Frontend UI**: Open your web browser and navigate to `http://localhost:8000`
- **API Documentation (Swagger UI)**: Navigate to `http://localhost:8000/docs`

## Evaluation API Endpoints
To test the API directly or via Postman:
- **Health Check**: `GET http://localhost:8000/api/health`
- **Recent Journeys (DB Check)**: `GET http://localhost:8000/api/journeys/recent`
- **Geocode**: `GET http://localhost:8000/api/geocode?address=Majestic`
- **Full Journey Calculation**: `POST http://localhost:8000/api/journey`
  ```json
  {
      "source": "Christ University Bengaluru",
      "destination": "Majestic Bus Stand",
      "preference": "cheapest"
  }
  ```
