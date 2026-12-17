require("dotenv").config();

const User = require("../models/User");

const createAdmin = async () => {
    try {
        console.log("Connecting to MongoDB...");

        // Connect using the User model's connection
        await User.db.openUri(process.env.MONGO_URI);

        console.log("MongoDB Connected!");
        console.log("Database:", User.db.name);

        const existingAdmin = await User.findOne({
            role: "admin"
        });

        if (existingAdmin) {
            console.log("Admin account already exists.");
            return;
        }

        const {
            ADMIN_NAME,
            ADMIN_EMAIL,
            ADMIN_PASSWORD
        } = process.env;

        if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
            throw new Error("Admin environment variables are missing.");
        }

        const admin = await User.create({
            name: ADMIN_NAME,
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD,
            role: "admin"
        });

        console.log("--------------------------------");
        console.log("ADMIN CREATED SUCCESSFULLY");
        console.log("Email:", admin.email);
        console.log("Role:", admin.role);
        console.log("--------------------------------");

    } catch (error) {
        console.error("Admin creation failed:", error.message);
        process.exitCode = 1;

    } finally {
        await User.db.close();
    }
};

createAdmin();