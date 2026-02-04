const mongoose = require('mongoose');
const Enrollment = require('./models/Enrollment');
const Course = require('./models/Course');
const User = require('./models/User');
require('dotenv').config();

const forceComplete = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lms');

        const student = await User.findOne({ email: 'student@gmail.com' });
        if (!student) { console.log('Student not found'); process.exit(1); }

        // Find any enrollment or create one for the first course
        const courses = await Course.find();
        if (courses.length === 0) { console.log('No courses found'); process.exit(1); }

        const course = courses[0];
        console.log(`Updating enrollment for course: ${course.title} (${course._id})`);

        let enrollment = await Enrollment.findOne({ studentId: student._id, courseId: course._id });

        if (!enrollment) {
            console.log('Creating enrollment...');
            enrollment = await Enrollment.create({
                studentId: student._id,
                courseId: course._id,
                trainerId: course.trainerId,
                paymentStatus: 'free',
                progressPercent: 0,
                status: 'active'
            });
        }

        // Force 100%
        enrollment.progressPercent = 100;
        enrollment.status = 'completed';
        await enrollment.save();

        console.log('Enrollment updated to 100% completed.');
        process.exit();
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
};

forceComplete();
