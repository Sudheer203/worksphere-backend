const User = require("../models/User");

// Get logged-in Admin profile
const getAdminProfile = async (req, res) => {
    try {
        const user = await User.findOne({
            _id: req.user.id,
            role: "admin"
        }).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Admin profile not found"
            });
        }

        res.status(200).json({
            success: true,
            user
        });

    } catch (error) {
        console.error("Get admin profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to fetch admin profile."
        });
    }
};

// Update logged-in Admin profile
const updateAdminProfile = async (req, res) => {
    try {
        const { name, email, phone } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                success: false,
                message: "Name and email are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.user.id }
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        const user = await User.findOneAndUpdate(
            { _id: req.user.id, role: "admin" },
            {
                name: name.trim(),
                email: normalizedEmail,
                phone: phone || ""
            },
            {
                new: true,
                runValidators: true
            }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Admin profile not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Admin profile updated successfully",
            user
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.code === 11000
                ? "Email already exists"
                : error.message
        });
    }
};

// Change Admin password
const changeAdminPassword = async (req, res) => {
    try {
        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = req.body;

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            typeof confirmPassword !== "string" ||
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid password fields."
            });
        }

        if (
            newPassword.length < 6 ||
            newPassword.length > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must contain between 6 and 72 characters."
            });
        }

        if (newPassword !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "New password and confirmation do not match"
            });
        }

        const user = await User.findOne({
            _id: req.user.id,
            role: "admin"
        }).select("+password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Admin account not found"
            });
        }

        const isPasswordCorrect = await user.comparePassword(currentPassword);

        if (!isPasswordCorrect) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        user.password = newPassword;
        await user.save();

        res.status(200).json({
            success: true,
            message: "Password changed successfully"
        });

    } catch (error) {
        console.error("Change admin password error:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to change admin password."
        });
    }
};

module.exports = {
    getAdminProfile,
    updateAdminProfile,
    changeAdminPassword
};
