// == GLOBALS & STATE ==
let currentDate = new Date();
let selectedDate = new Date(); // The date currently selected in the calendar

// Main state for new entry
let formState = {
  location: '',
  type: '',
  intensity: null,
  duration: '',
  emotion: ''
};

// Steps definition
const TOTAL_STEPS = 5;
let currentStep = 1;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initNavigation();
  initCalendar();
  initTrackingModal();
  loadDailySummary(selectedDate);
});

// == NAVIGATION ==
function initNavigation() {
  const navBtns = document.querySelectorAll('.nav-item');
  const screens = document.querySelectorAll('.screen');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active nav
      navBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Update active screen
      const targetId = btn.getAttribute('data-target');
      screens.forEach(s => s.classList.remove('active'));
      document.getElementById(targetId).classList.add('active');

      // Refresh insights if switching to insights
      if (targetId === 'insights-screen') {
        renderInsights();
      }
    });
  });
}

// == CALENDAR ==
function initCalendar() {
  const track = document.getElementById('calendar-track');
  track.innerHTML = '';
  
  // Generate past 14 days up to today + 3 future days
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 14);

  const logs = getLogs();

  for (let i = 0; i <= 17; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    
    // Check if this card has data
    const dateKey = formatDateKey(d);
    const hasData = logs.some(log => log.date === dateKey);

    const card = document.createElement('div');
    card.classList.add('day-card');
    if (formatDateKey(d) === formatDateKey(selectedDate)) {
      card.classList.add('selected');
      // scroll to this slightly after render
      setTimeout(() => {
        card.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }, 100);
    }
    if (hasData) {
      card.classList.add('has-data');
    }

    const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
    const dayNum = d.getDate();

    card.innerHTML = `
      <span class="day-name">${dayName}</span>
      <span class="day-num">${dayNum}</span>
    `;

    card.addEventListener('click', () => {
      document.querySelectorAll('.day-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      selectedDate = d;
      loadDailySummary(selectedDate);
    });

    track.appendChild(card);
  }
}

