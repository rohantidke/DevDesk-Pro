import mongoose from 'mongoose';
import { INCIDENT_PRIORITY_VALUES } from '../utils/constants.js';

const cleanTransform = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

/**
 * SLA policy schema defining target response and resolution times (in hours)
 * for each incident priority level.
 */
const slaSchema = new mongoose.Schema(
  {
    priority: {
      type: String,
      required: [true, 'Priority is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      enum: {
        values: INCIDENT_PRIORITY_VALUES,
        message: 'Invalid SLA priority value.',
      },
    },
    responseTime: {
      type: Number,
      required: [true, 'Response time (hours) is required.'],
      min: [0.1, 'Response time must be greater than 0 hours.'],
    },
    resolutionTime: {
      type: Number,
      required: [true, 'Resolution time (hours) is required.'],
      min: [0.1, 'Resolution time must be greater than 0 hours.'],
      validate: {
        validator(value) {
          return this.responseTime == null || value >= this.responseTime;
        },
        message: 'Resolution time must be greater than or equal to response time.',
      },
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanTransform },
    toObject: { transform: cleanTransform },
  },
);

export const SLA = mongoose.models.SLA || mongoose.model('SLA', slaSchema);
export default SLA;
