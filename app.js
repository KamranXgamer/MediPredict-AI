// --- CONFIGURATION ---
const API_KEY = "AIzaSyA41MOdaW36aV6eNg2W6smDlNgjp7JRCO8"; 
const URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

let historyData = JSON.parse(localStorage.getItem('medHistory_v3') || '[]');
let chartInstance = null;
let isLoginMode = true;

// --- AUTHENTICATION ---
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    document.getElementById('authTitle').innerText = isLoginMode ? "Welcome Back" : "Create Account";
    document.getElementById('authSubtitle').innerText = isLoginMode ? "Please login to access the system" : "Register to start using AI";
    document.getElementById('authBtn').innerText = isLoginMode ? "LOGIN" : "REGISTER";
    document.getElementById('toggleBtn').innerText = isLoginMode ? "Sign Up" : "Login";
    document.getElementById('toggleText').innerText = isLoginMode ? "New user?" : "Already have an account?";
}

function handleAuth() {
    const user = document.getElementById('username').value.trim();
    const pass = document.getElementById('password').value.trim();
    if (!user || !pass) return alert("Fill all fields.");

    let users = JSON.parse(localStorage.getItem('mediUsers') || '{}');

    if (isLoginMode) {
        if (users[user] && users[user] === pass) {
            enterDashboard(user);
        } else {
            alert("Invalid credentials.");
        }
    } else {
        if (users[user]) return alert("User exists.");
        users[user] = pass;
        localStorage.setItem('mediUsers', JSON.stringify(users));
        alert("Registered! Now Login.");
        toggleAuthMode();
    }
}

function enterDashboard(name) {
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('mainSection').classList.remove('hidden');
    document.getElementById('chatWrapper').classList.remove('hidden');
    document.getElementById('userDisplay').innerText = name;
    initChart();
    renderLogs();
}

// --- PREDICTION ENGINE ---
async function startAIPrediction() {
    const input = document.getElementById('symptomInput').value;
    const btn = document.getElementById('predictBtn');
    if(!input) return alert("Enter symptoms.");

    btn.innerText = "Analyzing...";
    btn.disabled = true;

    try {
        const response = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: `Predict disease from symptoms: ${input}. Format: Name | Score | 1-Sentence Reason.` }] }] })
        });
        const data = await response.json();
        const [name, score, reason] = data.candidates[0].content.parts[0].text.split('|');

        document.getElementById('predictionText').innerText = name.trim();
        document.getElementById('confidenceText').innerText = score.trim().replace('%','');
        document.getElementById('reasonText').innerText = reason.trim();
        document.getElementById('resultArea').classList.remove('hidden');

        saveData(name.trim(), parseInt(score));
    } catch (e) {
        alert("API Error.");
    } finally {
        btn.innerText = "PREDICT";
        btn.disabled = false;
    }
}

// --- CHAT & LOGS ---
function toggleChat() { document.getElementById('chatWindow').classList.toggle('hidden'); }

async function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if(!msg) return;
    
    const body = document.getElementById('chatBody');
    body.innerHTML += `<div class="chat-bubble-user">${msg}</div>`;
    input.value = "";

    try {
        const res = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: msg }] }] })
        });
        const d = await res.json();
        body.innerHTML += `<div class="chat-bubble-ai">${d.candidates[0].content.parts[0].text}</div>`;
    } catch(e) { body.innerHTML += `<div class="chat-bubble-ai text-red-500">Error.</div>`; }
    body.scrollTop = body.scrollHeight;
}

function saveData(disease, score) {
    historyData.push({ date: new Date().toLocaleDateString(), disease, score });
    localStorage.setItem('medHistory_v3', JSON.stringify(historyData));
    updateChart();
    renderLogs();
}

function initChart() {
    const ctx = document.getElementById('historyChart').getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: historyData.map(h => h.date),
            datasets: [{ label: 'Risk Score %', data: historyData.map(h => h.score), borderColor: '#2563eb', tension: 0.4, fill: true, backgroundColor: 'rgba(37, 99, 235, 0.05)' }]
        }
    });
}

function updateChart() {
    if(chartInstance) {
        chartInstance.data.labels = historyData.map(h => h.date);
        chartInstance.data.datasets[0].data = historyData.map(h => h.score);
        chartInstance.update();
    }
}

function renderLogs() {
    const log = document.getElementById('historyLog');
    log.innerHTML = historyData.slice(-4).reverse().map(h => `
        <div class="flex justify-between p-3 bg-slate-50 rounded-xl border">
            <span class="font-bold">${h.disease}</span>
            <span class="text-blue-600 font-black">${h.score}%</span>
        </div>
    `).join('');
}