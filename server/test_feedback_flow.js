const axios = require('axios');
require('dotenv').config();

async function testFeedbackFlow() {
    try {
        // 1. Login as trainer
        const trainerLogin = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'trainer@gmail.com',
            password: 'password123'
        });
        const trainerToken = trainerLogin.data.token;
        console.log("✓ Trainer logged in");

        // 2. Get submissions
        const submissions = await axios.get('http://localhost:5000/api/trainer/submissions', {
            headers: { Authorization: `Bearer ${trainerToken}` }
        });

        if (submissions.data.length === 0) {
            console.log("No submissions to test with");
            return;
        }

        const firstSubmission = submissions.data[0];
        console.log(`\n✓ Found submission: ${firstSubmission._id}`);
        console.log(`  Student: ${firstSubmission.studentId?.name}`);
        console.log(`  Current feedback: "${firstSubmission.feedback}"`);

        // 3. Update feedback
        const newFeedback = `Great work! Updated at ${new Date().toLocaleTimeString()}`;
        const updated = await axios.patch(
            `http://localhost:5000/api/trainer/submissions/${firstSubmission._id}/grade`,
            {
                marksObtained: 15,
                feedback: newFeedback
            },
            { headers: { Authorization: `Bearer ${trainerToken}` } }
        );
        console.log(`\n✓ Trainer updated feedback to: "${newFeedback}"`);

        // 4. Login as student
        const studentLogin = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'student@gmail.com',
            password: 'password123'
        });
        const studentToken = studentLogin.data.token;
        console.log("\n✓ Student logged in");

        // 5. Get student grades
        const grades = await axios.get('http://localhost:5000/api/student/grades', {
            headers: { Authorization: `Bearer ${studentToken}` }
        });

        const studentSubmission = grades.data.find(s => s._id === firstSubmission._id);
        if (studentSubmission) {
            console.log("\n✓ Student can see their submission:");
            console.log(`  Task: ${studentSubmission.taskId?.title}`);
            console.log(`  Score: ${studentSubmission.marksObtained}/${studentSubmission.totalMarks}`);
            console.log(`  Feedback: "${studentSubmission.feedback}"`);

            if (studentSubmission.feedback === newFeedback) {
                console.log("\n✅ SUCCESS! Student can see the trainer's feedback!");
            } else {
                console.log("\n❌ FAIL: Feedback doesn't match");
            }
        } else {
            console.log("\n❌ Student couldn't find the submission");
        }

    } catch (error) {
        console.error("✗ Error:", error.response?.data || error.message);
    }
}

testFeedbackFlow();
