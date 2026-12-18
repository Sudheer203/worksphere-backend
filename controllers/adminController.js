const User = require("../models/User");

// Get all employees
const getEmployees = async (req, res) => {
    try {
        const employees = await User.find({
            role: "employee"
        }).select("-password");

        res.status(200).json({
            success: true,
            totalEmployees: employees.length,
            employees
        });

    } catch (error) {
        console.error('Fetch employees error:', error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch employees."
        });
    }
};

// Get all interns
const getInterns = async (req, res) => {
    try {
        const interns = await User.find({
            role: "intern"
        }).select("-password");

        res.status(200).json({
            success: true,
            totalInterns: interns.length,
            interns
        });

    } catch (error) {
        console.error('Fetch interns error:', error.message);
        res.status(500).json({
            success: false,
            message: "Failed to fetch interns."
        });
    }
};

// Add employee or intern
const createTeamMember = async (req, res) => {
    try {
        const { name, email, password, role, phone } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields"
            });
        }

        if (!["employee", "intern"].includes(role)) {
            return res.status(400).json({
                success: false,
                message: "Role must be employee or intern"
            });
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase()
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        const user = await User.create({
            name,
            email,
            password,
            role,
            phone
        });

        res.status(201).json({
            success: true,
            message: "Team member created successfully",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Create team member error:', error.message);
        res.status(500).json({
            success: false,
            message: "Failed to create team member."
        });
    }
};

// Activate or deactivate employee/intern
const updateMemberStatus = async (req, res) => {
    try {
        const { isActive } = req.body;

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false"
            });
        }

        const user = await User.findOneAndUpdate(
            {
                _id: req.params.id,
                role: { $in: ["employee", "intern"] }
            },
            { isActive },
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Team member not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Member status updated successfully",
            user
        });

    } catch (error) {
        console.error('Update member status error:', error.message);
        res.status(500).json({
            success: false,
            message: "Failed to update member status."
        });
    }
};

module.exports = {
    getEmployees,
    getInterns,
    createTeamMember,
    updateMemberStatus
};
