// --- CONFIGURATION ---
const API_KEY = "AIzaSyBCv0na1JR3Z8CFlaYitYa58v8MYM5F_-Q"; 
const URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

let currentUser = null;
let currentDiagnosis = "None yet"; 
let historyData = [];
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
    const user = document.getElementById('username').value.trim().toLowerCase();
    const pass = document.getElementById('password').value.trim();
    if (!user || !pass) return alert("Fill all fields.");

    let users = JSON.parse(localStorage.getItem('mediUsers') || '{}');

    if (isLoginMode) {
        if (users[user] && users[user] === pass) {
            currentUser = user; // Store current user session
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
    document.getElementById('userDisplay').innerText = name.toUpperCase();
    
    // LOAD USER-SPECIFIC HISTORY
    historyData = JSON.parse(localStorage.getItem(`history_${currentUser}`) || '[]');
    
    initChart();
    renderLogs();
    
    // Clear old chat and welcome user
    document.getElementById('chatBody').innerHTML = "";
    addAIChatMessage(`Hello ${name}! I am ready to analyze your symptoms.`);
}

// --- SMART PREDICTION ENGINE ---
async function startAIPrediction() {
    const input = document.getElementById('symptomInput').value.trim();
    const btn = document.getElementById('predictBtn');
    if(!input) return alert("Please enter symptoms.");

    btn.innerText = "Analyzing Symptoms...";
    btn.disabled = true;

    // AI now decides the disease itself from a wide clinical range
    const prompt = `Act as a Medical Diagnostic Intelligence. 
    Symptoms: ${input}.
    Task: Identify the most likely condition. 
    Include minor issues (Acid Reflux, Constipation, Loose Motion, Cold) 
    and major issues (Diabetes, Heart Disease, Pneumonia).
    Format: Name | Score | 1-Sentence Clinical Reason.`;

    try {
        const response = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const data = await response.json();
        const responseText = data.candidates[0].content.parts[0].text;
        const [name, score, reason] = responseText.split('|');

        currentDiagnosis = name.trim(); // Update context for Chatbot

        document.getElementById('predictionText').innerText = name.trim();
        document.getElementById('confidenceText').innerText = score.trim().replace('%','');
        document.getElementById('reasonText').innerText = reason.trim();
        document.getElementById('resultArea').classList.remove('hidden');

        saveData(name.trim(), parseInt(score));
        addAIChatMessage(`My analysis suggests ${name.trim()}. You can ask me for more details about this.`);
    } catch (e) {
        alert("API Error. Please check your internet/key.");
    } finally {
        btn.innerText = "RUN DIAGNOSIS";
        btn.disabled = false;
    }
}

// --- DATA & DASHBOARD ---
function saveData(disease, score) {
    historyData.push({ date: new Date().toLocaleDateString(), disease, score });
    // Save to user-specific key
    localStorage.setItem(`history_${currentUser}`, JSON.stringify(historyData));
    updateChart();
    renderLogs();
}

function initChart() {
    if(chartInstance) chartInstance.destroy(); // Destroy previous user's chart
    const ctx = document.getElementById('historyChart').getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: historyData.map(h => h.date),
            datasets: [{ label: 'Risk Score %', data: historyData.map(h => h.score), borderColor: '#2563eb', tension: 0.4, fill: true, backgroundColor: 'rgba(37, 99, 235, 0.05)' }]
        },
        options: { responsive: true, maintainAspectRatio: false }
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
    if(historyData.length === 0) {
        log.innerHTML = `<p class="text-slate-400 text-xs italic text-center">No history for this account.</p>`;
        return;
    }
    log.innerHTML = historyData.slice(-4).reverse().map(h => `
        <div class="flex justify-between items-center p-3 bg-white rounded-xl border border-slate-100 mb-2">
            <div><p class="font-bold text-slate-800 text-xs uppercase">${h.disease}</p><p class="text-[10px] text-slate-400 font-bold uppercase">${h.date}</p></div>
            <span class="text-blue-600 font-black text-sm">${h.score}%</span>
        </div>
    `).join('');
}

// --- CONTEXTUAL CHATBOT ---
function toggleChat() { document.getElementById('chatWindow').classList.toggle('hidden'); }

async function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const msg = input.value.trim();
    if(!msg) return;
    
    const body = document.getElementById('chatBody');
    body.innerHTML += `<div class="chat-bubble-user" style="background:#2563eb; color:white; padding:10px; border-radius:10px; align-self:flex-end; margin-bottom:10px;">${msg}</div>`;
    input.value = "";
    body.scrollTop = body.scrollHeight;

    try {
        const res = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                contents: [{ 
                    parts: [{ text: `User is diagnosed with ${currentDiagnosis}. Answer briefly: ${msg}` }] 
                }] 
            })
        });
        const d = await res.json();
        const aiText = d.candidates[0].content.parts[0].text;
        body.innerHTML += `<div class="chat-bubble-ai" style="background:#f1f5f9; padding:10px; border-radius:10px; margin-bottom:10px;">${aiText}</div>`;
    } catch(e) { body.innerHTML += `<div class="chat-bubble-ai text-red-500">Connection error.</div>`; }
    body.scrollTop = body.scrollHeight;
}

function addAIChatMessage(msg) {
    const body = document.getElementById('chatBody');
    body.innerHTML += `<div class="chat-bubble-ai" style="background:#f1f5f9; padding:10px; border-radius:10px; margin-bottom:10px;">${msg}</div>`;
    body.scrollTop = body.scrollHeight;
}

// Support Enter key for chat
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('chatInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendChatMessage();
    });
});