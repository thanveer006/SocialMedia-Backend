import User from "../models/User.js";

export const getSuggestedUsers = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    if (!currentUserId) return res.status(401).json({ message: "Unauthorized" });

    const currentUser = await User.findById(currentUserId);
    const followingIds = currentUser.following || [];

    const users = await User.find({
      _id: { $nin: [...followingIds, currentUserId] }
    })
      .select("username fullName profilePicture isPrivate")
      .limit(10);

    return res.status(200).json(users);
  } catch (error) {
    console.error("Suggested users error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.status(200).json([]);

    const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const users = await User.find({
      $or: [
        { username: { $regex: escapedQ, $options: "i" } },
        { fullName: { $regex: escapedQ, $options: "i" } }
      ],
      _id: { $ne: req.user?._id }
    })
      .select("username fullName profilePicture")
      .limit(20);

    res.status(200).json(users);
  } catch (error) {
    console.error("Search users error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
};

export { registerUser, loginUser, googleAuth } from "./authController.js";
