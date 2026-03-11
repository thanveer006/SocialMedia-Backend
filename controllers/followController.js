import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { createNotification } from "./notificationController.js";

export const followUser = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    const { userId } = req.params;

    if (!currentUserId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!userId) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    if (currentUserId.toString() === userId.toString()) {
      return res.status(400).json({ message: "You can't follow yourself" });
    }

    const [userToFollow, currentUser] = await Promise.all([
      User.findById(userId),
      User.findById(currentUserId)
    ]);

    if (!userToFollow) {
      return res.status(404).json({ message: "User not found" });
    }

    const alreadyFollowing = currentUser.following.some(
      (id) => id.toString() === userId.toString()
    );

    if (alreadyFollowing) {
      return res.status(200).json({ message: "Already following", status: "following" });
    }

    const existingRequest = await Notification.findOne({
      recipientId: userId,
      senderId: currentUserId,
      type: "follow_request"
    });

    if (existingRequest) {
      return res.status(200).json({ message: "Follow request already sent", status: "pending" });
    }

    if (userToFollow.isPrivate) {
      await createNotification(userId, currentUserId, "follow_request", null, req);
      return res.status(200).json({ message: "Follow request sent", status: "pending" });
    }

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, { $addToSet: { following: userId } }),
      User.findByIdAndUpdate(userId, { $addToSet: { followers: currentUserId } })
    ]);

    await createNotification(userId, currentUserId, "follow", null, req);

    res.status(200).json({ message: "Followed successfully", status: "following" });
  } catch (error) {
    console.error("Follow error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const unfollowUser = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    const { userId } = req.params;

    if (!currentUserId) return res.status(401).json({ message: "Unauthorized" });

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, { $pull: { following: userId } }),
      User.findByIdAndUpdate(userId, { $pull: { followers: currentUserId } }),
      Notification.deleteMany({
        senderId: currentUserId,
        recipientId: userId,
        type: "follow_request"
      })
    ]);

    res.status(200).json({ message: "Unfollowed successfully" });
  } catch (error) {
    console.error("Unfollow error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const checkFollowStatus = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    const { userId } = req.params;

    if (!currentUserId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const currentUser = await User.findById(currentUserId);
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const isFollowing = currentUser.following.some(
      (id) => id.toString() === userId.toString()
    );

    const pendingRequest = await Notification.findOne({
      recipientId: userId,
      senderId: currentUserId,
      type: "follow_request"
    });

    const status = isFollowing ? "following" : pendingRequest ? "pending" : "not_following";

    res.status(200).json({ isFollowing, status });
  } catch (error) {
    console.error("Check follow status error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getFollowers = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user?._id;

    const user = await User.findById(userId).populate(
      "followers",
      "username fullName profilePicture"
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.isPrivate) {
      if (!currentUserId) return res.status(401).json({ message: "Unauthorized" });

      const isMyProfile = user._id.toString() === currentUserId.toString();
      const isFollowing = user.followers.some(
        (f) => f._id.toString() === currentUserId.toString()
      );

      if (!isMyProfile && !isFollowing) {
        return res.status(403).json({ 
          message: "This account is private. Follow to see their followers." 
        });
      }
    }

    res.status(200).json(user.followers);
  } catch (error) {
    console.error("Get followers error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getFollowing = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user?._id;

    const user = await User.findById(userId).populate(
      "following",
      "username fullName profilePicture"
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.isPrivate) {
      if (!currentUserId) return res.status(401).json({ message: "Unauthorized" });

      const isMyProfile = user._id.toString() === currentUserId.toString();
      const isFollowing = user.followers.some(
        (f) => f.toString() === currentUserId.toString()
      );

      if (!isMyProfile && !isFollowing) {
        return res.status(403).json({ 
          message: "This account is private. Follow to see who they follow." 
        });
      }
    }

    res.status(200).json(user.following);
  } catch (error) {
    console.error("Get following error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getFollowRequests = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    const requests = await Notification.find({
      recipientId: currentUserId,
      type: "follow_request"
    })
      .populate("senderId", "username fullName profilePicture")
      .sort({ createdAt: -1 });

    res.status(200).json(requests);
  } catch (error) {
    console.error("Get follow requests error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const acceptFollowRequest = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { userId } = req.params;

    await Promise.all([
      User.findByIdAndUpdate(currentUserId, { $addToSet: { followers: userId } }),
      User.findByIdAndUpdate(userId, { $addToSet: { following: currentUserId } })
    ]);

    await Notification.deleteMany({
      recipientId: currentUserId,
      senderId: userId,
      type: "follow_request"
    });

    await createNotification(userId, currentUserId, "follow", null, req);

    res.status(200).json({ message: "Follow request accepted" });
  } catch (error) {
    console.error("Accept follow request error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const rejectFollowRequest = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const { userId } = req.params;

    await Notification.deleteMany({
      recipientId: currentUserId,
      senderId: userId,
      type: "follow_request"
    });

    res.status(200).json({ message: "Follow request rejected" });
  } catch (error) {
    console.error("Reject follow request error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
