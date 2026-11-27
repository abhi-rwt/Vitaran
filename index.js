require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const Razorpay = require("razorpay");
const cors = require("cors");

const User = require("./models/User");
const userRoutes = require("./routes/user");

const app = express();

/* ===================== MIDDLEWARE ===================== */
app.use(cors({ origin: 'https://vitaran.onrender.com' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, "public")));

/* ===================== HEALTH CHECK ===================== */
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

/* ===================== ROOT ROUTE ===================== */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "landing.html"));
});

// Landing page ka clean URL
app.get("/home", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "landing.html"));
});

/* =========================== RESET USERS (TEMP) ===========================
app.get("/reset-users", async (req,res)=>{
    try{
        await User.deleteMany({});
        res.send("All users deleted ✅");
    }catch(err){
        console.log("Reset Error:", err);
        res.send("Error ❌");
    }
});
========================================================================= */

/* ===================== MONGODB CONNECTION ===================== */
const mongoUri = process.env.MONGO_URI;

function connectDB() {
  if (!mongoUri) {
    console.error("🔴 MONGO_URI is not set. Add it to .env (local) or Environment variables (Render).");
    return;
  }

  mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 })
    .then(() => console.log("🟢 MongoDB Connected to Atlas (Vitaran DB)"))
    .catch(err => {
      console.error("🔴 MongoDB Connection Failed:", err.message);
      console.error("   → Atlas me cluster Resume karo ya MONGO_URI update karo. 30s baad retry hoga...");
      setTimeout(connectDB, 30000);
    });
}

connectDB();

mongoose.connection.on("disconnected", () => console.warn("🟡 MongoDB disconnected"));
mongoose.connection.on("reconnected", () => console.log("🟢 MongoDB reconnected"));

/* ===================== EMAIL VALIDATION ===================== */
function validEmail(email) {
  const regex = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/;
  return regex.test(email);
}

/* ===================== REGISTER ===================== */
app.post("/api/auth/register", async (req, res) => {
  try {
    let { name, email, phone, password, aadhaar } = req.body;

    if (!name ||!email ||!phone ||!password)
      return res.json({ success: false, message: "All fields required" });

    email = email.toLowerCase().trim();

    if (!validEmail(email))
      return res.json({ success: false, message: "Invalid email format" });

    if (!/^\d{10}$/.test(phone))
      return res.json({ success: false, message: "Phone must be exactly 10 digits" });

    if (password.length < 6)
      return res.json({ success: false, message: "Password minimum 6 characters" });

    if (aadhaar && !/^\d{12}$/.test(String(aadhaar).trim()))
      return res.json({ success: false, message: "Aadhaar must be exactly 12 digits" });

    const exists = await User.findOne({ email });
    if (exists)
      return res.json({ success: false, message: "User already exists" });

    const hash = await bcrypt.hash(password, 10);

    await User.create({
      name,
      email,
      phone,
      password: hash,
      ...(aadhaar ? { idType: "Aadhar", idNumber: String(aadhaar).trim() } : {})
    });

    res.json({ success: true });

  } catch (err) {
    console.log("Register Error:", err);
    res.status(500).json({ success: false });
  }
});

/* ===================== LOGIN - 🔥 FIXED ===================== */
app.post("/api/auth/login", async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email ||!password)
      return res.json({ success: false, message: "Missing fields" });

    email = email.toLowerCase().trim();

    const user = await User.findOne({ email });
    if (!user)
      return res.json({ success: false, message: "User not found" });

    const match = await bcrypt.compare(password, user.password);
    if (!match)
      return res.json({ success: false, message: "Wrong password" });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // 🔥 FIX: User data bhi bhejo subscription check ke liye
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        subscription: user.plan,
        plan: user.plan,
        photo: user.photo || null,
        profileCompleted: user.profileCompleted || false,
        isVerified: user.isVerified || false
      }
    });

  } catch (err) {
    console.log("Login Error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ===================== GET CURRENT USER - 🔥 FIXED ===================== */
app.post("/api/auth/me", async (req, res) => {
  try {
    const { token } = req.body;

    if (!token)
      return res.json({ success: false });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user)
      return res.json({ success: false });

    // 🔥 FIX: If user has plan but no planActivatedAt, use createdAt and save to DB
    if (user.plan && user.plan !== 'none' && !user.planActivatedAt) {
      user.planActivatedAt = user.createdAt;
      await user.save();
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        phone: user.phone || null,
        idType: user.idType || null,
        idNumber: user.idNumber || null,
        photo: user.photo || null,
        isFirstLogin: user.isFirstLogin || false,
        isVerified: user.isVerified || false,
        profileCompleted: user.profileCompleted || false,
        planActivatedAt: user.planActivatedAt || null,
        createdAt: user.createdAt
      }
    });

  } catch (err) {
    res.json({ success: false });
  }
});

