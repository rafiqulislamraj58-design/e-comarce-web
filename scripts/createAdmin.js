import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { User } from "../src/models/users/user.model.js";

dotenv.config();

const createAdmin = async () => {
  try {
    const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, BCRYPT_SALT_ROUNDS } =
      process.env;

    if (!MONGODB_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      console.error("Missing MONGODB_URI, ADMIN_EMAIL, or ADMIN_PASSWORD in .env");
      process.exit(1);
    }

    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB Connected for Admin Seeding...");

    const normalizedEmail = ADMIN_EMAIL.trim().toLowerCase();
    const existingAdmin = await User.findOne({ email: normalizedEmail });

    if (existingAdmin) {
      console.log(`Admin already exists with email: ${normalizedEmail}`);
      process.exit(0);
    }

    const saltRounds = Number(BCRYPT_SALT_ROUNDS) || 12;
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, saltRounds);

    const admin = await User.create({
      name: ADMIN_NAME || "Moment Borka Admin",
      email: normalizedEmail,
      passwordHash,
      role: "admin",
      isActive: true,
      emailVerified: true,
    });

    console.log("Admin created successfully!");
    console.log({
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
    });

    process.exit(0);
  } catch (error) {
    console.error("Error creating admin:", error.message);
    process.exit(1);
  }
};

createAdmin();