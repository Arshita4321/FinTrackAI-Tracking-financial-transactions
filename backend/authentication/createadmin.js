const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./User');  // Make sure this path points to your User model
require('.env').config();       // To load DB connection string

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('MongoDB Connected'))
.catch(err => console.error(err));

async function createAdmin() {
  try {
    const email = "admin@fintack.com";
    const password = "admin123!"; // You can change this
    const name = "Super Admin";

    // Check if admin already exists
    const existingAdmin = await User.findOne({ email });
    if (existingAdmin) {
      console.log("Admin already exists");
      return process.exit();
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin user
    const admin = new User({
      name,
      email,
      password: hashedPassword,
      role: 'admin'
    });

    await admin.save();
    console.log("Admin user created successfully!");
    process.exit();
  } catch (err) {
    console.error("Error creating admin:", err);
    process.exit(1);
  }
}

createAdmin();
