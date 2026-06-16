NodeJS + MongoDB User Authentication System
Register → Login → Access Protected APIs
With bcrypt Password Hashing, JWT Authentication, Middleware Protection, and RBAC (Role-Based Access Control)
Scenario
Imagine you're building an Employee Management Portal.
Users can:
Register
Login
View their profile
Admins can:
View all users
Delete users
Access admin-only endpoints
Flow:
User Registers
     ↓
Password gets hashed using bcrypt
     ↓
User logs in
     ↓
JWT Token generated
     ↓
Token sent in API requests
     ↓
Auth Middleware validates token
     ↓
Role Middleware validates permissions
     ↓
Protected resource returned

Step 1: Install NodeJS
Verify installation:
node -v
Example:
v22.15.0
Verify npm:
npm -v
Step 2: Create Project
Open VS Code.
Open terminal:
mkdir auth-system
cd auth-system
Initialize:
npm init -y
Output:
package.json created
Step 3: Install Required Packages
Install dependencies:
npm install express mongoose bcryptjs jsonwebtoken dotenv cors
Install dev dependency:
npm install nodemon --save-dev

Step 4: Create Folder Structure
auth-system
│
├── config
│   └── db.js
│
├── models
│   └── User.js
│
├── routes
│   └── authRoutes.js
│
├── middleware
│   ├── authMiddleware.js
│   └── roleMiddleware.js
│
├── controllers
│   └── authController.js
│
├── .env
├── server.js
└── package.json
Create folders manually or:
mkdir config models routes middleware controllers
Step 5: Create MongoDB Atlas Cluster
Login to Atlas.
Navigate to:
Build → Database
Create:
Free M0 Cluster
Wait until cluster is ready.

Step 6: Create Database User
Atlas:
Security → Database Access
Create User:
Username: adminuser
Password: Admin@123
Grant:
Read and Write to Any Database
Step 7: Network Access
Atlas:
Network Access
Add IP:
0.0.0.0/0
Step 8: Get Connection String
Atlas:
Connect
→ Drivers
Copy:
mongodb+srv://adminuser:<password>@cluster0.xyz.mongodb.net/
Replace password.
Example:
mongodb+srv://adminuser:Admin@123@cluster0.xyz.mongodb.net/
Step 9: Create .env File
PORT=5000

MONGO_URI=mongodb+srv://adminuser:Admin@123@cluster0.xyz.mongodb.net/authdb

JWT_SECRET=myVeryStrongSecretKey
Step 10: Configure MongoDB Connection
config/db.js
const mongoose = require("mongoose");

const connectDB = async () => {
 try {
   await mongoose.connect(process.env.MONGO_URI);

   console.log("MongoDB Connected");
 } catch (error) {
   console.log(error.message);
   process.exit(1);
 }
};

module.exports = connectDB;
Step 11: Create User Model
models/User.js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
 {
   name: {
     type: String,
     required: true
   },

   email: {
     type: String,
     required: true,
     unique: true
   },

   password: {
     type: String,
     required: true
   },

   role: {
     type: String,
     enum: ["user", "admin"],
     default: "user"
   }
 },
 {
   timestamps: true
 }
);

