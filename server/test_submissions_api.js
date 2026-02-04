const axios = require('axios');
require('dotenv').config();

async function testSubmissionsAPI() {
    try {
        // Login as trainer
        const loginRes = await axios.post('http://localhost:5000/api/auth/login', {
            email: 'trainer@gmail.com',
            password: 'password123'
        });

        const token = loginRes.data.token;
        console.log("✓ Login successful");

        // Test submissions endpoint
        const submissionsRes = await axios.get('http://localhost:5000/api/trainer/submissions', {
            headers: { Authorization: `Bearer ${token}` }
        });

        console.log("✓ Submissions endpoint accessible");
        console.log(`Found ${submissionsRes.data.length} submissions`);

        if (submissionsRes.data.length > 0) {
            console.log("\nFirst submission:");
            console.log(JSON.stringify(submissionsRes.data[0], null, 2));
        }

    } catch (error) {
        console.error("✗ Error:", error.response?.data || error.message);
    }
}

testSubmissionsAPI();
