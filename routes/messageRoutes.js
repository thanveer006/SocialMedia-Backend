import express from "express";
import {
  getConversation,
  getAllConversations,
  sendMessage,
  markMessagesAsRead
} from "../controllers/messageController.js";
import { protect } from "../middleware/authMiddleware.js";

const messageRouter = express.Router();

messageRouter.get("/conversations", protect, getAllConversations);

messageRouter.get("/:userId", protect, getConversation);

messageRouter.post("/", protect, sendMessage);

messageRouter.put("/read/:userId", protect, markMessagesAsRead);

export default messageRouter;
