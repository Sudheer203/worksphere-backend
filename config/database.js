const User = require("../models/User");

const connectDB = async () => {
    try {
        console.log("Connecting to MongoDB Atlas...");

        await User.db.openUri(process.env.MONGO_URI, {
            serverSelectionTimeoutMS: 10000
        });

        console.log("--------------------------------");
        console.log("MONGODB CONNECTED SUCCESSFULLY");
        console.log("Database:", User.db.name);
        console.log("Host:", User.db.host);
        console.log("--------------------------------");

    } catch (error) {
        console.error("MONGODB CONNECTION FAILED");
        console.error(error.message);
        throw error;
    }
};

module.exports = connectDB;