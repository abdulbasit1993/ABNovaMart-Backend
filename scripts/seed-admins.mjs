import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { User } from "../src/models/user/user.model.js";

const DATABASE_URL = process.env.DATABASE_URL;
const REG_ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const REG_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DEMO_ADMIN_EMAIL =
  process.env.DEMO_ADMIN_EMAIL || "admintest212@yopmail.com";
const DEMO_ADMIN_PASSWORD = process.env.DEMO_ADMIN_PASSWORD || "12345678";

if (!DATABASE_URL || !REG_ADMIN_EMAIL || !REG_ADMIN_PASSWORD) {
  console.error(
    "❌ Missing DATABASE_URL, ADMIN_EMAIL, or ADMIN_PASSWORD in .env",
  );
  process.exit(1);
}

if (REG_ADMIN_PASSWORD.length < 6 || DEMO_ADMIN_PASSWORD.length < 6) {
  console.error("❌ Admin passwords must be at least 6 characters long.");
  process.exit(1);
}

const SALT_ROUNDS = 10;

const adminsToSeed = [
  {
    label: "Demo ADMIN",
    email: DEMO_ADMIN_EMAIL.toLowerCase().trim(),
    plainPassword: DEMO_ADMIN_PASSWORD,
    firstName: "Admin",
    lastName: "Test",
    phone: "0000000000",
    role: "ADMIN",
    isVerified: true,
    resetOnSeed: true, // Always resets demo credentials on deploy/seed
  },
  {
    label: "Owner ADMIN",
    email: REG_ADMIN_EMAIL.toLowerCase().trim(),
    plainPassword: REG_ADMIN_PASSWORD,
    firstName: "ABNovaMart",
    lastName: "Admin",
    phone: "0000000001",
    role: "ADMIN",
    isVerified: true,
    resetOnSeed: false, // Only inserts once; won't overwrite your real account
  },
];

async function upsertAdmin(admin) {
  const hashedPassword = await bcrypt.hash(admin.plainPassword, SALT_ROUNDS);

  const payload = {
    email: admin.email,
    password: hashedPassword,
    role: "ADMIN",
    firstName: admin.firstName,
    lastName: admin.lastName,
    phone: admin.phone,
    isVerified: admin.isVerified,
  };

  const updateOp = admin.resetOnSeed
    ? { $set: payload }
    : { $setOnInsert: payload };

  return User.findOneAndUpdate({ email: admin.email }, updateOp, {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true,
  });
}

async function main() {
  console.log("🌱 Seeding ADMIN users...");
  await mongoose.connect(DATABASE_URL);
  console.log("✅ Connected to MongoDB");

  try {
    for (const admin of adminsToSeed) {
      const user = await upsertAdmin(admin);

      console.log(
        `✅ Seeded ${admin.label}: ${user.email} | role=${user.role} | _id=${user._id}`,
      );
    }

    console.log("🎉 Done seeding ADMIN users.");
  } catch (error) {
    console.error("Seeding failed: ", error?.message || error);

    if (error?.code === 11000) {
      console.error(
        "Hint: Duplicate key error. Check the users collection/unique indexes. ",
      );
    }

    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
  }
}

main();
