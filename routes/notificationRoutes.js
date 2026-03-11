import express from "express";
import {
  getNotifications,
  markAsRead,
  markAllAsRead
} from "../controllers/notificationController.js";

import { protect } from "../middleware/authMiddleware.js";

const notificationRouter = express.Router();

notificationRouter.get("/", protect, getNotifications);

notificationRouter.put("/read-all", protect, markAllAsRead);

notificationRouter.put("/:notificationId/read", protect, markAsRead);

export default notificationRouter;
