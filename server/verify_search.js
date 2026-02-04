const API_URL = 'http://localhost:5000/api';

async function testSearch() {
    try {
        const email = 'searchtest@example.com';
        const password = 'password123';
        let token;

        // 1. Try Login
        console.log("Attempting login...");
        let loginRes = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        if (!loginRes.ok) {
            console.log(`Login failed (${loginRes.status}). Attempting registration...`);
            // 2. Register if login failed
            const regRes = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: 'Search Test Student', email, password, role: 'student' })
            });

            if (!regRes.ok) {
                const errText = await regRes.text();
                throw new Error(`Registration failed: ${regRes.status} ${errText}`);
            }
            console.log("Registration successful.");

            // Retry Login
            loginRes = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            if (!loginRes.ok) throw new Error(`Login failed after registration: ${loginRes.statusText}`);
        }

        const loginData = await loginRes.json();
        token = loginData.token;
        console.log("Logged in. Token received.");

        // 3. Search for "Full"
        console.log("\nSearching for 'Full'...");
        const searchUrl = new URL(`${API_URL}/student/courses`);
        searchUrl.searchParams.append('search', 'Full');

        const searchRes = await fetch(searchUrl, {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (!searchRes.ok) throw new Error(`Search request failed: ${searchRes.statusText}`);

        const searchData = await searchRes.json();
        console.log(`Found ${searchData.length} courses.`);
        searchData.forEach(c => console.log(`- ${c.title}`));

        // 4. Search for "NonExistent"
        console.log("\nSearching for 'NonExistent'...");
        const emptyUrl = new URL(`${API_URL}/student/courses`);
        emptyUrl.searchParams.append('search', 'NonExistent');

        const emptyRes = await fetch(emptyUrl, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const emptyData = await emptyRes.json();
        console.log(`Found ${emptyData.length} courses.`);

    } catch (err) {
        console.error("Error:", err.message);
    }
}

testSearch();
