require("dotenv").config({
    path: require("path").join(__dirname, ".env")
});

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "index.html"));
});

app.get("/results.html", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "results.html"));
});

app.get("/results", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "results.html"));
});

// Haversine straight-line distance calculation between two REAL geocoded coordinates
function calculateHaversineDistance(coords1, coords2) {
    const toRad = x => (x * Math.PI) / 180;
    const lon1 = coords1[0], lat1 = coords1[1];
    const lon2 = coords2[0], lat2 = coords2[1];
    const R = 6371; // Earth radius in kilometers

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Number((R * c).toFixed(2));
}

// Validate that coordinates fall within India's geographic bounding box.
// India approximate bounds: latitude 6–37°N, longitude 68–98°E.
// This catches cases where ORS geocoding resolves a place name to a
// location outside India (e.g. "Majestic" matching a venue in another country).
function isWithinIndia(coords) {
    const [lon, lat] = coords;
    return lat >= 6 && lat <= 37 && lon >= 68 && lon <= 98;
}

// Geocode place using OpenRouteService or parse coordinates
async function getCoordinates(place) {
    // 1. Check if user entered "latitude, longitude" coordinates
    if (typeof place === "string" && place.includes(",")) {
        const parts = place.split(",").map(p => parseFloat(p.trim()));
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            // ORS expects [longitude, latitude]
            return [parts[1], parts[0]];
        }
    }

    // 2. Perform real geocoding search via OpenRouteService.
    //    boundary.country restricts results to India (ISO 3166-1 alpha-3: IND).
    //    focus.point biases results toward Bengaluru for ambiguous names.
    const response = await axios.get(
        "https://api.openrouteservice.org/geocode/search",
        {
            params: {
                api_key: process.env.ORS_API_KEY,
                text: place,
                size: 1,
                "boundary.country": "IND",
                "focus.point.lon": 77.5946,
                "focus.point.lat": 12.9716
            },
            timeout: 7000
        }
    );

    const features = response.data?.features;

    if (!features || features.length === 0) {
        throw new Error(`Location not found: ${place}`);
    }

    const coords = features[0].geometry.coordinates;

    // Reject coordinates outside India's bounding box.
    // ORS geocoding can match a place name (e.g. "Majestic") to a location
    // in another country even with boundary.country set, because ORS may
    // not strictly enforce that filter for all providers.
    if (!isWithinIndia(coords)) {
        throw new Error(
            `Location "${place}" was resolved outside India. Please use a more specific name (e.g. "Majestic Bus Stand, Bengaluru").`
        );
    }

    return coords;
}

