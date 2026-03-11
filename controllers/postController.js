import Post from "../models/Post.js";
import User from "../models/User.js";
import { createNotification } from "./notificationController.js"; 

export const createPost = async (req, res) => {
  try {
    const { content } = req.body;
    const userId = req.user?._id;

    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    if (!content || content.trim() === "") {
      return res.status(400).json({ message: "Post content is required" });
    }

    const imageUrl = req.file ? (req.file.secure_url || req.file.url || req.file.path) : "";

    const newPost = await Post.create({
      content,
      image: imageUrl,
      userId
    });

    await User.findByIdAndUpdate(userId, { $push: { posts: newPost._id } });

    const populatedPost = await Post.findById(newPost._id).populate(
      "userId",
      "username fullName profilePicture"
    );

    res.status(201).json({
      message: "Post created successfully",
      post: populatedPost
    });
  } catch (error) {
    console.error("Create post error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getAllPosts = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    if (!currentUserId)
      return res.status(401).json({ message: "Unauthorized" });

    const posts = await Post.find()
      .populate("userId", "username fullName profilePicture isPrivate followers")
      .sort({ createdAt: -1 });

    const filteredPosts = posts.filter((post) => {
      const owner = post.userId;

      if (!owner?.isPrivate) return true;

      const isOwnPost = owner._id.toString() === currentUserId.toString();
      const isFollowing = owner.followers.some(
        (f) => f.toString() === currentUserId.toString()
      );

      return isOwnPost || isFollowing;
    });

    res.status(200).json(filteredPosts);
  } catch (error) {
    console.error("Get posts error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getUserPosts = async (req, res) => {
  try {
    const { username } = req.params;
    const currentUserId = req.user?._id;
    if (!currentUserId)
      return res.status(401).json({ message: "Unauthorized" });

    const user = await User.findOne({ username });
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMyProfile = user._id.toString() === currentUserId.toString();
    const isFollowing = user.followers.some(
      (f) => f.toString() === currentUserId.toString()
    );

    if (user.isPrivate && !isMyProfile && !isFollowing) {
      return res.status(403).json({
        message: "This account is private. Follow to see their posts."
      });
    }

    const posts = await Post.find({ userId: user._id })
      .populate("userId", "username fullName profilePicture")
      .sort({ createdAt: -1 });

    res.status(200).json(posts);
  } catch (error) {
    console.error("Get user posts error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const deletePost = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ message: "Unauthorized" });

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    if (post.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "You can only delete your own posts" });
    }

    await Post.findByIdAndDelete(postId);
    await User.findByIdAndUpdate(userId, { $pull: { posts: postId } });

    res.status(200).json({ message: "Post deleted successfully" });
  } catch (error) {
    console.error("Delete post error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const toggleLike = async (req, res) => {
  try {
    const { postId } = req.params;
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ message: "Unauthorized" });

    const post = await Post.findById(postId);
    if (!post) return res.status(404).json({ message: "Post not found" });

    const alreadyLiked = post.likes.includes(userId);

    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId.toString());
    } else {
      post.likes.push(userId);

      await createNotification(post.userId, userId, "like", postId, req);
    }

    await post.save();

    res.status(200).json({
      message: alreadyLiked ? "Post unliked" : "Post liked",
      likesCount: post.likes.length
    });
  } catch (error) {
    console.error("Toggle like error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getPostById = async (req, res) => {
  try {
    const { postId } = req.params;
    const currentUserId = req.user?._id;

    const post = await Post.findById(postId).populate(
      "userId",
      "username fullName profilePicture isPrivate followers"
    );

    if (!post) return res.status(404).json({ message: "Post not found" });

    const owner = post.userId;
    if (owner?.isPrivate) {
      if (!currentUserId) return res.status(401).json({ message: "Unauthorized" });

      const isOwnPost = owner._id.toString() === currentUserId.toString();
      const isFollowing = owner.followers.some(
        (f) => f.toString() === currentUserId.toString()
      );

      if (!isOwnPost && !isFollowing) {
        return res.status(403).json({ 
          message: "This post is on a private account. Follow to view." 
        });
      }
    }

    res.status(200).json(post);
  } catch (error) {
    console.error("Get post by ID error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
