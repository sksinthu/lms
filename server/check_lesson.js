const mongoose = require('mongoose');
const Lesson = require('./models/Lesson');
require('dotenv').config();

const checkLesson = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/lms');

        const lessons = await Lesson.find({
            title: { $regex: 'Eraser', $options: 'i' }
        });

        console.log("Found Lessons:", lessons);
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

checkLesson();
