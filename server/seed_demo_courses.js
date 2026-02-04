const mongoose = require('mongoose');
const User = require('./models/User');
const Course = require('./models/Course');
const Module = require('./models/Module');
const Lesson = require('./models/Lesson');
const Quiz = require('./models/Quiz');
require('dotenv').config();

const seedDemoCourses = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB Connected for Seeding");

        // 1. Create Trainers
        const trainers = [
            { name: 'Dr. Sarah Smith', email: 'sarah.smith@demo.com', role: 'trainer', specialization: 'Data Science' },
            { name: 'Prof. Alex Johnson', email: 'alex.johnson@demo.com', role: 'trainer', specialization: 'Web Development' },
            { name: 'Emily White', email: 'emily.white@demo.com', role: 'trainer', specialization: 'Design' }
        ];

        const trainerDocs = [];
        for (const t of trainers) {
            let trainer = await User.findOne({ email: t.email });
            if (!trainer) {
                trainer = await User.create({ ...t, password: 'password123' });
                console.log(`Created Trainer: ${t.name}`);
            }
            trainerDocs.push(trainer);
        }

        // 2. Demo Courses Data
        const demoCourses = [
            {
                title: "Complete Full Stack Web Development",
                description: "Master the MERN stack (MongoDB, Express, React, Node.js) and build modern web applications from scratch.",
                category: "Technology",
                level: "beginner",
                price: 4999,
                thumbnail: "https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=800&q=80",
                trainerIndex: 1,
                modules: [
                    {
                        title: "Frontend Foundations",
                        lessons: [
                            { title: "HTML5 & CSS3 Deep Dive", type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: 15 },
                            { title: "JavaScript ES6 Essentials", type: "pdf", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
                        ],
                        quiz: {
                            title: "Frontend Basics Quiz",
                            questions: [
                                { question: "What does DOM stand for?", options: ["Document Object Model", "Data Object Model", "Document Oriented Model"], correctIndex: 0 },
                                { question: "Which tag is used for the largest heading?", options: ["<h6>", "<head>", "<h1>"], correctIndex: 2 }
                            ]
                        }
                    },
                    {
                        title: "React.js Framework",
                        lessons: [
                            { title: "Introduction to React Components", type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: 20 },
                            { title: "State & Props Guide", type: "pdf", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
                        ]
                    }
                ]
            },
            {
                title: "Data Science & Machine Learning Bootcamp",
                description: "Learn Python for Data Science, analyze big data, and create machine learning models.",
                category: "Data Science",
                level: "intermediate",
                price: 6999,
                thumbnail: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80",
                trainerIndex: 0,
                modules: [
                    {
                        title: "Python for Data Science",
                        lessons: [
                            { title: "NumPy and Pandas Crash Course", type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: 25 },
                            { title: "Data Visualization Cheat Sheet", type: "pdf", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
                        ],
                        quiz: {
                            title: "Python Data Analysis Quiz",
                            questions: [
                                { question: "Which library is used for data manipulation?", options: ["NumPy", "Pandas", "Matplotlib"], correctIndex: 1 },
                                { question: "How do you display top 5 rows in Pandas?", options: ["head()", "top()", "first()"], correctIndex: 0 }
                            ]
                        }
                    }
                ]
            },
            {
                title: "UX/UI Design Masterclass",
                description: "Learn how to design beautiful and user-friendly interfaces suitable for both web and mobile apps.",
                category: "Design",
                level: "beginner",
                price: 3499,
                thumbnail: "https://images.unsplash.com/photo-1586717791821-3f44a5638d48?auto=format&fit=crop&w=800&q=80",
                trainerIndex: 2,
                modules: [
                    {
                        title: "User Interface Principles",
                        lessons: [
                            { title: "Color Theory & Typography", type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: 12 },
                            { title: "Design Systems Guide", type: "pdf", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
                        ],
                        quiz: {
                            title: "UI Design Quiz",
                            questions: [
                                { question: "What is the primary color in RGB?", options: ["Red", "Yellow", "Cyan"], correctIndex: 0 },
                                { question: "Which font type has small feet?", options: ["Serif", "Sans Serif", "Monospace"], correctIndex: 0 }
                            ]
                        }
                    }
                ]
            },
            {
                title: "Digital Marketing Stratgey 2026",
                description: "Comprehensive guide to SEO, Social Media Marketing, and Content Strategy.",
                category: "Marketing",
                level: "beginner",
                price: 2499,
                thumbnail: "https://images.unsplash.com/photo-1533750516457-a7f992034fec?auto=format&fit=crop&w=800&q=80",
                trainerIndex: 1,
                modules: [
                    {
                        title: "SEO Fundamentals",
                        lessons: [
                            { title: "Keyword Research Masterclass", type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: 18 },
                            { title: "On-Page SEO Checklist", type: "pdf", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
                        ],
                        quiz: {
                            title: "SEO Basics Quiz",
                            questions: [
                                { question: "What does SEO stand for?", options: ["Social Engine Optimization", "Search Engine Optimization", "Site Efficiency Optimization"], correctIndex: 1 },
                                { question: "Which tag is most important for SEO?", options: ["<meta>", "<title>", "<body>"], correctIndex: 1 }
                            ]
                        }
                    }
                ]
            },
            {
                title: "Financial Accounting Fundamentals",
                description: "Understand the basics of financial accounting, balance sheets, and income statements.",
                category: "Business",
                level: "beginner",
                price: 1999,
                thumbnail: "https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=800&q=80",
                trainerIndex: 0,
                modules: [
                    {
                        title: "Accounting Basics",
                        lessons: [
                            { title: "Debits and Credits Explained", type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", duration: 22 },
                            { title: "Balance Sheet Template", type: "pdf", url: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf" }
                        ],
                        quiz: {
                            title: "Accounting Terminology Quiz",
                            questions: [
                                { question: "Assets = Liabilities + ?", options: ["Revenue", "Equity", "Expenses"], correctIndex: 1 },
                                { question: "Which is a liability?", options: ["Cash", "Accounts Payable", "Inventory"], correctIndex: 1 }
                            ]
                        }
                    }
                ]
            }
        ];

        for (const c of demoCourses) {
            const trainer = trainerDocs[c.trainerIndex];

            // Check if course exists
            let course = await Course.findOne({ title: c.title });
            if (course) {
                console.log(`Course exists: ${c.title} (Skipping creation, checking modules...)`);
                // For demo purposes, we might want to clear old modules to ensure structure updates
                // But let's just append if not exists or skip for simplicity in this run
            } else {
                course = await Course.create({
                    trainerId: trainer._id,
                    title: c.title,
                    description: c.description,
                    category: c.category,
                    level: c.level,
                    price: c.price,
                    thumbnail: c.thumbnail,
                    status: "published"
                });
                console.log(`Created Course: ${c.title}`);
            }

            // Create Modules if they don't exist
            if (c.modules) {
                let orderCounter = 1;
                for (const m of c.modules) {
                    // check if module title exists for this course
                    let module = await Module.findOne({ courseId: course._id, title: m.title });
                    if (!module) {
                        module = await Module.create({
                            trainerId: trainer._id,
                            courseId: course._id,
                            title: m.title,
                            order: orderCounter++
                        });
                        console.log(`  Added Module: ${m.title}`);

                        // Add Lessons
                        let lessonOrder = 1;
                        for (const l of m.lessons) {
                            await Lesson.create({
                                trainerId: trainer._id,
                                courseId: course._id,
                                moduleId: module._id,
                                title: l.title,
                                type: l.type,
                                resourceUrl: l.url,
                                durationMinutes: l.duration || 10,
                                status: "published",
                                order: lessonOrder++
                            });
                        }
                        console.log(`  -> Added ${m.lessons.length} lessons`);

                        // Add Quiz
                        if (m.quiz) {
                            // Create a dummy lesson to attach quiz to (as per schema requirement often quizzes link to modules/lessons)
                            // or if quiz is standalone in module. Schema check:
                            // Quiz schema: requires lessonId. So we attach it to the LAST lesson created or a new "Quiz Lesson" placeholder?
                            // Let's create a specific lesson entry for the quiz or attach to the last one.
                            // The Quiz model requires `lessonId`. Let's create a placeholder lesson for it or attach to last one.

                            // Let's create a "Quiz: Title" lesson to map it in the UI if the UI expects lessons
                            const quizLesson = await Lesson.create({
                                trainerId: trainer._id,
                                courseId: course._id,
                                moduleId: module._id,
                                title: `Quiz: ${m.quiz.title}`,
                                type: 'text', // Placeholder
                                status: 'published',
                                order: lessonOrder++
                            });

                            await Quiz.create({
                                trainerId: trainer._id,
                                courseId: course._id,
                                moduleId: module._id,
                                lessonId: quizLesson._id,
                                title: m.quiz.title,
                                questions: m.quiz.questions,
                                status: "published"
                            });
                            console.log(`  -> Added Quiz: ${m.quiz.title}`);
                        }
                    } else {
                        console.log(`  Module exists: ${m.title}`);
                    }
                }
            }
        }

        console.log("\n--- SEEDING COMPLETE ---");

    } catch (error) {
        console.error("Seeding Error:", error);
    } finally {
        await mongoose.disconnect();
    }
};

seedDemoCourses();
