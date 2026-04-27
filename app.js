// ==================== ANCHOR - Memory Assistant ====================
// A compassionate memory app for Alzheimer's patients & caregivers
// Backend-powered version with JWT auth + SQLite

// ==================== API CLIENT ====================
const API = {
    BASE: '',
    getToken() { return sessionStorage.getItem('anchor_token'); },
    setToken(token) { sessionStorage.setItem('anchor_token', token); },
    clearToken() { sessionStorage.removeItem('anchor_token'); },
    getSession() { const s = sessionStorage.getItem('anchor_session'); return s ? JSON.parse(s) : null; },
    saveSession(user) { sessionStorage.setItem('anchor_session', JSON.stringify(user)); },
    clearSession() { sessionStorage.removeItem('anchor_session'); this.clearToken(); },

    async request(method, url, body = null) {
        const headers = {};
        const token = this.getToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const isFormData = body instanceof FormData;
        if (!isFormData) {
            headers['Content-Type'] = 'application/json';
        }

        const options = { method, headers };
        if (body) {
            options.body = isFormData ? body : JSON.stringify(body);
        }
        const res = await fetch(this.BASE + url, options);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Request failed');
        return data;
    },

    get(url) { return this.request('GET', url); },
    post(url, body) { return this.request('POST', url, body); },
    put(url, body) { return this.request('PUT', url, body); },
    del(url) { return this.request('DELETE', url); },
};

// ==================== COGNITIVE TRACKER (Adaptive Difficulty Engine) ====================
const CognitiveTracker = {
    async getPerformance(patientId, exerciseType) {
        try {
            const data = await API.get(`/api/cognitive/${patientId}/${exerciseType}`);
            return data.performance;
        } catch { return { sessions: [], currentDifficulty: 1, trend: 'stable' }; }
    },
    async recordSession(patientId, exerciseType, sessionData) {
        try {
            const data = await API.post('/api/cognitive/record', { patientId, exerciseType, sessionData });
            return data.performance;
        } catch { return null; }
    },
    getConfig(exerciseType, difficulty) {
        const configs = {
            'word-recall': [
                { wordCount: 4, viewTime: 20, label: 'Easy', showHints: true },
                { wordCount: 6, viewTime: 15, label: 'Normal', showHints: false },
                { wordCount: 8, viewTime: 12, label: 'Challenging', showHints: false },
                { wordCount: 10, viewTime: 10, label: 'Expert', showHints: false },
            ],
            'story-recall': [
                { storyType: 'short', readTime: 40, label: 'Easy' },
                { storyType: 'medium', readTime: 30, label: 'Normal' },
                { storyType: 'long', readTime: 25, label: 'Challenging' },
                { storyType: 'long', readTime: 20, label: 'Expert' },
            ],
            'name-face': [
                { faceCount: 3, viewTime: 15, label: 'Easy' },
                { faceCount: 4, viewTime: 12, label: 'Normal' },
                { faceCount: 5, viewTime: 10, label: 'Challenging' },
                { faceCount: 6, viewTime: 8, label: 'Expert' },
            ],
            'pattern-recall': [
                { gridSize: 3, patternCount: 3, viewTime: 5, label: 'Easy' },
                { gridSize: 4, patternCount: 5, viewTime: 5, label: 'Normal' },
                { gridSize: 4, patternCount: 7, viewTime: 4, label: 'Challenging' },
                { gridSize: 5, patternCount: 9, viewTime: 4, label: 'Expert' },
            ],
            'sequence-sort': [
                { itemCount: 4, label: 'Easy' },
                { itemCount: 5, label: 'Normal' },
                { itemCount: 6, label: 'Challenging' },
                { itemCount: 7, label: 'Expert' },
            ],
            'speed-match': [
                { rounds: 6, timePerRound: 5, label: 'Easy' },
                { rounds: 8, timePerRound: 4, label: 'Normal' },
                { rounds: 10, timePerRound: 3, label: 'Challenging' },
                { rounds: 12, timePerRound: 2.5, label: 'Expert' },
            ],
        };
        return configs[exerciseType]?.[(difficulty || 1) - 1] || configs[exerciseType]?.[0];
    },
    async getSummary(patientId) {
        try {
            const data = await API.get(`/api/cognitive/summary/${patientId}`);
            return data.summary;
        } catch {
            return ['word-recall', 'story-recall', 'name-face', 'pattern-recall', 'sequence-sort', 'speed-match'].map(type => ({
                type, difficulty: 1, label: 'Easy', trend: 'stable',
                totalSessions: 0, lastScore: '—', avgScore: 0
            }));
        }
    }
};

// ==================== AUTH ====================
function switchAuthTab(tab) {
    document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
    document.getElementById('signup-form').classList.toggle('hidden', tab !== 'signup');
    document.getElementById('tab-login').classList.toggle('active', tab === 'login');
    document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
}

function togglePatientFields() {
    const isPatient = document.getElementById('signup-role-patient').checked;
    document.getElementById('patient-extra-fields').classList.toggle('hidden', !isPatient);
    document.getElementById('caregiver-extra-fields').classList.toggle('hidden', isPatient);
}

async function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value;
    const role = document.querySelector('input[name="signup-role"]:checked').value;

    let body;
    const photoInput = document.getElementById('signup-photo');
    const hasPhoto = role === 'caregiver' && photoInput && photoInput.files[0];

    if (hasPhoto) {
        body = new FormData();
        body.append('name', name);
        body.append('email', email);
        body.append('password', password);
        body.append('role', role);
        body.append('relation', document.getElementById('signup-relation').value.trim() || 'Caregiver');
        body.append('phone', document.getElementById('signup-phone').value.trim() || '');
        body.append('age', document.getElementById('signup-age').value || '');
        body.append('photo', photoInput.files[0]);
    } else {
        body = { name, email, password, role };
        if (role === 'patient') {
            body.place = document.getElementById('signup-place').value.trim() || 'Home';
        } else {
            body.relation = document.getElementById('signup-relation').value.trim() || 'Caregiver';
            body.phone = document.getElementById('signup-phone').value.trim() || '';
            body.age = document.getElementById('signup-age').value || '';
        }
    }

    try {
        const data = await API.post('/api/auth/signup', body);
        API.setToken(data.token);

        if (role === 'patient') {
            document.getElementById('new-user-id').textContent = data.user.id;
            document.getElementById('userid-modal').classList.remove('hidden');
        } else {
            showToast('Success', 'Account Created!', 'Please login to continue.', 'success');
            switchAuthTab('login');
        }
        e.target.reset();
    } catch (err) {
        showToast('Warning', 'Signup Failed', err.message, 'reminder');
    }
}

function copyUserId() {
    const id = document.getElementById('new-user-id').textContent;
    navigator.clipboard.writeText(id).then(() => {
        showToast('Info', 'Copied!', `Patient ID ${id} copied to clipboard.`, 'success');
    }).catch(() => {
        showToast('Info', 'ID: ' + id, 'Please note this down manually.', 'reminder');
    });
}

function closeUserIdModal() {
    document.getElementById('userid-modal').classList.add('hidden');
    switchAuthTab('login');
}

async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const role = document.querySelector('input[name="login-role"]:checked').value;

    try {
        const data = await API.post('/api/auth/login', { email, password, role });
        API.setToken(data.token);
        API.saveSession(data.user);
        e.target.reset();
        loadDashboard(data.user);
    } catch (err) {
        showToast('Error', 'Login Failed', err.message || 'Invalid email, password, or role.', 'sos');
    }
}

function logout() {
    stopReminderCheck();
    if (qrScanner) {
        qrScanner.stop().catch(() => { });
        qrScanner = null;
    }
    API.clearSession();
    showPage('auth-page');
    document.getElementById('patient-dashboard').classList.add('hidden');
    document.getElementById('caregiver-dashboard').classList.add('hidden');
}

// ==================== ROUTER ====================
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    document.getElementById(pageId).classList.remove('hidden');
}

function loadDashboard(user) {
    if (user.role === 'patient') {
        showPage('patient-dashboard');
        initPatientDashboard(user);
    } else {
        showPage('caregiver-dashboard');
        initCaregiverDashboard(user);
    }
}

// ==================== PATIENT DASHBOARD ====================
function initPatientDashboard(user) {
    document.getElementById('patient-id-badge').textContent = user.id;
    updateHomeGreeting(user);
    showPatientSection('home');
    showGreeting(user);
    startReminderCheck(user.id);
}

function updateHomeGreeting(user) {
    const now = new Date();
    const hour = now.getHours();
    let greeting;
    if (hour < 12) { greeting = 'Good Morning,'; }
    else if (hour < 17) { greeting = 'Good Afternoon,'; }
    else if (hour < 21) { greeting = 'Good Evening,'; }
    else { greeting = 'Good Night,'; }

    const greetEl = document.getElementById('home-greeting-text');
    const nameEl = document.getElementById('home-greeting-name');
    const dateEl = document.getElementById('home-greeting-date');
    const timeEl = document.getElementById('home-greeting-time');
    const placeEl = document.getElementById('home-greeting-place');

    if (greetEl) greetEl.textContent = greeting;
    if (nameEl) nameEl.textContent = `${user.name.split(' ')[0]}!`;
    if (dateEl) dateEl.textContent = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (timeEl) timeEl.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
    if (placeEl) placeEl.textContent = user.place || 'Bengaluru';
}

function showPatientSection(section) {
    const sections = ['home', 'qr-scanner', 'reminders', 'exercises', 'relations', 'daily-challenges', 'voice-journal', 'brain-checkin'];
    sections.forEach(s => {
        const el = document.getElementById(s === 'home' ? 'patient-home' : `patient-${s}`);
        if (el) el.classList.toggle('hidden', s !== section);
    });

    if (section === 'home') initScrollReveal();
    if (section === 'reminders') renderPatientTasks();
    if (section === 'relations') renderPatientRelations();
    if (section === 'exercises') {
        document.getElementById('exercise-menu').classList.remove('hidden');
        document.getElementById('exercise-container').classList.add('hidden');
        renderExerciseStats();
    }
    if (section === 'qr-scanner') {
        document.getElementById('scan-result').classList.add('hidden');
    }
    if (section === 'daily-challenges') {
        renderDailyChallenges();
    }
    if (section === 'voice-journal') {
        initVoiceJournal();
    }
    if (section === 'brain-checkin') {
        initCVICheckIn();
    }
}

function initScrollReveal() {
    // Small delay to let DOM settle, then observe cards
    setTimeout(() => {
        const cards = document.querySelectorAll('.scroll-reveal');
        if (!cards.length) return;

        // Reset cards so animation replays each time
        cards.forEach(card => card.classList.remove('revealed'));

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry, idx) => {
                if (entry.isIntersecting) {
                    // Stagger the reveal — each card delayed slightly
                    const card = entry.target;
                    const i = Array.from(cards).indexOf(card);
                    setTimeout(() => {
                        card.classList.add('revealed');
                    }, i * 120);
                    observer.unobserve(card);
                }
            });
        }, { threshold: 0.15 });

        cards.forEach(card => observer.observe(card));
    }, 50);
}