/* ===================== RESET PASSWORD ===================== */
app.post("/api/auth/reset-password", async (req, res) => {
  try {
    let { email, newPassword } = req.body;

    if (!email ||!newPassword)
      return res.json({ success: false, message: "All fields required" });

    email = email.toLowerCase().trim();

    const user = await User.findOne({ email });
    if (!user)
      return res.json({ success: false, message: "User not found" });

    if (newPassword.length < 6)
      return res.json({ success: false, message: "Password minimum 6 characters" });

    const hash = await bcrypt.hash(newPassword, 10);
    user.password = hash;
    await user.save();

    res.json({ success: true });

  } catch (err) {
    console.log("Reset Error:", err);
    res.status(500).json({ success: false });
  }
});

/* ===================== COMPLETE PROFILE - 🔥 FIXED ===================== */
app.post("/api/auth/complete-profile", async (req, res) => {
  try {
    const { token, plan, idType, idNum, photo } = req.body;

    if (!token ||!plan ||!idType ||!idNum) {
      return res.json({ success: false, error: "All fields required" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) return res.json({ success: false, error: "User not found" });

    user.plan = plan;
    user.idType = idType;
    user.idNumber = idNum;
    user.photo = photo;
    user.profileCompleted = true;
    user.isVerified = true;
    user.isFirstLogin = false;
    user.planActivatedAt = new Date();

    await user.save();

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        photo: user.photo,
        profileCompleted: true,
        isVerified: true,
        planActivatedAt: user.planActivatedAt // 🔥 LINE 2 ADD KI
      }
    });

  } catch (err) {
    console.log("Complete Profile Error:", err);
    res.json({ success: false, error: err.message });
  }
});

/* ===================== SUBSCRIPTION SAVE - NEW USER ===================== */
app.post("/api/subscription/save", async (req, res) => {
  try {
    const { token, plan } = req.body;
    // 🔥 FIX: Log what plan is received
    console.log("🔥 /api/subscription/save - Plan received:", plan);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if(!user) return res.json({ success: false, error: "User not found" });

    if(user.plan) {
      return res.json({ success: false, error: "Use upgrade route for existing users" });
    }

    // 🔥 FIX: Direct save, no defaults
    user.plan = plan;
    console.log("🔥 Plan being saved to DB:", user.plan);
    user.planActivatedAt = new Date();
    await user.save();

    console.log("🔥 Plan saved to DB successfully:", user.plan);
    
    // 🔥 FIX: Return updated user object with plan details
    res.json({ 
      success: true, 
      plan: plan,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        planActivatedAt: user.planActivatedAt,
        createdAt: user.createdAt
      }
    });

  } catch (err) {
    console.log("Save plan error:", err);
    res.json({ success: false, error: err.message });
  }
});