module.exports = mongoose.model("User", userSchema);
Step 12: Create Auth Controller
controllers/authController.js
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
Register API
Add:
exports.register = async (req, res) => {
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
Login API
Add:
exports.login = async (req, res) => {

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
Step 13: Authentication Middleware
middleware/authMiddleware.js
const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {

 try {

   const authHeader = req.headers.authorization;

   if (!authHeader) {
     return res.status(401).json({
       message: "Token missing"
     });
   }

   const token = authHeader.split(" ")[1];

   const decoded = jwt.verify(
     token,
     process.env.JWT_SECRET
   );

   req.user = decoded;

   next();

 } catch (error) {

   return res.status(401).json({
     message: "Invalid token"
   });

 }
};

module.exports = authMiddleware;
Step 14: Role Middleware
middleware/roleMiddleware.js
const authorizeRoles = (...roles) => {

 return (req, res, next) => {

   if (!roles.includes(req.user.role)) {

     return res.status(403).json({
       message: "Access Denied"
     });

   }

   next();
 };
};

module.exports = authorizeRoles;


Step 15: Create Protected APIs
Continue inside controller:
exports.profile = async (req, res) => {

 const user = await User.findById(
   req.user.userId
 ).select("-password");

 res.json(user);
};
Admin API
exports.getAllUsers = async (req, res) => {

 const users = await User.find()
   .select("-password");

 res.json(users);
};
Step 16: Create Routes
routes/authRoutes.js
const express = require("express");

const router = express.Router();

const {
 register,
 login,
 profile,
 getAllUsers
} = require("../controllers/authController");

const authMiddleware =
require("../middleware/authMiddleware");

const authorizeRoles =
require("../middleware/roleMiddleware");
Register Route
router.post("/register", register);
Login Route
router.post("/login", login);

Profile Route
router.get(
 "/profile",
 authMiddleware,
 profile
);
Admin Route
router.get(
 "/users",
 authMiddleware,
 authorizeRoles("admin"),
 getAllUsers
);
Export
module.exports = router;
Step 17: Create Server
server.js
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");

const authRoutes =
require("./routes/authRoutes");

const app = express();

connectDB();

app.use(cors());

app.use(express.json());

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
 res.send("API Running");
});

const PORT =
process.env.PORT || 5000;

app.listen(PORT, () => {
 console.log(
   `Server running on ${PORT}`
 );
});
Step 18: Update package.json
"scripts": {
 "start":"node server.js",
 "dev":"nodemon server.js"
}
Step 19: Start Application
npm run dev
Output:
MongoDB Connected
Server running on 5000
Step 20: Verify in Compass
Open MongoDB Compass.
Use same Atlas connection string.
Navigate:
authdb
Initially empty.
Testing APIs
Use Postman.
Register
POST
http://localhost:5000/api/auth/register
Body:
{
 "name":"Neeraj",
 "email":"neeraj@gmail.com",
 "password":"123456"
}
Response:
{
 "message":"User registered successfully"
}
Check MongoDB
Document:
{
 "_id":"...",
 "name":"Neeraj",
 "email":"neeraj@gmail.com",
 "password":"$2a$10$..."
}
Password encrypted.
Login
POST
http://localhost:5000/api/auth/login
Body:
{
 "email":"neeraj@gmail.com",
 "password":"123456"
}
Response:
{
 "token":"eyJhbGc..."
}
Copy token.
Access Profile API
GET
http://localhost:5000/api/auth/profile
Headers:
Authorization: Bearer eyJhbGc...
Response:
{
 "_id":"...",
 "name":"Neeraj",
 "email":"neeraj@gmail.com",
 "role":"user"
}
Test Unauthorized Access
No token:
{
 "message":"Token missing"
}
Status:
401
Create Admin User
Open Compass.
Update role:
{
 "role":"admin"
}
Login Again
Generate fresh token.
JWT now contains:
{
 "role":"admin"
}
Admin API
GET
http://localhost:5000/api/auth/users
Headers:
Authorization: Bearer ADMIN_TOKEN
Response:
[
{
  "name":"Neeraj"
}
]
RBAC Flow
Request
  ↓
Auth Middleware
  ↓
Token Valid?
  ↓
No → 401

Yes
  ↓
Role Middleware
  ↓
Admin?
  ↓
No → 403

Yes
  ↓
Execute API

Common Errors and Fixes
MongoServerError Authentication Failed
Cause:
Wrong Atlas username/password
Fix:
Verify Database User credentials

IP Not Whitelisted
Cause:
Atlas network restriction
Fix:
Add current IP
or 0.0.0.0/0

JWT Malformed
Cause:
Wrong token
Fix:
Authorization: Bearer TOKEN

Token Expired
Cause:
expiresIn: "1h"
Fix:
Login again