// ==================== GREETING ====================
function showGreeting(user) {
    const now = new Date();
    const hour = now.getHours();
    let greeting, emoji;
    if (hour < 12) { greeting = 'Good Morning'; emoji = ''; }
    else if (hour < 17) { greeting = 'Good Afternoon'; emoji = '☀️'; }
    else if (hour < 21) { greeting = 'Good Evening'; emoji = ''; }
    else { greeting = 'Good Night'; emoji = ''; }

    document.getElementById('greeting-text').textContent = `${greeting}! ${emoji}`;
    document.getElementById('greeting-name').textContent = `Welcome, ${user.name}`;
    document.getElementById('greeting-date').textContent = now.toLocaleDateString('en-IN', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    document.getElementById('greeting-time').textContent = now.toLocaleTimeString('en-IN', {
        hour: '2-digit', minute: '2-digit'
    });
    document.getElementById('greeting-place').textContent = user.place || 'Home';

    document.getElementById('greeting-modal').classList.remove('hidden');

    // Auto-close after 10 seconds
    setTimeout(() => closeGreeting(), 10000);
}

function closeGreeting() {
    document.getElementById('greeting-modal').classList.add('hidden');
}

// ==================== QR SCANNER ====================
let qrScanner = null;
let isScanning = false;

function startScanning() {
    if (isScanning) return;
    isScanning = true;
    document.getElementById('start-scan-btn').classList.add('hidden');
    document.getElementById('stop-scan-btn').classList.remove('hidden');
    document.getElementById('scan-result').classList.add('hidden');

    try {
        qrScanner = new Html5Qrcode('qr-reader');
        qrScanner.start(
            { facingMode: 'environment' },
            { fps: 10, qrbox: { width: 250, height: 250 } },
            onQRCodeScanned,
            () => { }
        ).catch(err => {
            showToast('Warning', 'Camera Error', 'Unable to access camera. Please check permissions.', 'reminder');
            stopScanning();
        });
    } catch (err) {
        showToast('Warning', 'Scanner Error', 'QR Scanner could not initialize.', 'reminder');
        stopScanning();
    }
}

function stopScanning() {
    isScanning = false;
    document.getElementById('start-scan-btn').classList.remove('hidden');
    document.getElementById('stop-scan-btn').classList.add('hidden');
    if (qrScanner) {
        const scanner = qrScanner;
        qrScanner = null;
        scanner.stop().then(() => {
            try { scanner.clear(); } catch (e) { }
        }).catch(() => {
            try { scanner.clear(); } catch (e) { }
        });
    }
}

function onQRCodeScanned(decodedText) {
    if (!isScanning) return;
    stopScanning();
    try {
        const data = JSON.parse(decodedText);
        if (data.type === 'anchor-relative' || data.type === 'anchor-caregiver') {
            displayScanResult(data);
        } else {
            showToast('Info', 'Unknown QR', 'This QR code is not from Anchor.', 'reminder');
        }
    } catch {
        showToast('Info', 'Unknown QR', 'This QR code is not recognized.', 'reminder');
    }
}

function displayScanResult(data) {
    // Keep the old small card hidden, show the new rich popup
    document.getElementById('scan-result').classList.add('hidden');

    const relationEmojis = {
        'daughter': '', 'son': '', 'wife': '', 'husband': '',
        'mother': '', 'father': '', 'sister': '', 'brother': '',
        'grandmother': '', 'grandfather': '', 'aunt': '', 'uncle': '',
        'friend': '', 'nurse': '', 'caregiver': '', 'doctor': '',
    };
    const relation = (data.relation || '').toLowerCase();
    const emoji = '';

    document.getElementById('popup-avatar').textContent = data.name ? data.name[0].toUpperCase() : '?';
    document.getElementById('popup-avatar').style.background =
        `linear-gradient(135deg, ${stringToColor(data.name || 'X')}, ${stringToColor((data.name || 'X') + 'z')})`;
    document.getElementById('popup-name').textContent = data.name || 'Someone Special';
    document.getElementById('popup-relation-badge').textContent = `${emoji} Your ${data.relation || 'Loved One'}`;
    document.getElementById('popup-age').textContent = data.age ? `Age ${data.age}` : '—';
    document.getElementById('popup-phone').textContent = data.phone || '—';

    // Memories
    const memoriesSection = document.getElementById('popup-memories-section');
    const memoriesList = document.getElementById('popup-memories-list');
    const memories = data.memories || [];

    if (memories.length > 0) {
        memoriesSection.classList.remove('hidden');
        
        memoriesList.innerHTML = memories.map((m, i) => {
            const memText = typeof m === 'string' ? m : (m.text || m);
            const memEmoji = memoryEmojis[i % memoryEmojis.length];
            return `<div class="memory-bubble" style="animation-delay:${0.5 + i * 0.1}s">
                <span class="memory-emoji">${memEmoji}</span> ${escapeHtml(memText)}
            </div>`;
        }).join('');
    } else {
        memoriesSection.classList.add('hidden');
        memoriesList.innerHTML = '';
    }

    document.getElementById('scan-person-modal').classList.remove('hidden');
}

function closeScanPopup() {
    document.getElementById('scan-person-modal').classList.add('hidden');
}

// ==================== PATIENT TASKS (REMINDERS) ====================
async function renderPatientTasks() {
    const session = API.getSession();
    if (!session) return;
    try {
        const data = await API.get(`/api/tasks/${session.id}`);
        const tasks = data.tasks;
        const today = new Date().toISOString().split('T')[0];

        const todayTasks = tasks.filter(t => t.date === today);
        const upcomingTasks = tasks.filter(t => t.date > today);

        const todayList = document.getElementById('patient-tasks-list');
        const upcomingList = document.getElementById('patient-upcoming-list');

        todayList.innerHTML = todayTasks.length ? todayTasks.map(t => taskCardHTML(t, true)).join('') :
            '<p class="empty-state">No tasks for today</p>';

        upcomingList.innerHTML = upcomingTasks.length ? upcomingTasks.map(t => taskCardHTML(t, true)).join('') :
            '<p class="empty-state">No upcoming tasks</p>';
    } catch (err) { console.error('renderPatientTasks:', err); }
}

function taskCardHTML(task, isPatient = false) {
    const doneClass = task.status === 'done' ? 'done' : '';
    const checkMark = task.status === 'done' ? '✓' : '';
    const dateStr = new Date(task.date + 'T00:00').toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

    let actionBtns = '';
    if (isPatient) {
        actionBtns = task.status !== 'done' ?
            `<button class="task-check" onclick="toggleTaskDone('${task.id}')">${checkMark}</button>` :
            `<button class="task-check" onclick="toggleTaskDone('${task.id}')">${checkMark}</button>`;
    } else {
        actionBtns = `
            <div class="task-actions">
                <button class="task-action-btn delete" onclick="deleteTask('${task.id}')">Delete</button>
            </div>`;
    }

    return `
        <div class="task-card ${doneClass}">
            ${isPatient ? `<button class="task-check" onclick="toggleTaskDone('${task.id}')">${checkMark}</button>` : ''}
            <div class="task-body">
                <div class="task-title">${escapeHtml(task.title)}</div>
                <div class="task-meta">
                    <span>${dateStr}</span>
                    <span>${task.time}</span>
                </div>
                ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ''}
            </div>
            ${!isPatient ? actionBtns : ''}
        </div>`;
}

async function toggleTaskDone(taskId) {
    try {
        const data = await API.put(`/api/tasks/${taskId}/toggle`);
        await renderPatientTasks();
        if (data.task.status === 'done') {
            showToast('Success', 'Task Done!', `"${data.task.title}" marked as complete.`, 'success');
        }
    } catch (err) { console.error('toggleTaskDone:', err); }
}

// ==================== PATIENT RELATIVES ====================
async function renderPatientRelations() {
    const session = API.getSession();
    if (!session) return;
    const container = document.getElementById('patient-relations-list');
    try {
        const data = await API.get(`/api/relatives/${session.id}`);
        const relatives = data.relatives;

        if (!relatives.length) {
            container.innerHTML = '<p class="empty-state">No people added yet. Ask your caregiver to add family members. </p>';
            return;
        }

        

        container.innerHTML = relatives.map(r => {
            const memories = r.memories || [];
            const memoriesHTML = memories.length > 0 ? `
                <div class="patient-memories-section">
                    <h4>Memories Together</h4>
                    <div class="patient-memories-list">
                        ${memories.map((m, i) => `
                            <div class="memory-bubble" style="animation-delay:${i * 0.1}s">
                                ${escapeHtml(m.text)}
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : '';

            const sourceBadge = getSourceBadge(r.source);
            return `
                <div class="relation-card">
                    <div class="relation-avatar" style="background: linear-gradient(135deg, ${stringToColor(r.name)}, ${stringToColor(r.name + 'x')})">${r.name[0].toUpperCase()}</div>
                    <h3>${escapeHtml(r.name)} ${sourceBadge}</h3>
                    <div class="relation-details">
                        <p><strong>Relation:</strong> ${escapeHtml(r.relation)}</p>
                        <p><strong>Age:</strong> ${r.age}</p>
                        <p><strong>Phone:</strong> ${r.phone}</p>
                    </div>
                    ${memoriesHTML}
                </div>
            `;
        }).join('');
    } catch (err) { console.error('renderPatientRelations:', err); }
}

// ==================== ADAPTIVE MIND EXERCISES ====================
const WORD_POOL = [
    'Sunshine', 'Garden', 'Bicycle', 'River', 'Blanket', 'Candle', 'Mountain', 'Teacup',
    'Butterfly', 'Pillow', 'Temple', 'Mango', 'Flower', 'Kitchen', 'Rainbow', 'Umbrella',
    'Violin', 'Bridge', 'Sparrow', 'Window', 'Festival', 'Ocean', 'Basket', 'Lantern',
    'Peacock', 'Mirror', 'Elephant', 'Cricket', 'Jasmine', 'Sunset', 'Parrot', 'Chapati',
    'Railway', 'Coconut', 'Diamond', 'Feather', 'Harvest', 'Dolphin', 'Pottery', 'Compass',
    'Kite', 'Lotus', 'Anchor', 'Pumpkin', 'Whistle', 'Guitar', 'Marble', 'Saffron',
];

const STORIES_GRADED = {
    short: [
        {
            text: 'Amma made hot chai this morning. She added extra ginger because it was raining outside.', questions: [
                { q: 'What did Amma make?', options: ['Coffee', 'Chai', 'Juice', 'Milk'], answer: 1 },
                { q: 'Why extra ginger?', options: ['She was sick', 'It was raining', 'Papa asked', 'No reason'], answer: 1 },
            ]
        },
        {
            text: 'Ravi went to the temple with his wife on Monday. They brought fresh flowers and sweets for the pooja.', questions: [
                { q: 'When did Ravi go?', options: ['Sunday', 'Monday', 'Tuesday', 'Friday'], answer: 1 },
                { q: 'What did they bring?', options: ['Fruits', 'Flowers and sweets', 'Rice', 'Clothes'], answer: 1 },
            ]
        },
        {
            text: 'Grandpa sat in the garden reading a newspaper. His little dog Bruno slept beside his chair in the warm sun.', questions: [
                { q: 'Where was Grandpa?', options: ['Kitchen', 'Balcony', 'Garden', 'Bedroom'], answer: 2 },
                { q: 'Dog\'s name?', options: ['Moti', 'Bruno', 'Tiger', 'Rocky'], answer: 1 },
            ]
        },
    ],
    medium: [
        {
            text: 'Mrs. Sharma went to the market on Tuesday morning. She bought three mangoes, a packet of rice, and some fresh marigold flowers. On her way back home, she met her old friend Mrs. Gupta near the temple. They talked about their grandchildren and decided to meet for tea on Friday.', questions: [
                { q: 'What day did Mrs. Sharma go to the market?', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], answer: 1 },
                { q: 'What flowers did she buy?', options: ['Roses', 'Jasmine', 'Marigold', 'Lotus'], answer: 2 },
                { q: 'When did they plan to meet for tea?', options: ['Saturday', 'Sunday', 'Thursday', 'Friday'], answer: 3 },
            ]
        },
        {
            text: 'Raj took his granddaughter Priya to the park last Sunday. Priya wore her favourite blue dress and brought her red ball. They sat under a big banyan tree and ate samosas together. A friendly brown dog came to play with them. Priya named the dog Moti and gave it a biscuit.', questions: [
                { q: 'What colour was Priya\'s dress?', options: ['Red', 'Green', 'Blue', 'Yellow'], answer: 2 },
                { q: 'What did they eat?', options: ['Sandwiches', 'Samosas', 'Chips', 'Fruits'], answer: 1 },
                { q: 'What name did Priya give the dog?', options: ['Bruno', 'Moti', 'Tiger', 'Buddy'], answer: 1 },
            ]
        },
        {
            text: 'Lakshmi visited her daughter Meena in Bangalore last month. Meena showed her the new garden with roses and tulsi. They cooked biryani for lunch. In the evening, they went to a Carnatic music concert at the town hall.', questions: [
                { q: 'Which city does Meena live in?', options: ['Chennai', 'Mumbai', 'Bangalore', 'Delhi'], answer: 2 },
                { q: 'What did they cook?', options: ['Dosa', 'Biryani', 'Pasta', 'Roti'], answer: 1 },
                { q: 'What concert did they attend?', options: ['Rock', 'Bollywood', 'Carnatic', 'Jazz'], answer: 2 },
            ]
        },
    ],
    long: [
        {
            text: 'On a bright Wednesday morning, Mr. Krishnan took the 9 AM bus to the city hospital for his monthly check-up. The doctor, Dr. Meenakshi, told him his blood pressure was slightly high and advised him to walk for 30 minutes every day. After the appointment, he went to Ganesh Bakery and bought a box of 12 butter biscuits for his grandchildren. On the bus home, he sat next to a young man named Arjun who was a college student studying engineering. They had a nice conversation about cricket, and Arjun helped Mr. Krishnan carry his bags to his door.', questions: [
                { q: 'What day was the check-up?', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], answer: 2 },
                { q: 'Doctor\'s name?', options: ['Dr. Lakshmi', 'Dr. Meenakshi', 'Dr. Priya', 'Dr. Anita'], answer: 1 },
                { q: 'How many biscuits?', options: ['6', '8', '10', '12'], answer: 3 },
                { q: 'What was Arjun studying?', options: ['Medicine', 'Law', 'Engineering', 'Arts'], answer: 2 },
                { q: 'What sport did they discuss?', options: ['Football', 'Tennis', 'Cricket', 'Hockey'], answer: 2 },
            ]
        },
        {
            text: 'Last Saturday, the Iyer family celebrated Grandma Saraswati\'s 75th birthday. Her three sons — Ramesh, Suresh, and Dinesh — all came from different cities. Ramesh brought a beautiful green silk saree from Mysore. The youngest grandchild, little Kavya, sang a Tamil song that made everyone cry with joy. They ordered a pineapple cake from Krishna Sweets and decorated the house with orange and yellow marigolds. In the evening, the whole family went to the Shiva temple near the river.', questions: [
                { q: 'Whose birthday?', options: ['Kavya', 'Ramesh', 'Saraswati', 'Dinesh'], answer: 2 },
                { q: 'How many sons?', options: ['Two', 'Three', 'Four', 'Five'], answer: 1 },
                { q: 'Saree colour?', options: ['Red', 'Blue', 'Green', 'Yellow'], answer: 2 },
                { q: 'Cake flavour?', options: ['Chocolate', 'Vanilla', 'Pineapple', 'Strawberry'], answer: 2 },
                { q: 'Which temple?', options: ['Vishnu', 'Shiva', 'Ganesh', 'Hanuman'], answer: 1 },
            ]
        },
    ]
};

const FACE_POOL = [
    { name: 'Anita', color: '#FF6B6B' }, { name: 'Ravi', color: '#4ECDC4' },
    { name: 'Meera', color: '#A78BFA' }, { name: 'Suresh', color: '#F9A826' },
    { name: 'Lakshmi', color: '#FF8A5C' }, { name: 'Arjun', color: '#2BCB89' },
    { name: 'Kavita', color: '#E879F9' }, { name: 'Mohan', color: '#60A5FA' },
    { name: 'Priya', color: '#F472B6' }, { name: 'Vijay', color: '#34D399' },
    { name: 'Deepa', color: '#818CF8' }, { name: 'Kumar', color: '#FBBF24' },
];

let currentExercise = null;
let exerciseTimer = null;
let exerciseStartTime = null;

function getPatientId() {
    const session = API.getSession();
    return session ? session.id : null;
}

async function startExercise(type) {
    currentExercise = type;
    document.getElementById('exercise-menu').classList.add('hidden');
    const container = document.getElementById('exercise-container');
    container.classList.remove('hidden');
    const patientId = getPatientId();
    let difficulty = 1;
    if (patientId) {
        const perf = await CognitiveTracker.getPerformance(patientId, type);
        difficulty = perf.currentDifficulty;
    }
    const config = CognitiveTracker.getConfig(type, difficulty);
    if (type === 'word-recall') startWordRecall(container, config, difficulty);
    else if (type === 'story-recall') startStoryRecall(container, config, difficulty);
    else if (type === 'name-face') startNameFaceMatch(container, config, difficulty);
    else if (type === 'pattern-recall') startPatternRecall(container, config, difficulty);
    else if (type === 'sequence-sort') startSequenceSort(container, config, difficulty);
    else if (type === 'speed-match') startSpeedMatch(container, config, difficulty);
}

function exitExercise() {
    if (exerciseTimer) { clearInterval(exerciseTimer); exerciseTimer = null; }
    currentExercise = null;
    exerciseStartTime = null;
    showPatientSection('home');
}

function backToExerciseMenu() {
    if (exerciseTimer) { clearInterval(exerciseTimer); exerciseTimer = null; }
    currentExercise = null;
    exerciseStartTime = null;
    document.getElementById('exercise-menu').classList.remove('hidden');
    document.getElementById('exercise-container').classList.add('hidden');
    renderExerciseStats();
}

function diffBadgeHTML(label, difficulty) {
    const colors = ['#10B981', '#4ECDC4', '#F59E0B', '#A78BFA'];
    return `<span class="difficulty-badge" style="background:${colors[difficulty - 1]}">Level ${difficulty}: ${label}</span>`;
}