app.post("/api/route", async (req, res) => {
    try {
        const { source, destination, profile = "driving-car" } = req.body;

        if (!source || !destination) {
            return res.status(400).json({
                success: false,
                message: "Source and destination are required."
            });
        }

        // Step 1: Geocode both real locations. If geocoding fails, return a clear error.
        let sourceCoordinates, destinationCoordinates;
        try {
            sourceCoordinates = await getCoordinates(source);
            destinationCoordinates = await getCoordinates(destination);
        } catch (geocodeError) {
            console.warn("[GEOCODE ERROR]", geocodeError.message);
            return res.status(400).json({
                success: false,
                message: geocodeError.message.includes("outside India")
                    ? geocodeError.message
                    : "We could not find one or both locations. Please enter valid place names."
            });
        }

        // Debug: log the resolved coordinates for both locations.
        console.log(`[DEBUG] Source "${source}" → [lon: ${sourceCoordinates[0]}, lat: ${sourceCoordinates[1]}]`);
        console.log(`[DEBUG] Destination "${destination}" → [lon: ${destinationCoordinates[0]}, lat: ${destinationCoordinates[1]}]`);

        // Step 2: Try calculating actual road route via OpenRouteService Directions API
        let distanceKm;
        let durationMinutes;
        let geometry = null;
        let isEstimated = false;

        try {
            const routeResponse = await axios.post(
                `https://api.openrouteservice.org/v2/directions/${profile}/json`,
                {
                    coordinates: [
                        sourceCoordinates,
                        destinationCoordinates
                    ]
                },
                {
                    headers: {
                        Authorization: process.env.ORS_API_KEY,
                        "Content-Type": "application/json"
                    },
                    timeout: 7000
                }
            );

            const route = routeResponse.data.routes[0];
            const summary = route.summary;

            // ORS returns distance in metres and duration in seconds.
            // Convert exactly once here — do not modify these values downstream.
            distanceKm = Number((summary.distance / 1000).toFixed(2));
            durationMinutes = Math.round(summary.duration / 60);
            geometry = route.geometry;

            // Debug: log raw ORS values and the converted results.
            console.log(`[DEBUG] ORS raw distance: ${summary.distance}m → ${distanceKm} km`);
            console.log(`[DEBUG] ORS raw duration: ${summary.duration}s → ${durationMinutes} mins`);

        } catch (routeApiError) {
            console.warn("[ROUTE API] Directions API unavailable — using Haversine fallback:", routeApiError.message);

            // Step 3: Haversine straight-line distance from real geocoded coordinates.
            // This is an APPROXIMATION and is never a real road distance.
            const straightLineDist = calculateHaversineDistance(sourceCoordinates, destinationCoordinates);
            distanceKm = Math.max(0.5, straightLineDist);

            // Estimate travel time at approximately 25 km/h average urban speed.
            // This is a rough estimate and may not reflect actual travel conditions.
            durationMinutes = Math.max(5, Math.round((distanceKm / 25) * 60));
            isEstimated = true;

            console.log(`[DEBUG] Haversine fallback distance: ${distanceKm} km, estimated duration: ${durationMinutes} mins`);
        }

        // Debug: log the final values being sent to the frontend.
        console.log(`[DEBUG] Final response → distanceKm: ${distanceKm}, durationMinutes: ${durationMinutes}, isEstimated: ${isEstimated}`);

        res.json({
            success: true,
            source: typeof source === "string" ? { name: source } : source,
            destination: typeof destination === "string" ? { name: destination } : destination,
            distanceKm,
            durationMinutes,
            isEstimated,
            distanceType: isEstimated ? "approximate" : "road",
            notice: isEstimated
                ? "Approximate straight-line distance. Road routing is temporarily unavailable. This is NOT the actual road distance."
                : null,
            route: geometry
        });

    } catch (error) {
        console.error("Route processing error:", error.message);
        res.status(500).json({
            success: false,
            message: "Unable to process travel route."
        });
    }
});

app.post("/api/calculate-cost", (req, res) => {
    try {
        const { distanceKm } = req.body;

        if (
            typeof distanceKm !== "number" ||
            distanceKm < 0 ||
            !Number.isFinite(distanceKm)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid distance is required."
            });
        }

        // Fare assumptions (estimated, not official live fares):
        //   Bus  : ~₹2.5/km based on BMTC minimum/average fare structure.
        //          Minimum ₹10 for any journey.
        //   Metro: ~₹4/km (BMRCL slab average). Minimum ₹10.
        //   Cab  : ₹50 base fare + ₹15/km (Ola/Uber Bengaluru approximate).
        //   Auto : ₹30 base fare + ₹12/km (Bengaluru KSRTC auto rate approximate).
        //   Bike : ~₹3/km (Rapido/Bounce approximate).
        //   Walking: ₹0 — no fare applies.
        // All prices are estimates. Actual fares may vary by operator and time.
        const costs = {
            bus: Math.max(10, Math.round(distanceKm * 2.5)),
            metro: Math.max(10, Math.round(distanceKm * 4)),
            cab: Math.round(50 + distanceKm * 15),
            auto: Math.round(30 + distanceKm * 12),
            bike: Math.round(distanceKm * 3),
            walking: 0
        };

        res.json({
            success: true,
            distanceKm,
            currency: "INR",
            costs,
            estimatedCosts: costs,
            note: "These travel costs are estimated values."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to calculate travel costs."
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});