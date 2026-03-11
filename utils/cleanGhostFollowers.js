import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error(" MONGO_URI missing in environment variables");
  process.exit(1);
}

const clean = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to:", mongoose.connection.db.databaseName);

    const db = mongoose.connection.db;

    const realUsers = await db.collection("users").find({}).toArray();
    const realUserIds = realUsers.map((u) => u._id.toString());

    console.log(` Total real users: ${realUserIds.length}`);

    for (const user of realUsers) {
      const followers = user.followers || [];
      const following = user.following || [];

      const cleanFollowers = followers
        .filter((id) => realUserIds.includes(id?.toString()))
        .map((id) => new mongoose.Types.ObjectId(id));

      const cleanFollowing = following
        .filter((id) => realUserIds.includes(id?.toString()))
        .map((id) => new mongoose.Types.ObjectId(id));

      await db.collection("users").updateOne(
        { _id: user._id },
        {
          $set: {
            followers: cleanFollowers,
            following: cleanFollowing
          }
        }
      );

      console.log(
        `✔ ${user.username}: followers ${followers.length} → ${cleanFollowers.length}, ` +
        `following ${following.length} → ${cleanFollowing.length}`
      );
    }

    console.log(" GHOST FOLLOWERS CLEANED SUCCESSFULLY!");
    process.exit(0);
  } catch (error) {
    console.error(" CLEAN SCRIPT ERROR:", error.message);
    process.exit(1);
  }
};

clean();