// -- Word Recall (Adaptive) --
function startWordRecall(container, config, difficulty) {
    const shuffled = [...WORD_POOL].sort(() => Math.random() - 0.5);
    const words = shuffled.slice(0, config.wordCount);
    let timeLeft = config.viewTime;
    container.innerHTML = `
        <div class="exercise-header">
            <h3>Word Recall</h3>
            ${diffBadgeHTML(config.label, difficulty)}
            <p>Remember these ${config.wordCount} words!</p>
            <div class="exercise-timer" id="ex-timer">⏱ ${timeLeft}s</div>
        </div>
        <div class="word-grid">
            ${words.map((w, i) => `<div class="word-chip" style="animation-delay:${i * 0.08}s">${w}</div>`).join('')}
        </div>`;
    exerciseTimer = setInterval(() => {
        timeLeft--;
        const el = document.getElementById('ex-timer');
        if (el) el.textContent = `⏱ ${timeLeft}s`;
        if (timeLeft <= 0) { clearInterval(exerciseTimer); showWordRecallInput(container, words, config); }
    }, 1000);
}
function showWordRecallInput(container, correctWords, config) {
    exerciseStartTime = Date.now();
    const hintHTML = config.showHints ? `<p class="hint-text">Hint: First letters are: ${correctWords.map(w => w[0]).join(', ')}</p>` : '';
    container.innerHTML = `
        <div class="exercise-header"><h3>Word Recall</h3><p>Type the words you remember (one per line or commas)</p></div>
        <div class="form-card">${hintHTML}
            <div class="form-group"><textarea id="word-recall-input" rows="5" placeholder="Type words..." style="font-size:1.1rem;"></textarea></div>
            <button class="btn btn-primary btn-full" onclick="checkWordRecall()">Check My Answers</button>
        </div>`;
    container._correctWords = correctWords;
    document.getElementById('word-recall-input').focus();
}
async function checkWordRecall() {
    const responseTime = Date.now() - (exerciseStartTime || Date.now());
    const container = document.getElementById('exercise-container');
    const correctWords = container._correctWords;
    const input = document.getElementById('word-recall-input').value;
    const userWords = input.split(/[,\n]+/).map(w => w.trim().toLowerCase()).filter(w => w);
    const correctLower = correctWords.map(w => w.toLowerCase());
    let score = 0; const mistakes = [];
    correctLower.forEach(w => { if (userWords.includes(w)) score++; else mistakes.push(w); });
    const patientId = getPatientId();
    let updatedPerf = null;
    if (patientId) updatedPerf = await CognitiveTracker.recordSession(patientId, 'word-recall', { score, total: correctWords.length, responseTimeMs: responseTime, mistakes });
    const pct = Math.round((score / correctWords.length) * 100);
    const emoji = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good' : 'Keep trying';
    const msg = pct >= 80 ? 'Excellent memory!' : pct >= 50 ? 'Good job!' : 'Keep practising!';
    const nextLabel = updatedPerf ? CognitiveTracker.getConfig('word-recall', updatedPerf.currentDifficulty).label : '';
    const diffMsg = updatedPerf ? `<p class="next-level-hint">Next session: ${nextLabel} level</p>` : '';
    if (currentChallengeCallback) { currentChallengeCallback(pct); currentChallengeCallback = null; }
    container.innerHTML = `
        <div class="exercise-score"><span class="score-emoji">${emoji}</span>
            <h3>You remembered ${score} out of ${correctWords.length}!</h3><p>${msg}</p>
            <p style="font-size:0.9rem;color:var(--text-light)">Words were: ${correctWords.join(', ')}</p>
            <p style="font-size:0.85rem;color:var(--text-light)">Response time: ${Math.round(responseTime / 1000)}s</p>
            ${diffMsg}
            <button class="btn btn-primary" onclick="startExercise('word-recall')" style="margin-top:16px;">Try Again</button>
            <button class="btn btn-outline" onclick="backToExerciseMenu()" style="margin-top:8px;">Back to Games</button>
        </div>`;
}

// -- Story Recall (Adaptive) --
function startStoryRecall(container, config, difficulty) {
    const stories = STORIES_GRADED[config.storyType];
    const story = stories[Math.floor(Math.random() * stories.length)];
    let timeLeft = config.readTime;
    container.innerHTML = `
        <div class="exercise-header">
            <h3>Story Recall</h3>
            ${diffBadgeHTML(config.label, difficulty)}
            <p>Read this story carefully</p>
            <div class="exercise-timer" id="ex-timer">⏱ ${timeLeft}s</div>
        </div>
        <div class="story-text">${story.text}</div>`;
    container._story = story;
    exerciseTimer = setInterval(() => {
        timeLeft--;
        const el = document.getElementById('ex-timer');
        if (el) el.textContent = `⏱ ${timeLeft}s`;
        if (timeLeft <= 0) { clearInterval(exerciseTimer); showStoryQuestions(container, story); }
    }, 1000);
}
function showStoryQuestions(container, story) {
    exerciseStartTime = Date.now();
    container._story = story; container._answers = {};
    container.innerHTML = `
        <div class="exercise-header"><h3>Story Recall</h3><p>Answer these questions about the story</p></div>
        <div id="story-questions">
            ${story.questions.map((q, qi) => `
                <div class="question-card" id="q-card-${qi}"><p>${qi + 1}. ${q.q}</p>
                    <div class="options-list">${q.options.map((opt, oi) => `<button class="option-btn" onclick="selectStoryAnswer(${qi},${oi})">${opt}</button>`).join('')}</div>
                </div>`).join('')}
        </div>
        <button class="btn btn-primary btn-full" onclick="checkStoryRecall()" style="margin-top:16px;">Check Answers</button>`;
}


function selectStoryAnswer(qi, oi) {
    const container = document.getElementById('exercise-container');
    container._answers = container._answers || {};
    container._answers[qi] = oi;
    const card = document.getElementById(`q-card-${qi}`);
    card.querySelectorAll('.option-btn').forEach((btn, i) => btn.classList.toggle('selected', i === oi));
}
async function checkStoryRecall() {
    const responseTime = Date.now() - (exerciseStartTime || Date.now());
    const container = document.getElementById('exercise-container');
    const story = container._story; const answers = container._answers || {};
    let score = 0; const mistakes = [];
    story.questions.forEach((q, qi) => {
        const card = document.getElementById(`q-card-${qi}`);
        const btns = card.querySelectorAll('.option-btn');
        btns.forEach((btn, i) => { btn.disabled = true; btn.classList.remove('selected'); if (i === q.answer) btn.classList.add('correct'); if (answers[qi] === i && i !== q.answer) btn.classList.add('wrong'); });
        if (answers[qi] === q.answer) score++; else mistakes.push(q.q);
    });
    const patientId = getPatientId();
    let updatedPerf = null;
    if (patientId) updatedPerf = await CognitiveTracker.recordSession(patientId, 'story-recall', { score, total: story.questions.length, responseTimeMs: responseTime, mistakes });
    const pct = Math.round((score / story.questions.length) * 100);
    const emoji = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good' : 'Keep trying';
    const msg = pct >= 80 ? 'Perfect recall!' : pct >= 50 ? 'Almost there!' : 'Keep reading & practising!';
    const nextLabel = updatedPerf ? CognitiveTracker.getConfig('story-recall', updatedPerf.currentDifficulty).label : '';
    const diffMsg = updatedPerf ? `<p class="next-level-hint">Next session: ${nextLabel} level</p>` : '';
    if (currentChallengeCallback) { currentChallengeCallback(pct); currentChallengeCallback = null; }
    container.querySelector('.btn-primary.btn-full')?.remove();
    const scoreDiv = document.createElement('div'); scoreDiv.className = 'exercise-score'; scoreDiv.style.marginTop = '24px';
    scoreDiv.innerHTML = `<span class="score-emoji">${emoji}</span><h3>${score} out of ${story.questions.length} correct!</h3><p>${msg}</p>
        <p style="font-size:0.85rem;color:var(--text-light)">Response time: ${Math.round(responseTime / 1000)}s</p>${diffMsg}
        <button class="btn btn-primary" onclick="startExercise('story-recall')" style="margin-top:16px;">Try Another Story</button>
        <button class="btn btn-outline" onclick="backToExerciseMenu()" style="margin-top:8px;">Back to Games</button>`;
    container.appendChild(scoreDiv);
}

// -- Name-Face Match (Adaptive) --
function startNameFaceMatch(container, config, difficulty) {
    const shuffled = [...FACE_POOL].sort(() => Math.random() - 0.5);
    const faces = shuffled.slice(0, config.faceCount);
    let timeLeft = config.viewTime;
    container.innerHTML = `
        <div class="exercise-header">
            <h3>Name-Face Match</h3>
            ${diffBadgeHTML(config.label, difficulty)}
            <p>Remember these ${config.faceCount} people!</p>
            <div class="exercise-timer" id="ex-timer">⏱ ${timeLeft}s</div>
        </div>
        <div class="face-grid">
            ${faces.map(f => `<div class="face-card"><div class="face-avatar" style="background:${f.color}">${f.name[0]}</div><span class="face-name">${f.name}</span></div>`).join('')}
        </div>`;
    container._faces = faces;
    exerciseTimer = setInterval(() => {
        timeLeft--;
        const el = document.getElementById('ex-timer');
        if (el) el.textContent = `⏱ ${timeLeft}s`;
        if (timeLeft <= 0) { clearInterval(exerciseTimer); showFaceMatchInput(container, faces); }
    }, 1000);
}
function showFaceMatchInput(container, faces) {
    exerciseStartTime = Date.now();
    const shuffled = [...faces].sort(() => Math.random() - 0.5);
    container._shuffled = shuffled;
    container.innerHTML = `
        <div class="exercise-header"><h3>Name-Face Match</h3><p>Select the correct name for each person</p></div>
        <div class="face-grid">
            ${shuffled.map((f, i) => `<div class="face-card" id="face-${i}"><div class="face-avatar" style="background:${f.color}">${f.name[0]}</div>
                <select id="face-select-${i}"><option value="">Select name...</option>${faces.map(of => `<option value="${of.name}">${of.name}</option>`).join('')}</select></div>`).join('')}
        </div><button class="btn btn-primary btn-full" onclick="checkFaceMatch()" style="margin-top:16px;">Check Answers</button>`;
}
async function checkFaceMatch() {
    const responseTime = Date.now() - (exerciseStartTime || Date.now());
    const container = document.getElementById('exercise-container');
    const shuffled = container._shuffled;
    let score = 0; const mistakes = [];
    shuffled.forEach((f, i) => {
        const selected = document.getElementById(`face-select-${i}`).value;
        const card = document.getElementById(`face-${i}`);
        if (selected === f.name) { score++; card.style.borderColor = 'var(--success)'; card.style.background = 'var(--success-light)'; }
        else { card.style.borderColor = 'var(--sos)'; card.style.background = '#FEE2E2'; mistakes.push(f.name); }
        const label = document.createElement('div'); label.className = 'face-name'; label.style.marginTop = '8px';
        label.style.color = selected === f.name ? 'var(--success)' : 'var(--sos)';
        label.textContent = selected === f.name ? '✓ Correct!' : `✗ ${f.name}`; card.appendChild(label);
    });
    const patientId = getPatientId();
    let updatedPerf = null;
    if (patientId) updatedPerf = await CognitiveTracker.recordSession(patientId, 'name-face', { score, total: shuffled.length, responseTimeMs: responseTime, mistakes });
    const pct = Math.round((score / shuffled.length) * 100);
    const emoji = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good' : 'Keep trying';
    const msg = pct >= 80 ? 'Perfect match!' : pct >= 50 ? 'Good effort!' : 'Try again!';
    const nextLabel = updatedPerf ? CognitiveTracker.getConfig('name-face', updatedPerf.currentDifficulty).label : '';
    const diffMsg = updatedPerf ? `<p class="next-level-hint">Next session: ${nextLabel} level</p>` : '';
    if (currentChallengeCallback) { currentChallengeCallback(pct); currentChallengeCallback = null; }
    container.querySelector('.btn-primary.btn-full')?.remove();
    const scoreDiv = document.createElement('div'); scoreDiv.className = 'exercise-score'; scoreDiv.style.marginTop = '24px';
    scoreDiv.innerHTML = `<span class="score-emoji">${emoji}</span><h3>${score} out of ${shuffled.length} correct!</h3><p>${msg}</p>
        <p style="font-size:0.85rem;color:var(--text-light)">Response time: ${Math.round(responseTime / 1000)}s</p>${diffMsg}
        <button class="btn btn-primary" onclick="startExercise('name-face')" style="margin-top:16px;">Try Again</button>
        <button class="btn btn-outline" onclick="backToExerciseMenu()" style="margin-top:8px;">Back to Games</button>`;
    container.appendChild(scoreDiv);
}

// -- Performance Dashboard --
async function renderExerciseStats() {
    const patientId = getPatientId();
    if (!patientId) return;
    const summary = await CognitiveTracker.getSummary(patientId);
    const div = document.getElementById('exercise-performance-summary');
    if (!div) return;
    if (summary.every(s => s.totalSessions === 0)) { div.innerHTML = ''; return; }
    const trendIcons = { improving: '▲', declining: '▼', stable: '—' };
    const trendColors = { improving: 'var(--success)', declining: 'var(--sos)', stable: 'var(--accent)' };
    const names = { 'word-recall': 'Words', 'story-recall': 'Stories', 'name-face': 'Faces', 'pattern-recall': 'Patterns', 'sequence-sort': 'Sequences', 'speed-match': 'Speed' };
    div.innerHTML = `<div class="performance-card"><h3>Your Cognitive Progress</h3><div class="perf-stats-grid">
        ${summary.filter(s => s.totalSessions > 0).map(s => `<div class="perf-stat-item">
            <span class="perf-stat-label">${names[s.type] || s.type}</span>
            <span class="perf-stat-level" style="color:${trendColors[s.trend]}">${s.label}</span>
            <span class="perf-stat-trend">${trendIcons[s.trend]} ${s.trend}</span>
            <span class="perf-stat-score">Avg: ${s.avgScore}% · ${s.totalSessions} plays</span>
        </div>`).join('')}</div></div>`;
    for (const type of ['word-recall', 'story-recall', 'name-face', 'pattern-recall', 'sequence-sort', 'speed-match']) {
        const card = document.getElementById(`ex-card-${type}`);
        if (!card) continue;
        const perf = await CognitiveTracker.getPerformance(patientId, type);
        const config = CognitiveTracker.getConfig(type, perf.currentDifficulty);
        const old = card.querySelector('.card-difficulty-badge'); if (old) old.remove();
        if (perf.sessions.length > 0) {
            const badge = document.createElement('span'); badge.className = 'card-difficulty-badge';
            badge.textContent = config.label; card.appendChild(badge);
        }
    }
}

