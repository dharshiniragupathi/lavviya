import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDatabase } from '../config/db.js';
import User from '../models/User.js';
import { hashPassword } from '../services/authService.js';

/**
 * Controlled initial admin setup script.
 * Reads credentials from ADMIN_EMAIL / ADMIN_PASSWORD environment variables.
 */
const seedAdmin = async () => {
  const { name, email, password, phone } = env.adminSeed;

  if (!email || !password) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env before seeding an admin.'
    );
  }

  await connectDatabase();

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    if (existing.role !== 'admin') {
      throw new Error(
        `Account ${normalizedEmail} already exists with role '${existing.role}'. Refusing to elevate automatically.`
      );
    }
    console.log(`[LAAVIYA] Admin account already exists: ${normalizedEmail}`);
    return;
  }

  const passwordHash = await hashPassword(password);

  await User.create({
    name,
    email: normalizedEmail,
    phone: phone || undefined,
    passwordHash,
    role: 'admin',
    accountStatus: 'active',
  });

  console.log(`[LAAVIYA] Initial admin account created: ${normalizedEmail}`);
};

seedAdmin()
  .catch((error) => {
    console.error('[LAAVIYA] Admin seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close().catch(() => null);
  });
