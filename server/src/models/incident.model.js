import mongoose from 'mongoose';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_PRIORITIES,
  INCIDENT_PRIORITY_VALUES,
  INCIDENT_STATUSES,
  INCIDENT_STATUS_VALUES,
} from '../utils/constants.js';

const cleanTransform = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const incidentSchema = new mongoose.Schema(
  {
    incidentId: {
      type: String,
      required: [true, 'Incident ID is required.'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Incident title is required.'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters.'],
      maxlength: [160, 'Title must not exceed 160 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Incident description is required.'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters.'],
      maxlength: [5000, 'Description must not exceed 5000 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      enum: {
        values: INCIDENT_CATEGORIES,
        message: 'Invalid incident category.',
      },
      index: true,
    },
    priority: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      enum: {
        values: INCIDENT_PRIORITY_VALUES,
        message: 'Invalid incident priority.',
      },
      default: INCIDENT_PRIORITIES.MEDIUM,
      index: true,
    },
    status: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      enum: {
        values: INCIDENT_STATUS_VALUES,
        message: 'Invalid incident status.',
      },
      default: INCIDENT_STATUSES.OPEN,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter is required.'],
      index: true,
    },
    assignedEngineer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: [80, 'Department must not exceed 80 characters.'],
      default: 'General',
      index: true,
    },
    responseDueAt: {
      type: Date,
      required: [true, 'SLA response due date is required.'],
    },
    dueDate: {
      type: Date,
      required: [true, 'SLA resolution due date is required.'],
      index: true,
    },
    firstResponseAt: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    closedAt: {
      type: Date,
      default: null,
    },
    resolution: {
      type: String,
      trim: true,
      maxlength: [5000, 'Resolution must not exceed 5000 characters.'],
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanTransform },
    toObject: { transform: cleanTransform },
  },
);

// Compound indexes for common queries, filtering, and dashboard aggregations
incidentSchema.index({ status: 1, priority: 1, createdAt: -1 });
incidentSchema.index({ assignedEngineer: 1, status: 1, dueDate: 1 });
incidentSchema.index({ reporter: 1, createdAt: -1 });
incidentSchema.index({ category: 1, status: 1 });
incidentSchema.index({ dueDate: 1, status: 1 });
incidentSchema.index({
  title: 'text',
  description: 'text',
  incidentId: 'text',
});

export const Incident =
  mongoose.models.Incident || mongoose.model('Incident', incidentSchema);
export default Incident;
