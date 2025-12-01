// Daily Organizer App
// Data structure to store all daily information
let dailyData = {
    work: [],
    personal: [],
    fitness: [],
    reflections: '',
    affirmations: '',
    gratitude: '',
    notes: [],
    deadlines: []
};

let searchQuery = '';
let filteredNotes = [];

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
    
    // Notes search with NLP
    document.getElementById('notesSearchInput').addEventListener('input', function(e) {
        searchQuery = e.target.value;
        const searchGroup = document.querySelector('.notes-search-group');
        if (searchQuery.trim()) {
            searchGroup.classList.add('has-search');
            performNLPSearch();
        } else {
            searchGroup.classList.remove('has-search');
            searchQuery = '';
            renderNotes();
        }
    });
    
    // Clear search button
    document.getElementById('clearSearchBtn').addEventListener('click', function() {
        document.getElementById('notesSearchInput').value = '';
        searchQuery = '';
        document.querySelector('.notes-search-group').classList.remove('has-search');
        renderNotes();
    });
    
    // Note input - Ctrl/Cmd + Enter to add
    document.getElementById('noteInput').addEventListener('keydown', function(e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            addNote();
        }
    });
    
    // Deadline input - Enter to add
    document.getElementById('deadlineInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            addDeadline();
        }
    });
    
    // Set min date for deadline picker to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('deadlineDate').setAttribute('min', today);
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
        li.className = `task-item ${task.completed ? 'completed' : ''} ${task.rolledOver ? 'rolled-over' : ''}`;
        
        const rolledOverBadge = task.rolledOver ? '<span class="rolled-badge">From Yesterday</span>' : '';
        
        li.innerHTML = `
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                onchange="toggleTask('${section}', ${task.id})"
            >
            <span class="task-text">${escapeHtml(task.text)}${rolledOverBadge}</span>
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
        
        // Ensure notes array exists (for backward compatibility)
        if (!dailyData.notes) {
            dailyData.notes = [];
        }
        
        // Ensure deadlines array exists (for backward compatibility)
        if (!dailyData.deadlines) {
            dailyData.deadlines = [];
        }
    } else {
        // Initialize empty data for new day
        dailyData = {
            work: [],
            personal: [],
            fitness: [],
            reflections: '',
            affirmations: '',
            gratitude: '',
            notes: [],
            deadlines: []
        };
        
        // Check for incomplete tasks from yesterday and roll them over
        rolloverIncompleteTasks(today);
    }
    
    // Render tasks
    ['work', 'personal', 'fitness'].forEach(section => {
        renderTasks(section);
    });
    
    // Load textareas
    document.getElementById('reflectionsText').value = dailyData.reflections || '';
    document.getElementById('affirmationsText').value = dailyData.affirmations || '';
    document.getElementById('gratitudeText').value = dailyData.gratitude || '';
    
    // Render notes
    renderNotes();
    updateNotesCount();
    
    // Render deadlines
    renderDeadlines();
    updateDeadlinesCount();
    
    updateStats();
}

// Rollover incomplete tasks from yesterday
function rolloverIncompleteTasks(todayString) {
    // Get yesterday's date
    const today = new Date(todayString);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayString = yesterday.toDateString();
    
    // Load yesterday's data
    const yesterdayData = localStorage.getItem(`dailyOrganizer_${yesterdayString}`);
    
    if (!yesterdayData) {
        return; // No data from yesterday
    }
    
    const parsedYesterdayData = JSON.parse(yesterdayData);
    let rolledOverCount = 0;
    
    // Roll over incomplete tasks from each section
    ['work', 'personal', 'fitness'].forEach(section => {
        if (parsedYesterdayData[section]) {
            const incompleteTasks = parsedYesterdayData[section].filter(task => !task.completed);
            
            incompleteTasks.forEach(task => {
                // Mark as rolled over and update timestamp
                dailyData[section].push({
                    ...task,
                    id: Date.now() + Math.random(), // New unique ID
                    rolledOver: true,
                    originalDate: yesterdayString,
                    timestamp: new Date().toISOString()
                });
                rolledOverCount++;
            });
        }
    });
    
    // Save the updated data if we rolled over any tasks
    if (rolledOverCount > 0) {
        saveData();
        
        // Show notification after a brief delay
        setTimeout(() => {
            showToast(`📋 ${rolledOverCount} incomplete task${rolledOverCount === 1 ? '' : 's'} carried over from yesterday`);
        }, 500);
    }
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
            gratitude: '',
            notes: [],
            deadlines: []
        };
        
        ['work', 'personal', 'fitness'].forEach(section => {
            renderTasks(section);
        });
        
        document.getElementById('reflectionsText').value = '';
        document.getElementById('affirmationsText').value = '';
        document.getElementById('gratitudeText').value = '';
        document.getElementById('notesSearchInput').value = '';
        searchQuery = '';
        
        renderNotes();
        updateNotesCount();
        renderDeadlines();
        updateDeadlinesCount();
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

// ==================== NOTES FUNCTIONALITY WITH NLP ====================

// Add a new note
function addNote() {
    const input = document.getElementById('noteInput');
    const noteText = input.value.trim();
    
    if (noteText === '') {
        showToast('⚠️ Please enter a note');
        return;
    }
    
    const note = {
        id: Date.now(),
        text: noteText,
        timestamp: new Date().toISOString(),
        relevancy: 100  // Default relevancy for new notes
    };
    
    dailyData.notes.unshift(note);  // Add to beginning
    input.value = '';
    
    renderNotes();
    updateNotesCount();
    saveData();
    showToast('📝 Note added!');
}

// Delete a note
function deleteNote(noteId) {
    dailyData.notes = dailyData.notes.filter(n => n.id !== noteId);
    renderNotes();
    updateNotesCount();
    saveData();
    showToast('🗑️ Note deleted');
}

// Render notes (with or without search)
function renderNotes() {
    const notesList = document.getElementById('notesList');
    const notesEmpty = document.getElementById('notesEmpty');
    
    const notesToRender = searchQuery.trim() ? filteredNotes : dailyData.notes;
    
    if (notesToRender.length === 0) {
        notesEmpty.style.display = 'block';
        notesList.innerHTML = '';
        
        if (searchQuery.trim()) {
            notesEmpty.innerHTML = `
                <p>🔍 No results found</p>
                <small>Try different search terms</small>
            `;
        } else {
            notesEmpty.innerHTML = `
                <p>💡 No notes yet</p>
                <small>Add quick notes from meetings and throughout your day</small>
            `;
        }
        return;
    }
    
    notesEmpty.style.display = 'none';
    
    // Add search info if searching
    let html = '';
    if (searchQuery.trim()) {
        html += `
            <div class="notes-search-info">
                Found ${notesToRender.length} note${notesToRender.length === 1 ? '' : 's'} matching "${escapeHtml(searchQuery)}"
            </div>
        `;
    }
    
    notesToRender.forEach(note => {
        const date = new Date(note.timestamp);
        const timeString = formatTime(date);
        const isHighlighted = searchQuery.trim() && note.relevancy >= 70;
        
        html += `
            <div class="note-item ${isHighlighted ? 'highlighted' : ''}" data-note-id="${note.id}">
                <div class="note-header-row">
                    <span class="note-timestamp">${timeString}</span>
                    ${searchQuery.trim() ? `<span class="note-relevancy">${note.relevancy}% match</span>` : ''}
                </div>
                <div class="note-text">${escapeHtml(note.text)}</div>
                <div class="note-actions">
                    <button class="btn-note-delete" onclick="deleteNote(${note.id})">🗑️</button>
                </div>
            </div>
        `;
    });
    
    notesList.innerHTML = html;
}

// Update notes count
function updateNotesCount() {
    const count = dailyData.notes.length;
    document.getElementById('notesCount').textContent = `${count} note${count === 1 ? '' : 's'}`;
    document.getElementById('notesStatCount').textContent = count;
}

// Format timestamp
function formatTime(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
}

// ==================== NLP SEARCH ENGINE ====================

// Perform NLP-powered semantic search
function performNLPSearch() {
    if (!searchQuery.trim() || dailyData.notes.length === 0) {
        filteredNotes = [];
        renderNotes();
        return;
    }
    
    const query = searchQuery.toLowerCase().trim();
    const queryWords = tokenize(query);
    
    // Score each note
    const scoredNotes = dailyData.notes.map(note => {
        const score = calculateRelevancyScore(query, queryWords, note);
        return {
            ...note,
            relevancy: score
        };
    });
    
    // Filter notes with score > 30 and sort by relevancy
    filteredNotes = scoredNotes
        .filter(note => note.relevancy > 30)
        .sort((a, b) => b.relevancy - a.relevancy);
    
    renderNotes();
}

// Calculate relevancy score using NLP techniques
function calculateRelevancyScore(query, queryWords, note) {
    const noteText = note.text.toLowerCase();
    const noteWords = tokenize(noteText);
    
    let score = 0;
    
    // 1. Exact phrase match (highest weight)
    if (noteText.includes(query)) {
        score += 40;
    }
    
    // 2. Word-by-word matching
    let matchedWords = 0;
    queryWords.forEach(queryWord => {
        noteWords.forEach(noteWord => {
            // Exact word match
            if (noteWord === queryWord) {
                matchedWords++;
                score += 15;
            }
            // Starts with (partial match)
            else if (noteWord.startsWith(queryWord) || queryWord.startsWith(noteWord)) {
                matchedWords++;
                score += 10;
            }
            // Levenshtein distance (typo tolerance)
            else {
                const distance = levenshteinDistance(queryWord, noteWord);
                const maxLen = Math.max(queryWord.length, noteWord.length);
                const similarity = 1 - (distance / maxLen);
                
                if (similarity > 0.7) {
                    matchedWords++;
                    score += similarity * 12;
                }
            }
        });
    });
    
    // 3. Word coverage bonus
    const coverage = matchedWords / queryWords.length;
    score += coverage * 20;
    
    // 4. Recency bonus (newer notes get slight boost)
    const ageHours = (Date.now() - new Date(note.timestamp)) / 3600000;
    if (ageHours < 2) score += 5;
    else if (ageHours < 6) score += 3;
    
    // Normalize to 0-100
    return Math.min(Math.round(score), 100);
}

// Tokenize text into words
function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')  // Remove punctuation
        .split(/\s+/)
        .filter(word => word.length > 0);
}

// Levenshtein distance for fuzzy matching (typo tolerance)
function levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,  // substitution
                    matrix[i][j - 1] + 1,      // insertion
                    matrix[i - 1][j] + 1       // deletion
                );
            }
        }
    }
    
    return matrix[str2.length][str1.length];
}

// ==================== DEADLINES FUNCTIONALITY ====================

// Add a new deadline
function addDeadline() {
    const textInput = document.getElementById('deadlineInput');
    const dateInput = document.getElementById('deadlineDate');
    
    const text = textInput.value.trim();
    const date = dateInput.value;
    
    if (text === '') {
        showToast('⚠️ Please enter a deadline description');
        return;
    }
    
    if (date === '') {
        showToast('⚠️ Please select a date');
        return;
    }
    
    const deadline = {
        id: Date.now(),
        text: text,
        date: date,
        timestamp: new Date().toISOString()
    };
    
    dailyData.deadlines.push(deadline);
    
    textInput.value = '';
    dateInput.value = '';
    
    renderDeadlines();
    updateDeadlinesCount();
    saveData();
    showToast('⏰ Deadline added!');
}

// Delete a deadline
function deleteDeadline(deadlineId) {
    dailyData.deadlines = dailyData.deadlines.filter(d => d.id !== deadlineId);
    renderDeadlines();
    updateDeadlinesCount();
    saveData();
    showToast('🗑️ Deadline removed');
}

// Render deadlines
function renderDeadlines() {
    const deadlinesList = document.getElementById('deadlinesList');
    const deadlinesEmpty = document.getElementById('deadlinesEmpty');
    
    if (dailyData.deadlines.length === 0) {
        deadlinesEmpty.style.display = 'block';
        deadlinesList.innerHTML = '<div class="deadlines-empty" id="deadlinesEmpty"><p>📅 No upcoming deadlines</p><small>Add important dates and reminders for this week</small></div>';
        return;
    }
    
    // Sort by date (earliest first)
    const sortedDeadlines = [...dailyData.deadlines].sort((a, b) => {
        return new Date(a.date) - new Date(b.date);
    });
    
    let html = '';
    
    sortedDeadlines.forEach(deadline => {
        const deadlineDate = new Date(deadline.date);
        const urgency = getDeadlineUrgency(deadlineDate);
        const dateDisplay = formatDeadlineDate(deadlineDate);
        
        html += `
            <div class="deadline-card ${urgency.class}">
                <div class="deadline-card-header">
                    <div class="deadline-text">${escapeHtml(deadline.text)}</div>
                    <button class="btn-deadline-delete" onclick="deleteDeadline(${deadline.id})">🗑️</button>
                </div>
                <div class="deadline-date-display">
                    <span>📅 ${dateDisplay}</span>
                    <span class="deadline-badge ${urgency.badgeClass}">${urgency.label}</span>
                </div>
            </div>
        `;
    });
    
    deadlinesList.innerHTML = html;
}

// Get deadline urgency
function getDeadlineUrgency(deadlineDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const deadline = new Date(deadlineDate);
    deadline.setHours(0, 0, 0, 0);
    
    const diffTime = deadline - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        return { class: 'urgent', badgeClass: 'today', label: 'Today' };
    } else if (diffDays === 1) {
        return { class: 'urgent', badgeClass: 'tomorrow', label: 'Tomorrow' };
    } else if (diffDays <= 7) {
        return { class: 'soon', badgeClass: 'this-week', label: 'This Week' };
    } else {
        return { class: 'future', badgeClass: 'future', label: 'Future' };
    }
}

// Format deadline date for display
function formatDeadlineDate(date) {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// Update deadlines count
function updateDeadlinesCount() {
    const count = dailyData.deadlines.length;
    document.getElementById('deadlinesCount').textContent = `${count} item${count === 1 ? '' : 's'}`;
    
    // Count deadlines this week
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const oneWeekFromNow = new Date(today);
    oneWeekFromNow.setDate(today.getDate() + 7);
    
    const thisWeekCount = dailyData.deadlines.filter(d => {
        const deadlineDate = new Date(d.date);
        return deadlineDate >= today && deadlineDate <= oneWeekFromNow;
    }).length;
    
    document.getElementById('deadlinesThisWeek').textContent = thisWeekCount;
}

