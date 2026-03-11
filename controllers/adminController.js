import User from "../models/User.js";
import Post from "../models/Post.js";
import Message from "../models/Message.js";

export const getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalPosts = await Post.countDocuments();
    const totalMessages = await Message.countDocuments();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const recentPosts = await Post.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

    res.status(200).json({
      totalUsers,
      totalPosts,
      totalMessages,
      recentPosts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.status(200).json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const toggleUserAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.isAdmin = !user.isAdmin;
    await user.save();

    res.status(200).json({ message: `User admin status updated to ${user.isAdmin}`, isAdmin: user.isAdmin });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    await User.findByIdAndDelete(id);
    await Post.deleteMany({ userId: id });
    res.status(200).json({ message: "User and their posts deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