// ==================== PATTERN RECALL ====================
const SEQUENCE_DATA = [
    { title: 'Days of the Week', items: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
    { title: 'Months', items: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] },
    { title: 'Morning Routine', items: ['Wake up', 'Brush teeth', 'Take bath', 'Get dressed', 'Eat breakfast', 'Take medicine', 'Go for walk'] },
    { title: 'Making Tea', items: ['Boil water', 'Add tea leaves', 'Add sugar', 'Add milk', 'Let it brew', 'Strain into cup', 'Serve hot'] },
    { title: 'Numbers', items: ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'] },
];

const SPEED_SYMBOLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

function startPatternRecall(container, config, difficulty) {
    const size = config.gridSize;
    const total = size * size;
    const indices = [];
    while (indices.length < config.patternCount) {
        const r = Math.floor(Math.random() * total);
        if (!indices.includes(r)) indices.push(r);
    }
    let timeLeft = config.viewTime;
    container.innerHTML = `
        <div class="exercise-header">
            <h3>Pattern Recall</h3>
            ${diffBadgeHTML(config.label, difficulty)}
            <p>Memorize the highlighted cells!</p>
            <div class="exercise-timer" id="ex-timer">⏱ ${timeLeft}s</div>
        </div>
        <div class="pattern-grid" style="grid-template-columns:repeat(${size},1fr)">
            ${Array.from({ length: total }, (_, i) =>
        `<div class="pattern-cell ${indices.includes(i) ? 'active' : ''}"></div>`
    ).join('')}
        </div>`;
    container._patternData = { size, indices, config };
    exerciseTimer = setInterval(() => {
        timeLeft--;
        const el = document.getElementById('ex-timer');
        if (el) el.textContent = `⏱ ${timeLeft}s`;
        if (timeLeft <= 0) { clearInterval(exerciseTimer); showPatternRecallInput(container); }
    }, 1000);
}

function showPatternRecallInput(container) {
    exerciseStartTime = Date.now();
    const { size, indices, config } = container._patternData;
    const total = size * size;
    container.innerHTML = `
        <div class="exercise-header"><h3>Pattern Recall</h3><p>Tap the cells that were highlighted</p></div>
        <div class="pattern-grid" style="grid-template-columns:repeat(${size},1fr)">
            ${Array.from({ length: total }, (_, i) =>
        `<div class="pattern-cell selectable" data-idx="${i}" onclick="togglePatternCell(this)"></div>`
    ).join('')}
        </div>
        <button class="btn btn-primary btn-full" onclick="checkPatternRecall()" style="margin-top:16px;">Check Pattern</button>`;
    container._patternData.indices = indices;
}

function togglePatternCell(cell) {
    cell.classList.toggle('selected');
}

async function checkPatternRecall() {
    const responseTime = Date.now() - (exerciseStartTime || Date.now());
    const container = document.getElementById('exercise-container');
    const { indices } = container._patternData;
    const selected = [...container.querySelectorAll('.pattern-cell.selected')].map(c => parseInt(c.dataset.idx));
    let correct = 0;
    indices.forEach(idx => { if (selected.includes(idx)) correct++; });
    const falsePositives = selected.filter(s => !indices.includes(s)).length;
    const score = Math.max(0, correct - falsePositives);
    const total = indices.length;
    const patientId = getPatientId();
    let updatedPerf = null;
    if (patientId) updatedPerf = await CognitiveTracker.recordSession(patientId, 'pattern-recall', { score, total, responseTimeMs: responseTime, mistakes: [] });
    const pct = Math.round((score / total) * 100);
    const emoji = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good' : 'Keep trying';
    const msg = pct >= 80 ? 'Amazing visual memory!' : pct >= 50 ? 'Good effort!' : 'Keep practising!';
    const nextLabel = updatedPerf ? CognitiveTracker.getConfig('pattern-recall', updatedPerf.currentDifficulty)?.label || '' : '';
    const diffMsg = updatedPerf ? `<p class="next-level-hint">Next session: ${nextLabel} level</p>` : '';

    if (currentChallengeCallback) {
        currentChallengeCallback(pct);
        currentChallengeCallback = null;
    }

    container.innerHTML = `
        <div class="exercise-score"><span class="score-emoji">${emoji}</span>
            <h3>${correct} of ${total} cells correct!</h3><p>${msg}</p>
            <p style="font-size:0.85rem;color:var(--text-light)">Response time: ${Math.round(responseTime / 1000)}s</p>
            ${diffMsg}
            <button class="btn btn-primary" onclick="startExercise('pattern-recall')" style="margin-top:16px;">Try Again</button>
            <button class="btn btn-outline" onclick="backToExerciseMenu()" style="margin-top:8px;">Back to Games</button>
        </div>`;
}

// ==================== SEQUENCE SORT ====================
function startSequenceSort(container, config, difficulty) {
    const seqData = SEQUENCE_DATA[Math.floor(Math.random() * SEQUENCE_DATA.length)];
    const items = seqData.items.slice(0, config.itemCount);
    const shuffled = [...items].sort(() => Math.random() - 0.5);
    exerciseStartTime = Date.now();
    container._seqData = { correctOrder: items, remaining: [...shuffled], placed: [] };
    renderSequenceSort(container, config, difficulty, seqData.title);
}

function renderSequenceSort(container, config, difficulty, title) {
    const { remaining, placed } = container._seqData;
    container.innerHTML = `
        <div class="exercise-header">
            <h3>Sequence Sort</h3>
            ${diffBadgeHTML(config.label, difficulty)}
            <p>Arrange "${title}" in the correct order</p>
        </div>
        <div class="sequence-placed">
            ${placed.length === 0 ? '<p style="color:var(--text-light);text-align:center;margin:0;">Tap items below in the correct order</p>' :
            placed.map((item, i) => `<div class="sequence-placed-item"><span class="seq-number">${i + 1}</span> ${item}</div>`).join('')}
        </div>
        ${remaining.length > 0 ? `
            <div class="sequence-choices">
                ${remaining.map(item => `<button class="sequence-btn" onclick="pickSequenceItem('${item.replace(/'/g, "\\'")}')">${item}</button>`).join('')}
            </div>` :
            `<button class="btn btn-primary btn-full" onclick="checkSequenceSort()" style="margin-top:16px;">Check Order</button>`
        }
        ${placed.length > 0 ? '<button class="btn btn-outline btn-sm" onclick="undoSequenceItem()" style="margin-top:12px;">↩ Undo Last</button>' : ''}`;
}

function pickSequenceItem(item) {
    const container = document.getElementById('exercise-container');
    const data = container._seqData;
    data.placed.push(item);
    data.remaining = data.remaining.filter(r => r !== item);
    const config = CognitiveTracker.getConfig('sequence-sort', 1);
    renderSequenceSort(container, config, 1, '');
}

function undoSequenceItem() {
    const container = document.getElementById('exercise-container');
    const data = container._seqData;
    if (data.placed.length > 0) {
        const item = data.placed.pop();
        data.remaining.push(item);
        const config = CognitiveTracker.getConfig('sequence-sort', 1);
        renderSequenceSort(container, config, 1, '');
    }
}

async function checkSequenceSort() {
    const responseTime = Date.now() - (exerciseStartTime || Date.now());
    const container = document.getElementById('exercise-container');
    const { correctOrder, placed } = container._seqData;
    let score = 0;
    const mistakes = [];
    placed.forEach((item, i) => {
        if (item === correctOrder[i]) score++;
        else mistakes.push({ placed: item, expected: correctOrder[i] });
    });
    const total = correctOrder.length;
    const patientId = getPatientId();
    let updatedPerf = null;
    if (patientId) updatedPerf = await CognitiveTracker.recordSession(patientId, 'sequence-sort', { score, total, responseTimeMs: responseTime, mistakes });
    const pct = Math.round((score / total) * 100);
    const emoji = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good' : 'Keep trying';
    const msg = pct >= 80 ? 'Perfect order!' : pct >= 50 ? 'Almost there!' : 'Keep practising!';
    const nextLabel = updatedPerf ? CognitiveTracker.getConfig('sequence-sort', updatedPerf.currentDifficulty)?.label || '' : '';
    const diffMsg = updatedPerf ? `<p class="next-level-hint">Next session: ${nextLabel} level</p>` : '';

    if (currentChallengeCallback) {
        currentChallengeCallback(pct);
        currentChallengeCallback = null;
    }

    container.innerHTML = `
        <div class="exercise-score"><span class="score-emoji">${emoji}</span>
            <h3>${score} of ${total} in correct position!</h3><p>${msg}</p>
            <p style="font-size:0.9rem;color:var(--text-light)">Correct order: ${correctOrder.join(' → ')}</p>
            <p style="font-size:0.85rem;color:var(--text-light)">Response time: ${Math.round(responseTime / 1000)}s</p>
            ${diffMsg}
            <button class="btn btn-primary" onclick="startExercise('sequence-sort')" style="margin-top:16px;">Try Again</button>
            <button class="btn btn-outline" onclick="backToExerciseMenu()" style="margin-top:8px;">Back to Games</button>
        </div>`;
}

// ==================== SPEED MATCH ====================
function startSpeedMatch(container, config, difficulty) {
    exerciseStartTime = Date.now();
    const rounds = [];
    for (let i = 0; i < config.rounds; i++) {
        const sym1 = SPEED_SYMBOLS[Math.floor(Math.random() * SPEED_SYMBOLS.length)];
        const isSame = Math.random() > 0.5;
        const sym2 = isSame ? sym1 : SPEED_SYMBOLS.filter(s => s !== sym1)[Math.floor(Math.random() * (SPEED_SYMBOLS.length - 1))];
        rounds.push({ sym1, sym2, isSame });
    }
    container._speedData = { rounds, current: 0, score: 0, config, difficulty };
    renderSpeedRound(container);
}

function renderSpeedRound(container) {
    const data = container._speedData;
    if (data.current >= data.rounds.length) {
        finishSpeedMatch(container);
        return;
    }
    const round = data.rounds[data.current];
    const progress = Math.round((data.current / data.rounds.length) * 100);
    container.innerHTML = `
        <div class="exercise-header">
            <h3>Speed Match</h3>
            ${diffBadgeHTML(data.config.label, data.difficulty)}
            <p>Round ${data.current + 1} of ${data.rounds.length}</p>
        </div>
        <div class="speed-progress-bar"><div class="speed-progress-fill" style="width:${progress}%"></div></div>
        <div class="speed-display">
            <div class="speed-symbol">${round.sym1}</div>
            <span class="speed-vs">vs</span>
            <div class="speed-symbol">${round.sym2}</div>
        </div>
        <div class="speed-buttons">
            <button class="speed-btn speed-same" onclick="answerSpeedMatch(true)">✓ Same</button>
            <button class="speed-btn speed-diff" onclick="answerSpeedMatch(false)">✗ Different</button>
        </div>`;
}

function answerSpeedMatch(answeredSame) {
    const container = document.getElementById('exercise-container');
    const data = container._speedData;
    const round = data.rounds[data.current];
    if ((answeredSame && round.isSame) || (!answeredSame && !round.isSame)) data.score++;
    data.current++;
    renderSpeedRound(container);
}

async function finishSpeedMatch(container) {
    const responseTime = Date.now() - (exerciseStartTime || Date.now());
    const data = container._speedData;
    const { score, rounds } = data;
    const total = rounds.length;
    const patientId = getPatientId();
    let updatedPerf = null;
    if (patientId) updatedPerf = await CognitiveTracker.recordSession(patientId, 'speed-match', { score, total, responseTimeMs: responseTime, mistakes: [] });
    const pct = Math.round((score / total) * 100);
    const emoji = pct >= 80 ? 'Excellent!' : pct >= 50 ? 'Good' : 'Keep trying';
    const msg = pct >= 80 ? 'Lightning fast!' : pct >= 50 ? 'Quick thinking!' : 'Keep at it!';
    const nextLabel = updatedPerf ? CognitiveTracker.getConfig('speed-match', updatedPerf.currentDifficulty)?.label || '' : '';
    const diffMsg = updatedPerf ? `<p class="next-level-hint">Next session: ${nextLabel} level</p>` : '';

    if (currentChallengeCallback) {
        currentChallengeCallback(pct);
        currentChallengeCallback = null;
    }

    container.innerHTML = `
        <div class="exercise-score"><span class="score-emoji">${emoji}</span>
            <h3>${score} of ${total} correct!</h3><p>${msg}</p>
            <p style="font-size:0.85rem;color:var(--text-light)">Time: ${Math.round(responseTime / 1000)}s · ${(responseTime / total / 1000).toFixed(1)}s per round</p>
            ${diffMsg}
            <button class="btn btn-primary" onclick="startExercise('speed-match')" style="margin-top:16px;">Try Again</button>
            <button class="btn btn-outline" onclick="backToExerciseMenu()" style="margin-top:8px;">Back to Games</button>
        </div>`;
}

// ==================== DAILY CHALLENGES ====================
let currentChallengeCallback = null;

// Also add challenge callback to existing games
const _origCheckWordRecall = checkWordRecall;
const _origCheckStoryRecall = checkStoryRecall;
const _origCheckFaceMatch = checkFaceMatch;

async function renderDailyChallenges() {
    const container = document.getElementById('daily-challenges-container');
    const patientId = getPatientId();
    if (!patientId) { container.innerHTML = '<p class="empty-state">Please log in first.</p>'; return; }

    container.innerHTML = '<div style="text-align:center;padding:3rem"><div class="loading-spinner"></div><p>Loading your challenges...</p></div>';

    try {
        const res = await API.get(`/api/challenges/${patientId}/today`);
        const data = res.challenge;
        const progressPct = Math.round((data.completed / data.total) * 100);
        const circumference = 2 * Math.PI * 54;
        const offset = circumference - (progressPct / 100) * circumference;

        const gameMeta = {
            'word-recall': { icon: 'Aa', title: 'Word Recall' },
            'story-recall': { icon: '¶', title: 'Story Recall' },
            'name-face': { icon: 'ID', title: 'Name-Face Match' },
            'pattern-recall': { icon: '▦', title: 'Pattern Recall' },
            'sequence-sort': { icon: '#', title: 'Sequence Sort' },
            'speed-match': { icon: '⇋', title: 'Speed Match' },
        };

        container.innerHTML = `
            <div class="challenge-hub">
                <div class="challenge-top-row">
                    <div class="progress-ring-container">
                        <svg class="progress-ring" viewBox="0 0 120 120">
                            <circle class="progress-ring-bg" cx="60" cy="60" r="54" />
                            <circle class="progress-ring-fill" cx="60" cy="60" r="54"
                                stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" />
                        </svg>
                        <div class="progress-ring-text">
                            <span class="progress-count">${data.completed}/${data.total}</span>
                            <span class="progress-label">Done</span>
                        </div>
                    </div>
                    <div class="streak-container">
                        <div class="streak-badge">
                            <span class="streak-fire">★</span>
                            <span class="streak-num">${data.streak}</span>
                        </div>
                        <span class="streak-label">Day Streak</span>
                    </div>
                </div>

                <p class="challenge-desc">
                    These challenges are <strong>personalized</strong> for you based on your game scores. Focus on these to strengthen your weaker areas!
                </p>

                <div class="challenge-list">
                    ${data.challenges.map((ch, i) => {
            const meta = gameMeta[ch.exerciseType] || { icon: '—', title: ch.exerciseType };
            return `<div class="challenge-card ${ch.completed ? 'completed' : ''}">
                            <div class="challenge-card-left">
                                <span class="challenge-icon">${meta.icon}</span>
                                <div class="challenge-info">
                                    <h4>${meta.title}</h4>
                                    <span class="challenge-diff">${ch.difficulty}</span>
                                </div>
                            </div>
                            <div class="challenge-card-right">
                                ${ch.completed ?
                    `<div class="challenge-done-badge"><span>✓</span><span class="done-score">${ch.score}%</span></div>` :
                    `<button class="btn btn-sm btn-primary" onclick="playChallenge(${i}, '${ch.exerciseType}')">Play</button>`
                }
                            </div>
                        </div>`;
        }).join('')}
                </div>

                ${data.completed >= data.total ? `
                    <div class="challenge-celebration">
                        <div class="celebration-emoji"></div>
                        <h3>All Challenges Complete!</h3>
                        <p>Amazing work! Come back tomorrow for new challenges.</p>
                    </div>` : ''}
            </div>`;
    } catch (err) {
        console.error('Daily challenges error:', err);
        container.innerHTML = '<p class="empty-state">Could not load daily challenges. Try again later.</p>';
    }
}

async function playChallenge(challengeIndex, exerciseType) {
    const patientId = getPatientId();
    // Show the exercise section with the challenge game
    showPatientSection('exercises');
    document.getElementById('exercise-menu').classList.add('hidden');
    document.getElementById('exercise-container').classList.remove('hidden');

    // Set up callback for when game completes
    currentChallengeCallback = async (score) => {
        try {
            await API.post(`/api/challenges/${patientId}/complete`, { challengeIndex, score });
        } catch (err) { console.error('Challenge complete error:', err); }
    };

    // Start the game
    startExercise(exerciseType);
}

// Patch existing check functions to call challenge callback
const origCheckWordRecallFn = window.checkWordRecall;

// ==================== SOS ====================
async function triggerSOS() {
    try {
        await API.post('/api/sos');
        document.getElementById('sos-modal').classList.remove('hidden');
        if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 200]);
    } catch (err) { console.error('SOS error:', err); }
}

