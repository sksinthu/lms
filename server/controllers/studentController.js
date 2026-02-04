const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Lesson = require('../models/Lesson');
const Module = require('../models/Module');
const Assignment = require('../models/Assignment');
const Quiz = require('../models/Quiz');
const Submission = require('../models/Submission');
const { addPoints } = require('./gamificationController'); // Import Gamification Helper

// --- FOR PAGE: CourseLibrary.jsx ---
// --- HELPER: Recalculate Course Progress ---
const recalculateProgress = async (studentId, courseId) => {
    try {
        const enrollment = await Enrollment.findOne({ studentId, courseId });
        if (!enrollment) return;

        // 1. Get Totals
        const [totalLessons, totalAssignments, totalQuizzes] = await Promise.all([
            Lesson.countDocuments({ courseId, status: 'published' }),
            Assignment.countDocuments({ courseId, status: 'published' }),
            Quiz.countDocuments({ courseId, status: 'published' })
        ]);
        const totalItems = totalLessons + totalAssignments + totalQuizzes;

        // 2. Get Completed Counts
        // Lessons completed is stored in enrollment.completedLessons
        const completedLessonsCount = enrollment.completedLessons.length;

        // Assignments & Quizzes completed -> Check Submissions
        const submissions = await Submission.find({ studentId, courseId });
        // We only care if a submission exists for a task, that counts as "completed" or "attempted"
        // For strict completion (e.g. passing grade), we'd filter by status/marks. 
        // For now, "submitted" equals "progress made".
        const uniqueTaskIds = new Set(submissions.map(s => s.taskId.toString()));

        // However, we must ensure these submissions belong to the PUBLISHED items we counted
        // This is slightly complex if an item was deleted but submission remains.
        // Simplified: Count how many of the *current published* assignments/quizzes have a submission.

        const publishedAssignments = await Assignment.find({ courseId, status: 'published' }).select('_id');
        const publishedQuizzes = await Quiz.find({ courseId, status: 'published' }).select('_id');

        let completedTasksCount = 0;
        publishedAssignments.forEach(a => {
            if (uniqueTaskIds.has(a._id.toString())) completedTasksCount++;
        });
        publishedQuizzes.forEach(q => {
            if (uniqueTaskIds.has(q._id.toString())) completedTasksCount++;
        });

        const completedItems = completedLessonsCount + completedTasksCount;

        // 3. Update Progress
        if (totalItems > 0) {
            const progress = Math.round((completedItems / totalItems) * 100);
            enrollment.progressPercent = Math.min(progress, 100);

            if (enrollment.progressPercent === 100) {
                enrollment.status = 'completed';
            }
        } else {
            enrollment.progressPercent = 0;
        }

        await enrollment.save();
        return enrollment.progressPercent;
    } catch (error) {
        console.error("Progress calc error:", error);
    }
};

