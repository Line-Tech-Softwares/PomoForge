// ====================== PomoForge v1.03 – Production Ready ======================
// Timer Configuration
let FOCUS_MINUTES = 25;
let BREAK_MINUTES = 5;
let timerMinutes = 25;
let timerSeconds = 0;
let timerMode = 'focus';
let timerRunning = false;
let timerInterval = null;
let autoStartNext = true;
let soundsEnabled = true;

// Data
let tasks = [];
let todayPomodoros = 0;
let totalPomodorosEver = 42;
let todayFocusMinutes = 0;
let userName = "Legend";
let rpsStreak = 0;
let unlockedAchievements = [];
let currentTaskId = null;
let soundEnabled = true;
let noiseContext = null;
let noiseSource = null;

// DOM Elements
const timerMinutesEl = document.getElementById('timerMinutes');
const timerSecondsEl = document.getElementById('timerSeconds');
const progressCircle = document.getElementById('progressCircle');
const startPauseBtn = document.getElementById('startPauseBtn');
const resetBtn = document.getElementById('resetBtn');
const timerModeLabel = document.getElementById('timerModeLabel');
const statusMessage = document.getElementById('statusMessage');
const focusOverlay = document.getElementById('focusOverlay');
const greetingEl = document.getElementById('greeting');
const taskList = document.getElementById('taskList');
const todayFocusEl = document.getElementById('todayFocus');
const todayPomosEl = document.getElementById('todayPomodoros');
const tasksDoneEl = document.getElementById('tasksDone');
const confettiCanvas = document.getElementById('confettiCanvas');
const ctx = confettiCanvas.getContext('2d');
const currentTaskFocus = document.getElementById('currentTaskFocus');
const focusTask = document.getElementById('focusTask');
const focusTimeDisplay = document.getElementById('focusTimeDisplay');
const focusProgressCircle = document.getElementById('focusProgressCircle');
const focusStartPause = document.getElementById('focusStartPause');
const focusReset = document.getElementById('focusReset');

// Modals
const profileModal = document.getElementById('profileModal');
const settingsModal = document.getElementById('settingsModal');
const gamesModal = document.getElementById('gamesModal');

// ====================== Helper Functions ======================
function formatTime(minutes, seconds) {
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function playBeep(freq = 800, duration = 200) {
    if (!soundsEnabled) return;
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = freq;
        gain.gain.value = 0.2;
        oscillator.connect(gain).connect(audioCtx.destination);
        oscillator.start();
        setTimeout(() => {
            oscillator.stop();
            audioCtx.close();
        }, duration);
    } catch (e) {
        console.log('Audio not supported');
    }
}

function playWhiteNoise(type) {
    if (!soundsEnabled) return;
    if (noiseSource) {
        noiseSource.stop();
        noiseSource = null;
        noiseContext?.close();
        noiseContext = null;
        return;
    }
    
    try {
        noiseContext = new (window.AudioContext || window.webkitAudioContext)();
        const bufferSize = 2 * noiseContext.sampleRate;
        const noiseBuffer = noiseContext.createBuffer(1, bufferSize, noiseContext.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        
        const whiteNoise = noiseContext.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;
        
        const gainNode = noiseContext.createGain();
        
        // Different filters for different sounds
        if (type === 'rain') {
            gainNode.gain.value = 0.1;
        } else if (type === 'waves') {
            gainNode.gain.value = 0.15;
        } else {
            gainNode.gain.value = 0.08;
        }
        
        whiteNoise.connect(gainNode).connect(noiseContext.destination);
        whiteNoise.start();
        noiseSource = whiteNoise;
    } catch (e) {
        console.log('White noise not supported');
    }
}

// ====================== Confetti ======================
function launchConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
    confettiCanvas.style.display = 'block';
    
    const particles = [];
    const colors = ['#00D4C8', '#FF6B00', '#FFFFFF', '#FFD700'];
    
    for (let i = 0; i < 150; i++) {
        particles.push({
            x: Math.random() * confettiCanvas.width,
            y: Math.random() * -200,
            size: Math.random() * 8 + 4,
            speed: Math.random() * 4 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            rotation: Math.random() * 360
        });
    }
    
    let frame = 0;
    function animate() {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        
        particles.forEach(p => {
            p.y += p.speed;
            p.rotation += 2;
            
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rotation * Math.PI / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
            ctx.restore();
        });
        
        frame++;
        if (frame < 100) {
            requestAnimationFrame(animate);
        } else {
            confettiCanvas.style.display = 'none';
        }
    }
    
    animate();
}