function closeSOSModal() {
    document.getElementById('sos-modal').classList.add('hidden');
}

// ==================== CAREGIVER DASHBOARD ====================
function initCaregiverDashboard(user) {
    const firstName = user.name.split(' ')[0];
    document.getElementById('caregiver-welcome').textContent = `Welcome back, ${firstName}`;

    if (!user.linkedPatientId) {
        document.getElementById('link-patient-modal').classList.remove('hidden');
        document.getElementById('linked-patient-badge').textContent = 'No patient linked';
    } else {
        document.getElementById('link-patient-modal').classList.add('hidden');
        document.getElementById('linked-patient-badge').textContent = `Patient: ${user.linkedPatientId}`;
        checkSOSAlerts(user.linkedPatientId);
        populateCaregiverHome(user);
    }

    // Set date
    const now = new Date();
    const dateEl = document.getElementById('cg-header-date');
    if (dateEl) dateEl.textContent = now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

    showCaregiverSection('home');
}

async function populateCaregiverHome(user) {
    const pid = user.linkedPatientId;
    if (!pid) return;

    try {
        // Fetch patient info for subtitle
        const patientData = await API.get(`/api/users/${pid}`).catch(() => null);
        const pName = patientData?.user?.name?.split(' ')[0] || pid;
        const subtitleEl = document.getElementById('cg-subtitle');
        if (subtitleEl) subtitleEl.textContent = `Caregiver dashboard · ${pName}'s care overview`;

        // Update feature card descriptions with patient name
        document.querySelectorAll('.cg-feature-card p').forEach(p => {
            p.textContent = p.textContent.replace(/Akash/g, pName);
        });

        // Fetch tasks
        const tasksData = await API.get(`/api/tasks/${pid}`).catch(() => ({ tasks: [] }));
        const tasks = tasksData.tasks || [];
        const todayTasks = tasks.filter(t => t.date === new Date().toISOString().split('T')[0]);
        const completedTasks = todayTasks.filter(t => t.status === 'completed');
        const pendingTasks = todayTasks.filter(t => t.status !== 'completed');

        // Stats: Tasks
        const statTasks = document.getElementById('cg-stat-tasks');
        const statTasksTotal = document.getElementById('cg-stat-tasks-total');
        if (statTasks) statTasks.textContent = completedTasks.length;
        if (statTasksTotal) statTasksTotal.textContent = ` / ${todayTasks.length}`;

        // Badge: Tasks pending
        const tasksBadge = document.getElementById('cg-fc-tasks-badge');
        if (tasksBadge) {
            if (pendingTasks.length > 0) {
                tasksBadge.textContent = `${pendingTasks.length} pending`;
            } else {
                tasksBadge.textContent = 'All done';
                tasksBadge.className = 'cg-fc-badge cg-badge-green';
            }
        }
        const tasksMeta = document.getElementById('cg-fc-tasks-meta');
        if (tasksMeta) tasksMeta.textContent = `${todayTasks.length} tasks today`;

        // Alert banner
        const alertText = document.getElementById('cg-alert-text');
        if (alertText) {
            let msg = `${pName} has ${pendingTasks.length} incomplete reminder${pendingTasks.length !== 1 ? 's' : ''} today`;
            alertText.textContent = msg + '.';
        }

        // Fetch relatives
        const relData = await API.get(`/api/relatives/${pid}`).catch(() => ({ relatives: [] }));
        const membersBadge = document.getElementById('cg-fc-members-badge');
        if (membersBadge) membersBadge.textContent = `${relData.relatives.length} members`;

        // Fetch cognitive summary for streak
        const cogData = await API.get(`/api/cognitive/summary/${pid}`).catch(() => null);
        if (cogData) {
            const streak = document.getElementById('cg-stat-streak');
            if (streak && cogData.totalSessions) streak.textContent = cogData.totalSessions;
        }

        // Fetch CVI data
        const cviData = await API.get(`/api/cvi/${pid}`).catch(() => ({ sessions: [] }));
        const sessions = cviData.sessions || [];
        if (sessions.length > 0) {
            const latest = sessions[0];
            const statCvi = document.getElementById('cg-stat-cvi');
            if (statCvi) statCvi.textContent = latest.cviScore;

            // Trend
            const trendEl = document.getElementById('cg-stat-cvi-trend');
            if (trendEl && sessions.length >= 2) {
                const diff = latest.cviScore - sessions[1].cviScore;
                if (diff > 0) {
                    trendEl.textContent = `▲ ${diff} pts`;
                    trendEl.className = 'cg-stat-trend cg-trend-green';
                } else if (diff < 0) {
                    trendEl.textContent = `▼ ${Math.abs(diff)} pts`;
                    trendEl.className = 'cg-stat-trend cg-trend-red';
                } else {
                    trendEl.textContent = 'No change';
                    trendEl.className = 'cg-stat-trend cg-trend-neutral';
                }
            }

            // CVI badge
            const cviBadge = document.getElementById('cg-fc-cvi-badge');
            if (cviBadge) {
                if (sessions.length >= 3 && latest.cviScore < sessions[2].cviScore - 5) {
                    cviBadge.textContent = '▼ Slight dip';
                }
            }
            const cviMeta = document.getElementById('cg-fc-cvi-meta');
            if (cviMeta) cviMeta.textContent = `Score: ${latest.cviScore} / 100`;
        }

        // QR ID
        const qrId = document.getElementById('cg-fc-qr-id');
        if (qrId) qrId.textContent = pid;

        // Last active
        const activeEl = document.getElementById('cg-stat-active');
        if (activeEl) activeEl.textContent = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

        // Reports
        const reportsData = await API.get(`/api/reports/${pid}`).catch(() => ({ reports: [] }));
        const reports = reportsData.reports || [];
        const reportsMeta = document.getElementById('cg-fc-reports-meta');
        if (reportsMeta) reportsMeta.textContent = `${reports.length} reports this month`;
        const reportsBadge = document.getElementById('cg-fc-reports-badge');
        if (reportsBadge && reports.length > 0) reportsBadge.textContent = 'New';

    } catch(e) { console.error('populateCaregiverHome:', e); }
}

async function linkPatient() {
    const input = document.getElementById('link-patient-input').value.trim().toUpperCase();
    if (!input) {
        showToast('Warning', 'Missing ID', 'Please enter a patient ID.', 'reminder');
        return;
    }

    try {
        const data = await API.put('/api/users/link-patient', { patientId: input });
        API.saveSession(data.user);

        document.getElementById('link-patient-modal').classList.add('hidden');
        document.getElementById('linked-patient-badge').textContent = `Patient: ${data.patient.name}`;
        showToast('Success', 'Connected!', `Linked to patient ${data.patient.name}.`, 'success');
    } catch (err) {
        showToast('Error', 'Invalid ID', err.message || 'No patient found with this ID.', 'sos');
    }
}

function showCaregiverSection(section) {
    const sections = ['home', 'qr-generator', 'relatives', 'tasks', 'reports', 'cvi-trends', 'patient-overview'];
    sections.forEach(s => {
        const el = document.getElementById(s === 'home' ? 'caregiver-home' : `caregiver-${s}`);
        if (el) el.classList.toggle('hidden', s !== section);
    });

    const session = API.getSession();
    if (!session || !session.linkedPatientId) return;

    if (section === 'qr-generator') generateCaregiverQR(session);
    if (section === 'relatives') renderRelatives(session.linkedPatientId);
    if (section === 'tasks') renderCaregiverTasks(session.linkedPatientId);
    if (section === 'reports') renderReports(session.linkedPatientId);
    if (section === 'cvi-trends') loadCVITrends(session.linkedPatientId);
    if (section === 'patient-overview') renderPatientOverview(session.linkedPatientId);
}

async function renderPatientOverview(patientId) {
    const container = document.getElementById('patient-overview-container');
    if (!container) return;

    try {
        // Fetch all data in parallel
        const [tasksRes, cogRes, cviRes, vjRes, relRes] = await Promise.all([
            API.get(`/api/tasks/${patientId}`).catch(() => ({ tasks: [] })),
            API.get(`/api/cognitive/summary/${patientId}`).catch(() => ({})),
            API.get(`/api/cvi/${patientId}`).catch(() => ({ sessions: [] })),
            API.get(`/api/voice-memories/${patientId}`).catch(() => ({ memories: [] })),
            API.get(`/api/relatives/${patientId}`).catch(() => ({ relatives: [] })),
        ]);

        const tasks = tasksRes.tasks || [];
        const today = new Date().toISOString().split('T')[0];
        const todayTasks = tasks.filter(t => t.date === today);
        const completedToday = todayTasks.filter(t => t.status === 'completed').length;
        const sessions = cviRes.sessions || [];
        const memories = vjRes.memories || [];
        const relatives = relRes.relatives || [];

        const latestCVI = sessions.length > 0 ? sessions[0].cviScore : '--';
        const totalGames = cogRes.totalSessions || 0;

        container.innerHTML = `
            <div class="cg-stats-row" style="margin-top:12px">
                <div class="cg-stat-card">
                    <span class="cg-stat-label">TASKS TODAY</span>
                    <div class="cg-stat-value"><strong>${completedToday}</strong><span class="cg-stat-unit"> / ${todayTasks.length}</span></div>
                    <span class="cg-stat-trend cg-trend-neutral">${todayTasks.length - completedToday} pending</span>
                </div>
                <div class="cg-stat-card">
                    <span class="cg-stat-label">CVI SCORE</span>
                    <div class="cg-stat-value"><strong>${latestCVI}</strong><span class="cg-stat-unit"> / 100</span></div>
                    <span class="cg-stat-trend cg-trend-neutral">${sessions.length} sessions total</span>
                </div>
                <div class="cg-stat-card">
                    <span class="cg-stat-label">MIND GAMES</span>
                    <div class="cg-stat-value"><strong>${totalGames}</strong></div>
                    <span class="cg-stat-trend cg-trend-green">sessions played</span>
                </div>
                <div class="cg-stat-card">
                    <span class="cg-stat-label">MY PEOPLE</span>
                    <div class="cg-stat-value"><strong>${relatives.length}</strong></div>
                    <span class="cg-stat-trend cg-trend-neutral">relatives added</span>
                </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px">
                <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:18px">
                    <h3 style="font-size:1rem;font-weight:800;margin-bottom:12px">📋 Today's Tasks</h3>
                    ${todayTasks.length > 0 ? todayTasks.map(t => `
                        <div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)">
                            <span style="font-size:1.1rem">${t.status === 'completed' ? '✅' : '⬜'}</span>
                            <div>
                                <strong style="font-size:0.88rem">${escapeHtml(t.title)}</strong>
                                <p style="font-size:0.78rem;color:var(--text-light)">${t.time}</p>
                            </div>
                        </div>
                    `).join('') : '<p style="color:var(--text-light);font-size:0.88rem">No tasks for today.</p>'}
                </div>
                <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:18px">
                    <h3 style="font-size:1rem;font-weight:800;margin-bottom:12px">🎙️ Recent Voice Journals</h3>
                    ${memories.slice(0, 4).map(m => `
                        <div style="padding:8px 0;border-bottom:1px solid var(--border)">
                            <strong style="font-size:0.82rem">${m.date}</strong>
                            <p style="font-size:0.82rem;color:var(--text-secondary);margin-top:2px">${escapeHtml((m.raw_text || m.rawText || '').substring(0, 80))}${(m.raw_text || m.rawText || '').length > 80 ? '...' : ''}</p>
                        </div>
                    `).join('') || '<p style="color:var(--text-light);font-size:0.88rem">No voice journals yet.</p>'}
                </div>
            </div>
        `;
    } catch(e) {
        console.error('renderPatientOverview:', e);
        container.innerHTML = '<p style="text-align:center;color:var(--text-light);padding:2rem">Could not load patient data.</p>';
    }
}

