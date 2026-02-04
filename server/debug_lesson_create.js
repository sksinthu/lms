const axios = require('axios');

async function debugCreateLesson() {
    const loginUrl = 'http://localhost:5000/api/auth/login';
    const trainerCreds = { email: 'trainer@gmail.com', password: 'password123' };

    try {
        // 1. Login
        console.log("Logging in...");
        const loginRes = await axios.post(loginUrl, trainerCreds);
        const token = loginRes.data.token;
        console.log("Logged in. Token:", token ? "Yes" : "No");

        // 2. Get Trainer Courses
        const coursesRes = await axios.get('http://localhost:5000/api/trainer/courses', {
            headers: { 'x-auth-token': token }
        });

        if (coursesRes.data.length === 0) {
            console.log("No courses found for trainer. Cannot proceed.");
            return;
        }
        const courseId = coursesRes.data[0]._id;
        console.log("Using Course ID:", courseId);

        // 3. Get Modules
        const modulesRes = await axios.get(`http://localhost:5000/api/trainer/courses/${courseId}/modules`, {
            headers: { 'x-auth-token': token }
        });

        if (modulesRes.data.length === 0) {
            // Create module if missing
            console.log("No modules found. Creating one...");
            const modRes = await axios.post(`http://localhost:5000/api/trainer/courses/${courseId}/modules`,
                { title: "Debug Module" },
                { headers: { 'x-auth-token': token } }
            );
            modulesRes.data = [modRes.data];
        }

        const moduleId = modulesRes.data[0]._id;
        console.log("Using Module ID:", moduleId);

        // 4. Create PDF Lesson
        const payload = {
            title: "API Debug Lesson PDF",
            type: "pdf",
            resourceUrl: "http://localhost:5000/uploads/debug.pdf",
            durationMinutes: 10
        };

        console.log("Creating Lesson with payload:", payload);
        const createRes = await axios.post(`http://localhost:5000/api/trainer/modules/${moduleId}/lessons`, payload, {
            headers: { 'x-auth-token': token }
        });

        console.log("Lesson Created Successfully:", createRes.data);

    } catch (error) {
        console.error("Error:", error.response ? error.response.data : error.message);
    }
}

debugCreateLesson();