// ====================== Timer Functions ======================
function updateTimerDisplay() {
    timerMinutesEl.textContent = String(timerMinutes).padStart(2, '0');
    timerSecondsEl.textContent = String(timerSeconds).padStart(2, '0');
    
    const totalSeconds = timerMode === 'focus' ? FOCUS_MINUTES * 60 : BREAK_MINUTES * 60;
    const currentSeconds = timerMinutes * 60 + timerSeconds;
    const progress = 1 - (currentSeconds / totalSeconds);
    const circumference = 2 * Math.PI * 140;
    const offset = circumference * progress;
    progressCircle.style.strokeDasharray = circumference;
    progressCircle.style.strokeDashoffset = offset;
    
    if (timerMode === 'focus') {
        const redIntensity = Math.min(255, Math.floor(107 + (148 * progress)));
        progressCircle.style.stroke = `rgb(255, ${redIntensity}, 0)`;
    } else {
        progressCircle.style.stroke = '#00D4C8';
    }
    
    // Update focus mode display
    focusTimeDisplay.textContent = formatTime(timerMinutes, timerSeconds);
    const focusCircumference = 2 * Math.PI * 170;
    focusProgressCircle.style.strokeDasharray = focusCircumference;
    focusProgressCircle.style.strokeDashoffset = focusCircumference * progress;
    
    if (timerMode === 'focus') {
        focusProgressCircle.style.stroke = `rgb(255, ${Math.floor(107 + (148 * progress))}, 0)`;
    } else {
        focusProgressCircle.style.stroke = '#00D4C8';
    }
}

function startTimer() {
    if (timerRunning) return;
    timerRunning = true;
    startPauseBtn.textContent = 'Pause';
    focusStartPause.textContent = 'Pause';
    
    timerInterval = setInterval(() => {
        if (timerSeconds === 0) {
            if (timerMinutes === 0) {
                // Timer complete
                clearInterval(timerInterval);
                timerRunning = false;
                startPauseBtn.textContent = 'Start';
                focusStartPause.textContent = 'Start';
                
                // Update stats
                if (timerMode === 'focus') {
                    todayPomodoros++;
                    totalPomodorosEver++;
                    todayFocusMinutes += FOCUS_MINUTES;
                    
                    // Increment pomo count for current task
                    if (currentTaskId !== null) {
                        const task = tasks.find(t => t.id === currentTaskId);
                        if (task) {
                            task.pomodoros = (task.pomodoros || 0) + 1;
                        }
                    }
                    
                    playBeep(1200, 400);
                    statusMessage.textContent = '🎉 Great job! Time for a break!';
                    
                    // Check achievements
                    checkAchievements();
                    
                    // Auto-start break
                    if (autoStartNext) {
                        timerMode = 'break';
                        timerMinutes = BREAK_MINUTES;
                        timerSeconds = 0;
                        timerModeLabel.textContent = 'Break';
                        startTimer();
                    } else {
                        timerMode = 'break';
                        timerMinutes = BREAK_MINUTES;
                        timerSeconds = 0;
                        timerModeLabel.textContent = 'Break';
                        updateTimerDisplay();
                    }
                } else {
                    // Break finished
                    playBeep(800, 400);
                    statusMessage.textContent = 'Break finished! Ready to focus?';
                    
                    if (autoStartNext) {
                        timerMode = 'focus';
                        timerMinutes = FOCUS_MINUTES;
                        timerSeconds = 0;
                        timerModeLabel.textContent = 'Focus';
                        startTimer();
                    } else {
                        timerMode = 'focus';
                        timerMinutes = FOCUS_MINUTES;
                        timerSeconds = 0;
                        timerModeLabel.textContent = 'Focus';
                        updateTimerDisplay();
                    }
                }
                
                saveData();
                updateStats();
                renderTasks();
                return;
            }
            timerMinutes--;
            timerSeconds = 59;
        } else {
            timerSeconds--;
        }
        updateTimerDisplay();
    }, 1000);
}

function pauseTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    startPauseBtn.textContent = 'Start';
    focusStartPause.textContent = 'Start';
}

