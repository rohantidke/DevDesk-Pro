import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/user.model.js';
import { ROLES } from '../utils/constants.js';

/**
 * Safely promote an already-registered user account to the admin role.
 * Usage: node src/scripts/promoteAdmin.js user@company.com
 *
 * No default credentials or passwords are stored in this script.
 */
const run = async () => {
  const emailArg = process.argv[2]?.trim().toLowerCase();

  if (!emailArg || !emailArg.includes('@')) {
    console.error('Usage: node src/scripts/promoteAdmin.js <registered-email>');
    process.exit(1);
  }

  try {
    await connectDB();
    const user = await User.findOneAndUpdate(
      { email: emailArg },
      { role: ROLES.ADMIN, isActive: true },
      { new: true },
    );

    if (!user) {
      console.error(`No user found with email: ${emailArg}`);
      process.exitCode = 1;
    } else {
      console.log(`Promoted ${user.email} to role: ${user.role}`);
    }
  } catch (error) {
    console.error(`Failed to promote user: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

run();
