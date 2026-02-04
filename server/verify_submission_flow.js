const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');
const Module = require('./models/Module');
const Lesson = require('./models/Lesson');
const Assignment = require('./models/Assignment');
const Quiz = require('./models/Quiz');
const Submission = require('./models/Submission');
require('dotenv').config();

const verifySubmissionFlow = async () => {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI not found in environment variables");
        }
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected");

        // --- 1. SETUP ACTORS ---
        console.log("\n--- 1. SETTING UP ACTORS ---");

        // Create/Get Trainer
        let trainer = await User.findOne({ email: 'trainer_flow_test@example.com' });
        if (!trainer) {
            trainer = await User.create({
                name: 'Flow Trainer',
                email: 'trainer_flow_test@example.com',
                password: 'password123',
                role: 'trainer',
                specialization: 'Workflow Testing'
            });
            console.log("Created Trainer:", trainer.email);
        } else {
            console.log("Using existing Trainer:", trainer.email);
        }

        // Create/Get Student
        let student = await User.findOne({ email: 'student_flow_test@example.com' });
        if (!student) {
            student = await User.create({
                name: 'Flow Student',
                email: 'student_flow_test@example.com',
                password: 'password123',
                role: 'student'
            });
            console.log("Created Student:", student.email);
        } else {
            console.log("Using existing Student:", student.email);
        }

        // --- 2. CREATE CONTENT (Trainer Side) ---
        console.log("\n--- 2. CREATING CONTENT ---");

        // Create Course
        const courseTitle = "E2E Workflow Course " + Date.now();
        const course = await Course.create({
            trainerId: trainer._id,
            title: courseTitle,
            category: "Verification",
            level: "intermediate",
            description: "Course to verify submission and grading flow.",
            price: 0,
            status: "published",
            thumbnail: "https://via.placeholder.com/300"
        });
        console.log("Created Course:", course.title);

        // Create Module
        const module = await Module.create({
            trainerId: trainer._id,
            courseId: course._id,
            title: "Workflow Module 1",
            order: 1
        });
        console.log("Created Module:", module.title);

        // Create PDF Lesson
        const pdfLesson = await Lesson.create({
            trainerId: trainer._id,
            courseId: course._id,
            moduleId: module._id,
            title: "Study Material (PDF)",
            type: "pdf",
            resourceUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
            status: "published",
            order: 1
        });
        console.log("Created Lesson [PDF]:", pdfLesson.title);

        // Create Assignment
        const assignment = await Assignment.create({
            trainerId: trainer._id,
            courseId: course._id,
            moduleId: module._id,
            lessonId: pdfLesson._id,
            title: "Workflow Assignment",
            instructions: "Read the PDF and summarize.",
            totalMarks: 100,
            status: "published",
            dueDate: new Date(Date.now() + 86400000)
        });
        console.log("Created Assignment:", assignment.title);

        // Create Quiz
        const quiz = await Quiz.create({
            trainerId: trainer._id,
            courseId: course._id,
            moduleId: module._id,
            lessonId: pdfLesson._id, // Linking to the same lesson for simplicity
            title: "Workflow Quiz",
            totalMarks: 10,
            timeLimitMinutes: 15,
            status: "published",
            questions: [
                {
                    question: "Is this flow working?",
                    options: ["Yes", "No"],
                    correctIndex: 0
                }
            ]
        });
        console.log("Created Quiz:", quiz.title);

        // --- 3. STUDENT ACTIONS ---
        console.log("\n--- 3. STUDENT ACTIONS ---");

        // Student submits assignment
        const submission = await Submission.create({
            trainerId: trainer._id,
            courseId: course._id,
            studentId: student._id,
            taskType: "assignment",
            taskModel: "Assignment",
            taskId: assignment._id,
            answerText: "This is my submission content.",
            status: "submitted"
        });
        console.log("Student submitted Assignment. Submission ID:", submission._id);


        // --- 4. TRAINER ACTIONS (Grading) ---
        console.log("\n--- 4. TRAINER ACTIONS (GRADING) ---");

        // Verify trainer sees the submission (Simulated)
        const foundSubmission = await Submission.findById(submission._id);
        if (!foundSubmission) throw new Error("Submission not found in DB!");
        console.log("Trainer found submission from:", student.email);

        // Grade the submission
        foundSubmission.marksObtained = 95;
        foundSubmission.status = "graded";
        foundSubmission.feedback = "Excellent work!";
        foundSubmission.gradedAt = new Date();
        await foundSubmission.save();
        console.log("Trainer graded submission. Marks: 95/100");

        // --- 5. VERIFICATION ---
        console.log("\n--- 5. FINAL VERIFICATION ---");

        // Check if student sees the grade
        const studentViewSubmission = await Submission.findOne({
            _id: submission._id,
            studentId: student._id
        });

        if (studentViewSubmission.status === 'graded' && studentViewSubmission.marksObtained === 95) {
            console.log("SUCCESS: Student can see the graded assignment with correct marks.");
        } else {
            console.error("FAILURE: Submission state mismatch.", studentViewSubmission);
        }

    } catch (error) {
        console.error("ERROR in flow verification:", error);
    } finally {
        await mongoose.disconnect();
        console.log("\nDisconnected from MongoDB");
    }
};

verifySubmissionFlow();