// == DAILY SUMMARY ==
function loadDailySummary(date) {
  const container = document.getElementById('daily-summary');
  const dateKey = formatDateKey(date);
  const logs = getLogs().filter(log => log.date === dateKey);

  if (logs.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">
          <i class="ph ph-wind"></i>
        </div>
        <p>No episodes logged for this day.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = '';
  logs.forEach(log => {
    const card = document.createElement('div');
    card.classList.add('card', 'log-entry-card');

    // Choose generic icon based on location or type
    let iconHTML = '<i class="ph ph-activity"></i>';
    if (log.location.includes('Head')) iconHTML = '<i class="ph ph-brain"></i>';
    else if (log.location.includes('Abdomen')) iconHTML = '<i class="ph ph-orange-slice"></i>';
    else if(log.location.includes('Heart') || log.location.includes('Chest')) iconHTML = '<i class="ph ph-heartbeat"></i>';

    card.innerHTML = `
      <div class="log-icon">${iconHTML}</div>
      <div class="log-details">
        <h4>${log.location}</h4>
        <p>${log.type} • ${log.duration} • <span style="text-transform:capitalize">${log.emotion}</span></p>
      </div>
      <div class="log-intensity bg-secondary">${log.intensity}</div>
    `;
    container.appendChild(card);
  });
}

// == TRACKING MODAL ==
function initTrackingModal() {
  const modal = document.getElementById('track-modal');
  const fab = document.getElementById('track-fab');
  const closeBtn = document.getElementById('close-modal');
  const nextBtn = document.getElementById('next-btn');
  const prevBtn = document.getElementById('prev-btn');

  // Open / Close
  fab.addEventListener('click', () => {
    resetForm();
    modal.classList.add('open');
  });

  closeBtn.addEventListener('click', () => {
    modal.classList.remove('open');
  });

  // Navigation logic
  nextBtn.addEventListener('click', () => {
    if (currentStep < TOTAL_STEPS) {
      goToStep(currentStep + 1);
    } else if (currentStep === TOTAL_STEPS) {
      saveEntry();
      goToStep('success');
    } else if (currentStep === 'success') {
      modal.classList.remove('open');
      initCalendar();
      loadDailySummary(selectedDate);
    }
  });

  prevBtn.addEventListener('click', () => {
    if (currentStep > 1 && currentStep !== 'success') {
      goToStep(currentStep - 1);
    }
  });

  setupSelections();
}

function resetForm() {
  formState = { location: '', type: '', intensity: null, duration: '', emotion: '' };
  currentStep = 1;
  document.querySelectorAll('.chip-btn, .option-card, .circle-btn, .list-btn').forEach(el => el.classList.remove('selected'));
  
  // reset location tabs
  document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
  document.querySelector('.tab-btn[data-loc="upper"]').classList.add('active');
  document.getElementById('upper-options').classList.remove('hidden');
  document.getElementById('lower-options').classList.add('hidden');

  goToStep(1);
}

function goToStep(step) {
  const panes = document.querySelectorAll('.step-pane');
  const nextBtn = document.getElementById('next-btn');
  const prevBtn = document.getElementById('prev-btn');
  const indicator = document.querySelector('.step-indicator');

  panes.forEach(pane => {
    // Reset classes
    pane.classList.remove('active', 'prev');
    const paneStep = pane.id.replace('step-', '');
    
    // If not success and we are checking number
    if (step !== 'success' && paneStep !== 'success') {
      if (parseInt(paneStep) < step) {
        pane.classList.add('prev');
      }
    }
  });

  // Activate target
  const targetPane = document.getElementById('step-' + step);
  if(targetPane) targetPane.classList.add('active');

  if (step === 'success') {
    indicator.innerHTML = 'Complete';
    prevBtn.classList.add('hidden');
    nextBtn.textContent = 'Done';
    nextBtn.disabled = false;
    currentStep = 'success';
    return;
  }

  currentStep = step;
  indicator.innerHTML = `Step <span id="current-step-num">${step}</span> of ${TOTAL_STEPS}`;
  
  // Back button visibility
  if (step === 1) prevBtn.classList.add('hidden');
  else prevBtn.classList.remove('hidden');

  // Next button logic
  nextBtn.textContent = step === TOTAL_STEPS ? 'Save' : 'Next';
  validateCurrentStep();
}

function validateCurrentStep() {
  const nextBtn = document.getElementById('next-btn');
  let isValid = false;

  switch (currentStep) {
    case 1: isValid = formState.location !== ''; break;
    case 2: isValid = formState.type !== ''; break;
    case 3: isValid = formState.intensity !== null; break;
    case 4: isValid = formState.duration !== ''; break;
    case 5: isValid = formState.emotion !== ''; break;
  }
  nextBtn.disabled = !isValid;
}

// Handle selections in the tracking multi-step form
function setupSelections() {
  // Step 1: Location Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      if (btn.dataset.loc === 'upper') {
        document.getElementById('upper-options').classList.remove('hidden');
        document.getElementById('lower-options').classList.add('hidden');
      } else {
        document.getElementById('upper-options').classList.add('hidden');
        document.getElementById('lower-options').classList.remove('hidden');
      }
    });
  });

  // Step 1: Location Options
  document.querySelectorAll('#step-1 .chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#step-1 .chip-btn').forEach(c => c.classList.remove('selected'));
      btn.classList.add('selected');
      formState.location = btn.dataset.val;
      validateCurrentStep();
    });
  });

  // Step 2: Type
  document.querySelectorAll('#step-2 .option-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('#step-2 .option-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      formState.type = card.dataset.val;
      validateCurrentStep();
    });
  });

  // Step 3: Intensity
  document.querySelectorAll('#step-3 .circle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#step-3 .circle-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      formState.intensity = parseInt(btn.dataset.val);
      validateCurrentStep();
    });
  });

  // Step 4: Duration
  document.querySelectorAll('#step-4 .list-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#step-4 .list-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      formState.duration = btn.dataset.val;
      validateCurrentStep();
    });
  });

  // Step 5: Emotion
  document.querySelectorAll('#step-5 .option-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('#step-5 .option-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      formState.emotion = card.dataset.val;
      validateCurrentStep();
    });
  });
}

// == DATA LAYER == 
function saveEntry() {
  const logs = getLogs();
  
  const entry = {
    id: Date.now().toString(),
    date: formatDateKey(selectedDate),
    timestamp: new Date().toISOString(),
    ...formState
  };

  logs.push(entry);
  localStorage.setItem('aura_logs', JSON.stringify(logs));
}

