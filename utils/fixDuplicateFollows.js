import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error(" MONGO_URI missing from environment variables");
  process.exit(1);
}

const fix = async () => {
  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to:", mongoose.connection.db.databaseName);

    const db = mongoose.connection.db;

    const users = await db.collection("users").find({}).toArray();
    console.log(`Found ${users.length} users`);

    for (const user of users) {
      const followers = user.followers || [];
      const following = user.following || [];

      const uniqueFollowers = [
        ...new Set(followers.map((id) => id?.toString()))
      ].filter(Boolean)
        .map((id) => new mongoose.Types.ObjectId(id));

      const uniqueFollowing = [
        ...new Set(following.map((id) => id?.toString()))
      ].filter(Boolean)
        .map((id) => new mongoose.Types.ObjectId(id));

      await db.collection("users").updateOne(
        { _id: user._id },
        {
          $set: {
            followers: uniqueFollowers,
            following: uniqueFollowing
          }
        }
      );

      console.log(
        `✔ ${user.username}: followers ${followers.length} → ${uniqueFollowers.length}, ` +
        `following ${following.length} → ${uniqueFollowing.length}`
      );
    }

    console.log(" DONE! All duplicate follow records cleaned successfully.");
    process.exit(0);

  } catch (error) {
    console.error(" Fix Script Error:", error.message);
    process.exit(1);
  }
};

fix();
