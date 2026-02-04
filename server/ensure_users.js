const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

const users = [
    { name: 'Demo Student', email: 'student@gmail.com', password: 'password123', role: 'student' },
    { name: 'Demo Trainer', email: 'trainer@gmail.com', password: 'password123', role: 'trainer' },
    { name: 'Demo Admin', email: 'admin@gmail.com', password: 'password123', role: 'admin' }
];

const ensureUsers = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/lms');
        console.log("MongoDB Connected");

        for (const u of users) {
            let user = await User.findOne({ email: u.email });
            if (user) {
                console.log(`User exists: ${u.email} (Updating password just in case)`);
                user.password = await bcrypt.hash(u.password, 10);
                user.role = u.role;
                await user.save();
            } else {
                const hashedPassword = await bcrypt.hash(u.password, 10);
                await User.create({
                    name: u.name,
                    email: u.email,
                    password: hashedPassword,
                    role: u.role
                });
                console.log(`Created User: ${u.email}`);
            }
        }
        console.log("Users assured.");
        process.exit();
    } catch (error) {
        console.error("Error:", error);
        process.exit(1);
    }
};

ensureUsers();
