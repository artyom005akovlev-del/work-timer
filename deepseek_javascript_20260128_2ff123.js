// Настройки таймера
const WORK_DURATION = 60 * 60; // 60 минут в секундах
const BREAK_DURATION = 15 * 60; // 15 минут в секундах

// Состояние таймера
let timer = {
    isWork: true,
    remaining: WORK_DURATION,
    isRunning: true,
    startTime: Date.now(),
    elapsedWhenPaused: 0
};

// Загрузить состояние из localStorage
function loadState() {
    const saved = localStorage.getItem('workTimerState');
    if (saved) {
        const data = JSON.parse(saved);
        // Восстанавливаем время с учетом прошедшего времени
        if (data.isRunning) {
            const elapsed = Math.floor((Date.now() - data.lastSaved) / 1000);
            timer.remaining = Math.max(0, data.remaining - elapsed);
        } else {
            timer.remaining = data.remaining;
        }
        timer.isWork = data.isWork;
        timer.isRunning = data.isRunning;
        updateDisplay();
    }
}

// Сохранить состояние в localStorage
function saveState() {
    const state = {
        isWork: timer.isWork,
        remaining: timer.remaining,
        isRunning: timer.isRunning,
        lastSaved: Date.now()
    };
    localStorage.setItem('workTimerState', JSON.stringify(state));
}

// Обновить отображение
function updateDisplay() {
    const timeElement = document.getElementById('time');
    const phaseElement = document.getElementById('phase');
    const progressBar = document.getElementById('progressBar');
    const progressText = document.getElementById('progressText');
    const toggleBtn = document.getElementById('toggleBtn');
    
    // Форматирование времени
    const minutes = Math.floor(timer.remaining / 60);
    const seconds = timer.remaining % 60;
    timeElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    
    // Обновление фазы
    if (timer.isWork) {
        phaseElement.textContent = 'РАБОТА';
        phaseElement.className = 'phase work';
        progressBar.className = 'progress-bar work-progress';
    } else {
        phaseElement.textContent = 'ОТДЫХ';
        phaseElement.className = 'phase break';
        progressBar.className = 'progress-bar break-progress';
    }
    
    // Обновление прогресс-бара
    const totalDuration = timer.isWork ? WORK_DURATION : BREAK_DURATION;
    const progress = ((totalDuration - timer.remaining) / totalDuration) * 100;
    progressBar.style.width = `${progress}%`;
    progressText.textContent = `${Math.round(progress)}%`;
    
    // Обновление кнопки
    toggleBtn.innerHTML = timer.isRunning 
        ? '<i class="fas fa-pause"></i> Пауза'
        : '<i class="fas fa-play"></i> Продолжить';
    
    // Изменение цвета времени при низком остатке
    if (timer.remaining < 60) {
        timeElement.style.color = '#ff5252';
    } else if (timer.isWork) {
        timeElement.style.color = '#4CAF50';
    } else {
        timeElement.style.color = '#2196F3';
    }
}

// Основной цикл таймера
function updateTimer() {
    if (timer.isRunning && timer.remaining > 0) {
        timer.remaining--;
        
        // Проверка на завершение фазы
        if (timer.remaining === 0) {
            playNotification();
            
            if (timer.isWork) {
                timer.isWork = false;
                timer.remaining = BREAK_DURATION;
                showStatus('Время отдыха! 15 минут перерыва');
            } else {
                timer.isWork = true;
                timer.remaining = WORK_DURATION;
                showStatus('Время работать! 60 минут концентрации');
            }
        }
        
        updateDisplay();
        saveState();
    }
}

// Перемотка времени
function rewindTime(seconds) {
    timer.remaining += seconds;
    
    // Если время вышло, переключаем фазу
    if (timer.remaining <= 0) {
        if (timer.isWork) {
            timer.isWork = false;
            timer.remaining = BREAK_DURATION;
        } else {
            timer.isWork = true;
            timer.remaining = WORK_DURATION;
        }
    }
    
    // Ограничение максимального времени
    const maxDuration = timer.isWork ? WORK_DURATION : BREAK_DURATION;
    if (timer.remaining > maxDuration) {
        timer.remaining = maxDuration;
    }
    
    updateDisplay();
    saveState();
    
    const minutes = Math.abs(Math.floor(seconds / 60));
    const direction = seconds > 0 ? 'вперёд' : 'назад';
    showStatus(`Перемотка ${direction} на ${minutes} мин`);
}

// Завершить текущую фазу
function finishNow() {
    timer.remaining = 0;
    updateTimer();
    showStatus('Фаза завершена');
}

// Показать статус
function showStatus(message) {
    const statusElement = document.getElementById('status');
    statusElement.textContent = message;
    statusElement.style.opacity = '1';
    
    setTimeout(() => {
        statusElement.style.opacity = '0.9';
    }, 3000);
}

// Воспроизвести звук уведомления
function playNotification() {
    try {
        // Простой звуковой сигнал
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 800;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
        
        // Вибрация на мобильных (если доступно)
        if (navigator.vibrate) {
            navigator.vibrate([200, 100, 200]);
        }
    } catch (e) {
        console.log('Звук не поддерживается');
    }
}

// Клик по прогресс-бару для перемотки
document.getElementById('progressContainer').addEventListener('click', function(e) {
    const rect = this.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = clickX / rect.width;
    
    const totalDuration = timer.isWork ? WORK_DURATION : BREAK_DURATION;
    const targetTime = Math.round(totalDuration * (1 - percentage));
    const secondsToRewind = targetTime - timer.remaining;
    
    rewindTime(secondsToRewind);
});

// Кнопки управления
document.getElementById('toggleBtn').addEventListener('click', function() {
    timer.isRunning = !timer.isRunning;
    updateDisplay();
    saveState();
    showStatus(timer.isRunning ? 'Таймер запущен' : 'Таймер на паузе');
});

document.getElementById('skipBtn').addEventListener('click', function() {
    timer.isWork = !timer.isWork;
    timer.remaining = timer.isWork ? WORK_DURATION : BREAK_DURATION;
    updateDisplay();
    saveState();
    showStatus(timer.isWork ? 'Переход к работе' : 'Переход к отдыху');
});

document.getElementById('resetBtn').addEventListener('click', function() {
    timer.isWork = true;
    timer.remaining = WORK_DURATION;
    timer.isRunning = true;
    updateDisplay();
    saveState();
    showStatus('Таймер сброшен');
});

// Запуск таймера
setInterval(updateTimer, 1000);

// Загружаем состояние при загрузке страницы
window.addEventListener('load', function() {
    loadState();
    updateDisplay();
});

// Сохраняем состояние при закрытии страницы
window.addEventListener('beforeunload', saveState);

// Обновляем время при возвращении на вкладку
document.addEventListener('visibilitychange', function() {
    if (!document.hidden) {
        loadState();
        updateDisplay();
    }
});