import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { ROLES, ROLE_VALUES } from '../utils/constants.js';

const SALT_ROUNDS = 12;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sanitizeTransform = (_doc, ret) => {
  delete ret.password;
  delete ret.__v;
  return ret;
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [100, 'Name must not exceed 100 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must be at least 8 characters.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ROLE_VALUES,
        message: 'Invalid role value.',
      },
      default: ROLES.EMPLOYEE,
      index: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: [80, 'Department must not exceed 80 characters.'],
      default: 'General',
    },
    jobTitle: {
      type: String,
      trim: true,
      maxlength: [100, 'Job title must not exceed 100 characters.'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    preferences: {
      theme: {
        type: String,
        enum: {
          values: ['light', 'dark', 'system'],
          message: 'Theme must be light, dark, or system.',
        },
        default: 'system',
      },
      notifications: {
        incidentAssigned: { type: Boolean, default: true },
        statusChanged: { type: Boolean, default: true },
        priorityChanged: { type: Boolean, default: true },
        commentAdded: { type: Boolean, default: true },
        slaAlerts: { type: Boolean, default: true },
      },
    },
  },
  {
    timestamps: true,
    toJSON: { transform: sanitizeTransform },
    toObject: { transform: sanitizeTransform },
  },
);

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ name: 1 });

userSchema.pre('save', async function hashPasswordIfModified() {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!candidatePassword || !this.password) {
    return false;
  }

  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
