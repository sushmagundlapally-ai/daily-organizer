// Daily Organizer App
// Data structure to store all daily information
let dailyData = {
    work: [],
    personal: [],
    fitness: [],
    reflections: '',
    affirmations: '',
    gratitude: ''
};

// Initialize app on page load
document.addEventListener('DOMContentLoaded', function() {
    updateDateDisplay();
    loadData();
    setupEventListeners();
    updateStats();
});

// Update date display
function updateDateDisplay() {
    const dateDisplay = document.getElementById('dateDisplay');
    const today = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateDisplay.textContent = today.toLocaleDateString('en-US', options);
}

// Setup event listeners
function setupEventListeners() {
    // Clear button
    document.getElementById('clearBtn').addEventListener('click', clearAll);
    
    // Save button
    document.getElementById('saveBtn').addEventListener('click', function() {
        saveData();
        showToast('✅ Saved successfully!');
    });
    
    // Enter key listeners for task inputs
    ['work', 'personal', 'fitness'].forEach(section => {
        document.getElementById(`${section}Input`).addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                addTask(section);
            }
        });
    });
    
    // Auto-save for textareas
    ['reflections', 'affirmations', 'gratitude'].forEach(section => {
        document.getElementById(`${section}Text`).addEventListener('blur', function() {
            dailyData[section] = this.value;
            saveData();
        });
    });
}

// Add task to a section
function addTask(section) {
    const input = document.getElementById(`${section}Input`);
    const taskText = input.value.trim();
    
    if (taskText === '') {
        showToast('⚠️ Please enter a task');
        return;
    }
    
    const task = {
        id: Date.now(),
        text: taskText,
        completed: false,
        timestamp: new Date().toISOString()
    };
    
    dailyData[section].push(task);
    input.value = '';
    
    renderTasks(section);
    updateStats();
    saveData();
    showToast('✨ Task added!');
}

// Render tasks for a section
function renderTasks(section) {
    const list = document.getElementById(`${section}List`);
    const tasks = dailyData[section];
    
    list.innerHTML = '';
    
    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.innerHTML = `
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="toggleTask('${section}', ${task.id})"
            >
            <span class="task-text">${escapeHtml(task.text)}</span>
            <button class="btn-delete" onclick="deleteTask('${section}', ${task.id})">🗑️</button>
        `;
        list.appendChild(li);
    });
    
    // Update task count
    const count = tasks.length;
    const countElement = document.getElementById(`${section}Count`);
    countElement.textContent = `${count} ${count === 1 ? 'task' : 'tasks'}`;
}

// Toggle task completion
function toggleTask(section, taskId) {
    const task = dailyData[section].find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        renderTasks(section);
        updateStats();
        saveData();
    }
}

// Delete task
function deleteTask(section, taskId) {
    dailyData[section] = dailyData[section].filter(t => t.id !== taskId);
    renderTasks(section);
    updateStats();
    saveData();
    showToast('🗑️ Task deleted');
}

// Update statistics
function updateStats() {
    const allTasks = [
        ...dailyData.work,
        ...dailyData.personal,
        ...dailyData.fitness
    ];
    
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(t => t.completed).length;
    const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    
    document.getElementById('totalTasks').textContent = totalTasks;
    document.getElementById('completedTasks').textContent = completedTasks;
    document.getElementById('progressPercent').textContent = `${progress}%`;
}

// Save data to localStorage
function saveData() {
    const today = new Date().toDateString();
    
    // Save textarea values
    dailyData.reflections = document.getElementById('reflectionsText').value;
    dailyData.affirmations = document.getElementById('affirmationsText').value;
    dailyData.gratitude = document.getElementById('gratitudeText').value;
    
    localStorage.setItem(`dailyOrganizer_${today}`, JSON.stringify(dailyData));
}

// Load data from localStorage
function loadData() {
    const today = new Date().toDateString();
    const savedData = localStorage.getItem(`dailyOrganizer_${today}`);
    
    if (savedData) {
        dailyData = JSON.parse(savedData);
        
        // Render tasks
        ['work', 'personal', 'fitness'].forEach(section => {
            renderTasks(section);
        });
        
        // Load textareas
        document.getElementById('reflectionsText').value = dailyData.reflections || '';
        document.getElementById('affirmationsText').value = dailyData.affirmations || '';
        document.getElementById('gratitudeText').value = dailyData.gratitude || '';
    } else {
        // Initialize empty data for new day
        dailyData = {
            work: [],
            personal: [],
            fitness: [],
            reflections: '',
            affirmations: '',
            gratitude: ''
        };
    }
    
    updateStats();
}

// Clear all data
function clearAll() {
    if (confirm('Are you sure you want to clear all data for today? This cannot be undone.')) {
        dailyData = {
            work: [],
            personal: [],
            fitness: [],
            reflections: '',
            affirmations: '',
            gratitude: ''
        };
        
        ['work', 'personal', 'fitness'].forEach(section => {
            renderTasks(section);
        });
        
        document.getElementById('reflectionsText').value = '';
        document.getElementById('affirmationsText').value = '';
        document.getElementById('gratitudeText').value = '';
        
        updateStats();
        saveData();
        showToast('🗑️ All data cleared');
    }
}

// Show toast notification
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// Auto-save every 30 seconds
setInterval(() => {
    saveData();
}, 30000);

// Save before page unload
window.addEventListener('beforeunload', function() {
    saveData();
});

