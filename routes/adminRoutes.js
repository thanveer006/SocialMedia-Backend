import express from "express";
import { getStats, getAllUsers, toggleUserAdmin, deleteUser } from "../controllers/adminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

const router = express.Router();

router.get("/stats", protect, adminOnly, getStats);
router.get("/users", protect, adminOnly, getAllUsers);
router.put("/users/toggle-admin/:id", protect, adminOnly, toggleUserAdmin);
router.delete("/users/:id", protect, adminOnly, deleteUser);

export default router;
