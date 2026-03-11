import express from "express";
import {
  createPost,
  getAllPosts,
  getUserPosts,
  deletePost,
  toggleLike,
  getPostById
} from "../controllers/postController.js";

import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../config/cloudinary.js";

const postRouter = express.Router();

postRouter.post("/", protect, upload.single("image"), (err, req, res, next) => {
  if (err) {
    return res.status(400).json({ message: err.message || "File upload error" });
  }
  next();
}, createPost);

postRouter.get("/", protect, getAllPosts);

postRouter.get("/user/:username", protect, getUserPosts);

postRouter.post("/:postId/like", protect, toggleLike);

postRouter.get("/:postId", protect, getPostById);

postRouter.delete("/:postId", protect, deletePost);

export default postRouter;
