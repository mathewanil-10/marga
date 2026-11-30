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

// Indexes for high-performance searching and filtering
routeSchema.index({ mode: 1 });
routeSchema.index({ origin: 'text', destination: 'text' });
routeSchema.index({ createdAt: -1 });

// Explicitly bind to 'routes' collection in marga_db
const Route = mongoose.model('Route', routeSchema, 'routes');

module.exports = Route;
