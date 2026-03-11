import express from "express";
import {
  createComment,
  getComments,
  deleteComment
} from "../controllers/commentController.js";
import { protect } from "../middleware/authMiddleware.js";

const commentRouter = express.Router();

commentRouter.get("/:postId", protect, getComments);

commentRouter.post("/:postId", protect, createComment);

commentRouter.delete("/:commentId", protect, deleteComment);

export default commentRouter;
