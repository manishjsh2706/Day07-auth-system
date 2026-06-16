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

const authorizeRoles  =
require("../middleware/roleMiddleware");

//Register Route
router.post("/register", register);

//Login Route
router.post("/login", login);

//Profile Route
router.get("/profile", authMiddleware, profile);

//Admin Route
router.get(
 "/users",
 authMiddleware,
 authorizeRoles("admin"),
 getAllUsers
);

module.exports = router;