// ==================== QR CODE GENERATOR ====================
function generateCaregiverQR(user) {
    const container = document.getElementById('caregiver-qr-display');
    container.innerHTML = '';

    const data = JSON.stringify({
        type: 'anchor-caregiver',
        photoUrl: user.photoUrl,
        name: user.name,
        relation: user.relation || 'Caregiver',
        age: user.age || '',
        phone: user.phone || ''
    });

    // We use Error Correction Level H to ensure it's still readable if we composite an image inside later
    new QRCode(container, {
        text: data,
        width: 200,
        height: 200,
        colorDark: '#2D3748',
        colorLight: '#FFFFFF',
        correctLevel: QRCode.CorrectLevel.H
    });

    // Wait a brief moment for the QR canvas to render, then draw the photo inside it via canvas if present
    if (user.photoUrl) {
        setTimeout(() => {
            const canvas = container.querySelector('canvas');
            if (!canvas) return; // Fallback if no canvas

            const ctx = canvas.getContext('2d');
            const img = new Image();
            img.crossOrigin = 'Anonymous';
            img.onload = () => {
                // Calculate size and position (place in center, approx 25% of QR area)
                const s = canvas.width * 0.25;
                const x = (canvas.width - s) / 2;
                const y = (canvas.height - s) / 2;

                // Draw a white background square with padding
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(x - 5, y - 5, s + 10, s + 10);

                // Draw the profile photo on top
                ctx.drawImage(img, x, y, s, s);
            };
            img.src = "http://localhost:3000" + user.photoUrl;
        }, 100);
    }

    document.getElementById('caregiver-qr-name').textContent = user.name;
    document.getElementById('caregiver-qr-relation').textContent = user.relation || 'Caregiver';
}

function downloadQR(containerId) {
    const container = document.getElementById(containerId);
    const canvas = container.querySelector('canvas');
    const img = container.querySelector('img');
    const src = canvas ? canvas.toDataURL('image/png') : img?.src;

    if (src) {
        const a = document.createElement('a');
        a.href = src;
        a.download = 'anchor-qr-code.png';
        a.click();
    }
}

// ==================== MANAGE RELATIVES ====================
async function addRelative(e) {
    e.preventDefault();
    const session = API.getSession();
    if (!session || !session.linkedPatientId) {
        showToast('Warning', 'No Patient', 'Link a patient first.', 'reminder');
        return;
    }

    const name = document.getElementById('rel-name').value.trim();
    const relation = document.getElementById('rel-relation').value.trim();
    const age = document.getElementById('rel-age').value;
    const phone = document.getElementById('rel-phone').value.trim();

    try {
        await API.post('/api/relatives', { patientId: session.linkedPatientId, name, relation, age, phone });
        e.target.reset();
        await renderRelatives(session.linkedPatientId);
        showToast('Success', 'Relative Added!', `${name} has been added with a QR code.`, 'success');
    } catch (err) { showToast('Error', 'Error', err.message, 'sos'); }
}

async function renderRelatives(patientId) {
    const container = document.getElementById('relatives-list');
    try {
        const data = await API.get(`/api/relatives/${patientId}`);
        const relatives = data.relatives;

        if (!relatives.length) {
            container.innerHTML = '<p class="empty-state">No relatives added yet.</p>';
            return;
        }

        container.innerHTML = relatives.map(r => {
            const sourceBadge = getSourceBadge(r.source);
            return `
            <div class="relation-card">
                <div class="relation-avatar" style="background: linear-gradient(135deg, ${stringToColor(r.name)}, ${stringToColor(r.name + 'x')})">
                    ${r.name[0].toUpperCase()}
                </div>
                <h3>${escapeHtml(r.name)} ${sourceBadge}</h3>
                <div class="relation-details">
                    <p><strong>Relation:</strong> ${escapeHtml(r.relation)}</p>
                    <p><strong>Age:</strong> ${r.age}</p>
                    <p><strong>Phone:</strong> ${r.phone}</p>
                </div>
                <div class="memory-management">
                    <h4>Shared Memories</h4>
                    <div class="memory-input-row">
                        <input type="text" id="mem-input-${r.id}" placeholder="e.g. We visited the temple together...">
                        <button class="btn btn-sm btn-primary" onclick="addMemory('${r.id}')">+ Add</button>
                    </div>
                    <div id="mem-list-${r.id}">
                        ${(r.memories || []).map(m => `
                            <span class="memory-tag">
                                • ${escapeHtml(m.text)}
                                <button class="delete-memory" onclick="deleteMemory('${m.id}', '${patientId}')">✕</button>
                            </span>
                        `).join('') || '<span style="font-size:0.82rem;color:var(--text-light)">No memories yet</span>'}
                    </div>
                </div>
                <div class="relation-qr" id="qr-${r.id}"></div>
                <div class="relation-actions">
                    <button class="btn btn-sm btn-outline" onclick="downloadQR('qr-${r.id}')">⬇️ Save QR</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteRelative('${r.id}')">×</button>
                </div>
            </div>
        `}).join('');

        // Generate QR codes for each relative (including memories)
        relatives.forEach(r => {
            const qrContainer = document.getElementById(`qr-${r.id}`);
            if (qrContainer && !qrContainer.querySelector('canvas') && !qrContainer.querySelector('img')) {
                const memories = (r.memories || []).map(m => m.text);
                const qrData = JSON.stringify({ type: 'anchor-relative', name: r.name, relation: r.relation, age: r.age, phone: r.phone, memories });
                new QRCode(qrContainer, { text: qrData, width: 140, height: 140, colorDark: '#2D3748', colorLight: '#FFFFFF', correctLevel: QRCode.CorrectLevel.M });
            }
        });
    } catch (err) { console.error('renderRelatives:', err); }
}

async function deleteRelative(relId) {
    const session = API.getSession();
    if (!session || !session.linkedPatientId) return;
    try {
        await API.del(`/api/relatives/${relId}`);
        await renderRelatives(session.linkedPatientId);
        showToast('Done', 'Removed', 'Relative has been removed.', 'reminder');
    } catch (err) { console.error('deleteRelative:', err); }
}

async function addMemory(relativeId) {
    const input = document.getElementById(`mem-input-${relativeId}`);
    if (!input) return;
    const text = input.value.trim();
    if (!text) {
        showToast('Warning', 'Empty Memory', 'Please write a memory to add.', 'reminder');
        return;
    }

    try {
        await API.post('/api/memories', { relativeId, text });
        input.value = '';
        const session = API.getSession();
        if (session && session.linkedPatientId) {
            await renderRelatives(session.linkedPatientId);
        }
        showToast('Success', 'Memory Added!', 'This memory will appear when the patient scans the QR.', 'success');
    } catch (err) {
        showToast('Error', 'Error', err.message, 'sos');
    }
}

async function deleteMemory(memoryId, patientId) {
    try {
        await API.del(`/api/memories/${memoryId}`);
        await renderRelatives(patientId);
    } catch (err) { console.error('deleteMemory:', err); }
}

// ==================== MANAGE TASKS ====================
async function addTask(e) {
    e.preventDefault();
    const session = API.getSession();
    if (!session || !session.linkedPatientId) {
        showToast('Warning', 'No Patient', 'Link a patient first.', 'reminder');
        return;
    }

    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-desc').value.trim();
    const date = document.getElementById('task-date').value;
    const time = document.getElementById('task-time').value;

    try {
        await API.post('/api/tasks', { patientId: session.linkedPatientId, title, description, date, time });
        e.target.reset();
        await renderCaregiverTasks(session.linkedPatientId);
        showToast('Success', 'Task Added!', `"${title}" scheduled for ${date}.`, 'success');
    } catch (err) { showToast('Error', 'Error', err.message, 'sos'); }
}



async function renderCaregiverTasks(patientId) {
    const container = document.getElementById('caregiver-tasks-list');
    try {
        const data = await API.get(`/api/tasks/${patientId}`);
        const tasks = data.tasks;

        if (!tasks.length) {
            container.innerHTML = '<p class="empty-state">No tasks added yet.</p>';
            return;
        }

        const sorted = [...tasks].sort((a, b) => {
            const da = new Date(a.date + 'T' + a.time);
            const ddb = new Date(b.date + 'T' + b.time);
            return da - ddb;
        });

        container.innerHTML = sorted.map(t => taskCardHTML(t, false)).join('');
    } catch (err) { console.error('renderCaregiverTasks:', err); }
}

async function deleteTask(taskId) {
    const session = API.getSession();
    if (!session || !session.linkedPatientId) return;
    try {
        await API.del(`/api/tasks/${taskId}`);
        await renderCaregiverTasks(session.linkedPatientId);
        showToast('Done', 'Deleted', 'Task has been removed.', 'reminder');
    } catch (err) { console.error('deleteTask:', err); }
}

// ==================== REPORTS ====================
async function addReport(e) {
    e.preventDefault();
    const session = API.getSession();
    if (!session || !session.linkedPatientId) {
        showToast('Warning', 'No Patient', 'Link a patient first.', 'reminder');
        return;
    }

    const date = document.getElementById('report-date').value;
    const category = document.getElementById('report-category').value;
    const notes = document.getElementById('report-notes').value.trim();

    try {
        await API.post('/api/reports', { patientId: session.linkedPatientId, date, category, notes });
        e.target.reset();
        await renderReports(session.linkedPatientId);
        showToast('Success', 'Report Saved!', 'Patient report has been recorded.', 'success');
    } catch (err) { showToast('Error', 'Error', err.message, 'sos'); }
}

async function renderReports(patientId) {
    const container = document.getElementById('reports-list');
    try {
        const data = await API.get(`/api/reports/${patientId}`);
        const reports = data.reports;

        if (!reports.length) {
            container.innerHTML = '<p class="empty-state">No reports yet.</p>';
            return;
        }

        container.innerHTML = reports.map(r => {
            const dateStr = new Date(r.date + 'T00:00').toLocaleDateString('en-IN', {
                year: 'numeric', month: 'short', day: 'numeric'
            });
            return `
                <div class="report-card ${r.category}">
                    <div class="report-header">
                        <span class="report-category ${r.category}">${r.category}</span>
                        <span class="report-date">${dateStr}</span>
                    </div>
                    <div class="report-notes">${escapeHtml(r.notes)}</div>
                    <div class="report-actions">
                        <button class="task-action-btn delete" onclick="deleteReport('${r.id}')">Delete</button>
                    </div>
                </div>
            `;
        }).join('');
    } catch (err) { console.error('renderReports:', err); }
}

async function deleteReport(reportId) {
    const session = API.getSession();
    if (!session || !session.linkedPatientId) return;
    try {
        await API.del(`/api/reports/${reportId}`);
        await renderReports(session.linkedPatientId);
    } catch (err) { console.error('deleteReport:', err); }
}

// ==================== SOS ALERTS (CAREGIVER) ====================
async function checkSOSAlerts(patientId) {
    try {
        const data = await API.get(`/api/sos/${patientId}`);
        const unseen = data.alerts.filter(a => !a.seen);
        const banner = document.getElementById('sos-alert-banner');
        if (unseen.length > 0) {
            banner.classList.remove('hidden');
            const latest = unseen[0];
            const time = new Date(latest.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
            document.getElementById('sos-banner-text').textContent =
                `ALERT: Emergency alert from ${latest.patientName} at ${time}!`;
        } else {
            banner.classList.add('hidden');
        }
    } catch (err) { console.error('checkSOSAlerts:', err); }
}

async function dismissSOSBanner() {
    const session = API.getSession();
    if (!session || !session.linkedPatientId) return;
    try {
        await API.put(`/api/sos/${session.linkedPatientId}/dismiss`);
        document.getElementById('sos-alert-banner').classList.add('hidden');
    } catch (err) { console.error('dismissSOSBanner:', err); }
}

// ==================== NOTIFICATION SYSTEM ====================
let reminderInterval = null;

function startReminderCheck(patientId) {
    stopReminderCheck();
    reminderInterval = setInterval(() => {
        checkReminders(patientId);
    }, 30000); // Check every 30 seconds
    checkReminders(patientId); // Check immediately
}

function stopReminderCheck() {
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
    }
}

async function checkReminders(patientId) {
    try {
        const data = await API.get(`/api/tasks/${patientId}`);
        const tasks = data.tasks;
        const now = new Date();
        const today = now.toISOString().split('T')[0];
        const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');

        for (const task of tasks) {
            if (task.status === 'done' || task.notified) continue;
            if (task.date === today && task.time === currentTime) {
                await API.put(`/api/tasks/${task.id}/notify`);
                showToast('Alert', 'Reminder!', `Time to: ${task.title}`, 'reminder');
                if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
            }
        }
    } catch (err) { console.error('checkReminders:', err); }
}

// ==================== TOAST SYSTEM ====================
function showToast(icon, title, message, type = '') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icon}</span>
        <div class="toast-body">
            <div class="toast-title">${title}</div>
            <div class="toast-msg">${message}</div>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">✕</button>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.4s ease forwards';
        setTimeout(() => toast.remove(), 400);
    }, 5000);
}

// ==================== UTILITIES ====================
function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function stringToColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = hash % 360;
    return `hsl(${Math.abs(h)}, 65%, 55%)`;
}

function getSourceBadge(source) {
    if (source === 'qr') return '<span class="source-badge source-qr">QR Scan</span>';
    if (source === 'voice-journal') return '<span class="source-badge source-voice">Voice</span>';
    return '<span class="source-badge source-manual">Manual</span>';
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', async () => {
    const token = API.getToken();
    if (token) {
        try {
            const data = await API.get('/api/auth/me');
            API.saveSession(data.user);
            loadDashboard(data.user);
        } catch {
            API.clearSession();
            showPage('auth-page');
        }
    } else {
        showPage('auth-page');
    }

    // Set default date for task & report forms
    const today = new Date().toISOString().split('T')[0];
    const taskDateInput = document.getElementById('task-date');
    const reportDateInput = document.getElementById('report-date');
    if (taskDateInput) taskDateInput.value = today;
    if (reportDateInput) reportDateInput.value = today;

    // Periodic SOS check for caregivers
    setInterval(() => {
        const s = API.getSession();
        if (s && s.role === 'caregiver' && s.linkedPatientId) {
            checkSOSAlerts(s.linkedPatientId);
        }
    }, 10000);
});

// ==================== VOICE JOURNAL ====================

let vjRecognition = null;
let vjIsRecording = false;
let vjTranscript = '';
let vjTimerInterval = null;
let vjSeconds = 0;
let vjSearchTimeout = null;
let vjMediaRecorder = null;
let vjAudioChunks = [];
let vjAudioBlob = null;
let vjCurrentAudio = null; // Currently playing audio element

function initVoiceJournal() {
    // Check browser support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        const warn = document.getElementById('vj-browser-warning');
        if (warn) warn.classList.remove('hidden');
    }
    // Load timeline
    loadVoiceTimeline();
    // Reset recording state
    resetRecordingUI();
}

function toggleVoiceRecording() {
    if (vjIsRecording) {
        stopVoiceRecording();
    } else {
        startVoiceRecording();
    }
}

