import Comment from "../models/Comment.js";
import Post from "../models/Post.js";
import { createNotification } from "./notificationController.js";

export const createComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized: User not found in token" });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Comment cannot be empty" });
    }

    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({ message: "Post not found" });
    }

    const newComment = await Comment.create({
      content,
      postId,
      userId
    });

    await Post.findByIdAndUpdate(postId, {
      $push: { comments: newComment._id }
    });

    const populatedComment = await Comment.findById(newComment._id)
      .populate("userId", "username fullName profilePicture");

    if (post.userId.toString() !== userId.toString()) {
      await createNotification(post.userId, userId, "comment", postId, req);
    }

    res.status(201).json({
      message: "Comment added successfully",
      comment: populatedComment
    });
  } catch (error) {
    console.error("Create comment error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getComments = async (req, res) => {
  try {
    const { postId } = req.params;

    const comments = await Comment.find({ postId })
      .populate("userId", "username fullName profilePicture")
      .sort({ createdAt: -1 });

    res.status(200).json(comments);
  } catch (error) {
    console.error("Get comments error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({ message: "Comment not found" });
    }

    if (comment.userId.toString() !== userId.toString()) {
      return res.status(403).json({ message: "You can only delete your own comments" });
    }

    await Post.findByIdAndUpdate(comment.postId, {
      $pull: { comments: commentId }
    });

    await Comment.findByIdAndDelete(commentId);

    res.status(200).json({ message: "Comment deleted successfully" });
  } catch (error) {
    console.error("Delete comment error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