function getLogs() {
  const logsStr = localStorage.getItem('aura_logs');
  return logsStr ? JSON.parse(logsStr) : [];
}

function formatDateKey(date) {
  // YYYY-MM-DD local
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// == INSIGHTS ==
let intensityChartInst = null;
let emotionChartInst = null;

function renderInsights() {
  const logs = getLogs();
  
  if (logs.length === 0) {
    document.getElementById('smart-pattern-text').innerText = "Log more data to discover patterns between your pain and emotions.";
    if(intensityChartInst) intensityChartInst.destroy();
    if(emotionChartInst) emotionChartInst.destroy();
    return;
  }

  // Smart insights text
  generateSmartInsight(logs);

  // Group by date for intensity
  const intensityMap = {};
  logs.forEach(log => {
    if (!intensityMap[log.date]) intensityMap[log.date] = [];
    intensityMap[log.date].push(log.intensity);
  });
  
  // Sort dates
  const dates = Object.keys(intensityMap).sort();
  const avgIntensities = dates.map(d => {
    const arr = intensityMap[d];
    const sum = arr.reduce((a,b)=>a+b, 0);
    return (sum / arr.length).toFixed(1);
  });

  // Render Intensity Chart (Line)
  const ctxInt = document.getElementById('intensityChart').getContext('2d');
  if (intensityChartInst) intensityChartInst.destroy();
  
  // Shorten dates for display
  const displayDates = dates.map(d => {
    const dt = new Date(d + 'T00:00:00'); // hack to prev timezone shift
    return `${dt.getMonth()+1}/${dt.getDate()}`;
  });

  intensityChartInst = new Chart(ctxInt, {
    type: 'line',
    data: {
      labels: displayDates,
      datasets: [{
        label: 'Avg Intensity',
        data: avgIntensities,
        borderColor: '#5dafae',
        backgroundColor: 'rgba(93, 175, 174, 0.2)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#5dafae'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, max: 10, ticks: { stepSize: 2 } }
      }
    }
  });

  // Render Emotion Frequency (Doughnut)
  const emotionMap = {};
  logs.forEach(log => {
    emotionMap[log.emotion] = (emotionMap[log.emotion] || 0) + 1;
  });

  const emotionLabels = Object.keys(emotionMap);
  const emotionData = Object.values(emotionMap);
  
  // generate pastel colors for doughnut
  const pastelColors = ['#f0a3a3', '#f2d49b', '#b5d5b7', '#91c2e8', '#cbbaff', '#fac2ed', '#e6f4f3', '#eaeef1'];

  const ctxEmo = document.getElementById('emotionChart').getContext('2d');
  if (emotionChartInst) emotionChartInst.destroy();
  
  emotionChartInst = new Chart(ctxEmo, {
    type: 'doughnut',
    data: {
      labels: emotionLabels,
      datasets: [{
        data: emotionData,
        backgroundColor: pastelColors.slice(0, emotionLabels.length),
        borderWidth: 0,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 12, usePointStyle: true } }
      }
    }
  });
}

function generateSmartInsight(logs) {
  const textEl = document.getElementById('smart-pattern-text');
  
  if (logs.length < 3) {
    textEl.innerText = "Keep logging! We need a few more entries to find meaningful patterns.";
    return;
  }

  // Find average intensity per emotion
  const emoIntMap = {};
  logs.forEach(log => {
    if(!emoIntMap[log.emotion]) emoIntMap[log.emotion] = { sum:0, count:0 };
    emoIntMap[log.emotion].sum += log.intensity;
    emoIntMap[log.emotion].count += 1;
  });

  let highestAvg = 0;
  let associatedEmo = '';
  
  for (const [emo, data] of Object.entries(emoIntMap)) {
    const avg = data.sum / data.count;
    if (avg > highestAvg) {
      highestAvg = avg;
      associatedEmo = emo;
    }
  }

  // Find most frequent location
  const locMap = {};
  let maxLocVal = 0;
  let freqLoc = '';
  logs.forEach(log => {
    locMap[log.location] = (locMap[log.location] || 0) + 1;
    if(locMap[log.location] > maxLocVal) {
      maxLocVal = locMap[log.location];
      freqLoc = log.location;
    }
  });

  textEl.innerHTML = `You often report <strong>${freqLoc}</strong> pain.<br><br>Higher pain intensity is frequently associated with <strong>${associatedEmo}</strong>.`;
}
