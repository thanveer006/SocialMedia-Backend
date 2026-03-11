import Story from "../models/Story.js";
import User from "../models/User.js";

export const createStory = async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) return res.status(400).json({ message: "Image is required" });

    const newStory = new Story({
      userId: req.user._id,
      image
    });

    await newStory.save();
    
    const populatedStory = await Story.findById(newStory._id).populate("userId", "username profilePicture");

    res.status(201).json(populatedStory);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getStories = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const following = user.following || [];

    const userIds = [...following, req.user._id];

    const stories = await Story.find({ userId: { $in: userIds } })
      .populate("userId", "username profilePicture")
      .sort({ createdAt: -1 });

    res.status(200).json(stories);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const viewStory = async (req, res) => {
  try {
    const { id } = req.params;
    const story = await Story.findById(id);

    if (!story) return res.status(404).json({ message: "Story not found" });

    if (!story.viewers.includes(req.user._id)) {
      story.viewers.push(req.user._id);
      await story.save();
    }

    res.status(200).json({ message: "Story viewed" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
