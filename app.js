// CONFIGURATION
const API_KEY = "AIzaSyBldIBw5yuI2LxGFGDWuY4NqHsYiiR3Gpo"; 
const URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

let historyData = JSON.parse(localStorage.getItem('medHistory_v3') || '[]');
let chartInstance = null;

// --- LOGIN ---
function handleLogin() {
    const name = document.getElementById('username').value.trim();
    if(!name) return alert("Enter patient name.");
    
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('mainSection').classList.remove('hidden');
    document.getElementById('chatWrapper').classList.remove('hidden');
    document.getElementById('userDisplay').innerText = name;
    
    initChart();
    renderLogs();
}

// --- PREDICTION ENGINE ---
async function startAIPrediction() {
    const input = document.getElementById('symptomInput').value.trim();
    const target = document.getElementById('targetDisease').value;
    const btn = document.getElementById('predictBtn');
    
    if(!input) return alert("Describe symptoms.");

    btn.innerText = "ML Processing...";
    btn.disabled = true;

    const prompt = `System: Disease Predictor. Input: ${input}. Target: ${target}. 
    Provide: DiseaseName | Confidence% | 1-Sentence Reason. 
    Select from: Diabetes, Heart Disease, Liver Disease, Pneumonia, Kidney Disease.`;

    try {
        const response = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });

        const data = await response.json();
        const [name, conf, reason] = data.candidates[0].content.parts[0].text.split('|');

        document.getElementById('predictionText').innerText = name.trim();
        document.getElementById('confidenceText').innerText = conf.trim().replace('%','');
        document.getElementById('reasonText').innerText = reason.trim();
        document.getElementById('resultArea').classList.remove('hidden');

        saveData(name.trim(), parseInt(conf));
        
        // Auto-message the chatbot
        addAIChatMessage(`I have analyzed your input. My prediction is ${name.trim()} with ${conf.trim()} confidence. How can I help you understand this?`);

    } catch (e) {
        alert("API Connection Error. Verify your key.");
    } finally {
        btn.innerText = "PREDICT";
        btn.disabled = false;
    }
}

// --- CHATBOT ---
function toggleChat() {
    document.getElementById('chatWindow').classList.toggle('hidden');
}

async function sendChatMessage() {
    const input = document.getElementById('chatInput');
    const body = document.getElementById('chatBody');
    const msg = input.value.trim();
    if (!msg) return;

    body.innerHTML += `<div class="chat-bubble-user">${msg}</div>`;
    input.value = "";
    body.scrollTop = body.scrollHeight;

    const loadingId = "ai-" + Date.now();
    body.innerHTML += `<div id="${loadingId}" class="chat-bubble-ai italic">Thinking...</div>`;

    try {
        const response = await fetch(URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: `User is using a Disease Predictor app. Answer this question briefly: ${msg}` }] }]
            })
        });
        const data = await response.json();
        const aiMsg = data.candidates[0].content.parts[0].text;
        document.getElementById(loadingId).classList.remove('italic');
        document.getElementById(loadingId).innerText = aiMsg;
    } catch (e) {
        document.getElementById(loadingId).innerText = "Error connecting to AI.";
    }
    body.scrollTop = body.scrollHeight;
}

function addAIChatMessage(msg) {
    const body = document.getElementById('chatBody');
    body.innerHTML += `<div class="chat-bubble-ai">${msg}</div>`;
    body.scrollTop = body.scrollHeight;
}

// --- STATS & HISTORY ---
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
    log.innerHTML = historyData.slice(-4).reverse().map(h => `
        <div class="flex justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
            <span class="font-bold text-slate-700">${h.disease}</span>
            <span class="text-blue-600 font-black">${h.score}%</span>
        </div>
    `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('chatInput').addEventListener('keypress', (e) => { if(e.key === 'Enter') sendChatMessage(); });
});