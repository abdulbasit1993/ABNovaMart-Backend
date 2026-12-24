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
const DEMO_USER_EMAIL =
  process.env.DEMO_USER_EMAIL || "usertest212@yopmail.com";
const DEMO_USER_PASSWORD = process.env.DEMO_USER_PASSWORD || "12345678";

if (!DATABASE_URL || !REG_ADMIN_EMAIL || !REG_ADMIN_PASSWORD) {
  console.error(
    "❌ Missing DATABASE_URL, ADMIN_EMAIL, or ADMIN_PASSWORD in .env",
  );
  process.exit(1);
}

if (
  REG_ADMIN_PASSWORD.length < 6 ||
  DEMO_ADMIN_PASSWORD.length < 6 ||
  DEMO_USER_PASSWORD.length < 6
) {
  console.error("❌ Passwords must be at least 6 characters long.");
  process.exit(1);
}

const SALT_ROUNDS = 10;

const usersToSeed = [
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
  {
    label: "Demo USER",
    email: DEMO_USER_EMAIL.toLowerCase().trim(),
    plainPassword: DEMO_USER_PASSWORD,
    firstName: "Demo",
    lastName: "User",
    phone: "0000000002",
    role: "USER",
    isVerified: true,
    resetOnSeed: true, // Always resets demo credentials on deploy/seed
  },
];

async function upsertUser(seedUser) {
  const hashedPassword = await bcrypt.hash(
    seedUser.plainPassword,
    SALT_ROUNDS,
  );

  const payload = {
    email: seedUser.email,
    password: hashedPassword,
    role: seedUser.role,
    firstName: seedUser.firstName,
    lastName: seedUser.lastName,
    phone: seedUser.phone,
    isVerified: seedUser.isVerified,
  };

  const updateOp = seedUser.resetOnSeed
    ? { $set: payload }
    : { $setOnInsert: payload };

  return User.findOneAndUpdate({ email: seedUser.email }, updateOp, {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true,
  });
}

async function main() {
  console.log("🌱 Seeding ADMIN and demo USER accounts...");
  await mongoose.connect(DATABASE_URL);
  console.log("✅ Connected to MongoDB");

  try {
    for (const seedUser of usersToSeed) {
      const user = await upsertUser(seedUser);

      console.log(
        `✅ Seeded ${seedUser.label}: ${user.email} | role=${user.role} | _id=${user._id}`,
      );
    }

    console.log("🎉 Done seeding ADMIN and demo USER accounts.");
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
