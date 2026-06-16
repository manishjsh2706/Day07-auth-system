const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


const register = async (req, res) => {
 try {
   const { name, email, password } = req.body;

   const existingUser = await User.findOne({ email });

   if (existingUser) {
     return res.status(400).json({
       message: "User already exists"
     });
   }

   const hashedPassword = await bcrypt.hash(password, 10);

   const user = await User.create({
     name,
     email,
     password: hashedPassword
   });

   res.status(201).json({
     message: "User registered successfully",
     user
   });

 } catch (error) {
   res.status(500).json({
     error: error.message
   });
 }
};

const login = async (req, res) => {

 try {

   const { email, password } = req.body;

   const user = await User.findOne({ email });

   if (!user) {
     return res.status(404).json({
       message: "User not found"
     });
   }

   const isMatch = await bcrypt.compare(
     password,
     user.password
   );

   if (!isMatch) {
     return res.status(401).json({
       message: "Invalid credentials"
     });
   }

   const token = jwt.sign(
     {
       userId: user._id,
       role: user.role
     },
     process.env.JWT_SECRET,
     {
       expiresIn: "1h"
     }
   );

   res.json({
     token
   });

 } catch (error) {

   res.status(500).json({
     error: error.message
   });

 }
};


// Profile
const profile = async (req, res) => {
 const user = await User.findById(req.user.userId).select("-password");
 res.json(user);
};


// Admin: Get all users
const getAllUsers = async (req, res) => {
 const users = await User.find().select("-password");
 res.json(users);
};


// ✅ EXPORT EVERYTHING PROPERLY
module.exports = {
 register,
 login,
 profile,
 getAllUsers
};


