import mongoose from 'mongoose';
import { ACTIVITY_ACTION_VALUES } from '../utils/constants.js';

const cleanTransform = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const activityLogSchema = new mongoose.Schema(
  {
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: [true, 'Incident reference is required.'],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      index: true,
    },
    action: {
      type: String,
      required: [true, 'Activity action is required.'],
      enum: {
        values: ACTIVITY_ACTION_VALUES,
        message: 'Invalid activity action.',
      },
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Activity description is required.'],
      trim: true,
      maxlength: [500, 'Activity description must not exceed 500 characters.'],
    },
    previousValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    newValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanTransform },
    toObject: { transform: cleanTransform },
  },
);

activityLogSchema.index({ incident: 1, createdAt: -1 });
activityLogSchema.index({ createdAt: -1 });

export const ActivityLog =
  mongoose.models.ActivityLog || mongoose.model('ActivityLog', activityLogSchema);
export default ActivityLog;
