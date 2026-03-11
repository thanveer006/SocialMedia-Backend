import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    let token;

    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.toLowerCase().startsWith("bearer")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res
        .status(401)
        .json({ message: "Not authorized — token missing" });
    }

    if (!process.env.JWT_SECRET) {
      console.error(" JWT_SECRET missing in environment variables");
      return res
        .status(500)
        .json({ message: "Server error — JWT secret missing" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return res.status(401).json({
        message: "Not authorized — invalid or expired token"
      });
    }

    const userId = decoded.userId || decoded.id;
    if (!userId) {
      return res
        .status(401)
        .json({ message: "Not authorized — invalid token payload" });
    }

    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res
        .status(401)
        .json({ message: "Not authorized — user not found" });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error.message);
    return res
      .status(500)
      .json({ message: "Server error in authentication" });
  }
};