async function startVoiceRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        showToast('Voice recording is not supported in this browser. Please use Chrome or Edge.', 'error');
        return;
    }

    // Request microphone access for MediaRecorder (actual audio capture)
    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
        showToast('Could not access microphone. Please allow microphone access.', 'error');
        return;
    }

    // Start MediaRecorder to capture actual audio
    vjAudioChunks = [];
    vjAudioBlob = null;
    try {
        vjMediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
    } catch (e) {
        vjMediaRecorder = new MediaRecorder(stream);
    }

    vjMediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) vjAudioChunks.push(event.data);
    };

    vjMediaRecorder.onstop = () => {
        vjAudioBlob = new Blob(vjAudioChunks, { type: vjMediaRecorder.mimeType || 'audio/webm' });
        // Stop all tracks to release mic
        stream.getTracks().forEach(t => t.stop());
    };

    vjMediaRecorder.start(1000); // Collect data every second

    // Start SpeechRecognition simultaneously for transcription
    vjRecognition = new SpeechRecognition();
    vjRecognition.continuous = true;
    vjRecognition.interimResults = true;
    vjRecognition.lang = 'en-US';
    vjTranscript = '';

    vjRecognition.onresult = (event) => {
        let interim = '';
        let final = '';
        for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
                final += event.results[i][0].transcript;
            } else {
                interim += event.results[i][0].transcript;
            }
        }
        vjTranscript = final;
        const statusEl = document.getElementById('vj-status');
        if (statusEl) {
            statusEl.textContent = interim ? `...${interim}` : (final ? 'Listening...' : 'Speak now...');
        }
    };

    vjRecognition.onerror = (event) => {
        if (event.error === 'no-speech') return;
        console.error('Speech recognition error:', event.error);
    };

    vjRecognition.onend = () => {
        if (vjIsRecording) {
            try { vjRecognition.start(); } catch(e) {}
        }
    };

    try {
        vjRecognition.start();
    } catch(e) {
        console.error('Could not start speech recognition:', e);
    }

    vjIsRecording = true;

    // Update UI
    const micBtn = document.getElementById('vj-mic-btn');
    const pulse = document.getElementById('vj-pulse');
    const hint = document.getElementById('vj-hint');
    const timer = document.getElementById('vj-timer');
    const status = document.getElementById('vj-status');
    const preview = document.getElementById('vj-transcript-preview');

    if (micBtn) micBtn.classList.add('recording');
    if (pulse) pulse.classList.add('active');
    if (hint) hint.textContent = 'Recording... Tap microphone to stop';
    if (timer) { timer.classList.remove('hidden'); timer.textContent = '00:00'; }
    if (status) status.textContent = 'Speak now...';
    if (preview) preview.classList.add('hidden');

    // Start timer
    vjSeconds = 0;
    vjTimerInterval = setInterval(() => {
        vjSeconds++;
        const mins = String(Math.floor(vjSeconds / 60)).padStart(2, '0');
        const secs = String(vjSeconds % 60).padStart(2, '0');
        if (timer) timer.textContent = `${mins}:${secs}`;

        // Auto-stop at 2 minutes
        if (vjSeconds >= 120) {
            stopVoiceRecording();
        }
    }, 1000);
}

function stopVoiceRecording() {
    vjIsRecording = false;

    // Stop speech recognition
    if (vjRecognition) {
        vjRecognition.onend = null;
        try { vjRecognition.stop(); } catch(e) {}
    }

    // Stop MediaRecorder
    if (vjMediaRecorder && vjMediaRecorder.state !== 'inactive') {
        vjMediaRecorder.stop();
    }

    // Clear timer
    if (vjTimerInterval) {
        clearInterval(vjTimerInterval);
        vjTimerInterval = null;
    }

    // Update UI
    const micBtn = document.getElementById('vj-mic-btn');
    const pulse = document.getElementById('vj-pulse');
    const hint = document.getElementById('vj-hint');
    const status = document.getElementById('vj-status');
    const preview = document.getElementById('vj-transcript-preview');
    const transcriptText = document.getElementById('vj-transcript-text');

    if (micBtn) micBtn.classList.remove('recording');
    if (pulse) pulse.classList.remove('active');
    if (hint) hint.textContent = 'Tap the microphone to start recording your memory';
    if (status) status.textContent = '';

    // Show transcript preview (wait for MediaRecorder.onstop to create the blob)
    setTimeout(() => {
        if (vjTranscript.trim()) {
            if (transcriptText) transcriptText.textContent = vjTranscript;
            if (preview) preview.classList.remove('hidden');
        } else if (vjAudioBlob || vjAudioChunks.length > 0) {
            // Audio was captured but no transcript — still allow save
            if (!vjAudioBlob && vjAudioChunks.length > 0) {
                vjAudioBlob = new Blob(vjAudioChunks, { type: 'audio/webm' });
            }
            if (transcriptText) transcriptText.textContent = '(Voice recorded — transcript unavailable)';
            if (preview) preview.classList.remove('hidden');
            vjTranscript = '(Voice recording)';
        } else {
            showToast('No speech detected. Please try again.', 'warning');
        }
    }, 800);
}

function resetRecordingUI() {
    vjIsRecording = false;
    vjTranscript = '';
    vjAudioBlob = null;
    vjAudioChunks = [];
    const micBtn = document.getElementById('vj-mic-btn');
    const pulse = document.getElementById('vj-pulse');
    const timer = document.getElementById('vj-timer');
    const preview = document.getElementById('vj-transcript-preview');
    const status = document.getElementById('vj-status');
    const hint = document.getElementById('vj-hint');

    if (micBtn) micBtn.classList.remove('recording');
    if (pulse) pulse.classList.remove('active');
    if (timer) timer.classList.add('hidden');
    if (preview) preview.classList.add('hidden');
    if (status) status.textContent = '';
    if (hint) hint.textContent = 'Tap the microphone to start recording your memory';
}

async function saveVoiceMemory() {
    if (!vjTranscript.trim() && !vjAudioBlob) {
        showToast('Nothing to save', 'warning');
        return;
    }
    const session = API.getSession();
    if (!session) return;

    const patientId = session.role === 'patient' ? session.id : session.linked_patient_id;

    try {
        // Use FormData to send both text and audio file
        const formData = new FormData();
        formData.append('patientId', patientId);
        formData.append('rawText', vjTranscript || '(Voice recording)');
        if (vjAudioBlob) {
            formData.append('audio', vjAudioBlob, 'recording.webm');
        }

        const resp = await fetch('/api/voice-memories/save', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${API.getToken()}` },
            body: formData,
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Failed to save');

        showToast('Memory saved!', 'success');

        // Notify if people were auto-added
        if (data.memory.addedPeople && data.memory.addedPeople.length > 0) {
            const names = data.memory.addedPeople.map(p => `${p.name} (${p.relation})`).join(', ');
            setTimeout(() => showToast(`Auto-added to My People: ${names}`, 'success'), 1500);
        }

        // Show extracted tags briefly
        const extractedDiv = document.getElementById('vj-extracted');
        const tagsDiv = document.getElementById('vj-extracted-tags');
        if (extractedDiv && tagsDiv && data.memory) {
            let tagsHtml = '';
            if (data.memory.people && data.memory.people.length > 0) {
                data.memory.people.forEach(p => { tagsHtml += `<span class="vj-tag vj-tag-person">• ${p}</span>`; });
            }
            if (data.memory.emotion) {
                data.memory.emotion.split(', ').forEach(e => { tagsHtml += `<span class="vj-tag vj-tag-emotion">${getEmotionEmoji(e)} ${e}</span>`; });
            }
            if (data.memory.activity) {
                tagsHtml += `<span class="vj-tag vj-tag-activity">• ${data.memory.activity}</span>`;
            }
            if (tagsHtml) {
                tagsDiv.innerHTML = tagsHtml;
                extractedDiv.classList.remove('hidden');
            }
        }

        // Reload timeline after a brief delay
        setTimeout(() => {
            resetRecordingUI();
            loadVoiceTimeline();
        }, 1500);
    } catch (e) {
        showToast(e.message, 'error');
    }
}

function discardVoiceMemory() {
    vjTranscript = '';
    vjAudioBlob = null;
    vjAudioChunks = [];
    resetRecordingUI();
    showToast('Recording discarded', 'info');
}

async function loadVoiceTimeline() {
    const session = API.getSession();
    if (!session) return;

    const patientId = session.role === 'patient' ? session.id : session.linked_patient_id;

    try {
        const resp = await fetch(`/api/voice-memories/${patientId}`, {
            headers: { 'Authorization': `Bearer ${API.getToken()}` }
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error);

        renderVoiceTimeline(data.memories || []);
    } catch (e) {
        console.error('Failed to load voice timeline:', e);
    }
}

function renderVoiceTimeline(memories) {
    const timeline = document.getElementById('vj-timeline');
    const emptyState = document.getElementById('vj-empty-state');

    if (!timeline) return;

    // Clear existing entries (keep empty state)
    timeline.querySelectorAll('.vj-entry').forEach(el => el.remove());

    if (!memories.length) {
        if (emptyState) emptyState.classList.remove('hidden');
        return;
    }
    if (emptyState) emptyState.classList.add('hidden');

    // Group by date
    const grouped = {};
    memories.forEach(m => {
        const dateKey = m.date;
        if (!grouped[dateKey]) grouped[dateKey] = [];
        grouped[dateKey].push(m);
    });

    // Render each date group
    for (const [date, entries] of Object.entries(grouped)) {
        const dateLabel = formatJournalDate(date);

        const dateHeader = document.createElement('div');
        dateHeader.className = 'vj-entry vj-date-header';
        dateHeader.innerHTML = `<span class="vj-date-dot"></span><span class="vj-date-label">${dateLabel}</span>`;
        timeline.appendChild(dateHeader);

        entries.forEach(entry => {
            const card = document.createElement('div');
            card.className = 'vj-entry vj-memory-card';

            let tagsHtml = '';
            if (entry.people && entry.people.length > 0) {
                entry.people.forEach(p => { tagsHtml += `<span class="vj-tag vj-tag-person">• ${p}</span>`; });
            }
            if (entry.emotion) {
                entry.emotion.split(', ').forEach(e => {
                    tagsHtml += `<span class="vj-tag vj-tag-emotion">${getEmotionEmoji(e.trim())} ${e.trim()}</span>`;
                });
            }
            if (entry.activity) {
                tagsHtml += `<span class="vj-tag vj-tag-activity">• ${entry.activity}</span>`;
            }

            // Play button: use original audio if available, fall back to TTS
            let playBtnHtml = '';
            if (entry.audioPath) {
                playBtnHtml = `<button class="vj-play-btn" onclick="playRecordedAudio('${entry.audioPath}', this)">Play Recording</button>`;
            } else {
                playBtnHtml = `<button class="vj-play-btn vj-play-tts" onclick="playMemoryTTS('${escapeHtml(entry.rawText).replace(/'/g, "\\'")}')">Play (TTS)</button>`;
            }

            card.innerHTML = `
                <div class="vj-card-body">
                    <p class="vj-card-text">"${escapeHtml(entry.rawText)}"</p>
                    ${tagsHtml ? `<div class="vj-tags">${tagsHtml}</div>` : ''}
                    <div class="vj-card-footer">
                        ${playBtnHtml}
                        <button class="vj-delete-btn" onclick="deleteVoiceMemory('${entry.id}')">×️</button>
                    </div>
                </div>
            `;
            timeline.appendChild(card);
        });
    }
}

function searchVoiceMemories() {
    // Debounce search
    if (vjSearchTimeout) clearTimeout(vjSearchTimeout);
    vjSearchTimeout = setTimeout(async () => {
        const query = document.getElementById('vj-search-input')?.value?.trim();
        const session = API.getSession();
        if (!session) return;

        const patientId = session.role === 'patient' ? session.id : session.linked_patient_id;

        if (!query) {
            loadVoiceTimeline();
            return;
        }

        try {
            const resp = await fetch(`/api/voice-memories/${patientId}/search?q=${encodeURIComponent(query)}`, {
                headers: { 'Authorization': `Bearer ${API.getToken()}` }
            });
            const data = await resp.json();
            renderVoiceTimeline(data.memories || []);
        } catch (e) {
            console.error('Search failed:', e);
        }
    }, 300);
}

// Play/pause/resume the original recorded audio file
function playRecordedAudio(audioPath, btn) {
    // If this button is already playing — pause it
    if (vjCurrentAudio && btn.classList.contains('playing')) {
        vjCurrentAudio.pause();
        btn.classList.remove('playing');
        btn.classList.add('paused');
        btn.textContent = '▶️ Resume';
        return;
    }

    // If this button is paused — resume it
    if (vjCurrentAudio && btn.classList.contains('paused')) {
        vjCurrentAudio.play();
        btn.classList.remove('paused');
        btn.classList.add('playing');
        btn.textContent = '⏸️ Pause';
        return;
    }

    // Stop any other currently playing audio
    if (vjCurrentAudio) {
        vjCurrentAudio.pause();
        vjCurrentAudio.currentTime = 0;
        document.querySelectorAll('.vj-play-btn.playing, .vj-play-btn.paused').forEach(b => {
            b.classList.remove('playing', 'paused');
            b.textContent = 'Play Recording';
        });
    }

    // Start new playback
    const audio = new Audio(audioPath);
    vjCurrentAudio = audio;

    btn.classList.add('playing');
    btn.textContent = '⏸️ Pause';

    audio.onended = () => {
        btn.classList.remove('playing', 'paused');
        btn.textContent = 'Play Recording';
        vjCurrentAudio = null;
    };

    audio.onerror = () => {
        btn.classList.remove('playing', 'paused');
        btn.textContent = 'Play Recording';
        showToast('Could not play audio file', 'error');
        vjCurrentAudio = null;
    };

    audio.play().catch(err => {
        btn.classList.remove('playing', 'paused');
        btn.textContent = 'Play Recording';
        showToast('Could not play audio: ' + err.message, 'error');
    });
}

// Fallback TTS for entries without recorded audio
function playMemoryTTS(text) {
    if (!window.speechSynthesis) {
        showToast('Text-to-speech is not supported in this browser', 'error');
        return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
    showToast('Playing via text-to-speech...', 'info');
}

async function deleteVoiceMemory(id) {
    if (!confirm('Delete this memory?')) return;

    const session = API.getSession();
    if (!session) return;

    try {
        const resp = await fetch(`/api/voice-memories/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${API.getToken()}` }
        });
        if (!resp.ok) throw new Error('Failed to delete');
        showToast('Memory deleted', 'info');
        loadVoiceTimeline();
    } catch (e) {
        showToast(e.message, 'error');
    }
}

function getEmotionEmoji(emotion) {
    const map = {
        happy: 'Happy', sad: 'Sad', anxious: 'Anxious', confused: 'Confused',
        angry: 'Angry', calm: 'Calm', tired: 'Tired', nostalgic: 'Nostalgic'
    };
    return map[emotion] || emotion;
}

function formatJournalDate(dateStr) {
    try {
        const d = new Date(dateStr + 'T00:00:00');
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        if (d.toDateString() === today.toDateString()) return 'Today';
        if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';

        return d.toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) {
        return dateStr;
    }
}

// ==================== CVI — COGNITIVE VOICE INDEX ====================