// --- FOR PAGE: CourseLibrary.jsx ---
exports.getAllCourses = async (req, res) => {
    try {
        console.log("DEBUG: getAllCourses Query:", req.query);
        const { search } = req.query;
        let query = { status: 'published' };

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { description: { $regex: search, $options: 'i' } },
                { category: { $regex: search, $options: 'i' } }
            ];
        }

        const courses = await Course.find(query)
            .populate('trainerId', 'name email')
            .sort({ createdAt: -1 });
        res.json(courses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: CourseDetails.jsx ---
exports.getCourseDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const course = await Course.findById(id).populate('trainerId', 'name');
        if (!course) return res.status(404).json({ message: "Course not found" });

        // Check enrollment status
        const enrollment = await Enrollment.findOne({
            studentId: req.user.id,
            courseId: id
        });

        // Get modules and lessons for syllabus, PLUS Assignments and Quizzes
        const modules = await Module.find({ courseId: id }).sort({ order: 1 });

        const syllabus = await Promise.all(modules.map(async (mod) => {
            const [lessons, assignments, quizzes] = await Promise.all([
                Lesson.find({ moduleId: mod._id, status: 'published' })
                    .select('title type durationMinutes order status')
                    .sort({ order: 1 }),
                Assignment.find({ moduleId: mod._id, status: 'published' })
                    .select('title totalMarks dueDate status')
                    .sort({ createdAt: 1 }), // No order field usually, sort by created
                Quiz.find({ moduleId: mod._id, status: 'published' })
                    .select('title totalMarks timeLimitMinutes status')
                    .sort({ createdAt: 1 })
            ]);

            return {
                ...mod.toObject(),
                lessons,
                assignments,
                quizzes
            };
        }));

        // Get user's submissions to check status of assignments/quizzes in UI
        let userSubmissions = [];
        if (enrollment) {
            userSubmissions = await Submission.find({ studentId: req.user.id, courseId: id }).select('taskId status marksObtained');
        }

        res.json({
            course,
            isEnrolled: !!enrollment,
            enrollmentData: enrollment, // Send full enrollment (for completedLessons)
            syllabus,
            userSubmissions // Frontend can map this to see what's done
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: StudentHome.jsx ---
exports.getEnrolledCourses = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ studentId: req.user.id })
            .populate({
                path: 'courseId',
                select: 'title category level status description'
            })
            .sort({ updatedAt: -1 });

        const courses = enrollments.map(e => {
            if (!e.courseId) return null; // Handle missing courses
            return {
                ...e.courseId.toObject(),
                progress: e.progressPercent,
                enrolledAt: e.enrolledAt,
                enrollmentId: e._id
            }
        }).filter(c => c !== null);

        res.json(courses);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: CourseDetails.jsx ---
exports.enrollInCourse = async (req, res) => {
    try {
        const { courseId } = req.body;
        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ message: "Course not found" });

        const existing = await Enrollment.findOne({ studentId: req.user.id, courseId });
        if (existing) return res.status(400).json({ message: "Already enrolled" });

        // Check if paid course
        let paymentInfo = {
            paymentStatus: 'free',
            amountPaid: 0,
            transactionId: null,
            paymentMethod: null
        };

        if (course.price > 0) {
            const { paymentResult } = req.body;
            if (!paymentResult || paymentResult.status !== 'success') {
                return res.status(402).json({ message: "Payment required for this course" });
            }
            paymentInfo = {
                paymentStatus: 'paid',
                amountPaid: course.price,
                transactionId: paymentResult.transactionId || 'MOCK_TXN_' + Date.now(),
                paymentMethod: paymentResult.method || 'card'
            };
        }

        const enrollment = await Enrollment.create({
            studentId: req.user.id,
            courseId: course._id,
            trainerId: course.trainerId,
            ...paymentInfo
        });

        // Init progress
        await recalculateProgress(req.user.id, course._id);

        res.status(201).json(enrollment);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: LessonViewer.jsx ---
exports.getLessonContent = async (req, res) => {
    try {
        const currentLesson = await Lesson.findById(req.params.id);
        if (!currentLesson) return res.status(404).json({ message: "Lesson not found" });

        // Verify enrollment
        const enrollment = await Enrollment.findOne({
            studentId: req.user.id,
            courseId: currentLesson.courseId
        });

        if (!enrollment) {
            return res.status(403).json({ message: "You must enroll in this course to view content" });
        }

        // Get full syllabus (sorted) for sidebar
        const modules = await Module.find({ courseId: currentLesson.courseId }).sort({ order: 1 });
        const syllabus = await Promise.all(modules.map(async (mod) => {
            const lessons = await Lesson.find({ moduleId: mod._id, status: 'published' })
                .select('title type durationMinutes order status')
                .sort({ order: 1 });
            return { ...mod.toObject(), lessons };
        }));

        // Determine Prev/Next Lesson IDs for navigation
        let allLessons = [];
        syllabus.forEach(mod => {
            if (mod.lessons) allLessons = [...allLessons, ...mod.lessons];
        });

        const currentIndex = allLessons.findIndex(l => l._id.toString() === currentLesson._id.toString());
        const prevLessonId = currentIndex > 0 ? allLessons[currentIndex - 1]._id : null;
        const nextLessonId = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1]._id : null;

        // Check if completed
        const isCompleted = enrollment.completedLessons.includes(currentLesson._id);

        res.json({
            lesson: currentLesson,
            syllabus,
            prevLessonId,
            nextLessonId,
            isCompleted,
            courseId: currentLesson.courseId
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.markLessonComplete = async (req, res) => {
    try {
        const lessonId = req.params.id;
        const lesson = await Lesson.findById(lessonId);
        if (!lesson) return res.status(404).json({ message: "Lesson not found" });

        const enrollment = await Enrollment.findOne({
            studentId: req.user.id,
            courseId: lesson.courseId
        });

        if (!enrollment) return res.status(403).json({ message: "Enrollment not found" });

        // Add to completedLessons if not already there
        let progress = enrollment.progressPercent;

        if (!enrollment.completedLessons.includes(lessonId)) {
            enrollment.completedLessons.push(lessonId);
            await enrollment.save();

            // Recalculate progress (now including Assign/Quiz)
            progress = await recalculateProgress(req.user.id, lesson.courseId);

            // Gamification: Award Points for Lesson Completion
            const stats = await addPoints(req.user.id, 10, 'Lesson Completed');
            return res.json({
                message: "Lesson marked as complete",
                progress,
                isCompleted: true,
                gamification: stats
            });
        }

        res.json({ message: "Lesson already completed", progress, isCompleted: true });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR TASK CENTER: StudentTasks.jsx ---
exports.getTasks = async (req, res) => {
    try {
        // 1. Get all enrolled course IDs
        const enrollments = await Enrollment.find({ studentId: req.user.id }).select('courseId');
        const courseIds = enrollments.map(e => e.courseId);

        if (courseIds.length === 0) return res.json({ pending: [], completed: [] });

        // 2. Fetch all published assignments and quizzes for these courses
        const [allAssignments, allQuizzes] = await Promise.all([
            Assignment.find({ courseId: { $in: courseIds }, status: 'published' })
                .populate('courseId', 'title')
                .populate('lessonId', 'title')
                .sort({ dueDate: 1 }),
            Quiz.find({ courseId: { $in: courseIds }, status: 'published' })
                .populate('courseId', 'title')
                .populate('lessonId', 'title')
                .sort({ createdAt: -1 })
        ]);

        // 3. Fetch user submissions to separate pending vs completed
        const submissions = await Submission.find({ studentId: req.user.id });
        const submittedTaskIds = new Set(submissions.map(s => s.taskId.toString()));

        const pending = [];
        const completed = [];

        // Sort assignments
        allAssignments.forEach(a => {
            if (submittedTaskIds.has(a._id.toString())) {
                completed.push({ ...a.toObject(), type: 'assignment' });
            } else {
                pending.push({ ...a.toObject(), type: 'assignment' });
            }
        });

        // Sort quizzes
        allQuizzes.forEach(q => {
            if (submittedTaskIds.has(q._id.toString())) {
                completed.push({ ...q.toObject(), type: 'quiz' });
            } else {
                pending.push({ ...q.toObject(), type: 'quiz' });
            }
        });

        res.json({ pending, completed });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: AssignmentSubmit.jsx ---
exports.getAssignmentDetails = async (req, res) => {
    try {
        const assignment = await Assignment.findById(req.params.id)
            .populate('courseId', 'title')
            .populate('lessonId', 'title');

        if (!assignment) return res.status(404).json({ message: "Assignment not found" });

        // Check if already submitted
        const submission = await Submission.findOne({
            studentId: req.user.id,
            taskId: assignment._id
        });

        res.json({ assignment, submission });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.submitAssignment = async (req, res) => {
    try {
        const { answerText } = req.body;
        const assignment = await Assignment.findById(req.params.id);
        if (!assignment) return res.status(404).json({ message: "Assignment not found" });

        const existing = await Submission.findOne({ studentId: req.user.id, taskId: assignment._id });
        if (existing) return res.status(400).json({ message: "Already submitted" });

        const submission = await Submission.create({
            studentId: req.user.id,
            trainerId: assignment.trainerId,
            courseId: assignment.courseId,
            taskType: 'assignment',
            taskModel: 'Assignment',
            taskId: assignment._id,
            answerText,
            totalMarks: assignment.totalMarks,
            status: 'submitted'
        });

        // Update Progress
        await recalculateProgress(req.user.id, assignment.courseId);

        res.status(201).json(submission);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: QuizTaker.jsx ---
exports.getQuizDetails = async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id)
            .populate('courseId', 'title')
            .populate('lessonId', 'title');

        if (!quiz) return res.status(404).json({ message: "Quiz not found" });

        // Check if already submitted
        const submission = await Submission.findOne({
            studentId: req.user.id,
            taskId: quiz._id
        });

        if (submission) {
            return res.json({ quiz, submission, alreadyAttempted: true });
        }

        // For taking the quiz, we might want to hide correct answers if they are in the 'questions' array in specific way
        // But schema has correctIndex in questions array, so we should ideally sanitize it or handle it on frontend trusted.
        // For simplicity here, sending full object, but in PROD strip correctIndex.

        // Strip sensitive answer fields for security
        const sanitizedQuestions = quiz.questions.map(q => {
            const qObj = q.toObject();
            console.log("DEBUG: raw question object:", qObj);
            const { correctIndex, correctIndices, correctAnswer, ...rest } = qObj;
            return rest;
        });

        const sanitizedQuiz = {
            ...quiz.toObject(),
            questions: sanitizedQuestions
        }

        res.json({ quiz: sanitizedQuiz, alreadyAttempted: false });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.submitQuiz = async (req, res) => {
    try {
        const { answers } = req.body; // Array of indices
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });

        const existing = await Submission.findOne({ studentId: req.user.id, taskId: quiz._id });
        if (existing) return res.status(400).json({ message: "Already submitted" });

        // Auto Grade
        let score = 0;
        const totalQs = quiz.questions.length;
        const marksPerQ = totalQs > 0 ? (quiz.totalMarks / totalQs) : 0;

        quiz.questions.forEach((q, idx) => {
            const studentAns = answers[idx];

            if (q.type === 'mcq') {
                if (studentAns === q.correctIndex) score += marksPerQ;
            } else if (q.type === 'multi') {
                // Check if arrays match (order doesn't matter strictly, but assuming sorted or matched exactly)
                if (Array.isArray(studentAns) &&
                    studentAns.length === q.correctIndices.length &&
                    studentAns.every(val => q.correctIndices.includes(val))) {
                    score += marksPerQ;
                }
            } else if (q.type === 'short_answer') {
                if (studentAns && studentAns.toString().trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()) {
                    score += marksPerQ;
                }
            }
        });

        const isPassed = Math.round(score) >= quiz.passingMarks;

        const submission = await Submission.create({
            studentId: req.user.id,
            trainerId: quiz.trainerId,
            courseId: quiz.courseId,
            taskType: 'quiz',
            taskModel: 'Quiz',
            taskId: quiz._id,
            quizAnswers: answers,
            totalMarks: quiz.totalMarks,
            marksObtained: Math.round(score),
            feedback: isPassed ? "Passed" : "Failed",
            status: 'graded',
            gradedAt: new Date()
        });

        // Update Progress
        await recalculateProgress(req.user.id, quiz.courseId);

        // Gamification: Award Points for Quiz (Base 20 + Performance Bonus)
        const basePoints = 20;
        const performanceBonus = Math.round((score / quiz.totalMarks) * 30); // Up to 30 bonus points for 100%
        const stats = await addPoints(req.user.id, basePoints + performanceBonus, 'Quiz Completed');

        res.status(201).json({
            submission,
            score: Math.round(score),
            total: quiz.totalMarks,
            gamification: stats
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: StudentGrades.jsx ---
exports.getGrades = async (req, res) => {
    try {
        const submissions = await Submission.find({ studentId: req.user.id })
            .populate('courseId', 'title')
            // .populate('taskId') // Dynamic ref might be tricky to populate directly based on taskModel in one go easily via Model.find without aggregates or separate queries if strictly typed, but Mongoose supports it ifrefPath is set. 
            // Our Submission model has refPath: 'taskModel', so populate('taskId') works!
            .populate('taskId')
            .sort({ submittedAt: -1 });

        res.json(submissions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: StudentFeedback.jsx ---
exports.submitFeedback = async (req, res) => {
    try {
        const { target, courseId, rating, comment } = req.body;

        if (target === 'course') {
            if (!courseId) return res.status(400).json({ message: "Course is required for course feedback" });
            const course = await Course.findById(courseId);
            if (!course) return res.status(404).json({ message: "Course not found" });

            await require('../models/Feedback').create({
                studentId: req.user.id,
                target: 'course',
                courseId: course._id,
                trainerId: course.trainerId,
                rating,
                comment,
                resolved: false
            });
        } else {
            // Platform/Admin feedback
            await require('../models/Feedback').create({
                studentId: req.user.id,
                target: 'platform',
                rating,
                comment,
                resolved: false
            });
        }

        res.status(201).json({ message: "Feedback submitted successfully" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// --- FOR PAGE: ProfileSettings.jsx ---
// --- Q&A ---

exports.askQuestion = async (req, res) => {
    try {
        const { courseId, questionText } = req.body;
        if (!courseId || !questionText) {
            return res.status(400).json({ message: "Course and question text are required" });
        }

        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ message: "Course not found" });

        await require('../models/Question').create({
            studentId: req.user.id,
            courseId: course._id,
            trainerId: course.trainerId,
            questionText
        });

        res.status(201).json({ message: "Question submitted to trainer" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.getStudentQuestions = async (req, res) => {
    try {
        const questions = await require('../models/Question').find({ studentId: req.user.id })
            .populate('courseId', 'title')
            .sort({ createdAt: -1 });
        res.json(questions);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const { name, phone, bio, linkedin, website, preferredLanguage } = req.body;

        const user = await require('../models/User').findById(req.user.id);
        if (!user) return res.status(404).json({ message: "User not found" });

        // 1. Update User (Auth/Basis)
        if (name !== undefined) user.name = name;
        if (preferredLanguage !== undefined) user.preferredLanguage = preferredLanguage; // Update preference
        // Keep these in User too for backward compatibility if needed, or just rely on StudentProfile?
        // Let's keep them in User for now as the User model has them.
        if (phone !== undefined) user.phone = phone;
        if (bio !== undefined) user.bio = bio;
        if (linkedin !== undefined) user.linkedin = linkedin;
        if (website !== undefined) user.website = website;

        await user.save();

        // 2. Update StudentProfile (The explicit requirement)
        const StudentProfile = require('../models/StudentProfile');
        let profile = await StudentProfile.findOne({ userId: req.user.id });

        if (!profile) {
            profile = new StudentProfile({ userId: req.user.id });
        }

        if (name !== undefined) profile.fullName = name;
        if (phone !== undefined) profile.phone = phone;
        if (bio !== undefined) profile.bio = bio;
        if (linkedin !== undefined) profile.linkedin = linkedin;
        if (website !== undefined) profile.website = website;

        await profile.save();

        // Return updated user object (sanitize password)
        const updatedUser = user.toObject();
        delete updatedUser.password;

        res.json({ message: "Profile updated successfully", user: updatedUser });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
