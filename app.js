const API_KEY = "AIzaSyA41MOdaW36aV6eNg2W6smDlNgjp7JRCO8"; 

let historyData = JSON.parse(localStorage.getItem('medHistory_v3') || '[]');
let chartInstance = null;

// AUTH MODULE
function handleLogin() {
    const nameInput = document.getElementById('username');
    const name = nameInput.value.trim();
    
    if(!name) {
        alert("Please enter your name to continue.");
        return;
    }
    
    // Switch Views
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('mainSection').classList.remove('hidden');
    document.getElementById('userDisplay').innerText = name;
    
    // Initialize Dashboard
    initChart();
    renderLogs();
}

// AI PREDICTION MODULE
async function startAIPrediction() {
    const symptomInput = document.getElementById('symptomInput');
    const targetDisease = document.getElementById('targetDisease');
    const btn = document.getElementById('predictBtn');
    const resultBox = document.getElementById('resultArea');

    const input = symptomInput.value.trim();
    const target = targetDisease.value;

    if(!input) {
        alert("Please enter symptoms for analysis.");
        return;
    }

    // UI Loading State
    btn.innerText = "Running ML Model...";
    btn.disabled = true;
    resultBox.classList.add('hidden');

    // Constructing the Prompt
    const prompt = `Task: Act as a Disease Prediction Engine. 
    Inputs: Symptoms(${input}), Targeted Domain(${target}).
    Required Output Format: DiseaseName | ConfidenceScore | 1-SentenceReason.
    Choose most likely from: Diabetes, Heart Disease, Liver Disease, Pneumonia, Kidney Disease.
    Example: Diabetes | 92 | Patient shows classic triad of polydipsia, polyuria, and fatigue.`;

    try {
        // API URL (2026 Stable Model)
        const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });

        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error.message || "Failed to connect to AI");
        }

        const data = await response.json();
        const aiText = data.candidates[0].content.parts[0].text;
        
        // Parse "DiseaseName | ConfidenceScore | Reasoning"
        const [dName, dConf, dReason] = aiText.split('|');

        // Update UI Results
        document.getElementById('predictionText').innerText = dName.trim();
        document.getElementById('confidenceText').innerText = dConf.trim().replace('%','');
        document.getElementById('reasonText').innerText = dReason.trim();
        
        resultBox.classList.remove('hidden');
        resultBox.classList.add('animate-predict');

        // Save Data
        savePrediction(dName.trim(), parseInt(dConf.trim()));

    } catch (error) {
        console.error("AI Error:", error);
        alert("System Error: " + error.message + ". Please verify your API key.");
    } finally {
        btn.innerText = "Predict Disease";
        btn.disabled = false;
    }
}

// DATA & DASHBOARD MODULE
function savePrediction(disease, score) {
    const entry = {
        id: Date.now(),
        date: new Date().toLocaleDateString(),
        disease: disease,
        score: score
    };
    historyData.push(entry);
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
            datasets: [{
                label: 'Risk Confidence %',
                data: historyData.map(h => h.score),
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: { 
                y: { beginAtZero: true, max: 100 } 
            }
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
    const container = document.getElementById('historyLog');
    if(historyData.length === 0) return;
    
    container.innerHTML = historyData.slice().reverse().map(h => `
        <div class="flex justify-between items-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
                <p class="font-bold text-slate-700">${h.disease}</p>
                <p class="text-[10px] text-slate-400 font-bold uppercase">${h.date}</p>
            </div>
            <div class="text-blue-600 font-black text-sm">${h.score}%</div>
        </div>
    `).join('');
}