/* ===================== SUBSCRIPTION UPGRADE - 🔥 FINAL MERGE LOGIC ===================== */
app.post("/api/subscription/upgrade", async (req, res) => {
  try {
    const { token, plan } = req.body;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);

    if(!user) return res.json({ success: false, error: "User not found" });

    const getCategory = (planStr) => {
      if (!planStr) return "";
      const p = planStr.toLowerCase();
      if (p.includes("all-in-one")) return "allinone";
      if (p.includes("food") && p.includes("e-commerce")) return "food-ecommerce";
      if (p.includes("grocery") && p.includes("e-commerce")) return "grocery-ecommerce";
      if (p.includes("both")) return "both";
      if (p.includes("food")) return "food";
      if (p.includes("grocery")) return "grocery";
      if (p.includes("e-commerce")) return "ecommerce";
      return "";
    };

    const currentCategory = getCategory(user.plan);
    const newCategory = getCategory(plan);

    const durationMatch = plan.match(/\d+\s*Month/i);
    const duration = durationMatch? durationMatch[0] : "1 Month";

    console.log("🔥 DB CURRENT PLAN:", user.plan);
    console.log("🔥 Current Category:", currentCategory, "| New Category:", newCategory);

    let finalPlan = plan;

    if (currentCategory === "allinone") {
      finalPlan = `All-in-One ${duration}`;
    }
    else if (currentCategory === "food-ecommerce" && newCategory === "grocery") {
      finalPlan = `All-in-One ${duration}`;
    }
    else if (currentCategory === "grocery-ecommerce" && newCategory === "food") {
      finalPlan = `All-in-One ${duration}`;
    }
    else if (currentCategory === "both" && newCategory === "ecommerce") {
      finalPlan = `All-in-One ${duration}`;
    }
    else if ((currentCategory === "food" && newCategory === "grocery") ||
             (currentCategory === "grocery" && newCategory === "food")) {
      finalPlan = `Both ${duration}`;
    }
    else if ((currentCategory === "food" && newCategory === "ecommerce") ||
             (currentCategory === "ecommerce" && newCategory === "food")) {
      finalPlan = `Food E-commerce ${duration}`;
    }
    else if ((currentCategory === "grocery" && newCategory === "ecommerce") ||
             (currentCategory === "ecommerce" && newCategory === "grocery")) {
      finalPlan = `Grocery E-commerce ${duration}`;
    }

    user.plan = finalPlan;
    user.planActivatedAt = new Date();
    await user.save();

    console.log("🔥 ✅ FINAL PLAN SAVED TO DB:", finalPlan);
    // 🔥 FIX: Return updated user object with plan details
    res.json({ 
      success: true, 
      plan: finalPlan, 
      newPlan: finalPlan,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        plan: user.plan,
        planActivatedAt: user.planActivatedAt,
        createdAt: user.createdAt
      }
    });

  } catch (err) {
    console.log("Upgrade plan error:", err);
    res.json({ success: false, error: err.message });
  }
});

/* ===================== RAZORPAY ===================== */
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

app.post("/api/payment/create-order", async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount) return res.json({ status: "error", message: "Amount required" });

    const order = await razorpay.orders.create({
      amount: amount * 100,
      currency: "INR",
      receipt: "vitaran_" + Date.now(),
    });

    res.json({
      status: "ok",
      key: process.env.RAZORPAY_KEY_ID,
      order,
    });

  } catch (err) {
    console.log("Payment Error:", err);
    res.json({ status: "error", message: err.message });
  }
});

// POST /api/user/update — profile edit (phone / aadhaar)
app.post("/api/user/update", async (req, res) => {
  try {
    const { token, phone, aadhar } = req.body;
    if (!token) return res.json({ success: false, error: "Please login again" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return res.json({ success: false, error: "User not found" });

    if (phone) {
      if (!/^\d{10}$/.test(phone))
        return res.json({ success: false, error: "Phone must be exactly 10 digits" });
      user.phone = phone;
    }

    const idNum = aadhar || req.body.idNumber;
    if (idNum) {
      if (!/^\d{12}$/.test(idNum))
        return res.json({ success: false, error: "Aadhaar must be exactly 12 digits" });
      user.idNumber = idNum;
      user.idType = user.idType || "Aadhar";
    }

    await user.save();
    res.json({ success: true });

  } catch (err) {
    console.log("Profile Update Error:", err);
    res.json({ success: false, error: "Update failed" });
  }
});

app.use('/api/user', userRoutes);

/* ===================== SERVER ===================== */
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Vitaran Server running on port ${PORT}`);
});