let cviRecognition = null;
let cviMediaRecorder = null;
let cviAudioChunks = [];
let cviAudioBlob = null;
let cviIsRecording = false;
let cviTranscript = '';
let cviTimerInterval = null;
let cviSeconds = 0;
let cviSessionData = null; // Holds analysis results before save
let cviChartInstance = null;

async function initCVICheckIn() {
    const session = API.getSession();
    if (!session) return;
    const patientId = session.id;

    // Check if today is already done
    try {
        const resp = await fetch(`/api/cvi/${patientId}/latest`, {
            headers: { 'Authorization': `Bearer ${API.getToken()}` }
        });
        const data = await resp.json();

        if (data.completed) {
            // Show completed state
            document.getElementById('cvi-session').classList.add('hidden');
            document.getElementById('cvi-completed').classList.remove('hidden');
            document.getElementById('cvi-score-value').textContent = data.session.cviScore;
            colorScoreRing('cvi-score-ring', data.session.cviScore);
            document.getElementById('cvi-score-desc').textContent = getCVILabel(data.session.cviScore);
        } else {
            // Show check-in UI
            document.getElementById('cvi-session').classList.remove('hidden');
            document.getElementById('cvi-completed').classList.add('hidden');
            document.getElementById('cvi-results').classList.add('hidden');
            document.getElementById('cvi-prompt-text').textContent = data.prompt;
            resetCVIRecordingUI();
        }
    } catch (e) {
        console.error('CVI init error:', e);
        document.getElementById('cvi-prompt-text').textContent = 'Please describe what you did today from morning till now.';
    }
}

function toggleCVIRecording() {
    if (cviIsRecording) stopCVIRecording();
    else startCVIRecording();
}

async function startCVIRecording() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        showToast('Voice recording not supported. Please use Chrome or Edge.', 'error');
        return;
    }

    // Get mic access
    let stream;
    try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
        showToast('Could not access microphone.', 'error');
        return;
    }

    // MediaRecorder
    cviAudioChunks = [];
    cviAudioBlob = null;
    try { cviMediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' }); }
    catch (e) { cviMediaRecorder = new MediaRecorder(stream); }

    cviMediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) cviAudioChunks.push(e.data); };
    cviMediaRecorder.onstop = () => {
        cviAudioBlob = new Blob(cviAudioChunks, { type: cviMediaRecorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach(t => t.stop());
    };
    cviMediaRecorder.start(1000);

    // Speech Recognition
    cviRecognition = new SpeechRecognition();
    cviRecognition.continuous = true;
    cviRecognition.interimResults = true;
    cviRecognition.lang = 'en-US';
    cviTranscript = '';

    cviRecognition.onresult = (event) => {
        let interim = '', final = '';
        for (let i = 0; i < event.results.length; i++) {
            if (event.results[i].isFinal) final += event.results[i][0].transcript;
            else interim += event.results[i][0].transcript;
        }
        cviTranscript = final;
        const st = document.getElementById('cvi-status');
        if (st) st.textContent = interim ? `...${interim}` : (final ? 'Listening...' : 'Speak now...');
    };
    cviRecognition.onerror = (e) => { if (e.error !== 'no-speech') console.error('CVI STT error:', e.error); };
    cviRecognition.onend = () => { if (cviIsRecording) try { cviRecognition.start(); } catch(e) {} };
    try { cviRecognition.start(); } catch(e) {}

    cviIsRecording = true;

    // UI
    document.getElementById('cvi-mic-btn')?.classList.add('recording');
    document.getElementById('cvi-pulse')?.classList.add('active');
    document.getElementById('cvi-hint').textContent = 'Recording... Tap to stop';
    const timer = document.getElementById('cvi-timer');
    if (timer) { timer.classList.remove('hidden'); timer.textContent = '00:00'; }
    document.getElementById('cvi-status').textContent = 'Speak now...';

    cviSeconds = 0;
    cviTimerInterval = setInterval(() => {
        cviSeconds++;
        const m = String(Math.floor(cviSeconds / 60)).padStart(2, '0');
        const s = String(cviSeconds % 60).padStart(2, '0');
        if (timer) timer.textContent = `${m}:${s}`;
        if (cviSeconds >= 120) stopCVIRecording(); // Auto-stop at 2 mins
    }, 1000);
}

function stopCVIRecording() {
    cviIsRecording = false;
    if (cviRecognition) { cviRecognition.onend = null; try { cviRecognition.stop(); } catch(e) {} }
    if (cviMediaRecorder && cviMediaRecorder.state !== 'inactive') cviMediaRecorder.stop();
    if (cviTimerInterval) { clearInterval(cviTimerInterval); cviTimerInterval = null; }

    document.getElementById('cvi-mic-btn')?.classList.remove('recording');
    document.getElementById('cvi-pulse')?.classList.remove('active');
    document.getElementById('cvi-hint').textContent = 'Processing your response...';
    document.getElementById('cvi-status').textContent = '';

    // Analyze after delay to let MediaRecorder finish
    setTimeout(() => {
        if (cviTranscript.trim().length < 10 && !cviAudioBlob && cviAudioChunks.length === 0) {
            showToast('Not enough speech detected. Please try again.', 'warning');
            resetCVIRecordingUI();
            return;
        }
        if (!cviTranscript.trim()) cviTranscript = '(Voice recording — transcript unavailable)';
        analyzeCVILocally();
    }, 800);
}

function analyzeCVILocally() {
    // Do a simple local preview (actual scoring is server-side)
    const text = cviTranscript;
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const wpm = Math.round(words.length / Math.max(cviSeconds / 60, 0.1));

    // Show results preview
    const featuresDiv = document.getElementById('cvi-features');
    featuresDiv.innerHTML = `
        <div class="cvi-feature-list">
            <div class="cvi-feature-item"><span>Words spoken</span><strong>${words.length}</strong></div>
            <div class="cvi-feature-item"><span>⏱️ Duration</span><strong>${cviSeconds}s</strong></div>
            <div class="cvi-feature-item"><span>Speech rate</span><strong>${wpm} WPM</strong></div>
            <div class="cvi-feature-item"><span>Sentences</span><strong>${text.split(/[.!?]+/).filter(s => s.trim().length > 3).length}</strong></div>
        </div>
        <p class="cvi-preview-note">Full analysis will be computed when you save.</p>
    `;

    document.getElementById('cvi-result-score').textContent = '...';
    document.getElementById('cvi-results').classList.remove('hidden');
    document.getElementById('cvi-hint').textContent = 'Review your results below';

    // Store for submit
    cviSessionData = { rawText: text, durationSeconds: cviSeconds };
}

async function submitCVISession() {
    if (!cviSessionData) return;
    const session = API.getSession();
    if (!session) return;

    const patientId = session.id;
    const prompt = document.getElementById('cvi-prompt-text')?.textContent || '';

    try {
        const formData = new FormData();
        formData.append('patientId', patientId);
        formData.append('rawText', cviSessionData.rawText);
        formData.append('durationSeconds', String(cviSessionData.durationSeconds));
        formData.append('prompt', prompt);
        if (cviAudioBlob) formData.append('audio', cviAudioBlob, 'cvi-recording.webm');

        const resp = await fetch('/api/cvi/save', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${API.getToken()}` },
            body: formData,
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Failed to save');

        const score = data.session.cviScore;

        // Show score with animation
        document.getElementById('cvi-result-score').textContent = score;
        colorScoreRing('cvi-result-ring', score);

        // Update features with full analysis
        const f = data.session.features;
        document.getElementById('cvi-features').innerHTML = `
            <div class="cvi-feature-list">
                <div class="cvi-feature-item"><span>Speech rate</span><strong>${f.speechRate} WPM</strong></div>
                <div class="cvi-feature-item"><span>Vocabulary</span><strong>${f.vocabScore}/100</strong></div>
                <div class="cvi-feature-item"><span>Sentences</span><strong>${f.sentenceScore}/100</strong></div>
                <div class="cvi-feature-item"><span>⏱️ Sequencing</span><strong>${f.sequenceScore}/100</strong></div>
                <div class="cvi-feature-item"><span>Repetition</span><strong>${f.repetitionScore}/100</strong></div>
                <div class="cvi-feature-item"><span>Fillers</span><strong>${f.fillerCount} found</strong></div>
                <div class="cvi-feature-item"><span>People</span><strong>${f.peopleCount}</strong></div>
                <div class="cvi-feature-item"><span>Emotions</span><strong>${f.emotionWordCount}</strong></div>
            </div>
        `;

        // Show warnings if any
        if (data.session.warnings && data.session.warnings.length > 0) {
            let warnHtml = '<div class="cvi-inline-warnings">';
            data.session.warnings.forEach(w => {
                warnHtml += `<div class="cvi-inline-warn">⚠️ ${w}</div>`;
            });
            warnHtml += '</div>';
            document.getElementById('cvi-features').innerHTML += warnHtml;
        }

        // Replace buttons with done state
        const actionsEl = document.querySelector('.cvi-actions');
        if (actionsEl) actionsEl.innerHTML = '<p class="cvi-saved-msg">✅ Saved successfully! Come back tomorrow.</p>';

        showToast(`CVI Score: ${score}/100`, 'success');
    } catch (e) {
        showToast(e.message, 'error');
    }
}

function retryCVISession() {
    cviSessionData = null;
    cviAudioBlob = null;
    cviAudioChunks = [];
    cviTranscript = '';
    document.getElementById('cvi-results').classList.add('hidden');
    resetCVIRecordingUI();
}

function resetCVIRecordingUI() {
    cviIsRecording = false;
    const micBtn = document.getElementById('cvi-mic-btn');
    const pulse = document.getElementById('cvi-pulse');
    const timer = document.getElementById('cvi-timer');
    const hint = document.getElementById('cvi-hint');
    const status = document.getElementById('cvi-status');
    if (micBtn) micBtn.classList.remove('recording');
    if (pulse) pulse.classList.remove('active');
    if (timer) timer.classList.add('hidden');
    if (hint) hint.textContent = 'Tap the microphone to begin';
    if (status) status.textContent = '';
}

function getCVILabel(score) {
    if (score >= 80) return 'Excellent — Strong cognitive patterns detected';
    if (score >= 60) return 'Good — Healthy speech and language';
    if (score >= 40) return 'Fair — Some areas may need attention';
    if (score >= 20) return 'Below average — Consider consulting your doctor';
    return 'Low — Please consult a healthcare professional';
}

function colorScoreRing(elId, score) {
    const el = document.getElementById(elId);
    if (!el) return;
    let color = '#EF4444'; // red
    if (score >= 80) color = '#10B981'; // green
    else if (score >= 60) color = '#6366F1'; // indigo
    else if (score >= 40) color = '#F59E0B'; // amber
    el.style.borderColor = color;
    el.querySelector('.cvi-score-value').style.color = color;
}

// ==================== CVI TRENDS (CAREGIVER) ====================

async function loadCVITrends(patientId) {
    try {
        // Load sessions + warnings in parallel
        const [sessResp, warnResp] = await Promise.all([
            fetch(`/api/cvi/${patientId}`, { headers: { 'Authorization': `Bearer ${API.getToken()}` } }),
            fetch(`/api/cvi/${patientId}/warnings`, { headers: { 'Authorization': `Bearer ${API.getToken()}` } }),
        ]);

        const sessData = await sessResp.json();
        const warnData = await warnResp.json();

        const sessions = sessData.sessions || [];
        renderCVIChart(sessions);
        renderCVIWarnings(warnData.warnings || []);
        renderCVIHistory(sessions.slice(0, 10));

    } catch (e) {
        console.error('CVI trends error:', e);
        document.getElementById('cvi-trend-note').textContent = 'Failed to load data.';
    }
}

function renderCVIChart(sessions) {
    const canvas = document.getElementById('cvi-chart');
    const note = document.getElementById('cvi-trend-note');
    if (!canvas) return;

    if (sessions.length === 0) {
        note.textContent = 'No CVI sessions recorded yet. The patient needs to complete daily check-ins.';
        return;
    }

    // Reverse for chronological order
    const sorted = [...sessions].reverse();
    const labels = sorted.map(s => {
        const d = new Date(s.date + 'T00:00:00');
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    const scores = sorted.map(s => s.cviScore);

    // Destroy old chart
    if (cviChartInstance) cviChartInstance.destroy();

    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.3)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.02)');

    cviChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                label: 'CVI Score',
                data: scores,
                borderColor: '#6366F1',
                backgroundColor: gradient,
                borderWidth: 3,
                fill: true,
                tension: 0.3,
                pointBackgroundColor: scores.map(s => s >= 60 ? '#10B981' : s >= 40 ? '#F59E0B' : '#EF4444'),
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                pointRadius: 5,
                pointHoverRadius: 7,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { min: 0, max: 100, ticks: { stepSize: 20 }, grid: { color: 'rgba(0,0,0,0.05)' } },
                x: { grid: { display: false } }
            },
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: '#1E293B',
                    titleColor: '#fff',
                    bodyColor: '#fff',
                    callbacks: {
                        label: (ctx) => `CVI: ${ctx.parsed.y}/100`
                    }
                }
            }
        }
    });

    const avg = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
    note.textContent = `${sessions.length} sessions recorded • Average CVI: ${avg}/100`;
}

function renderCVIWarnings(warnings) {
    const list = document.getElementById('cvi-warnings-list');
    if (!list) return;

    if (warnings.length === 0) {
        list.innerHTML = '<p class="cvi-no-warnings">✅ No concerns detected at this time. Keep up the daily check-ins!</p>';
        return;
    }

    const iconMap = {
        decline: '▼', fillers: '~', speed: '▽', vocab: 'V',
        sentences: 'S', sequence: 'T', recall: 'R'
    };

    list.innerHTML = warnings.map(w => `
        <div class="cvi-warning-item">
            <span class="cvi-warning-icon">${iconMap[w.type] || '⚠️'}</span>
            <span>${w.message}</span>
        </div>
    `).join('');
}

function renderCVIHistory(sessions) {
    const list = document.getElementById('cvi-history-list');
    if (!list) return;

    if (sessions.length === 0) {
        list.innerHTML = '<p style="color:var(--text-light);text-align:center;padding:20px;">No sessions yet.</p>';
        return;
    }

    list.innerHTML = sessions.map(s => {
        const d = new Date(s.date + 'T00:00:00');
        const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        const scoreColor = s.cviScore >= 60 ? '#10B981' : s.cviScore >= 40 ? '#F59E0B' : '#EF4444';
        const truncText = s.rawText.length > 80 ? s.rawText.substring(0, 80) + '...' : s.rawText;
        return `
            <div class="cvi-history-item">
                <div class="cvi-history-score" style="border-color:${scoreColor};color:${scoreColor}">${s.cviScore}</div>
                <div class="cvi-history-info">
                    <strong>${dateStr}</strong>
                    <p>${escapeHtml(truncText)}</p>
                </div>
            </div>
        `;
    }).join('');
}

