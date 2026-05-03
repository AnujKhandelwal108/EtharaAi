const bcrypt = require("bcryptjs");
const dotenv = require("dotenv");
const connectDB = require("./src/config/db");
const User = require("./src/models/User");

dotenv.config();

(async () => {
  try {
    await connectDB();

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error("ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD are required in .env");
    }

    const existing = await User.findOne({ email: ADMIN_EMAIL });
    if (existing) {
      console.log("Admin already exists.");
      process.exit(0);
    }

    const password = await bcrypt.hash(ADMIN_PASSWORD, 10);
    await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password,
      role: "Admin",
    });

    console.log("Admin created successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exit(1);
  }
})();
