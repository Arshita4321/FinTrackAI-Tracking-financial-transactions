require('dotenv').config({ path: '../.env' });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User'); // fix this path

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

async function resetAdminPassword() {

  const email = "admin@fintack.com";
  const newPassword = "admin123!";

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await User.updateOne(
    { email },
    { password: hashedPassword, role: 'admin' }
  );

  console.log("✅ Password Reset Done");
  process.exit();
}

resetAdminPassword();