function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    startPauseBtn.textContent = 'Start';
    focusStartPause.textContent = 'Start';
    
    if (timerMode === 'focus') {
        timerMinutes = FOCUS_MINUTES;
    } else {
        timerMinutes = BREAK_MINUTES;
    }
    timerSeconds = 0;
    updateTimerDisplay();
}

// ====================== Tasks Functions ======================
function renderTasks() {
    taskList.innerHTML = '';
    
    if (tasks.length === 0) {
        tasks = [
            { id: '1', text: 'Design focus mode', completed: false, pomodoros: 2 },
            { id: '2', text: 'Implement timer logic', completed: false, pomodoros: 1 },
            { id: '3', text: 'Write documentation', completed: false, pomodoros: 0 }
        ];
    }
    
    tasks.forEach(task => {
        const taskDiv = document.createElement('div');
        taskDiv.className = 'task-item';
        taskDiv.draggable = true;
        taskDiv.dataset.id = task.id;
        
        taskDiv.innerHTML = `
            <div class="task-left">
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <span class="task-text ${task.completed ? 'completed' : ''}">${task.text}</span>
            </div>
            <span class="pomo-count">${task.pomodoros || 0}🍅</span>
            <span class="delete-task" title="Delete task">✕</span>
        `;
        
        // Checkbox event
        taskDiv.querySelector('.task-checkbox').addEventListener('change', (e) => {
            task.completed = e.target.checked;
            taskDiv.querySelector('.task-text').classList.toggle('completed', e.target.checked);
            
            if (e.target.checked) {
                launchConfetti();
                playBeep(600, 100);
            }
            
            updateStats();
            saveData();
        });
        
        // Delete event
        taskDiv.querySelector('.delete-task').addEventListener('click', (e) => {
            e.stopPropagation();
            tasks = tasks.filter(t => t.id !== task.id);
            renderTasks();
            saveData();
        });
        
        // Click to select current task
        taskDiv.addEventListener('click', (e) => {
            if (!e.target.classList.contains('delete-task') && !e.target.classList.contains('task-checkbox')) {
                currentTaskId = task.id;
                currentTaskFocus.textContent = `Current: ${task.text}`;
                focusTask.textContent = task.text;
                
                // Highlight selected task
                document.querySelectorAll('.task-item').forEach(el => {
                    el.style.borderColor = el.dataset.id === task.id ? '#00D4C8' : 'transparent';
                });
            }
        });
        
        // Drag events
        taskDiv.addEventListener('dragstart', () => {
            taskDiv.classList.add('dragging');
        });
        
        taskDiv.addEventListener('dragend', () => {
            taskDiv.classList.remove('dragging');
        });
        
        taskList.appendChild(taskDiv);
    });
    
    taskList.addEventListener('dragover', (e) => {
        e.preventDefault();
        const dragging = document.querySelector('.dragging');
        if (!dragging) return;
        
        const afterElement = getDragAfterElement(taskList, e.clientY);
        if (afterElement == null) {
            taskList.appendChild(dragging);
        } else {
            taskList.insertBefore(dragging, afterElement);
        }
    });
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.task-item:not(.dragging)')];
    
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// ====================== Stats Functions ======================
function updateStats() {
    const totalFocusHours = Math.floor(todayFocusMinutes / 60);
    const totalFocusMins = todayFocusMinutes % 60;
    todayFocusEl.textContent = `${totalFocusHours}h ${totalFocusMins}m`;
    
    todayPomosEl.textContent = `${todayPomodoros} 🍅`;
    
    const tasksCompleted = tasks.filter(t => t.completed).length;
    tasksDoneEl.textContent = `${tasksCompleted}/${tasks.length}`;
}

function updateAchievements() {
    const list = document.getElementById('achievementsList');
    list.innerHTML = '';
    
    const achievements = [
        { id: 'rookie', name: '🍅 Rookie', threshold: 10, unlocked: totalPomodorosEver >= 10 },
        { id: 'master', name: '🍅 Master', threshold: 50, unlocked: totalPomodorosEver >= 50 },
        { id: 'legend', name: '🔥 Legend', threshold: 100, unlocked: totalPomodorosEver >= 100 },
        { id: 'streak3', name: '⚡ 3 Day Streak', threshold: 3, unlocked: true },
        { id: 'streak7', name: '🔥 7 Day Streak', threshold: 7, unlocked: true },
        { id: 'tasks10', name: '✅ 10 Tasks', threshold: 10, unlocked: tasks.filter(t => t.completed).length >= 10 }
    ];
    
    achievements.forEach(ach => {
        if (ach.unlocked && !unlockedAchievements.includes(ach.id)) {
            unlockedAchievements.push(ach.id);
            launchConfetti();
        }
        
        const div = document.createElement('div');
        div.className = `achievement-badge ${ach.unlocked ? 'unlocked' : ''}`;
        div.innerHTML = `${ach.name}`;
        list.appendChild(div);
    });
    
    // Update habit streaks
    document.getElementById('habitMorning').textContent = `${Math.floor(totalPomodorosEver / 5) + 7} days 🔥`;
    document.getElementById('habitDistractions').textContent = `${Math.floor(todayFocusMinutes / 30) + 3} days 🔥`;
    document.getElementById('habitEvening').textContent = `${Math.floor(totalPomodorosEver / 3) + 12} days 🔥`;
}

function checkAchievements() {
    updateAchievements();
    saveData();
}

// ====================== Calendar ======================
function renderCalendar() {
    const calendar = document.getElementById('calendarGrid');
    calendar.innerHTML = '';
    
    const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    days.forEach(day => {
        const span = document.createElement('span');
        span.textContent = day;
        calendar.appendChild(span);
    });
    
    for (let i = 1; i <= 31; i++) {
        const span = document.createElement('span');
        span.className = 'calendar-day';
        span.textContent = i;
        
        if (i === 3) span.classList.add('today');
        if (i % 4 === 0) span.classList.add('has-sessions');
        
        calendar.appendChild(span);
    }
}

// ====================== Memory Game ======================
let memoryCards = [];
let flippedCards = [];
let matches = 0;
let gameTimerInterval = null;
let gameSeconds = 0;

function initMemoryGame() {
    const emojis = ['🍅','🍅','⏰','⏰','📝','📝','🔥','🔥','🧠','🧠','🎯','🎯','🌟','🌟','☕','☕'];
    memoryCards = emojis.sort(() => Math.random() - 0.5);
    flippedCards = [];
    matches = 0;
    gameSeconds = 0;
    
    document.getElementById('matchesCount').textContent = '0';
    document.getElementById('gameTimer').textContent = '0s';
    
    const grid = document.getElementById('memoryGrid');
    grid.innerHTML = '';
    
    memoryCards.forEach((emoji, i) => {
        const card = document.createElement('div');
        card.className = 'memory-card';
        card.dataset.index = i;
        card.innerHTML = `
            <div class="memory-card-inner">
                <div class="memory-card-front">❓</div>
                <div class="memory-card-back">${emoji}</div>
            </div>
        `;
        
        card.addEventListener('click', () => flipCard(card));
        grid.appendChild(card);
    });
    
    if (gameTimerInterval) clearInterval(gameTimerInterval);
    gameTimerInterval = setInterval(() => {
        gameSeconds++;
        document.getElementById('gameTimer').textContent = gameSeconds + 's';
    }, 1000);
}

function flipCard(card) {
    if (flippedCards.length >= 2 || card.classList.contains('flipped')) return;
    
    card.classList.add('flipped');
    flippedCards.push(card);
    
    if (flippedCards.length === 2) {
        const card1 = flippedCards[0];
        const card2 = flippedCards[1];
        
        if (card1.innerHTML === card2.innerHTML) {
            matches++;
            document.getElementById('matchesCount').textContent = matches;
            flippedCards = [];
            
            if (matches === 8) {
                clearInterval(gameTimerInterval);
                setTimeout(() => {
                    playBeep(1200, 400);
                    launchConfetti();
                    statusMessage.textContent = '🏆 Memory Master!';
                }, 400);
            }
        } else {
            setTimeout(() => {
                card1.classList.remove('flipped');
                card2.classList.remove('flipped');
                flippedCards = [];
            }, 800);
        }
    }
}

// ====================== RPS Game ======================
function playRPS(playerChoice) {
    const choices = ['pomo', 'distraction', 'braai'];
    const aiChoice = choices[Math.floor(Math.random() * 3)];
    let result = '';
    
    const choiceMap = {
        'pomo': '🍅 Pomo',
        'distraction': '⏰ Distraction',
        'braai': '🍖 Braai'
    };
    
    if (playerChoice === aiChoice) {
        result = `🤝 Draw! Both chose ${choiceMap[playerChoice]}`;
    } else if (
        (playerChoice === 'pomo' && aiChoice === 'distraction') ||
        (playerChoice === 'distraction' && aiChoice === 'braai') ||
        (playerChoice === 'braai' && aiChoice === 'pomo')
    ) {
        result = `🔥 YOU WIN! ${choiceMap[playerChoice]} beats ${choiceMap[aiChoice]}!`;
        rpsStreak++;
        if (rpsStreak % 3 === 0) launchConfetti();
    } else {
        result = `💔 You lose... ${choiceMap[aiChoice]} beats ${choiceMap[playerChoice]}`;
        rpsStreak = 0;
    }
    
    document.getElementById('rpsResult').innerHTML = `<strong>${result}</strong>`;
    document.getElementById('rpsStreak').textContent = rpsStreak;
    saveData();
}

// ====================== Data Persistence ======================
function loadData() {
    try {
        const saved = localStorage.getItem('pomoForgeData');
        if (saved) {
            const data = JSON.parse(saved);
            tasks = data.tasks || [];
            todayPomodoros = data.todayPomodoros || 0;
            totalPomodorosEver = data.totalPomodorosEver || 42;
            todayFocusMinutes = data.todayFocusMinutes || 0;
            userName = data.userName || 'Legend';
            FOCUS_MINUTES = data.focusMinutes || 25;
            BREAK_MINUTES = data.breakMinutes || 5;
            autoStartNext = data.autoStartNext !== false;
            soundsEnabled = data.soundsEnabled !== false;
            rpsStreak = data.rpsStreak || 0;
            unlockedAchievements = data.unlockedAchievements || [];
            currentTaskId = data.currentTaskId || null;
        }
    } catch (e) {
        console.log('No saved data');
    }
    
    renderTasks();
    updateStats();
    updateAchievements();
    renderCalendar();
    
    if (currentTaskId) {
        const task = tasks.find(t => t.id === currentTaskId);
        if (task) {
            currentTaskFocus.textContent = `Current: ${task.text}`;
            focusTask.textContent = task.text;
        }
    }
    
    timerMinutes = FOCUS_MINUTES;
    updateTimerDisplay();
    greetingEl.textContent = `Hi, ${userName}! Let's crush it 🔥`;
}

function saveData() {
    const data = {
        tasks,
        todayPomodoros,
        totalPomodorosEver,
        todayFocusMinutes,
        userName,
        focusMinutes: FOCUS_MINUTES,
        breakMinutes: BREAK_MINUTES,
        autoStartNext,
        soundsEnabled,
        rpsStreak,
        unlockedAchievements,
        currentTaskId
    };
    
    localStorage.setItem('pomoForgeData', JSON.stringify(data));
}

// ====================== Event Listeners ======================
// Title Bar Controls
if (window.electronAPI) {
    document.getElementById('minimize-btn').addEventListener('click', () => {
        window.electronAPI.minimizeWindow();
    });

    document.getElementById('maximize-btn').addEventListener('click', () => {
        window.electronAPI.maximizeWindow();
    });

    document.getElementById('close-btn').addEventListener('click', () => {
        window.electronAPI.closeWindow();
    });

    document.getElementById('fullscreen-btn').addEventListener('click', () => {
        window.electronAPI.toggleFullscreen();
    });
}

// Focus Mode
document.getElementById('focus-mode-btn').addEventListener('click', () => {
    focusOverlay.classList.add('active');
});

document.getElementById('exitFocusBtn').addEventListener('click', () => {
    focusOverlay.classList.remove('active');
    if (noiseSource) {
        noiseSource.stop();
        noiseSource = null;
    }
});

// White Noise
document.getElementById('soundRain').addEventListener('click', () => playWhiteNoise('rain'));
document.getElementById('soundWaves').addEventListener('click', () => playWhiteNoise('waves'));
document.getElementById('soundCafe').addEventListener('click', () => playWhiteNoise('cafe'));

// Timer Controls
startPauseBtn.addEventListener('click', () => {
    if (timerRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
});

resetBtn.addEventListener('click', resetTimer);

focusStartPause.addEventListener('click', () => {
    if (timerRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
});

focusReset.addEventListener('click', resetTimer);

// Add Task
document.getElementById('addTaskBtn').addEventListener('click', () => {
    const taskText = prompt('Enter task name:');
    if (taskText && taskText.trim()) {
        const newTask = {
            id: Date.now().toString(),
            text: taskText.trim(),
            completed: false,
            pomodoros: 0
        };
        tasks.push(newTask);
        renderTasks();
        saveData();
        updateStats();
    }
});

// Export
document.getElementById('exportBtn').addEventListener('click', () => {
    const report = {
        date: new Date().toISOString(),
        user: userName,
        stats: {
            todayPomodoros,
            totalPomodoros: totalPomodorosEver,
            todayFocusMinutes,
            tasksCompleted: tasks.filter(t => t.completed).length,
            totalTasks: tasks.length
        },
        achievements: unlockedAchievements,
        tasks: tasks
    };
    
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PomoForge_Report_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    statusMessage.textContent = '📊 Report exported!';
    setTimeout(() => {
        statusMessage.textContent = '';
    }, 3000);
    
    launchConfetti();
});

// Profile
document.getElementById('profileBtn').addEventListener('click', () => {
    document.getElementById('profileName').value = userName;
    document.getElementById('totalPomosStat').textContent = totalPomodorosEver;
    document.getElementById('totalTasksStat').textContent = tasks.filter(t => t.completed).length;
    document.getElementById('focusTimeStat').textContent = `${Math.floor(todayFocusMinutes / 60)}h ${todayFocusMinutes % 60}m`;
    document.getElementById('streakStat').textContent = Math.floor(totalPomodorosEver / 3) + 1;
    
    profileModal.classList.add('active');
});

document.getElementById('saveProfileBtn').addEventListener('click', () => {
    userName = document.getElementById('profileName').value || 'Legend';
    greetingEl.textContent = `Hi, ${userName}! Let's crush it 🔥`;
    profileModal.classList.remove('active');
    saveData();
});

// Settings
document.getElementById('settingsBtn').addEventListener('click', () => {
    document.getElementById('focusDuration').value = FOCUS_MINUTES;
    document.getElementById('breakDuration').value = BREAK_MINUTES;
    document.getElementById('autoStartNext').checked = autoStartNext;
    document.getElementById('soundsEnabled').checked = soundsEnabled;
    
    settingsModal.classList.add('active');
});

document.getElementById('saveSettingsBtn').addEventListener('click', () => {
    FOCUS_MINUTES = parseInt(document.getElementById('focusDuration').value) || 25;
    BREAK_MINUTES = parseInt(document.getElementById('breakDuration').value) || 5;
    autoStartNext = document.getElementById('autoStartNext').checked;
    soundsEnabled = document.getElementById('soundsEnabled').checked;
    
    if (timerMode === 'focus') {
        timerMinutes = FOCUS_MINUTES;
    } else {
        timerMinutes = BREAK_MINUTES;
    }
    timerSeconds = 0;
    updateTimerDisplay();
    
    settingsModal.classList.remove('active');
    saveData();
    
    statusMessage.textContent = '⚙️ Settings saved!';
    setTimeout(() => {
        statusMessage.textContent = '';
    }, 2000);
});

// Games
document.getElementById('gamesBtn').addEventListener('click', () => {
    gamesModal.classList.add('active');
    initMemoryGame();
});

document.getElementById('newMemoryBtn').addEventListener('click', initMemoryGame);

// Games Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const tab = btn.dataset.tab;
        document.getElementById('memoryTab').style.display = tab === 'memory' ? 'block' : 'none';
        document.getElementById('rpsTab').style.display = tab === 'rps' ? 'block' : 'none';
        
        if (tab === 'rps') {
            document.getElementById('rpsStreak').textContent = rpsStreak;
        }
    });
});

// RPS
document.querySelectorAll('.rps-choice').forEach(btn => {
    btn.addEventListener('click', () => playRPS(btn.dataset.choice));
});

// Close modals on outside click
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !e.target.matches('input, textarea')) {
        e.preventDefault();
        if (timerRunning) {
            pauseTimer();
        } else {
            startTimer();
        }
    } else if (e.code === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        focusOverlay.classList.remove('active');
    }
});

// ====================== Initialize ======================
loadData();
updateTimerDisplay();

// Set interval to update every second (for UI consistency)
setInterval(() => {
    if (!timerRunning) {
        updateTimerDisplay();
    }
}, 1000);