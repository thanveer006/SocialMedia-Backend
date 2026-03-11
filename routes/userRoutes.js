import express from "express";
import {
  registerUser,
  loginUser,
  googleAuth,
  getSuggestedUsers,
  searchUsers
} from "../controllers/userController.js";

import { getProfile, updateProfile } from "../controllers/profileController.js";  
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../config/cloudinary.js";       

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/google", googleAuth);

router.get("/suggested", protect, getSuggestedUsers);
router.get("/search", protect, searchUsers);

router.get("/profile/:username", protect, getProfile);
router.put("/profile", protect, upload.single("profilePicture"), (err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message || "File upload error" });
  }
  next();
}, updateProfile);

export default router;
