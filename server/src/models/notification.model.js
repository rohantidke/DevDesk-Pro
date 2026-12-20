import mongoose from 'mongoose';

export const NOTIFICATION_TYPES = Object.freeze([
  'incident_assigned',
  'priority_changed',
  'status_changed',
  'comment_added',
  'sla_warning',
  'sla_breached',
]);

const cleanTransform = (_doc, ret) => {
  delete ret.__v;
  return ret;
};

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient is required.'],
      index: true,
    },
    incident: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      default: null,
      index: true,
    },
    type: {
      type: String,
      required: [true, 'Notification type is required.'],
      enum: {
        values: NOTIFICATION_TYPES,
        message: 'Invalid notification type.',
      },
    },
    title: {
      type: String,
      required: [true, 'Notification title is required.'],
      trim: true,
      maxlength: [120, 'Title must not exceed 120 characters.'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required.'],
      trim: true,
      maxlength: [500, 'Message must not exceed 500 characters.'],
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: cleanTransform },
    toObject: { transform: cleanTransform },
  },
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export const Notification =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
export default Notification;
