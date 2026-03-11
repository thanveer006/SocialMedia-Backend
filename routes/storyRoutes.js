import express from "express";
import { createStory, getStories, viewStory } from "../controllers/storyController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createStory);
router.get("/", protect, getStories);
router.post("/view/:id", protect, viewStory);

export default router;
