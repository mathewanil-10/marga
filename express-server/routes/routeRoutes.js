const express = require('express');
const mongoose = require('mongoose');
const Route = require('../models/Route');

const router = express.Router();

/**
 * @route   GET /api/routes
 * @desc    Get all commute routes with optional filtering and search
 * @query   mode, origin, destination, trafficLevel, q
 */
router.get('/', async (req, res, next) => {
  try {
    const { mode, origin, destination, trafficLevel, q } = req.query;
    const filter = {};

    // Specific mode filter (e.g. ?mode=metro)
    if (mode && typeof mode === 'string') {
      filter.mode = mode.toLowerCase().trim();
    }

    // Origin filter (case-insensitive partial match)
    if (origin && typeof origin === 'string') {
      filter.origin = { $regex: origin.trim(), $options: 'i' };
    }

    // Destination filter (case-insensitive partial match)
    if (destination && typeof destination === 'string') {
      filter.destination = { $regex: destination.trim(), $options: 'i' };
    }

    // Traffic level filter
    if (trafficLevel && typeof trafficLevel === 'string') {
      filter.trafficLevel = trafficLevel.toLowerCase().trim();
    }

    // Global search across origin, destination, and mode (e.g. ?q=metro)
    if (q && typeof q === 'string' && q.trim()) {
      const searchTerm = q.trim();
      const searchRegex = { $regex: searchTerm, $options: 'i' };
      filter.$or = [
        { origin: searchRegex },
        { destination: searchRegex },
        { mode: searchRegex },
        { trafficLevel: searchRegex },
      ];
    }

    const routes = await Route.find(filter).sort({ createdAt: -1 });
    res.status(200).json(routes);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/routes/:id
 * @desc    Get a single route by ID
 */
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid route ID format: '${id}'. Must be a 24-character hexadecimal ObjectId.`,
      });
    }

    const route = await Route.findById(id);
    if (!route) {
      return res.status(404).json({
        success: false,
        message: `Route with ID '${id}' was not found in the database.`,
      });
    }

    res.status(200).json(route);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/routes
 * @desc    Create a new commute route
 */
router.post('/', async (req, res, next) => {
  try {
    const { origin, destination, mode, cost, duration, trafficLevel, distance } = req.body;

    // Explicit field validation for early clear feedback
    const missingFields = [];
    if (!origin || !origin.toString().trim()) missingFields.push('origin');
    if (!destination || !destination.toString().trim()) missingFields.push('destination');
    if (!mode || !mode.toString().trim()) missingFields.push('mode');
    if (cost === undefined || cost === null || cost === '') missingFields.push('cost');
    if (duration === undefined || duration === null || duration === '') missingFields.push('duration');

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required field(s): ${missingFields.join(', ')}`,
      });
    }

    const newRoute = new Route({
      origin: origin.toString().trim(),
      destination: destination.toString().trim(),
      mode: mode.toString().trim().toLowerCase(),
      cost: Number(cost),
      duration: Number(duration),
      trafficLevel: trafficLevel ? trafficLevel.toString().trim().toLowerCase() : 'medium',
      distance: distance ? Number(distance) : undefined,
    });

    const savedRoute = await newRoute.save();
    res.status(201).json(savedRoute);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   PUT /api/routes/:id
 * @desc    Update an existing commute route by ID
 */
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid route ID format: '${id}'. Must be a 24-character hexadecimal ObjectId.`,
      });
    }

    const { origin, destination, mode, cost, duration, trafficLevel, distance } = req.body;

    const updateData = {};
    if (origin !== undefined) updateData.origin = origin.toString().trim();
    if (destination !== undefined) updateData.destination = destination.toString().trim();
    if (mode !== undefined) updateData.mode = mode.toString().trim().toLowerCase();
    if (cost !== undefined && cost !== '') updateData.cost = Number(cost);
    if (duration !== undefined && duration !== '') updateData.duration = Number(duration);
    if (trafficLevel !== undefined) updateData.trafficLevel = trafficLevel.toString().trim().toLowerCase();
    if (distance !== undefined && distance !== '') updateData.distance = Number(distance);

    const updatedRoute = await Route.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedRoute) {
      return res.status(404).json({
        success: false,
        message: `Cannot update. Route with ID '${id}' was not found.`,
      });
    }

    res.status(200).json(updatedRoute);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   DELETE /api/routes/:id
 * @desc    Delete a commute route by ID
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: `Invalid route ID format: '${id}'. Must be a 24-character hexadecimal ObjectId.`,
      });
    }

    const deletedRoute = await Route.findByIdAndDelete(id);

    if (!deletedRoute) {
      return res.status(404).json({
        success: false,
        message: `Cannot delete. Route with ID '${id}' was not found.`,
      });
    }

    res.status(200).json({
      success: true,
      message: `Route '${deletedRoute.origin} → ${deletedRoute.destination}' was successfully deleted.`,
      id: deletedRoute._id,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/routes/seed
 * @desc    Seed baseline Bengaluru routes if database collection is empty
 */
router.post('/seed', async (req, res, next) => {
  try {
    const count = await Route.countDocuments();
    if (count > 0 && !req.query.force) {
      return res.status(200).json({
        message: `Database already contains ${count} route(s). Pass ?force=true to reseed.`,
        count,
      });
    }

    if (req.query.force) {
      await Route.deleteMany({});
    }

    const baselineRoutes = [
      { origin: 'Indiranagar', destination: 'MG Road', mode: 'metro', cost: 30, duration: 15, trafficLevel: 'low', distance: 4.2 },
      { origin: 'Whitefield', destination: 'Electronic City', mode: 'bus', cost: 45, duration: 50, trafficLevel: 'high', distance: 28.5 },
      { origin: 'Koramangala', destination: 'Hebbal', mode: 'cab', cost: 280, duration: 35, trafficLevel: 'medium', distance: 18.0 },
      { origin: 'Jayanagar', destination: 'Vidhana Soudha', mode: 'auto', cost: 85, duration: 22, trafficLevel: 'medium', distance: 7.5 },
      { origin: 'HSR Layout', destination: 'Bellandur', mode: 'bike', cost: 35, duration: 12, trafficLevel: 'low', distance: 5.1 },
      { origin: 'Cubbon Park', destination: 'Church Street', mode: 'walking', cost: 0, duration: 14, trafficLevel: 'low', distance: 1.1 },
    ];

    const inserted = await Route.insertMany(baselineRoutes);
    res.status(201).json({
      success: true,
      message: `Successfully seeded ${inserted.length} baseline routes.`,
      routes: inserted,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
