const axios = require('axios');
require('dotenv').config();

async function testAIQuizGenerator() {
    try {
        // Login as trainer
        const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'trainer@gmail.com',
            password: 'password123'
        });

        const token = loginRes.data.token;
        console.log("✓ Trainer logged in");

        // Test quiz generation
        console.log("\nTesting AI Quiz Generator...");
        const quizRes = await axios.post(
            'http://localhost:5000/api/trainer/ai/generate-quiz',
            {
                topic: 'JavaScript Basics',
                numQuestions: 3
            },
            { headers: { Authorization: `Bearer ${token}` } }
        );

        console.log("\n✓ Quiz generation successful!");
        console.log(`Generated ${quizRes.data.questions.length} questions:`);
        quizRes.data.questions.forEach((q, i) => {
            console.log(`\nQ${i + 1}: ${q.question}`);
            console.log(`Options: ${q.options?.join(', ') || 'N/A'}`);
        });

    } catch (error) {
        console.error("\n✗ Error:", error.response?.data || error.message);
        if (error.response?.data?.error) {
            console.error("Details:", error.response.data.error);
        }
    }
}

testAIQuizGenerator();
