import Message from "../models/Message.js";
import User from "../models/User.js";

export const getConversation = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    const { userId } = req.params;

    if (!currentUserId)
      return res.status(401).json({ message: "Unauthorized" });

    if (!userId)
      return res.status(400).json({ message: "Missing userId parameter" });

    const messages = await Message.find({
      $or: [
        { senderId: currentUserId, receiverId: userId },
        { senderId: userId, receiverId: currentUserId }
      ]
    })
      .populate("senderId", "username fullName profilePicture")
      .populate("receiverId", "username fullName profilePicture")
      .sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.error("Get conversation error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const getAllConversations = async (req, res) => {
  try {
    const currentUserId = req.user?._id;

    if (!currentUserId)
      return res.status(401).json({ message: "Unauthorized" });

    const messages = await Message.find({
      $or: [{ senderId: currentUserId }, { receiverId: currentUserId }]
    })
      .populate("senderId", "username fullName profilePicture")
      .populate("receiverId", "username fullName profilePicture")
      .sort({ createdAt: -1 });

    const conversationsMap = new Map();

    const currentUser = await User.findById(currentUserId);
    const followingIds = (currentUser.following || []).map(id => id.toString());
    const followerIds = (currentUser.followers || []).map(id => id.toString());

    messages.forEach((message) => {
      const otherUser =
        message.senderId._id.toString() === currentUserId.toString()
          ? message.receiverId
          : message.senderId;

      if (!otherUser || !otherUser._id) return;

      const otherUserId = otherUser._id.toString();

      if (!conversationsMap.has(otherUserId)) {
        const unreadCount = messages.filter(
          (m) =>
            m.senderId._id.toString() === otherUserId &&
            m.receiverId._id.toString() === currentUserId.toString() &&
            !m.isRead
        ).length;

        const iFollow = followingIds.includes(otherUserId);
        const theyFollow = followerIds.includes(otherUserId);
        
        let relationship = "stranger";
        if (iFollow && theyFollow) relationship = "mutual";
        else if (iFollow || theyFollow) relationship = "one-way";

        conversationsMap.set(otherUserId, {
          user: otherUser,
          lastMessage: message.content,
          lastMessageTime: message.createdAt,
          unreadCount,
          relationship
        });
      }
    });

    res.status(200).json(Array.from(conversationsMap.values()));
  } catch (error) {
    console.error("Get all conversations error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const senderId = req.user?._id;
    const { receiverId, content } = req.body;

    if (!senderId)
      return res.status(401).json({ message: "Unauthorized" });

    if (!receiverId)
      return res.status(400).json({ message: "receiverId is required" });

    if (!content || !content.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver)
      return res.status(404).json({ message: "Receiver not found" });

    const newMessage = await Message.create({
      senderId,
      receiverId,
      content
    });

    const populatedMessage = await Message.findById(newMessage._id)
      .populate("senderId", "username fullName profilePicture")
      .populate("receiverId", "username fullName profilePicture");

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error("Send message error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const markMessagesAsRead = async (req, res) => {
  try {
    const currentUserId = req.user?._id;
    const { userId } = req.params;

    if (!currentUserId)
      return res.status(401).json({ message: "Unauthorized" });

    if (!userId)
      return res.status(400).json({ message: "Missing userId parameter" });

    await Message.updateMany(
      {
        senderId: userId,
        receiverId: currentUserId,
        isRead: false
      },
      { $set: { isRead: true } }
    );

    res.status(200).json({ message: "Messages marked as read" });
  } catch (error) {
    console.error("Mark messages as read error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
