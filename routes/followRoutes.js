import express from "express";
import {
  followUser,
  unfollowUser,
  checkFollowStatus,
  getFollowers,
  getFollowing,
  getFollowRequests,
  acceptFollowRequest,
  rejectFollowRequest
} from "../controllers/followController.js";

import { protect } from "../middleware/authMiddleware.js";

const followRouter = express.Router();

followRouter.post("/:userId", protect, followUser);
followRouter.delete("/:userId", protect, unfollowUser);

followRouter.get("/check/:userId", protect, checkFollowStatus);

followRouter.get("/followers/:userId", protect, getFollowers);
followRouter.get("/following/:userId", protect, getFollowing);

followRouter.get("/requests", protect, getFollowRequests);
followRouter.post("/accept/:userId", protect, acceptFollowRequest);
followRouter.post("/reject/:userId", protect, rejectFollowRequest);

export default followRouter;
