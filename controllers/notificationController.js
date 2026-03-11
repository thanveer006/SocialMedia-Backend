import Notification from "../models/Notification.js";

export const getNotifications = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const notifications = await Notification.find({ recipientId: userId })
      .populate("senderId", "username fullName profilePicture")
      .populate("postId", "content image")
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json(notifications);
  } catch (error) {
    console.error("Get notifications error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user?._id;

    if (!notificationId) {
      return res.status(400).json({ message: "Missing notificationId" });
    }

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const notification = await Notification.findOne({
      _id: notificationId,
      recipientId: userId
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    await Notification.findByIdAndUpdate(notificationId, { isRead: true });

    res.status(200).json({ message: "Notification marked as read" });
  } catch (error) {
    console.error("Mark as read error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    await Notification.updateMany(
      { recipientId: userId, isRead: false },
      { $set: { isRead: true } }
    );

    res.status(200).json({ message: "All notifications marked as read" });
  } catch (error) {
    console.error("Mark all as read error:", error.message);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const createNotification = async (
  recipientId,
  senderId,
  type,
  postId = null
) => {
  try {
    if (!recipientId || !senderId) return;
    if (recipientId.toString() === senderId.toString()) return;

    const duplicateQuery = {
      recipientId,
      senderId,
      type
    };

    if (postId) {
      duplicateQuery.postId = postId;
    } else {
      duplicateQuery.postId = null;
    }

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    duplicateQuery.createdAt = { $gte: fiveMinutesAgo };

    const exists = await Notification.findOne(duplicateQuery);

    if (exists) return;

    const notification = new Notification({
      recipientId,
      senderId,
      type,
      postId: postId || undefined
    });

    await notification.save();

    const io = req?.app?.get("io");
    const userSockets = req?.app?.get("userSockets");
    
    if (io && userSockets) {
      const receiverSocketId = userSockets.get(recipientId.toString());
      if (receiverSocketId) {
        const populatedNotif = await Notification.findById(notification._id)
          .populate("senderId", "username fullName profilePicture")
          .populate("postId", "content image");
          
        io.to(receiverSocketId).emit("receive-notification", populatedNotif);
      }
    }
  } catch (error) {
    console.error("Create notification error:", error.message);
  }
};
