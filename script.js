// Check Protocol for Environment Compatibility
if (window.location.protocol === 'file:') {
    console.warn("MyDiary: Running on 'file://' protocol. Some features like Firebase and certain Web Storage APIs may be restricted by the browser for security reasons. For best experience, use a local development server.");
}

// Global Error Handler for Debugging (especially on mobile)
window.onerror = function (message, source, lineno, colno, error) {
    console.error("MyDiary Error: ", message, " at ", source, ":", lineno, ":", colno);
    // You could also add a small UI toast here if needed
    return false;
};

// --- GLOBAL UI HELPERS ---
window.formatLocalDate = (date) => {
    const d = new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};
window.parseLocalDate = (str) => {
    if (!str) return new Date();
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
};
window.getCategoryIcon = (cat) => {
    switch (cat) {
        case 'Work': return 'fa-briefcase';
        case 'Social': return 'fa-users';
        case 'Personal': return 'fa-user';
        case 'Health': return 'fa-heart-pulse';
        case 'Travel': return 'fa-plane';
        case 'Study': return 'fa-book-open';
        default: return 'fa-calendar-day';
    }
};
window.getCategoryColor = (cat) => {
    switch (cat) {
        case 'Work': return '#6c5ce7';
        case 'Social': return '#fdcb6e';
        case 'Personal': return '#00b894';
        case 'Health': return '#d63031';
        case 'Travel': return '#0984e3';
        case 'Study': return '#e17055';
        default: return '#b2bec3';
    }
};
window.getCategoryBg = (cat) => {
    switch (cat) {
        case 'Work': return '#efedfd';
        case 'Social': return '#fff9ec';
        case 'Personal': return '#e6f8f4';
        case 'Health': return '#fbeaea';
        case 'Travel': return '#e6f2fc';
        case 'Study': return '#fceee9';
        default: return '#f5f6fa';
    }
};

window.toggleSidebar = () => {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (!sidebar) return;

    sidebar.classList.toggle('collapsed');

    if (overlay) {
        if (window.innerWidth <= 1200 && sidebar.classList.contains('collapsed')) {
            overlay.classList.add('active');
        } else {
            overlay.classList.remove('active');
        }
    }
};

// Resume AudioContext on first user gesture
document.addEventListener('click', () => {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext && AudioContext.state === 'suspended') {
        const tempCtx = new AudioContext();
        tempCtx.resume();
    }
}, { once: true });

// --- RENDERERS ---
const Render = {};

// --- DATA MANAGER ---
const DataManager = {
    get: (key) => {
        try {
            return JSON.parse(localStorage.getItem(key)) || [];
        } catch (e) {
            console.error(`Error parsing data for ${key}`, e);
            return [];
        }
    },
    set: (key, data) => {
        try {
            localStorage.setItem(key, JSON.stringify(data));
            // Hook for Cloud Sync
            if (window.CloudSync) window.CloudSync.push(key, data);
        } catch (e) {
            console.error("Storage save error", e);
            alert("Failed to save data. Storage might be full.");
        }
    },
    add: (key, item) => {
        const data = DataManager.get(key);
        // Prevent ID collision in loops by adding random suffix
        item.id = Date.now() + Math.floor(Math.random() * 10000);
        data.unshift(item); // Add to top
        DataManager.set(key, data);
        return item;
    },
    delete: (key, id) => {
        const data = DataManager.get(key);
        const newData = data.filter(i => i.id !== id);
        DataManager.set(key, newData);
    },
    init: () => {
        // Seed initial data if empty? Maybe not needed for now.
    }
};

// --- NOTIFICATION MANAGER ---
const NotificationManager = {
    permission: (typeof Notification !== 'undefined') ? Notification.permission : 'default',

    init: () => {
        if (typeof Notification === 'undefined') return;

        // Init Settings UI if exists
        const masterSwitch = document.getElementById('setting-notify-toggle');
        if (masterSwitch) {
            masterSwitch.checked = localStorage.getItem('notifications_enabled') === 'true';
        }

        // If enabled and granted, schedule
        if (localStorage.getItem('notifications_enabled') === 'true' && Notification.permission === 'granted') {
            NotificationManager.permission = 'granted';
            NotificationManager.scheduleChecks();
        }
    },

    toggleMasterSwitch: (isChecked) => {
        if (typeof Notification === 'undefined') {
            alert('Notifications are not supported in this environment.');
            return;
        }

        if (isChecked) {
            Notification.requestPermission().then(permission => {
                NotificationManager.permission = permission;
                if (permission === 'granted') {
                    localStorage.setItem('notifications_enabled', 'true');
                    NotificationManager.scheduleChecks();

                    // Android/PWA optimized notification
                    NotificationManager.send('알림 활성화됨', '매일 리마인더가 활성화되었습니다.');
                } else if (permission === 'denied') {
                    alert('알림이 차단되었습니다. 안드로이드 사이트 설정에서 알림을 허용해 주세요.');
                    const masterSwitch = document.getElementById('setting-notify-toggle');
                    if (masterSwitch) masterSwitch.checked = false;
                } else {
                    const masterSwitch = document.getElementById('setting-notify-toggle');
                    if (masterSwitch) masterSwitch.checked = false;
                }
            });
        } else {
            localStorage.setItem('notifications_enabled', 'false');
            if (window.notificationInterval) {
                clearInterval(window.notificationInterval);
                window.notificationInterval = null;
            }
        }
    },

    updateUI: () => {
        // Deprecated header button logic
    }
};

// --- APPEARANCE SETTINGS ---
// --- APPEARANCE SETTINGS ---
window.toggleDarkMode = (isDark) => {
    if (isDark) {
        document.body.classList.add('dark-mode');
        localStorage.setItem('dark_mode', 'true');
    } else {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('dark_mode', 'false');
    }
};

window.updateFontSize = (size) => {
    document.documentElement.style.fontSize = `${size}px`;
    document.getElementById('font-size-label').textContent = `${size}px`;
    localStorage.setItem('app_font_size', size);
};

window.setTheme = (themeName) => {
    // Remove existing theme classes
    document.body.classList.remove('theme-pink', 'theme-mint', 'theme-vintage');

    // Add new theme class if not default
    if (themeName !== 'default') {
        document.body.classList.add(`theme-${themeName}`);
    }

    localStorage.setItem('app_theme', themeName);

    // Re-render chart if active to apply new colors
    const canvas = document.getElementById('activityChart');
    if (canvas && typeof window.updateDashboardChartType === 'function') {
        const type = localStorage.getItem('dash_chart_type') || 'exercise';
        window.renderDashboardChart(canvas, null, type);
    }
};

window.applyCustomTheme = (primary, secondary) => {
    const root = document.documentElement;
    if (primary) root.style.setProperty('--primary-accent', primary);
    if (secondary) root.style.setProperty('--secondary-accent', secondary);

    localStorage.setItem('custom_theme_primary', primary || '');
    localStorage.setItem('custom_theme_secondary', secondary || '');
    document.body.classList.remove('theme-pink', 'theme-mint', 'theme-vintage'); // Clear presets
};

// --- SETTINGS RENDERER ---
Render.settings = () => {
    // 1. Dark Mode
    const isDark = localStorage.getItem('dark_mode') === 'true';
    const darkToggle = document.getElementById('setting-darktree-toggle');
    if (darkToggle) darkToggle.checked = isDark;

    // 2. Font Size
    const storedSize = localStorage.getItem('app_font_size') || '16';
    const sizeSlide = document.getElementById('setting-fontsize-range');
    const sizeLabel = document.getElementById('font-size-label');
    if (sizeSlide) sizeSlide.value = storedSize;
    if (sizeLabel) sizeLabel.textContent = `${storedSize}px`;

    // 3. Categories
    const catContainer = document.getElementById('settings-category-list');
    if (catContainer) {
        const types = ['events', 'finance', 'exercise'];
        catContainer.innerHTML = types.map(type => {
            const display = type.charAt(0).toUpperCase() + type.slice(1);
            const cats = window.customCategories.get(type);
            const iconColor = type === 'events' ? '#6c5ce7' : (type === 'todo' ? '#fdcb6e' : (type === 'finance' ? '#00b894' : '#e17055'));

            return `
                <div class="setting-category-card">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <h4 style="font-size: 0.95rem; font-weight: 700; color: #2d3436;"><i class="fa-solid fa-circle" style="font-size: 0.5rem; vertical-align: middle; margin-right: 8px; color: ${iconColor};"></i>${display}</h4>
                        <button onclick="addCategoryPrompt('${type}')" style="background: var(--primary-accent); border: none; padding: 4px 12px; border-radius: 8px; font-size: 0.75rem; font-weight: 600; cursor: pointer;">+ Add</button>
                    </div>
                    <div style="display: flex; flex-wrap: wrap; gap: 8px;">
                        ${cats.map(c => `
                            <span style="font-size: 0.8rem; background: #f8f9fa; border: 1px solid #dfe6e9; padding: 4px 10px; border-radius: 20px; color: #2d3436; display: flex; align-items: center; gap: 6px;">
                                ${c}
                                <i class="fa-solid fa-xmark" onclick="window.deleteCategoryConfirm('${type}', '${c}')" style="font-size: 0.7rem; color: #b2bec3; cursor: pointer; transition: color 0.2s;" onmouseover="this.style.color='#ff7675'" onmouseout="this.style.color='#b2bec3'"></i>
                            </span>
                        `).join('')}
                    </div>
                </div>
            `;
        }).join('');
    }

    // 4. Custom Theme Colors
    let customThemeContainer = document.getElementById('custom-theme-card');
    if (!customThemeContainer) {
        customThemeContainer = document.createElement('div');
        customThemeContainer.id = 'custom-theme-card';
        customThemeContainer.className = 'card settings-card';
        customThemeContainer.style.marginTop = '20px';
        // Insert before Category Management
        const catCard = document.querySelector('.settings-container .card:last-child');
        if (catCard) catCard.parentNode.insertBefore(customThemeContainer, catCard);
    }

    customThemeContainer.innerHTML = `
        <div class="card-header"><h3><i class="fa-solid fa-paintbrush" style="margin-right:10px; color:#fd79a8;"></i> Custom Theme</h3></div>
        <div class="setting-item" style="padding:15px 0; display:flex; gap:20px;">
            <div style="flex:1;">
                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:5px;">Primary Color</label>
                <div style="display:flex; align-items:center; gap:10px;">
                    <input type="color" id="custom-primary-color" value="${getComputedStyle(document.documentElement).getPropertyValue('--primary-accent').trim()}" style="width:50px; height:40px; border:none; cursor:pointer; background:none;">
                    <span style="font-size:0.8rem; color:var(--text-light);">Accent & Highlights</span>
                </div>
            </div>
            <div style="flex:1;">
                <label style="display:block; font-size:0.85rem; font-weight:600; margin-bottom:5px;">Secondary Color</label>
                <div style="display:flex; align-items:center; gap:10px;">
                    <input type="color" id="custom-secondary-color" value="${getComputedStyle(document.documentElement).getPropertyValue('--secondary-accent').trim()}" style="width:50px; height:40px; border:none; cursor:pointer; background:none;">
                    <span style="font-size:0.8rem; color:var(--text-light);">Buttons & Icons</span>
                </div>
            </div>
        </div>
        <button onclick="window.applyCustomTheme(document.getElementById('custom-primary-color').value, document.getElementById('custom-secondary-color').value)" class="btn-primary" style="width:100%; margin-top:10px;">Apply Custom Colors</button>
    `;
};

window.manageCategories = (type) => {
    const cats = window.customCategories.get(type);
    const catToDelete = prompt(`Enter category name to DELETE from ${type}:\nAvailable: ${cats.join(', ')}`);
    if (catToDelete && cats.includes(catToDelete.trim())) {
        window.deleteCategoryConfirm(type, catToDelete.trim());
    } else if (catToDelete) {
        alert("Category not found.");
    }
};

NotificationManager.scheduleChecks = () => {
    // Check immediately
    NotificationManager.checkDueItems();
    // Then every 60 seconds
    if (!window.notificationInterval) {
        window.notificationInterval = setInterval(NotificationManager.checkDueItems, 60000);
    }
};

NotificationManager.checkDueItems = () => {
    const today = new Date();
    const dateStr = window.formatLocalDate(today); // YYYY-MM-DD

    // 1. Check Events
    const events = DataManager.get('events');
    let eventsChanged = false;
    events.forEach(event => {
        const start = event.startDate || event.date;
        if (start === dateStr && event.lastNotifiedDate !== dateStr) {
            const body = event.desc || 'Happening today!';
            if (typeof window.sendNotification === 'function') {
                window.sendNotification(`Event: ${event.title}`, body);
            } else {
                NotificationManager.send(`Event: ${event.title}`, body);
            }
            event.lastNotifiedDate = dateStr;
            if (event.notifiedToday) delete event.notifiedToday; // Cleanup legacy
            eventsChanged = true;
        }
    });
    if (eventsChanged) DataManager.set('events', events);

    // 2. Check To-Dos
    const todos = DataManager.get('todo');
    let todosChanged = false;
    todos.forEach(todo => {
        if (!todo.completed && todo.dueDate === dateStr && todo.lastNotifiedDate !== dateStr) {
            if (typeof window.sendNotification === 'function') {
                window.sendNotification(`To-Do Due: ${todo.title}`, `Don't forget to complete this task today.`);
            } else {
                NotificationManager.send(`To-Do Due: ${todo.title}`, `Don't forget to complete this task today.`);
            }
            todo.lastNotifiedDate = dateStr;
            if (todo.notifiedToday) delete todo.notifiedToday; // Cleanup legacy
            todosChanged = true;
        }
    });
    if (todosChanged) DataManager.set('todo', todos);
};

NotificationManager.send = (title, body) => {
    if (Notification.permission !== 'granted') return;

    // Simple in-memory dedup for session
    if (!window.sentNotifications) window.sentNotifications = new Set();
    const key = `${title}-${body}-${new Date().toDateString()}`;
    if (window.sentNotifications.has(key)) return;

    const options = {
        body: body,
        icon: 'https://ui-avatars.com/api/?name=Diary&background=d4f265&color=1f1f2e',
        badge: 'https://ui-avatars.com/api/?name=D&background=d4f265&color=1f1f2e',
        vibrate: [200, 100, 200],
        tag: 'diary-notification',
        renotify: true,
        data: { url: window.location.href }
    };

    // Android & PWA: Use Service Worker for better background support
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
            registration.showNotification(title, options);
        }).catch(err => {
            console.warn("SW Notification failed, falling back to standard", err);
            new Notification(title, options);
        });
    } else {
        new Notification(title, options);
    }

    window.sentNotifications.add(key);
};


// --- CATEGORY MANAGER ---
window.customCategories = {
    get: (type) => {
        try {
            const stored = JSON.parse(localStorage.getItem(`custom_categories_${type}`));
            if (stored) return stored;
        } catch (e) {
            console.error(`Error parsing custom categories for ${type}`, e);
            // Fall through to defaults
        }

        // Defaults
        const defaults = {
            events: ['Social', 'Work', 'Health', 'Personal', 'Other'],
            finance: ['Food', 'Transport', 'Shopping', 'Entertainment', 'Health', 'Bills', 'Salary', 'Other'],
            exercise: ['Running', 'Cycling', 'Gym', 'Yoga', 'Swimming', 'HIIT', 'Pilates', 'Walking']
        };
        return defaults[type] || ['General'];
    },
    save: (type, categories) => {
        localStorage.setItem(`custom_categories_${type}`, JSON.stringify(categories));
        window.updateFilterOptions(type);
        if (Render.settings) Render.settings(); // Refresh settings view
    }
};

window.addCategoryPrompt = (type) => {
    const val = prompt(`Add new ${type} category:`);
    if (val && val.trim()) {
        const cats = window.customCategories.get(type);
        if (!cats.includes(val.trim())) {
            cats.push(val.trim());
            window.customCategories.save(type, cats);
        }
    }
};

window.deleteCategoryConfirm = (type, cat) => {
    if (confirm(`Remove category "${cat}" from ${type}? Items already using this category won't be deleted.`)) {
        const cats = window.customCategories.get(type).filter(c => c !== cat);
        window.customCategories.save(type, cats);
    }
};

// --- SEARCH & FILTER HELPERS ---
window.currentSearchTerm = '';

window.performSearch = (term) => {
    const rawTerm = term || '';
    window.currentSearchTerm = rawTerm.trim();

    // Sync Inputs
    const desktopInput = document.getElementById('search-input');
    const mobileInput = document.getElementById('mob-search-input');

    // Handle Hashtag click (populate search)
    if (rawTerm.startsWith('#')) {
        // Just ensure UI reflects it
    }

    // Only update the input that is NOT currently focused to avoid cursor jumping/trimming issues
    if (desktopInput && document.activeElement !== desktopInput) desktopInput.value = rawTerm;
    if (mobileInput && document.activeElement !== mobileInput) mobileInput.value = rawTerm;

    // Trigger Render for Active View
    const active = document.querySelector('.view-section.active');
    if (active) {
        const view = active.id.replace('view-', '');
        if (Render[view]) Render[view]();
    } else {
        // Fallback
        const visible = document.querySelector('.view-section:not(.hidden)');
        if (visible && Render[visible.id.replace('view-', '')]) {
            Render[visible.id.replace('view-', '')]();
        }
    }
};

window.getFilteredData = (context, includeArchived = false) => {
    let list = DataManager.get(context);
    const term = window.currentSearchTerm.toLowerCase();
    const filterSelect = document.getElementById('filter-select');
    const filter = filterSelect ? filterSelect.value : 'All';

    // 1. Search Filter
    if (term) {
        list = list.filter(item => {
            const searchable = [
                item.title, item.desc, item.content, item.activity, item.memo, item.routineTitle,
                item.category, item.mood, item.name, item.amount,
                item.date, item.startDate, item.endDate, item.priority, item.type
            ].filter(val => val !== null && val !== undefined).join(' ').toLowerCase();
            return searchable.includes(term);
        });
    }

    // 1.5 Filter out Archived items (unless specifically requested)
    if (!includeArchived) {
        list = list.filter(item => !item.isArchived);
    }

    // 2. Category Filter
    if (filter && filter !== 'All') {
        if (context === 'diary') list = list.filter(i => i.mood === filter);
        else if (context === 'exercise') list = list.filter(i => i.activity === filter);
        else if (context === 'finance') list = list.filter(i => i.category === filter || i.type === filter);
        else list = list.filter(i => i.category === filter);
    }

    return list;
};

// --- GLOBAL SEARCH RESULT MODAL ---
window.showSearchResults = (term, filter = 'all') => {
    if (!term || term.trim() === '') return;
    term = term.toLowerCase().trim();

    let categories = ['diary', 'events', 'todo', 'finance', 'exercise'];
    if (filter && filter !== 'all') {
        categories = [filter];
    }

    const results = {};
    let totalCount = 0;

    categories.forEach(cat => {
        const list = DataManager.get(cat);
        const filtered = list.filter(item => {
            const searchable = [
                item.title, item.desc, item.content, item.activity, item.memo,
                item.title, item.desc, item.content, item.activity, item.memo, item.routineTitle,
                item.category, item.mood, item.name, item.amount,
                item.date, item.startDate, item.endDate, item.priority, item.type
            ].filter(val => val !== null && val !== undefined).join(' ').toLowerCase();
            return searchable.includes(term);
        });
        if (filtered.length > 0) {
            results[cat] = filtered;
            totalCount += filtered.length;
        }
    });

    const modal = document.getElementById('universal-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modal.classList.remove('hidden');
    modalTitle.textContent = `Search Results`;

    // Hide footer for results view
    const footer = document.querySelector('.modal-footer');
    if (footer) footer.style.display = 'none';

    // Restore footer on close
    const closeBtn = document.querySelector('.close-btn');
    if (!closeBtn._originalOnClick) closeBtn._originalOnClick = closeBtn.onclick;

    closeBtn.onclick = () => {
        window.closeModal();
        if (footer) footer.style.display = 'flex';
        if (closeBtn._originalOnClick) closeBtn.onclick = closeBtn._originalOnClick;
    };

    if (totalCount === 0) {
        modalBody.innerHTML = `
            <div style="text-align:center; padding:40px 20px;">
                <i class="fa-solid fa-magnifying-glass" style="font-size:3rem; color:#dfe6e9; margin-bottom:20px;"></i>
                <h3 style="color:#636e72; margin-bottom:5px;">No results found</h3>
                <p style="color:#b2bec3; font-size:0.9rem;">No matches for "${term}"</p>
            </div>
        `;
        return;
    }

    let html = `<div style="display:flex; flex-direction:column; gap:20px; max-height:60vh; overflow-y:auto; padding-right:5px;">
        <p style="font-size:0.9rem; color:#b2bec3; margin-bottom:-10px;">Found ${totalCount} matches for "${term}"</p>`;

    const renderSection = (title, items, renderer) => {
        html += `
            <div class="search-section">
                <h4 style="font-size:0.85rem; color:var(--secondary-accent); margin-bottom:10px; font-weight:700; text-transform:uppercase; letter-spacing:1px; border-bottom:1px solid #f1f2f6; padding-bottom:5px;">
                    ${title} <span style="background:#f1f2f6; color:#636e72; padding:1px 6px; border-radius:8px; font-size:0.7rem; margin-left:5px;">${items.length}</span>
                </h4>
                <div style="display:flex; flex-direction:column; gap:8px;">
                    ${items.map(renderer).join('')}
                </div>
            </div>
        `;
    };

    if (results.diary) {
        renderSection('Diary', results.diary, item => `
            <div onclick="viewDiaryEntry(${item.id})" style="padding:12px; background:#f8f9fa; border-radius:10px; cursor:pointer; border:1px solid transparent; transition:all 0.2s;" onmouseover="this.style.borderColor='#dfe6e9'" onmouseout="this.style.borderColor='transparent'">
                <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                    <span style="font-weight:600; color:#2d3436; font-size:0.95rem;">${item.title}</span>
                    <span style="font-size:0.75rem; color:#b2bec3;">${item.date}</span>
                </div>
                <p style="font-size:0.85rem; color:#636e72; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.content}</p>
            </div>
        `);
    }

    if (results.events) {
        renderSection('Events', results.events, item => `
            <div style="padding:10px; background:#fff; border:1px solid #f1f2f6; border-radius:10px; display:flex; align-items:center; gap:12px;">
                <div style="width:36px; height:36px; background:#e3f2fd; color:#0984e3; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:0.9rem;"><i class="fa-regular fa-calendar"></i></div>
                <div>
                    <div style="font-weight:600; color:#2d3436; font-size:0.9rem;">${item.title}</div>
                    <div style="font-size:0.75rem; color:#b2bec3;">${item.startDate || item.date}</div>
                </div>
            </div>
        `);
    }

    if (results.todo) {
        renderSection('To-Do', results.todo, item => `
            <div style="padding:10px; background:#fff; border:1px solid #f1f2f6; border-radius:10px; display:flex; align-items:center; gap:10px;">
                <i class="fa-solid ${item.completed ? 'fa-check-circle' : 'fa-circle'}" style="color:${item.completed ? '#00b894' : '#dfe6e9'}; font-size:1rem;"></i>
                <span style="color:${item.completed ? '#b2bec3' : '#2d3436'}; text-decoration:${item.completed ? 'line-through' : 'none'}; font-size:0.9rem;">${item.title}</span>
            </div>
        `);
    }

    if (results.finance) {
        renderSection('Finance', results.finance, item => `
            <div style="padding:10px; background:#fff; border:1px solid #f1f2f6; border-radius:10px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <div style="font-weight:600; color:#2d3436; font-size:0.9rem;">${item.desc || item.category}</div>
                    <div style="font-size:0.75rem; color:#b2bec3;">${item.date}</div>
                </div>
                <div style="font-weight:700; font-size:0.9rem; color:${item.type === 'income' ? '#00b894' : '#d63031'};">
                    ${item.type === 'income' ? '+' : '-'}${parseInt(item.amount).toLocaleString()}
                </div>
            </div>
        `);
    }

    if (results.exercise) {
        renderSection('Exercise', results.exercise, item => `
            ${(() => {
                let mainText = item.activity;
                let subText = item.memo;
                if (item.memo && item.memo.toLowerCase().includes(term)) {
                    const parts = item.memo.split(/[\n,;]+/);
                    const matches = parts.filter(p => p.toLowerCase().includes(term));
                    if (matches.length > 0) mainText = matches.map(m => m.trim()).join(', ');
                    else mainText = item.memo;
                    subText = '';
                }
                return `
            <div style="padding:10px; background:#fff; border:1px solid #f1f2f6; border-radius:10px; display:flex; justify-content:space-between; align-items:center;">
                <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
                    <i class="fa-solid fa-dumbbell" style="color:#a29bfe;"></i>
                    <div style="display:flex; flex-direction:column; min-width:0;">
                        <span style="font-weight:600; color:#2d3436; font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${mainText}</span>
                        ${subText ? `<span style="font-size:0.8rem; color:#636e72; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${subText}</span>` : ''}
                    </div>
                </div>
                <span style="font-size:0.8rem; color:#636e72; white-space:nowrap; margin-left:10px;">${item.duration}m</span>
            </div>
                `;
            })()}
        `);
    }

    html += '</div>';
    modalBody.innerHTML = html;
};

window.updateFilterOptions = (viewName) => {
    const select = document.getElementById('filter-select');
    if (!select) return;

    let options = ['All'];
    if (viewName === 'diary' || viewName === 'todo') {
        options = ['All'];
    } else {
        const custom = window.customCategories.get(viewName);
        options = ['All', ...custom];
        // Handle special values for finance
        if (viewName === 'finance') options = ['All', 'Income', 'Expense', ...custom];
    }

    select.innerHTML = options.map(o => {
        const val = o === 'Income' ? 'income' : (o === 'Expense' ? 'expense' : o);
        return `<option value="${val}">${o}</option>`;
    }).join('');
    select.value = 'All';
};

// Helper to enforce mobile stats styling (Compact 3-column grid)
window.applyMobileStatsStyles = (ids) => {
    const firstEl = document.getElementById(ids[0]);
    if (!firstEl) return;

    let container = firstEl.parentElement;
    // Traverse up to find the container holding these stats
    for (let i = 0; i < 4; i++) {
        if (!container || container.classList.contains('view-section')) break;

        const hasAll = ids.every(id => container.querySelector('#' + id));
        if (hasAll) {
            container.classList.add('stats-container');
            Array.from(container.children).forEach(child => child.classList.add('stat-card'));
            break;
        }
        container = container.parentElement;
    }
};

// --- FINANCE CALENDAR LOGIC ---
let financeCalendarDate = new Date();

window.changeFinMonth = (dir) => {
    financeCalendarDate.setDate(1); // Prevent month skip on 31st
    financeCalendarDate.setMonth(financeCalendarDate.getMonth() + dir);
    if (Render.finance) Render.finance(); else renderFinanceCalendar();
};

window.resetFinCalendar = () => {
    financeCalendarDate = new Date();
    if (Render.finance) Render.finance(); else renderFinanceCalendar();
};

window.showCurrentMonthSummary = () => {
    const year = financeCalendarDate.getFullYear();
    const month = String(financeCalendarDate.getMonth() + 1).padStart(2, '0');
    window.openMonthlyFinanceModal(`${year}-${month}`);
};

// --- EVENTS WEEKLY NAVIGATION ---
let eventsWeekDate = new Date();

window.changeEventsWeek = (dir) => {
    eventsWeekDate.setDate(eventsWeekDate.getDate() + (dir * 7));
    Render.events();
};

// --- EVENTS VIEW MODES ---
let eventsViewMode = 'weekly'; // 'weekly' or 'all'

window.setEventsView = (mode) => {
    eventsViewMode = mode;

    // Update Toggle UI
    const btnWeekly = document.getElementById('btn-view-weekly');
    const btnList = document.getElementById('btn-view-list');

    if (btnWeekly && btnList) {
        if (mode === 'weekly') {
            btnWeekly.classList.add('active');
            btnWeekly.style.background = '#fff';
            btnWeekly.style.boxShadow = '0 2px 5px rgba(0,0,0,0.05)';
            btnWeekly.style.color = 'var(--text-dark)';

            btnList.classList.remove('active');
            btnList.style.background = 'transparent';
            btnList.style.boxShadow = 'none';
            btnList.style.color = '#636e72';
        } else {
            btnList.classList.add('active');
            btnList.style.background = '#fff';
            btnList.style.boxShadow = '0 2px 5px rgba(0,0,0,0.05)';
            btnList.style.color = 'var(--text-dark)';

            btnWeekly.classList.remove('active');
            btnWeekly.style.background = 'transparent';
            btnWeekly.style.boxShadow = 'none';
            btnWeekly.style.color = '#636e72';
        }
    }

    Render.events();
};

window.resetEventsWeek = () => {
    eventsWeekDate = new Date();
    Render.events();
};

window.renderFinanceCalendar = () => {
    const grid = document.getElementById('finance-calendar-grid');
    const header = document.getElementById('fin-cal-month');
    if (!grid || !header) return;
    const isMobile = window.innerWidth <= 768;

    const year = financeCalendarDate.getFullYear();
    const month = financeCalendarDate.getMonth();
    const today = new Date();

    header.textContent = financeCalendarDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    let html = `
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">S</div>
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">M</div>
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">T</div>
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">W</div>
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">T</div>
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">F</div>
        <div style="color:#b2bec3; font-size:0.9rem; text-align:center; font-weight:600; padding-bottom:5px;">S</div>
    `;

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const financeData = window.getFilteredData('finance');

    for (let i = 0; i < firstDay; i++) html += `<span></span>`;

    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const dayItems = financeData.filter(f => f.date === dateStr);
        let income = dayItems.filter(i => i.type === 'income').reduce((a, b) => a + parseInt(b.amount), 0);
        let expense = dayItems.filter(i => i.type !== 'income').reduce((a, b) => a + parseInt(b.amount), 0);

        let content = `<div style="font-weight:600; margin-bottom:4px; font-size:${isMobile ? '0.9rem' : '1.1rem'};">${i}</div>`;

        // Helper for dynamic font size & wrapping
        const getAmtStyle = (len) => {
            if (isMobile) {
                if (len > 6) return 'font-size:0.7rem; line-height:1; letter-spacing:-0.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;';
                return 'font-size:0.8rem; line-height:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;';
            }
            // iPad/Tablet - ?고듃 ?ш린 議곗젙
            if (len > 6) return 'font-size:0.8rem; line-height:1; letter-spacing:-0.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;';
            return 'font-size:0.9rem; line-height:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;';
        };

        const formatAmt = (val) => {
            if (isMobile) { // iPhone 모바일 화면
                if (val >= 1000000) return (val / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
                if (val >= 10000) return Math.round(val / 1000) + 'k';
            }
            // iPad/Tablet/Desktop 화면
            return val.toLocaleString();
        };

        if (income > 0) {
            const str = `+${formatAmt(income)}`;
            content += `<div style="${getAmtStyle(str.length)} color:#00b894;">${str}</div>`;
        }
        if (expense > 0) {
            const str = `-${formatAmt(expense)}`;
            content += `<div style="${getAmtStyle(str.length)} color:#d63031;">${str}</div>`;
        }

        const isToday = (today.getDate() === i && today.getMonth() === month && today.getFullYear() === year);
        html += `<div class="fin-date-cell" onclick="openFinanceDateMenu('${dateStr}')" style="min-height:${isMobile ? '35px' : '40px'}; min-width:0; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:start; padding:4px; border-radius:12px; border:1px solid ${isToday ? 'transparent' : '#f5f6fa'}; background:${isToday ? '#f0f3f4' : 'transparent'}; transition:all 0.2s;" onmouseover="this.style.background='#f8f9fa'; this.style.borderColor='var(--secondary-accent)'" onmouseout="this.style.background='${isToday ? '#f0f3f4' : 'transparent'}'; this.style.borderColor='${isToday ? 'transparent' : '#f5f6fa'}'">${content}</div>`;
    }
    grid.innerHTML = html;
};

window.toggleDiaryMonth = (header) => {
    const grid = header.nextElementSibling;
    const icon = header.querySelector('.fa-chevron-down');
    if (grid) {
        const isHidden = grid.classList.toggle('hidden');
        header.classList.toggle('collapsed');
        if (icon) {
            icon.style.transform = isHidden ? 'rotate(-90deg)' : 'rotate(0deg)';
        }
    }
};

window.setDiaryFilter = (filter) => {
    localStorage.setItem('diary_filter_pref', filter);
    Render.diary();
};

// --- EXERCISE LONG PRESS HANDLERS ---
window.exLongPressTimer = null;
window.exIsLongPress = false;

window.handleExTouchStart = (id) => {
    if (window.exLongPressTimer) clearTimeout(window.exLongPressTimer);
    window.exIsLongPress = false;
    window.exLongPressTimer = setTimeout(() => {
        window.exIsLongPress = true;
        if (navigator.vibrate) navigator.vibrate(50);
        deleteItem('exercise', id);
    }, 600);
};

window.handleExTouchEnd = () => {
    if (window.exLongPressTimer) {
        clearTimeout(window.exLongPressTimer);
        window.exLongPressTimer = null;
    }
};

window.handleExClick = (id) => {
    if (window.exIsLongPress) {
        window.exIsLongPress = false;
        return;
    }
    openEditExercise(id);
};

window.openDiaryWithAnimation = (el, id) => {
    el.classList.add('opening');
    setTimeout(() => {
        window.viewDiaryEntry(id);
        // Reset animation class after modal opens so it's ready when coming back
        setTimeout(() => el.classList.remove('opening'), 500);
    }, 400);
};

window.changeExCalendarMonth = (dir) => {
    if (!window.exCalendarDate) window.exCalendarDate = new Date();
    window.exCalendarDate.setDate(1);
    window.exCalendarDate.setMonth(window.exCalendarDate.getMonth() + dir);
    window.renderExerciseCalendar();
};

window.renderExerciseCalendar = () => {
    const grid = document.getElementById('ex-calendar-grid');
    const header = document.getElementById('ex-calendar-month-year');
    if (!grid || !header) return;

    const year = window.exCalendarDate.getFullYear();
    const month = window.exCalendarDate.getMonth();

    header.textContent = window.exCalendarDate.toLocaleString('default', { month: 'long', year: 'numeric' });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const list = window.getFilteredData('exercise');
    const activeDates = new Set(list.map(i => i.date));

    let html = `
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">S</div>
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">M</div>
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">T</div>
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">W</div>
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">T</div>
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">F</div>
        <div style="color:#b2bec3; font-size:0.8rem; padding-bottom:5px; font-weight:600;">S</div>
    `;

    for (let i = 0; i < firstDay; i++) html += `<span></span>`;

    const today = new Date();
    const isThisMonth = today.getFullYear() === year && today.getMonth() === month;

    for (let i = 1; i <= daysInMonth; i++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        const hasWorkout = activeDates.has(dateStr);
        const isToday = isThisMonth && today.getDate() === i;

        let bg = hasWorkout ? '#e3f2fd' : 'transparent';
        let color = hasWorkout ? '#0984e3' : 'var(--text-dark)';
        let border = isToday ? '1px solid var(--secondary-accent)' : '1px solid transparent';
        if (isToday && !hasWorkout) color = 'var(--secondary-accent)';

        html += `<div onclick="window.openDailyLogModal('${dateStr}', 'exercise')" style="aspect-ratio:1; display:flex; align-items:center; justify-content:center; background:${bg}; color:${color}; border:${border}; border-radius:12px; font-size:0.9rem; font-weight:${hasWorkout ? '700' : 'normal'}; cursor:pointer; transition:all 0.2s; position:relative;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">${i}${hasWorkout ? '<div style="position:absolute; bottom:4px; width:4px; height:4px; background:#0984e3; border-radius:50%;"></div>' : ''}</div>`;
    }
    grid.innerHTML = html;
};

// --- RENDERERS ---
Object.assign(Render, {
    diary: () => {
        const list = window.getFilteredData('diary');
        const container = document.getElementById('diary-list');
        const empty = document.getElementById('diary-empty');

        // If container doesn't exist, we're not on the diary page - skip rendering
        if (!container) return;

        const currentFilter = localStorage.getItem('diary_filter_pref') || 'all';

        let displayList = list;
        if (currentFilter !== 'all') {
            displayList = list.filter(item => (item.design || 'modern') === currentFilter);
        }

        // Inject Toolbar
        const toolbarHtml = `
            <div class="diary-toolbar" style="grid-column: 1 / -1; display: flex; justify-content: flex-end; align-items: center; margin-bottom: 10px;">
                <label style="font-size: 0.85rem; color: var(--text-light); margin-right: 8px; font-weight: 600;">Filter Design:</label>
                <select onchange="window.setDiaryFilter(this.value)" style="padding: 6px 12px; border-radius: 12px; border: 1px solid #dfe6e9; background: var(--card-white); color: var(--text-dark); font-size: 0.85rem; cursor: pointer; outline: none;">
                    <option value="all" ${currentFilter === 'all' ? 'selected' : ''}>All</option>
                    <option value="modern" ${currentFilter === 'modern' ? 'selected' : ''}>Modern</option>
                    <option value="bible" ${currentFilter === 'bible' ? 'selected' : ''}>Bible</option>
                    <option value="notebook" ${currentFilter === 'notebook' ? 'selected' : ''}>Notebook</option>
                </select>
            </div>
        `;

        container.innerHTML = toolbarHtml;

        if (displayList.length === 0) {
            if (empty) empty.classList.remove('hidden');
        } else {
            // Ensure selection state exists
            if (!window.diarySelectedIds) window.diarySelectedIds = [];

            if (empty) empty.classList.add('hidden');

            // Group by Month
            const grouped = displayList.reduce((acc, item) => {
                const month = item.date ? item.date.substring(0, 7) : 'Unknown';
                if (!acc[month]) acc[month] = [];
                acc[month].push(item);
                return acc;
            }, {});

            const months = Object.keys(grouped).sort().reverse();
            const currentMonth = new Date().toISOString().substring(0, 7);

            months.forEach(month => {
                const items = grouped[month];
                items.sort((a, b) => new Date(b.date) - new Date(a.date));

                let monthDisplay = month;
                if (month !== 'Unknown') {
                    const [y, m] = month.split('-');
                    const dateObj = new Date(parseInt(y), parseInt(m) - 1);
                    monthDisplay = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });
                }

                const isInitialOpen = month === currentMonth || window.currentSearchTerm;
                const isCollapsed = !isInitialOpen;

                const monthGroup = document.createElement('div');
                monthGroup.className = 'diary-month-group';

                // Add Shelf Header if needed or just label

                const gridHtml = items.map((item, index) => {
                    // Classic cover color variants
                    const itemDesign = item.design || 'modern';
                    const classicColors = ['design-classic-burgundy', 'design-classic-navy', 'design-classic-forest', 'design-classic-caramel', 'design-classic-slate', 'design-classic-wine', 'design-classic-teal', 'design-classic-charcoal'];
                    let designClass = (index % 2 === 0) ? 'book-color-purple' : 'book-color-black';

                    if (itemDesign === 'bible') designClass = 'design-bible';
                    else if (itemDesign === 'notebook') designClass = 'design-notebook';
                    else if (itemDesign === 'regular-book') designClass = 'design-classic ' + classicColors[item.id % classicColors.length];

                    return `
                        <div class="diary-book ${designClass}" onclick="window.openDiaryWithAnimation(this, ${item.id})">
                            <div class="book-bookmark"></div>
                            <div class="book-content">
                                <h3 class="book-title">${item.title}</h3>
                                <div class="book-footer" style="margin-top: auto; display: flex; align-items: center; justify-content: space-between;">
                                    <span>${item.date}</span>
                                    <div style="display: flex; align-items: center; gap: 8px;">
                                        ${item.weather ? `<i class="fa-solid ${window.getWeatherIcon ? window.getWeatherIcon(item.weather) : 'fa-sun'}" style="font-size:0.8rem; opacity:0.7;" title="${item.weather}"></i>` : ''}
                                        ${item.drawing ? '<i class="fa-solid fa-palette" style="font-size:0.8rem; opacity:0.7;" title="Handwritten"></i>' : ''}
                                    </div>
                                </div>
                            </div>
                            <div class="book-actions">
                                 <button class="action-btn edit" onclick="event.stopPropagation(); window.viewDiaryEntry(${item.id}, 0, null, true)" style="color: white; background: none; border: none; font-size: 1.1rem; cursor: pointer; text-shadow: 1px 1px 3px rgba(0,0,0,0.3); margin-right: 5px;"><i class="fa-solid fa-pen-to-square"></i></button>
                                 <button class="action-btn delete" onclick="event.stopPropagation(); deleteItem('diary', ${item.id})" style="color: white; background: none; border: none; font-size: 1.1rem; cursor: pointer; text-shadow: 1px 1px 3px rgba(0,0,0,0.3);"><i class="fa-solid fa-trash-can"></i></button>
                            </div>
                        </div>
                    `;
                }).join('');

                monthGroup.innerHTML = `
                    <div class="diary-month-header ${isCollapsed ? 'collapsed' : ''}" onclick="window.toggleDiaryMonth(this)" style="display:flex; align-items:center; gap:10px; cursor:pointer; margin-bottom:0; padding-bottom:10px; padding-left:10px;">
                        <i class="fa-solid fa-chevron-down" style="font-size:0.8rem; color:#b2bec3; transition:transform 0.2s; ${isCollapsed ? 'transform:rotate(-90deg);' : ''}"></i>
                        <h3 style="font-size:1.1rem; font-weight:700; color:var(--text-dark); margin:0;">${monthDisplay}</h3>
                        <span style="background:#f1f2f6; color:#636e72; padding:2px 8px; border-radius:10px; font-size:0.75rem; font-weight:600;">${items.length}</span>
                    </div>
                    <div class="diary-month-grid ${isCollapsed ? 'hidden' : ''}">
                        ${gridHtml}
                    </div>
                `;
                container.appendChild(monthGroup);
            });
        }
    },
    events: () => {
        const list = window.getFilteredData('events');
        list.sort((a, b) => {
            const dateA = a.startDate || a.date;
            const dateB = b.startDate || b.date;
            return parseLocalDate(dateA) - parseLocalDate(dateB);
        });
        const container = document.getElementById('events-weekly-grid');
        const empty = document.getElementById('events-empty');

        // If container doesn't exist, we're not on the events page - skip rendering
        if (!container) return;

        // Calculate Statistics
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const totalCount = list.length;
        const thisMonthCount = list.filter(e => {
            const d = parseLocalDate(e.startDate || e.date);
            return d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
        }).length;

        // Calculate Nearest D-Day
        let nearestDDay = 'N/A';
        const upcoming = list.filter(e => parseLocalDate(e.startDate || e.date) >= today);
        if (upcoming.length > 0) {
            const nearest = parseLocalDate(upcoming[0].startDate || upcoming[0].date);
            const diffTime = nearest - today;
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            nearestDDay = diffDays === 0 ? 'D-Day' : `D-${diffDays}`;
        }

        // Update Statistics UI
        if (document.getElementById('ev-stat-total')) document.getElementById('ev-stat-total').textContent = totalCount;
        if (document.getElementById('ev-stat-month')) document.getElementById('ev-stat-month').textContent = thisMonthCount;
        if (document.getElementById('ev-stat-dday')) document.getElementById('ev-stat-dday').textContent = nearestDDay;

        // Apply responsive classes
        if (window.applyMobileStatsStyles) window.applyMobileStatsStyles(['ev-stat-total', 'ev-stat-month', 'ev-stat-dday']);

        const listAllContainer = document.getElementById('events-list-all');
        const weekDisplay = document.getElementById('events-week-display');
        const weekNav = document.querySelector('.week-navigation-bar');

        if (eventsViewMode === 'weekly') {
            if (container) container.style.display = 'grid';
            if (listAllContainer) listAllContainer.style.display = 'none';
            if (weekNav) weekNav.style.display = 'flex';

            if (container && weekDisplay) {
                container.innerHTML = '';

                // Calculate Week (Sunday to Saturday)
                const curr = new Date(eventsWeekDate);
                const first = curr.getDate() - curr.getDay(); // Sunday
                const weekStart = new Date(curr.setDate(first));
                weekStart.setHours(0, 0, 0, 0);

                const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
                weekDisplay.textContent = `${monthNames[weekStart.getMonth()]} ${weekStart.getFullYear()}`;

                for (let i = 0; i < 7; i++) {
                    const dayDate = new Date(weekStart);
                    dayDate.setDate(weekStart.getDate() + i);
                    const dateStr = window.formatLocalDate(dayDate);
                    const dayName = dayDate.toLocaleDateString('en-US', { weekday: 'long' });
                    const isToday = dateStr === window.formatLocalDate(new Date());

                    // Filter events for this day
                    const dayEvents = list.filter(e => {
                        const start = e.startDate || e.date;
                        const end = e.endDate || e.date;
                        return dateStr >= start && dateStr <= end;
                    });

                    // Group by Category
                    const categorized = {};
                    dayEvents.forEach(e => {
                        const cat = e.category || 'Other';
                        if (!categorized[cat]) categorized[cat] = [];
                        categorized[cat].push(e);
                    });

                    let dayHtml = `
                        <div class="day-column ${isToday ? 'is-today' : ''}" onclick="openModal('events', null, '${dateStr}')" style="cursor: pointer;">
                            <div class="day-header">
                                <span class="day-name">${dayName}</span>
                                <span class="day-date">${dayDate.getDate()}</span>
                            </div>
                            <div class="day-events-list" style="display:flex; flex-direction:column; gap:10px;">
                    `;

                    Object.keys(categorized).forEach(cat => {
                        categorized[cat].forEach(e => {
                            const catColor = getCategoryColor(cat);
                            const catBg = getCategoryBg(cat);
                            const catIcon = getCategoryIcon(cat);

                            dayHtml += `
                                <div class="event-item-card" onclick="openModal('events', ${e.id})" style="--category-color: ${catColor}; --category-bg: ${catBg};">
                                    <span class="event-item-title">${e.title}</span>
                                    <div class="event-item-time">
                                        <i class="fa-solid ${catIcon}"></i>
                                        <span>${e.startDate === e.endDate ? 'All Day' : 'Event'}</span>
                                    </div>
                                    <span class="event-item-category" style="background:${catBg}; color:${catColor};">${cat}</span>
                                </div>
                            `;
                        });
                    });

                    if (dayEvents.length === 0) {
                        dayHtml += `<p style="font-size:0.75rem; color:#bdc3c7; text-align:center; margin-top:10px;">No events</p>`;
                    }

                    dayHtml += `
                            </div>
                        </div>
                    `;
                    container.innerHTML += dayHtml;
                }
            }
        } else {
            // ALL EVENTS LIST VIEW
            if (container) container.style.display = 'none';
            if (listAllContainer) {
                listAllContainer.style.display = 'flex';
                listAllContainer.innerHTML = '';
            }
            if (weekNav) weekNav.style.display = 'none';

            if (listAllContainer) {
                if (list.length === 0) {
                    listAllContainer.innerHTML = `<p style="text-align:center; color:#b2bec3; padding:40px;">No events found.</p>`;
                } else {
                    // Group by Year/Month for better readability
                    const months = {};
                    list.forEach(e => {
                        const d = parseLocalDate(e.startDate || e.date);
                        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                        if (!months[key]) months[key] = [];
                        months[key].push(e);
                    });

                    Object.keys(months).sort((a, b) => b.localeCompare(a)).forEach(monthKey => {
                        const items = months[monthKey];
                        const [y, m] = monthKey.split('-');
                        const monthName = new Date(y, m - 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

                        let monthHtml = `
                            <div class="list-month-group" style="margin-bottom:20px;">
                                <h3 style="font-size:1rem; font-weight:700; color:#2d3436; margin-bottom:12px; padding-left:5px;">${monthName}</h3>
                                <div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap:15px;">
                        `;

                        items.forEach(e => {
                            const catColor = getCategoryColor(e.category);
                            const catBg = getCategoryBg(e.category);
                            const catIcon = getCategoryIcon(e.category);
                            const startStr = e.startDate || e.date;
                            const endStr = e.endDate || e.date;
                            const range = startStr === endStr ? startStr : `${startStr} ~ ${endStr}`;

                            monthHtml += `
                                <div class="event-item-card list-mode" onclick="openModal('events', ${e.id})" style="--category-color: ${catColor}; --category-bg: ${catBg}; padding:15px;">
                                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                                        <span class="event-item-title" style="font-size:1rem; font-weight:700;">${e.title}</span>
                                        <span class="event-item-category" style="background:${catBg}; color:${catColor}; font-size:0.7rem;">${e.category || 'Other'}</span>
                                    </div>
                                    <div class="event-item-time" style="font-size:0.85rem; color:#636e72;">
                                        <i class="fa-solid fa-calendar-days" style="margin-right:5px;"></i>
                                        <span>${range}</span>
                                    </div>
                                    ${e.desc ? `<p style="margin-top:8px; font-size:0.8rem; color:#b2bec3; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${e.desc}</p>` : ''}
                                </div>
                            `;
                        });

                        monthHtml += `
                                </div>
                            </div>
                        `;
                        listAllContainer.innerHTML += monthHtml;
                    });
                }
            }
        }

        if (list.length === 0) {
            if (empty) empty.style.display = 'flex';
        } else {
            if (empty) empty.style.display = 'none';
        }
    },
    todo: () => {
        // Perform daily cleanup (delete overdue & old completed tasks)
        if (window.performDailyCleanup) window.performDailyCleanup(false);

        const list = window.getFilteredData('todo');

        // Sort: Pending items first, Completed items last
        list.sort((a, b) => {
            if (!!a.completed === !!b.completed) return 0;
            return !!a.completed ? 1 : -1;
        });

        const container = document.getElementById('todo-sticky-container');
        const empty = document.getElementById('todo-empty');

        // If container doesn't exist, we're not on the todo page - skip rendering
        if (!container) return;

        // Ensure container supports absolute positioning for draggable notes
        container.style.position = 'relative';
        container.style.minHeight = '80vh';

        // Calculate Statistics
        const total = list.length;
        const done = list.filter(t => t.completed).length;
        const pending = total - done;

        // Update Statistics UI
        if (document.getElementById('todo-stat-total')) document.getElementById('todo-stat-total').textContent = total;
        if (document.getElementById('todo-stat-done')) document.getElementById('todo-stat-done').textContent = done;
        if (document.getElementById('todo-stat-pending')) document.getElementById('todo-stat-pending').textContent = pending;

        // Apply responsive classes
        if (window.applyMobileStatsStyles) window.applyMobileStatsStyles(['todo-stat-total', 'todo-stat-done', 'todo-stat-pending']);

        container.innerHTML = '';

        if (list.length === 0) {
            if (empty) empty.style.display = 'flex';
        } else {
            if (empty) empty.style.display = 'none';

            // Random color and rotation generators
            const bgColors = ['color-yellow', 'color-blue', 'color-pink', 'color-green', 'color-gray', 'color-peach', 'color-lavender', 'color-mint', 'color-sky', 'color-rose', 'color-cream', 'color-lilac', 'color-lemon', 'color-azure'];
            const tapeColors = ['tape-pink', 'tape-blue', 'tape-green', 'tape-purple'];

            const getRandomColor = () => bgColors[Math.floor(Math.random() * bgColors.length)];
            const getRandomTape = () => tapeColors[Math.floor(Math.random() * tapeColors.length)];
            const getRandomRotation = () => (Math.random() * 4 - 2).toFixed(2); // -2 to 2 degrees
            const getRandomTapeRotation = () => (Math.random() * 10 - 5).toFixed(2); // -5 to 5 degrees

            // Persist visual styles
            const allTodos = DataManager.get('todo');
            let hasUpdates = false;
            const styleMap = {};

            allTodos.forEach(t => {
                let changed = false;
                if (!t.bgColor) { t.bgColor = getRandomColor(); changed = true; }
                if (!t.tapeColor) { t.tapeColor = getRandomTape(); changed = true; }
                if (!t.rotation) { t.rotation = getRandomRotation(); changed = true; }
                if (!t.tapeRotation) { t.tapeRotation = getRandomTapeRotation(); changed = true; }

                if (changed) hasUpdates = true;
                styleMap[t.id] = t;
            });

            if (hasUpdates) {
                DataManager.set('todo', allTodos);
            }

            // Add Arrange Button
            const toolbarHtml = `
                <div style="position:absolute; top:10px; right:10px; z-index:50;">
                    <button onclick="window.arrangeTodosCascade()" style="background:rgba(255,255,255,0.8); backdrop-filter:blur(5px); border:1px solid #eee; padding:6px 12px; border-radius:8px; font-weight:600; color:#636e72; cursor:pointer; font-size:0.8rem; box-shadow:0 2px 5px rgba(0,0,0,0.05);"><i class="fa-solid fa-layer-group"></i> Arrange</button>
                </div>
            `;

            container.innerHTML = toolbarHtml + list.map(item => {
                const saved = styleMap[item.id] || item;
                const bgColor = saved.bgColor || getRandomColor();
                const tapeColor = saved.tapeColor || getRandomTape();
                const rotation = saved.rotation || getRandomRotation();
                const tapeRotation = saved.tapeRotation || getRandomTapeRotation();
                const displayDate = item.createdDate || item.dueDate || new Date().toISOString().split('T')[0];
                const hasImage = item.image && item.image.length > 10;

                // --- Checklist Content Parsing ---
                let contentPartial = '';
                if (item.content) {
                    const lines = item.content.split('\n');
                    const checklistItems = lines.filter(l => l.trim().match(/^\[[ xX]\]/));
                    const hasMore = lines.length > checklistItems.length;

                    if (checklistItems.length > 0) {
                        contentPartial = checklistItems.map((line, idx) => {
                            const isChecked = !!line.match(/^\[[xX]\]/);
                            const text = line.replace(/^\[[ xX]\]/, '').trim();
                            // Find real index in original lines for toggling
                            const realIdx = lines.indexOf(line);
                            return `
                                <div style="display:flex; align-items:center; gap:5px; margin-bottom:2px; color:rgba(0,0,0,0.6);">
                                    <i class="fa-regular ${isChecked ? 'fa-square-check' : 'fa-square'}" 
                                       onclick="event.stopPropagation(); window.toggleTodoItem(${item.id}, ${realIdx})"
                                       style="cursor:pointer; color:${isChecked ? 'var(--secondary-accent)' : 'inherit'}; font-size: 1.1em;"></i>
                                    <span style="text-decoration:${isChecked ? 'line-through' : 'none'}; opacity:${isChecked ? 0.6 : 1}; font-size: 1.1em;">${text}</span>
                                </div>
                            `;
                        }).join('');
                        if (hasMore) contentPartial += `<div style="font-size:0.8em; opacity:0.5; margin-left:18px;">...</div>`;
                    } else {
                        contentPartial = `<div style="font-size:0.9em; opacity:0.7;">${item.content.substring(0, 60)}${item.content.length > 60 ? '...' : ''}</div>`;
                    }
                }

                const hasChecklist = item.content && item.content.match(/\[[ xX]\]/); // Used in click handler
                const todoModeClass = hasChecklist ? '' : 'todo-mode';
                let sizeStyle = (item.width && item.height) ? `width:${item.width}; height:${item.height};` : '';
                if (item.fontSize) sizeStyle += ` font-size:${item.fontSize};`;

                // Position Style (Absolute if coordinates exist)
                let posStyle = '';
                if (item.x !== undefined && item.y !== undefined) {
                    posStyle = `position:absolute; left:${item.x}px; top:${item.y}px; z-index:${item.zIndex || 10}; margin:0;`;
                } else {
                    posStyle = `position:relative;`;
                }

                // Determine content based on image presence
                let noteBody = '';
                const controlColor = hasImage ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.6)'; // Increased opacity
                const controlShadow = hasImage ? '0 1px 3px rgba(0,0,0,0.5)' : 'none';
                const checkColor = item.completed ? 'var(--secondary-accent)' : (hasImage ? 'rgba(255,255,255,0.9)' : 'rgba(0,0,0,0.2)');

                if (hasImage) {
                    noteBody = `
                        <div style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:1; overflow:hidden; border-radius: 2px;">
                            <img src="${item.image}" draggable="false" style="width:100%; height:100%; object-fit:cover; opacity:${item.completed ? 0.6 : 1}; filter: ${item.completed ? 'grayscale(100%)' : 'none'};">
                        </div>
                    `;
                } else {
                    const isTitleOnly = !item.content || item.content.trim() === '';
                    if (isTitleOnly) {
                        noteBody = `
                            <div style="display:flex; flex-direction:column; justify-content:center; align-items:center; height:calc(100% - 30px); text-align:center;">
                                <div class="sticky-note-title" style="text-decoration: ${item.completed ? 'line-through' : 'none'}; opacity: ${item.completed ? 0.6 : 1}; font-size: 2.5em; font-weight: 400; line-height:1.1; padding:0 10px;">${item.title}</div>
                            </div>
                            <div class="sticky-note-date">${displayDate}</div>
                        `;
                    } else {
                        noteBody = `
                            <div class="sticky-note-title" style="text-decoration: ${item.completed ? 'line-through' : 'none'}; opacity: ${item.completed ? 0.6 : 1}; font-size: 1.5em; font-weight: 400;">${item.title}</div>
                            <div class="sticky-note-content" style="font-size: 1em;">
                                ${contentPartial}
                            </div>
                            <div class="sticky-note-date">${displayDate}</div>
                        `;
                    }
                }

                return `
                    <div class="sticky-note ${bgColor} ${tapeColor} ${item.completed ? 'completed' : ''} ${todoModeClass}" 
                         style="--note-rotate: ${rotation}deg; --tape-rotate: ${tapeRotation}deg; ${item.completed ? 'opacity: 0.8;' : ''}; ${sizeStyle} ${posStyle}"
                         data-id="${item.id}" ondragstart="return false;">
                        <div class="sticky-controls" style="position:absolute; top:10px; right:10px; display:flex; gap:12px; z-index:5;">
                            <div style="font-size:1rem; color:${controlColor}; text-shadow:${controlShadow}; cursor:pointer; padding:5px;" onclick="event.stopPropagation(); window.openModal('todo', ${item.id})">
                                <i class="fa-solid fa-pen"></i>
                            </div>
                            <div style="font-size:1rem; color:${controlColor}; text-shadow:${controlShadow}; cursor:pointer; padding:5px;" onclick="event.stopPropagation(); window.deleteItem('todo', ${item.id})">
                                <i class="fa-solid fa-trash"></i>
                            </div>
                        </div>
                        ${item.isPriority ? '<div class="thumbtack-3d"></div>' : ''}
                        ${noteBody}
                    </div>
                `;
            }).join('');

            // Initialize resize and drag handles
            container.querySelectorAll('.sticky-note').forEach(el => {
                const id = el.dataset.id;
                window.enableStickyResize(el, id);
                window.enableStickyDrag(el, id);

                // Handle Click (differentiate from drag)
                let clickTimeout = null;
                el.addEventListener('click', (e) => {
                    if (el.dataset.isDragging === 'true') {
                        el.dataset.isDragging = 'false'; // Reset
                        return;
                    }
                    // Ignore clicks on controls
                    if (e.target.closest('.fa-circle-check') || e.target.closest('.fa-circle') ||
                        e.target.closest('.fa-trash') ||
                        e.target.closest('.sticky-resize-handle') || e.target.closest('.fa-square') || e.target.closest('.fa-square-check')) return;

                    if (clickTimeout) {
                        clearTimeout(clickTimeout);
                        clickTimeout = null;
                        window.openModal('todo', id);
                    } else {
                        clickTimeout = setTimeout(() => {
                            clickTimeout = null;
                            const item = list.find(i => i.id == id);
                            if (item) {
                                window.toggleTodo(item.id);
                            }
                        }, 250);
                    }
                });
            });
        }
    },
    finance: () => {
        const list = window.getFilteredData('finance');
        list.sort((a, b) => new Date(b.date) - new Date(a.date));

        // 1. Calculate Totals
        let totalIncome = 0;
        let totalExpense = 0;

        // Expense Breakdown Data
        const expenseMap = {};

        // Get current calendar month for breakdown
        const breakdownYear = financeCalendarDate.getFullYear();
        const breakdownMonth = financeCalendarDate.getMonth();

        // Cash Flow Data (Daily Balance Trend - Last 30 Days)
        const today = new Date();
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(today.getDate() - 30);

        const monthlyData = {}; // For Bar Chart
        const dateMap = {}; // 'YYYY-MM-DD' -> Balance Change

        let cashFlow30 = 0; // Track 30-day cash flow

        list.forEach(item => {
            const amt = parseFloat(item.amount);
            const d = parseLocalDate(item.date);

            // Filter Totals by Month
            if (d.getFullYear() === breakdownYear && d.getMonth() === breakdownMonth) {
                if (item.type === 'income') {
                    totalIncome += amt;
                } else {
                    totalExpense += amt;
                    // Category Sum
                    const categoryName = (item.category || 'Other').trim();
                    expenseMap[categoryName] = (expenseMap[categoryName] || 0) + amt;
                }
            }

            // Map for Trend Chart
            if (new Date(item.date) >= thirtyDaysAgo) {
                const dateKey = item.date;
                const change = item.type === 'income' ? amt : -amt;
                dateMap[dateKey] = (dateMap[dateKey] || 0) + change;
                cashFlow30 += change;
            }

            // Group by Month for Bar Chart
            const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyData[monthKey]) monthlyData[monthKey] = { income: 0, expense: 0 };
            if (item.type === 'income') monthlyData[monthKey].income += amt;
            else monthlyData[monthKey].expense += amt;
        });

        const totalBalance = totalIncome - totalExpense;

        // Update DOM - Balance Card
        const balEl = document.getElementById('fin-total-balance');
        const incEl = document.getElementById('fin-total-income');
        const expEl = document.getElementById('fin-total-expense');

        // If balance element doesn't exist, we're not on the finance page - skip rendering
        if (!balEl) return;

        // Helper to update label/icon for Finance Stats
        const updateFinStat = (el, label, value, icon, color) => {
            if (!el) return;
            el.textContent = value;
            el.style.color = color || '';

            const card = el.closest('.stat-card') || el.parentElement;
            if (card) {
                // Logic updated for new HTML structure: Labels are static in HTML now
                // We just update the value text content
            }
        };

        if (balEl) updateFinStat(balEl, 'Total Balance', '₩' + totalBalance.toLocaleString(), 'fa-wallet');
        if (incEl) updateFinStat(incEl, 'Income', '₩' + totalIncome.toLocaleString(), 'fa-arrow-up', null);
        if (expEl) updateFinStat(expEl, 'Expense', '₩' + totalExpense.toLocaleString(), 'fa-arrow-down', null);

        // --- MONTHLY BUDGET CARD ---
        const budget = parseInt(localStorage.getItem('finance_monthly_budget') || 0);
        const now = new Date();
        const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        // Calculate this month's expense from full list (absolute, ignoring current search filters)
        const allFinance = DataManager.get('finance');
        const thisMonthExpense = allFinance
            .filter(i => i.type !== 'income' && i.date && i.date.startsWith(thisMonthKey))
            .reduce((a, b) => a + parseInt(b.amount), 0);

        // Find injection point (after stats row)
        const statsRow = document.querySelector('.finance-stats-row');
        if (statsRow) {
            let budgetCard = document.getElementById('finance-budget-card');
            if (!budgetCard) {
                budgetCard = document.createElement('div');
                budgetCard.id = 'finance-budget-card';
                budgetCard.className = 'card';
                budgetCard.style.marginBottom = '25px';
                budgetCard.style.animation = 'fadeIn 0.5s ease';
                // Insert after stats row
                statsRow.parentNode.insertBefore(budgetCard, statsRow.nextSibling);
            }

            const pct = budget > 0 ? Math.min(100, Math.round((thisMonthExpense / budget) * 100)) : 0;
            const isOver = thisMonthExpense > budget && budget > 0;
            const color = isOver ? '#d63031' : (pct > 85 ? '#fdcb6e' : '#00b894');
            const remaining = budget - thisMonthExpense;

            budgetCard.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                    <div style="display:flex; align-items:center; gap:12px;">
                        <div style="width:45px; height:45px; border-radius:12px; background:${isOver ? '#fff5f5' : '#e6fffa'}; color:${color}; display:flex; align-items:center; justify-content:center; font-size:1.3rem;">
                            <i class="fa-solid fa-sack-dollar"></i>
                        </div>
                        <div>
                            <h3 style="font-size:1.1rem; font-weight:700; margin:0; color:var(--text-dark);">Monthly Budget</h3>
                            <p style="font-size:0.85rem; color:var(--text-light); margin:0;">${now.toLocaleString('default', { month: 'long' })} Status</p>
                        </div>
                    </div>
                    <button onclick="window.setMonthlyBudget()" style="background:var(--bg-light); border:none; padding:8px 16px; border-radius:10px; cursor:pointer; font-weight:600; color:var(--text-dark); font-size:0.9rem; transition:all 0.2s; box-shadow:0 2px 5px rgba(0,0,0,0.05);">
                        <i class="fa-solid fa-gear" style="margin-right:6px; color:#b2bec3;"></i> ${budget > 0 ? 'Edit Budget' : 'Set Budget'}
                    </button>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:8px;">
                    ${budget > 0 ? `
                        <div style="display:flex; flex-direction:column;">
                             <span style="font-size:0.8rem; color:var(--text-light); font-weight:600; margin-bottom:-2px;">${remaining < 0 ? 'Over by' : 'Left'}</span>
                             <span style="font-size:1.6rem; font-weight:800; color:${remaining < 0 ? '#d63031' : '#00b894'};">₩${Math.abs(remaining).toLocaleString()}</span>
                        </div>
                        <div style="text-align:right;">
                            <span style="font-size:0.9rem; color:var(--text-light); font-weight:600;">Budget: ₩${budget.toLocaleString()}</span>
                            <div style="font-size:0.8rem; color:${color}; font-weight:600;">Spent: ₩${thisMonthExpense.toLocaleString()}</div>
                        </div>
                    ` : `
                        <span style="font-size:1.6rem; font-weight:800; color:${color};">₩${thisMonthExpense.toLocaleString()}</span>
                        <div style="text-align:right;">
                            <span style="font-size:0.9rem; color:var(--text-light); font-weight:600;">No Budget Set</span>
                        </div>
                    `}
                </div>
                <div style="width:100%; height:10px; background:var(--bg-light); border-radius:5px; overflow:hidden; position:relative;">
                    <div style="width:${pct}%; height:100%; background:${color}; border-radius:5px; transition:width 0.6s cubic-bezier(0.4, 0, 0.2, 1);"></div>
                </div>
                ${isOver ? `<div style="margin-top:10px; display:flex; align-items:center; gap:8px; color:#d63031; font-size:0.9rem; font-weight:600; background:#fff5f5; padding:8px 12px; border-radius:8px;"><i class="fa-solid fa-triangle-exclamation"></i> Warning: Budget exceeded!</div>` : ''}
            `;
        }

        // Update DOM - Recent List
        const recentList = document.getElementById('finance-recent-list');
        const empty = document.getElementById('finance-empty');

        if (recentList) {
            recentList.innerHTML = '';
            if (list.length === 0) {
                if (empty) empty.classList.remove('hidden');
            } else {
                if (empty) empty.classList.add('hidden');
                list.slice(0, 5).forEach(item => {
                    const isIncome = item.type === 'income';
                    recentList.innerHTML += `
                        <div class="list-row-item">
                            <div class="row-left">
                                <div class="row-icon"><i class="fa-solid fa-${isIncome ? 'arrow-up' : 'arrow-down'}" style="color:${isIncome ? '#27ae60' : '#c0392b'}"></i></div>
                                <div class="row-info">
                                    <h4>${item.desc}</h4>
                                    <p>${item.date} • ${item.category || 'General'}</p>
                                </div>
                            </div>
                             <div style="font-weight:700; color:${isIncome ? '#27ae60' : '#c0392b'}">
                                ${isIncome ? '+' : '-'}${parseInt(item.amount).toLocaleString()}
                            </div>
                            <button onclick="deleteItem('finance', ${item.id})" style="border:none;background:none;color:#aaa;cursor:pointer;margin-left:10px;"><i class="fa-solid fa-trash"></i></button>
                        </div>
                      `;
                });
            }
        }

        // --- CHARTS ---
        // 1. Finance Calendar (Replaces Cash Flow)
        window.renderFinanceCalendar();

        // 2. Breakdown (Doughnut)
        const pieCanvas = document.getElementById('financeBreakdownChart');

        const isDark = document.body.classList.contains('dark-mode');
        const textColor = isDark ? '#e0e0e0' : '#2d3436';
        const gridColor = isDark ? '#374151' : '#f1f2f6';
        const mutedColor = isDark ? '#9ca3af' : '#b2bec3';

        if (pieCanvas) {
            let parent = pieCanvas.parentElement;
            // Fix: Check if we are inside our custom wrapper from a previous render to prevent nesting
            const wrapper = pieCanvas.closest('.fin-breakdown-wrapper');
            if (wrapper) {
                parent = wrapper.parentElement;
            }
            // Remove restrictive class if present to allow auto height for legend
            parent.classList.remove('chart-wrapper-responsive');
            parent.style.height = 'auto';
            parent.style.minHeight = '250px';

            // Prepare Data
            let dataEntries = Object.entries(expenseMap).map(([k, v]) => ({ cat: k, val: v }));
            dataEntries.sort((a, b) => b.val - a.val);

            const totalExp = dataEntries.reduce((acc, curr) => acc + curr.val, 0);
            const baseColors = ['#6c5ce7', '#00b894', '#ff7675', '#fdcb6e', '#0984e3', '#e17055', '#00cec9', '#636e72'];
            const bgColors = dataEntries.map((_, i) => baseColors[i % baseColors.length]);

            if (window.finPieChart) window.finPieChart.destroy();
            window.finPieChart = null;

            // Generate Legend HTML
            let legendHtml = dataEntries.map((item, i) => {
                const pct = totalExp > 0 ? Math.round((item.val / totalExp) * 100) : 0;
                const color = bgColors[i];
                return `
                    <div style="margin-bottom:12px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:4px; font-size:0.9rem;">
                            <div style="display:flex; align-items:center; gap:8px;">
                                <div style="width:10px; height:10px; border-radius:50%; background:${color};"></div>
                                <span style="color:${textColor}; font-weight:600;">${item.cat}</span>
                            </div>
                            <div style="text-align:right;">
                                <span style="color:${textColor}; font-weight:700;">₩${item.val.toLocaleString()}</span>
                            </div>
                        </div>
                        <div style="display:flex; align-items:center; gap:10px;">
                            <div style="flex:1; height:6px; background:${gridColor}; border-radius:3px; overflow:hidden;">
                                <div style="width:${pct}%; height:100%; background:${color}; border-radius:2px;"></div>
                            </div>
                            <span style="font-size:0.8rem; color:${mutedColor}; font-weight:600; min-width:30px; text-align:right;">${pct}%</span>
                        </div>
                    </div>
                `;
            }).join('');

            if (dataEntries.length === 0) legendHtml = `<p style="color:${mutedColor}; text-align:center; padding:20px;">No expenses recorded.</p>`;

            // Inject Custom Layout
            parent.innerHTML = `
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:15px; width:100%;">
                <div class="fin-breakdown-wrapper" style="display:flex; flex-wrap:wrap; align-items:center; gap:15px; width:100%;">
                    <div style="flex:1; min-width:220px; position:relative; height:240px; display:flex; justify-content:center; align-items:center;">
                        <canvas id="financeBreakdownChart"></canvas>
                        <div style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); text-align:center; pointer-events:none;">
                            <div style="font-size:0.85rem; color:${mutedColor}; font-weight:600; text-transform:uppercase; letter-spacing:1px;">Total</div>
                            <div style="font-size:1.3rem; font-weight:800; color:${textColor};">₩${totalExp.toLocaleString()}</div>
                        </div>
                    </div>
                    <div style="flex:1; min-width:220px; max-height:240px; overflow-y:auto; padding-right:5px;">
                        ${legendHtml}
                    </div>
                </div>
            `;

            const newCanvas = document.getElementById('financeBreakdownChart');

            window.finPieChart = new Chart(newCanvas.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: dataEntries.map(d => d.cat),
                    datasets: [{
                        data: dataEntries.map(d => d.val),
                        backgroundColor: bgColors,
                        borderWidth: 0,
                        hoverOffset: 5,
                        borderRadius: 5,
                        spacing: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '75%',
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(45, 52, 54, 0.9)',
                            titleColor: isDark ? '#2d3436' : '#fff',
                            bodyColor: isDark ? '#2d3436' : '#fff',
                            padding: 12,
                            cornerRadius: 8,
                            callbacks: {
                                label: function (context) {
                                    const val = context.raw;
                                    const pct = totalExp > 0 ? Math.round((val / totalExp) * 100) : 0;
                                    return ` ${context.label}: ₩${val.toLocaleString()} (${pct}%)`;
                                }
                            }
                        }
                    },
                    layout: { padding: 10 }
                }
            });
        }

        // 3. Monthly Income vs Expense (Bar Chart)
        let barCanvas = document.getElementById('financeBarChart');
        if (!barCanvas) {
            // Auto-inject canvas if not present
            const calendarGrid = document.getElementById('finance-calendar-grid');
            if (calendarGrid) {
                // Find the card container of the flow chart to insert after
                let target = calendarGrid.closest('.card') || calendarGrid.parentElement;
                let foundCard = false;

                while (target && !target.classList.contains('view-section') && target.tagName !== 'BODY') {
                    if (target.style.boxShadow || target.classList.contains('chart-card')) {
                        foundCard = true;
                        break;
                    }
                    target = target.parentElement;
                }

                if (target) {
                    const container = document.createElement('div');

                    // Default card style
                    let cardStyle = 'background:white; padding:20px; border-radius:20px; margin-bottom:20px; box-shadow:0 4px 15px rgba(0,0,0,0.03);';
                    if (foundCard && target.style.cssText) {
                        cardStyle = target.style.cssText;
                    }

                    container.style.cssText = cardStyle;
                    container.classList.add('fin-card-monthly');
                    container.style.marginTop = '20px';
                    container.style.marginBottom = '10px';
                    container.style.paddingBottom = '0';
                    container.innerHTML = `
                        <h4 style="font-weight:700; color:var(--text-dark); margin-bottom:10px;">Monthly Net Savings</h4>
                        <div class="chart-wrapper-responsive" style="height:220px; position:relative;">
                            <canvas id="financeBarChart"></canvas>
                        </div>
                    `;

                    if (foundCard && target.parentNode) {
                        target.parentNode.insertBefore(container, target.nextSibling);
                    } else if (target.classList.contains('view-section')) {
                        target.appendChild(container);
                    }

                    barCanvas = document.getElementById('financeBarChart');
                }
            }
        }

        if (barCanvas) {
            const sortedMonths = Object.keys(monthlyData).sort();
            const recentMonths = sortedMonths.slice(-6); // Show last 6 months

            const labels = recentMonths.map(m => {
                const [y, mo] = m.split('-');
                const date = new Date(y, mo - 1);
                return date.toLocaleString('default', { month: 'short' });
            });

            if (window.finBarChart) window.finBarChart.destroy();

            const ctx = barCanvas.getContext('2d');

            window.finBarChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Income',
                            data: recentMonths.map(m => monthlyData[m].income),
                            backgroundColor: '#00b894',
                            borderRadius: 4,
                            barPercentage: 0.9,
                            categoryPercentage: 0.8
                        },
                        {
                            label: 'Expense',
                            data: recentMonths.map(m => monthlyData[m].expense),
                            backgroundColor: '#d63031',
                            borderRadius: 4,
                            barPercentage: 0.9,
                            categoryPercentage: 0.8
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            align: 'end',
                            labels: { usePointStyle: true, boxWidth: 8, font: { size: 11 }, color: textColor }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(45, 52, 54, 0.9)',
                            padding: 10,
                            cornerRadius: 8,
                            callbacks: {
                                label: function (context) {
                                    let label = context.dataset.label || '';
                                    if (label) label += ': ';
                                    if (context.parsed.y !== null) label += '₩' + context.parsed.y.toLocaleString();
                                    return label;
                                }
                            }
                        }
                    },
                    onHover: (event, chartElement) => {
                        event.native.target.style.cursor = chartElement.length ? 'pointer' : 'default';
                    },
                    onClick: (e, elements) => {
                        if (elements.length > 0) {
                            const idx = elements[0].index;
                            const monthKey = recentMonths[idx];
                            window.openMonthlyFinanceModal(monthKey);
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor, borderDash: [5, 5] },
                            border: { display: false },
                            ticks: {
                                color: mutedColor,
                                font: { size: 10 },
                                callback: function (value) {
                                    if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M';
                                    if (value >= 1000) return (value / 1000).toFixed(0) + 'k';
                                    return value;
                                }
                            }
                        },
                        x: {
                            grid: { display: false },
                            border: { display: false },
                            ticks: { font: { size: 11 }, color: mutedColor }
                        }
                    },
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    }
                }
            });
        }
    },
    exercise: () => {
        if (ViewRender && ViewRender.exercise) {
            ViewRender.exercise();
        }
    },
    calendar: () => renderCalendar(),
    dashboard: () => {
        const targetYear = currentDate.getFullYear();
        const targetMonth = currentDate.getMonth();

        // 1. Calculate Stats
        const todos = window.getFilteredData('todo');
        const completedCount = todos.filter(t => {
            if (!t.completed) return false;
            if (t.completedDate) {
                const d = parseLocalDate(t.completedDate);
                return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
            }
            return false;
        }).length;

        const exercises = window.getFilteredData('exercise');
        const monthlyExercises = exercises.filter(e => {
            const d = parseLocalDate(e.date);
            return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
        });
        const totalMins = monthlyExercises.reduce((acc, curr) => acc + (parseInt(curr.duration || 0)), 0);

        const finances = window.getFilteredData('finance');
        const monthlyFinances = finances.filter(f => {
            const d = parseLocalDate(f.date);
            return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
        });
        const balance = monthlyFinances.reduce((acc, curr) => {
            const amt = parseFloat(curr.amount);
            return curr.type === 'income' ? acc + amt : acc - amt;
        }, 0);

        // 2. Identify and Prepare Containers
        const view = document.getElementById('view-dashboard');
        if (!view) return;

        let contentWrapper = view.querySelector('.dashboard-custom-layout');
        if (!contentWrapper) {
            contentWrapper = document.createElement('div');
            contentWrapper.className = 'dashboard-custom-layout';
            view.innerHTML = '';
            view.appendChild(contentWrapper);
        }

        // Apply Premium Layout structure
        contentWrapper.innerHTML = `
            <div class="dashboard-top-section">
                <div class="stats-vertical-group" id="dash-stats-col"></div>
                <div class="card chart-section" id="dash-chart-card" style="display: flex; flex-direction: column;">
                    <div class="card-header">
                        <h3 id="chart-title">Activity Trend</h3>
                        <select class="dropdown" onchange="window.updateDashboardChartType(this.value)">
                            <option value="exercise">Exercise (min)</option>
                            <option value="finance">Finance (₩)</option>
                            <option value="todo">Tasks (count)</option>
                            <option value="timeline">Timeline View</option>
                        </select>
                    </div>
                    <div class="chart-wrapper-responsive" style="flex: 1; min-height: 0; position: relative;">
                        <canvas id="activityChart"></canvas>
                    </div>
                </div>
                <div class="dash-right-col" id="dash-right-col" style="display:flex; flex-direction:column; gap:25px;">
                    <div id="dash-weather-card"></div>
                    <div id="mini-calendar-widget" class="card" style="padding: 20px; display: flex; flex-direction: column;">
                        <div class="calendar-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                            <button onclick="changeMonth(-1)" style="border: none; background: none; cursor: pointer; color: #b2bec3; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: background 0.2s;"><i class="fa-solid fa-chevron-left" style="font-size: 0.8rem;"></i></button>
                            <h4 id="mini-calendar-month" style="margin: 0; font-size: 1rem; font-weight: 800; color: #2d3436;">Month</h4>
                            <button onclick="changeMonth(1)" style="border: none; background: none; cursor: pointer; color: #b2bec3; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; transition: background 0.2s;"><i class="fa-solid fa-chevron-right" style="font-size: 0.8rem;"></i></button>
                        </div>
                        <div id="mini-calendar-grid" class="mini-calendar-grid" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; text-align: center;"></div>
                    </div>
                </div>
            </div>
            <div class="dashboard-bottom-section">
                <div class="card events-section" id="dash-events-card">
                    <div class="card-header">
                        <h3>Events</h3>
                        <button class="btn-icon" onclick="openModal('events')">+</button>
                    </div>
                    <div id="dash-events-list" class="dash-events-container"></div>
                </div>
                <div class="card habit-section" id="dash-habit-card">
                    <div class="card-header">
                        <h3>Daily Habits</h3>
                        <button class="btn-icon" onclick="editHabits()"><i class="fa-solid fa-pen-to-square"></i></button>
                    </div>
                    <div id="habit-list"></div>
                </div>
                <div class="card goal-section" id="dash-goal-card">
                    <!-- Goal Tracker Injected Here -->
                </div>
            </div>
        `;

        // 3. Render Stats Cards (Vertical Column)
        const statsCol = document.getElementById('dash-stats-col');
        const statCardsData = [
            { id: 'dash-todo-count', label: 'Tasks Done (M)', val: completedCount, icon: 'fa-clipboard-check', color: '#6c5ce7', bg: '#f3f0ff', view: 'view-todo', title: 'To-Do', addAction: "openMemoModal()" },
            { id: 'dash-exercise-duration', label: 'Exercise (M)', val: totalMins + 'm', icon: 'fa-fire-flame-curved', color: '#ff7675', bg: '#ffe3e3', view: 'view-exercise', title: 'Exercise', addAction: "openModal('exercise')" },
            { id: 'dash-balance-count', label: 'Balance (M)', val: '₩' + balance.toLocaleString(), icon: 'fa-wallet', color: '#00b894', bg: '#e6fffa', view: 'view-finance', title: 'Finance', addAction: "openModal('finance')" }
        ];

        statsCol.innerHTML = statCardsData.map(c => `
            <div class="card stat-card" onclick="window.handleStatCardClick(this, '${c.view}', '${c.title}', &quot;${c.addAction}&quot;)" style="cursor: pointer; display: flex; align-items: center; justify-content: space-between; padding: 25px; transition: transform 0.2s; height: 100%;">
                <div>
                    <h4 style="font-size: 0.85rem; color: #b2bec3; margin-bottom: 5px; font-weight: 500;">${c.label}</h4>
                    <span id="${c.id}" style="font-size: 1.6rem; font-weight: 800; color: #2d3436;">${c.val}</span>
                </div>
                <div style="width: 48px; height: 48px; border-radius: 12px; background: ${c.bg}; display: flex; align-items: center; justify-content: center; color: ${c.color}; font-size: 1.2rem;">
                    <i class="fa-solid ${c.icon}"></i>
                </div>
            </div>
        `).join('');

        // 4. Update Dashboard Events
        const eventsList = window.getFilteredData('events');
        const events = eventsList
            .filter(e => {
                const date = e.startDate || e.date;
                return parseLocalDate(date) >= new Date().setHours(0, 0, 0, 0);
            })
            .sort((a, b) => {
                const dateA = a.startDate || a.date;
                const dateB = b.startDate || b.date;
                return parseLocalDate(dateA) - parseLocalDate(dateB);
            })
            .slice(0, 4);

        const evContainer = document.getElementById('dash-events-list');
        if (evContainer) {
            events.forEach(e => {
                const dateVal = e.startDate || e.date;
                const d = parseLocalDate(dateVal);
                const month = (d.getMonth() + 1);
                const day = d.getDate();
                const startDate = e.startDate || e.date;
                const endDate = e.endDate || e.date;
                const dateDisplay = startDate === endDate ? startDate : `${startDate} ~ ${endDate}`;

                evContainer.innerHTML += `
                    <div class="dash-event-item" style="display: flex; gap: 15px; align-items: center; margin-bottom: 15px;">
                        <div class="date-box" style="width: 50px; height: 50px; border-radius: 12px; background: ${e.category === 'Work' ? '#dfe6e9' : (e.category === 'Social' ? '#ffeaa7' : '#e3f2fd')}; display: flex; flex-direction: column; align-items: center; justify-content: center; font-weight: 700; color: #2d3436;">
                            <span style="font-size: 0.7rem;">${month}월</span>
                            <span style="font-size: 1.1rem;">${day}</span>
                        </div>
                        <div class="ev-details">
                            <h4 style="font-size: 0.95rem; font-weight: 600; margin-bottom: 3px;">${e.title}</h4>
                            <div style="display: flex; gap: 8px; font-size: 0.75rem; color: #95a5a6;">
                                <span style="background: #f5f6fa; padding: 1px 8px; border-radius: 8px;">${e.category || 'Event'}</span>
                                <span><i class="fa-regular fa-calendar" style="margin-right: 2px;"></i> ${dateDisplay}</span>
                            </div>
                        </div>
                    </div>
                `;
            });
            if (events.length === 0) evContainer.innerHTML = '<p style="color:#bdc3c7; font-size:0.9rem; padding:10px;">No upcoming events.</p>';
        }

        // 5. Update Activity Chart
        const chartCanvas = document.getElementById('activityChart');
        if (chartCanvas) renderDashboardChart(chartCanvas, exercises);

        // 6. Update Weather and Mini Calendar
        if (window.renderWeather) window.renderWeather();
        renderCalendar(); // This handles #mini-calendar-widget internally if the elements exist

        // 7. Render Habit and Goal Trackers
        if (typeof renderHabitTracker === 'function') renderHabitTracker();
        if (typeof renderGoalTracker === 'function') renderGoalTracker();

        // 8. Apply Mobile Styles
        if (window.applyMobileStatsStyles) window.applyMobileStatsStyles(['dash-todo-count', 'dash-exercise-duration', 'dash-balance-count']);
    }
});

window.toggleCategoryGroup = (type) => {
    const content = document.getElementById(`cat-group-content-${type}`);
    if (!content) return;
    const isHidden = content.style.display === 'none';
    content.style.display = isHidden ? 'flex' : 'none';
    localStorage.setItem(`cat_group_collapsed_${type}`, !isHidden);

    // Update Icon
    const h4 = content.previousElementSibling;
    const icon = h4.querySelector('.fa-solid.fa-chevron-down, .fa-solid.fa-chevron-up');
    if (icon) {
        icon.className = `fa-solid fa-chevron-${isHidden ? 'up' : 'down'}`;
    }
};

// window.updateDiaryPreview removed (replaced by WYSIWYG editor)

// ...

// --- DASHBOARD CHART LOGIC ---
window.updateDashboardChartType = (type) => {
    localStorage.setItem('dash_chart_type', type);
    const canvas = document.getElementById('activityChart');
    if (canvas) renderDashboardChart(canvas, null, type);

    // Update Title
    const titleMap = {
        'exercise': 'Activity Trend',
        'finance': 'Spending Trend',
        'todo': 'Productivity Trend',
        'timeline': 'Activity Timeline'
    };
    const titleEl = document.getElementById('chart-title');
    if (titleEl) titleEl.textContent = titleMap[type] || 'Trend';
};

function renderDashboardChart(canvas, dataList = null, type = null) {
    const ctx = canvas.getContext('2d');
    const isDark = document.body.classList.contains('dark-mode');
    const tickColor = isDark ? '#9ca3af' : '#666';

    // 1. Determine Chart Type
    const chartType = type || localStorage.getItem('dash_chart_type') || 'exercise';

    // Set Dropdown Value if needed (on initial load)
    const dropdown = document.querySelector('#dash-chart-card select');
    if (dropdown && dropdown.value !== chartType) dropdown.value = chartType;

    // Update Title on Load
    const titleMap = {
        'exercise': 'Activity Trend',
        'finance': 'Spending Trend',
        'todo': 'Productivity Trend',
        'timeline': 'Activity Timeline'
    };
    const titleEl = document.getElementById('chart-title');
    if (titleEl) titleEl.textContent = titleMap[chartType] || 'Trend';

    // 2. Prepare Data Range (Current Month)
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const labels = [];
    const dataPoints = [];
    for (let i = 1; i <= daysInMonth; i++) {
        labels.push(i);
        dataPoints.push(0);
    }

    // --- TIMELINE VIEW LOGIC ---
    if (chartType === 'timeline') {
        if (window.myDashboardChart) window.myDashboardChart.destroy();

        // Clear canvas container
        const container = canvas.parentElement;
        // Hide canvas, show timeline container
        canvas.style.display = 'none';

        let timelineDiv = document.getElementById('dash-timeline-view');
        if (!timelineDiv) {
            timelineDiv = document.createElement('div');
            timelineDiv.id = 'dash-timeline-view';
            timelineDiv.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; overflow-y:auto; padding:10px; display:flex; flex-direction:column; gap:10px;";
            container.appendChild(timelineDiv);
        }
        timelineDiv.style.display = 'flex';

        // Gather all data for this month
        const allItems = [];

        // 1. Diary
        window.getFilteredData('diary').forEach(i => {
            if (parseLocalDate(i.date).getMonth() === month) allItems.push({ ...i, _type: 'diary', _date: i.date });
        });
        // 2. Events
        window.getFilteredData('events').forEach(i => {
            const d = i.startDate || i.date;
            if (parseLocalDate(d).getMonth() === month) allItems.push({ ...i, _type: 'event', _date: d });
        });
        // 3. Exercise
        window.getFilteredData('exercise').forEach(i => {
            if (parseLocalDate(i.date).getMonth() === month) allItems.push({ ...i, _type: 'exercise', _date: i.date });
        });

        allItems.sort((a, b) => new Date(b._date) - new Date(a._date));

        if (allItems.length === 0) {
            timelineDiv.innerHTML = '<p style="text-align:center; color:#b2bec3; margin-top:20px;">No activity this month.</p>';
        } else {
            timelineDiv.innerHTML = allItems.map(item => {
                let icon = item._type === 'diary' ? 'fa-book' : (item._type === 'event' ? 'fa-calendar' : 'fa-dumbbell');
                let color = item._type === 'diary' ? '#ff7675' : (item._type === 'event' ? '#6c5ce7' : '#00b894');
                let title = item.title || item.activity || item.desc;
                return `<div style="display:flex; gap:10px; align-items:center; font-size:0.9rem;">
                    <div style="font-size:0.75rem; color:#b2bec3; min-width:40px;">${item._date.substring(5)}</div>
                    <div style="width:8px; height:8px; border-radius:50%; background:${color}; flex-shrink:0;"></div>
                    <div style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${title}</div>
                </div>`;
            }).join('');
        }
        return;
    } else {
        // Restore Canvas if switching back
        canvas.style.display = 'block';
        const timelineDiv = document.getElementById('dash-timeline-view');
        if (timelineDiv) timelineDiv.style.display = 'none';
    }

    // 3. Process Data based on Type
    let list = [];
    let barColorBase = 250; // Purple Hue
    let dataLabel = 'Value';

    if (chartType === 'exercise') {
        list = window.getFilteredData('exercise');
        barColorBase = 250; // Purple
        dataLabel = 'Minutes Active';

        list.forEach(item => {
            const d = parseLocalDate(item.date);
            if (d.getFullYear() === year && d.getMonth() === month) {
                const day = d.getDate();
                if (day >= 1 && day <= daysInMonth) dataPoints[day - 1] += parseInt(item.duration || 0);
            }
        });
    }
    else if (chartType === 'finance') {
        list = window.getFilteredData('finance');
        barColorBase = 150; // Green (Spending usually logic, but let's do Green for money) 
        // Or Red for spending? Let's use Blue-ish for general Finance or Teal
        barColorBase = 170; // Teal
        dataLabel = 'Expense (₩)';

        list.forEach(item => {
            const d = parseLocalDate(item.date);
            if (d.getFullYear() === year && d.getMonth() === month && item.type === 'expense') {
                const day = d.getDate();
                if (day >= 1 && day <= daysInMonth) dataPoints[day - 1] += parseFloat(item.amount || 0);
            }
        });
    }
    else if (chartType === 'todo') {
        list = window.getFilteredData('todo');
        barColorBase = 340; // Pink
        dataLabel = 'Tasks Completed';

        list.forEach(item => {
            if (item.completed && item.completedDate) {
                const d = parseLocalDate(item.completedDate);
                if (d.getFullYear() === year && d.getMonth() === month) {
                    const day = d.getDate();
                    if (day >= 1 && day <= daysInMonth) dataPoints[day - 1] += 1;
                }
            }
        });
    }

    if (window.myDashboardChart) window.myDashboardChart.destroy();

    // 4. Gradient Helpers
    const maxVal = Math.max(...dataPoints, (chartType === 'todo' ? 5 : (chartType === 'finance' ? 10000 : 60))); // Dynamic Baseline

    const realToday = new Date();
    const isCurrentMonth = (realToday.getFullYear() === year && realToday.getMonth() === month);
    const todayDate = realToday.getDate();

    window.myDashboardChart = new Chart(canvas, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: dataLabel,
                data: dataPoints,
                backgroundColor: labels.map((day, i) => {
                    const isToday = isCurrentMonth && (day === todayDate);
                    const val = dataPoints[i];
                    const intensity = maxVal > 0 ? Math.min(1, Math.max(0.3, val / maxVal)) : 0.3;

                    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
                    // Base Colors
                    let h = barColorBase;
                    let s = 80;

                    if (isToday) { h = 4; s = 85; } // Today is Red

                    const lTop = 90 - (intensity * 30);
                    const lBot = 75 - (intensity * 35);

                    gradient.addColorStop(0, `hsl(${h}, ${s}%, ${lTop}%)`);
                    gradient.addColorStop(1, `hsl(${h}, ${s}%, ${lBot}%)`);

                    return gradient;
                }),
                borderRadius: 4,
                barThickness: 'flex',
                maxBarThickness: 12
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            onClick: (e, elements) => {
                if (elements.length > 0) {
                    const idx = elements[0].index;
                    const day = idx + 1;
                    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    // Context mapping for modal
                    if (chartType === 'todo') openDailyLogModal(dateStr, 'todo'); // Need to ensure modal handles 'todo' viewing
                    else openDailyLogModal(dateStr, chartType);
                }
            },
            scales: {
                y: { beginAtZero: true, grid: { display: false }, ticks: { display: true, color: tickColor } },
                x: {
                    grid: { display: false },
                    ticks: {
                        color: tickColor,
                        maxTicksLimit: 10
                    }
                }
            }
        }
    });
}

function openDailyLogModal(dateStr, context = 'exercise') {
    // Handling different contexts for the modal view
    let list = window.getFilteredData(context);

    // Specific Filtering Logic for View
    if (context === 'todo') {
        list = list.filter(item => item.completed && item.completedDate === dateStr);
    } else {
        list = list.filter(item => item.date === dateStr);
        if (context === 'finance') list = list.filter(i => i.type === 'expense'); // Only show expenses if chart is Expense
    }

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');

    document.getElementById('modal-title').textContent = `${dateStr} Records (${context})`;

    let html = `
        <p style="font-size:0.9rem; color:#666; font-weight:600; margin-bottom:10px;">Details:</p>
        <div style="display:flex; flex-direction:column; gap:12px; margin-bottom:20px; max-height:50vh; overflow-y:auto; padding-right:5px;">
    `;

    if (list.length === 0) {
        html += `<p style="text-align:center; color:#bdc3c7; padding:20px;">No records.</p>`;
    } else {
        list.forEach(item => {
            const term = window.currentSearchTerm ? window.currentSearchTerm.toLowerCase() : '';
            let mainText = item.activity || item.title;
            let subText = item.memo;

            if (context === 'exercise' && term && item.memo && item.memo.toLowerCase().includes(term)) {
                mainText = item.memo;
                subText = '';
            }

            html += `
                <div style="background:#f8f9fa; padding:15px; border-radius:15px; display:flex; justify-content:space-between; align-items:center; border:1px solid #edf2f7;">
                    <div style="flex:1; min-width:0; margin-right:10px;">
                        <h4 style="font-weight:700; color:var(--text-dark); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${mainText}</h4>
                        ${subText ? `<p style="font-size:0.9rem; color:#2d3436; margin:2px 0 4px 0; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${subText}</p>` : ''}
                        <p style="font-size:0.8rem; color:#7f8c8d;">${item.duration ? item.duration + ' min' : ''}${item.distance ? ' • ' + item.distance + ' km' : ''}</p>
                    </div>
                    <div style="display:flex; gap:8px; flex-shrink:0;">
                        <button onclick="openEditExercise(${item.id})" style="background:var(--secondary-accent); color:white; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-size:0.8rem;">Edit</button>
                        <button onclick="deleteItem('${context}', ${item.id}); closeModal(); openDailyLogModal('${dateStr}', '${context}');" style="background:#ff7675; color:white; border:none; padding:6px 12px; border-radius:8px; cursor:pointer; font-size:0.8rem;">Delete</button>
                    </div>
                </div>
            `;
        });
    }

    html += `
        </div>
        <div style="padding-top:15px; border-top:1px solid #eee;">
            <button class="btn-primary" style="width:100%;" onclick="openModal('${context}'); document.querySelector('input[name=\\'date\\']').value='${dateStr}';">
                + Add New Record
            </button>
        </div>
    `;

    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    const oldClose = closeBtn.onclick;
    closeBtn.onclick = () => {
        closeModal();
        document.querySelector('.modal-footer').style.display = 'flex';
        closeBtn.onclick = oldClose;
    };
}

// --- FINANCE SUMMARY ARCHIVE ---
window.showFinanceArchive = () => {
    const list = window.getFilteredData('finance', true);
    const months = {};
    list.forEach(item => {
        const d = parseLocalDate(item.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!months[key]) months[key] = [];
        months[key].push(item);
    });

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = "Finance Archive (Monthly)";

    let html = `<div style="display:flex; flex-direction:column; gap:15px; max-height:60vh; overflow-y:auto; padding:10px;">`;
    const sortedMonths = Object.keys(months).sort().reverse();

    if (sortedMonths.length === 0) {
        html += `<p style="text-align:center; color:#aaa; padding:20px;">No transaction records yet.</p>`;
    } else {
        sortedMonths.forEach(m => {
            const [y, mm] = m.split('-');
            const monthName = new Date(y, mm - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
            const mList = months[m];
            const income = mList.filter(i => i.type === 'income').reduce((a, b) => a + parseInt(b.amount), 0);
            const expense = mList.filter(i => i.type !== 'income').reduce((a, b) => a + parseInt(b.amount), 0);

            html += `
                <div onclick="window.openMonthlyFinanceModal('${m}')" style="background:#f8f9fa; padding:20px; border-radius:15px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; border:1px solid #eee;">
                    <div>
                        <div style="font-weight:700; color:#2d3436; font-size:1.1rem;">${monthName}</div>
                        <div style="font-size:0.8rem; margin-top:5px;">
                            <span style="color:#00b894; font-weight:600;">+₩${income.toLocaleString()}</span> • 
                            <span style="color:#d63031; font-weight:600;">-₩${expense.toLocaleString()}</span>
                        </div>
                    </div>
                    <i class="fa-solid fa-chevron-right" style="color:#b2bec3;"></i>
                </div>
            `;
        });
    }
    html += `</div>`;
    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';
};

// --- RPG SYSTEM (GAMIFICATION) ---

window.getCatColor = () => document.body.classList.contains('dark-mode') ? '#8395a7' : '#ff9f43';

window.getCompanionsData = () => {
    const color = window.getCatColor();
    const colorMap = {
        '#ff9f43': { gradient: 'linear-gradient(135deg, #ff9f43, #ffcd61)', shadow: 'rgba(255, 159, 67, 0.3)' },
        '#54a0ff': { gradient: 'linear-gradient(135deg, #54a0ff, #2e86de)', shadow: 'rgba(84, 160, 255, 0.3)' },
        '#ff9ff3': { gradient: 'linear-gradient(135deg, #ff9ff3, #f368e0)', shadow: 'rgba(255, 159, 243, 0.3)' },
        '#1dd1a1': { gradient: 'linear-gradient(135deg, #1dd1a1, #10ac84)', shadow: 'rgba(29, 209, 161, 0.3)' },
        '#5f27cd': { gradient: 'linear-gradient(135deg, #5f27cd, #341f97)', shadow: 'rgba(95, 39, 205, 0.3)' },
        '#8395a7': { gradient: 'linear-gradient(135deg, #8395a7, #576574)', shadow: 'rgba(131, 149, 167, 0.3)' }
    };
    const theme = colorMap[color] || colorMap['#ff9f43'];
    return [{ id: 'cat', name: 'Curious Cat', icon: 'fa-cat', gradient: theme.gradient, shadow: theme.shadow, color: color }];
};

// Helper to get current companion details
window.getCompanionDetails = () => {
    const companions = window.getCompanionsData();
    let idx = parseInt(localStorage.getItem('companion_idx') || 0);
    if (idx < 0 || idx >= companions.length) idx = 0;
    return companions[idx];
};

window.addXP = (amount) => {
    const companions = window.getCompanionsData();
    let compIdx = parseInt(localStorage.getItem('companion_idx') || 0);
    if (compIdx < 0 || compIdx >= companions.length) compIdx = 0;
    const activeComp = companions[compIdx];

    const xpKey = `rpg_xp_${activeComp.id}`;
    const levelKey = `rpg_level_${activeComp.id}`;

    let xp = parseInt(localStorage.getItem(xpKey) || 0);
    let level = parseInt(localStorage.getItem(levelKey) || 1);

    xp += amount;

    // Level Up Logic
    const nextLevelXp = level * 100;
    if (xp >= nextLevelXp) {
        xp -= nextLevelXp;
        level++;
        localStorage.setItem('justLeveledUp', 'true'); // NEW: Set flag
        window.triggerConfetti();
        window.sendNotification("🎉 Level Up!", `Congratulations! You reached Level ${level}.`);

        let msg = `🎉 LEVEL UP! \nYou are now Level ${level}. Keep it up!`;
        if ([5, 10, 20, 40].includes(level)) msg += `\n✨ Your companion has grown!`;

        setTimeout(() => alert(msg), 500);
        if (window.initWanderingCompanion) window.initWanderingCompanion();
    }

    // Level Down Logic (prevent dropping below lvl 1)
    if (xp < 0) {
        if (level > 1) {
            level--;
            xp = (level * 100) + xp;
        } else {
            xp = 0;
        }
    }

    localStorage.setItem(xpKey, xp);
    localStorage.setItem(levelKey, level);
};

window.playMeowSound = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'triangle';
        const now = ctx.currentTime;

        // Meow pitch envelope (Mid -> High -> Low)
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(1400, now + 0.1);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.4);

        // Volume envelope
        gain.gain.setValueAtTime(0, now);
        gain.gain.linearRampToValueAtTime(0.15, now + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

        osc.start(now);
        osc.stop(now + 0.5);
    } catch (e) { console.error(e); }
};

window.playJumpSound = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.type = 'triangle';
        const now = ctx.currentTime;

        // Jump sound: Slide up pitch
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(400, now + 0.15);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

        osc.start(now);
        osc.stop(now + 0.3);
    } catch (e) { console.error(e); }
};

// --- ARCHIVE FOR EXERCISE ---
window.showExerciseArchive = () => {
    const list = window.getFilteredData('exercise', true);
    const months = {};
    list.forEach(item => {
        const d = parseLocalDate(item.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!months[key]) months[key] = [];
        months[key].push(item);
    });

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = "Exercise Archive";

    let html = `<div style="display:flex; flex-direction:column; gap:15px; max-height:60vh; overflow-y:auto; padding:10px;">`;
    const sortedMonths = Object.keys(months).sort().reverse();

    if (sortedMonths.length === 0) {
        html += `<p style="text-align:center; color:#aaa; padding:20px;">No archive records yet.</p>`;
    } else {
        sortedMonths.forEach(m => {
            const count = months[m].length;
            const [y, mm] = m.split('-');
            const monthName = new Date(y, mm - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
            html += `
                <div onclick="openMonthlyExerciseList('${m}')" style="background:#f8f9fa; padding:20px; border-radius:15px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; border:1px solid #eee; transition:all 0.2s;" onmouseover="this.style.background='#fff'; this.style.borderColor='var(--secondary-accent)'" onmouseout="this.style.background='#f8f9fa'; this.style.borderColor='#eee'">
                    <div>
                        <div style="font-weight:700; color:#2d3436; font-size:1.1rem;">${monthName}</div>
                        <div style="font-size:0.85rem; color:#636e72; margin-top:4px;">${count} sessions recorded</div>
                    </div>
                    <i class="fa-solid fa-chevron-right" style="color:#b2bec3;"></i>
                </div>
            `;
        });
    }
    html += `</div>`;
    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    const oldClick = closeBtn.onclick;
    closeBtn.onclick = () => { closeModal(); document.querySelector('.modal-footer').style.display = 'flex'; closeBtn.onclick = oldClick; };
};

window.openMonthlyExerciseList = (monthKey) => {
    const list = DataManager.get('exercise').filter(item => {
        const d = parseLocalDate(item.date);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === monthKey;
    });
    list.sort((a, b) => new Date(b.date) - new Date(a.date));

    let html = `<div style="display:flex; flex-direction:column; gap:10px; max-height:50vh; overflow-y:auto; padding:10px;">
        <button onclick="window.showExerciseArchive()" style="border:none; background:none; color:var(--secondary-accent); font-weight:700; margin-bottom:10px; cursor:pointer;"><i class="fa-solid fa-arrow-left"></i> Back to Archive</button>
    `;
    list.forEach(item => {
        html += `
            <div style="padding:15px; background:#f8f9fa; border-radius:12px; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <div style="font-weight:700; color:#2d3436;">${item.routineTitle || item.activity}</div>
                    <div style="font-size:0.8rem; color:#636e72;">${item.date} • ${item.duration}m</div>
                </div>
                <button onclick="openEditExercise(${item.id})" style="background:none; border:none; color:var(--secondary-accent); cursor:pointer;"><i class="fa-solid fa-pen-to-square"></i></button>
            </div>
        `;
    });
    html += `</div>`;
    document.getElementById('modal-body').innerHTML = html;
};

// --- ARCHIVE FOR DIARY ---
window.showDiaryArchive = () => {
    // Show everything for archive, including logically deleted ones
    const list = window.getFilteredData('diary', true);
    const months = {};
    list.forEach(item => {
        if (!item.date) return;
        const d = parseLocalDate(item.date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (!months[key]) months[key] = [];
        months[key].push(item);
    });

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = "Diary Archive";

    let html = `<div style="display:flex; flex-direction:column; gap:15px; max-height:60vh; overflow-y:auto; padding:10px;">`;
    const sortedMonths = Object.keys(months).sort().reverse();

    if (sortedMonths.length === 0) {
        html += `<p style="text-align:center; color:#aaa; padding:20px;">No diary entries yet.</p>`;
    } else {
        sortedMonths.forEach(m => {
            const count = months[m].length;
            const [y, mm] = m.split('-');
            const monthName = new Date(y, mm - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
            html += `
                <div onclick="openMonthlyDiaryList('${m}')" style="background:#f8f9fa; padding:20px; border-radius:15px; cursor:pointer; display:flex; justify-content:space-between; align-items:center; border:1px solid #eee; transition:all 0.2s;" onmouseover="this.style.background='#fff'; this.style.borderColor='var(--secondary-accent)'" onmouseout="this.style.background='#f8f9fa'; this.style.borderColor='#eee'">
                    <div>
                        <div style="font-weight:700; color:#2d3436; font-size:1.1rem;">${monthName}</div>
                        <div style="font-size:0.85rem; color:#636e72; margin-top:4px;">${count} entries recorded</div>
                    </div>
                    <i class="fa-solid fa-chevron-right" style="color:#b2bec3;"></i>
                </div>
            `;
        });
    }
    html += `</div>`;
    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    const oldClick = closeBtn.onclick;
    closeBtn.onclick = () => { closeModal(); document.querySelector('.modal-footer').style.display = 'flex'; closeBtn.onclick = oldClick; };
};

window.openMonthlyDiaryList = (monthKey) => {
    const list = window.getFilteredData('diary', true).filter(item => {
        if (!item.date) return false;
        const d = parseLocalDate(item.date);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === monthKey;
    });
    list.sort((a, b) => new Date(b.date) - new Date(a.date));

    let html = `<div style="display:flex; flex-direction:column; gap:10px; max-height:50vh; overflow-y:auto; padding:10px;">
        <button onclick="window.showDiaryArchive()" style="border:none; background:none; color:var(--secondary-accent); font-weight:700; margin-bottom:10px; cursor:pointer; text-align:left; display:flex; align-items:center; gap:5px;"><i class="fa-solid fa-arrow-left"></i> Back to Archive</button>
    `;
    list.forEach(item => {
        html += `
            <div style="padding:15px; background:#f8f9fa; border-radius:12px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;" onclick="viewDiaryEntry(${item.id})">
                <div>
                    <div style="font-weight:700; color:#2d3436;">${item.title}</div>
                    <div style="font-size:0.8rem; color:#636e72;">${item.date}</div>
                </div>
                <i class="fa-solid fa-book-open" style="color:var(--secondary-accent); opacity:0.7;"></i>
            </div>
        `;
    });
    html += `</div>`;
    document.getElementById('modal-body').innerHTML = html;
};

// --- COMPANION SVG GENERATOR ---
window.getCompanionSvg = (id) => {
    const start = `<svg viewBox="0 0 64 64" width="90" height="90" style="overflow:visible">`;
    const end = `</svg>`;

    // Helper to generate face group per animal
    const getFaces = (type) => {
        const normal = `<g class="face-default"><circle cx="15" cy="21" r="2" fill="#2d3436" /><circle cx="25" cy="21" r="2" fill="#2d3436" /><path d="M19 25 Q 20 27 21 25" stroke="#2d3436" stroke-width="1.5" fill="none" stroke-linecap="round" /></g>`;
        const sleep = `<g class="face-sleep" style="display:none"><path d="M13 22 Q 15 24 17 22" stroke="#2d3436" stroke-width="2" fill="none" stroke-linecap="round" /><path d="M23 22 Q 25 24 27 22" stroke="#2d3436" stroke-width="2" fill="none" stroke-linecap="round" /><path d="M19 25 L 21 25" stroke="#2d3436" stroke-width="1.2" fill="none" stroke-linecap="round" /></g>`;
        const hungry = `<g class="face-hungry" style="display:none"><circle cx="15" cy="21" r="2.2" fill="#2d3436" /><circle cx="14.5" cy="20.5" r="0.8" fill="white" /><circle cx="25" cy="21" r="2.2" fill="#2d3436" /><circle cx="24.5" cy="20.5" r="0.8" fill="white" /><path d="M19 26 Q 20 28 21 26" stroke="#2d3436" stroke-width="1.5" fill="none" stroke-linecap="round" /><circle cx="22" cy="27" r="1.2" fill="#74b9ff" opacity="0.6" /></g>`;
        const surprised = `<g class="face-surprised" style="display:none"><circle cx="15" cy="20" r="2.5" fill="#2d3436" /><circle cx="25" cy="20" r="2.5" fill="#2d3436" /><circle cx="20" cy="26" r="3" stroke="#2d3436" stroke-width="1.5" fill="none" /></g>`;
        const shy = `<g class="face-shy" style="display:none"><circle cx="15" cy="21" r="1.8" fill="#2d3436" opacity="0.7"/><circle cx="25" cy="21" r="1.8" fill="#2d3436" opacity="0.7" /><path d="M19 26 Q 20 27 21 26" stroke="#2d3436" stroke-width="1.2" fill="none" /></g>`;
        const bored = `<g class="face-bored" style="display:none"><line x1="13" y1="21" x2="17" y2="21" stroke="#2d3436" stroke-width="2" stroke-linecap="round" /><line x1="23" y1="21" x2="27" y2="21" stroke="#2d3436" stroke-width="2" stroke-linecap="round" /><path d="M18 26 L 22 26" stroke="#2d3436" stroke-width="1.5" stroke-linecap="round" /></g>`;
        const playful = `<g class="face-playful" style="display:none"><circle cx="15" cy="20" r="2.2" fill="#2d3436" /><circle cx="14.5" cy="19.5" r="0.8" fill="white" /><circle cx="25" cy="20" r="2.2" fill="#2d3436" /><circle cx="24.5" cy="19.5" r="0.8" fill="white" /><path d="M17 25 Q 20 28 23 25" stroke="#2d3436" stroke-width="1.5" fill="none" stroke-linecap="round" /></g>`;

        return normal + sleep + hungry + surprised + shy + bored + playful;
    };

    if (id === 'cat') {
        const color = window.getCatColor();
        const level = parseInt(localStorage.getItem('rpg_level_cat') || 1);

        let accessories = '';

        // Level 5: Collar
        if (level >= 5) {
            accessories += `<path d="M13 29 Q 20 33 27 29" stroke="#ff7675" stroke-width="2.5" fill="none" stroke-linecap="round" />`;
            accessories += `<circle cx="20" cy="31" r="1.5" fill="#fab1a0" />`;
            accessories += `<rect x="16" y="30" width="20" height="2" fill="#ff7675" />`;
            accessories += `<rect x="24" y="31" width="4" height="4" fill="#fab1a0" />`;
        }
        // Level 10: Bow Tie
        if (level >= 10) {
            accessories += `<path d="M20 31 L16 29 L16 33 Z M20 31 L24 29 L24 33 Z" fill="#0984e3" />`;
            accessories += `<rect x="24" y="32" width="4" height="2" fill="#0984e3" /><rect x="22" y="32" width="2" height="4" fill="#0984e3" /><rect x="28" y="32" width="2" height="4" fill="#0984e3" />`;
        }
        // Level 20: Crown
        if (level >= 20) {
            accessories += `<path d="M14 13 L14 6 L17 10 L20 4 L23 10 L26 6 L26 13 Z" fill="#fdcb6e" stroke="#e17055" stroke-width="0.5" />`;
            accessories += `<rect x="18" y="8" width="16" height="2" fill="#fdcb6e" /><rect x="18" y="6" width="2" height="2" fill="#fdcb6e" /><rect x="25" y="6" width="2" height="2" fill="#fdcb6e" /><rect x="32" y="6" width="2" height="2" fill="#fdcb6e" />`;
        }
        // Level 30: Sunglasses
        if (level >= 30) {
            accessories += `<g transform="translate(0, -1)"><circle cx="14" cy="21" r="3" fill="#2d3436" /><circle cx="26" cy="21" r="3" fill="#2d3436" /><line x1="17" y1="21" x2="23" y2="21" stroke="#2d3436" stroke-width="1" /></g>`;
            accessories += `<g transform="translate(0,0)"><rect x="16" y="22" width="8" height="4" fill="#2d3436" /><rect x="28" y="22" width="8" height="4" fill="#2d3436" /><rect x="24" y="23" width="4" height="1" fill="#2d3436" /></g>`;
        }

        // Dynamic Face based on Level (Level 15+ gets happy face)
        const faceType = level >= 15 ? 'cat_happy' : 'cat';

        // Growth Logic: Scale based on level
        let scale = 0.8; // Baby (Lv 1-4)
        if (level >= 5) scale = 0.9; // Child (Lv 5-9)
        if (level >= 10) scale = 1.0; // Teen (Lv 10-19)
        if (level >= 20) scale = 1.1; // Adult (Lv 20-39)
        if (level >= 40) scale = 1.2; // Master (Lv 40+)

        const transform = `translate(32,32) scale(${scale}) translate(-32,-32)`;

        return `${start}<g transform="${transform}"><path class="cat-tail" d="M44 40 Q 55 20 45 10" stroke="${color}" stroke-width="4" fill="none" stroke-linecap="round" /><rect class="cat-leg back-leg" x="16" y="40" width="6" height="10" rx="3" fill="#b2bec3" /><rect class="cat-leg back-leg delay" x="34" y="40" width="6" height="10" rx="3" fill="#b2bec3" /><rect x="12" y="28" width="36" height="20" rx="10" fill="#ffffff" /><circle cx="38" cy="34" r="5" fill="${color}" opacity="0.9" /><rect class="cat-leg front-leg" x="16" y="40" width="6" height="10" rx="3" fill="#ffffff" /><rect class="cat-leg front-leg delay" x="34" y="40" width="6" height="10" rx="3" fill="#ffffff" /><g class="cat-head"><path class="cat-ear left" d="M10 18 L6 6 L20 14 Z" fill="${color}" /><path class="cat-ear right" d="M30 18 L34 6 L20 14 Z" fill="${color}" /><ellipse cx="20" cy="22" rx="14" ry="11" fill="#ffffff" />${getFaces(faceType)}${accessories}<circle cx="12" cy="24" r="2" fill="#ff7675" opacity="0.6" /><circle cx="28" cy="24" r="2" fill="#ff7675" opacity="0.6" /></g></g>${end}`;
    }
    return '';
};

// --- WANDERING COMPANION LOGIC ---
window.initWanderingCompanion = () => {
    const companions = window.getCompanionsData();
    let compIdx = parseInt(localStorage.getItem('companion_idx') || 0);
    if (compIdx < 0 || compIdx >= companions.length) compIdx = 0;
    const activeComp = companions[compIdx];

    // Use level of active companion for any level-based logic if needed, 
    // but currently wandering companion just needs to exist.
    // const levelKey = `rpg_level_${activeComp.id}`;
    // const level = parseInt(localStorage.getItem(levelKey) || 1);

    // NEW: Inject Animation Styles
    if (!document.getElementById('companion-styles')) {
        const style = document.createElement('style');
        style.id = 'companion-styles';
        style.textContent = `
            @keyframes petWalk {
                0% { transform: translateY(0) rotate(0deg); }
                25% { transform: translateY(-4px) rotate(-5deg); }
                50% { transform: translateY(0) rotate(0deg); }
                75% { transform: translateY(-4px) rotate(5deg); }
                100% { transform: translateY(0) rotate(0deg); }
            }
            @keyframes petSleep {
                0%, 100% { transform: scale(1, 1); opacity: 0.9; }
                50% { transform: scale(1.1, 0.9); opacity: 0.7; }
            }
            @keyframes zzzFloat {
                0% { transform: translate(0, 0) scale(0.5); opacity: 0; }
                50% { opacity: 1; }
                100% { transform: translate(15px, -20px) scale(1.2); opacity: 0; }
            }
            /* SVG Animations */
            .cat-tail { transform-origin: 44px 40px; transition: transform 0.3s; }
            .pet-walking .cat-tail { animation: tailWag 2s infinite ease-in-out; }
            .pet-walking .cat-leg { animation: legMove 1s infinite alternate; }
            .pet-walking .cat-leg.delay { animation-delay: 0.6s; }
            .pet-walking .cat-head { animation: headBob 1.2s infinite ease-in-out; }
            
            @keyframes tailWag { 0% { transform: rotate(-20deg); } 50% { transform: rotate(10deg); } 100% { transform: rotate(-20deg); } }
            @keyframes legMove { 0% { transform: translateY(0); } 100% { transform: translateY(-4px); } }
            @keyframes headBob { 0% { transform: translateY(0); } 50% { transform: translateY(2px); } 100% { transform: translateY(0); } }

            .pet-walking-icon { animation: petWalk 2s infinite linear; }
            .pet-sleeping { animation: petSleep 2s infinite ease-in-out; }
            
            /* Facial Expressions */
            .pet-sleeping .face-normal, .pet-hungry .face-normal, .pet-surprised .face-normal { display: none; }
            .pet-sleeping .face-sleep { display: block !important; }
            .pet-hungry .face-hungry { display: block !important; }
            .pet-surprised .face-surprised { display: block !important; }

            .pet-surprised { animation: petJump 0.4s ease-out; }
            @keyframes petJump {
                0% { transform: translateY(0) scale(1); }
                50% { transform: translateY(-15px) scale(1.1); }
                100% { transform: translateY(0) scale(1); }
            }
            
            /* Stretch Animation */
            @keyframes petStretch {
                0% { transform: scale(1, 1); }
                25% { transform: scale(1.25, 0.75); }
                50% { transform: scale(0.9, 1.1) translateY(-5px); }
                75% { transform: scale(1.05, 0.95); }
                100% { transform: scale(1, 1); }
            }
            .pet-stretching { animation: petStretch 2s ease-in-out; }

            .zzz-bubble {
                position: absolute;
                top: -15px;
                right: -10px;
                font-weight: 800;
                color: #a29bfe;
                font-size: 1rem;
                animation: zzzFloat 2s infinite;
                pointer-events: none;
                text-shadow: 1px 1px 0 #fff;
            }
            .hungry-bubble {
                position: absolute;
                top: -25px;
                right: -15px;
                font-size: 1.2rem;
                animation: floatBubble 2s infinite ease-in-out;
                background: white;
                border-radius: 50%;
                width: 24px;
                height: 24px;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 2px 5px rgba(0,0,0,0.1);
                border: 1px solid #eee;
            }
            @keyframes floatBubble {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-5px); }
            }
            .paw-print {
                position: fixed;
                z-index: 10000;
                pointer-events: none;
                color: rgba(0,0,0,0.15);
                font-size: 14px;
                animation: fadeOutPaw 2.5s forwards;
            }
            @keyframes fadeOutPaw {
                0% { opacity: 1; transform: scale(1); }
                100% { opacity: 0; transform: scale(0.5) translateY(5px); }
            }
            /* Grooming Animation */
            @keyframes pawGroom {
                0%, 100% { transform: translateY(0); }
                50% { transform: translateY(-6px); }
            }
            @keyframes headGroom {
                0%, 100% { transform: translateY(0) rotate(0deg); }
                50% { transform: translateY(1px) rotate(2deg); }
            }
            .pet-grooming .front-leg.delay { animation: pawGroom 1s infinite ease-in-out; }
            .pet-grooming .cat-head { animation: headGroom 2s infinite ease-in-out; transform-origin: center; transform-box: fill-box; }

            /* Eyes Blink */
            @keyframes blink { 0%, 96%, 100% { transform: scaleY(1); } 98% { transform: scaleY(0.1); } }
            .cat-eye { transform-origin: center; transform-box: fill-box; animation: blink 4s infinite; }

            /* Ear Twitch */
            @keyframes earTwitchLeft { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-15deg); } }
            @keyframes earTwitchRight { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(15deg); } }
            .cat-ear { transform-origin: bottom center; transform-box: fill-box; }
            .pet-twitch-ears .cat-ear.left { animation: earTwitchLeft 0.4s ease-in-out; }
            .pet-twitch-ears .cat-ear.right { animation: earTwitchRight 0.4s ease-in-out; }

            /* Head Idle Move */
            @keyframes headTilt { 0%, 100% { transform: rotate(0deg); } 25% { transform: rotate(-8deg); } 75% { transform: rotate(8deg); } }
            .pet-head-tilt .cat-head { animation: headTilt 2s ease-in-out; transform-origin: center; transform-box: fill-box; }

            /* Butt Wiggle */
            @keyframes buttWiggle { 
                0%, 100% { transform: rotate(0deg); } 
                20% { transform: rotate(-5deg); } 
                40% { transform: rotate(5deg); } 
                60% { transform: rotate(-5deg); } 
                80% { transform: rotate(5deg); } 
            }
            .pet-wiggle { animation: buttWiggle 0.6s infinite; transform-origin: center bottom; }

            /* Heart Rising */
            @keyframes heartRise { 
                0% { opacity: 0; transform: translateY(0) scale(0.5); }
                20% { opacity: 1; }
                100% { opacity: 0; transform: translateY(-40px) scale(1.2); }
            }
            .pet-heart-effect::after {
                content: '?ㅿ툘';
                position: absolute;
                top: -20px;
                left: 50%;
                transform: translateX(-50%);
                animation: heartRise 1.5s forwards;
                font-size: 1.2rem;
            }

            /* Roll Animation */
            @keyframes petRoll {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
            .pet-rolling { animation: petRoll 1s ease-in-out; }

            /* Spin (Tail Chasing) */
            @keyframes petSpin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(1080deg); }
            }
            .pet-spinning { animation: petSpin 1.5s ease-in-out; }
        `;
        document.head.appendChild(style);
    }

    // Interaction Tracker for Idle detection
    if (!window._interactionTrackerAttached) {
        window.lastInteractionTime = Date.now();
        const updateTime = () => { window.lastInteractionTime = Date.now(); };
        ['mousemove', 'click', 'keydown', 'scroll'].forEach(evt => {
            window.addEventListener(evt, updateTime, { passive: true });
        });
        window._interactionTrackerAttached = true;
    }

    let el = document.getElementById('wandering-companion');
    if (!el) {
        el = document.createElement('div');
        el.id = 'wandering-companion';
        // Wrapper: Handles Position & Transition. Changed transition for mouse following.
        // Set initial position to bottom-right to ensure visibility
        // Fix for iOS: Ensure it's within bounds and use hardware acceleration (translateZ)
        const startX = Math.min(window.innerWidth - 100, Math.max(20, window.innerWidth - 100));
        const startY = Math.min(window.innerHeight - 100, Math.max(20, window.innerHeight - 100));
        el.style.cssText = `position:fixed; left:${startX}px; top:${startY}px; z-index:10001; transition:top 8s ease-in-out, left 8s ease-in-out; pointer-events:none; width:90px; height:90px; display:flex; align-items:center; justify-content:center; transform: translateZ(0); -webkit-transform: translateZ(0);`;

        // Inner: Handles Icon, Color, Flip & Animation
        const inner = document.createElement('div');
        inner.id = 'companion-inner';
        inner.style.cssText = "width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:2.5rem; filter:drop-shadow(0 4px 6px rgba(0,0,0,0.3)); transition: transform 0.3s; pointer-events:auto; cursor:pointer;";

        el.appendChild(inner);

        inner.oncontextmenu = (e) => {
            e.preventDefault();
            e.stopPropagation();
            window.showCompanionMenu(e.clientX, e.clientY);
        };

        document.body.appendChild(el);

        // Ensure the companion is rendered immediately after creation
        window.renderWanderingCompanion();

        // Initial position
        window.moveWanderingCompanion();
    } else {
        // Upgrade existing element structure if needed
        if (!el.querySelector('#companion-inner')) {
            el.innerHTML = '';
            el.style.transition = "top 8s ease-in-out, left 8s ease-in-out";
            el.style.width = "90px";
            el.style.height = "90px";
            el.style.display = "flex";
            el.style.alignItems = "center";
            el.style.justifyContent = "center";

            const newInner = document.createElement('div');
            newInner.id = 'companion-inner';
            newInner.style.cssText = "width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-size:2.5rem; filter:drop-shadow(0 4px 6px rgba(0,0,0,0.3)); transition: transform 0.3s; pointer-events:auto; cursor:pointer;";

            el.appendChild(newInner);
            window.renderWanderingCompanion();
        }
        el.style.pointerEvents = 'auto';
    }

    // Always start wandering loop if not already started
    // Frequency: 10 seconds for a more relaxed pace
    if (window._petWanderInterval) clearInterval(window._petWanderInterval);
    window._petWanderInterval = setInterval(window.moveWanderingCompanion, 10000);

    // Default transition (Match the 10s interval logic)
    el.style.transition = "top 8s ease-in-out, left 8s ease-in-out";


    // Click to move logic (Double Click)
    if (!window._petClickTrackerAttached) {
        window.addEventListener('dblclick', (e) => {
            const companionEl = document.getElementById('wandering-companion');
            const companionInner = document.getElementById('companion-inner');
            if (!companionEl || !companionInner) return;

            // Trigger Jump if double-clicked below the cat
            const rect = companionEl.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            // Check area: Below cat (0-120px) and within horizontal vicinity (+/- 50px)
            if (e.clientY > rect.bottom && e.clientY < rect.bottom + 120 && Math.abs(e.clientX - centerX) < 50) {
                if (window.jumpCompanion) window.jumpCompanion();
                return;
            }

            // Prevent movement if in Sit & Stay mode
            if (localStorage.getItem('companion_sit_mode') === 'true') return;
            if (localStorage.getItem('companion_sit_mode') === 'true' || localStorage.getItem('companion_house_mode') === 'true') return;

            // Wake up / Force Walk
            companionInner.classList.remove('pet-sleeping', 'pet-hungry', 'pet-surprised', 'pet-grooming');
            const icon = companionInner.querySelector('i');
            if (icon) icon.classList.remove('pet-sleeping');

            // Clean bubbles
            const zzz = companionInner.querySelector('.zzz-bubble');
            if (zzz) zzz.remove();
            const food = companionInner.querySelector('.hungry-bubble');
            if (food) food.remove();

            // Set walking state
            companionInner.classList.add('pet-walking');
            if (icon) icon.classList.add('pet-walking-icon');

            // Direction
            const currentRect = companionEl.getBoundingClientRect();
            const currentX = currentRect.left + currentRect.width / 2;
            const isMovingRight = e.clientX > currentX;
            companionInner.style.transform = isMovingRight ? 'scaleX(-1)' : 'scaleX(1)';

            // Move
            const x = Math.min(Math.max(0, e.clientX - 45), window.innerWidth - 90);
            const y = Math.min(Math.max(0, e.clientY - 45), window.innerHeight - 90);
            companionEl.style.left = `${x}px`;
            companionEl.style.top = `${y}px`;

            // Feedback
            if (window.showCompanionSpeech) window.showCompanionSpeech("Coming! ✨");
        });
        window._petClickTrackerAttached = true;
    }

    // Fix: Keep companion on screen during resize (e.g. mobile orientation change or meta tag update)
    if (!window._petResizeTrackerAttached) {
        window.addEventListener('resize', () => {
            const el = document.getElementById('wandering-companion');
            if (el) {
                const rect = el.getBoundingClientRect();
                const maxX = window.innerWidth - 90;
                const maxY = window.innerHeight - 90;
                let newX = parseFloat(el.style.left) || rect.left;
                let newY = parseFloat(el.style.top) || rect.top;

                let clamped = false;
                if (newX > maxX) { newX = maxX; clamped = true; }
                if (newY > maxY) { newY = maxY; clamped = true; }
                if (newX < 0) { newX = 10; clamped = true; }
                if (newY < 0) { newY = 10; clamped = true; }

                if (clamped) {
                    el.style.transition = 'none';
                    el.style.left = `${newX}px`;
                    el.style.top = `${newY}px`;
                    setTimeout(() => { el.style.transition = "top 15s ease-out, left 15s ease-out"; }, 100);
                }
            }
        });
        window._petResizeTrackerAttached = true;
    }

    // Footprint Tracker (Based on actual element position)
    if (!window._petFootprintTrackerAttached) {
        let lastPawX = 0;
        let lastPawY = 0;
        setInterval(() => {
            const el = document.getElementById('wandering-companion');
            const inner = document.getElementById('companion-inner');
            if (!el || !inner) return;

            const isWalking = inner.classList.contains('pet-walking') ||
                (inner.querySelector('i') && inner.querySelector('i').classList.contains('pet-walking-icon'));

            if (isWalking) {
                const rect = el.getBoundingClientRect();
                const currentX = rect.left + rect.width / 2;
                const currentY = rect.top + rect.height - 10;

                if (lastPawX === 0 && lastPawY === 0) {
                    lastPawX = currentX;
                    lastPawY = currentY;
                } else {
                    const dist = Math.hypot(currentX - lastPawX, currentY - lastPawY);
                    if (dist > 40) {
                        if (window.createFootprint) window.createFootprint(currentX, currentY);
                        lastPawX = currentX;
                        lastPawY = currentY;
                    }
                }
            }
        }, 100);
        window._petFootprintTrackerAttached = true;
    }

    // Helper: Create Footprint
    window.createFootprint = (x, y) => {
        const fp = document.createElement('div');
        fp.className = 'paw-print';
        fp.style.left = `${x}px`;
        fp.style.top = `${y}px`;
        // Random rotation for natural look
        const rot = Math.random() * 30 - 15;
        fp.innerHTML = `<i class="fa-solid fa-paw" style="transform:rotate(${rot}deg)"></i>`;
        document.body.appendChild(fp);
        setTimeout(() => fp.remove(), 2500);
    };

    // Helper: Create Landing Dust
    window.createLandingDust = (x, y) => {
        const colors = ['#f1f2f6', '#dfe6e9', '#b2bec3'];
        for (let i = 0; i < 8; i++) {
            const p = document.createElement('div');
            const size = Math.random() * 8 + 4;
            p.style.cssText = `position:fixed; left:${x}px; top:${y}px; width:${size}px; height:${size}px; background:${colors[Math.floor(Math.random() * colors.length)]}; border-radius:50%; pointer-events:none; z-index:10000; opacity:0.6; transition:all 0.4s ease-out;`;
            document.body.appendChild(p);

            requestAnimationFrame(() => {
                const angle = Math.random() * Math.PI * 2;
                const dist = Math.random() * 25 + 10;
                p.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist - 10}px) scale(0)`;
                p.style.opacity = '0';
            });
            setTimeout(() => p.remove(), 400);
        }
    };

    // Check if interaction tracker is attached
    if (!window._interactionTrackerAttached) {
        // ... (rest of interaction tracker logic if needed, but assuming it's already there)
    }

    // Always re-attach click listener to ensure latest logic
    const targetInner = document.getElementById('companion-inner');
    if (targetInner) {
        targetInner.onclick = (e) => {
            e.stopPropagation();
            window.playMeowSound();

            const isHouseMode = localStorage.getItem('companion_house_mode') === 'true';

            if (targetInner.classList.contains('pet-sleeping')) {
                if (isHouseMode) {
                    // Fix: Allow clicking even when in house to open menu
                    window.showCompanionMenu(e.clientX, e.clientY);
                    return;
                }

                targetInner.classList.remove('pet-sleeping');
                const zzz = targetInner.querySelector('.zzz-bubble');
                if (zzz) zzz.remove();
                targetInner.classList.add('pet-surprised');
                targetInner.classList.add('pet-stretching');
                const shock = document.createElement('div');
                shock.textContent = '❗';
                shock.style.cssText = "position:absolute; top:-25px; right:0; font-size:1.5rem; animation: zzzFloat 0.5s ease-out forwards; pointer-events:none;";
                targetInner.appendChild(shock);
                setTimeout(() => shock.remove(), 1000);
                setTimeout(() => targetInner.classList.remove('pet-surprised'), 2000);
                setTimeout(() => targetInner.classList.remove('pet-stretching'), 2000);

                window.showCompanionSpeech("Yawn... I'm awake!");
                return;
            }

            // Show Menu instead of direct interaction
            window.showCompanionMenu(e.clientX, e.clientY);
        };
    }
};

// --- STUDY PLANNER LOGIC ---

window.generateStudyTimeTable = () => {
    const container = document.getElementById('study-time-table');
    if (!container) return;

    let html = '';
    // Generate rows from 06:00 to 23:00 (18 hours)
    for (let i = 6; i <= 23; i++) {
        const hour = i < 10 ? `0${i}` : `${i}`;
        html += `
            <div class="time-row" data-hour="${i}">
                <div class="time-check-grid">
                    <div class="time-block" onclick="toggleTimeBlock(this, ${i}, 0)"></div>
                    <div class="time-block" onclick="toggleTimeBlock(this, ${i}, 10)"></div>
                    <div class="time-block" onclick="toggleTimeBlock(this, ${i}, 20)"></div>
                    <div class="time-block" onclick="toggleTimeBlock(this, ${i}, 30)"></div>
                    <div class="time-block" onclick="toggleTimeBlock(this, ${i}, 40)"></div>
                    <div class="time-block" onclick="toggleTimeBlock(this, ${i}, 50)"></div>
                </div>
                <input type="text" class="time-plan-input" placeholder="" onchange="saveStudyData()">
                <div class="time-label">${hour}</div>
            </div>
        `;
    }
    container.innerHTML = html;

    // Re-attach listeners for inputs if needed
};

window.toggleTimeBlock = (el, hour, minute) => {
    el.classList.toggle('filled');
    calculateStudyTime();
    saveStudyData();
};

window.calculateStudyTime = () => {
    const filledBlocks = document.querySelectorAll('.time-block.filled');
    const totalMinutes = filledBlocks.length * 10;

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    const display = `${hours < 10 ? '0' + hours : hours}H ${minutes < 10 ? '0' + minutes : minutes}M`;
    const totalEl = document.getElementById('study-total-time');
    if (totalEl) {
        totalEl.textContent = display;
        // Animate
        totalEl.style.transform = 'scale(1.1)';
        setTimeout(() => totalEl.style.transform = 'scale(1)', 200);
    }
};

window.selectIcon = (groupId, type) => {
    const group = document.getElementById(groupId);
    if (!group) return;

    // Remove active class from all icons in group
    Array.from(group.children).forEach(icon => icon.classList.remove('active'));

    // Find clicked icon and add active
    // We search by onclick attribute content since we set it inline
    const target = group.querySelector(`i[onclick*="'${type}'"]`);
    if (target) target.classList.add('active');

    saveStudyData();
};

window.setStudyRating = (rating) => {
    const container = document.getElementById('study-rating');
    if (!container) return;

    const stars = container.querySelectorAll('i');
    stars.forEach((star, index) => {
        if (index < rating) {
            star.classList.add('active');
            star.classList.remove('fa-regular');
            star.classList.add('fa-solid');
        } else {
            star.classList.remove('active');
            star.classList.add('fa-regular');
            star.classList.remove('fa-solid');
        }
    });

    container.setAttribute('data-rating', rating);
    saveStudyData();
};

window.saveStudyData = () => {
    const dateInput = document.getElementById('study-date');
    if (!dateInput || !dateInput.value) return;

    const date = dateInput.value;

    const data = {
        date: date,
        wakeup: document.getElementById('study-wakeup').value,
        bedtime: document.getElementById('study-bedtime').value,
        affirmation: document.getElementById('study-affirmation').value,
        tomorrow: document.getElementById('study-tomorrow').value,
        rating: document.getElementById('study-rating').getAttribute('data-rating') || 0,

        // Icons
        weather: (() => {
            const el = document.querySelector('#study-weather .active');
            return el ? el.getAttribute('onclick').match(/'([^']+)'\)$/)[1] : null;
        })(),
        mood: (() => {
            const el = document.querySelector('#study-mood .active');
            return el ? el.getAttribute('onclick').match(/'([^']+)'\)$/)[1] : null;
        })(),

        // Goals
        mustDo: Array.from(document.querySelectorAll('#study-must-do .goal-item')).map(item => ({
            text: item.querySelector('input[type="text"]').value,
            checked: item.querySelector('input[type="checkbox"]').checked
        })),
        couldDo: Array.from(document.querySelectorAll('#study-could-do .goal-item')).map(item => ({
            text: item.querySelector('input[type="text"]').value,
            checked: item.querySelector('input[type="checkbox"]').checked
        })),

        // Time Table
        timeTable: Array.from(document.querySelectorAll('.time-row')).map(row => ({
            hour: row.getAttribute('data-hour'),
            plan: row.querySelector('.time-plan-input').value,
            blocks: Array.from(row.querySelectorAll('.time-block')).map(b => b.classList.contains('filled'))
        }))
    };

    // Save to DataManager
    let allStudies = DataManager.get('study_data');
    if (!Array.isArray(allStudies)) allStudies = [];

    const existingIndex = allStudies.findIndex(s => s.date === date);

    if (existingIndex >= 0) allStudies[existingIndex] = data;
    else allStudies.push(data);

    DataManager.set('study_data', allStudies);
};

window.loadStudyData = () => {
    const dateInput = document.getElementById('study-date');
    if (!dateInput || !dateInput.value) return;
    const date = dateInput.value;

    // Reset UI first
    document.getElementById('study-wakeup').value = '';
    document.getElementById('study-bedtime').value = '';
    document.getElementById('study-affirmation').value = '';
    document.getElementById('study-tomorrow').value = '';
    window.setStudyRating(0);

    document.querySelectorAll('.icon-selector i').forEach(i => i.classList.remove('active'));

    document.querySelectorAll('.goal-item input[type="text"]').forEach(i => i.value = '');
    document.querySelectorAll('.goal-item input[type="checkbox"]').forEach(i => i.checked = false);

    document.querySelectorAll('.time-plan-input').forEach(i => i.value = '');
    document.querySelectorAll('.time-block').forEach(i => i.classList.remove('filled'));
    if (document.getElementById('study-total-time')) document.getElementById('study-total-time').textContent = '00H 00M';

    // Load Data
    const allStudies = DataManager.get('study_data');
    if (!Array.isArray(allStudies)) return;

    const data = allStudies.find(s => s.date === date);

    if (data) {
        if (data.wakeup) document.getElementById('study-wakeup').value = data.wakeup;
        if (data.bedtime) document.getElementById('study-bedtime').value = data.bedtime;
        if (data.affirmation) document.getElementById('study-affirmation').value = data.affirmation;
        if (data.tomorrow) document.getElementById('study-tomorrow').value = data.tomorrow;
        if (data.rating) window.setStudyRating(data.rating);

        if (data.weather) window.selectIcon('study-weather', data.weather);
        if (data.mood) window.selectIcon('study-mood', data.mood);

        if (data.mustDo) {
            const items = document.querySelectorAll('#study-must-do .goal-item');
            data.mustDo.forEach((d, i) => {
                if (items[i]) {
                    items[i].querySelector('input[type="text"]').value = d.text;
                    items[i].querySelector('input[type="checkbox"]').checked = d.checked;
                }
            });
        }

        if (data.couldDo) {
            const items = document.querySelectorAll('#study-could-do .goal-item');
            data.couldDo.forEach((d, i) => {
                if (items[i]) {
                    items[i].querySelector('input[type="text"]').value = d.text;
                    items[i].querySelector('input[type="checkbox"]').checked = d.checked;
                }
            });
        }

        if (data.timeTable) {
            data.timeTable.forEach(row => {
                const rowEl = document.querySelector(`.time-row[data-hour="${row.hour}"]`);
                if (rowEl) {
                    if (row.plan) rowEl.querySelector('.time-plan-input').value = row.plan;
                    const blocks = rowEl.querySelectorAll('.time-block');
                    if (row.blocks) {
                        row.blocks.forEach((filled, i) => {
                            if (filled && blocks[i]) blocks[i].classList.add('filled');
                        });
                    }
                }
            });
            calculateStudyTime();
        }
    }
};

// Helper: Show Speech Bubble
window.showCompanionSpeech = (text) => {
    const el = document.getElementById('wandering-companion');
    if (!el) return;

    const existing = el.querySelector('.speech-bubble');
    if (existing) existing.remove();

    const bubble = document.createElement('div');
    bubble.className = 'speech-bubble';
    bubble.innerHTML = text;
    bubble.style.cssText = "position:absolute; bottom:70px; left:50%; transform:translateX(-50%) scale(0.8); background:white; padding:8px 12px; border-radius:12px; font-size:0.85rem; box-shadow:0 4px 15px rgba(0,0,0,0.1); white-space:nowrap; pointer-events:none; opacity:0; transition:all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275); z-index:10002; font-weight:600; color:#2d3436; border:1px solid #eee;";

    // Arrow
    const arrow = document.createElement('div');
    arrow.style.cssText = "position:absolute; top:100%; left:50%; transform:translateX(-50%); border-width:6px; border-style:solid; border-color:white transparent transparent transparent;";
    bubble.appendChild(arrow);

    el.appendChild(bubble);

    // Animate in
    requestAnimationFrame(() => {
        bubble.style.opacity = '1';
        bubble.style.transform = 'translateX(-50%) scale(1)';
    });

    // Remove after 3s
    setTimeout(() => {
        bubble.style.opacity = '0';
        bubble.style.transform = 'translateX(-50%) scale(0.8)';
        setTimeout(() => bubble.remove(), 300);
    }, 3000);
};

// Helper: Interaction Logic (Refactored from original onclick)
window.handleCompanionInteraction = () => {
    const targetInner = document.getElementById('companion-inner');
    const el = document.getElementById('wandering-companion');
    if (!targetInner || !el) return;

    const level = parseInt(localStorage.getItem('rpg_level_cat') || 1);

    // 1. Feeding (Priority if hungry) - Level 5+
    if (level >= 5 && targetInner.classList.contains('pet-hungry')) {
        targetInner.classList.remove('pet-hungry');
        const food = targetInner.querySelector('.hungry-bubble');
        if (food) food.remove();

        window.addXP(20);
        window.showCompanionSpeech("Yummy! 🐟 (+20 XP)");

        targetInner.classList.add('pet-surprised');
        setTimeout(() => targetInner.classList.remove('pet-surprised'), 1000);
        return;
    }

    // Random Event Roll
    const roll = Math.random();

    // 2. Zoomies (8%)
    if (roll < 0.08) {
        window.showCompanionSpeech("Zoomies!!! ⚡");
        window.addXP(15);
        el.style.transition = "left 0.2s linear, top 0.2s linear";
        let step = 0;
        const maxSteps = 12;
        const interval = setInterval(() => {
            step++;
            const maxX = window.innerWidth - 90;
            const maxY = window.innerHeight - 90;
            el.style.left = (Math.random() * maxX) + 'px';
            el.style.top = (Math.random() * maxY) + 'px';
            if (step >= maxSteps) {
                clearInterval(interval);
                setTimeout(() => el.style.transition = "top 15s ease-out, left 15s ease-out", 500);
            }
        }, 180);
        return;
    }

    // 3. Tail Chasing / Spinning (8%) - NEW
    if (roll < 0.16) {
        window.showCompanionSpeech("Gotta catch it! 🐾");
        targetInner.classList.add('pet-spinning');
        window.addXP(12);
        setTimeout(() => targetInner.classList.remove('pet-spinning'), 1500);
        return;
    }

    // 4. Rolling Around (8%) - NEW
    if (roll < 0.24) {
        window.showCompanionSpeech("Happy roll! 🌀");
        targetInner.classList.add('pet-rolling');
        window.addXP(10);
        setTimeout(() => targetInner.classList.remove('pet-rolling'), 1000);
        return;
    }

    // 5. Treasure Hunt (10%)
    if (roll < 0.34) {
        const treasures = ["Shiny Pebble 💎", "Old Button 🔘", "Feather 🪶", "Leaf 🍃", "Coin 🪙", "Fish Bone 🦴"];
        const item = treasures[Math.floor(Math.random() * treasures.length)];
        window.showCompanionSpeech(`Look! I found a ${item}`);
        window.addXP(20);
        const gift = document.createElement('div');
        gift.textContent = '🎁';
        gift.style.cssText = "position:absolute; top:-40px; left:50%; transform:translateX(-50%); font-size:2rem; animation: zzzFloat 1.5s ease-out forwards; pointer-events:none; z-index:10;";
        targetInner.appendChild(gift);
        setTimeout(() => gift.remove(), 1500);
        return;
    }

    // 6. Simple Jump (10%)
    if (roll < 0.44) {
        window.jumpCompanion();
        window.addXP(5);
        return;
    }

    // 7. Tricks (12%)
    if (roll < 0.56) {
        const tricks = [
            { text: "Do a barrel roll!", anim: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }] },
            { text: "Boing!", anim: [{ transform: 'scale(1,1) translateY(0)' }, { transform: 'scale(1.2,0.8) translateY(10px)' }, { transform: 'scale(0.9,1.1) translateY(-40px)' }, { transform: 'scale(1,1) translateY(0)' }] },
            { text: "Wiggle wiggle!", anim: [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-20deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(-20deg)' }, { transform: 'rotate(0deg)' }] }
        ];
        const trick = tricks[Math.floor(Math.random() * tricks.length)];
        window.showCompanionSpeech(trick.text);
        targetInner.animate(trick.anim, { duration: 800, easing: 'ease-in-out' });
        window.addXP(10);
        return;
    }

    // 8. Fortune / Chat (20%)
    if (roll < 0.76) {
        const fortunes = ["Lucky day! ✨", "Take a break? ☕", "Great job! 🌟", "Meow! 🐾", "Drink water! 💧", "You look nice today! 😊"];
        window.showCompanionSpeech(fortunes[Math.floor(Math.random() * fortunes.length)]);
        window.addXP(5);
        return;
    }

    // 9. Standard Petting & Interaction Variety (24%)
    const interactRoll = Math.random();
    if (interactRoll < 0.25) {
        window.showCompanionSpeech("Love you! ❤️");
        targetInner.classList.add('pet-heart-effect');
        const heart = document.createElement('div');
        heart.textContent = '❤️';
        heart.style.cssText = "position:absolute; top:-30px; right:-10px; font-size:1.5rem; animation: zzzFloat 1s ease-out forwards; pointer-events:none; z-index:10;";
        targetInner.appendChild(heart);
        setTimeout(() => { heart.remove(); targetInner.classList.remove('pet-heart-effect'); }, 1500);
    } else if (interactRoll < 0.5) {
        window.showCompanionSpeech("Hehe! 😊");
        const blush = targetInner.querySelector('.cat-blush');
        if (blush) blush.style.display = 'block';
        setTimeout(() => { if (blush) blush.style.display = 'none'; }, 2000);
    } else if (interactRoll < 0.75) {
        window.showCompanionSpeech("Wiggle wiggle! ✨");
        targetInner.classList.add('pet-wiggle');
        setTimeout(() => targetInner.classList.remove('pet-wiggle'), 1000);
    } else {
        window.showCompanionSpeech("Big stretch! 🐾");
        targetInner.classList.add('pet-stretching');
        setTimeout(() => targetInner.classList.remove('pet-stretching'), 1500);
    }
    window.addXP(5);
    if (window.playMeowSound) window.playMeowSound();
};

// NEW: Open item menu from To-Do card
window.openThrowItemMenu = () => {
    const modal = document.getElementById('universal-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modal.classList.remove('hidden');
    modalTitle.textContent = 'Play with an Item';

    const items = [
        { name: 'Fish', icon: '🐟', action: 'feed' },
        { name: 'Yarn', icon: '🧶', action: 'play_yarn' },
        { name: 'Toy Mouse', icon: '🐭', action: 'play_mouse' },
        { name: 'Cat House', icon: '🏠', action: 'give_house' }
    ];

    let html = `<p style="text-align:center; color:var(--text-light); margin-bottom:20px;">Select an item to throw to your cat!</p>
                        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:15px; padding:10px;">`;

    items.forEach(item => {
        html += `
                    <div onclick="window.selectItemToThrow('${item.action}', '${item.icon}')" style="background:#f8f9fa; height:80px; border-radius:12px; cursor:pointer; display:flex; flex-direction:column; align-items:center; justify-content:center; box-shadow:0 4px 10px rgba(0,0,0,0.05); transition:transform 0.2s; border: 1px solid #eee;" onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
                        <span style="font-size: 2rem;">${item.icon}</span>
                        <span style="font-size: 0.8rem; font-weight: 600; color: #636e72; margin-top: 5px;">${item.name}</span>
                    </div>
                `;
    });

    html += `</div>`;
    modalBody.innerHTML = html;

    const footer = document.querySelector('.modal-footer');
    if (footer) footer.style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    const oldClose = closeBtn.onclick;
    closeBtn.onclick = () => {
        window.closeModal();
        if (footer) footer.style.display = 'flex';
        closeBtn.onclick = oldClose;
    };
};

// NEW: Enter "throwing mode"
window.selectItemToThrow = (action, icon) => {
    closeModal();

    const throwIndicator = document.createElement('div');
    throwIndicator.id = 'throw-indicator';
    throwIndicator.innerHTML = `Click anywhere to throw the ${icon}!`;
    throwIndicator.style.cssText = `position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: var(--secondary-accent); color: white; padding: 10px 20px; border-radius: 20px; z-index: 10010; font-weight: 600; box-shadow: 0 5px 15px rgba(0,0,0,0.2);`;
    document.body.appendChild(throwIndicator);

    document.body.style.cursor = `url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" style="font-size: 24px;"><text y="24">${icon}</text></svg>') 16 16, auto`;

    const throwHandler = (e) => {
        document.body.style.cursor = 'default';
        throwIndicator.remove();
        window.throwItem(e.clientX, e.clientY, action, icon);
    };

    document.addEventListener('click', throwHandler, { once: true });
};

// NEW: Execute the throw and cat reaction
window.throwItem = (x, y, action, icon) => {
    const el = document.getElementById('wandering-companion');
    const inner = document.getElementById('companion-inner');
    if (!el || !inner) return;

    const itemEl = document.createElement('div');
    itemEl.textContent = icon;
    itemEl.style.cssText = `position: fixed; left: ${x}px; top: ${y}px; font-size: 2rem; z-index: 10002; transform: translate(-50%, -50%) scale(0.5); transition: transform 0.3s ease-out, opacity 0.3s ease-out; opacity: 0; pointer-events:none;`;
    document.body.appendChild(itemEl);
    requestAnimationFrame(() => {
        itemEl.style.transform = 'translate(-50%, -50%) scale(1)';
        itemEl.style.opacity = '1';
    });

    inner.classList.remove('pet-sleeping', 'pet-hungry', 'pet-surprised', 'pet-grooming');
    inner.classList.add('pet-walking');

    const currentRect = el.getBoundingClientRect();
    const currentX = currentRect.left + currentRect.width / 2;
    const isMovingRight = x > currentX;
    inner.style.transform = isMovingRight ? 'scaleX(-1)' : 'scaleX(1)';

    const dist = Math.hypot(x - currentX, y - (currentRect.top + currentRect.height / 2));
    const duration = Math.max(0.5, Math.min(3, dist / 200));

    el.style.transition = `top ${duration}s ease-in-out, left ${duration}s ease-in-out`;
    el.style.left = `${x - 45}px`;
    el.style.top = `${y - 45}px`;

    setTimeout(() => {
        inner.classList.remove('pet-walking');
        itemEl.style.transform = 'translate(-50%, -50%) scale(0)';
        itemEl.style.opacity = '0';
        setTimeout(() => itemEl.remove(), 300);

        switch (action) {
            case 'feed':
                window.showCompanionSpeech("Yummy! 🐟");
                window.addXP(10);
                inner.classList.add('pet-surprised');
                setTimeout(() => inner.classList.remove('pet-surprised'), 1000);
                break;
            case 'play_yarn':
                window.showCompanionSpeech("Play time! 🧶");
                window.addXP(15);
                inner.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 600, easing: 'ease-in-out' });
                break;
            case 'play_mouse':
                window.showCompanionSpeech("I'll get it! 🐭");
                window.addXP(15);
                inner.animate([
                    { transform: 'translateY(0) scale(1,1)' },
                    { transform: 'translateY(5px) scale(1.2, 0.8)' },
                    { transform: 'translateY(-20px) scale(0.9, 1.1)' },
                    { transform: 'translateY(0) scale(1,1)' }
                ], { duration: 500, easing: 'ease-out' });
                break;
            case 'give_house':
                window.showCompanionSpeech("A new home! 🏠");
                window.addXP(50);
                localStorage.setItem('companion_house_mode', 'true');
                localStorage.setItem('house_sleep_end', Date.now() + 300000); // 5 mins
                window.renderWanderingCompanion();
                break;
        }

        setTimeout(() => {
            el.style.transition = "top 15s ease-out, left 15s ease-out";
        }, 1500);

    }, duration * 1000);
};

// NEW: Jump to Random Location
window.jumpCompanion = () => {
    const el = document.getElementById('wandering-companion');
    if (!el) return;

    // Increased margins to prevent going off-screen
    const maxX = window.innerWidth - 140;
    const maxY = window.innerHeight - 140;

    const newX = Math.max(70, Math.random() * maxX);
    const newY = Math.max(70, Math.random() * maxY);

    window.showCompanionSpeech("Wheee! ✨");
    if (window.playJumpSound) window.playJumpSound();

    // Toned down transition (less overshoot/pullback) to keep it on screen
    el.style.transition = "top 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275), left 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)";
    el.style.left = `${newX}px`;
    el.style.top = `${newY}px`;

    // Reset transition after move
    setTimeout(() => {
        el.style.transition = "top 15s ease-out, left 15s ease-out";
        if (window.createLandingDust) window.createLandingDust(newX + 45, newY + 75);
    }, 600);
};

// NEW: Quick Memo Action
window.quickMemoAction = () => {
    const note = prompt("Quick Memo (Saved to To-Do):");
    if (note && note.trim()) {
        DataManager.add('todo', {
            title: note,
            priority: 'medium',
            completed: false
        });
        window.showCompanionSpeech("Saved!");
        if (Render.todo) Render.todo();
        if (Render.dashboard) Render.dashboard();
    }
};

// NEW: Toggle Sit/Wander Mode
window.toggleCompanionSit = () => {
    const current = localStorage.getItem('companion_sit_mode') === 'true';
    localStorage.setItem('companion_sit_mode', !current);
    const el = document.getElementById('wandering-companion');

    if (!current) {
        window.showCompanionSpeech("I'll stay here.");
        if (el) {
            const rect = el.getBoundingClientRect();
            el.style.transition = "none";
            el.style.left = rect.left + 'px';
            el.style.top = rect.top + 'px';
        }
    } else {
        window.showCompanionSpeech("Exploring!");
        if (el) el.style.transition = "top 15s ease-out, left 15s ease-out";
    }
    window.moveWanderingCompanion();
};

// NEW: Close Menu Helper
// NEW: Close Menu Helper
window.closeCompanionMenu = () => {
    const menu = document.getElementById('companion-menu');
    const backdrop = document.getElementById('companion-menu-backdrop');
    if (menu) menu.remove();
    if (backdrop) backdrop.remove();

    // Cancel Tracking Loop
    if (window._companionMenuRAF) {
        cancelAnimationFrame(window._companionMenuRAF);
        window._companionMenuRAF = null;
    }

    // Resume movement after closing menu
    const el = document.getElementById('wandering-companion');
    if (el) {
        el.style.transition = "top 8s ease-in-out, left 8s ease-in-out";
    }

    if (window._petWanderInterval) clearInterval(window._petWanderInterval);
    window._petWanderInterval = setInterval(window.moveWanderingCompanion, 10000);
};

// NEW: Trigger Search UI from Menu
window.triggerSearchUI = () => {
    if (window.innerWidth <= 768) {
        const con = document.getElementById('mob-search-container');
        if (con) {
            con.classList.add('active');
            setTimeout(() => document.getElementById('mob-search-input')?.focus(), 50);
        }
    } else {
        document.getElementById('search-input')?.focus();
    }
};

// NEW: Show Menu
window.showCompanionMenu = (x, y) => {
    window.closeCompanionMenu();

    const companionEl = document.getElementById('wandering-companion');
    if (!companionEl) return;

    // 1. FREEZE position for reliable interaction
    const rect = companionEl.getBoundingClientRect();
    if (window._petWanderInterval) clearInterval(window._petWanderInterval);
    companionEl.style.transition = 'none';
    companionEl.style.top = `${rect.top}px`;
    companionEl.style.left = `${rect.left}px`;

    const isMobile = window.innerWidth <= 768;
    const isDark = document.body.classList.contains('dark-mode');
    const menuWidth = isMobile ? 80 : 250;

    // 2. CREATE BACKDROP
    const backdrop = document.createElement('div');
    backdrop.id = 'companion-menu-backdrop';
    backdrop.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; z-index:10004; background:transparent;';
    backdrop.onclick = window.closeCompanionMenu;
    document.body.appendChild(backdrop);

    // 3. CREATE MENU (In Body for 100% Click Reliability)
    const menu = document.createElement('div');
    menu.id = 'companion-menu';

    menu.style.cssText = `
        position: fixed; 
        width: ${menuWidth}px;
        background: ${isDark ? 'rgba(31, 41, 55, 0.98)' : 'rgba(255, 255, 255, 0.98)'}; 
        backdrop-filter: blur(15px);
        padding: 12px; border-radius: 20px;
        box-shadow: 0 10px 40px rgba(0,0,0,0.3); 
        z-index: 100000;
        ${isMobile ? 'display: flex; overflow-x: auto; scroll-snap-type: x mandatory; gap: 10px; width: 90px; height: 90px; padding: 5px;' : 'display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;'}
        animation: popIn 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        border: 1px solid ${isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.08)'};
        pointer-events: auto;
        -webkit-overflow-scrolling: touch;
    `;
    if (isMobile) menu.style.scrollbarWidth = 'none';

    if (!document.getElementById('menu-compact-styles')) {
        const s = document.createElement('style');
        s.id = 'menu-compact-styles';
        s.textContent = `
                @keyframes popIn { from { opacity:0; transform:translate(-50%, -20%) scale(0.8); } to { opacity:1; transform:translate(-50%, 0) scale(1); } }
                .companion-icon-btn {
                    border:none; background:var(--btn-bg, #f1f2f6); border-radius:12px;
                    cursor:pointer; width: 100%; aspect-ratio: 1;
                    display:flex; align-items:center; justify-content:center;
                    font-size:1.2rem; color:var(--text-main, #2d3436); transition:all 0.2s;
                    position: relative; flex-shrink: 0;
                }
                body.dark-mode .companion-icon-btn {
                    --btn-bg: #374151; --text-main: #e0e0e0;
                }
                .companion-icon-btn:hover { background: var(--secondary-accent, #6c5ce7); color: white; transform: translateY(-2px); }
                .companion-icon-btn:active { transform: scale(0.95); }
                .companion-icon-btn::after {
                    content: attr(title); font-family: sans-serif;
                    position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%);
                    background: rgba(0,0,0,0.8); color: white; padding: 4px 8px;
                    border-radius: 6px; font-size: 0.7rem; white-space: nowrap;
                    opacity: 0; pointer-events: none; transition: opacity 0.2s; margin-bottom: 6px;
                }
                .companion-icon-btn:hover::after { opacity: 1; }
            `;
        document.head.appendChild(s);
    }

    const isSitting = localStorage.getItem('companion_sit_mode') === 'true';
    const menuItems = [
        { icon: isSitting ? 'fa-person-walking' : 'fa-chair', title: isSitting ? 'Wander' : 'Sit', action: "window.toggleCompanionSit();", color: '#a29bfe' },
        { icon: 'fa-pen-to-square', title: 'Memo', action: "window.quickMemoAction();", color: '#b2bec3' },
        { icon: 'fa-magnifying-glass', title: 'Search', action: "window.triggerSearchUI();", color: '#00cec9' },
        { icon: 'fa-border-all', title: 'Dashboard', target: 'view-dashboard', color: '#6c5ce7' },
        { icon: 'fa-book', title: 'Diary', target: 'view-diary', color: '#ff7675' },
        { icon: 'fa-calendar', title: 'Calendar', target: 'view-calendar', color: '#fdcb6e' },
        { icon: 'fa-bell', title: 'Events', target: 'view-events', color: '#74b9ff' },
        { icon: 'fa-list-check', title: 'To-Do', target: 'view-todo', color: '#00b894' },
        { icon: 'fa-person-running', title: 'Exercise', target: 'view-exercise', color: '#fab1a0' },
        { icon: 'fa-wallet', title: 'Finance', target: 'view-finance', color: '#e17055' },
        { icon: 'fa-gear', title: 'Settings', target: 'view-settings', color: isDark ? '#b2bec3' : '#636e72' }
    ];

    let content = '';
    menuItems.forEach(item => {
        let onClick = '';
        if (item.target) {
            onClick = `event.stopPropagation(); window.switchView('${item.target}', '${item.title}'); window.closeCompanionMenu();`;
        } else {
            onClick = `event.stopPropagation(); ${item.action} window.closeCompanionMenu();`;
        }
        const btnStyle = isMobile ? `color:${item.color}; width: 80px; height: 80px; scroll-snap-align: center;` : `color:${item.color}`;
        content += `<button onclick="${onClick}" class="companion-icon-btn" title="${item.title}" style="${btnStyle}"><i class="fa-solid ${item.icon}"></i></button>`;
    });

    menu.innerHTML = content;
    document.body.appendChild(menu);

    // 4. REAL-TIME TRACKING ENGINE (Ghost Follow)
    const updateMenuPos = () => {
        if (!menu.parentElement) return;
        const cRect = companionEl.getBoundingClientRect();
        const mRect = menu.getBoundingClientRect();

        const centerX = cRect.left + (cRect.width / 2);
        const showBelow = cRect.top < 250;

        const targetLeft = centerX;
        const targetTop = showBelow ? (cRect.bottom + 10) : (cRect.top - mRect.height - 10);

        menu.style.left = `${targetLeft}px`;
        menu.style.top = `${targetTop}px`;
        menu.style.transform = `translateX(-50%)`;

        window._companionMenuRAF = requestAnimationFrame(updateMenuPos);
    };
    updateMenuPos();
};


// Render Function (Global so it can be called)
window.renderWanderingCompanion = () => {
    const targetInner = document.getElementById('companion-inner');
    if (!targetInner) return;

    const companions = window.getCompanionsData();

    let idx = parseInt(localStorage.getItem('companion_idx'));
    if (isNaN(idx)) idx = 0;
    if (idx < 0 || idx >= companions.length) idx = 0;

    const data = companions[idx];

    targetInner.innerHTML = window.getCompanionSvg(data.id);
    targetInner.style.color = '';
    targetInner.style.fontSize = '';

    // Check House Mode
    if (localStorage.getItem('companion_house_mode') === 'true') {
        const house = document.createElement('div');
        house.textContent = '🏠';
        house.style.cssText = "position:absolute; bottom:-10px; left:50%; transform:translateX(-50%); font-size:5rem; z-index:5; filter:drop-shadow(0 5px 10px rgba(0,0,0,0.2));";
        targetInner.appendChild(house);

        const svg = targetInner.querySelector('svg');
        if (svg) svg.style.opacity = '0';

        targetInner.classList.add('pet-sleeping');

        if (!targetInner.querySelector('.zzz-bubble')) {
            const zzz = document.createElement('div');
            zzz.className = 'zzz-bubble';
            zzz.textContent = 'Zzz';
            targetInner.appendChild(zzz);
        }
    }
};


// --- MODAL LOGIC ---
const modal = document.getElementById('universal-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');
const modalForm = document.getElementById('modal-form');
let currentContext = '';

// Close modal when clicking on the overlay (empty space)
modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

window.handleDiaryPhotosAdd = (input) => {
    if (!input.files || input.files.length === 0) return;

    const files = Array.from(input.files);
    let loadedCount = 0;

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (e) => {
            if (!window.diaryEditorState.images) window.diaryEditorState.images = [];
            window.diaryEditorState.images.push({
                url: e.target.result,
                caption: '',
                isNew: true,
                name: file.name,
                x: 100 + (window.diaryEditorState.images.length * 20), // Stagger new images
                y: 100 + (window.diaryEditorState.images.length * 20),
                width: 300,
                rotation: (Math.random() * 10) - 5
            });
            loadedCount++;
            if (loadedCount === files.length) {
                // If in integrated viewer mode, refresh it
                const mc = document.querySelector('.modal-content.diary-modal-active');
                if (mc && document.getElementById('diary-spread-container')) {
                    window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
                } else {
                    window.renderDiaryPhotosPreview();
                    // Add marker to content if first image
                    const textarea = document.querySelector('#modal-body textarea[name="content"]');
                    if (textarea && !textarea.value.includes('[Image]')) {
                        const cursor = textarea.selectionStart;
                        const val = textarea.value;
                        const before = val.substring(0, cursor);
                        const after = val.substring(cursor);
                        const prefix = (before && !before.endsWith('\n')) ? '\n' : '';
                        const suffix = (after && !after.startsWith('\n')) ? '\n' : '';
                        textarea.value = before + prefix + '[Image]' + suffix + after;
                    }
                }
            }
        };
        reader.readAsDataURL(file);
    });
    input.value = ''; // Reset input to allow re-selecting same files if removed
};

window.renderDiaryPhotosPreview = () => {
    const container = document.getElementById('diary-photos-preview-list');
    if (!container) return;

    if (!window.diaryEditorState.images || window.diaryEditorState.images.length === 0) {
        container.innerHTML = '<p style="color:#aaa; font-size:0.8rem; grid-column:1/-1; text-align:center;">No photos added yet.</p>';
        return;
    }

    container.innerHTML = window.diaryEditorState.images.map((img, idx) => `
        <div class="diary-photo-preview-item">
            <img src="${img.url}">
            <button type="button" class="diary-photo-remove-btn" onclick="window.removeDiaryPhoto(${idx})"><i class="fa-solid fa-xmark"></i></button>
            <input type="text" class="diary-photo-caption-input" placeholder="Add caption..." 
                   value="${img.caption || ''}" 
                   oninput="window.updateDiaryPhotoCaption(${idx}, this.value)">
        </div>
    `).join('');
};

window.removeDiaryPhoto = (index) => {
    if (window.diaryEditorState.images) {
        window.diaryEditorState.images.splice(index, 1);
        window.renderDiaryPhotosPreview();
    }
};

window.updateDiaryPhotoCaption = (idx, value) => {
    if (window.diaryEditorState.images && window.diaryEditorState.images[idx]) {
        window.diaryEditorState.images[idx].caption = value;
    }
};

window.handleImagePreview = (input, containerId, imgId, nameId, existingId, index) => {
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function (e) {
            const previewContainer = document.getElementById(containerId);
            const previewImg = document.getElementById(imgId);
            const nameDisplay = document.getElementById(nameId);

            if (previewImg) previewImg.src = e.target.result;
            if (previewContainer) previewContainer.style.display = 'block';
            if (nameDisplay) nameDisplay.textContent = input.files[0].name;
        };
        reader.readAsDataURL(input.files[0]);
    }
};

window.clearImageSelection = (inputId, containerId, imgId, nameId, existingId) => {
    const input = document.getElementById(inputId);
    const previewContainer = document.getElementById(containerId);
    const previewImg = document.getElementById(imgId);
    const nameDisplay = document.getElementById(nameId);
    const existingInput = document.getElementById(existingId);

    if (input) input.value = '';
    if (previewContainer) previewContainer.style.display = 'none';
    if (previewImg) previewImg.src = '';
    if (nameDisplay) nameDisplay.textContent = 'No image selected';
    if (existingInput) existingInput.value = '';
};

// --- INDEXED DB MANAGER FOR LARGE ASSETS ---
const IDB_NAME = 'DiaryAssetsDB';
const IDB_VERSION = 1;
const IDB_STORE = 'assets';

window.IndexedDBManager = {
    db: null,
    async open() {
        if (this.db) return this.db;
        return new Promise((resolve, reject) => {
            const req = indexedDB.open(IDB_NAME, IDB_VERSION);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains(IDB_STORE)) {
                    db.createObjectStore(IDB_STORE, { keyPath: 'uuid' });
                }
            };
            req.onsuccess = (e) => {
                this.db = e.target.result;
                resolve(this.db);
            };
            req.onerror = (e) => reject(e.target.error);
        });
    },
    async saveAsset(blobOrString) {
        // If content is small, just return it (unless it's a blob we want to force save)
        if (typeof blobOrString === 'string' && blobOrString.length < 1000 && !blobOrString.startsWith('data:')) return blobOrString;

        await this.open();
        const uuid = crypto.randomUUID();
        const data = { uuid, content: blobOrString, timestamp: Date.now() };
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(IDB_STORE, 'readwrite');
            const store = tx.objectStore(IDB_STORE);
            const req = store.put(data);
            req.onsuccess = () => resolve('indexeddb://' + uuid);
            req.onerror = (e) => reject(e.target.error);
        });
    },
    async getAsset(url) {
        if (!url || !url.startsWith('indexeddb://')) return url;
        const uuid = url.replace('indexeddb://', '');
        await this.open();
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(IDB_STORE, 'readonly');
            const store = tx.objectStore(IDB_STORE);
            const req = store.get(uuid);
            req.onsuccess = () => {
                resolve(req.result ? req.result.content : null);
            };
            req.onerror = (e) => reject(e.target.error);
        });
    }
};

// --- DIARY DRAWING STATE & HELPERS ---
window.diaryDrawingState = {
    currentPage: 0,
    pages: [], // Array of dataURLs
    currentTool: 'pen',
    currentWidth: 4
};

window.setDiaryTool = (tool) => {
    window.diaryDrawingState.currentTool = tool;

    // Visual feedback for tool buttons
    document.querySelectorAll('.diary-tool-btn').forEach(b => {
        b.classList.remove('active');
        b.style.background = 'transparent';
        b.style.color = '#636e72';
    });

    const btn = document.getElementById('btn-diary-tool-' + tool);
    if (btn) {
        btn.classList.add('active');
        btn.style.background = 'white';
        btn.style.color = '#6c5ce7';
        btn.style.boxShadow = '0 2px 8px rgba(108, 92, 231, 0.2)';
    }

    // Update cursor based on tool
    const canvas = document.getElementById('diary-sketch-canvas');
    if (canvas) {
        if (tool === 'eraser') {
            canvas.style.cursor = 'url("data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiM2YzVjZTciIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNMjAgMjBIMTdNMzUgMTUgNyAxMSA3IDExIDE1IDNVMTcgNUwyMSA5TDEzIDE3WiIvPjwvc3ZnPg==") 16 16, auto';
        } else if (tool === 'text') {
            canvas.style.cursor = 'text';
        } else {
            canvas.style.cursor = 'crosshair';
        }
    }
};


window.addDiaryPage = () => {
    window.burnDiaryText(); // Burn any floating text before adding page
    // 1. Save current canvas to state
    window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();

    // 2. Add new empty page (Always as object)
    window.diaryDrawingState.pages.push({ sketch: '', images: [] });
    window.diaryDrawingState.currentPage = window.diaryDrawingState.pages.length - 1;

    // 3. Re-init canvas and update UI
    window.initDiaryCanvas();
    window.updateDrawingPagingUI();
};

window.changeDiaryPage = (dir) => {
    window.burnDiaryText(); // Burn any floating text before changing page
    const newIdx = window.diaryDrawingState.currentPage + dir;
    if (newIdx < 0 || newIdx >= window.diaryDrawingState.pages.length) return;

    // 1. Save current
    window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();

    // 2. Switch
    window.diaryDrawingState.currentPage = newIdx;

    // If the new drawing page is beyond the current visible spread, flip the book
    if (window.diaryEditorState && (newIdx < window.currentDiaryPage || newIdx > window.currentDiaryPage + 1)) {
        window.viewDiaryEntry(window.diaryEditorState.id, newIdx, null, true);
        return;
    }

    // 3. Re-init and Load
    window.initDiaryCanvas();
    window.updateDrawingPagingUI();

    // Smoothly move the overlay if active
    if (window.repositionDrawingOverlay) window.repositionDrawingOverlay();
};

window.updateDrawingPagingUI = () => {
    const label = document.getElementById('drawing-page-label');
    const prevBtn = document.getElementById('btn-draw-prev');
    const nextBtn = document.getElementById('btn-draw-next');
    if (!label) return;

    label.textContent = `${window.diaryDrawingState.currentPage + 1} / ${window.diaryDrawingState.pages.length}`;
    if (prevBtn) prevBtn.disabled = window.diaryDrawingState.currentPage === 0;
    if (nextBtn) nextBtn.disabled = window.diaryDrawingState.currentPage === window.diaryDrawingState.pages.length - 1;

    // Auto-save to hidden input
    const hiddenInput = document.getElementById('diary-drawing-hidden');
    if (hiddenInput) {
        hiddenInput.value = JSON.stringify(window.diaryDrawingState.pages);
    }
};

window.switchDiaryTheme = (theme) => {
    if (window.diaryEditorState) {
        window.diaryEditorState.design = theme;
        // If in integrated viewer mode, refresh it
        const mc = document.querySelector('.modal-content.diary-modal-active');
        if (mc && document.getElementById('diary-spread-container')) {
            window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
        }
    }

    // Original input sync
    const designInput = document.getElementById('diary-design-input');
    if (designInput) designInput.value = theme;

    const themeClasses = {
        'notebook': 'notebook-design-theme',
        'bible': 'bible-theme',
        'regular-book': 'regular-book-theme'
    };

    const mc = document.querySelector('.modal-content');
    if (!mc) return;

    mc.classList.remove('notebook-design-theme', 'bible-theme', 'regular-book-theme');

    if (themeClasses[theme]) {
        mc.classList.add(themeClasses[theme]);
    }

    document.querySelectorAll('.diary-theme-btn').forEach(btn => {
        btn.style.border = '1px solid transparent';
        btn.style.background = '#f1f2f6';
    });
    document.querySelectorAll(`.diary-theme-btn[onclick*="${theme}"]`).forEach(activeBtn => {
        activeBtn.style.border = '2px solid #6c5ce7';
        activeBtn.style.background = '#f0ecff';
    });

    if (window.drawDiaryBackground) {
        requestAnimationFrame(() => window.drawDiaryBackground(null, null, null, theme));
    }
};

window.setDiaryWeather = (weather, btn) => {
    if (window.diaryEditorState) {
        window.diaryEditorState.weather = weather;
        const mc = document.querySelector('.modal-content.diary-modal-active');
        if (mc && document.getElementById('diary-spread-container')) {
            window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
        }
    }
    const input = document.getElementById('diary-weather-input');
    if (input) input.value = weather;

    const btns = document.querySelectorAll('.weather-icon-btn');
    btns.forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
};

window.fetchWeatherForDiary = () => {
    const input = document.getElementById('diary-weather-input');
    if (!input) return;

    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
            const data = await res.json();
            const w = data.current_weather;

            let desc = 'Sunny';
            const code = w.weathercode;
            if (code >= 1 && code <= 3) desc = 'Cloudy';
            else if (code === 45 || code === 48) desc = 'Cloudy';
            else if (code >= 51 && code <= 67) desc = 'Rainy';
            else if (code >= 71 && code <= 77) desc = 'Snowy';
            else if (code >= 80 && code <= 82) desc = 'Rainy';
            else if (code >= 95) desc = 'Stormy';

            // Auto-select the corresponding button
            const weatherBtn = document.querySelector(`.weather-icon-btn[title="${desc}"]`);
            window.setDiaryWeather(desc, weatherBtn);
        } catch (e) {
            console.error(e);
        }
    });
};

// --- DIARY FOCUS MODE ---
window.toggleDiaryFocus = () => {
    const leftPage = document.querySelector('.diary-page.left');
    const ringBinder = document.querySelector('.ring-binder');
    const btnIcon = document.getElementById('diary-focus-btn-icon');

    if (!leftPage) return;

    const isFocus = leftPage.style.display === 'none';

    const modalContent = document.querySelector('.modal-content');

    if (isFocus) {
        leftPage.style.display = '';
        if (ringBinder) ringBinder.style.display = '';
        if (btnIcon) {
            btnIcon.classList.remove('fa-compress');
            btnIcon.classList.add('fa-expand');
        }
        if (modalContent) modalContent.classList.remove('diary-focus-active');
    } else {
        leftPage.style.display = 'none';
        if (ringBinder) ringBinder.style.display = 'none';
        if (btnIcon) {
            btnIcon.classList.remove('fa-expand');
            btnIcon.classList.add('fa-compress');
        }
        if (modalContent) modalContent.classList.add('diary-focus-active');
    }
};

// --- DIARY DRAWING HELPER ---
// Helper to precisely position the drawing overlay over the active page in the spread
window.repositionDrawingOverlay = (mode = 'page') => {
    const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
    const diarySpread = document.getElementById('diary-spread-container');
    const viewer = document.querySelector('.diary-viewer');

    if (!scrollWrapper || !diarySpread || !viewer) return;

    if (mode === 'fullscreen') {
        scrollWrapper.style.display = 'block';
        scrollWrapper.style.position = 'absolute';
        scrollWrapper.style.top = '0';
        scrollWrapper.style.left = '0';
        scrollWrapper.style.width = '100%';
        scrollWrapper.style.height = '100%';
        scrollWrapper.style.zIndex = '210';
        scrollWrapper.style.background = 'white'; // Opaque for fullscreen
        scrollWrapper.classList.add('drawing-fullscreen');
    } else {
        const isRightPage = window.diaryDrawingState.currentPage > (window.currentDiaryPage || 0);
        const targetPageEl = isRightPage ? document.querySelector('.diary-page.right') : document.querySelector('.diary-page.left');

        if (targetPageEl) {
            const pageRect = targetPageEl.getBoundingClientRect();
            const viewerRect = viewer.getBoundingClientRect();

            scrollWrapper.style.display = 'block';
            scrollWrapper.style.position = 'absolute';
            scrollWrapper.style.top = (pageRect.top - viewerRect.top) + 'px';
            scrollWrapper.style.left = (pageRect.left - viewerRect.left) + 'px';
            scrollWrapper.style.width = pageRect.width + 'px';
            scrollWrapper.style.height = pageRect.height + 'px';
            scrollWrapper.style.zIndex = '150';
            scrollWrapper.style.background = 'transparent'; // Transparent for inline
        }
        scrollWrapper.classList.remove('drawing-fullscreen');
    }

    // Ensure container inside matches
    const container = document.getElementById('diary-drawing-container');
    if (container) {
        container.style.width = '100%';
        container.style.height = '100%';
    }
};

window.toggleDiaryDrawing = (mode = 'inline') => {
    const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
    const editorContainer = document.getElementById('editor-container');
    const drawingTools = document.getElementById('diary-drawing-tools');
    const modalContent = document.querySelector('.modal-content');
    const companion = document.getElementById('wandering-companion');
    const toolbar = document.querySelector('.ql-toolbar');

    if (!scrollWrapper) return;

    // Distinguish between closing and opening
    const isCurrentlyVisible = !scrollWrapper.classList.contains('hidden');

    // If it's already visible, then we're EXITING drawing mode
    if (isCurrentlyVisible) {
        scrollWrapper.classList.add('hidden');
        if (modalContent) modalContent.classList.remove('diary-drawing-mode-active');
        document.body.classList.remove('diary-drawing-mode-active');
        window.isDrawingSessionActive = false;
        if (companion) companion.style.display = 'flex';
        if (drawingTools) drawingTools.classList.add('hidden');
        if (toolbar) toolbar.style.display = 'block';
        if (editorContainer) editorContainer.style.display = 'block';

        if (modalContent) {
            modalContent.classList.remove('no-select-all');
            modalContent.oncontextmenu = null;
        }

        // Re-render the diary to ensure correct layout and content restoration
        if (window.diaryEditorState && window.diaryEditorState.id !== undefined) {
            const hiddenDrawing = document.getElementById('diary-drawing-hidden');
            if (hiddenDrawing && window.getDiaryLayerData) {
                window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();
                (async () => {
                    try {
                        await window.flushDiaryDrawing();
                        hiddenDrawing.value = JSON.stringify(window.diaryDrawingState.pages);
                        window.diaryEditorState.drawing = window.diaryDrawingState.pages;
                        window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
                    } catch (err) {
                        console.error('Failed to save drawing:', err);
                        window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
                    }
                })();
            } else {
                window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
            }
        }
        return;
    }

    // Otherwise, we are ENTERING drawing mode
    scrollWrapper.classList.remove('hidden');
    if (modalContent) modalContent.classList.add('diary-drawing-mode-active');
    document.body.classList.add('diary-drawing-mode-active');
    window.isDrawingSessionActive = true;

    if (companion) companion.style.display = 'none';
    if (editorContainer) editorContainer.style.display = 'none';
    if (toolbar) toolbar.style.display = 'none';
    if (drawingTools) {
        drawingTools.classList.remove('hidden');
        drawingTools.style.display = 'flex';
    }

    // POSITION DRAWING OVERLAY
    if (window.repositionDrawingOverlay) window.repositionDrawingOverlay(mode === 'fullscreen' ? 'fullscreen' : 'page');

    // Setup Paging State - Safely initialize if not done by viewDiaryEntry
    if (!window.diaryDrawingState.pages || window.diaryDrawingState.pages.length === 0) {
        const hiddenDrawing = document.getElementById('diary-drawing-hidden');
        try {
            const savedPages = JSON.parse(hiddenDrawing.value || "[]");
            window.diaryDrawingState.pages = savedPages.length > 0 ? savedPages.map(p => {
                if (typeof p === 'string') return { sketch: p, images: [] };
                return p;
            }) : [{ sketch: '', images: [] }];
        } catch (e) {
            window.diaryDrawingState.pages = [{ sketch: '', images: [] }];
        }
    }

    if (window.currentDiaryPage !== undefined && window.diaryDrawingState.pages.length <= window.currentDiaryPage) {
        while (window.diaryDrawingState.pages.length <= window.currentDiaryPage) {
            window.diaryDrawingState.pages.push({ sketch: '', images: [] });
        }
        window.diaryDrawingState.currentPage = window.currentDiaryPage;
    }

    window.initDiaryCanvas();
    window.updateDrawingPagingUI();
    window.setDiaryTool(window.diaryDrawingState.currentTool || 'pen');

    if (modalContent) {
        modalContent.classList.add('no-select-all');
        modalContent.oncontextmenu = (e) => { e.preventDefault(); e.stopPropagation(); return false; };
        modalContent.style.webkitTouchCallout = 'none';
    }
};

window._diaryDrawingClickTimer = null;
window.handleDiaryDrawingClick = () => {
    if (window._diaryDrawingClickTimer) {
        clearTimeout(window._diaryDrawingClickTimer);
        window._diaryDrawingClickTimer = null;
        window.toggleDiaryDrawing('fullscreen'); // Double click
    } else {
        window._diaryDrawingClickTimer = setTimeout(() => {
            window._diaryDrawingClickTimer = null;
            window.toggleDiaryDrawing('inline'); // Single click
        }, 250);
    }
};

// --- NEW: DIARY EDITOR PAGING HELPERS ---
window.changeDiaryEditorPage = (dir) => {
    if (!window.diaryQuill || !window.diaryEditorState) return;

    // Save current page content
    window.diaryEditorState.pages[window.diaryEditorState.currentPage] = window.diaryQuill.root.innerHTML;

    const newIdx = window.diaryEditorState.currentPage + dir;
    if (newIdx < 0 || newIdx >= window.diaryEditorState.pages.length) return;

    window.diaryEditorState.currentPage = newIdx;
    window.diaryQuill.root.innerHTML = window.diaryEditorState.pages[newIdx];
    window.updateDiaryEditorPagingUI();
};

window.addDiaryEditorPage = () => {
    if (!window.diaryQuill || !window.diaryEditorState) return;
    // Save current
    window.diaryEditorState.pages[window.diaryEditorState.currentPage] = window.diaryQuill.root.innerHTML;

    // Add new empty page
    window.diaryEditorState.pages.push('');
    window.diaryEditorState.currentPage = window.diaryEditorState.pages.length - 1;

    window.diaryQuill.root.innerHTML = '';
    window.updateDiaryEditorPagingUI();

    // Update hidden input
    const hidden = document.getElementById('diary-content-hidden');
    if (hidden) hidden.value = window.diaryEditorState.pages.join('[PAGE_BREAK]');
};

window.updateDiaryEditorPagingUI = () => {
    const label = document.getElementById('editor-page-label');
    const totalPages = window.diaryEditorState.pages.length;
    const currentIdx = window.diaryEditorState.currentPage;

    if (label) label.textContent = `Page ${currentIdx + 1} / ${totalPages}`;

    const btnPrev = document.getElementById('btn-prev-page');
    const btnNext = document.getElementById('btn-next-page');

    if (btnPrev) btnPrev.disabled = currentIdx === 0;
    if (btnNext) btnNext.disabled = currentIdx === totalPages - 1;

    // Update hidden input to ensure it's in sync
    const hidden = document.getElementById('diary-content-hidden');
    if (hidden) hidden.value = window.diaryEditorState.pages.join('[PAGE_BREAK]');
};

window.copyDiaryCanvas = async () => {
    const canvas = document.getElementById('diary-sketch-canvas');
    if (!canvas) return;

    try {
        canvas.toBlob(async (blob) => {
            if (!blob) {
                alert('Failed to create image.');
                return;
            }
            try {
                await navigator.clipboard.write([
                    new ClipboardItem({ 'image/png': blob })
                ]);
                const btn = document.getElementById('btn-diary-copy');
                if (btn) {
                    const original = btn.innerHTML;
                    btn.innerHTML = '<i class="fa-solid fa-check"></i>';
                    setTimeout(() => btn.innerHTML = original, 1000);
                }
            } catch (err) {
                console.error(err);
                alert('Clipboard write failed. Secure context required.');
            }
        });
    } catch (e) {
        console.error(e);
    }
};

// Helper to get separated layers for saving
window.getDiaryLayerData = () => {
    const sketchCanvas = document.getElementById('diary-sketch-canvas');
    const bgCanvas = document.getElementById('diary-bg-canvas');
    const currentState = window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] || {};

    return {
        sketch: sketchCanvas ? sketchCanvas.toDataURL() : (currentState.sketch || ''),
        bg: bgCanvas ? bgCanvas.toDataURL() : (currentState.bg || ''),
        images: Array.isArray(currentState.images) ? [...currentState.images] : []
    };
};

window.drawTextOnDiaryCanvas = (ctx, text, x = 20, y = 20, color = null, size = null) => {
    ctx.save();
    // Use provided color/size or fallback to current settings
    ctx.fillStyle = color || document.getElementById('sketch-color')?.value || '#000000';


    // Dynamic Font Size
    let fontSize;
    if (size) {
        fontSize = size;
    } else {
        const currentWidth = window.diaryDrawingState?.currentWidth || 4;
        fontSize = Math.max(16, currentWidth * 2 + 10);
    }


    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.textBaseline = "top";

    const dpr = window.devicePixelRatio || 1;
    const lineHeight = fontSize * 1.4;
    const canvasLogicalWidth = ctx.canvas.width / dpr;
    const maxWidth = canvasLogicalWidth - x - 20;

    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
        const words = lines[i].split(' ');
        let line = '';

        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                ctx.fillText(line, x, y);
                line = words[n] + ' ';
                y += lineHeight;
            } else {
                line = testLine;
            }
        }
        ctx.fillText(line, x, y);
        y += lineHeight;
    }
    ctx.restore();

    // Trigger save state
    const hiddenInput = document.getElementById('diary-drawing-hidden');
    if (hiddenInput && window.diaryDrawingState) {
        window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();
        hiddenInput.value = JSON.stringify(window.diaryDrawingState.pages);
    }
};

window.createMovableText = (text, x, y, color, fontSize) => {
    const container = document.getElementById('diary-drawing-container');
    const el = document.createElement('div');
    el.className = 'diary-floating-text';
    el.textContent = text;
    // Match canvas font style: bold sans-serif
    el.style.cssText = `
        position: absolute; left: ${x}px; top: ${y}px;
        color: ${color}; font-size: ${fontSize}px; font-family: sans-serif; font-weight: bold;
        white-space: pre-wrap; cursor: move; z-index: 15;
        padding: 4px; border: 1px dashed transparent;
        max-width: ${container.offsetWidth - x - 20}px;
        line-height: 1.4;
    `;

    // Hover effect
    el.onmouseover = () => el.style.border = '1px dashed #aaa';
    el.onmouseout = () => el.style.border = '1px dashed transparent';

    // Double click to delete
    el.ondblclick = (e) => {
        e.stopPropagation();
        if (confirm('Delete text?')) el.remove();
    };

    // Drag Logic
    let isDragging = false;
    let startX, startY, initialLeft, initialTop;

    const onStart = (clientX, clientY) => {
        isDragging = true;
        startX = clientX;
        startY = clientY;
        initialLeft = el.offsetLeft;
        initialTop = el.offsetTop;
        el.style.border = '1px dashed var(--secondary-accent)';
    };

    const onMove = (clientX, clientY) => {
        if (!isDragging) return;
        const dx = clientX - startX;
        const dy = clientY - startY;
        el.style.left = (initialLeft + dx) + 'px';
        el.style.top = (initialTop + dy) + 'px';
    };

    const onEnd = () => {
        isDragging = false;
        el.style.border = '1px dashed transparent';
    };

    // Mouse Events
    el.addEventListener('mousedown', e => {
        if (e.button !== 0) return;
        e.stopPropagation();
        onStart(e.clientX, e.clientY);

        const move = e => onMove(e.clientX, e.clientY);
        const up = () => {
            onEnd();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', up);
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', up);
    });

    // Touch Events (for iPad/Mobile)
    el.addEventListener('touchstart', e => {
        e.stopPropagation();
        const touch = e.touches[0];
        onStart(touch.clientX, touch.clientY);

        const move = e => {
            e.preventDefault();
            const t = e.touches[0];
            onMove(t.clientX, t.clientY);
        };
        const end = () => {
            onEnd();
            document.removeEventListener('touchmove', move);
            document.removeEventListener('touchend', end);
        };
        document.addEventListener('touchmove', move, { passive: false });
        document.addEventListener('touchend', end);
    }, { passive: false });

    container.appendChild(el);
};

window.burnDiaryText = () => {
    const canvas = document.getElementById('diary-sketch-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const container = document.getElementById('diary-drawing-container');
    const texts = container.querySelectorAll('.diary-floating-text');

    if (texts.length === 0) return;

    texts.forEach(el => {
        const x = el.offsetLeft;
        const y = el.offsetTop;
        const text = el.textContent;
        const color = el.style.color;
        const fontSize = parseInt(el.style.fontSize);

        window.drawTextOnDiaryCanvas(ctx, text, x, y, color, fontSize);
        el.remove();
    });
};

window.addFloatingText = (x, y) => {
    const container = document.getElementById('diary-drawing-container');
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const relX = x - rect.left;
    const relY = y - rect.top;

    const color = document.getElementById('sketch-color')?.value || '#000000';
    const currentWidth = window.diaryDrawingState?.currentWidth || 4;
    const fontSize = Math.max(16, currentWidth * 2 + 10);

    const wrapper = document.createElement('div');
    wrapper.className = 'floating-text-wrapper';
    wrapper.style.cssText = `position:absolute; left:${relX}px; top:${relY}px; z-index:20; background:rgba(255,255,255,0.9); border:1px dashed #aaa; padding:5px; border-radius:8px; box-shadow:0 4px 15px rgba(0,0,0,0.1); display:flex; flex-direction:column; gap:5px; min-width:200px;`;


    // Toolbar
    const toolbar = document.createElement('div');
    toolbar.style.cssText = "display:flex; justify-content:space-between; align-items:center; cursor:move; background:#f1f2f6; padding:4px 8px; border-radius:6px; margin-bottom:5px;";
    toolbar.innerHTML = `<i class="fa-solid fa-grip-lines" style="color:#aaa;"></i>`;


    const btnGroup = document.createElement('div');
    btnGroup.style.display = 'flex';
    btnGroup.style.gap = '5px';

    const btnCancel = document.createElement('button');
    btnCancel.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    btnCancel.style.cssText = "border:none; background:#ff7675; color:white; border-radius:4px; cursor:pointer; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-size:0.8rem;";

    const btnSave = document.createElement('button');
    btnSave.innerHTML = '<i class="fa-solid fa-check"></i>';
    btnSave.style.cssText = "border:none; background:#00b894; color:white; border-radius:4px; cursor:pointer; width:24px; height:24px; display:flex; align-items:center; justify-content:center; font-size:0.8rem;";


    btnGroup.appendChild(btnCancel);
    btnGroup.appendChild(btnSave);
    toolbar.appendChild(btnGroup);
    wrapper.appendChild(toolbar);

    // Input
    const input = document.createElement('textarea');
    input.placeholder = "Type here...";
    input.style.cssText = `border:none; background:transparent; outline:none; font-family:sans-serif; font-weight:bold; font-size:${fontSize}px; color:${color}; width:100%; min-height:60px; resize:vertical; line-height:1.4;`;


    wrapper.appendChild(input);
    container.appendChild(wrapper);


    setTimeout(() => input.focus(), 50);

    // Drag Logic
    let isDragging = false;
    let startX, startY, startLeft, startTop;

    toolbar.onmousedown = (e) => {
        if (e.target.closest('button')) return;
        if (e.target.closest('button')) return;
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        startLeft = wrapper.offsetLeft;
        startTop = wrapper.offsetTop;
        e.preventDefault();
    };


    // Touch support for drag
    toolbar.ontouchstart = (e) => {
        if (e.target.closest('button')) return;
        if (e.target.closest('button')) return;
        isDragging = true;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        startLeft = wrapper.offsetLeft;
        startTop = wrapper.offsetTop;
        e.preventDefault();
    };

    const onMove = (e) => {
        if (!isDragging) return;
        const clientX = e.clientX || (e.touches ? e.touches[0].clientX : 0);
        const clientY = e.clientY || (e.touches ? e.touches[0].clientY : 0);
        const dx = clientX - startX;
        const dy = clientY - startY;
        wrapper.style.left = (startLeft + dx) + 'px';
        wrapper.style.top = (startTop + dy) + 'px';
    };

    const onUp = () => {
        isDragging = false;
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onUp);

    const cleanup = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('touchend', onUp);
        wrapper.remove();
    };

    btnCancel.onclick = cleanup;

    btnSave.onclick = () => {
        const text = input.value;
        if (text.trim()) {
            // Calculate position relative to canvas
            const textX = wrapper.offsetLeft + input.offsetLeft;
            const textY = wrapper.offsetTop + input.offsetTop;

            window.createMovableText(text, textX, textY, color, fontSize);
        }
        cleanup();
    };
};

// --- NEW: Floating Image Helper (Pinch to Zoom) ---
window.addFloatingImage = (src) => {
    const container = document.getElementById('diary-drawing-container');
    if (!container) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'floating-image-wrapper';
    wrapper.style.cssText = `position:absolute; left:50px; top:50px; z-index:20; display:inline-block; width:200px; touch-action:none;`; // touch-action: none needed for pinch/drag on the image itself
    wrapper.style.cssText = `position:absolute; left:50px; top:50px; z-index:20; display:inline-block; width:200px; touch-action:none; border: 2px dashed #aaa;`;

    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = "width:100%; height:auto; display:block; border:2px dashed #aaa; pointer-events:none;";
    img.style.cssText = "width:100%; height:auto; display:block; pointer-events:none;";

    // Toolbar
    const toolbar = document.createElement('div');
    toolbar.style.cssText = "position:absolute; top:-35px; left:0; display:flex; gap:5px; background:rgba(255,255,255,0.8); padding:5px; border-radius:8px; box-shadow:0 2px 5px rgba(0,0,0,0.1);";

    const btnOk = document.createElement('button');
    btnOk.type = 'button';
    btnOk.innerHTML = '<i class="fa-solid fa-check"></i>';
    btnOk.style.cssText = "border:none; background:#00b894; color:white; width:24px; height:24px; border-radius:4px; cursor:pointer;";

    const btnCancel = document.createElement('button');
    btnCancel.type = 'button';
    btnCancel.innerHTML = '<i class="fa-solid fa-xmark"></i>';
    btnCancel.style.cssText = "border:none; background:#ff7675; color:white; width:24px; height:24px; border-radius:4px; cursor:pointer;";

    // Resize Handle
    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'resize-handle';
    resizeHandle.style.cssText = "position:absolute; bottom:-10px; right:-10px; width:24px; height:24px; background:var(--secondary-accent, #6c5ce7); border-radius:50%; cursor:nwse-resize; z-index:25; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 5px rgba(0,0,0,0.2);";
    resizeHandle.innerHTML = '<i class="fa-solid fa-up-right-and-down-left-from-center" style="color:white; font-size:10px;"></i>';

    toolbar.appendChild(btnOk);
    toolbar.appendChild(btnCancel);
    wrapper.appendChild(toolbar);
    wrapper.appendChild(img);
    wrapper.appendChild(resizeHandle);
    container.appendChild(wrapper);

    // Interaction Logic
    let isDragging = false;
    let startX, startY, initialLeft, initialTop;
    let initialPinchDist = 0;
    let initialWidth = 200;

    // Mouse/Touch Down for Drag
    const onStart = (e) => {
        if (e.target.closest('.resize-handle')) return; // Skip if resizing
        if (e.target.closest('button')) return;
        if (e.touches && e.touches.length > 1) return; // Pinch handled separately

        isDragging = true;
        const clientX = e.clientX || e.touches[0].clientX;
        const clientY = e.clientY || e.touches[0].clientY;
        startX = clientX;
        startY = clientY;
        initialLeft = wrapper.offsetLeft;
        initialTop = wrapper.offsetTop;
        e.preventDefault();
    };

    const onMove = (e) => {
        if (isDragging) {
            const clientX = e.clientX || (e.touches ? e.touches[0].clientX : 0);
            const clientY = e.clientY || (e.touches ? e.touches[0].clientY : 0);
            const dx = clientX - startX;
            const dy = clientY - startY;
            wrapper.style.left = (initialLeft + dx) + 'px';
            wrapper.style.top = (initialTop + dy) + 'px';
            e.preventDefault();
        }
    };

    const onEnd = () => {
        isDragging = false;
    };

    // Pinch Logic
    const onTouchStart = (e) => {
        if (e.touches.length === 2) {
            isDragging = false;
            initialPinchDist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            );
            initialWidth = wrapper.offsetWidth;
            e.preventDefault();
        } else {
            onStart(e);
        }
    };

    const onTouchMove = (e) => {
        if (e.touches.length === 2) {
            const dist = Math.hypot(
                e.touches[0].clientX - e.touches[1].clientX,
                e.touches[0].clientY - e.touches[1].clientY
            );
            const scale = dist / initialPinchDist;
            wrapper.style.width = (initialWidth * scale) + 'px';
            e.preventDefault();
        } else {
            onMove(e);
        }
    };

    // Resize Logic (Handle)
    const onResizeStart = (e) => {
        e.stopPropagation();
        e.preventDefault();
        const clientX = e.clientX || e.touches[0].clientX;
        const clientY = e.clientY || e.touches[0].clientY;
        const startW = wrapper.offsetWidth;
        const startX = clientX;

        const onResizeMove = (moveEvent) => {
            const curX = moveEvent.clientX || (moveEvent.touches ? moveEvent.touches[0].clientX : 0);
            const newW = Math.max(50, startW + (curX - startX));
            wrapper.style.width = newW + 'px';
        };

        const onResizeEnd = () => {
            document.removeEventListener('mousemove', onResizeMove);
            document.removeEventListener('mouseup', onResizeEnd);
            document.removeEventListener('touchmove', onResizeMove);
            document.removeEventListener('touchend', onResizeEnd);
        };

        document.addEventListener('mousemove', onResizeMove);
        document.addEventListener('mouseup', onResizeEnd);
        document.addEventListener('touchmove', onResizeMove, { passive: false });
        document.addEventListener('touchend', onResizeEnd);
    };

    resizeHandle.addEventListener('mousedown', onResizeStart);
    resizeHandle.addEventListener('touchstart', onResizeStart, { passive: false });

    // Double Click to Toggle Controls (Preview Mode)
    wrapper.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (toolbar.style.display === 'none') {
            toolbar.style.display = 'flex';
            wrapper.style.border = '2px dashed #aaa';
            resizeHandle.style.display = 'flex';
        } else {
            toolbar.style.display = 'none';
            wrapper.style.border = 'none';
            resizeHandle.style.display = 'none';
        }
    });

    wrapper.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);

    wrapper.addEventListener('touchstart', onTouchStart, { passive: false });
    wrapper.addEventListener('touchmove', onTouchMove, { passive: false });
    wrapper.addEventListener('touchend', onEnd);

    // Burn Logic
    btnOk.onclick = () => {
        const canvas = document.getElementById('diary-sketch-canvas');
        const bgCanvas = document.getElementById('diary-bg-canvas');
        const ctx = (bgCanvas || canvas).getContext('2d');

        const rect = wrapper.getBoundingClientRect();
        const containerRect = container.getBoundingClientRect();

        // Calculate relative position
        const x = (rect.left - containerRect.left);
        const y = (rect.top - containerRect.top);
        const w = rect.width;
        const h = rect.height;

        const actualImg = new Image();
        actualImg.src = src;
        actualImg.onload = () => {
            ctx.drawImage(actualImg, x, y, w, h);

            // Trigger save
            const hiddenInput = document.getElementById('diary-drawing-hidden');
            if (hiddenInput && window.diaryDrawingState) {
                window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();
                hiddenInput.value = JSON.stringify(window.diaryDrawingState.pages);
            }
            cleanup();
        };
    };

    btnCancel.onclick = () => cleanup();

    const cleanup = () => {
        wrapper.remove();
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onEnd);
    };
};

window.pasteToDiaryCanvas = async () => {
    const canvas = document.getElementById('diary-sketch-canvas');
    const bgCanvas = document.getElementById('diary-bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    try {
        const items = await navigator.clipboard.read();
        for (const item of items) {
            // 1. Handle Image
            const imgType = item.types.find(t => t.startsWith('image/'));
            if (imgType) {
                const blob = await item.getType(imgType);
                const url = URL.createObjectURL(blob);
                window.addFloatingImage(url);
                return;
            }

            // 2. Handle Text
            const textType = item.types.find(t => t === 'text/plain');
            if (textType) {
                const blob = await item.getType(textType);
                const text = await blob.text();
                if (text) {
                    window.drawTextOnDiaryCanvas(ctx, text);
                    return;
                }
            }
        }

        // Fallback: Try readText directly
        const text = await navigator.clipboard.readText();
        if (text) {
            window.drawTextOnDiaryCanvas(ctx, text);
            return;
        }

        alert('No image or text in clipboard.');
    } catch (err) {
        console.error(err);
        // Fallback for Firefox/others if read() is denied but readText() might work
        try {
            const text = await navigator.clipboard.readText();
            if (text) {
                window.drawTextOnDiaryCanvas(ctx, text);
                return;
            }
        } catch (e2) {
            alert('Paste failed. Please allow clipboard permissions or use HTTPS.');
        }
    }
};

window.clearDiaryCanvas = () => {
    const canvas = document.getElementById('diary-sketch-canvas');
    const bgCanvas = document.getElementById('diary-bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Also clear BG canvas? Usually 'Clear' means everything.
    if (bgCanvas) {
        const bgCtx = bgCanvas.getContext('2d');
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    }

    document.getElementById('diary-drawing-hidden').value = '';
};

// [Removed duplicate initDiaryCanvas - consolidated at end of file]
window.initDiaryCanvas = null; // Placeholder to prevent reference errors before full load if specific order matters, though likely unnecessary in function scope.


function openModal(context, editId = null, dateVal = null) {
    currentContext = context;
    modal.classList.remove('hidden');
    // Reset Modal Size
    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) {
        modalContent.className = 'modal-content';
        modalContent.style.maxWidth = '500px'; // Default for other contexts
        modalContent.classList.remove('no-select-all'); // Ensure selection is enabled
        modalContent.oncontextmenu = null;

        // Reset resize properties
        modalContent.style.resize = '';
        modalContent.style.overflow = '';
        modalContent.style.width = '';
        modalContent.style.height = '';
        modalContent.style.display = '';
        modalContent.style.flexDirection = '';
        modalContent.style.margin = '';

        // Remove custom resize handle if exists
        const handle = modalContent.querySelector('.custom-resize-handle');
        if (handle) handle.remove();

        // Reset body styles
        if (modalBody) {
            modalBody.style.flex = '';
            modalBody.style.overflowY = '';
            modalBody.style.minHeight = '';
            modalBody.style.display = '';
            modalBody.style.flexDirection = '';
            modalBody.style.height = '';
            modalBody.style.padding = '';
        }

        // Reset form styles (prevent diary full-height leakage)
        if (modalForm) {
            modalForm.style.height = '';
            modalForm.style.display = '';
            modalForm.style.flexDirection = '';
            modalForm.style.flex = '';
            modalForm.style.minHeight = '';
        }
    }

    // Store editId for submit handler
    if (editId) {
        modalForm.dataset.editId = editId;
    } else {
        delete modalForm.dataset.editId;
    }

    // Ensure footer is visible and reset for normal modal usage
    const footer = modal.querySelector('.modal-footer');
    if (footer) {
        footer.style.display = 'flex';
        let deleteBtn = '';
        if (editId && context === 'events') {
            deleteBtn = `<button type="button" class="btn-danger" onclick="if(window.deleteItem('${context}', ${editId})) closeModal();" style="margin-right: auto; background: #ff7675; color: white; border: none; padding: 8px 15px; border-radius: 10px; font-weight: 600; cursor: pointer;">Delete</button>`;
        }

        footer.innerHTML = `
            ${deleteBtn}
            <button type="button" class="btn-secondary" onclick="closeModal()" oncontextmenu="return false;">Cancel</button>
            <button type="submit" class="btn-primary">Save</button>
        `;
    }

    let formHtml = '';

    if (context === 'diary') {
        window.viewDiaryEntry(editId, 0, null, true);
        return;
    }

    if (context === 'diary_old_backup') { // Preserved just in case

        formHtml = `
            <div class="diary-viewer" style="flex:1; display:flex; flex-direction:column; min-height:0;">
                <input type="hidden" name="date" value="${item ? item.date : window.formatLocalDate(new Date())}">
                <input type="hidden" name="weather" id="diary-weather-input" value="${item ? (item.weather || 'Sunny') : 'Sunny'}">
                <input type="hidden" name="design" id="diary-design-input" value="${item ? (item.design || 'notebook') : 'notebook'}">
                <input type="file" id="diary-image-upload" name="image" accept="image/*" style="display:none;" onchange="handleImagePreview(this, 'image-preview-container', 'preview-img', 'file-name-display', 'existing-image-input')">
                <input type="hidden" name="existingImage" id="existing-image-input" value="${item ? (item.image || '') : ''}">

                <div class="diary-spread">

                    <div class="diary-page left">
                        <div class="diary-page-content-wrapper">
                            <div class="diary-config-scroll-area">
                                <div style="font-weight:700; color:#888; font-size:0.9rem; text-transform:uppercase; margin-bottom:15px; letter-spacing:1px;">Quick Tools</div>
                                
                                <!-- Compact Toolbar - 3 Rows -->
                                <div class="diary-toolbar-rows" style="display:flex; flex-direction:column; gap:10px; margin-bottom:15px;">
                                    <!-- 1st Row: Design Selection -->
                                    <div class="diary-toolbar-row design-row" style="display:flex; gap:6px; align-items:center;">
                                        <span style="font-size:0.7rem; color:#999; font-weight:600; white-space:nowrap; min-width:40px;">Design</span>
                                        <button type="button" class="btn-secondary diary-theme-btn" onclick="window.switchDiaryTheme('notebook')" style="flex:1; font-size:0.75rem; padding:8px 4px; border-radius:8px; background:#f1f2f6; border:1px solid transparent; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:4px;" title="Notebook"><i class="fa-solid fa-note-sticky"></i><span class="theme-label">Note</span></button>
                                        <button type="button" class="btn-secondary diary-theme-btn" onclick="window.switchDiaryTheme('bible')" style="flex:1; font-size:0.75rem; padding:8px 4px; border-radius:8px; background:#f1f2f6; border:1px solid transparent; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:4px;" title="Bible"><i class="fa-solid fa-book-bible"></i><span class="theme-label">Bible</span></button>
                                        <button type="button" class="btn-secondary diary-theme-btn" onclick="window.switchDiaryTheme('regular-book')" style="flex:1; font-size:0.75rem; padding:8px 4px; border-radius:8px; background:#f1f2f6; border:1px solid transparent; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:4px;" title="Classic"><i class="fa-solid fa-book"></i><span class="theme-label">Classic</span></button>
                                    </div>

                                    <!-- 2nd Row: Weather Selection -->
                                    <div class="diary-toolbar-row weather-row" style="display:flex; gap:6px; align-items:center;">
                                        <span style="font-size:0.7rem; color:#999; font-weight:600; white-space:nowrap; min-width:40px;">Weather</span>
                                        <div class="weather-selector" style="display:flex; gap:4px; flex:1;">
                                            <button type="button" class="weather-icon-btn ${item && item.weather === 'Sunny' ? 'active' : (!item ? 'active' : '')}" onclick="window.setDiaryWeather('Sunny', this)" title="Sunny" style="flex:1;"><i class="fa-solid fa-sun"></i></button>
                                            <button type="button" class="weather-icon-btn ${item && item.weather === 'Cloudy' ? 'active' : ''}" onclick="window.setDiaryWeather('Cloudy', this)" title="Cloudy" style="flex:1;"><i class="fa-solid fa-cloud"></i></button>
                                            <button type="button" class="weather-icon-btn ${item && item.weather === 'Rainy' ? 'active' : ''}" onclick="window.setDiaryWeather('Rainy', this)" title="Rainy" style="flex:1;"><i class="fa-solid fa-cloud-showers-heavy"></i></button>
                                            <button type="button" class="weather-icon-btn ${item && item.weather === 'Snowy' ? 'active' : ''}" onclick="window.setDiaryWeather('Snowy', this)" title="Snowy" style="flex:1;"><i class="fa-solid fa-snowflake"></i></button>
                                            <button type="button" class="weather-icon-btn ${item && item.weather === 'Stormy' ? 'active' : ''}" onclick="window.setDiaryWeather('Stormy', this)" title="Stormy" style="flex:1;"><i class="fa-solid fa-cloud-bolt"></i></button>
                                        </div>
                                    </div>

                                    <!-- 3rd Row: Add Content -->
                                    <div class="diary-toolbar-row action-row" style="display:flex; gap:6px; align-items:center;">
                                        <span style="font-size:0.7rem; color:#999; font-weight:600; white-space:nowrap; min-width:40px;">Add</span>
                                        <button type="button" class="btn-secondary" onclick="document.getElementById('diary-photos-upload').click();" style="flex:1; padding:8px; border-radius:8px; background:#6c5ce7; color:white; border:none; cursor:pointer; font-weight:600; font-size:0.75rem; display:flex; align-items:center; justify-content:center; gap:5px;" title="Add Photos"><i class="fa-solid fa-camera"></i><span>Photo</span></button>
                                        <button type="button" class="btn-secondary" onclick="window.openStickerPalette()" style="flex:1; padding:8px; border-radius:8px; background:#fdcb6e; color:#333; border:none; cursor:pointer; font-weight:600; font-size:0.75rem; display:flex; align-items:center; justify-content:center; gap:5px;" title="Add Sticker"><i class="fa-solid fa-face-smile"></i><span>Sticker</span></button>
                                    </div>
                                </div>

                                <!-- Photos Preview -->
                                <input type="file" id="diary-photos-upload" name="photos_upload" accept="image/*" multiple style="display:none;" onchange="window.handleDiaryPhotosAdd(this)">
                                <div id="diary-photos-preview-list" class="diary-photos-preview-list" style="margin-top:10px;">
                                    <!-- Photos will be rendered here dynamically -->
                                </div>
                            </div>

                            <div class="diary-config-footer">
                                ${!isMobile ? `<button type="button" class="btn-primary" onclick="window.toggleDiaryDrawing()" style="background:#6c5ce7; color:white; border:none; padding:10px 20px; border-radius:12px; font-weight:600; font-size:0.85rem;"><i class="fa-solid fa-pen-nib"></i> Drawing Mode</button>` : ''}
                            </div>
                        </div>
                    </div>

                    <div class="diary-page right">
                        <div class="diary-page-content-wrapper">
                            <div class="diary-header-section">
                                <div class="form-group" style="position:relative; margin:0;">
                                    <label style="position:absolute; top:-8px; left:0; font-size:0.75rem; color:#aaa; font-weight:700; text-transform:uppercase; z-index:10;">Entry Title</label>
                                    <input type="text" name="title" class="diary-title-input" required placeholder="What happened today?" value="${item ? item.title : ''}">
                                </div>
                            </div>

                            <div id="diary-editor-outer-container" class="lined-paper" style="flex:1; display:flex; flex-direction:column; position:relative;">
                                <div id="diary-drawing-tools" class="hidden" style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:rgba(255,255,255,0.8); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); border-radius:15px; margin-bottom:10px; border:1px solid rgba(0,0,0,0.05); box-shadow:0 10px 30px rgba(0,0,0,0.08); z-index:100; gap:10px;">
                                    <div style="display:flex; gap:10px; align-items:center; flex: 1;">
                                        <button type="button" onclick="window.toggleDiaryDrawing()" style="background:#6c5ce7; border:none; padding:8px 12px; border-radius:10px; cursor:pointer; color:white; display:flex; align-items:center; justify-content:center; gap:6px; font-weight:700; font-size:0.8rem; flex-shrink:0;" title="Writing Mode"><i class="fa-solid fa-keyboard"></i><span>작성 모드</span></button>
                                        
                                        <!-- Toolbar Title Sync Input -->
                                        <input type="text" id="diary-toolbar-title" placeholder="Entry Title" 
                                               style="flex: 1; min-width: 100px; border: none; background: rgba(255,255,255,0.5); padding: 8px 12px; border-radius: 8px; font-size: 0.95rem; font-weight: 700; color: #2d3436; outline: none; border: 1px solid rgba(0,0,0,0.05);"
                                               oninput="const mainTitle = document.querySelector('input[name=title]'); if(mainTitle) mainTitle.value = this.value;">

                                        <div class="diary-tool-group" style="display:flex; background:#f1f2f6; padding:4px; border-radius:10px; gap:4px; flex-shrink:0;">
                                            <button type="button" id="btn-diary-tool-pen" class="diary-tool-btn active" onclick="window.setDiaryTool('pen')" style="width:34px; height:34px; border:none; background:white; border-radius:8px; cursor:pointer; color:#2d3436; transition:all 0.2s; display:flex; align-items:center; justify-content:center;" title="Pen"><i class="fa-solid fa-pen"></i></button>
                                            <button type="button" id="btn-diary-tool-eraser" class="diary-tool-btn" onclick="window.setDiaryTool('eraser')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; transition:all 0.2s; display:flex; align-items:center; justify-content:center;" title="Eraser"><i class="fa-solid fa-eraser"></i></button>
                                            <button type="button" id="btn-diary-tool-text" class="diary-tool-btn" onclick="window.setDiaryTool('text')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; transition:all 0.2s; display:flex; align-items:center; justify-content:center;" title="Text"><i class="fa-solid fa-font"></i></button>
                                        </div>
                                        <div style="position:relative;">
                                            <button type="button" onclick="document.getElementById('diary-thickness-menu').classList.toggle('hidden')" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Brush Size">
                                                <div id="current-thickness-dot" style="width:4px; height:4px; background:#000000; border-radius:50%; transition:all 0.2s;"></div>
                                            </button>
                                            <div id="diary-thickness-menu" class="hidden" style="position:absolute; top:120%; left:50%; transform:translateX(-50%); background:white; padding:15px; border-radius:12px; box-shadow:0 5px 20px rgba(0,0,0,0.15); border:1px solid #eee; width:200px; z-index:100;">
                                                <div style="display:flex; justify-content:space-between; margin-bottom:10px; font-size:0.8rem; font-weight:600; color:#636e72;"><span>Thickness</span><span id="thickness-display">${window.diaryDrawingState?.currentWidth || 4}px</span></div>
                                                <input type="range" id="sketch-width" min="1" max="50" value="${window.diaryDrawingState?.currentWidth || 4}" style="width:100%; cursor:pointer; accent-color:var(--secondary-accent);" oninput="window.diaryDrawingState.currentWidth = this.value; document.getElementById('thickness-display').textContent = this.value + 'px'; const dot = document.getElementById('current-thickness-dot'); dot.style.width = Math.min(20, this.value) + 'px'; dot.style.height = Math.min(20, this.value) + 'px';">
                                            </div>
                                        </div>
                                        <div style="display:flex; gap:4px;">
                                            <button type="button" id="btn-diary-copy" onclick="window.copyDiaryCanvas()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Copy Drawing"><i class="fa-regular fa-copy"></i></button>
                                            <button type="button" id="btn-diary-paste" onclick="window.pasteToDiaryCanvas()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Paste Image"><i class="fa-regular fa-paste"></i></button>
                                            <button type="button" onclick="document.getElementById('diary-canvas-import').click()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Import Image/PDF"><i class="fa-solid fa-file-import"></i></button>
                                            <input type="file" id="diary-canvas-import" accept="image/*,application/pdf" style="display:none;" onchange="window.handleCanvasFileImport(this)">
                                            <button type="button" onclick="window.openStickerPalette()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Add Sticker"><i class="fa-solid fa-face-smile"></i></button>
                                            <input type="color" id="sketch-color" value="#000000" style="width:34px; height:34px; border:none; padding:0; background:none; cursor:pointer; border-radius:8px;">
                                        </div>
                                        <div class="diary-design-group" style="display:flex; background:#f1f2f6; padding:4px; border-radius:10px; gap:4px; flex-shrink:0;">
                                            <button type="button" class="diary-tool-btn diary-theme-btn" onclick="window.switchDiaryTheme('notebook')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Notebook"><i class="fa-solid fa-note-sticky"></i></button>
                                            <button type="button" class="diary-tool-btn diary-theme-btn" onclick="window.switchDiaryTheme('bible')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Bible"><i class="fa-solid fa-book-bible"></i></button>
                                            <button type="button" class="diary-tool-btn diary-theme-btn" onclick="window.switchDiaryTheme('regular-book')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Classic"><i class="fa-solid fa-book"></i></button>
                                        </div>
                                        <button type="button" onclick="window.clearDiaryCanvas()" style="background:#dfe6e9; border:none; width:34px; height:34px; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Clear Canvas"><i class="fa-solid fa-trash-can"></i></button>
                                    </div>

                                    <div style="display:flex; gap:10px; align-items:center; flex:1; justify-content:center;">
                                        <div id="drawing-paging-controls" style="display:flex; gap:8px; align-items:center; background:#f1f2f6; padding:4px 10px; border-radius:10px;">
                                            <button type="button" id="btn-draw-prev" onclick="window.changeDiaryPage(-1)" style="border:none; background:none; cursor:pointer; color:var(--secondary-accent); font-size:1rem;"><i class="fa-solid fa-chevron-left"></i></button>
                                            <span id="drawing-page-label" style="font-size:0.85rem; font-weight:700; color:#2d3436; min-width:40px; text-align:center;">1 / 1</span>
                                            <button type="button" id="btn-draw-next" onclick="window.changeDiaryPage(1)" style="border:none; background:none; cursor:pointer; color:var(--secondary-accent); font-size:1rem;"><i class="fa-solid fa-chevron-right"></i></button>
                                            <button type="button" onclick="window.addDiaryPage()" style="border:none; background:var(--primary-accent); color:var(--bg-dark); width:24px; height:24px; border-radius:50%; font-size:0.75rem; cursor:pointer; display:flex; align-items:center; justify-content:center;"><i class="fa-solid fa-plus"></i></button>
                                        </div>
                                    </div>

                                    <button type="submit" class="btn-primary" 
                                            onclick="if(currentContext === 'diary') window.burnDiaryText();"
                                            style="background:var(--secondary-accent); color:white; border:none; padding:8px 18px; border-radius:12px; font-weight:700; font-size:0.85rem; cursor:pointer; flex-shrink:0;">Save</button>
                                </div>
                                <div id="editor-container"></div>
                                <div id="diary-drawing-scroll-wrapper" class="hidden" style="width:100%; height:80vh; overflow-y:auto; overflow-x:hidden; border-radius:12px; background-color:transparent; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; touch-action:pan-y; -webkit-overflow-scrolling:touch; box-shadow: inset 0 0 10px rgba(0,0,0,0.05); margin-top: 5px;">
                                    <div id="diary-drawing-container" class="lined-paper" style="position:relative; width:100%; min-height:2000px; background-color:transparent; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; padding:0; box-sizing:border-box;">
                                        <canvas id="diary-bg-canvas" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:0; pointer-events:none;"></canvas>
                                        <canvas id="diary-sketch-canvas" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:1; cursor:crosshair; display:block; margin:0; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; touch-action:none; background:transparent;"></canvas>
                                    </div>
                                </div>
                                <input type="hidden" name="content" id="diary-content-hidden" value="${item ? (item.content || '') : ''}">
                                <input type="hidden" name="drawing" id="diary-drawing-hidden" value="${item ? (item.drawing || '') : ''}">
                            </div>

                            <div class="diary-paging-controls">
                                <div class="paging-nav">
                                    <button type="button" id="btn-prev-page" class="btn-paging" onclick="window.changeDiaryEditorPage(-1)" title="Previous"><i class="fa-solid fa-chevron-left"></i></button>
                                    <span id="editor-page-label">Page 1 / 1</span>
                                    <button type="button" id="btn-next-page" class="btn-paging" onclick="window.changeDiaryEditorPage(1)" title="Next"><i class="fa-solid fa-chevron-right"></i></button>
                                </div>
                                <div style="display:flex; gap:10px; align-items:center;">
                                    <button type="button" class="btn-secondary" onclick="window.toggleDiaryFocus()" title="Focus Mode" style="padding: 8px 12px; border-radius: 8px; font-weight: 600;"><i id="diary-focus-btn-icon" class="fa-solid fa-expand"></i></button>
                                    <button type="button" class="btn-secondary" onclick="closeModal()" title="Cancel" style="font-weight:600; padding: 8px 12px; border-radius: 8px;"><i class="fa-solid fa-xmark"></i></button>
                                    <button type="submit" class="btn-primary" onclick="if(currentContext === 'diary') window.burnDiaryText();" title="Save" style="font-weight:700; padding: 8px 12px; border-radius: 8px;"><i class="fa-solid fa-check"></i></button>
                                    <button type="button" class="btn-add-page-primary" onclick="window.addDiaryEditorPage()" title="Add Page"><i class="fa-solid fa-plus"></i></button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    else if (context === 'events') {
        const list = DataManager.get('events');
        const item = editId ? list.find(i => i.id == editId) : null;

        modalTitle.textContent = item ? 'Edit Event' : 'Add Event';

        const currentCat = item ? item.category : '';
        const sel = (val, curr) => val === curr ? 'selected' : '';

        formHtml = `
            <div class="form-group">
                <label>Event Title</label>
                <input type="text" name="title" class="form-control" required placeholder="e.g. Birthday, Meeting" value="${item ? item.title : ''}">
            </div>
            <div class="form-group">
                <label>Recurrence</label>
                <select name="recurrence" class="form-control">
                    <option value="none">None</option>
                    <option value="daily" ${item && item.recurrence === 'daily' ? 'selected' : ''}>Daily</option>
                    <option value="weekly" ${item && item.recurrence === 'weekly' ? 'selected' : ''}>Weekly</option>
                    <option value="monthly" ${item && item.recurrence === 'monthly' ? 'selected' : ''}>Monthly</option>
                    <option value="yearly" ${item && item.recurrence === 'yearly' ? 'selected' : ''}>Yearly</option>
                </select>
            </div>
             <div class="form-group">
                <label>Category</label>
                <select name="category" class="form-control">
                    ${window.customCategories.get('events').map(c => `<option ${sel(c, currentCat)}>${c}</option>`).join('')}
                </select>
            </div>
             <div class="date-row" style="display:grid; grid-template-columns: 1fr 1fr; gap:15px;">
                 <div class="form-group">
                    <label>Start Date</label>
                    <input type="date" name="startDate" class="form-control" required value="${item ? (item.startDate || item.date) : (dateVal || window.formatLocalDate(new Date()))}">
                </div>
                 <div class="form-group">
                    <label>End Date</label>
                    <input type="date" name="endDate" class="form-control" required value="${item ? (item.endDate || item.date) : (dateVal || window.formatLocalDate(new Date()))}">
                </div>
            </div>
            <div class="form-group">
                <label>Description</label>
                <textarea name="desc" class="form-control" placeholder="Optional details..." style="height: 80px;">${item ? (item.desc || '') : ''}</textarea>
            </div>
`;
    }
    else if (context === 'time_capsule') {
        modalTitle.textContent = 'Create Time Capsule';
        formHtml = `
            <input type="hidden" name="type" value="capsule">
            <input type="hidden" name="category" value="Personal">
            <div class="form-group">
                <label>Capsule Title</label>
                <input type="text" name="title" class="form-control" required placeholder="e.g. Message to Future Me">
            </div>
            <div class="form-group">
                <label>Unlock Date</label>
                <input type="date" name="startDate" class="form-control" required value="${window.formatLocalDate(Date.now() + 86400000)}">
            </div>
            <div class="form-group">
                <label>Message</label>
                <textarea name="desc" class="form-control" placeholder="Write something for the future..." style="height: 120px;"></textarea>
            </div>
        `;
    }
    else if (context === 'todo') {
        const list = DataManager.get('todo');
        const item = editId ? list.find(i => i.id == editId) : null;

        modalTitle.textContent = item ? 'Edit Memo' : 'New Memo';
        formHtml = `
            <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                    <label style="margin:0;">Memo Title</label>
                    <label style="display:flex; align-items:center; gap:5px; font-size:0.8rem; cursor:pointer; color:#ff7675; font-weight:700;">
                        <input type="checkbox" name="isPriority" ${item && item.isPriority ? 'checked' : ''} style="accent-color:#ff7675;">
                        <i class="fa-solid fa-thumbtack"></i> Important (Priority)
                    </label>
                </div>
                <input type="text" name="title" class="form-control" required placeholder="What's on your mind?" value="${item ? item.title : ''}">
            </div>
            <div class="form-group">
                <label style="font-size:0.8rem;">Recurrence (Reset after completion)</label>
                <select name="recurrence" class="form-control" style="padding:8px;">
                    <option value="none">None</option>
                    <option value="daily" ${item && item.recurrence === 'daily' ? 'selected' : ''}>Daily</option>
                    <option value="weekly" ${item && item.recurrence === 'weekly' ? 'selected' : ''}>Weekly</option>
                </select>
            </div>

            <input type="file" id="memo-image-upload" name="image" accept="image/*" style="display:none;" onchange="handleImagePreview(this, 'memo-preview-container', 'memo-preview-img', 'memo-file-name-display', 'memo-existing-image-input')">
            <input type="hidden" name="existingImage" id="memo-existing-image-input" value="${item ? (item.image || '') : ''}">
            <div id="memo-preview-container" style="margin-bottom:15px; ${item && item.image ? '' : 'display:none;'} position:relative; width:fit-content;">
                <img id="memo-preview-img" src="${item ? (item.image || '') : ''}" style="max-height:150px; border-radius:8px; border:1px solid #eee;">
                <button type="button" onclick="clearImageSelection('memo-image-upload', 'memo-preview-container', 'memo-preview-img', 'memo-file-name-display', 'memo-existing-image-input')" style="position:absolute; top:-8px; right:-8px; background:#ff7675; color:white; border:none; border-radius:50%; width:24px; height:24px; cursor:pointer; display:flex; align-items:center; justify-content:center; font-size:0.8rem; box-shadow:0 2px 5px rgba(0,0,0,0.2);"><i class="fa-solid fa-xmark"></i></button>
                <div id="memo-file-name-display" style="font-size:0.8rem; color:#aaa; margin-top:5px;">${item && item.image ? 'Image attached' : ''}</div>
            </div>

            <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                    <label style="margin:0;">Content / Checklist</label>
                    <div>
                        <button type="button" onclick="document.getElementById('memo-image-upload').click()" style="background:#f1f2f6; border:none; padding:4px 8px; border-radius:6px; font-size:0.75rem; cursor:pointer; color:#636e72; margin-right: 5px;"><i class="fa-solid fa-paperclip"></i> Image</button>
                        <button type="button" onclick="const ta = document.querySelector('textarea[name=content]'); const start = ta.selectionStart; ta.value = ta.value.substring(0, start) + '[ ] ' + ta.value.substring(start); ta.focus(); ta.selectionStart = ta.selectionEnd = start + 4;" style="background:#f1f2f6; border:none; padding:4px 8px; border-radius:6px; font-size:0.75rem; cursor:pointer; color:#636e72;">+ [ ] Checklist</button>
                    </div>
                </div>
                <textarea name="content" class="form-control" placeholder="Add descriptions or [ ] checklist items..." style="height: 150px;">${item ? (item.content || '') : ''}</textarea>
            </div>
`;
    }
    else if (context === 'finance') {
        const list = DataManager.get('finance');
        const item = editId ? list.find(i => i.id == editId) : null;

        modalTitle.textContent = item ? 'Edit Transaction' : 'Add Transaction';

        const isIncome = item ? item.type === 'income' : false;
        const currentCat = item ? item.category : '';
        const sel = (val, curr) => val === curr ? 'selected' : '';

        formHtml = `
            <div class="form-group">
                <label>Type</label>
                 <select name="type" class="form-control" onchange="toggleFinanceCategory(this.value)">
                    <option value="income" ${sel('income', item ? item.type : 'expense')}>Income (+)</option>
                    <option value="expense" ${sel('expense', item ? item.type : 'expense')}>Expense (-)</option>
                </select>
            </div>
             <div class="form-group" id="fin-category-group">
                <label>Category</label>
                 <select name="category" class="form-control">
                     ${window.customCategories.get('finance').map(c => `<option ${sel(c, currentCat)}>${c}</option>`).join('')}
                </select>
            </div>
             <div class="form-group">
                <label>Description</label>
                <input type="text" name="desc" class="form-control" required placeholder="e.g. Lunch, Taxi, Paycheck" value="${item ? (item.desc || '') : ''}">
            </div>
             <div class="form-group">
                <label>Amount</label>
                <input type="number" name="amount" class="form-control" required value="${item ? item.amount : ''}">
            </div>
             <div class="form-group">
                <label>Date</label>
                <input type="date" name="date" class="form-control" required value="${item ? item.date : window.formatLocalDate(new Date())}">
            </div>
`;
    }
    else if (context === 'exercise') {
        modalTitle.textContent = 'Log Workout for Today';

        const templates = getTemplates();
        let optionsHtml = '<option value="">Select a routine...</option>';
        templates.forEach(t => {
            optionsHtml += `<option value="${t.id}">${t.name}</option>`;
        });

        formHtml = `
            <style>
                .timer-row-responsive { display: flex; align-items: center; justify-content: space-between; width: 100%; }
                .ex-tool-btn {
                    background: #f1f2f6; border: none; border-radius: 12px;
                    width: 100%; padding: 12px; cursor: pointer;
                    display: flex; flex-direction: column; align-items: center; gap: 6px;
                    font-size: 0.8rem; color: #636e72; transition: all 0.2s; font-weight: 600;
                }
                .ex-tool-btn:hover { background: #dfe6e9; color: #2d3436; }
                .ex-tool-btn.active { background: var(--secondary-accent); color: white; box-shadow: 0 4px 10px rgba(108, 92, 231, 0.3); }
                .ex-tool-section {
                    display: none; margin-bottom: 15px; padding: 15px;
                    background: #f8f9fa; border-radius: 12px; border: 1px solid #eee;
                    animation: slideDown 0.2s ease-out;
                }
                .ex-tool-section.active { display: block; }
                @keyframes slideDown { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }
                
                @media (max-width: 480px) {
                    .timer-row-responsive { justify-content: center; gap: 15px; }
                    .timer-group-left { width: auto; }
                    .timer-actions { width: auto; gap: 10px !important; }
                    .t-display { font-size: 2rem !important; }
                    .btn-timer-icon { width: 42px !important; height: 42px !important; }
                }
            </style>

            <!-- 1. Routine Title -->
            <div class="form-group" style="margin-bottom:12px;">
                <label style="font-size:0.8rem;">Routine Title (Optional)</label>
                <input type="text" name="routineTitle" class="form-control" placeholder="e.g. Morning Run, Leg Day" style="padding:10px;">
            </div>

            <!-- 2. Form Fields Grid -->
            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:12px; margin-bottom:15px;">
                <div class="form-group" style="margin-bottom:0;">
                    <label style="font-size:0.8rem;">Activity</label>
                    <select name="activity" class="form-control" id="ex-activity" style="padding:10px;">
                        ${window.customCategories.get('exercise').map(c => `<option>${c}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label style="font-size:0.8rem;">Duration (min)</label>
                    <input type="number" name="duration" id="ex-duration" class="form-control" value="30" style="padding:10px;">
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label style="font-size:0.8rem;">Date</label>
                    <input type="date" name="date" class="form-control" required value="${window.formatLocalDate(new Date())}" style="padding:10px;">
                </div>
            </div>

            <!-- 3. Tools Row (Icons) -->
            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; margin-bottom:15px;">
                <button type="button" class="ex-tool-btn" id="btn-tool-template" onclick="window.toggleExTool('template', this)">
                    <i class="fa-regular fa-bookmark" style="font-size:1.3rem;"></i>
                    <span>Template</span>
                </button>
                <button type="button" class="ex-tool-btn" id="btn-tool-stopwatch" onclick="window.toggleExTool('stopwatch', this)">
                    <i class="fa-solid fa-stopwatch" style="font-size:1.3rem;"></i>
                    <span>Stopwatch</span>
                </button>
                <button type="button" class="ex-tool-btn" id="btn-tool-timer" onclick="window.toggleExTool('timer', this)">
                    <i class="fa-solid fa-hourglass-start" style="font-size:1.3rem;"></i>
                    <span>Timer</span>
                </button>
            </div>

            <!-- Tool Sections -->
            <div id="tool-template" class="ex-tool-section">
                <label style="font-size:0.8rem; margin-bottom:5px; display:block; color:#636e72; font-weight:600;">Load Template</label>
                <div style="display:flex; gap:8px;">
                    <select class="form-control-simple" onchange="applyExerciseTemplate(this.value)" style="flex:1;">
                        ${optionsHtml}
                    </select>
                    <button type="button" onclick="openManageTemplates()" style="background:#dfe6e9; border:none; border-radius:8px; width:38px; height:38px; cursor:pointer;"><i class="fa-solid fa-gear"></i></button>
                </div>
            </div>

            <div id="tool-timer-stopwatch" class="ex-tool-section">
                 <div class="ex-timer-box" style="margin-bottom:0; padding:0; min-height:auto; display:flex; flex-direction:column; justify-content:center; position:relative; border:none; background:transparent; box-shadow:none;">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                        <span class="t-label" id="timer-label" style="margin-bottom:0;"><i class="fa-solid fa-hourglass-start"></i> COUNTDOWN</span>
                        <button type="button" onclick="window.switchTimerMode()" style="background:rgba(0,0,0,0.05); border:none; color:#666; border-radius:50%; width:24px; height:24px; cursor:pointer; font-size:0.8rem;" title="Switch Mode"><i class="fa-solid fa-repeat"></i></button>
                    </div>
                    
                    <div class="timer-row-responsive">
                        <div class="timer-group-left" style="display:flex; align-items:center; gap:10px;">
                            <span class="t-display" id="timer-display" style="font-size: 2.2rem; letter-spacing: 1px; cursor:pointer; line-height:1; color:var(--text-dark);" onclick="window.handleTimerDisplayClick()">00:00</span>
                            <div id="timer-presets" style="display:flex; flex-direction:column; gap:4px;">
                                <button type="button" class="btn-timer-preset" onclick="window.addToCountdown(30)" style="padding:2px 6px; font-size:0.7rem; min-width:40px;">+30s</button>
                                <button type="button" class="btn-timer-preset" onclick="window.addToCountdown(60)" style="padding:2px 6px; font-size:0.7rem; min-width:40px;">+1m</button>
                            </div>
                        </div>
                        
                        <div class="timer-actions" style="display:flex; gap:10px;">
                            <button type="button" class="btn-timer-icon play" id="btn-timer-toggle" onclick="window.toggleTimerAction()" style="width:45px; height:45px; font-size:1.1rem;"><i class="fa-solid fa-play"></i></button>
                            <button type="button" class="btn-timer-icon reset" onclick="window.resetTimerAction()" style="width:45px; height:45px; font-size:1.1rem;"><i class="fa-solid fa-rotate-right"></i></button>
                        </div>
                    </div>
                </div>
            </div>

             <div class="form-group">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                    <label style="font-size:0.8rem; margin-bottom:0;">Notes</label>
                    <div id="ex-live-stats" style="font-size:0.8rem;"></div>
                </div>
                <textarea name="memo" class="form-control" placeholder="e.g. 5k, 6:30 pace or 5k, 40m" style="height: 180px;" oninput="window.updateExerciseLiveStats(this.value)"></textarea>
            </div>
`;
    }
    else if (context === 'manage_templates') {
        modalTitle.textContent = 'Manage Quick Templates';
        formHtml = `
            <div style="max-height:300px; overflow-y:auto; margin-bottom:20px; display:flex; flex-direction:column; gap:10px;" id="tpl-list-container">
                <!-- List rendered via JS -->
            </div>
            
            <div style="border-top:1px solid #eee; padding-top:15px;">
                <h4 style="font-size:1rem; margin-bottom:15px;">Create New Template</h4>
                <div class="form-group">
                    <input type="text" id="new-tpl-name" placeholder="Template Name (e.g. My Morning Run)" class="form-control" style="font-size:1.1rem; padding:12px; margin-bottom:15px;">
                </div>
                <!-- Only Activity Dropdown (Full Width) -->
                <div class="form-group">
                     <select id="new-tpl-activity" class="form-control" style="font-size:1.1rem; padding:12px; height:auto; margin-bottom:15px;">
                        ${window.customCategories.get('exercise').map(c => `<option>${c}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <textarea id="new-tpl-memo" placeholder="Template Notes (e.g. 5km route, Focus on chest)" class="form-control" style="font-size:1.1rem; padding:12px; height:120px;"></textarea>
                </div>
                <button id="btn-save-template" onclick="handleAddTemplateObj(event)" style="width:100%; margin-top:15px; background:var(--secondary-accent); color:white; border:none; padding:14px; font-size:1rem; font-weight:600; border-radius:12px; cursor:pointer;">+ Create Template</button>
            </div>
            
            <button onclick="openModal('exercise')" style="margin-top:20px; background:#dfe6e9; border:none; padding:8px 20px; border-radius:8px; cursor:pointer;">&lt; Back to Log</button>
`;
        // Post-render action to populate list
        setTimeout(renderManageTemplatesList, 0);
    }

    modalBody.innerHTML = formHtml;

    // --- NEW: Auto-Checklist Completion ---
    if (context === 'todo') {
        const textarea = modalForm.querySelector('textarea[name="content"]');
        if (textarea) {
            textarea.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    const start = textarea.selectionStart;
                    const end = textarea.selectionEnd;
                    const text = textarea.value;
                    const before = text.substring(0, start);
                    const lastLine = before.split('\n').pop();

                    if (lastLine.trim().match(/^\[[ xX]\]/)) {
                        e.preventDefault();
                        const indent = lastLine.match(/^\s*/)[0];
                        const addition = `\n${indent}[ ] `;
                        textarea.value = text.substring(0, start) + addition + text.substring(end);
                        textarea.selectionStart = textarea.selectionEnd = start + addition.length;
                    }
                }
            });
        }
    }

    // Initialize Quill for Diary
    if (context === 'diary') {
        setTimeout(() => {
            if (document.getElementById('editor-container')) {
                const list = DataManager.get('diary');
                const item = editId ? list.find(i => i.id == editId) : null;

                window.diaryQuill = new Quill('#editor-container', {
                    theme: 'snow',
                    placeholder: 'Write your story...',
                    modules: {
                        toolbar: [
                            [{ 'header': [1, 2, false] }],
                            ['bold', 'italic', 'underline', 'strike'],
                            [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                            [{ 'color': [] }, { 'background': [] }],
                            ['clean']
                        ]
                    }
                });

                // Load initial content with Paging Support
                if (item && item.content) {
                    if (item.content.includes('[PAGE_BREAK]')) {
                        window.diaryEditorState.pages = item.content.split('[PAGE_BREAK]');
                    } else {
                        window.diaryEditorState.pages = [item.content];
                    }
                } else {
                    window.diaryEditorState.pages = [''];
                }

                // Set initial page content
                if (window.diaryEditorState.pages[0].trim().startsWith('<')) {
                    window.diaryQuill.root.innerHTML = window.diaryEditorState.pages[0];
                } else {
                    window.diaryQuill.setText(window.diaryEditorState.pages[0]);
                }

                window.updateDiaryEditorPagingUI();
                window.renderDiaryPhotosPreview();

                // --- NEW: Render Stickers ---
                if (window.diaryEditorState.stickers) {
                    window.diaryEditorState.stickers.forEach(s => window.renderStickerInEditor(s));
                }

                // Sync content to hidden input
                const hiddenInput = document.getElementById('diary-content-hidden');
                window.diaryQuill.on('text-change', function () {
                    // Update current page in state
                    window.diaryEditorState.pages[window.diaryEditorState.currentPage] = window.diaryQuill.root.innerHTML;
                    // Join all pages for saving
                    hiddenInput.value = window.diaryEditorState.pages.join('[PAGE_BREAK]');
                });

                // Initial sync
                hiddenInput.value = window.diaryEditorState.pages.join('[PAGE_BREAK]');

                // --- Swipe Navigation for Mobile ---
                let touchStartX = 0;
                let touchStartY = 0;
                const editorRoot = window.diaryQuill.root;

                editorRoot.addEventListener('touchstart', function (e) {
                    touchStartX = e.changedTouches[0].screenX;
                    touchStartY = e.changedTouches[0].screenY;
                }, { passive: true });

                editorRoot.addEventListener('touchend', function (e) {
                    const touchEndX = e.changedTouches[0].screenX;
                    const touchEndY = e.changedTouches[0].screenY;
                    const diffX = touchEndX - touchStartX;
                    const diffY = touchEndY - touchStartY;

                    // Horizontal Swipe Check (threshold 50px)
                    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
                        if (diffX > 0) {
                            // Swift Right -> Previous Page
                            window.changeDiaryEditorPage(-1);
                        } else {
                            // Swipe Left -> Next Page
                            window.changeDiaryEditorPage(1);
                        }
                    }
                }, { passive: true });
            }
        }, 100);
    }

    // Sync timer display and button state immediately when modal opens
    if (context === 'exercise' && typeof updateTimerUIState === 'function') {
        updateTimerUIState();
    }

    if (context === 'diary') {
        let item = null;
        if (editId) {
            const list = DataManager.get('diary');
            item = list.find(i => i.id == editId);
        }
        const savedDesign = item ? (item.design || 'notebook') : 'notebook';
        setTimeout(() => {
            if (typeof window.switchDiaryTheme === 'function') {
                window.switchDiaryTheme(savedDesign);
            }
            if (!editId && window.fetchWeatherForDiary) window.fetchWeatherForDiary();
        }, 100);
    }
}

function closeModal() {
    if (typeof stopAlarm === 'function') stopAlarm();
    modal.classList.add('hidden');

    // Reset modal selection state (fix for Apple Pencil text selection)
    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) {
        modalContent.classList.remove('no-select-all');
        modalContent.oncontextmenu = null;
    }

    // Restore companion visibility if hidden by drawing mode
    const companion = document.getElementById('wandering-companion');
    if (companion) companion.style.display = 'flex';

    // Clean up drawing mode classes from body
    document.body.classList.remove('diary-drawing-mode-active');
}

// Hook to handle "Add Template" form submission inside Manage Modal
window.handleAddTemplateObj = (e) => {
    e.preventDefault();
    const name = document.getElementById('new-tpl-name').value;
    const activity = document.getElementById('new-tpl-activity').value;
    const memo = document.getElementById('new-tpl-memo').value;

    // Removed Duration/Calories as per request
    if (!name) {
        alert('Please fill in Template Name.');
        return;
    }

    saveTemplate({ name, activity, memo });

    // Reset form
    document.getElementById('new-tpl-name').value = '';
    document.getElementById('new-tpl-memo').value = '';

    // RENDER VIEW based on active
    if (activeSection === 'view-dashboard') Render.dashboard();
    if (activeSection === 'view-events') Render.events();
    if (activeSection === 'view-todo') Render.todo();
    if (activeSection === 'view-exercise') {
        if (ViewRender && ViewRender.exercise) ViewRender.exercise(); // Call new renderer
    }
};

modalForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    // Flush data BEFORE collecting FormData so hidden inputs have latest values
    if (currentContext === 'diary') {
        window.burnDiaryText(); // Ensure text is saved to hidden input
        if (window.flushDiaryDrawing) await window.flushDiaryDrawing(); // Ensure drawing is saved to hidden input and IDB
    }
    const formData = new FormData(modalForm);
    const item = Object.fromEntries(formData.entries());

    if (currentContext === 'todo') {
        item.isPriority = formData.get('isPriority') === 'on';
    }

    // Check if editing
    const editId = modalForm.dataset.editId;

    // Handle Image for Diary
    if (currentContext === 'diary') {
        const images = [];
        const stateImages = window.diaryEditorState.images || [];

        for (let i = 0; i < stateImages.length; i++) {
            const imgObj = stateImages[i];

            if (imgObj.isNew) {
                // If it is a new dataURL, compress minimally if needed or keep as is
                const url = await new Promise((resolve, reject) => {
                    const img = new Image();
                    img.src = imgObj.url;
                    img.onload = () => {
                        const canvas = document.createElement('canvas');
                        const maxWidth = 2500; // GREATLY increased limit
                        let width = img.width;
                        let height = img.height;
                        if (width > maxWidth) {
                            height = Math.round((height * maxWidth) / width);
                            width = maxWidth;
                        }
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, width, height);
                        resolve(canvas.toDataURL('image/jpeg', 0.9)); // High quality (0.9)
                    };
                    img.onerror = reject;
                });
                images.push({
                    url: url,
                    caption: imgObj.caption || '',
                    x: 20 + (i % 5) * 160,
                    y: 50 + Math.floor(i / 5) * 200,
                    rotation: (Math.random() * 10 - 5),
                    width: 220
                });
            } else {
                // Keep existing image as is
                images.push(imgObj);
            }
        }
        item.images = images;
        item.image = images.length > 0 ? images[0].url : ''; // Back-compat
        item.stickers = window.diaryEditorState.stickers || [];
    }

    if (currentContext === 'time_capsule') {
        item.date = item.startDate;
        item.endDate = item.startDate;
        DataManager.add('events', item);
        closeModal();
        Render.events();
        return;
    }

    if (currentContext === 'exercise') { // Changed from modalContext to currentContext
        let duration = parseInt(item.duration) || 0;
        const calories = parseInt(item.calories) || 0;
        let distance = item.distance ? parseFloat(item.distance) : 0;
        const weight = item.weight ? parseFloat(item.weight) : null;

        // Parse Memo for auto-calculation
        if (item.memo) {
            const stats = window.parseExerciseMemo(item.memo);

            // Use parsed values if available
            if (stats.dist) distance = stats.dist;
            if (stats.dur) duration = stats.dur;

            // Calculate missing values
            if (distance && duration && !stats.pace) {
                // Pace derived implicitly
            } else if (distance && stats.pace && !duration) {
                duration = Math.round(distance * stats.pace);
            } else if (duration && stats.pace && !distance) {
                distance = parseFloat((duration / stats.pace).toFixed(2));
            }
        }

        if (editId) {
            const list = DataManager.get('exercise');
            const idx = list.findIndex(i => i.id == editId);
            if (idx != -1) {
                list[idx] = { ...list[idx], ...item, duration, calories, weight, distance }; // Merge
                DataManager.set('exercise', list); // Changed from save to set
            }
            delete modalForm.dataset.editId; // Clear edit mode
        } else {
            DataManager.add('exercise', { ...item, duration, calories, weight, distance });
        }
    } else if (currentContext === 'todo') {
        // --- START: Image Handling ---
        const fileInput = modalForm.querySelector('input[name="image"]');
        const existingImage = item.existingImage;
        item.image = existingImage || '';

        if (fileInput && fileInput.files.length > 0) {
            const file = fileInput.files[0];
            try {
                // Compress image
                item.image = await new Promise((resolve, reject) => {
                    const reader = new FileReader();
                    reader.readAsDataURL(file);
                    reader.onload = (event) => {
                        const img = new Image();
                        img.src = event.target.result;
                        img.onload = () => {
                            const canvas = document.createElement('canvas');
                            const maxWidth = 800;
                            let width = img.width;
                            let height = img.height;
                            if (width > maxWidth) {
                                height = Math.round((height * maxWidth) / width);
                                width = maxWidth;
                            }
                            canvas.width = width;
                            canvas.height = height;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, width, height);
                            resolve(canvas.toDataURL('image/jpeg', 0.6));
                        };
                        img.onerror = reject;
                    };
                    reader.onerror = reject;
                });
            } catch (err) { console.error("Image read error", err); }
        }
        delete item.existingImage;
        // --- END: Image Handling ---
        // Handle completed checkbox correctly
        const completedCheckbox = modalForm.querySelector('input[name="completed"]');
        if (completedCheckbox) {
            item.completed = completedCheckbox.checked;
        }

        if (editId) {
            const list = DataManager.get('todo');
            const idx = list.findIndex(i => i.id == editId);
            if (idx != -1) {
                list[idx] = { ...list[idx], ...item };

                // Track completion date if changed to completed
                if (item.completed && !list[idx].completedDate) {
                    const d = new Date();
                    list[idx].completedDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                } else if (!item.completed) {
                    delete list[idx].completedDate;
                }

                DataManager.set('todo', list);
            }
            delete modalForm.dataset.editId;
        } else {
            if (item.completed) {
                const d = new Date();
                item.completedDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            }
            item.createdDate = new Date().toISOString().split('T')[0];
            DataManager.add('todo', item);
        }
    } else {
        // Generic add/update for others (diary, finance, events)
        if (editId) {
            const list = DataManager.get(currentContext);
            const idx = list.findIndex(i => i.id == editId);
            if (idx != -1) {
                if (currentContext === 'events' && !item.date) item.date = item.startDate;
                list[idx] = { ...list[idx], ...item };
                DataManager.set(currentContext, list);
            }
            delete modalForm.dataset.editId;
        } else {
            if (currentContext === 'events' && !item.date) item.date = item.startDate;
            DataManager.add(currentContext, item);
        }
    }

    // Check Finance Budget Limit (Notification)
    if (currentContext === 'finance' && item.type !== 'income') {
        const budget = parseInt(localStorage.getItem('finance_monthly_budget') || 0);
        if (budget > 0) {
            const now = new Date();
            const itemDate = new Date(item.date);
            // Check if the transaction is for the current month
            if (itemDate.getMonth() === now.getMonth() && itemDate.getFullYear() === now.getFullYear()) {
                const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const allFinance = DataManager.get('finance');
                const thisMonthExpense = allFinance
                    .filter(i => i.type !== 'income' && i.date && i.date.startsWith(thisMonthKey))
                    .reduce((a, b) => a + parseInt(b.amount), 0);

                if (thisMonthExpense > budget) {
                    window.sendNotification("💰 Budget Alert", `Monthly budget exceeded! (₩${thisMonthExpense.toLocaleString()} / ₩${budget.toLocaleString()})`);
                }
            }
        }
    }

    closeModal();
    // Refresh View
    if (Render[currentContext]) Render[currentContext]();
    if (currentContext === 'todo') {
        // Re-render to show updated XP bar if needed, though toggleTodo handles it mostly.
        // Render.todo() is called above.
    }
    if (Render.dashboard) Render.dashboard(); // Always refresh dashboard stats
});

// --- GLOBAL HELPERS (called from HTML) ---
window.handleCardClick = (el, targetId, title) => {
    el.classList.add('card-clicked');
    setTimeout(() => {
        el.classList.remove('card-clicked');
        if (window.switchView) window.switchView(targetId, title);
    }, 200);
};

let cardClickTimeout = null;
window.handleStatCardClick = (el, view, title, addAction) => {
    if (cardClickTimeout) {
        // Double click detected
        clearTimeout(cardClickTimeout);
        cardClickTimeout = null;
        // Perform double-click action (open modal)
        new Function(addAction)();
    } else {
        // First click, set a timeout
        cardClickTimeout = setTimeout(() => {
            // If timeout completes, it's a single click
            cardClickTimeout = null;
            // Perform single-click action (navigate) - logic from window.handleCardClick
            el.classList.add('card-clicked');
            setTimeout(() => {
                el.classList.remove('card-clicked');
                if (window.switchView) window.switchView(view, title);
            }, 200);
        }, 250); // Wait 250ms for a potential second click
    }
};

window.openModal = openModal;
window.openMemoModal = () => openModal('todo');
window.handleStickyNoteClick = (id) => window.toggleTodo(id);

window.toggleTodoItem = (memoId, lineIndex, refreshViewer = false) => {
    const list = DataManager.get('todo');
    const item = list.find(i => i.id == memoId);
    if (!item || !item.content) return;

    const lines = item.content.split('\n');
    if (lines.length <= lineIndex) return;

    let line = lines[lineIndex];
    if (line.trim().match(/^\[ \]/)) {
        line = line.replace('[ ]', '[x]');
    } else if (line.trim().match(/^\[[xX]\]/)) {
        line = line.replace(/\[[xX]\]/, '[ ]');
    } else {
        return;
    }

    lines[lineIndex] = line;
    item.content = lines.join('\n');

    DataManager.set('todo', list);
    Render.todo();
    if (refreshViewer) window.viewMemo(memoId);
};
window.closeModal = closeModal;
window.deleteItem = (key, id) => {
    const list = DataManager.get(key);
    const item = list.find(i => i.id == id);
    if (item) {
        item.isArchived = true;
        DataManager.set(key, list);
    }
    if (Render[key]) Render[key]();
    if (typeof renderCalendar === 'function') renderCalendar();
    if (Render.dashboard) Render.dashboard();
    return true;
};

window.toggleContentChecklist = (itemId, lineIndex) => {
    const list = DataManager.get('diary');
    const item = list.find(i => i.id == itemId);
    if (!item || !item.content) return;

    const lines = item.content.split('\n');
    if (lines.length <= lineIndex) return;

    let line = lines[lineIndex];
    if (line.includes('[ ]')) {
        line = line.replace('[ ]', '[x]');
    } else if (line.includes('[x]')) {
        line = line.replace('[x]', '[ ]');
    } else {
        return; // Not a checklist item
    }

    lines[lineIndex] = line;
    item.content = lines.join('\n');

    DataManager.set('diary', list);
    viewDiaryEntry(itemId, window.currentDiaryPage || 0); // Re-render the modal
};

const renderParsedContent = (content, itemId, imageUrl = null) => {
    if (!content) return [];

    // Detect HTML (Quill) vs Plain Text
    // HTML starts with < and contains closing tags usually
    const isHtml = content.trim().startsWith('<') && (content.includes('</') || content.includes('/>'));

    if (isHtml) {
        // HTML Mode
        let processedHtml = content;
        // Handle [Image] marker if present
        if (imageUrl && processedHtml.includes('[Image]')) {
            const imgHtml = `<img src="${imageUrl}" style="max-width: 100%; max-height: 400px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); display: block; margin: 10px auto;">`;
            processedHtml = processedHtml.replace('[Image]', imgHtml);
        }

        // Split for pagination by block tags
        const splitToken = '<!--PAGE_SPLIT-->';
        const splitContent = processedHtml
            .replace(/<\/p>/gi, `</p>${splitToken}`)
            .replace(/<\/div>/gi, `</div>${splitToken}`)
            .replace(/<br\s*\/?>/gi, `<br>${splitToken}`)
            .replace(/<\/h[1-6]>/gi, (match) => `${match}${splitToken}`)
            .replace(/<\/li>/gi, `</li>${splitToken}`)
            .replace(/<\/ul>/gi, `</ul>${splitToken}`)
            .replace(/<\/ol>/gi, `</ol>${splitToken}`);

        const lines = splitContent.split(splitToken).filter(line => line.trim() !== '');

        return lines.map(line => `<div class="diary-html-line" style="font-size: 1.1rem; line-height: 1.8; color: #636e72;">${line}</div>`);
    }

    // Split long lines for better pagination
    const rawLines = content.split('\n');
    const lines = [];
    rawLines.forEach(line => {
        // Increased limit from 120 to 150 for wider screen
        if (line.includes('[Image]') || line.length <= 150) {
            lines.push(line);
        } else {
            let remaining = line;
            while (remaining.length > 150) {
                let splitIndex = remaining.lastIndexOf(' ', 150);
                if (splitIndex === -1 || splitIndex < 80) splitIndex = 150;
                lines.push(remaining.substring(0, splitIndex));
                remaining = remaining.substring(splitIndex).trim();
            }
            if (remaining) lines.push(remaining);
        }
    });

    const parseMarkdown = (text) => {
        return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/__(.*?)__/g, '<u>$1</u>')
            .replace(/==(.*?)==/g, '<mark style="background:#fff7d1; color:#2d3436; padding:0 2px; border-radius:2px;">$1</mark>');
        // Hashtag parsing
        return text.replace(/#(\w+)/g, '<span class="hashtag" onclick="event.stopPropagation(); window.performSearch(\'#$1\')" style="color:var(--secondary-accent); font-weight:600; cursor:pointer;">#$1</span>');
    };

    return lines.map((line, index) => {
        // Image Marker Check
        if (imageUrl && line.includes('[Image]')) {
            const parts = line.split('[Image]');
            const parsedParts = parts.map(p => parseMarkdown(p));
            const imgHtml = `<img src="${imageUrl}" style="max-width: 100%; max-height: 400px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); display: block; margin: 10px auto;">`;
            return `<div style="font-size: 1.1rem; line-height: 1.8; color: #636e72;">${parsedParts.join(imgHtml)}</div>`;
        }

        // Match [ ] or [x] (case insensitive) at start of line (allowing whitespace)
        const checklistMatch = line.match(/^\s*\[([ xX])\]\s*(.*)/);
        if (checklistMatch) {
            const isChecked = checklistMatch[1].toLowerCase() === 'x';
            const text = checklistMatch[2];
            // Escape HTML to prevent injection
            const parsedText = parseMarkdown(text);
            return `
                <div style="display:flex; align-items:flex-start; gap:10px; margin-top: 4px;">
                    <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleContentChecklist(${itemId}, ${index})" style="width:18px; height:18px; accent-color:var(--secondary-accent); cursor:pointer; flex-shrink:0; margin-top: 4px;">
                    <span style="font-size:1.1rem; line-height: 1.6; color:${isChecked ? '#b2bec3' : '#636e72'}; text-decoration:${isChecked ? 'line-through' : 'none'}; transition:all 0.2s;">${parsedText}</span>
                </div>
            `;
        } else {
            const parsedLine = parseMarkdown(line);
            // Use a div with a non-breaking space for empty lines to maintain height
            return `<div style="font-size: 1.1rem; line-height: 1.8; color: #636e72;">${parsedLine || '&nbsp;'}</div>`;
        }
    });
};

window.viewMemo = (id) => {
    const list = DataManager.get('todo');
    const item = list.find(i => i.id == id);
    if (!item) return;

    currentContext = 'view-memo'; // Custom context for rendering
    modal.classList.remove('hidden');

    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) {
        setTimeout(() => window.enableModalResize(modalContent), 0);
    }
    modalTitle.textContent = item.title;

    const hasImage = item.image && item.image.length > 10;
    const imageHtml = hasImage ? `
        <div style="margin-bottom: 15px; text-align: center;">
            <img src="${item.image}" style="max-width: 100%; max-height: 300px; border-radius: 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
        </div>
    ` : '';

    const lines = (item.content || '').split('\n');
    const parsedContent = lines.map((line, idx) => {
        const checklistMatch = line.match(/^\s*\[([ xX])\]\s*(.*)/);
        if (checklistMatch) {
            const isChecked = checklistMatch[1].toLowerCase() === 'x';
            const text = checklistMatch[2];
            return `
                <div style="display:flex; align-items:flex-start; gap:10px; margin-bottom:8px;">
                    <i class="fa-regular ${isChecked ? 'fa-square-check' : 'fa-square'}" 
                       onclick="window.toggleTodoItem(${item.id}, ${idx}, true)"
                       style="font-size:1.2rem; cursor:pointer; color:${isChecked ? 'var(--secondary-accent)' : '#b2bec3'}; margin-top:3px;"></i>
                    <span style="font-size:1.05rem; color:${isChecked ? '#b2bec3' : '#2d3436'}; text-decoration:${isChecked ? 'line-through' : 'none'};">${text}</span>
                </div>
            `;
        }
        return `<div style="font-size:1.05rem; margin-bottom:8px; color:#2d3436; min-height:1.2em;">${line || '&nbsp;'}</div>`;
    }).join('');

    modalBody.innerHTML = `
        <div style="max-height:400px; overflow-y:auto; padding:10px;">
            ${imageHtml}
            ${parsedContent || '<p style="color:#b2bec3; font-style:italic;">No description provided.</p>'}
        </div>
    `;

    // Custom Footer for View Mode
    const footer = modal.querySelector('.modal-footer');
    if (footer) {
        footer.innerHTML = `
            <div style="display:flex; justify-content:space-between; width:100%;">
                <button type="button" class="btn-secondary" onclick="if(window.deleteItem('todo', ${item.id})) closeModal();" style="background:#ff7675; color:white; border:none;"><i class="fa-solid fa-trash"></i> Delete</button>
                <div style="display:flex; gap:10px;">
                    <button type="button" class="btn-secondary" onclick="closeModal()">Close</button>
                    <button type="submit" class="btn-primary" onclick="event.preventDefault(); window.openModal('todo', ${item.id})">Edit Memo</button>
                </div>
            </div>
        `;
    }
};

// --- DIARY SWIPE HANDLERS ---
let diaryTouchStartX = 0;
window.handleDiarySwipeStart = (e) => {
    diaryTouchStartX = e.changedTouches[0].clientX;
};

window.handleDiarySwipeEnd = async (e, id, currentIndex, totalPages) => {
    const diaryTouchEndX = e.changedTouches[0].clientX;
    const diff = diaryTouchStartX - diaryTouchEndX;
    const threshold = 50;

    if (Math.abs(diff) > threshold) {
        if (diff > 0) { // Swipe Left -> Next Page
            if (currentIndex < totalPages - 1) {
                await window.viewDiaryEntry(id, currentIndex + 1, 'next');
            }
        } else { // Swipe Right -> Prev Page
            if (currentIndex > 0) {
                await window.viewDiaryEntry(id, currentIndex - 1, 'prev');
            }
        }
    }
};

const getDiaryStreak = () => {
    const list = DataManager.get('diary');
    if (list.length === 0) return 0;

    const dates = [...new Set(list.map(i => i.date))].sort((a, b) => new Date(b) - new Date(a));
    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (dates[0] !== today && dates[0] !== yesterday) return 0;

    let streak = 0;
    let curr = new Date(dates[0]);

    for (let i = 0; i < dates.length; i++) {
        if (i > 0) {
            const d = new Date(dates[i]);
            const prev = new Date(dates[i - 1]);
            const diff = Math.round((prev - d) / (1000 * 60 * 60 * 24));
            if (diff !== 1) break;
        }
        streak++;
    }
    return streak;
};

window.viewDiaryEntry = async (id, pageIndex = 0, direction = null, isEditMode = false) => {
    // SYNC LIVE DRAWING DATA BEFORE RE-RENDERING (to prevent data loss on theme switch/page addition)
    if (isEditMode && window.diaryDrawingState && window.diaryDrawingState.pages && window.diaryDrawingState.pages.length > 0) {
        const sketchCanvas = document.getElementById('diary-sketch-canvas');
        if (sketchCanvas && window.getDiaryLayerData) {
            window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();
        }
        if (window.diaryEditorState && (window.diaryEditorState.id === id || window.diaryEditorState.id === null)) {
            window.diaryEditorState.drawing = window.diaryDrawingState.pages;
        }
    }

    window.currentDiaryPage = pageIndex; // Store globally for refreshes

    // Reset drawing session flag ONLY if not explicitly kept (e.g. for theme switch within drawing mode)
    const wasDrawingActive = window.isDrawingSessionActive;
    if (!isEditMode) window.isDrawingSessionActive = false;

    // Clean up drawing mode UI if drawing mode is NOT active
    if (!window.isDrawingSessionActive) {
        const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
        if (scrollWrapper) {
            scrollWrapper.classList.add('hidden');
            scrollWrapper.classList.remove('drawing-fullscreen');
            scrollWrapper.style.display = 'none';
        }
        const drawingTools = document.getElementById('diary-drawing-tools');
        if (drawingTools) drawingTools.classList.add('hidden');
        document.body.classList.remove('diary-drawing-mode-active');
    }

    const list = DataManager.get('diary');
    let item = id ? list.find(i => i.id == id) : null;

    // Handle New Entry mode
    if (!item && isEditMode) {
        if (!window.diaryEditorState || window.diaryEditorState.id !== null) {
            window.diaryEditorState = {
                id: null,
                title: '',
                content: '',
                date: window.formatLocalDate(new Date()),
                weather: 'Sunny',
                design: 'notebook',
                images: [],
                stickers: [],
                drawing: [{ sketch: '', images: [] }]
            };
            // Sync drawing state for new entry
            window.diaryDrawingState.pages = [{ sketch: '', images: [] }];
            window.diaryDrawingState.currentPage = 0;
        }
    }
    if (!item && id) return;
    if (!item && !isEditMode) return;

    // Initialize Edit State if needed
    if (isEditMode) {
        if (!window.diaryEditorState || window.diaryEditorState.id !== id) {
            // New edit session - Load from item
            let initialDrawing = [];
            try {
                if (item.drawing) {
                    if (typeof item.drawing === 'string') {
                        if (item.drawing.startsWith('[') || item.drawing.startsWith('{')) {
                            initialDrawing = JSON.parse(item.drawing);
                        } else if (item.drawing.length > 20) {
                            initialDrawing = [{ sketch: item.drawing, images: [] }];
                        }
                    } else if (Array.isArray(item.drawing)) {
                        initialDrawing = JSON.parse(JSON.stringify(item.drawing));
                    }
                }
            } catch (e) {
                console.error("Error parsing drawing data", e);
                if (typeof item.drawing === 'string' && item.drawing.length > 20) {
                    initialDrawing = [{ sketch: item.drawing, images: [] }];
                }
            }

            window.diaryEditorState = {
                id: id,
                title: item.title,
                content: item.content,
                weather: item.weather,
                design: item.design,
                date: item.date || window.formatLocalDate(new Date()),
                images: item.images ? (typeof item.images === 'string' ? JSON.parse(item.images) : JSON.parse(JSON.stringify(item.images))) : [],
                stickers: item.stickers ? (typeof item.stickers === 'string' ? JSON.parse(item.stickers) : JSON.parse(JSON.stringify(item.stickers))) : [],
                drawing: initialDrawing
            };

            // Also sync drawing state pages for live editing
            window.diaryDrawingState.pages = initialDrawing.length > 0 ? initialDrawing : [{ sketch: '', images: [] }];
            window.diaryDrawingState.currentPage = pageIndex;
        }
        // Link item to state for reactive-ish rendering in this call
        item = window.diaryEditorState;
    }

    const isNotebook = item.design === 'notebook';

    // Inject Flip Styles if needed
    if (!document.getElementById('diary-flip-styles')) {
        const s = document.createElement('style');
        s.id = 'diary-flip-styles';
        s.textContent = `
            .diary-viewer { perspective: 1500px; }
            .diary-spread { transform-style: preserve-3d; transform-origin: center; backface-visibility: hidden; }
            .flip-clone {
                position: absolute !important;
                top: 0; left: 0; width: 100%; height: 100%;
                z-index: 100; pointer-events: none;
                transform-style: preserve-3d; transform-origin: center; backface-visibility: hidden;
            }
            @keyframes flipOutNext {
                0% { transform: rotateY(0) scale(1); opacity: 1; }
                100% { transform: rotateY(-25deg) scale(0.9); opacity: 0; }
            }
            @keyframes flipInNext {
                0% { transform: rotateY(25deg) scale(0.9); opacity: 0; }
                100% { transform: rotateY(0) scale(1); opacity: 1; }
            }
            @keyframes flipOutPrev {
                0% { transform: rotateY(0) scale(1); opacity: 1; }
                100% { transform: rotateY(25deg) scale(0.9); opacity: 0; }
            }
            @keyframes flipInPrev {
                0% { transform: rotateY(-25deg) scale(0.9); opacity: 0; }
                100% { transform: rotateY(0) scale(1); opacity: 1; }
            }
        `;
        document.head.appendChild(s);
    }

    // Capture old spread for animation
    const oldSpread = document.getElementById('diary-spread-container');
    let clone = null;
    if (oldSpread && direction) {
        clone = oldSpread.cloneNode(true);
        clone.classList.add('flip-clone');
        clone.removeAttribute('id');
        clone.style.animation = direction === 'next' ? 'flipOutNext 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards' : 'flipOutPrev 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards';
    }

    currentContext = 'view-diary';
    const modal = document.getElementById('universal-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalForm = document.getElementById('modal-form');
    const modalBody = document.getElementById('modal-body');
    const modalContent = modal ? modal.querySelector('.modal-content') : null;

    if (modal) modal.classList.remove('hidden');
    if (modalTitle) modalTitle.textContent = 'Diary Entry';

    // Hide wandering companion while viewing
    const companion = document.getElementById('wandering-companion');
    if (companion) companion.style.display = 'none';

    const targetItem = item || window.diaryEditorState;
    if (!targetItem) return;

    const themeClass = targetItem.design === 'bible' ? 'bible-theme' : (targetItem.design === 'notebook' ? 'notebook-design-theme' : 'regular-book-theme');

    const isMobile = window.innerWidth <= 1366;

    if (modalContent) {
        modalContent.className = 'modal-content ' + themeClass + ' diary-modal-active';

        // Mobile optimization: Wider modal on small screens (match CSS 1366px)
        modalContent.style.width = isMobile ? '98%' : '90%';
        modalContent.style.maxWidth = isMobile ? '100vw' : '1600px';
        modalContent.style.margin = isMobile ? '0 auto' : '20px auto';
        modalContent.style.height = isMobile ? '98vh' : '90vh';
        modalContent.style.display = 'flex';
        modalContent.style.flexDirection = 'column';
        modalContent.style.overflow = 'hidden';

        // Ensure form and body expand
        if (modalForm) {
            modalForm.style.display = 'flex';
            modalForm.style.flexDirection = 'column';
            modalForm.style.flex = '1';
            modalForm.style.height = '100%';
            modalForm.style.minHeight = '0';
        }
        if (modalBody) {
            modalBody.style.display = 'flex';
            modalBody.style.flexDirection = 'column';
            modalBody.style.flex = '1';
            modalBody.style.height = '100%';
            modalBody.style.minHeight = '0';
            modalBody.style.padding = isMobile ? '0' : '0'; // Keep 0 but explicitly noted
            modalBody.style.overflowY = 'auto'; // Allow scrolling
            modalBody.style.overflowX = 'hidden';
            modalBody.style.scrollBehavior = 'smooth';
        }
    }

    const streak = getDiaryStreak();
    const streakHtml = streak > 0 ? `<div class="streak-badge"><i class="fa-solid fa-fire"></i> ${streak} Day Streak</div>` : '';

    // Day and Date Formatting
    const entryDate = new Date(targetItem.date || new Date());
    const dayName = entryDate.toLocaleDateString('en-US', { weekday: 'long' });
    const fullDate = entryDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Weather Icon Mapping
    window.getWeatherIcon = (w) => {
        if (!w) return 'fa-sun';
        const lower = w.toLowerCase();
        if (lower.includes('cloud')) return 'fa-cloud';
        if (lower.includes('rain')) return 'fa-cloud-showers-heavy';
        if (lower.includes('snow')) return 'fa-snowflake';
        if (lower.includes('storm')) return 'fa-bolt';
        return 'fa-sun';
    };

    // Helper to validate image sources
    const isImage = (src) => typeof src === 'string' && (src.startsWith('data:image') || src.startsWith('http') || src.startsWith('indexeddb://'));


    // --- NEW: Render Stickers in Viewer ---
    let stickersHtml = '';
    if (targetItem.stickers) {
        const stickers = typeof targetItem.stickers === 'string' ? JSON.parse(targetItem.stickers) : targetItem.stickers;
        stickersHtml = stickers.map(s => `
            <div class="diary-sticker-view" data-id="${s.id}" style="position:absolute; left:${s.x}px; top:${s.y}px; font-size:3rem; transform:rotate(${s.rotation}deg); z-index:200; pointer-events:auto; cursor:move; user-select:none;" title="Drag to move, double-click to remove">
                ${s.emoji}
            </div>
        `).join('');
    }

    // Helper to decode HTML entities
    const decodeHtml = (html) => {
        const txt = document.createElement("textarea");
        txt.innerHTML = html;
        return txt.value;
    };

    // Prepare Drawing Pages
    let drawingPages = [];
    if (targetItem && targetItem.drawing) {
        try {
            if (typeof targetItem.drawing === 'string' && (targetItem.drawing.startsWith('[') || targetItem.drawing.startsWith('{'))) {
                drawingPages = JSON.parse(targetItem.drawing);
            } else if (Array.isArray(targetItem.drawing)) {
                drawingPages = targetItem.drawing;
            } else if (typeof targetItem.drawing === 'string' && targetItem.drawing.length > 10) {
                drawingPages = [targetItem.drawing];
            }
        } catch (e) {
            if (typeof targetItem.drawing === 'string' && targetItem.drawing.length > 10) {
                drawingPages = [targetItem.drawing];
            }
        }
    }

    // Resolve IndexedDB URLs in drawingPages
    drawingPages = await Promise.all(drawingPages.map(async page => {
        if (typeof page === 'string' && page.startsWith('indexeddb://')) {
            return await window.IndexedDBManager.getAsset(page);
        } else if (typeof page === 'object' && page !== null) {
            const newPage = { ...page };
            if (newPage.bg && typeof newPage.bg === 'string' && newPage.bg.startsWith('indexeddb://')) {
                newPage.bg = await window.IndexedDBManager.getAsset(newPage.bg);
            }
            if (newPage.sketch && typeof newPage.sketch === 'string' && newPage.sketch.startsWith('indexeddb://')) {
                newPage.sketch = await window.IndexedDBManager.getAsset(newPage.sketch);
            }
            return newPage;
        }
        return page;
    }));

    // Helper to render drawing layers
    const getLayerHtml = (pageData, pIdx = -1) => {
        if (!pageData) return '';
        const commonStyle = "grid-area:1/1; width:100%; height:100%; position:absolute; top:0; left:0; object-fit:fill;";

        // If we are currently drawing on this specific page, hide the sketch layer in the spread
        // because it's being handled by the live sketch canvas overlay.
        const shouldHideSketch = window.isDrawingSessionActive && pIdx === window.diaryDrawingState.currentPage;

        if (typeof pageData === 'string') {
            if (shouldHideSketch) return '';
            return (pageData.length > 10 && isImage(pageData)) ? `<img src="${pageData}" style="${commonStyle} z-index:11;">` : '';
        } else if (typeof pageData === 'object' && pageData !== null) {
            let html = '';

            // CRITICAL FIX: In BOTH Viewer and Edit mode, WE NEVER show the baked 'bg' image.
            // This ensures the viewer looks identical to the editor (live HTML lines + transparent drawings).
            // The baked BG causes double-line artifacts and resolution issues.
            const shouldHideBg = true;

            if (!shouldHideBg && pageData.bg && isImage(pageData.bg)) {
                html += `<img src="${pageData.bg}" style="${commonStyle} z-index:10;">`;
            }

            // Show transparent drawing layer
            if (!shouldHideSketch && pageData.sketch && isImage(pageData.sketch)) {
                html += `<img src="${pageData.sketch}" style="${commonStyle} z-index:11;">`;
            }

            // ALWAYS Render individual images (Viewer + Editor)
            // This replaces the baked composition for a sharper, cleaner look.
            if (pageData.images && Array.isArray(pageData.images)) {
                pageData.images.forEach(img => {
                    const lPercent = (img.x / 800) * 100;
                    const tPercent = (img.y / (800 * 1.35)) * 100;
                    const wPercent = (img.width / 800) * 100;
                    const hPercent = (img.height / (800 * 1.35)) * 100;
                    html += `<img src="${img.src}" style="position:absolute; left:${lPercent}%; top:${tPercent}%; width:${wPercent}%; height:${hPercent}%; z-index:5; pointer-events:none;">`;
                });
            }
            return html;
        }
        return '';
    };


    // Prepare Text Pages
    let rawContent = item.content || '';
    rawContent = rawContent.replace(/\[PAGE_BREAK\]/gi, '<!--PAGE_SPLIT-->');
    let textPages = rawContent.split('<!--PAGE_SPLIT-->');

    // Auto-pagination for Bible Theme (Heuristic)
    if (item.design === 'bible' && textPages.length === 1 && rawContent.length > 300) {
        // 1. Parse HTML
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = rawContent;

        let newPages = [];
        let currPageHtml = '';
        let currCharCount = 0;
        const CHAR_LIMIT = 300; // Approx fits one page with large font

        // Helper to process nodes
        const processNodes = (nodes) => {
            Array.from(nodes).forEach(node => {
                const nodeText = node.textContent || '';
                const nodeHtml = node.nodeType === 3 ? node.textContent : node.outerHTML;

                // If this single node exceeds limit alone, we forcedly add it (or could improve to split text)
                // Here we just check cumulative
                if (currPageHtml.length + nodeHtml.length > CHAR_LIMIT && currCharCount > 50) {
                    newPages.push(currPageHtml);
                    currPageHtml = nodeHtml;
                    currCharCount = nodeText.length;
                } else {
                    currPageHtml += nodeHtml;
                    currCharCount += nodeText.length;
                }
            });
        };

        processNodes(tempDiv.childNodes);

        if (currPageHtml.length > 0) newPages.push(currPageHtml);

        if (newPages.length > 0) textPages = newPages;
    }

    if (textPages.length === 0) textPages = [''];

    // Check for drawing content on ANY page to decide overall layout type
    // Only detect as drawing if it's a significant data string or has a sketch layer
    // Check for drawings or images to adjust modal size/layout
    const hasAnyDrawing = drawingPages.some(p => p && (typeof p === 'string' ? p.length > 100 : (p.sketch && p.sketch.length > 100)));
    const hasDrawingImages = drawingPages.some(p => p && typeof p === 'object' && p.images && p.images.length > 0);
    const hasImages = (targetItem.images && targetItem.images.length > 0) || (targetItem.image && isImage(targetItem.image)) || hasDrawingImages;

    const totalPages = Math.max(textPages.length, drawingPages.length);

    // Use single-page layout ONLY for drawing mode or drawing-embedded images
    // Regular text-mode images (item.images, item.image) should use 2-page layout
    // Force 2-page spread on mobile for consistent book feel (stacked vertically)
    // Bible and Regular-book Themes SHOULD ALWAYS BE 2 PAGES on wide screens (including iPad)
    const isBookTheme = (item.design === 'bible' || item.design === 'regular-book');
    const itemsPerPage = (isBookTheme && window.innerWidth >= 768) ? 2 : ((hasAnyDrawing || hasDrawingImages) ? 1 : 2);

    // FORCE WIDE MODAL for Single Page Mode (Drawings/Images) to match Editor Size
    if (modalContent) {
        if (itemsPerPage === 1 && (hasAnyDrawing || hasImages)) {
            modalContent.classList.add('diary-modal-active'); // Re-use editor class for wide modal
            modalContent.style.maxWidth = '98%'; // Ensure it fills screen like editor
            modalContent.style.width = '98%';
        } else if (itemsPerPage === 2 && window.innerWidth <= 1366) {
            // Ensure iPad spread has enough room
            modalContent.style.width = '100vw';
            modalContent.style.maxWidth = '100vw';
        }
    }

    const ringsHtml = ((item.design === 'bible' || item.design === 'regular-book' || item.design === 'notebook') && itemsPerPage === 2) ? `
        <div class="ring-binder">
            ${Array(8).fill('<div class="ring"></div>').join('')}
        </div>
    ` : ''; // Rings for all book-like themes

    // --- UI CONFIGURATION ---
    const paperAspectRatio = window.loadedNotebookRatio || 1.35;

    // Improved Design Tokens for "Real Book" Feel
    const bookStyles = {
        'bible': {
            page: 'background:#fdf6e3; box-shadow: 2px 5px 15px rgba(0,0,0,0.1); border-left: 1px solid rgba(0,0,0,0.05);',
            container: 'background: #2d241e; padding: 25px 3px; border-radius: 8px; box-shadow: 0 30px 60px rgba(0,0,0,0.4); border: 2px solid #3d2f25;'
        },
        'regular-book': {
            page: 'background:#FFFEF7; box-shadow: 5px 5px 20px rgba(0,0,0,0.08); border-left: 1px solid rgba(0,0,0,0.03);',
            container: 'background: #3d3b38; padding: 30px 3px; border-radius: 12px; box-shadow: 0 25px 50px rgba(0,0,0,0.45); border: 1px solid #4a4845;'
        },
        'notebook': {
            page: 'background:white; box-shadow: 0 2px 10px rgba(0,0,0,0.05);',
            container: 'background: transparent; padding: 0;'
        }
    };

    const currentStyle = bookStyles[item.design] || bookStyles['notebook'];
    const pageBgStyle = currentStyle.page;
    const spreadContainerStyle = currentStyle.container;
    const dynamicPageWidth = (itemsPerPage === 2)
        ? 'width: 50% !important; flex: 0 0 50% !important;' // Force 50% for spread consistency
        : 'width: 100% !important; max-width: 100% !important; flex: 1 !important;';

    // Theme-specific Background and Line Styles for Viewer (for text pages)
    let paperBgColor = '#ffffff';
    let paperLineStyle = 'linear-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 1px)';
    let paperLineSize = '100% 1.8em';

    if (item.design === 'bible') {
        paperBgColor = '#fdf6e3';
        paperLineStyle = 'linear-gradient(transparent 95%, rgba(91, 70, 54, 0.15) 95%)';
        paperLineSize = '100% 36px'; // Synced with line-height
    } else if (item.design === 'regular-book') {
        paperBgColor = '#FFFEF7';
        paperLineStyle = 'linear-gradient(transparent 95%, rgba(180, 170, 160, 0.25) 95%)';
        paperLineSize = '100% 36px';
    } else if (item.design === 'notebook') {
        paperBgColor = '#ffffff';
        paperLineStyle = 'linear-gradient(rgba(0, 0, 0, 0.08) 1px, transparent 1px)';
        paperLineSize = '100% 1.8em';
    }

    // Integrated Toolbar HTML is now moved into diary-top-controls for a unified experience
    // BUT we still need the hidden drawing tools and canvas for Drawing Mode to work
    const integratedToolbarHtml = `
        <div id="diary-drawing-tools" class="hidden" style="display:flex; justify-content:space-between; align-items:center; padding:12px; background:rgba(255,255,255,0.8); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); border-radius:15px; margin-bottom:10px; border:1px solid rgba(0,0,0,0.05); box-shadow:0 10px 30px rgba(0,0,0,0.08); z-index:205; gap:10px;">
            <div style="display:flex; gap:10px; align-items:center; flex: 1;">
                <button type="button" onclick="window.toggleDiaryDrawing()" style="background:#6c5ce7; border:none; padding:8px 12px; border-radius:10px; cursor:pointer; color:white; display:flex; align-items:center; justify-content:center; gap:6px; font-weight:700; font-size:0.8rem; flex-shrink:0;" title="Writing Mode"><i class="fa-solid fa-keyboard"></i><span>작성 모드</span></button>
                
                <!-- Toolbar Title Sync Input -->
                <input type="text" id="diary-toolbar-title" placeholder="Entry Title" 
                       style="flex: 1; min-width: 100px; border: none; background: rgba(255,255,255,0.5); padding: 8px 12px; border-radius: 8px; font-size: 0.95rem; font-weight: 700; color: #2d3436; outline: none; border: 1px solid rgba(0,0,0,0.05);"
                       oninput="const viewerTitle = document.querySelector('.diary-title-viewer'); if(viewerTitle) viewerTitle.textContent = this.value;">

                <div class="diary-tool-group" style="display:flex; background:#f1f2f6; padding:4px; border-radius:10px; gap:4px; flex-shrink:0;">
                    <button type="button" id="btn-diary-tool-pen" class="diary-tool-btn active" onclick="window.setDiaryTool('pen')" style="width:34px; height:34px; border:none; background:white; border-radius:8px; cursor:pointer; color:#2d3436; transition:all 0.2s; display:flex; align-items:center; justify-content:center;" title="Pen"><i class="fa-solid fa-pen"></i></button>
                    <button type="button" id="btn-diary-tool-eraser" class="diary-tool-btn" onclick="window.setDiaryTool('eraser')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; transition:all 0.2s; display:flex; align-items:center; justify-content:center;" title="Eraser"><i class="fa-solid fa-eraser"></i></button>
                    <button type="button" id="btn-diary-tool-text" class="diary-tool-btn" onclick="window.setDiaryTool('text')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; transition:all 0.2s; display:flex; align-items:center; justify-content:center;" title="Text"><i class="fa-solid fa-font"></i></button>
                </div>
                <div style="position:relative;">
                    <button type="button" onclick="document.getElementById('diary-thickness-menu').classList.toggle('hidden')" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center;" title="Brush Size">
                        <div id="current-thickness-dot" style="width:4px; height:4px; background:#000000; border-radius:50%; transition:all 0.2s;"></div>
                    </button>
                    <div id="diary-thickness-menu" class="hidden" style="position:absolute; top:120%; left:50%; transform:translateX(-50%); background:white; padding:15px; border-radius:12px; box-shadow:0 5px 20px rgba(0,0,0,0.15); border:1px solid #eee; width:200px; z-index:100;">
                        <div style="display:flex; justify-content:space-between; margin-bottom:10px; font-size:0.8rem; font-weight:600; color:#636e72;"><span>Thickness</span><span id="thickness-display">${window.diaryDrawingState?.currentWidth || 4}px</span></div>
                        <input type="range" id="sketch-width" min="1" max="50" value="${window.diaryDrawingState?.currentWidth || 4}" style="width:100%; cursor:pointer; accent-color:var(--secondary-accent);" oninput="window.diaryDrawingState.currentWidth = this.value; document.getElementById('thickness-display').textContent = this.value + 'px'; const dot = document.getElementById('current-thickness-dot'); dot.style.width = Math.min(20, this.value) + 'px'; dot.style.height = Math.min(20, this.value) + 'px';">
                    </div>
                </div>
                <div style="display:flex; gap:4px;">
                    <button type="button" id="btn-diary-copy" onclick="window.copyDiaryCanvas()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Copy Drawing"><i class="fa-regular fa-copy"></i></button>
                    <button type="button" id="btn-diary-paste" onclick="window.pasteToDiaryCanvas()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Paste Image"><i class="fa-regular fa-paste"></i></button>
                    <button type="button" onclick="document.getElementById('diary-canvas-import').click()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Import Image/PDF"><i class="fa-solid fa-file-import"></i></button>
                    <input type="file" id="diary-canvas-import" accept="image/*,application/pdf" style="display:none;" onchange="window.handleCanvasFileImport(this)">
                    <button type="button" onclick="window.openStickerPalette()" style="width:34px; height:34px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Add Sticker"><i class="fa-solid fa-face-smile"></i></button>
                    <input type="color" id="sketch-color" value="#000000" style="width:34px; height:34px; border:none; padding:0; background:none; cursor:pointer; border-radius:8px;">
                </div>
                <div class="diary-design-group" style="display:flex; background:#f1f2f6; padding:4px; border-radius:10px; gap:4px; flex-shrink:0;">
                    <button type="button" class="diary-tool-btn diary-theme-btn" onclick="window.switchDiaryTheme('notebook')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Notebook"><i class="fa-solid fa-note-sticky"></i></button>
                    <button type="button" class="diary-tool-btn diary-theme-btn" onclick="window.switchDiaryTheme('bible')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Bible"><i class="fa-solid fa-book-bible"></i></button>
                    <button type="button" class="diary-tool-btn diary-theme-btn" onclick="window.switchDiaryTheme('regular-book')" style="width:34px; height:34px; border:none; background:transparent; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Classic"><i class="fa-solid fa-book"></i></button>
                </div>
                <button type="button" onclick="window.clearDiaryCanvas()" style="background:#dfe6e9; border:none; width:34px; height:34px; border-radius:8px; cursor:pointer; color:#636e72; display:flex; align-items:center; justify-content:center;" title="Clear Canvas"><i class="fa-solid fa-trash-can"></i></button>
            </div>

            <div style="display:flex; gap:10px; align-items:center; flex:1; justify-content:center;">
                <div id="drawing-paging-controls" style="display:flex; gap:8px; align-items:center; background:#f1f2f6; padding:4px 10px; border-radius:10px;">
                    <button type="button" id="btn-draw-prev" onclick="window.changeDiaryPage(-1)" style="border:none; background:none; cursor:pointer; color:var(--secondary-accent); font-size:1rem;"><i class="fa-solid fa-chevron-left"></i></button>
                    <span id="drawing-page-label" style="font-size:0.85rem; font-weight:700; color:#2d3436; min-width:40px; text-align:center;">1 / 1</span>
                    <button type="button" id="btn-draw-next" onclick="window.changeDiaryPage(1)" style="border:none; background:none; cursor:pointer; color:var(--secondary-accent); font-size:1rem;"><i class="fa-solid fa-chevron-right"></i></button>
                    <button type="button" onclick="window.addDiaryPage()" style="border:none; background:var(--primary-accent); color:var(--bg-dark); width:24px; height:24px; border-radius:50%; font-size:0.75rem; cursor:pointer; display:flex; align-items:center; justify-content:center;"><i class="fa-solid fa-plus"></i></button>
                </div>
            </div>

            <button type="button" class="btn-primary" 
                    onclick="window.toggleDiaryDrawing();"
                    style="background:var(--secondary-accent); color:white; border:none; padding:8px 18px; border-radius:12px; font-weight:700; font-size:0.85rem; cursor:pointer; flex-shrink:0;">Done Drawing</button>
        </div>
        
        <div id="diary-drawing-scroll-wrapper" class="hidden" style="width:100%; height:80vh; overflow-y:auto; overflow-x:hidden; border-radius:0; background-color:transparent; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; touch-action:pan-y; -webkit-overflow-scrolling:touch; margin:0; padding:0;">
            <div id="diary-drawing-container" class="lined-paper" style="position:relative; width:100%; max-width:100%; min-height:2000px; background-color:transparent; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; padding:0; margin:0 auto; box-sizing:border-box;">
                <canvas id="diary-bg-canvas" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:0; pointer-events:none;"></canvas>
                <canvas id="diary-sketch-canvas" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:1; cursor:crosshair; display:block; margin:0; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; touch-action:none; background:transparent;"></canvas>
            </div>
        </div>

        <input type="hidden" name="date" value="${item.date || window.formatLocalDate(new Date())}">
        <input type="hidden" name="weather" id="diary-weather-input" value="${item.weather || 'Sunny'}">
        <input type="hidden" name="design" id="diary-design-input" value="${item.design || 'notebook'}">
        <input type="hidden" name="content" id="diary-content-hidden" value="${item.content || ''}">
        <input type="hidden" name="drawing" id="diary-drawing-hidden" value="${(typeof item.drawing === 'string' ? item.drawing : JSON.stringify(item.drawing)) || ''}">
    `;

    // Ensure pageIndex is valid
    if (pageIndex < 0) pageIndex = 0;
    if (pageIndex >= totalPages) pageIndex = totalPages - 1;

    // Content for current spread
    let leftText = textPages[pageIndex] || '';
    let rightText = (itemsPerPage === 2) ? (textPages[pageIndex + 1] || '') : '';
    let leftDrawingHtml = getLayerHtml(drawingPages[pageIndex], pageIndex);
    let rightDrawingHtml = (itemsPerPage === 2) ? getLayerHtml(drawingPages[pageIndex + 1], pageIndex + 1) : '';

    const checkDrawingPage = (p) => p && (typeof p === 'string' || p.bg || p.sketch);
    // Force CSS background in BOTH Viewer and Edit Mode.
    // We strictly use the live HTML/CSS lines for maximum clarity and consistency.
    const leftBgStyleOverride = `background-color:${paperBgColor}; background-image:${paperLineStyle}; background-size:${paperLineSize};`;
    const rightBgStyleOverride = `background-color:${paperBgColor}; background-image:${paperLineStyle}; background-size:${paperLineSize};`;

    // ... inside the innerHTML spread loop ...
    const renderPageHtml = (text, drawingHtml, pIdx, isRight = false) => {
        const isCurrentlyDrawing = checkDrawingPage(drawingPages[pIdx]);
        const isBible = targetItem.design === 'bible';
        const isClassic = targetItem.design === 'regular-book';
        const isBookTheme = isBible || isClassic;

        // Dynamic fold effect based on theme and position
        let folderEffect = '';
        if (itemsPerPage === 2 && !isNotebook) {
            folderEffect = isRight ?
                'box-shadow: inset 20px 0 30px -20px rgba(0,0,0,0.15);' :
                'box-shadow: inset -20px 0 30px -20px rgba(0,0,0,0.15);';
        }

        // Show header on the very first page (index 0)
        let headerHtml = '';
        if (pIdx === 0 && isBookTheme) {
            const titleAlign = isBible ? 'center' : 'left';
            const hSidePadding = isBible ? '50px' : '40px';
            const titleFontSize = isBible ? '2.6rem' : '2.2rem';
            const dividerStyle = isBible ? '1px solid rgba(179, 139, 109, 0.25)' : '1px solid rgba(179, 139, 109, 0.2)';

            headerHtml = `
            <div class="diary-header-container" style="padding: 30px 0 0; position:relative; z-index:15;">
                <div class="diary-date-header" style="display:flex; justify-content:space-between; align-items:flex-end; padding: 0 ${hSidePadding} 15px; border-bottom: ${dividerStyle};">
                    <div style="text-align: left;">
                        <div style="font-weight:700; color:#b38b6d; font-size:1rem; text-transform:uppercase; letter-spacing:4px; margin-bottom:8px; font-family:'Georgia', serif;">${dayName}</div>
                        <div style="font-size:1.5rem; font-weight:800; color:#2d241e; font-family:'Georgia', serif;">${fullDate}</div>
                    </div>
                    <div style="font-size:1.8rem; color:#f39c12; margin-bottom: 2px;"><i class="fa-solid ${window.getWeatherIcon(targetItem.weather)}"></i></div>
                </div>
                
                <div class="diary-header-section" style="padding: 25px 0 10px; text-align: ${titleAlign}; margin-bottom: 5px;">
                    <h1 class="diary-title-viewer" 
                        ${isEditMode ? 'contenteditable="true" data-placeholder="Title"' : ''} 
                        style="font-size: ${titleFontSize}; font-weight: 800; color: #1a1a1a; margin: 0; padding: 0 ${hSidePadding} 25px; line-height: 1.2; letter-spacing: -1px; border-bottom: ${dividerStyle}; outline: none; display: block; min-height: 1.2em; font-family: 'Nanum Myeongjo', serif;">
                        ${targetItem.title || (isEditMode ? '' : 'Untitled')}
                    </h1>
                </div>
            </div>`;
        }

        const isMobileWidth = window.innerWidth <= 768;
        const sidePadding = isMobileWidth ? '5px' : (isBible ? '50px' : '40px');
        const contentPadding = isBookTheme ? `0 ${sidePadding} 40px` : (isMobileWidth ? '10px' : '40px');
        const mFontSize = isMobileWidth ? '1.1rem' : '1.8rem';
        const mLineHeight = isMobileWidth ? '28px' : '36px';

        return `
            <div class="diary-page ${isRight ? 'right' : 'left'}" style="${dynamicPageWidth} padding:0 !important; ${pageBgStyle}; ${folderEffect} height: auto; aspect-ratio: 1 / ${paperAspectRatio}; margin: 0 !important; position: relative; display: flex; flex-direction: column; background-color:${paperBgColor}; overflow: hidden;">
                <div class="diary-page-content-wrapper" style="padding:0; flex: 1; position: relative; display: flex; flex-direction: column; background-color:transparent;">
                    ${headerHtml}
                    <div style="flex: 1; position: relative; display: flex; flex-direction: column;">
                        <!-- Drawing Layer Overlay -->
                        <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 5; pointer-events: none;">
                            ${drawingHtml}
                        </div>
                        <!-- Content Area with Lines -->
                        <div class="diary-content" 
                             ${isEditMode ? 'contenteditable="true" data-placeholder="Start writing..."' : ''}
                             style="flex: 1; position:relative; z-index:12; height:auto; min-height:100%; pointer-events:auto; padding: ${contentPadding} !important; font-size: ${mFontSize} !important; line-height: ${mLineHeight} !important; color: #2d3436; font-family: inherit; text-align: left !important; background-image: ${paperLineStyle}; background-size: 100% ${mLineHeight}; background-position: 0 0; background-repeat: repeat !important; outline:none;">
                            ${text || (isEditMode ? '' : (isRight ? '' : ''))}
                        </div>
                    </div>
                </div>
            </div>`;
    };

    // Calculate paper height based on aspect ratio (e.g. 1.35)
    // Using a fixed ratio to avoid 'notebook_bg.png' file not found errors
    if (!window.loadedNotebookRatio) {
        window.loadedNotebookRatio = 1.35;
    }

    const paperHeightStyle = `height: auto; aspect-ratio: 1 / ${paperAspectRatio}; max-width: 100%;`;

    modalBody.innerHTML = `
        <div class="diary-viewer" style="flex:1; display:flex; flex-direction:column; min-height:0; position:relative; overflow-y:auto;">
            <!-- Premium Header -->
            <div class="diary-top-controls" style="display:flex; justify-content:space-between; align-items:center; padding: 10px 4%; background:rgba(255,255,255,0.95); backdrop-filter:blur(15px); -webkit-backdrop-filter:blur(15px); z-index:201; border-bottom:1px solid rgba(0,0,0,0.05); border-radius:15px 15px 0 0; position:relative;">
                <!-- Left: Info & Basic Actions -->
                <div style="display:flex; gap:12px; align-items:center; flex:1;">
                    <div style="display:flex; flex-direction:column; line-height:1.2; margin-right:10px;">
                        <span style="font-size:0.95rem; font-weight:800; color:#2d3436;">${isEditMode ? 'Editing' : (item.title || 'Entry')}</span>
                        <span style="font-size:0.75rem; font-weight:600; color:#888;">${fullDate} | ${pageIndex + 1}/${totalPages}</span>
                    </div>
                    <button type="button" onclick="closeModal()" style="background:#f1f2f6; color:#636e72; border:none; padding:8px 16px; border-radius:10px; font-weight:700; cursor:pointer; font-size:13px; transition:all 0.2s;">${isEditMode ? 'Cancel' : 'Close'}</button>
                    ${isEditMode ? `<button type="button" onclick="window.saveIntegratedEntry(${item.id})" style="background:#6c5ce7; color:white; border:none; padding:8px 20px; border-radius:10px; font-weight:700; cursor:pointer; font-size:13px; box-shadow:0 4px 10px rgba(108, 92, 231, 0.2);">Done</button>` : `<button type="button" onclick="window.viewDiaryEntry(${item.id}, ${pageIndex}, null, true)" style="background:rgba(108, 92, 231, 0.1); color:#6c5ce7; border:none; padding:8px 16px; border-radius:10px; font-weight:700; cursor:pointer; font-size:13px;"><i class="fa-solid fa-pen"></i> Edit</button>`}
                </div>

                <!-- Center: Tools (Unified in one line) -->
                ${isEditMode ? `
                <div style="display:flex; gap:15px; align-items:center; justify-content:center; flex:2; padding:0 20px;">
                    <!-- Themes -->
                    <div style="display:flex; gap:6px; background:rgba(0,0,0,0.03); padding:4px; border-radius:12px;">
                        <button type="button" onclick="window.switchDiaryTheme('notebook')" style="width:32px; height:32px; border-radius:8px; border:none; background:${item.design === 'notebook' ? 'white' : 'transparent'}; cursor:pointer; color:#636e72; box-shadow: ${item.design === 'notebook' ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'};"><i class="fa-solid fa-note-sticky"></i></button>
                        <button type="button" onclick="window.switchDiaryTheme('bible')" style="width:32px; height:32px; border-radius:8px; border:none; background:${item.design === 'bible' ? 'white' : 'transparent'}; cursor:pointer; color:#5b391e; box-shadow: ${item.design === 'bible' ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'};"><i class="fa-solid fa-book-bible"></i></button>
                        <button type="button" onclick="window.switchDiaryTheme('regular-book')" style="width:32px; height:32px; border-radius:8px; border:none; background:${item.design === 'regular-book' ? 'white' : 'transparent'}; cursor:pointer; color:#2d3436; box-shadow: ${item.design === 'regular-book' ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'};"><i class="fa-solid fa-book"></i></button>
                    </div>
                    
                    <div style="width:1px; height:20px; background:rgba(0,0,0,0.05);"></div>

                    <!-- Weather -->
                    <div style="display:flex; gap:6px; background:rgba(0,0,0,0.03); padding:4px; border-radius:12px;">
                        <button type="button" onclick="window.setDiaryWeather('Sunny', this)" style="width:32px; height:32px; border-radius:8px; border:none; background:${item.weather === 'Sunny' ? 'white' : 'transparent'}; cursor:pointer; color:#f1c40f; box-shadow: ${item.weather === 'Sunny' ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'};"><i class="fa-solid fa-sun"></i></button>
                        <button type="button" onclick="window.setDiaryWeather('Cloudy', this)" style="width:32px; height:32px; border-radius:8px; border:none; background:${item.weather === 'Cloudy' ? 'white' : 'transparent'}; cursor:pointer; color:#95a5a6; box-shadow: ${item.weather === 'Cloudy' ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'};"><i class="fa-solid fa-cloud"></i></button>
                        <button type="button" onclick="window.setDiaryWeather('Rainy', this)" style="width:32px; height:32px; border-radius:8px; border:none; background:${item.weather === 'Rainy' ? 'white' : 'transparent'}; cursor:pointer; color:#3498db; box-shadow: ${item.weather === 'Rainy' ? '0 2px 5px rgba(0,0,0,0.1)' : 'none'};"><i class="fa-solid fa-cloud-showers-heavy"></i></button>
                    </div>

                    <div style="width:1px; height:20px; background:rgba(0,0,0,0.05);"></div>

                    <!-- Actions -->
                    <div style="display:flex; gap:8px;">
                        <button type="button" id="viewer-photo-btn" onclick="document.getElementById('diary-photos-upload').click();" title="Photo" style="width:36px; height:36px; border-radius:10px; border:none; background:#6c5ce7; color:white; cursor:pointer;"><i class="fa-solid fa-camera"></i></button>
                        <button type="button" id="viewer-add-sticker-btn" onclick="window.openStickerPalette()" title="Sticker" style="width:36px; height:36px; border-radius:10px; border:none; background:#fdcb6e; color:white; cursor:pointer;"><i class="fa-solid fa-face-smile"></i></button>
                        <button type="button" id="viewer-draw-btn" onclick="window.handleDiaryDrawingClick()" title="Drawing (Single: Inline, Double: Fullscreen)" style="width:36px; height:36px; border-radius:10px; border:none; background:#00b894; color:white; cursor:pointer;"><i class="fa-solid fa-pen-nib"></i></button>
                        <button type="button" onclick="window.addIntegratedPage()" title="Add Page" style="width:36px; height:36px; border-radius:10px; border:none; background:#00cec9; color:white; cursor:pointer;"><i class="fa-solid fa-plus"></i></button>
                        ${item.id !== null ? `<button type="button" onclick="if(confirm('Delete?')) { deleteItem('diary', ${item.id}); closeModal(); }" title="Delete" style="width:36px; height:36px; border-radius:10px; border:none; background:#ff7675; color:white; cursor:pointer;"><i class="fa-solid fa-trash"></i></button>` : ''}
                    </div>
                    <!-- Photo Upload Hidden Input -->
                    <input type="file" id="diary-photos-upload" accept="image/*" multiple style="display:none;" onchange="window.handleDiaryPhotosAdd(this)">
                </div>
                ` : `<div style="flex:2;"></div>`}

                <!-- Right: Nav -->
                <div style="display:flex; gap:12px; align-items:center; flex:1; justify-content:flex-end;">
                    <button type="button" onclick="window.viewDiaryEntry(${item.id}, ${itemsPerPage === 2 ? Math.max(0, pageIndex - 2) : Math.max(0, pageIndex - 1)}, 'prev', ${isEditMode})" 
                            style="background:#f1f2f6; border:none; width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#2d3436; transition:all 0.2s ${pageIndex === 0 ? ';opacity:0.3;pointer-events:none;' : ''}"><i class="fa-solid fa-chevron-left"></i></button>
                    <button type="button" onclick="window.viewDiaryEntry(${item.id}, ${itemsPerPage === 2 ? pageIndex + 2 : pageIndex + 1}, 'next', ${isEditMode})" 
                            style="background:#f1f2f6; border:none; width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center; cursor:pointer; color:#2d3436; transition:all 0.2s ${pageIndex + itemsPerPage >= totalPages ? ';opacity:0.3;pointer-events:none;' : ''}"><i class="fa-solid fa-chevron-right"></i></button>
                </div>
            </div>

            ${integratedToolbarHtml}

            <div class="diary-spread" id="diary-spread-container" style="position:relative; display:flex !important; flex-direction: ${itemsPerPage === 2 ? 'row' : 'column'} !important; align-items: ${itemsPerPage === 2 ? 'stretch' : 'center'} !important; justify-content: center !important; padding: ${window.innerWidth <= 1366 ? '10px 0' : '0'} !important; width: 100% !important; min-height: 100%; height: auto; gap: 0 !important; ${spreadContainerStyle}">
                ${ringsHtml}
                
                ${renderPageHtml(leftText, leftDrawingHtml, pageIndex, false)}


                ${(itemsPerPage === 2) ? renderPageHtml(rightText, rightDrawingHtml, pageIndex + 1, true) : ''}


                <div id="diary-image-container" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:50; pointer-events:none;">
                    ${stickersHtml}
                    ${(!targetItem.images || targetItem.images.length === 0) && targetItem.image && isImage(targetItem.image) ? `<div class="polaroid-frame" style="--rotation: -2deg; left: 10%; top: 5%;"><img src="${targetItem.image}"></div>` : ''}
                    ${targetItem.images ? targetItem.images.map((img, i) => `<div class="polaroid-frame draggable-photo" 
                             data-id="${targetItem.id}" data-idx="${i}"
                             style="left: ${img.x !== undefined ? img.x : (50 + i * 20)}px; top: ${img.y !== undefined ? img.y : (50 + i * 20)}px; z-index: ${img.z || 100}; transform: rotate(${img.rotation || ((Math.random() * 10) - 5)}deg); width: ${img.width || 300}px; pointer-events: auto;
                                    background: #fff; padding: 12px 12px 45px 12px; box-shadow: 0 4px 15px rgba(0,0,0,0.15); display: flex; flex-direction: column; border-radius: 2px; position: absolute;">
                            <img src="${img.src || img.url}" alt="Diary Image" style="width: 100%; height: auto; pointer-events: none; user-select: none; -webkit-user-drag: none; display: block;" draggable="false">
                            ${img.caption ? `<div style="text-align:center; font-family:'Nanum Pen Script', cursive; font-size:1.2rem; color:#2d3436; margin-top:10px; line-height:1.2;">${img.caption}</div>` : ''}
                        </div>`).join('') : ''}
                </div>
            </div>
        </div>
    `;

    // Post render animation handling
    if (clone) {
        const viewer = modalBody.querySelector('.diary-viewer');
        const newSpread = document.getElementById('diary-spread-container');
        if (viewer && newSpread) {
            newSpread.style.animation = direction === 'next' ? 'flipInNext 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards' : 'flipInPrev 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards';
            viewer.appendChild(clone);
            setTimeout(() => clone.remove(), 550);
        }
    }

    // Add Swipe Event Listeners
    const spreadContainer = document.getElementById('diary-spread-container');
    if (spreadContainer) {
        let touchStartX = 0;
        let touchEndX = 0;

        spreadContainer.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        spreadContainer.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe();
        }, { passive: true });

        const handleSwipe = async () => {
            const threshold = 50;
            if (touchStartX - touchEndX > threshold) {
                // Swipe Left -> Next
                if (pageIndex < totalPages - itemsPerPage) {
                    await window.viewDiaryEntry(item.id, pageIndex + itemsPerPage, 'next');
                }
            } else if (touchEndX - touchStartX > threshold) {
                // Swipe Right -> Prev
                if (pageIndex > 0) {
                    await window.viewDiaryEntry(item.id, pageIndex - itemsPerPage, 'prev');
                }
            }
        };
    }

    // --- ENABLE STICKER DRAGGING IN VIEWER ---
    const viewerStickers = modalBody.querySelectorAll('.diary-sticker-view');
    viewerStickers.forEach(stickerEl => {
        // Extract sticker ID from the element or use a unique identifier
        const stickerId = parseInt(stickerEl.dataset.id) || Date.now();

        // Add double-click to delete functionality
        stickerEl.ondblclick = (e) => {
            e.stopPropagation();
            if (confirm('Remove this sticker?')) {
                const list = DataManager.get('diary');
                const diaryItem = list.find(i => i.id == item.id);
                if (diaryItem && diaryItem.stickers) {
                    diaryItem.stickers = diaryItem.stickers.filter(s => s.id != stickerId);
                    DataManager.set('diary', list);
                }
                stickerEl.remove();
            }
        };

        window.enableStickerDragInViewer(stickerEl, stickerId, item.id);
    });

    // --- ADD STICKER BUTTON EVENT LISTENER ---
    const addStickerBtn = document.getElementById('viewer-add-sticker-btn');
    if (addStickerBtn) {
        addStickerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            window.openStickerPaletteInViewer(item.id);
        }, true); // Use capture phase
    }

    // --- PHOTO DRAGGING LOGIC ---



    // --- PHOTO DRAGGING LOGIC ---
    const photos = modalBody.querySelectorAll('.draggable-photo');
    photos.forEach(photo => {
        photo.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            const idx = parseInt(photo.dataset.idx);
            const diaryId = parseInt(photo.dataset.id);

            let startX = e.clientX;
            let startY = e.clientY;
            let initialLeft = parseInt(photo.style.left);
            let initialTop = parseInt(photo.style.top);
            let initialWidth = photo.offsetWidth;

            const rect = photo.getBoundingClientRect();
            const isResize = (e.clientX > rect.right - 30 && e.clientY > rect.bottom - 30);

            if (isResize) {
                photo.classList.add('resizing');
            } else {
                photo.classList.add('dragging');
            }

            // Bring to Front (Stacking) Logic
            const listForZ = DataManager.get('diary');
            const diaryItemForZ = listForZ.find(i => i.id === diaryId);
            if (diaryItemForZ && diaryItemForZ.images) {
                const maxZ = diaryItemForZ.images.reduce((max, img) => Math.max(max, img.z || 100), 100);
                const newZ = maxZ + 1;
                photo.style.zIndex = newZ;
                if (diaryItemForZ.images[idx]) {
                    diaryItemForZ.images[idx].z = newZ;
                }
                // No need to set data manager here, it will be saved on mouseUp
            }

            const onMouseMove = (moveEvt) => {
                const deltaX = moveEvt.clientX - startX;
                const deltaY = moveEvt.clientY - startY;

                if (isResize) {
                    const newWidth = Math.max(120, initialWidth + deltaX);
                    photo.style.setProperty('--width', newWidth + 'px');
                } else {
                    photo.style.left = (initialLeft + deltaX) + 'px';
                    photo.style.top = (initialTop + deltaY) + 'px';
                }
            };

            const onMouseUp = () => {
                document.removeEventListener('mousemove', onMouseMove);
                document.removeEventListener('mouseup', onMouseUp);
                photo.classList.remove('dragging');
                photo.classList.remove('resizing');

                const list = DataManager.get('diary');
                const diaryIdx = list.findIndex(i => i.id === diaryId);
                if (diaryIdx !== -1) {
                    const d = list[diaryIdx];
                    if (d.images && d.images[idx]) {
                        d.images[idx].x = parseInt(photo.style.left);
                        d.images[idx].y = parseInt(photo.style.top);
                        d.images[idx].width = photo.offsetWidth;
                        // Save the z-index updated at mousedown
                        d.images[idx].z = parseInt(photo.style.zIndex);
                        DataManager.set('diary', list);
                        Render.diary();
                    }
                }
            };

            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });

        // Double Click to Toggle Size (Desktop)
        photo.addEventListener('dblclick', () => {
            const idx = parseInt(photo.dataset.idx);
            const diaryId = parseInt(photo.dataset.id);
            const isLarge = photo.style.getPropertyValue('--width') === '90%';
            const newWidth = isLarge ? 220 : '90%';

            photo.style.setProperty('--width', isLarge ? newWidth + 'px' : newWidth);
            if (isLarge) photo.style.left = '20px'; // Reset position roughly if shrinking

            // Save new width
            const list = DataManager.get('diary');
            const diaryIdx = list.findIndex(i => i.id === diaryId);
            if (diaryIdx !== -1) {
                list[diaryIdx].images[idx].width = isLarge ? 220 : photo.offsetWidth;
                DataManager.set('diary', list);
            }
        });

        // Touch Support
        let lastTap = 0;
        photo.addEventListener('touchstart', (e) => {
            const currentTime = new Date().getTime();
            const tapLength = currentTime - lastTap;
            if (tapLength < 300 && tapLength > 0) {
                // Double Tap Detected
                e.preventDefault();
                const idx = parseInt(photo.dataset.idx);
                const diaryId = parseInt(photo.dataset.id);
                const isLarge = photo.style.getPropertyValue('--width') === '90%';
                const newWidth = isLarge ? 220 : '90%';

                photo.style.setProperty('--width', isLarge ? newWidth + 'px' : newWidth);

                // Save
                const list = DataManager.get('diary');
                const diaryIdx = list.findIndex(i => i.id === diaryId);
                if (diaryIdx !== -1) {
                    list[diaryIdx].images[idx].width = isLarge ? 220 : photo.offsetWidth;
                    DataManager.set('diary', list);
                }
                return;
            }
            lastTap = currentTime;

            const touch = e.touches[0];
            const idx = parseInt(photo.dataset.idx);
            const diaryId = parseInt(photo.dataset.id);

            let startX = touch.clientX;
            let startY = touch.clientY;
            let initialLeft = parseInt(photo.style.left);
            let initialTop = parseInt(photo.style.top);

            photo.classList.add('dragging');

            // Bring to Front (Stacking) Logic for Touch
            const listForZ = DataManager.get('diary');
            const diaryItemForZ = listForZ.find(i => i.id === diaryId);
            if (diaryItemForZ && diaryItemForZ.images) {
                const maxZ = diaryItemForZ.images.reduce((max, img) => Math.max(max, img.z || 100), 100);
                const newZ = maxZ + 1;
                photo.style.zIndex = newZ;
                diaryItemForZ.images[idx].z = newZ;
            }

            const onTouchMove = (moveEvt) => {
                const moveTouch = moveEvt.touches[0];
                const deltaX = moveTouch.clientX - startX;
                const deltaY = moveTouch.clientY - startY;
                photo.style.left = (initialLeft + deltaX) + 'px';
                photo.style.top = (initialTop + deltaY) + 'px';
            };

            const onTouchEnd = () => {
                document.removeEventListener('touchmove', onTouchMove);
                document.removeEventListener('touchend', onTouchEnd);
                photo.classList.remove('dragging');

                // Save
                const list = DataManager.get('diary');
                const diaryIdx = list.findIndex(i => i.id === diaryId);
                if (diaryIdx !== -1) {
                    const d = list[diaryIdx];
                    if (d.images && d.images[idx]) {
                        d.images[idx].x = parseInt(photo.style.left);
                        d.images[idx].y = parseInt(photo.style.top);
                        d.images[idx].z = parseInt(photo.style.zIndex);
                        DataManager.set('diary', list);
                    }
                }
            };

            document.addEventListener('touchmove', onTouchMove);
            document.addEventListener('touchend', onTouchEnd);
        }, { passive: false });
    });

    // Hide original footer
    const footer = modal.querySelector('.modal-footer');
    if (footer) footer.style.display = 'none';

    // --- RESTORE DRAWING MODE IF ACTIVE ---
    if (modalContent.classList.contains('diary-drawing-mode-active')) {
        const tools = document.getElementById('diary-drawing-tools');
        const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
        if (tools) {
            tools.classList.remove('hidden');
            tools.style.display = 'flex';
        }
        if (scrollWrapper) {
            scrollWrapper.classList.remove('hidden');
            if (window.repositionDrawingOverlay) window.repositionDrawingOverlay();
            window.initDiaryCanvas();
            window.updateDrawingPagingUI();
        }
    }
};

// Toggle Todo
window.toggleTodo = (id) => {
    const todos = DataManager.get('todo');
    const todo = todos.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;

        // Track completion date for daily cleanup
        if (todo.completed) {
            const d = new Date();
            todo.completedDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        } else {
            delete todo.completedDate;
        }

        DataManager.set('todo', todos);

        // RPG Hook
        let xpAmount = 15; // Default (Medium)
        if (todo.priority === 'high') xpAmount = 30;
        else if (todo.priority === 'low') xpAmount = 10;

        if (todo.completed) window.addXP(xpAmount);
        else window.addXP(-xpAmount); // Undo

        Render.todo();
    }
};

// --- CALENDAR LOGIC ---
let currentDate = new Date();

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    // --- 1. FULL CALENDAR RENDER ---
    const calendarHeader = document.getElementById('calendar-month-year');
    if (calendarHeader) calendarHeader.textContent = `${monthNames[month]} ${year} `;

    const fullGrid = document.getElementById('full-calendar-grid');
    if (fullGrid) {
        fullGrid.innerHTML = `
            <div class="fc-day-header">Sun</div>
            <div class="fc-day-header">Mon</div>
            <div class="fc-day-header">Tue</div>
            <div class="fc-day-header">Wed</div>
            <div class="fc-day-header">Thu</div>
            <div class="fc-day-header">Fri</div>
            <div class="fc-day-header">Sat</div>
`;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();

        // Prev Month
        for (let i = firstDay; i > 0; i--) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'fc-day faded';
            dayDiv.textContent = daysInPrevMonth - i + 1;
            fullGrid.appendChild(dayDiv);
        }

        const getKoreanHolidays = (y) => {
            const holidays = {
                "01-01": "신정",
                "03-01": "삼일절",
                "05-05": "어린이날",
                "06-06": "현충일",
                "08-15": "광복절",
                "10-03": "개천절",
                "10-09": "한글날",
                "12-25": "크리스마스"
            };
            const lunarHolidays = {
                "2025": {
                    "01-28": "설날 연휴", "01-29": "설날", "01-30": "설날 연휴", "05-05": "어린이날", "05-06": "대체공휴일", "10-05": "추석 연휴", "10-06": "추석", "10-07": "추석 연휴", "10-08": "대체공휴일"
                },
                "2026": {
                    "02-16": "설날 연휴", "02-17": "설날", "02-18": "설날 연휴", "05-24": "부처님오신날", "05-25": "대체공휴일", "09-24": "추석 연휴", "09-25": "추석", "09-26": "추석 연휴"
                }
            };
            return { ...holidays, ...(lunarHolidays[y.toString()] || {}) };
        };

        const currentYearHolidays = getKoreanHolidays(year);

        const today = new Date();
        const events = window.getFilteredData('events');
        const diary = window.getFilteredData('diary');
        const finance = window.getFilteredData('finance');
        const exercise = window.getFilteredData('exercise');

        // Current Month
        for (let i = 1; i <= daysInMonth; i++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'fc-day';

            const monthStr = (month + 1).toString().padStart(2, '0');
            const dayStr = i.toString().padStart(2, '0');
            const dateStr = `${year}-${monthStr}-${dayStr}`;
            const holidayKey = `${monthStr}-${dayStr}`;
            const holidayName = currentYearHolidays[holidayKey] || currentYearHolidays[dateStr];

            dayDiv.innerHTML = `<span class="day-num" style="${(holidayName || new Date(year, month, i).getDay() === 0) ? 'color:#ff7675; font-weight:800;' : ''}">${i}</span>`;
            if (holidayName) {
                const holidayTag = document.createElement('div');
                holidayTag.textContent = holidayName;
                holidayTag.style.cssText = 'font-size:0.65rem; color:#ff7675; font-weight:700; margin-top:1px; line-height:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;';
                dayDiv.appendChild(holidayTag);
            }

            if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
                dayDiv.classList.add('active');
            }

            dayDiv.onclick = () => openDateMenu(dateStr);

            // --- Content Wrapper for Names/Dots ---
            const contentWrapper = document.createElement('div');
            contentWrapper.style.cssText = 'display:flex; flex-direction:column; gap:2px; width:100%; padding:0 2px; margin-top:2px; overflow:hidden;';

            const cellItems = [];

            // 1. Events (Show Names)
            const dayEvents = events.filter(e => {
                const start = e.startDate || e.date;
                const end = e.endDate || e.date;

                // Standard check
                if (dateStr >= start && dateStr <= end) return true;

                // Recurrence check
                if (e.recurrence && e.recurrence !== 'none') {
                    const eventStart = parseLocalDate(start);
                    const current = parseLocalDate(dateStr);
                    if (current < eventStart) return false;
                    if (e.recurrence === 'daily') return true;
                    if (e.recurrence === 'weekly' && current.getDay() === eventStart.getDay()) return true;
                    if (e.recurrence === 'monthly' && current.getDate() === eventStart.getDate()) return true;
                    if (e.recurrence === 'yearly' && current.getDate() === eventStart.getDate() && current.getMonth() === eventStart.getMonth()) return true;
                }
                return false;
            });

            dayEvents.forEach(e => {
                const el = document.createElement('div');
                el.textContent = e.title;
                let bg = '#f5f6fa';
                if (e.category === 'Social') bg = '#ffeaa7';
                else if (e.category === 'Work') bg = '#dfe6e9';
                else if (e.category === 'Health') bg = '#fab1a0';
                else if (e.category === 'Personal') bg = '#e3f2fd';

                el.style.cssText = `font-size:0.7rem; background:${bg}; color:#2d3436; padding:2px 4px; border-radius:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:1px; line-height:1.2; text-align:left; cursor:pointer;`;
                el.onclick = (evt) => { evt.stopPropagation(); openModal('events', e.id); };
                cellItems.push(el);
            });

            // 2. Diary (Show Title)
            const dayDiary = diary.filter(d => d.date === dateStr);
            dayDiary.forEach(d => {
                const el = document.createElement('div');
                el.innerHTML = `<i class="fa-solid fa-book" style="font-size:0.6rem;"></i> ${d.title}`;
                el.style.cssText = 'font-size:0.7rem; color:#00b894; padding:1px 2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; line-height:1.2; text-align:left; cursor:pointer;';
                el.onclick = (evt) => { evt.stopPropagation(); viewDiaryEntry(d.id); };
                cellItems.push(el);
            });

            // 3. Finance
            const dayFinance = finance.filter(f => f.date === dateStr);
            dayFinance.forEach(f => {
                const el = document.createElement('div');
                const isIncome = f.type === 'income';
                el.innerHTML = `<i class="fa-solid fa-coins" style="font-size:0.6rem;"></i> ${f.desc || f.category}`;
                el.style.cssText = `font-size:0.7rem; background:${isIncome ? '#e6fffa' : '#fff5f5'}; color:#2d3436; padding:1px 2px; border-radius:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:1px; line-height:1.2; text-align:left; cursor:pointer;`;
                el.onclick = (evt) => { evt.stopPropagation(); openModal('finance', f.id); };
                cellItems.push(el);
            });

            // 4. Exercise
            const dayExercise = exercise.filter(e => e.date === dateStr);
            dayExercise.forEach(e => {
                const el = document.createElement('div');
                el.innerHTML = `<i class="fa-solid fa-dumbbell" style="font-size:0.6rem;"></i> ${e.activity}`;
                el.style.cssText = 'font-size:0.7rem; background:#f3f0ff; color:#2d3436; padding:1px 2px; border-radius:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-bottom:1px; line-height:1.2; text-align:left; cursor:pointer;';
                el.onclick = (evt) => { evt.stopPropagation(); openEditExercise(e.id); };
                cellItems.push(el);
            });

            // Limit items on mobile to prevent grid stretching
            const isMobile = window.innerWidth <= 768;
            const limit = isMobile ? 3 : 100;

            cellItems.slice(0, limit).forEach(el => contentWrapper.appendChild(el));

            if (cellItems.length > limit) {
                const more = document.createElement('div');
                more.textContent = `+${cellItems.length - limit} more`;
                more.style.cssText = 'font-size:0.7rem; color:#b2bec3; text-align:center; line-height:1; margin-top:1px; font-weight:600;';
                contentWrapper.appendChild(more);
            }

            // Apply subtle background based on priority: Event > Diary > Exercise > Finance
            let bgCol = '';
            if (dayEvents.length > 0) {
                const cat = dayEvents[0].category;
                if (cat === 'Social') bgCol = '#fff9db';
                else if (cat === 'Work') bgCol = '#f8f9fa';
                else if (cat === 'Health') bgCol = '#ffe3e3';
                else if (cat === 'Personal') bgCol = '#e7f5ff';
                else bgCol = '#f5f6fa';
            } else if (dayDiary.length > 0) {
                bgCol = '#e6fffa';
            } else if (dayExercise.length > 0) {
                bgCol = '#f3f0ff';
            } else if (dayFinance.length > 0) {
                bgCol = dayFinance.some(f => f.type === 'income') ? '#f0fff4' : '#fff5f5';
            }

            if (bgCol && !dayDiv.classList.contains('active')) {
                dayDiv.style.backgroundColor = bgCol;
            }

            dayDiv.appendChild(contentWrapper);

            fullGrid.appendChild(dayDiv);
        }

        // Next Month Fill
        const totalCells = firstDay + daysInMonth;
        const remaining = (7 - (totalCells % 7)) % 7;
        for (let i = 1; i <= remaining; i++) {
            const dayDiv = document.createElement('div');
            dayDiv.className = 'fc-day faded';
            dayDiv.textContent = i;
            fullGrid.appendChild(dayDiv);
        }
    }

    // --- 2. MINI CALENDAR RENDER (Dashboard) ---
    const miniHeader = document.getElementById('mini-calendar-month');
    if (miniHeader) miniHeader.textContent = monthNames[month];

    const miniGrid = document.getElementById('mini-calendar-grid');
    if (miniGrid) {
        miniGrid.innerHTML = `
            <span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>
`;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const daysInPrevMonth = new Date(year, month, 0).getDate();

        // Prev Month
        for (let i = firstDay; i > 0; i--) {
            const span = document.createElement('span');
            span.className = 'faded';
            span.textContent = daysInPrevMonth - i + 1;
            miniGrid.appendChild(span);
        }

        const events = window.getFilteredData('events');
        const diary = window.getFilteredData('diary');
        const finance = window.getFilteredData('finance');
        const exercise = window.getFilteredData('exercise');

        const today = new Date();

        // Current Month
        for (let i = 1; i <= daysInMonth; i++) {
            const span = document.createElement('span');
            span.textContent = i;

            // Flex layout for stacking number and dots
            span.style.display = 'flex';
            span.style.flexDirection = 'column';
            span.style.alignItems = 'center';
            span.style.justifyContent = 'center';
            span.style.lineHeight = '1.2';

            if (i === today.getDate() && month === today.getMonth() && year === today.getFullYear()) {
                span.className = 'today';
            }

            const monthStr = (month + 1).toString().padStart(2, '0');
            const dayStr = i.toString().padStart(2, '0');
            const dateStr = `${year}-${monthStr}-${dayStr}`;

            span.onclick = () => openDateMenu(dateStr);

            const dotsContainer = document.createElement('div');
            dotsContainer.style.cssText = 'display:flex; gap:1px; height:3px; margin-top:1px;';

            const isEventDate = events.some(e => {
                const start = e.startDate || e.date;
                const end = e.endDate || e.date;
                return dateStr >= start && dateStr <= end;
            });

            if (isEventDate) {
                const dot = document.createElement('div');
                dot.style.cssText = 'width:3px; height:3px; background-color:#ff7675; border-radius:50%;';
                dotsContainer.appendChild(dot);
            }
            if (diary.some(d => d.date === dateStr)) {
                const dot = document.createElement('div');
                dot.style.cssText = 'width:3px; height:3px; background-color:#55efc4; border-radius:50%;';
                dotsContainer.appendChild(dot);
            }
            if (finance.some(f => f.date === dateStr)) {
                const dot = document.createElement('div');
                dot.style.cssText = 'width:3px; height:3px; background-color:#fdcb6e; border-radius:50%;';
                dotsContainer.appendChild(dot);
            }
            if (exercise.some(e => e.date === dateStr)) {
                const dot = document.createElement('div');
                dot.style.cssText = 'width:3px; height:3px; background-color:#a29bfe; border-radius:50%;';
                dotsContainer.appendChild(dot);
            }
            if (dotsContainer.hasChildNodes()) span.appendChild(dotsContainer);

            miniGrid.appendChild(span);
        }

        // Next Month Fill
        const totalCells = firstDay + daysInMonth;
        const remaining = (7 - (totalCells % 7)) % 7;
        for (let i = 1; i <= remaining; i++) {
            const span = document.createElement('span');
            span.className = 'faded';
            span.textContent = i;
            miniGrid.appendChild(span);
        }
    }
}

// --- RENDER VIEWS ---

const ViewRender = {
    // ... other views ...

    exercise: () => {
        let list = window.getFilteredData('exercise');
        // Filter by selected activity tag if active
        if (window.exerciseFilter && window.exerciseFilter !== 'All') {
            list = list.filter(item => item.activity === window.exerciseFilter);
        }
        list.sort((a, b) => new Date(b.date) - new Date(a.date));
        const container = document.getElementById('exercise-list');
        const empty = document.getElementById('exercise-empty');
        const chartLarge = document.getElementById('exerciseChartLarge');

        // If container doesn't exist, we're not on the exercise page - skip rendering
        if (!container) return;


        // Always render Chart if container exists
        if (chartLarge) {
            // --- NEW: Grid Layout Setup ---
            let activityCard = chartLarge.closest('.card') || chartLarge.parentElement.parentElement;
            let gridContainer = document.getElementById('exercise-charts-grid');

            if (activityCard && !gridContainer) {
                // Create Grid Wrapper
                gridContainer = document.createElement('div');
                gridContainer.id = 'exercise-charts-grid';
                // Fix: Add grid styles to prevent layout stretching
                gridContainer.style.cssText = "display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; width: 100%;";

                // Insert grid before the activity card
                activityCard.parentNode.insertBefore(gridContainer, activityCard);

                // Move activity card into grid
                activityCard.id = 'ex-card-activity';
                gridContainer.appendChild(activityCard);
                activityCard.style.width = '100%';
                activityCard.style.minWidth = '0';

                // Create Weight Card
                const weightCard = document.createElement('div');
                weightCard.className = activityCard.className;
                weightCard.id = 'ex-card-weight';
                if (!weightCard.classList.contains('card')) weightCard.classList.add('card');
                weightCard.style.cssText = activityCard.style.cssText;
                weightCard.style.marginBottom = '0';
                weightCard.style.width = '100%';
                weightCard.style.minWidth = '0';
                activityCard.style.marginBottom = '0';

                // Initialize range if not set
                if (!window.currentWeightRange) window.currentWeightRange = 'week';

                weightCard.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;">
                        <h3 id="weight-card-title" style="font-size:1.1rem; font-weight:600; margin:0;">Weight Trend</h3>
                        <div id="weight-search-container" style="display:none; flex:1; margin-left:10px; margin-right:10px;">
                            <input type="text" id="weight-search-input" oninput="window.filterWeightTrend(this.value)" onkeydown="if(event.key === 'Enter') { this.blur(); window.filterWeightTrend(this.value); }" placeholder="Search (e.g. Bench)..." style="width:100%; padding:6px 12px; border-radius:20px; border:1px solid #ddd; font-size:0.85rem; outline:none; background:#f8f9fa;">
                        </div>
                        <div style="display:flex; align-items:center; gap:5px;">
                            <div id="weight-range-controls" style="display:flex; gap:2px; background:#f1f2f6; padding:2px; border-radius:8px; margin-right:5px;">
                                <button onclick="window.setWeightRange('week')" class="btn-range ${window.currentWeightRange === 'week' ? 'active' : ''}" style="border:none; background:${window.currentWeightRange === 'week' ? 'white' : 'transparent'}; padding:2px 8px; border-radius:6px; font-size:0.7rem; cursor:pointer; color:${window.currentWeightRange === 'week' ? '#2d3436' : '#aaa'}; box-shadow:${window.currentWeightRange === 'week' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'};">1W</button>
                                <button onclick="window.setWeightRange('month')" class="btn-range ${window.currentWeightRange === 'month' ? 'active' : ''}" style="border:none; background:${window.currentWeightRange === 'month' ? 'white' : 'transparent'}; padding:2px 8px; border-radius:6px; font-size:0.7rem; cursor:pointer; color:${window.currentWeightRange === 'month' ? '#2d3436' : '#aaa'}; box-shadow:${window.currentWeightRange === 'month' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'};">1M</button>
                                <button onclick="window.setWeightRange('all')" class="btn-range ${window.currentWeightRange === 'all' ? 'active' : ''}" style="border:none; background:${window.currentWeightRange === 'all' ? 'white' : 'transparent'}; padding:2px 8px; border-radius:6px; font-size:0.7rem; cursor:pointer; color:${window.currentWeightRange === 'all' ? '#2d3436' : '#aaa'}; box-shadow:${window.currentWeightRange === 'all' ? '0 1px 2px rgba(0,0,0,0.1)' : 'none'};">All</button>
                            </div>
                            <button id="weight-target-btn" onclick="window.setWeightTarget()" style="background:none; border:none; cursor:pointer; color:#ff7675; font-size:1rem; padding:5px; display:none;" title="Set Target Weight"><i class="fa-solid fa-bullseye"></i></button>
                            <button id="weight-search-toggle" onclick="window.toggleWeightSearch()" style="background:none; border:none; cursor:pointer; color:#b2bec3; font-size:1rem; padding:5px; transition:color 0.2s;"><i class="fa-solid fa-magnifying-glass"></i></button>
                        </div>
                    </div>
                    <div class="chart-wrapper-responsive" style="height:200px; position:relative; width:100%;">
                        <canvas id="exerciseWeightChartLarge"></canvas>
                    </div>
                `;
                gridContainer.appendChild(weightCard);

                // --- NEW: Workout Calendar Card ---
                const calendarCard = document.createElement('div');
                calendarCard.id = 'ex-card-calendar';
                calendarCard.className = activityCard.className;
                if (!calendarCard.classList.contains('card')) calendarCard.classList.add('card');
                calendarCard.style.cssText = activityCard.style.cssText;
                calendarCard.style.marginBottom = '0';
                calendarCard.style.width = '100%';
                calendarCard.style.minWidth = '0';
                calendarCard.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:15px;"><h3 style="font-size:1.1rem; font-weight:600; margin:0;">Workout Log</h3><div style="display:flex; gap:10px;"><button onclick="window.changeExCalendarMonth(-1)" style="border:none; background:none; cursor:pointer; color:#aaa;"><i class="fa-solid fa-chevron-left"></i></button><span id="ex-calendar-month-year" style="font-size:0.9rem; font-weight:600; color:var(--text-dark);"></span><button onclick="window.changeExCalendarMonth(1)" style="border:none; background:none; cursor:pointer; color:#aaa;"><i class="fa-solid fa-chevron-right"></i></button></div></div>
                    <div id="ex-calendar-grid" style="display:grid; grid-template-columns:repeat(7, 1fr); gap:5px; text-align:center;"></div>
                `;
                gridContainer.appendChild(calendarCard);


                // Add Header to Activity Card if missing
                if (!activityCard.querySelector('h3')) {
                    const header = document.createElement('div');
                    header.style.marginBottom = '15px';
                    header.innerHTML = '<h3 style="font-size:1.1rem; font-weight:600; margin:0;">Weekly Activity</h3>';
                    activityCard.insertBefore(header, activityCard.firstChild);
                }
            }

            renderLargeExerciseChart(chartLarge, list);

            const weightCanvas = document.getElementById('exerciseWeightChartLarge');
            if (weightCanvas) {
                const distanceActivities = ['Running', 'Cycling', 'Walking', 'Swimming', 'HIIT'];
                if (distanceActivities.includes(window.exerciseFilter)) {
                    renderLargeDistanceChart(weightCanvas, list);
                } else {
                    renderLargeWeightChart(weightCanvas, list);
                }
            }

            // Render Calendar
            if (!window.exCalendarDate) window.exCalendarDate = new Date();
            window.renderExerciseCalendar();

            // Update Title/UI for Distance vs Weight
            const wTitle = document.getElementById('weight-card-title');
            const wToggle = document.getElementById('weight-search-toggle');
            const wTargetBtn = document.getElementById('weight-target-btn');

            if (wTitle) {
                const distanceActivities = ['Running', 'Cycling', 'Walking', 'Swimming', 'HIIT'];
                if (distanceActivities.includes(window.exerciseFilter)) {
                    wTitle.textContent = 'Distance Trend';
                    if (wToggle) wToggle.style.display = 'none';
                    if (wTargetBtn) wTargetBtn.style.display = 'none';
                    const wSearch = document.getElementById('weight-search-container');
                    if (wSearch) wSearch.style.display = 'none';
                    wTitle.style.display = 'block';
                } else {
                    wTitle.textContent = 'Weight Trend';
                    if (wToggle) wToggle.style.display = 'block';
                }
            }

        }

        // Inject Filter Buttons
        let filterRow = document.getElementById('ex-filter-row');
        if (!filterRow && container) {
            filterRow = document.createElement('div');
            filterRow.id = 'ex-filter-row';
            filterRow.style.cssText = 'display:flex; gap:10px; margin-bottom:15px; overflow-x:auto; padding:2px;';
            container.parentNode.insertBefore(filterRow, container);
        }
        if (filterRow) {
            const customCats = window.customCategories.get('exercise');
            const activities = ['All', ...customCats];

            filterRow.innerHTML = activities.map(act => {
                const isActive = window.exerciseFilter === act;
                const iconMap = {
                    'All': '',
                    'Running': '<i class="fa-solid fa-person-running" style="margin-right:5px;"></i>',
                    'Gym': '<i class="fa-solid fa-dumbbell" style="margin-right:5px;"></i>',
                    'Cycling': '<i class="fa-solid fa-person-biking" style="margin-right:5px;"></i>',
                    'Yoga': '<i class="fa-solid fa-spa" style="margin-right:5px;"></i>',
                    'Walking': '<i class="fa-solid fa-person-walking" style="margin-right:5px;"></i>',
                    'Swimming': '<i class="fa-solid fa-person-swimming" style="margin-right:5px;"></i>',
                    'HIIT': '<i class="fa-solid fa-fire" style="margin-right:5px;"></i>'
                };
                // Default icon for custom categories if not in map
                const icon = iconMap[act] !== undefined ? iconMap[act] : '<i class="fa-solid fa-tag" style="margin-right:5px;"></i>';

                const style = isActive
                    ? 'background:var(--secondary-accent); color:white; box-shadow:0 2px 5px rgba(0,0,0,0.1);'
                    : 'background:white; color:#636e72; border:1px solid #eee;';

                return `<button onclick="window.setExerciseFilter('${act}')" style="padding:6px 16px; border-radius:15px; border:none; cursor:pointer; font-size:0.85rem; font-weight:600; transition:all 0.2s; white-space:nowrap; flex-shrink:0; ${style}">${icon}${act}</button>`;
            }).join('');
        }

        // Calculate Statistics
        if (!window.currentExerciseStatsRange) window.currentExerciseStatsRange = 'week';

        let startDate;
        let rangeLabel = 'Weekly';

        if (window.currentExerciseStatsRange === 'month') {
            startDate = new Date();
            startDate.setDate(startDate.getDate() - 30);
            startDate.setHours(0, 0, 0, 0);
            rangeLabel = 'Monthly';
        } else if (window.currentExerciseStatsRange === 'all') {
            startDate = new Date(0);
            rangeLabel = 'Total';
        } else {
            startDate = getGlobalStartOfWeek();
            rangeLabel = 'Weekly';
        }

        const statsLogs = list.filter(item => parseLocalDate(item.date) >= startDate);

        const totalDuration = statsLogs.reduce((sum, item) => sum + (parseInt(item.duration) || 0), 0);
        const totalSessions = statsLogs.length;

        // Dynamic Third Stat
        let statLabel = `${rangeLabel} Distance`;
        let statValue = '0 km';
        let statIcon = 'fa-route';
        let statClickFn = 'showWeeklyRunningStats()';

        if (window.exerciseFilter === 'Gym') {
            let totalVolume = 0;
            statsLogs.forEach(item => {
                let itemVolume = 0;
                let foundPairs = false;

                if (item.memo) {
                    // Find all pairs like 60-12, 60x12 using global flag
                    const regex = /(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)?\s*[-x*]\s*(\d+)/gi;
                    const matches = [...item.memo.matchAll(regex)];

                    if (matches.length > 0) {
                        foundPairs = true;
                        matches.forEach(m => {
                            const w = parseFloat(m[1]);
                            const r = parseInt(m[2]);
                            itemVolume += (w * r);
                        });
                    }
                }

                if (foundPairs) {
                    totalVolume += itemVolume;
                } else {
                    // Fallback: explicit weight or single number in memo
                    let val = item.weight ? parseFloat(item.weight) : 0;
                    let reps = 1;

                    if (item.memo && !val) {
                        const matchRes = item.memo.match(/(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k|x|-|\*|\/|,|~|set|\+|\.|$|\s)/i);
                        if (matchRes) val = parseFloat(matchRes[1]);
                    }

                    if (val) totalVolume += (val * reps);
                }
            });
            statLabel = 'Total Volume';
            statValue = totalVolume.toLocaleString() + ' kg';
            statIcon = 'fa-dumbbell';
            statClickFn = '';
        } else if (window.exerciseFilter === 'All') {
            const avgSession = totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0;
            statLabel = 'Avg Session';
            statValue = avgSession + ' min';
            statIcon = 'fa-hourglass-half';
            statClickFn = '';
        } else {
            const totalDistance = statsLogs.reduce((sum, item) => sum + (parseFloat(item.distance) || 0), 0);
            statValue = totalDistance.toFixed(1) + ' km';
        }

        // Update Statistics UI
        const updateStat = (id, label, value, icon, clickFn) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = value;

            const card = el.closest('.stat-card') || el.parentElement;
            if (card) {
                const potentialLabels = card.querySelectorAll('p');
                potentialLabels.forEach(p => {
                    if (p !== el) p.textContent = label;
                });
                const iconEl = card.querySelector('i');
                if (iconEl) iconEl.className = `fa-solid ${icon}`;

                if (clickFn !== undefined) {
                    card.setAttribute('onclick', clickFn);
                    card.style.cursor = clickFn ? 'pointer' : 'default';
                }

                const iconBox = card.querySelector('.icon-box-small');
                if (iconBox) {
                    if (window.exerciseFilter === 'Gym') {
                        iconBox.style.background = '#f3e5f5';
                        iconBox.style.color = '#9c27b0';
                    } else if (window.exerciseFilter === 'All') {
                        iconBox.style.background = '#e0f2f1';
                        iconBox.style.color = '#009688';
                    } else {
                        iconBox.style.background = '#fff3e0';
                        iconBox.style.color = '#ff9800';
                    }
                }
            }
        };

        updateStat('ex-stat-duration', `${rangeLabel} Duration`, totalDuration + 'm', 'fa-stopwatch', 'window.toggleExerciseStatsRange()');
        updateStat('ex-stat-count', `${rangeLabel} Sessions`, totalSessions, 'fa-person-running', 'window.toggleExerciseStatsRange()');
        updateStat('ex-stat-calories', statLabel, statValue, statIcon, statClickFn);

        // Apply responsive classes
        if (window.applyMobileStatsStyles) window.applyMobileStatsStyles(['ex-stat-duration', 'ex-stat-count', 'ex-stat-calories']);

        if (list.length === 0) {
            container.innerHTML = '';
            if (empty) empty.style.display = 'flex';
        } else {
            if (empty) empty.style.display = 'none';

            // ??좎럥??域밸챶竊??嚥≪뮇彛??곕톪??
            const grouped = list.reduce((acc, item) => {
                const month = item.date.substring(0, 7); // "YYYY-MM"
                if (!acc[month]) acc[month] = [];
                acc[month].push(item);
                return acc;
            }, {});

            const months = Object.keys(grouped).sort().reverse();
            const currentMonth = new Date().toISOString().substring(0, 7);

            // Icon mapping
            const getIcon = (act) => {
                const map = {
                    'Running': 'fa-person-running',
                    'Cycling': 'fa-person-biking',
                    'Gym': 'fa-dumbbell',
                    'Yoga': 'fa-spa',
                    'Swimming': 'fa-person-swimming',
                    'HIIT': 'fa-fire',
                    'Pilates': 'fa-child-reaching',
                    'Walking': 'fa-person-walking'
                };
                return map[act] || 'fa-dumbbell';
            };

            const getActivityBg = (act) => {
                const map = {
                    'Running': '#fff9db', 'Cycling': '#e3fafc', 'Gym': '#ffe3e3',
                    'Yoga': '#f3f0ff', 'Swimming': '#e7f5ff', 'HIIT': '#ffe8cc',
                    'Pilates': '#fff4e6', 'Walking': '#ebfbee'
                };
                return map[act] || 'white';
            };

            container.innerHTML = months.map(month => {
                const [year, mo] = month.split('-');
                const monthDisplay = new Date(year, mo - 1).toLocaleString('ko-KR', { month: 'long', year: 'numeric' });
                const items = grouped[month];

                // ?λ뜃由???좎?源? ??좎럥苡???좎럩?졾쳞怨뺢돌 ??좎?苑ｅ뜝?野꺜??餓λ쵐?졾뜝???좎럩臾?
                const isInitialOpen = month === currentMonth || window.currentSearchTerm || (window.exerciseFilter && window.exerciseFilter !== 'All');
                const isCollapsed = !isInitialOpen;

                return `
                    <div class="ex-month-group">
                        <div class="ex-month-header ${isCollapsed ? 'collapsed' : ''}" onclick="window.toggleExerciseMonth('${month}')">
                            <div class="month-label">
                                <i class="fa-solid fa-chevron-down"></i>
                                <span>${monthDisplay}</span>
                                <span class="month-count">${items.length}</span>
                            </div>
                        </div>
                        <div id="ex-month-content-${month}" class="ex-month-content ${isCollapsed ? 'collapsed' : ''}">
                            ${items.map(item => {
                    const term = window.currentSearchTerm ? window.currentSearchTerm.toLowerCase() : '';
                    let mainText = item.routineTitle || item.activity;
                    let subText = '';

                    let displayWeight = item.weight;
                    let displayReps = 0;
                    if (item.memo) {
                        const pairMatch = item.memo.match(/(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)?\s*[-x*]\s*(\d+)/i);
                        if (pairMatch) {
                            if (!displayWeight) displayWeight = pairMatch[1];
                            displayReps = pairMatch[2];
                        } else if (!displayWeight) {
                            const m = item.memo.match(/(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k|x|-|\*|\/|,|~|set|\+|\.|$|\s)/i);
                            if (m) displayWeight = m[1];
                        }
                    }

                    if (term && item.memo && item.memo.toLowerCase().includes(term)) {
                        const parts = item.memo.split(/[\n,;]+/);
                        const matches = parts.filter(p => p.toLowerCase().includes(term));
                        if (matches.length > 0) mainText = matches.map(m => m.trim()).join(', ');
                        else mainText = item.memo;
                    }

                    return `
                                    <div class="ex-list-item" 
                                        onmousedown="window.handleExTouchStart(${item.id})" 
                                        ontouchstart="window.handleExTouchStart(${item.id})"
                                        onmouseup="window.handleExTouchEnd()"
                                        ontouchend="window.handleExTouchEnd()"
                                        onclick="window.handleExClick(${item.id})"
                                        style="display: flex; align-items: center; background: ${getActivityBg(item.activity)}; padding: 15px; border-radius: 16px; margin-bottom: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.03); cursor: pointer; transition: transform 0.2s; user-select: none;">
                                        <div class="ex-icon-circle" style="width: 50px; height: 50px; background: rgba(255,255,255,0.6); border-radius: 14px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; color: var(--secondary-accent); margin-right: 15px;">
                                             <i class="fa-solid ${getIcon(item.activity)}"></i>
                                        </div>
                                        <div class="ex-details" style="flex: 1; min-width: 0;">
                                            <h4 style="font-weight: 700; font-size: 1.05rem; margin-bottom: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${mainText}</h4>
                                            <p style="font-size: 0.85rem; color: #95a5a6;">
                                                <i class="fa-regular fa-calendar" style="margin-right: 4px;"></i>${item.date} •
                                                <i class="fa-regular fa-clock" style="margin-right: 4px;"></i>${item.duration} min
                                                ${item.distance ? ` • <i class="fa-solid fa-route" style="margin-right: 4px;"></i>${item.distance} km` : ''}
                                            </p>
                                        </div>
                                    </div>
                                `;
                }).join('')}
                        </div>
                    </div>
                `;
            }).join('');
        }
    },
    // ...
};

// ...

// --- HELPER: GLOBAL WEEK START (Monday) ---
function getGlobalStartOfWeek() {
    const d = new Date();
    const day = d.getDay(); // 0(Sun)-6(Sat)
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const start = new Date(d.setDate(diff));
    start.setHours(0, 0, 0, 0);
    return start;
}

function parseLocalDate(dateStr) {
    if (!dateStr) return new Date();
    const parts = dateStr.split('-');
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

function renderLargeExerciseChart(canvas, list) {
    const ctx = canvas.getContext('2d');
    const isDark = document.body.classList.contains('dark-mode');

    // Calculate Weekly Data (Current Week - Monday Start)
    const startOfWeek = getGlobalStartOfWeek();
    const today = new Date();

    // Group by Day (Mon-Sun)
    const days = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    const dataPoints = [0, 0, 0, 0, 0, 0, 0];

    list.forEach(item => {
        const d = parseLocalDate(item.date);
        if (d >= startOfWeek) {
            let dayIdx = d.getDay();
            let mapIdx = dayIdx === 0 ? 6 : dayIdx - 1;
            dataPoints[mapIdx] += parseInt(item.duration || 0);
        }
    });

    // Destroy prev instance
    if (window.myExerciseChartLarge) {
        window.myExerciseChartLarge.destroy();
    }

    const gradientToday = ctx.createLinearGradient(0, 0, 0, 200);
    gradientToday.addColorStop(0, '#a29bfe');
    gradientToday.addColorStop(1, '#6c5ce7');

    const gradientNormal = ctx.createLinearGradient(0, 0, 0, 200);
    if (isDark) {
        gradientNormal.addColorStop(0, '#4b5563');
        gradientNormal.addColorStop(1, '#374151');
    } else {
        gradientNormal.addColorStop(0, '#dfe6e9');
        gradientNormal.addColorStop(1, '#b2bec3');
    }

    // Dataset config
    const dataset = {
        label: 'Minutes Active',
        data: dataPoints,
        borderRadius: 6,
        barThickness: 16,
        backgroundColor: days.map((_, i) => {
            const todayIdx = today.getDay() === 0 ? 6 : today.getDay() - 1;
            return i === todayIdx ? gradientToday : gradientNormal;
        })
    };

    window.myExerciseChartLarge = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: days,
            datasets: [dataset]
        },
        plugins: [{
            id: 'dataLabels',
            afterDatasetsDraw: (chart) => {
                const { ctx } = chart;
                chart.data.datasets.forEach((dataset, i) => {
                    const meta = chart.getDatasetMeta(i);
                    meta.data.forEach((element, index) => {
                        const value = dataset.data[index];
                        if (value !== null && value > 0) {
                            ctx.save();
                            ctx.fillStyle = isDark ? '#9ca3af' : '#636e72';
                            ctx.font = 'bold 11px sans-serif';
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'bottom';
                            ctx.fillText(value, element.x, element.y - 4);
                            ctx.restore();
                        }
                    });
                });
            }
        }],
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            onClick: (e, elements) => {
                if (elements.length > 0) {
                    const idx = elements[0].index;
                    const date = new Date(startOfWeek);
                    date.setDate(date.getDate() + idx);

                    const year = date.getFullYear();
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    const dateStr = `${year}-${month}-${day}`;

                    openDailyLogModal(dateStr, 'exercise');
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    display: false // Hide Y axis for cleaner look
                },
                x: {
                    grid: { display: false },
                    border: { display: false },
                    ticks: { font: { size: 11 }, color: isDark ? '#9ca3af' : '#b2bec3' }
                }
            }
        }
    });
}

function renderLargeDistanceChart(canvas, list) {
    const ctx = canvas.getContext('2d');
    const isDark = document.body.classList.contains('dark-mode');
    const tickColor = isDark ? '#9ca3af' : '#666';

    const startOfWeek = getGlobalStartOfWeek();
    const labels = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
    const dataPoints = new Array(7).fill(0);

    list.forEach(item => {
        const d = parseLocalDate(item.date);
        if (d >= startOfWeek) {
            let dayIdx = d.getDay();
            let mapIdx = dayIdx === 0 ? 6 : dayIdx - 1;
            if (item.distance) {
                dataPoints[mapIdx] += parseFloat(item.distance);
            }
        }
    });


    if (window.myExerciseWeightChartLarge) window.myExerciseWeightChartLarge.destroy();

    window.myExerciseWeightChartLarge = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Distance (km)',
                data: dataPoints,
                borderColor: '#0984e3',
                backgroundColor: 'rgba(9, 132, 227, 0.1)',
                tension: 0.3,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#0984e3',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            return context.parsed.y.toFixed(2) + ' km';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { display: false },
                    ticks: {
                        display: true,
                        color: tickColor,
                        callback: function (value) { return value + 'km'; }
                    }
                },
                x: { grid: { display: false }, ticks: { color: tickColor } }
            }
        }
    });
}

function renderLargeWeightChart(canvas, list, isSearch = false) {
    const ctx = canvas.getContext('2d');
    const isDark = document.body.classList.contains('dark-mode');
    const tickColor = isDark ? '#9ca3af' : '#666';

    const range = window.currentWeightRange || 'week';
    const input = document.getElementById('weight-search-input');
    const currentTerm = input ? input.value.trim() : '';

    let labels = [];
    let datasets = [];

    const container = canvas.parentElement;
    let overlay = container.querySelector('.weight-nodata-overlay');

    if (isSearch) {
        // SEARCH MODE: Show history (Line Chart of actual records found)
        let dataPoints = [];
        let metaData = [];

        // Filter by range first
        let startDate;
        if (range === 'month') {
            startDate = new Date(); startDate.setDate(startDate.getDate() - 30); startDate.setHours(0, 0, 0, 0);
        } else if (range === 'all') {
            startDate = new Date(0);
        } else {
            startDate = getGlobalStartOfWeek();
        }

        const sortedList = list.filter(item => parseLocalDate(item.date) >= startDate)
            .sort((a, b) => parseLocalDate(a.date) - parseLocalDate(b.date));
        const recent = sortedList; // Use all filtered items, not just slice(-7)

        labels = recent.map(item => {
            const d = parseLocalDate(item.date);
            return `${d.getMonth() + 1}/${d.getDate()}`;
        });

        recent.forEach(item => {
            let val = 0;
            let reps = 0;
            const term = currentTerm.toLowerCase();
            const memoLower = (item.memo || '').toLowerCase();

            // 1. Search in Memo for specific term (Extract weight associated with the term)
            if (memoLower.includes(term)) {
                const escapedTerm = currentTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                // Regex: Term ... Number ... (Optional Reps)
                const regex = new RegExp(`${escapedTerm}[^\\d\\n]*?(\\d+(?:\\.\\d+)?)(?:\\s*(?:kg|lbs|lb|k)?\\s*[-x*]\\s*(\\d+))?`, 'gi');
                let match;
                while ((match = regex.exec(item.memo)) !== null) {
                    const w = parseFloat(match[1]);
                    const r = match[2] ? parseInt(match[2]) : 0;
                    if (w > val) {
                        val = w;
                        reps = r;
                    }
                }
            }

            // 2. Fallback to Activity Match or Weight Field (if not found in memo specific location)
            if (val === 0 && (item.activity || '').toLowerCase().includes(term)) {
                if (item.weight) {
                    val = parseFloat(item.weight);
                } else if (item.memo) {
                    // Parse max weight from memo generally
                    const regex = /(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)?\s*[-x*]\s*(\d+)/gi;
                    const matches = [...item.memo.matchAll(regex)];
                    if (matches.length > 0) {
                        matches.forEach(m => {
                            const w = parseFloat(m[1]);
                            if (w > val) {
                                val = w;
                                reps = parseInt(m[2]);
                            }
                        });
                    } else {
                        const wMatch = item.memo.match(/(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)/i);
                        if (wMatch) val = parseFloat(wMatch[1]);
                    }
                }
            }

            dataPoints.push(val || null);
            metaData.push({ exercise: item.memo || item.activity || 'Exercise', reps: reps });
        });

        const hasData = dataPoints.some(y => y !== null && y > 0);

        if (dataPoints.length === 0 || !hasData) {
            labels = ['No Data'];
            datasets = [{ data: [0] }];
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.className = 'weight-nodata-overlay';
                overlay.style.cssText = 'position:absolute; top:0; left:0; right:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(255,255,255,0.9); z-index:10; border-radius:16px; backdrop-filter:blur(2px); transition: opacity 0.3s;';
                if (isDark) overlay.style.background = 'rgba(31, 41, 55, 0.9)';
                container.appendChild(overlay);
            }
            const safeTerm = currentTerm.replace(/"/g, '&quot;');
            const jsTerm = currentTerm.replace(/'/g, "\\'");
            overlay.innerHTML = `
                <p style="color:var(--text-light); font-size:0.9rem; margin-bottom:12px; font-weight:500;">No records for "${safeTerm}"</p>
                <button onclick="openAddWeightRecord('${jsTerm}')" style="background:var(--secondary-accent); color:white; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-size:0.85rem; font-weight:600; box-shadow:0 4px 10px rgba(108, 92, 231, 0.3); transition: transform 0.2s;">
                    <i class="fa-solid fa-plus"></i> Add Record
                </button>
            `;
            overlay.style.display = 'flex';
        } else {
            if (overlay) overlay.style.display = 'none';
            const datasetLabel = currentTerm ? `${currentTerm} (kg)` : 'Max Weight (kg)';
            datasets.push({
                label: datasetLabel,
                data: dataPoints,
                borderColor: '#00b894',
                backgroundColor: 'rgba(0, 184, 148, 0.1)',
                tension: 0.3,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#00b894',
                pointBorderWidth: 2,
                spanGaps: true,
                metaData: metaData
            });

            const targets = JSON.parse(localStorage.getItem('exercise_targets') || '{}');
            const targetVal = targets[currentTerm.toLowerCase()];
            if (targetVal) {
                datasets.push({
                    label: 'Target',
                    data: new Array(labels.length).fill(targetVal),
                    borderColor: '#ff7675',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false,
                    order: 0
                });
            }
        }
    } else {
        // DEFAULT MODE: Overview
        let startDate;
        if (range === 'month') {
            startDate = new Date(); startDate.setDate(startDate.getDate() - 30); startDate.setHours(0, 0, 0, 0);
        } else if (range === 'all') {
            startDate = new Date(0);
        } else {
            startDate = getGlobalStartOfWeek();
        }

        const filteredLogs = list.filter(item => parseLocalDate(item.date) >= startDate)
            .sort((a, b) => parseLocalDate(a.date) - parseLocalDate(b.date));
        const exerciseData = {};

        const getExerciseNameFromMemo = (memo) => {
            if (!memo) return null;
            const lines = memo.split('\n').map(l => l.trim()).filter(Boolean);
            for (const line of lines) {
                if (!/\d/.test(line) && line.length < 30) {
                    return line;
                }
            }
            const match = memo.match(/^([^\d\n]+)/);
            if (match && match[1].trim()) {
                return match[1].trim();
            }
            return null;
        };

        // Setup Labels
        if (range === 'week') {
            labels = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
        } else {
            const uniqueDates = [...new Set(filteredLogs.map(i => i.date))];
            labels = uniqueDates.map(d => d.substring(5)); // MM-DD
            // Store full dates for mapping
        }

        filteredLogs.forEach(item => {
            let hasWeight = (item.weight && item.weight > 0) || (item.memo && /(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)?/i.test(item.memo));
            if (!hasWeight) return;

            const exerciseName = getExerciseNameFromMemo(item.memo) || item.activity;

            const d = parseLocalDate(item.date);
            let mapIdx = d.getDay() === 0 ? 6 : d.getDay() - 1;

            // For Month/All, find index in labels
            if (range !== 'week') {
                const dateStr = item.date.substring(5);
                mapIdx = labels.indexOf(dateStr);
            }

            let maxWeight = item.weight ? parseFloat(item.weight) : 0;
            let repsForMaxWeight = 0;
            if (!exerciseData[exerciseName]) {
                exerciseData[exerciseName] = { data: new Array(labels.length).fill(null), meta: new Array(labels.length).fill(null) };
            }

            let selectedWeight = item.weight ? parseFloat(item.weight) : 0;
            let selectedReps = 0;

            if (item.memo) {
                const regex = /(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)?\s*[-x*]\s*(\d+)/gi;
                const matches = [...item.memo.matchAll(regex)];
                if (matches.length > 0) {
                    matches.forEach(m => {
                        const w = parseFloat(m[1]);
                        if (w > selectedWeight) {
                            selectedWeight = w;
                            selectedReps = parseInt(m[2]);
                        }
                    });
                } else {
                    const weightOnlyRegex = /(\d+(?:\.\d+)?)\s*(?:kg|lbs|lb|k)/gi;
                    const weightMatches = [...item.memo.matchAll(weightOnlyRegex)];
                    weightMatches.forEach(m => {
                        const w = parseFloat(m[1]);
                        if (w > selectedWeight) selectedWeight = w;
                    });
                }
            }

            if (selectedWeight > 0 && mapIdx !== -1) {
                const current = exerciseData[exerciseName].data[mapIdx] || 0;
                if (selectedWeight > current) {
                    exerciseData[exerciseName].data[mapIdx] = selectedWeight;
                    exerciseData[exerciseName].meta[mapIdx] = { exercise: item.memo || item.activity, reps: selectedReps };
                }
            }
        });

        const baseColors = ['#00b894', '#0984e3', '#6c5ce7', '#ff7675', '#fdcb6e', '#e17055', '#a29bfe', '#00cec9'];
        let colorIndex = 0;

        // If range is All/Month, maybe limit to top 5 exercises to avoid clutter?
        // For now, show all found in range.
        datasets = Object.entries(exerciseData).slice(0, range === 'week' ? 20 : 5).map(([name, d]) => {
            const color = baseColors[colorIndex % baseColors.length];
            colorIndex++;
            return {
                label: name,
                data: d.data,
                metaData: d.meta,
                borderColor: color,
                backgroundColor: `${color}1A`,
                tension: 0.3,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#fff',
                pointBorderColor: color,
                pointBorderWidth: 2,
                spanGaps: true,
            };
        });

        if (datasets.length === 0) {
            labels = ['No Data'];
            datasets = [{ data: [0] }];
            if (!overlay) {
                overlay = document.createElement('div');
                overlay.className = 'weight-nodata-overlay';
                overlay.style.cssText = 'position:absolute; top:0; left:0; right:0; bottom:0; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(255,255,255,0.9); z-index:10; border-radius:16px; backdrop-filter:blur(2px); transition: opacity 0.3s;';
                if (isDark) overlay.style.background = 'rgba(31, 41, 55, 0.9)';
                container.appendChild(overlay);
            }
            overlay.innerHTML = `
                <p style="color:var(--text-light); font-size:0.9rem; margin-bottom:12px; font-weight:500;">No weight recorded this week.</p>
                <button onclick="openModal('exercise')" style="background:var(--secondary-accent); color:white; border:none; padding:8px 16px; border-radius:8px; cursor:pointer; font-size:0.85rem; font-weight:600; box-shadow:0 4px 10px rgba(108, 92, 231, 0.3); transition: transform 0.2s;">
                    <i class="fa-solid fa-plus"></i> Add Record
                </button>
            `;
            overlay.style.display = 'flex';
        } else {
            if (overlay) overlay.style.display = 'none';
        }
    }

    if (window.myExerciseWeightChartLarge) window.myExerciseWeightChartLarge.destroy();

    // Calculate Y-Axis Min (Lowest weight - 5kg buffer)
    const allValues = datasets.flatMap(d => d.data).filter(v => typeof v === 'number' && v > 0);
    const minVal = allValues.length > 0 ? Math.min(...allValues) : 0;
    const yAxisMin = minVal > 0 ? Math.max(0, minVal - 5) : 0;

    window.myExerciseWeightChartLarge = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { // Show legend if there are multiple lines or if searching
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function (context) {
                            const val = context.parsed.y;
                            // Access metadata from dataset
                            const meta = context.dataset.metaData && context.dataset.metaData[context.dataIndex];

                            if (meta) {
                                const exName = meta.exercise || '';
                                const reps = meta.reps;
                                let label = `${exName}: ${val}kg`;
                                if (reps) label += ` x ${reps}`;
                                return label;
                            }
                            return (context.dataset.label || '') + ': ' + val + 'kg';
                        }
                    }
                }
            },
            onHover: (event, chartElement, chart) => {
                if (isSearch && currentTerm) {
                    const targets = JSON.parse(localStorage.getItem('exercise_targets') || '{}');
                    const targetVal = targets[currentTerm.toLowerCase()];
                    if (targetVal) {
                        const yAxis = chart.scales.y;
                        const targetPixel = yAxis.getPixelForValue(targetVal);
                        if (Math.abs(event.y - targetPixel) <= 10) {
                            event.native.target.style.cursor = 'pointer';
                        } else {
                            event.native.target.style.cursor = 'default';
                        }
                    }
                }
            },
            onClick: (event, elements, chart) => {
                if (isSearch && currentTerm) {
                    const targets = JSON.parse(localStorage.getItem('exercise_targets') || '{}');
                    const targetVal = targets[currentTerm.toLowerCase()];

                    if (targetVal) {
                        const yAxis = chart.scales.y;
                        const targetPixel = yAxis.getPixelForValue(targetVal);

                        if (Math.abs(event.y - targetPixel) <= 10) {
                            window.setWeightTarget();
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    min: yAxisMin,
                    grid: { display: false },
                    ticks: {
                        display: true,
                        color: tickColor,
                        callback: function (value) { return value + 'kg'; }
                    }
                },
                x: { grid: { display: false }, ticks: { color: tickColor } }
            }
        }
    });
}

window.setWeightRange = (range) => {
    window.currentWeightRange = range;
    // Update UI styles manually to avoid full re-render
    const controls = document.getElementById('weight-range-controls');
    if (controls) {
        const btns = controls.querySelectorAll('button');
        btns.forEach(btn => {
            const isTarget = btn.textContent.toLowerCase().includes(range === 'week' ? '1w' : (range === 'month' ? '1m' : 'all'));
            if (isTarget) {
                btn.style.background = 'white';
                btn.style.color = '#2d3436';
                btn.style.boxShadow = '0 1px 2px rgba(0,0,0,0.1)';
            } else {
                btn.style.background = 'transparent';
                btn.style.color = '#aaa';
                btn.style.boxShadow = 'none';
            }
        });
    }
    window.filterWeightTrend(document.getElementById('weight-search-input')?.value || '');
};

window.toggleExerciseStatsRange = () => {
    const ranges = ['week', 'month', 'all'];
    const current = window.currentExerciseStatsRange || 'week';
    const next = ranges[(ranges.indexOf(current) + 1) % ranges.length];
    window.currentExerciseStatsRange = next;
    if (ViewRender.exercise) ViewRender.exercise();
};

// ...

window.openAddWeightRecord = (term) => {
    openModal('exercise');
    setTimeout(() => {
        const memo = document.querySelector('textarea[name="memo"]');
        if (memo) memo.value = term;

        // Try to set activity if matches
        const actSelect = document.querySelector('select[name="activity"]');
        if (actSelect) {
            for (let opt of actSelect.options) {
                if (opt.value.toLowerCase() === term.toLowerCase()) {
                    actSelect.value = opt.value;
                    break;
                }
            }
            if (actSelect.value !== term && term.toLowerCase().includes('bench')) actSelect.value = 'Gym';
        }
    }, 50);
};

// ...

window.openEditExercise = (id) => {
    // Re-use openModal('exercise') but populate data and change Save button behavior
    // For simplicity, we can set a global 'editingId' or pass it.
    // Let's modify available global openModal execution flow or create a new context 'edit_exercise'

    const item = DataManager.get('exercise').find(i => i.id == id);
    if (!item) return;

    openModal('exercise'); // Open standard modal

    // Override Title and values
    document.getElementById('modal-title').textContent = 'Edit Activity';

    // Fill values
    const rtInput = document.querySelector('input[name="routineTitle"]');
    if (rtInput) rtInput.value = item.routineTitle || '';
    document.querySelector('select[name="activity"]').value = item.activity;
    document.querySelector('input[name="duration"]').value = item.duration;
    document.querySelector('input[name="date"]').value = item.date;
    const weightInput = document.querySelector('input[name="weight"]');
    if (weightInput) weightInput.value = item.weight || '';
    document.querySelector('textarea[name="memo"]').value = item.memo || '';

    // Change "Save" button to Update
    // We need to attach the ID to the form so handleSave knows to update
    modalForm.dataset.editId = id;

    // Add Delete button if not exists
    let delBtn = document.getElementById('btn-delete-ex');
    if (!delBtn) {
        delBtn = document.createElement('button');
        delBtn.id = 'btn-delete-ex';
        delBtn.textContent = 'Delete';
        delBtn.style.cssText = "background:#ff7675; color:white; border:none; padding:10px 20px; border-radius:12px; cursor:pointer; margin-right:10px;";
        // Insert before Save button (which is in footer, usually handled by modal structure)
        // Our modal structure is generic. The Save button is outside valid-body... 
        // Actually in index.html, the footer has the Cancel/Save. 
        // We can inject the delete button into the modal body at the bottom.

        const modalBody = document.getElementById('modal-body');
        const btnRow = document.createElement('div');
        btnRow.style.marginTop = '20px';
        btnRow.appendChild(delBtn);
        modalBody.appendChild(btnRow);
    }

    // ALWAYS update the onclick handler to the current ID
    delBtn.onclick = () => {
        if (confirm('Delete this record?')) {
            deleteItem('exercise', id);
            closeModal();
        }
    };
};

window.openMonthlyFinanceModal = (monthKey, filterType = 'all') => {
    const [year, month] = monthKey.split('-');
    const dateObj = new Date(year, month - 1);
    const monthName = dateObj.toLocaleString('default', { month: 'long', year: 'numeric' });

    const fullList = DataManager.get('finance').filter(item => {
        const d = parseLocalDate(item.date);
        return d.getFullYear() === parseInt(year) && (d.getMonth() + 1) === parseInt(month);
    });

    fullList.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Calculate totals
    const income = fullList.filter(i => i.type === 'income').reduce((a, b) => a + parseInt(b.amount), 0);
    const expense = fullList.filter(i => i.type !== 'income').reduce((a, b) => a + parseInt(b.amount), 0);
    const balance = income - expense;

    // Filter for display list
    let displayList = fullList;
    if (filterType === 'income') displayList = fullList.filter(i => i.type === 'income');
    if (filterType === 'expense') displayList = fullList.filter(i => i.type !== 'income');

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = `${monthName} Details`;

    // Helper for tab styles
    const getTabStyle = (type) => {
        const isActive = filterType === type;
        const base = "flex:1; padding:8px; border:none; border-radius:8px; cursor:pointer; font-weight:600; font-size:0.9rem; transition:all 0.2s;";
        if (isActive) return base + " background:var(--secondary-accent); color:white; box-shadow:0 2px 5px rgba(0,0,0,0.1);";
        return base + " background:#f1f2f6; color:#636e72;";
    };

    let html = `
        <div class="fin-monthly-summary-row" style="display:flex; gap:10px; margin-bottom:20px;">
             <div style="flex:1; background:#f8f9fa; padding:15px; border-radius:12px; text-align:center;">
                <div style="font-size:0.75rem; color:#b2bec3; font-weight:600; text-transform:uppercase;">Balance</div>
                <div style="font-size:1.1rem; font-weight:800; color:${balance >= 0 ? '#2d3436' : '#d63031'};">₩${balance.toLocaleString()}</div>
            </div>
            <div style="flex:1; background:#e6fffa; padding:15px; border-radius:12px; text-align:center;">
                <div style="font-size:0.75rem; color:#00b894; font-weight:600; text-transform:uppercase;">Income</div>
                <div style="font-size:1.1rem; font-weight:800; color:#2d3436;">+${income.toLocaleString()}</div>
            </div>
            <div style="flex:1; background:#fff5f5; padding:15px; border-radius:12px; text-align:center;">
                <div style="font-size:0.75rem; color:#d63031; font-weight:600; text-transform:uppercase;">Expense</div>
                <div style="font-size:1.1rem; font-weight:800; color:#2d3436;">-${expense.toLocaleString()}</div>
            </div>
        </div>
        
        <!-- TABS -->
        <div style="display:flex; gap:10px; margin-bottom:15px; background:white; padding-bottom:5px; position:sticky; top:0; z-index:5;">
            <button onclick="openMonthlyFinanceModal('${monthKey}', 'all')" style="${getTabStyle('all')}">All</button>
            <button onclick="openMonthlyFinanceModal('${monthKey}', 'income')" style="${getTabStyle('income')}">Income</button>
            <button onclick="openMonthlyFinanceModal('${monthKey}', 'expense')" style="${getTabStyle('expense')}">Expense</button>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; max-height:45vh; overflow-y:auto; padding-right:5px;">`;

    if (displayList.length === 0) {
        html += `<p style="text-align:center; color:#aaa; padding:20px;">No records found.</p>`;
    } else {
        displayList.forEach(item => {
            const isIncome = item.type === 'income';
            html += `
                <div style="padding:15px; background:#f8f9fa; border-radius:12px; display:flex; justify-content:space-between; align-items:center; border-left: 4px solid ${isIncome ? '#2ecc71' : '#e74c3c'}; box-shadow: 0 2px 5px rgba(0,0,0,0.02);">
                    <div>
                        <div style="font-weight:bold; color:var(--text-dark); font-size:0.95rem;">${item.desc || item.category}</div>
                        <div style="font-size:0.8rem; color:#7f8c8d; margin-top:2px;">${item.date} • ${item.category}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-weight:bold; color:${isIncome ? '#27ae60' : '#c0392b'}; font-size:1rem;">
                            ${isIncome ? '+' : '-'}${parseInt(item.amount).toLocaleString()}
                        </div>
                        <button onclick="deleteItem('finance', ${item.id}); closeModal(); setTimeout(() => window.openMonthlyFinanceModal('${monthKey}', '${filterType}'), 100);" style="border:none; background:none; color:#ff7675; cursor:pointer; font-size:0.8rem; margin-top:4px; opacity:0.7;"><i class="fa-solid fa-trash"></i></button>
                    </div>
                </div>
            `;
        });
    }
    html += `</div>`;

    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    if (!closeBtn._originalOnClick) closeBtn._originalOnClick = closeBtn.onclick;

    closeBtn.onclick = () => {
        closeModal();
        document.querySelector('.modal-footer').style.display = 'flex';
        if (closeBtn._originalOnClick) closeBtn.onclick = closeBtn._originalOnClick;
    };
};

window.openFinanceDateMenu = (dateStr) => {
    const list = window.getFilteredData('finance').filter(f => f.date === dateStr);

    // Calculate totals
    const income = list.filter(i => i.type === 'income').reduce((a, b) => a + parseInt(b.amount), 0);
    const expense = list.filter(i => i.type !== 'income').reduce((a, b) => a + parseInt(b.amount), 0);

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = `Finance: ${dateStr}`;

    let html = `
        <div style="display:flex; gap:15px; margin-bottom:20px;">
            <div style="flex:1; background:#e6fffa; padding:15px; border-radius:12px; text-align:center;">
                <div style="font-size:0.8rem; color:#00b894; font-weight:600;">Income</div>
                <div style="font-size:1.1rem; font-weight:800; color:#2d3436;">+${income.toLocaleString()}</div>
            </div>
            <div style="flex:1; background:#fff5f5; padding:15px; border-radius:12px; text-align:center;">
                <div style="font-size:0.8rem; color:#d63031; font-weight:600;">Expense</div>
                <div style="font-size:1.1rem; font-weight:800; color:#2d3436;">-${expense.toLocaleString()}</div>
            </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px; max-height:50vh; overflow-y:auto; padding-right:5px;">
    `;

    if (list.length === 0) {
        html += `<p style="text-align:center; color:#b2bec3; padding:20px;">No transactions recorded.</p>`;
    } else {
        list.forEach(item => {
            const isIncome = item.type === 'income';
            html += `
                <div style="padding:12px; background:#f8f9fa; border-radius:12px; display:flex; justify-content:space-between; align-items:center; border-left: 4px solid ${isIncome ? '#00b894' : '#d63031'};">
                    <div>
                        <div style="font-weight:600; color:#2d3436;">${item.desc || item.category}</div>
                        <div style="font-size:0.8rem; color:#636e72;">${item.category}</div>
                    </div>
                    <div style="text-align:right;">
                        <div style="font-weight:700; color:${isIncome ? '#00b894' : '#d63031'};">
                            ${isIncome ? '+' : '-'}${parseInt(item.amount).toLocaleString()}
                        </div>
                        <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:2px;">
                            <button onclick="openModal('finance', ${item.id})" style="border:none; background:none; color:#74b9ff; cursor:pointer; font-size:0.8rem;"><i class="fa-solid fa-pen"></i></button>
                            <button onclick="deleteItem('finance', ${item.id}); closeModal(); setTimeout(() => openFinanceDateMenu('${dateStr}'), 100);" style="border:none; background:none; color:#ff7675; cursor:pointer; font-size:0.8rem;"><i class="fa-solid fa-trash"></i></button>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    html += `</div>
        <div style="margin-top:20px; padding-top:15px; border-top:1px solid #eee;">
            <button class="btn-primary" style="width:100%;" onclick="openModal('finance'); document.querySelector('input[name=\\'date\\']').value='${dateStr}';">
                + Add Transaction
            </button>
        </div>
    `;

    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    const oldClose = closeBtn.onclick;
    closeBtn.onclick = () => {
        window.closeModal();
        document.querySelector('.modal-footer').style.display = 'flex';
        closeBtn.onclick = oldClose;
    };
};

// --- FUN FEATURES: MOOD PIXELS & TIME TRAVEL ---
window.openRandomMemory = async () => {
    const list = DataManager.get('diary');
    if (list.length === 0) {
        alert("No memories yet! Write your first diary entry.");
        return;
    }
    // Add a fun loading effect or just open immediately
    const randomItem = list[Math.floor(Math.random() * list.length)];
    await viewDiaryEntry(randomItem.id);
    window.sendNotification("✨ Time Travel", "Rediscovering a memory from " + randomItem.date);
};

window.openMoodPixelModal = () => {
    const year = new Date().getFullYear();
    const list = DataManager.get('diary');
    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = `${year} in Pixels`;

    // Mood Colors Mapping
    const colors = {
        'Happy': '#fdcb6e',   // Yellow/Orange
        'Neutral': '#b2bec3', // Grey
        'Sad': '#74b9ff',     // Blue
        'Angry': '#ff7675'    // Red
    };

    // Legend HTML
    let html = `
        <div style="display:flex; justify-content:center; gap:15px; margin-bottom:20px; flex-wrap:wrap; background:#f8f9fa; padding:10px; border-radius:12px;">
            ${Object.entries(colors).map(([mood, color]) => `
                <div style="display:flex; align-items:center; gap:6px; font-size:0.8rem; font-weight:600; color:#636e72;">
                    <div style="width:12px; height:12px; background:${color}; border-radius:3px;"></div> ${mood}
                </div>
            `).join('')}
        </div>
        <div style="display:flex; gap:4px; overflow-x:auto; padding-bottom:10px; justify-content: space-between;">
    `;

    const months = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

    // Generate Columns (Months)
    for (let m = 0; m < 12; m++) {
        html += `<div style="display:flex; flex-direction:column; gap:3px; flex:1; min-width:20px;">`;
        // Month Label
        html += `<div style="text-align:center; font-weight:bold; font-size:0.75rem; color:#b2bec3; margin-bottom:4px;">${months[m]}</div>`;

        const daysInMonth = new Date(year, m + 1, 0).getDate();

        for (let d = 1; d <= 31; d++) {
            if (d > daysInMonth) {
                html += `<div style="aspect-ratio:1; background:transparent;"></div>`;
                continue;
            }

            const dateStr = `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const entry = list.find(i => i.date === dateStr);
            let bg = '#f1f2f6'; // Default empty

            if (entry) {
                if (entry.mood.includes('Happy')) bg = colors['Happy'];
                else if (entry.mood.includes('Neutral')) bg = colors['Neutral'];
                else if (entry.mood.includes('Sad')) bg = colors['Sad'];
                else if (entry.mood.includes('Angry')) bg = colors['Angry'];
            }

            html += `<div title="${dateStr}${entry ? ': ' + entry.mood : ''}" style="aspect-ratio:1; background:${bg}; border-radius:3px; cursor:pointer; transition:transform 0.1s;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'" onclick="${entry ? `viewDiaryEntry(${entry.id})` : ''}"></div>`;
        }
        html += `</div>`;
    }
    html += `</div>`;

    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    // Fix close button behavior to restore footer
    const closeBtn = document.querySelector('.close-btn');
    const oldClose = closeBtn.onclick;
    closeBtn.onclick = () => {
        window.closeModal();
        document.querySelector('.modal-footer').style.display = 'flex';
        closeBtn.onclick = oldClose;
    };
};

window.setMonthlyBudget = () => {
    const current = localStorage.getItem('finance_monthly_budget') || '';
    const val = prompt("Enter your monthly budget limit (₩):", current);
    if (val !== null) {
        const num = parseInt(val.replace(/[^0-9]/g, ''));
        if (!isNaN(num)) {
            localStorage.setItem('finance_monthly_budget', num);
            if (Render.finance) Render.finance();
        }
    }
};

// --- DATE MENU MODAL ---
function openDateMenu(dateStr) {
    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');

    // Filter items for this date
    const dayEvents = window.getFilteredData('events').filter(e => {
        const start = e.startDate || e.date;
        const end = e.endDate || e.date;
        return dateStr >= start && dateStr <= end;
    });
    const dayDiary = window.getFilteredData('diary').filter(d => d.date === dateStr);
    const dayFinance = window.getFilteredData('finance').filter(f => f.date === dateStr);
    const dayExercise = window.getFilteredData('exercise').filter(e => e.date === dateStr);

    const title = document.getElementById('modal-title');
    title.textContent = `Date: ${dateStr}`;

    let html = '<div style="display:flex; flex-direction:column; gap:15px; margin-bottom:20px; max-height:50vh; overflow-y:auto; padding-right:5px;">';

    // List existing items
    if (dayEvents.length === 0 && dayDiary.length === 0 && dayFinance.length === 0 && dayExercise.length === 0) {
        html += '<p style="color:#aaa; text-align:center;">No records for this day.</p>';
    } else {
        dayEvents.forEach(e => {
            html += `<div onclick="openModal('events', ${e.id})" style="padding:10px; background:#f5f6fa; border-radius:10px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
                <span><i class="fa-solid fa-cake-candles" style="color:var(--secondary-accent); margin-right:8px;"></i>${e.title}</span>
                <button onclick="event.stopPropagation(); if(deleteItem('events', ${e.id})){ closeModal(); openDateMenu('${dateStr}'); }" style="border:none; cursor:pointer; color:#e74c3c;"><i class="fa-solid fa-trash"></i></button>
            </div>`;
        });
        dayDiary.forEach(d => {
            html += `<div onclick="viewDiaryEntry(${d.id})" style="padding:10px; background:#f5f6fa; border-radius:10px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
                <span><i class="fa-solid fa-book" style="color:#2ecc71; margin-right:8px;"></i>${d.title}</span>
                <button onclick="event.stopPropagation(); if(deleteItem('diary', ${d.id})){ closeModal(); openDateMenu('${dateStr}'); }" style="border:none; cursor:pointer; color:#e74c3c;"><i class="fa-solid fa-trash"></i></button>
            </div>`;
        });
        dayFinance.forEach(f => {
            html += `<div onclick="openModal('finance', ${f.id})" style="padding:10px; background:#f5f6fa; border-radius:10px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
                <span><i class="fa-solid fa-coins" style="color:#fdcb6e; margin-right:8px;"></i>${f.desc} (${f.type === 'income' ? '+' : '-'}${f.amount})</span>
                <button onclick="event.stopPropagation(); if(deleteItem('finance', ${f.id})){ closeModal(); openDateMenu('${dateStr}'); }" style="border:none; cursor:pointer; color:#e74c3c;"><i class="fa-solid fa-trash"></i></button>
            </div>`;
        });
        dayExercise.forEach(e => {
            const term = window.currentSearchTerm ? window.currentSearchTerm.toLowerCase() : '';
            let mainText = e.activity;
            let subText = e.memo;

            if (term && e.memo && e.memo.toLowerCase().includes(term)) {
                const parts = e.memo.split(/[\n,;]+/);
                const matches = parts.filter(p => p.toLowerCase().includes(term));
                if (matches.length > 0) mainText = matches.map(m => m.trim()).join(', ');
                else mainText = e.memo;
                subText = '';
            }

            html += `<div onclick="openEditExercise(${e.id})" style="padding:10px; background:#f5f6fa; border-radius:10px; display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
                <div style="display:flex; flex-direction:column;"><span style="font-weight:600;"><i class="fa-solid fa-dumbbell" style="color:#a29bfe; margin-right:8px;"></i>${mainText} (${e.duration}m)</span>${subText ? `<span style="font-size:0.8rem; color:#636e72; margin-left:24px;">${subText}</span>` : ''}</div>
                <button onclick="event.stopPropagation(); if(deleteItem('exercise', ${e.id})){ closeModal(); openDateMenu('${dateStr}'); }" style="border:none; cursor:pointer; color:#e74c3c;"><i class="fa-solid fa-trash"></i></button>
            </div>`;
        });
    }
    html += '</div>';

    // Buttons to add new
    html += `
    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px; padding-top:20px; border-top:1px solid #eee;">
            <button class="btn-primary" style="background:var(--secondary-accent); color:white;" onclick="openModal('events'); document.querySelector('input[name=\\'startDate\\']').value='${dateStr}'; document.querySelector('input[name=\\'endDate\\']').value='${dateStr}';">
                + Add Event
            </button>
            <button class="btn-primary" style="background:#2ecc71; color:white;" onclick="window.viewDiaryEntry(null, 0, null, true); document.querySelector('input[name=\\'date\\']').value='${dateStr}';">
                + Write Diary
            </button>
        </div>
    `;

    document.getElementById('modal-body').innerHTML = html;

    // Hide default Save/Cancel footer since we handle actions inside
    document.querySelector('.modal-footer').style.display = 'none';

    // Fix Close button to restore footer
    document.querySelector('.close-btn').onclick = () => {
        closeModal();
        document.querySelector('.modal-footer').style.display = 'flex'; // Restore
    };
}

window.toggleDarkMode = () => {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');

    // Re-render active view to update charts
    const active = document.querySelector('.view-section.active');
    if (active) {
        const view = active.id.replace('view-', '');
        if (Render[view]) Render[view]();
    }

    // Update Companion Color based on mode
    if (window.renderWanderingCompanion) window.renderWanderingCompanion();
    if (window.moveWanderingCompanion) window.moveWanderingCompanion();
    if (Render.todo) Render.todo();
};

window.changeFontSize = (val) => {
    document.documentElement.style.fontSize = val + 'px';
    localStorage.setItem('app_font_size', val);
    const display = document.getElementById('font-size-display');
    if (display) display.textContent = val + 'px';
};

window.backupData = async () => {
    const data = {
        events: DataManager.get('events'),
        diary: DataManager.get('diary'),
        finance: DataManager.get('finance'),
        todo: DataManager.get('todo'),
        exercise: DataManager.get('exercise'),
        exercise_templates: JSON.parse(localStorage.getItem('exercise_templates') || '[]'),
        theme: localStorage.getItem('theme') || 'light',
        // Settings & RPG Data (Added for full restore)
        cat_color: localStorage.getItem('cat_color'),
        companion_idx: localStorage.getItem('companion_idx'),
        rpg_level_cat: localStorage.getItem('rpg_level_cat'),
        rpg_xp_cat: localStorage.getItem('rpg_xp_cat'),
        daily_briefing_time: localStorage.getItem('daily_briefing_time'),
        daily_briefing_categories: localStorage.getItem('daily_briefing_categories'),
        finance_monthly_budget: localStorage.getItem('finance_monthly_budget'),
        exercise_targets: localStorage.getItem('exercise_targets'),
        dash_habits_data: localStorage.getItem('dash_habits_data'),
        dash_goal_data: localStorage.getItem('dash_goal_data')
    };

    const date = new Date().toISOString().split('T')[0];
    let fileName = prompt("Enter backup filename:", `diary_backup_${date}`);
    if (fileName === null) return;
    if (!fileName.trim()) fileName = `diary_backup_${date}`;
    if (!fileName.toLowerCase().endsWith('.json')) fileName += '.json';

    const jsonStr = JSON.stringify(data, null, 2);

    // 1. Try Web Share API (Mobile/Tablet: Save to Drive, Files, etc.)
    try {
        const file = new File([jsonStr], fileName, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: 'Diary Backup',
                text: `Backup created on ${date}`
            });
            return; // Stop if share was successful
        }
    } catch (e) {
        console.log("Share API skipped or cancelled, falling back to download.", e);
    }

    // 2. Fallback: Direct Download (Desktop)
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", url);
    downloadAnchorNode.setAttribute("download", fileName);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();

    // Cleanup
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};

window.restoreData = (input) => {
    const file = input.files[0];
    if (!file) return;

    if (!confirm(`Restore data from "${file.name}"? Current data will be overwritten.`)) {
        input.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);

            // Core Data
            if (data.events) DataManager.set('events', data.events);
            if (data.diary) DataManager.set('diary', data.diary);
            if (data.finance) DataManager.set('finance', data.finance);
            if (data.todo) DataManager.set('todo', data.todo);
            if (data.exercise) DataManager.set('exercise', data.exercise);

            // Settings & Configs
            if (data.exercise_templates) localStorage.setItem('exercise_templates', JSON.stringify(data.exercise_templates));
            if (data.theme) localStorage.setItem('theme', data.theme);

            // Restore RPG & Dashboard Data
            if (data.cat_color) localStorage.setItem('cat_color', data.cat_color);
            if (data.companion_idx) localStorage.setItem('companion_idx', data.companion_idx);
            if (data.rpg_level_cat) localStorage.setItem('rpg_level_cat', data.rpg_level_cat);
            if (data.rpg_xp_cat) localStorage.setItem('rpg_xp_cat', data.rpg_xp_cat);

            if (data.daily_briefing_time) localStorage.setItem('daily_briefing_time', data.daily_briefing_time);
            if (data.daily_briefing_categories) localStorage.setItem('daily_briefing_categories', data.daily_briefing_categories);
            if (data.finance_monthly_budget) localStorage.setItem('finance_monthly_budget', data.finance_monthly_budget);
            if (data.exercise_targets) localStorage.setItem('exercise_targets', data.exercise_targets);
            if (data.dash_habits_data) localStorage.setItem('dash_habits_data', data.dash_habits_data);
            if (data.dash_goal_data) localStorage.setItem('dash_goal_data', data.dash_goal_data);

            alert('Data restored successfully!');
            location.reload();
        } catch (err) {
            alert('Error parsing backup file.');
            console.error(err);
        }
    };
    reader.readAsText(file);
    input.value = '';
};

// --- FIREBASE CLOUD SYNC ---
// TODO: Replace with your own Firebase Project Config
const firebaseConfig = {
    apiKey: "AIzaSyCrgjMfYIjvGzLEBz3AhLTC1S0idlTDhKk",
    authDomain: "my-diary-app-40687.firebaseapp.com",
    projectId: "my-diary-app-40687",
    storageBucket: "my-diary-app-40687.firebasestorage.app",
    messagingSenderId: "118707095052",
    appId: "1:118707095052:web:2ddc5b6363315df8bd5029",
    measurementId: "G-X0E5BH5F6S"
};

window.CloudSync = {
    user: null,
    db: null,
    pushTimer: {},

    init: () => {
        // Check if config is valid (simple check)
        const isConfigured = firebaseConfig.apiKey && firebaseConfig.apiKey !== "YOUR_API_KEY";

        if (typeof firebase !== 'undefined' && !firebase.apps.length && isConfigured) {
            try {
                firebase.initializeApp(firebaseConfig);
                window.CloudSync.db = firebase.firestore();

                // Explicitly set persistence to LOCAL (survives browser restarts)
                firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL)
                    .then(() => {
                        firebase.auth().onAuthStateChanged((user) => {
                            window.CloudSync.user = user;
                            window.updateAuthUI(user);
                            if (user) {
                                window.CloudSync.pullAll(); // Login -> Sync Down
                            }
                        });
                    })
                    .catch((error) => {
                        console.error("Firebase persistence failed:", error);
                    });
                console.log("Firebase initialized");
            } catch (e) {
                console.error("Firebase init failed:", e);
            }
        } else if (!isConfigured) {
            console.log("Firebase config missing/placeholder. Cloud sync disabled.");
            // Update UI to show it's disabled or needs config
            const menuText = document.getElementById('auth-menu-text');
            if (menuText) menuText.textContent = "Sync Disabled (Config)";
        }
    },

    push: (key, data) => {
        if (!window.CloudSync.user || !window.CloudSync.db) return;

        const uid = window.CloudSync.user.uid;

        // Debounce: Wait 2 seconds of inactivity before pushing
        if (window.CloudSync.pushTimer[key]) clearTimeout(window.CloudSync.pushTimer[key]);

        window.CloudSync.pushTimer[key] = setTimeout(async () => {
            try {
                const stringified = JSON.stringify(data);
                const size = stringified.length;
                const CHUNK_SIZE = 800000; // Safe limit below 1MB

                if (size > CHUNK_SIZE) {
                    console.log(`Data for ${key} is large (${(size / 1024).toFixed(1)}KB), splitting into chunks...`);
                    const chunkCount = Math.ceil(size / CHUNK_SIZE);
                    const chunkPromises = [];

                    for (let i = 0; i < chunkCount; i++) {
                        const chunk = stringified.substring(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
                        chunkPromises.push(
                            window.CloudSync.db.collection('users').doc(uid).collection('backup').doc(`${key}_chunk_${i}`).set({
                                data: chunk,
                                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                            })
                        );
                    }

                    await Promise.all(chunkPromises);
                    await window.CloudSync.db.collection('users').doc(uid).collection('backup').doc(key).set({
                        isChunked: true,
                        chunkCount: chunkCount,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    console.log(`Synced ${key} in ${chunkCount} chunks.`);
                } else {
                    await window.CloudSync.db.collection('users').doc(uid).collection('backup').doc(key).set({
                        isChunked: false,
                        data: stringified,
                        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                    });
                    console.log(`Synced ${key} to cloud (${(size / 1024).toFixed(1)}KB)`);
                }
            } catch (err) {
                console.error(`Sync Error for ${key}:`, err);
                window.sendNotification("❌ Sync Error", `Failed to save ${key} to cloud.`);
            }
        }, 2000);
    },

    pullAll: () => {
        if (!window.CloudSync.user || !window.CloudSync.db) return;
        const uid = window.CloudSync.user.uid;
        const keys = ['diary', 'events', 'todo', 'finance', 'exercise', 'exercise_templates', 'theme', 'cat_color', 'rpg_level_cat', 'rpg_xp_cat', 'daily_briefing_time', 'daily_briefing_categories', 'finance_monthly_budget', 'exercise_targets', 'dash_habits_data', 'dash_goal_data'];

        window.sendNotification("🔄 Syncing...", "Downloading data from cloud...");

        let promises = keys.map(async (key) => {
            try {
                const doc = await window.CloudSync.db.collection('users').doc(uid).collection('backup').doc(key).get();
                if (doc.exists) {
                    const docData = doc.data() || {};
                    let combinedData = '';

                    if (docData.isChunked) {
                        const count = docData.chunkCount || 0;
                        const chunkPromises = [];
                        for (let i = 0; i < count; i++) {
                            chunkPromises.push(window.CloudSync.db.collection('users').doc(uid).collection('backup').doc(`${key}_chunk_${i}`).get());
                        }
                        const chunkDocs = await Promise.all(chunkPromises);
                        combinedData = chunkDocs.map(c => (c.data() || {}).data || '').join('');
                    } else {
                        combinedData = docData.data || '';
                    }

                    if (combinedData) {
                        try {
                            const cloudData = JSON.parse(combinedData);
                            const localRaw = localStorage.getItem(key);

                            // MERGE STRATEGY: Union Local + Cloud (Preserve Offline Data)
                            if (Array.isArray(cloudData)) {
                                const localData = localRaw ? JSON.parse(localRaw) : [];
                                if (Array.isArray(localData)) {
                                    // 1. Keep all Local Data (Preserves offline writes)
                                    // 2. Add any Cloud Data that are NOT in Local
                                    const localIds = new Set(localData.map(i => i.id || JSON.stringify(i)));
                                    const missingFromLocal = cloudData.filter(i => !localIds.has(i.id || JSON.stringify(i)));

                                    // Combine: Local First + Missing Cloud Items
                                    const merged = [...localData, ...missingFromLocal];

                                    // 3. Smart Sort (Descending Date) to maintain UI consistency
                                    const getDate = (item) => item.date || item.startDate || item.dueDate || item.createdAt || '';
                                    merged.sort((a, b) => {
                                        const dA = getDate(a);
                                        const dB = getDate(b);
                                        if (dA > dB) return -1;
                                        if (dA < dB) return 1;
                                        return 0;
                                    });

                                    localStorage.setItem(key, JSON.stringify(merged));
                                    console.log(`Synced & Merged ${key}: ${merged.length} items.`);
                                } else {
                                    localStorage.setItem(key, combinedData);
                                }
                            } else {
                                // Non-array (Settings, etc.), Cloud takes precedence for now
                                localStorage.setItem(key, combinedData);
                            }
                        } catch (e) {
                            console.warn(`Invalid JSON for ${key} or Merge Error:`, e);
                        }
                    }
                }
            } catch (err) {
                console.error(`Error pulling ${key}:`, err);
            }
        });

        Promise.all(promises).then(() => {
            window.sendNotification("✅ Sync Complete", "Your data is up to date.");
            // Refresh UI without reloading
            if (typeof Render !== 'undefined') {
                if (Render.diary) Render.diary();
                if (Render.events) Render.events();
                if (Render.todo) Render.todo();
                if (Render.finance) Render.finance();
                if (Render.exercise) Render.exercise();
                if (Render.dashboard) Render.dashboard();
            }
            if (typeof renderCalendar === 'function') renderCalendar();
        }).catch(err => {
            window.sendNotification("❌ Sync Error", "Failed to download data.");
            console.error(err);
        });
    }
};

window.openLoginModal = () => {
    // Ensure modal exists
    if (!document.getElementById('login-modal')) {
        window.initLoginModal();
    }
    const modal = document.getElementById('login-modal');
    if (modal) modal.classList.remove('hidden');
};

window.initLoginModal = () => {
    if (document.getElementById('login-modal')) return;

    const div = document.createElement('div');
    div.id = 'login-modal';
    div.className = 'modal-overlay hidden';
    div.innerHTML = `
        <div class="modal-content" style="max-width:350px; text-align:center;">
            <div class="modal-header" style="justify-content:center; border-bottom:none; margin-bottom:0; position: relative;">
                <h3 id="auth-title">Cloud Sync</h3>
                <button class="close-btn" onclick="document.getElementById('login-modal').classList.add('hidden')" style="position: absolute; right: 0; top: 0;">&times;</button>
            </div>
            <div id="login-form-container" style="padding:20px 0;">
                <p style="color:#636e72; font-size:0.9rem; margin-bottom:20px;">Sign in to sync your data across devices.</p>
                <input type="email" id="login-email" placeholder="Email" class="form-control" style="margin-bottom:10px;">
                <input type="password" id="login-password" placeholder="Password" class="form-control" style="margin-bottom:10px;">
                
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:20px; font-size:0.85rem; color:#636e72; cursor:pointer;" onclick="document.getElementById('remember-email').click()">
                    <input type="checkbox" id="remember-email" style="width:16px; height:16px; accent-color:var(--secondary-accent);">
                    <span>Remember my email</span>
                </div>

                <div style="display:flex; flex-direction:column; gap:10px;">
                    <button type="button" onclick="window.handleLogin()" class="btn-primary" style="width:100%; justify-content:center;">Login</button>
                    <button type="button" onclick="window.handleSignup()" class="btn-secondary" style="width:100%; justify-content:center;">Sign Up</button>
                </div>
            </div>
            
            <div id="logged-in-container" class="hidden" style="padding:20px 0;">
                <div style="width:60px; height:60px; background:#e0f7fa; color:#00bcd4; font-size:1.5rem; display:flex; align-items:center; justify-content:center; border-radius:50%; margin:0 auto 15px;">
                    <i class="fa-solid fa-cloud-check"></i>
                </div>
                <h4 style="margin-bottom:5px;">Synced</h4>
                <p id="user-email-display" style="color:#636e72; font-size:0.9rem; margin-bottom:20px;"></p>
                <div style="display:flex; flex-direction:column; gap:10px;">
                    <button onclick="window.CloudSync.pullAll()" class="btn-secondary" style="width:100%; justify-content:center;"><i class="fa-solid fa-download"></i> Force Sync Down</button>
                    <button onclick="window.handleLogout()" class="btn-primary" style="width:100%; justify-content:center; background:#ff7675; color:white;">Logout</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(div);

    // Pre-fill email if remembered
    const savedEmail = localStorage.getItem('remembered_email');
    if (savedEmail) {
        document.getElementById('login-email').value = savedEmail;
        document.getElementById('remember-email').checked = true;
    }

    // Close on overlay click
    div.addEventListener('click', (e) => {
        if (e.target === div) div.classList.add('hidden');
    });
};

window.updateAuthUI = (user) => {
    const menuText = document.getElementById('auth-menu-text');
    const formContainer = document.getElementById('login-form-container');
    const loggedContainer = document.getElementById('logged-in-container');
    const emailDisplay = document.getElementById('user-email-display');

    if (user) {
        if (menuText) menuText.textContent = 'Synced (Logout)';
        if (formContainer) formContainer.classList.add('hidden');
        if (loggedContainer) loggedContainer.classList.remove('hidden');
        if (emailDisplay) emailDisplay.textContent = user.email;
    } else {
        if (menuText) menuText.textContent = 'Login / Sync';
        if (formContainer) formContainer.classList.remove('hidden');
        if (loggedContainer) loggedContainer.classList.add('hidden');
    }
};

window.handleLogin = () => {
    // Re-init if missing (e.g. config delayed)
    if (typeof firebase === 'undefined' || !firebase.apps.length) {
        if (window.CloudSync && window.CloudSync.init) window.CloudSync.init();
    }

    if (typeof firebase === 'undefined') return alert("Firebase SDK not loaded. Check internet connection.");
    if (!firebase.apps.length) return alert("Firebase not initialized. Check configuration in script.js.");

    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    const remember = document.getElementById('remember-email').checked;

    if (!email || !pass) return alert("Please enter email and password");

    if (remember) {
        localStorage.setItem('remembered_email', email);
    } else {
        localStorage.removeItem('remembered_email');
    }

    console.log("Attempting login for:", email);
    firebase.auth().signInWithEmailAndPassword(email, pass)
        .then(() => {
            console.log("Login successful");
            document.getElementById('login-modal').classList.add('hidden');
        })
        .catch(e => {
            console.error("Login failed", e);
            alert("Login Failed: " + e.message);
        });
};

window.handleSignup = () => {
    // Re-init check
    if (typeof firebase === 'undefined' || !firebase.apps.length) {
        if (window.CloudSync && window.CloudSync.init) window.CloudSync.init();
    }

    if (typeof firebase === 'undefined') return alert("Firebase SDK not loaded. Check internet connection.");
    if (!firebase.apps.length) return alert("Firebase not initialized. Check configuration in script.js.");

    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    if (!email || !pass) return alert("Please enter email and password");

    console.log("Attempting signup for:", email);
    firebase.auth().createUserWithEmailAndPassword(email, pass)
        .then(() => {
            console.log("Signup successful");
            document.getElementById('login-modal').classList.add('hidden');
        })
        .catch(e => {
            console.error("Signup failed", e);
            alert("Signup Failed: " + e.message);
        });
};



window.handleLogout = () => firebase.auth().signOut();

// Global Calendar Nav Functions
window.changeMonth = (dir) => {
    currentDate.setDate(1); // Prevent month skip on 31st
    currentDate.setMonth(currentDate.getMonth() + dir);
    if (document.getElementById('view-dashboard').classList.contains('active')) {
        Render.dashboard();
    } else {
        renderCalendar();
    }
};

window.resetCalendar = () => {
    currentDate = new Date();
    if (document.getElementById('view-dashboard').classList.contains('active')) {
        Render.dashboard();
    } else {
        renderCalendar();
    }
};

window.openDateMenu = openDateMenu; // Make openDateMenu globally accessible

// --- NEW: Weight Trend Search Helpers ---
window.toggleWeightSearch = () => {
    const title = document.getElementById('weight-card-title');
    const container = document.getElementById('weight-search-container');
    const input = document.getElementById('weight-search-input');
    const btn = document.getElementById('weight-search-toggle');
    const targetBtn = document.getElementById('weight-target-btn');

    if (container && title && input && btn) {
        if (container.style.display === 'none') {
            title.style.display = 'none';
            container.style.display = 'block';
            if (targetBtn) targetBtn.style.display = 'block';
            btn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            input.focus();
        } else {
            title.style.display = 'block';
            container.style.display = 'none';
            if (targetBtn) targetBtn.style.display = 'none';
            btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>';
            input.value = '';
            window.filterWeightTrend('');
        }
    }
};

window.filterWeightTrend = (term) => {
    // Use raw data to ignore global filters when searching specifically in this card
    const list = DataManager.get('exercise');
    let filtered = list;
    const isSearch = term && term.trim() !== '';

    if (isSearch) {
        const t = term.toLowerCase();
        filtered = list.filter(item => {
            const activity = (item.activity || '').toLowerCase();
            const memo = (item.memo || '').toLowerCase();
            return activity.includes(t) || memo.includes(t);
        });
    } else {
        // If no search, revert to standard filtered view (e.g. current week)
        filtered = window.getFilteredData('exercise');
    }

    const canvas = document.getElementById('exerciseWeightChartLarge');
    if (canvas) renderLargeWeightChart(canvas, filtered, isSearch);
};

window.setWeightTarget = () => {
    const input = document.getElementById('weight-search-input');
    const term = input ? input.value.trim() : '';

    if (!term) {
        alert("Please search for an exercise first to set a target.");
        return;
    }

    const targets = JSON.parse(localStorage.getItem('exercise_targets') || '{}');
    const current = targets[term.toLowerCase()] || '';
    const val = prompt(`Set Target Weight for "${term}" (kg):`, current);

    if (val !== null) {
        targets[term.toLowerCase()] = parseFloat(val);
        localStorage.setItem('exercise_targets', JSON.stringify(targets));
        window.filterWeightTrend(term); // Re-render chart
    }
};

// --- NEW: ARRANGE TODOS CASCADE ---
window.arrangeTodosCascade = () => {
    const list = DataManager.get('todo');
    // Sort by ID (creation time) to keep order consistent
    list.sort((a, b) => a.id - b.id);

    list.forEach((item, index) => {
        // Start from 20px, 20px and step by 30px
        item.x = 20 + (index * 30);
        item.y = 20 + (index * 30);
        item.zIndex = index + 10;
    });

    DataManager.set('todo', list);
    Render.todo();
};

// --- NEW: CANVAS FILE IMPORT (Image & PDF) ---
window.handleCanvasFileImport = async (input) => {
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    const canvas = document.getElementById('diary-sketch-canvas');
    const bgCanvas = document.getElementById('diary-bg-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (file.type === 'application/pdf') {
        // Load PDF.js dynamically
        if (!window.pdfjsLib) {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            script.onload = () => {
                window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                window.renderPdfToCanvas(file, bgCanvas ? bgCanvas.getContext('2d') : ctx, canvas);
            };
            document.head.appendChild(script);
        } else {
            window.renderPdfToCanvas(file, bgCanvas ? bgCanvas.getContext('2d') : ctx, canvas);
        }
    } else if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => {
            window.addFloatingImage(e.target.result);
        };
        reader.readAsDataURL(file);
    }
    input.value = ''; // Reset
};

window.renderPdfToCanvas = async (file, ctx, canvas) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await window.pdfjsLib.getDocument(arrayBuffer).promise;
    const page = await pdf.getPage(1); // Render first page
    const viewport = page.getViewport({ scale: 1.5 });

    // Render PDF to a temp canvas then draw to main canvas
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    tempCanvas.height = viewport.height;
    tempCanvas.width = viewport.width;

    await page.render({ canvasContext: tempCtx, viewport: viewport }).promise;

    // Draw to main canvas
    const dpr = window.devicePixelRatio || 1;
    const canvasWidth = canvas.width / dpr;
    const scale = Math.min(1, (canvasWidth - 40) / tempCanvas.width);

    ctx.drawImage(tempCanvas, 20, 20, tempCanvas.width * scale, tempCanvas.height * scale);

    // Trigger save
    const hiddenInput = document.getElementById('diary-drawing-hidden');
    if (hiddenInput && window.diaryDrawingState) {
        window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();
        hiddenInput.value = JSON.stringify(window.diaryDrawingState.pages);
    }
};

// --- HANDLE URL ACTIONS (SHORTCUTS/WIDGETS) ---
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');

    if (action) {
        // Wait for data load if necessary, but usually synchronous from localStorage
        setTimeout(() => {
            if (action === 'new_memo') {
                if (window.openMemoModal) window.openMemoModal(); // Legacy
                else if (window.openModal) window.openModal('todo');
            } else if (action === 'add_expense') {
                if (window.openModal) window.openModal('finance');
            } else if (action === 'log_workout') {
                if (window.openModal) window.openModal('exercise');
            } else if (action === 'new_diary') {
                // For diary, we might need to ensure we are in the right view first
                if (window.openView) window.openView('diary');
                if (window.openModal) window.openModal('diary');
            } else if (action === 'new_event') {
                if (window.openModal) window.openModal('events');
            }
        }, 800); // Slightly longer delay to ensure full app init
    }
});

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // --- THEME INIT ---
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
        document.body.classList.add('dark-mode');
    }

    // --- FONT SIZE INIT ---
    const savedFontSize = localStorage.getItem('app_font_size');
    if (savedFontSize) {
        document.documentElement.style.fontSize = savedFontSize + 'px';
    }

    // --- CUSTOM THEME INIT ---
    const pColor = localStorage.getItem('custom_theme_primary');
    const sColor = localStorage.getItem('custom_theme_secondary');
    if (pColor || sColor) {
        window.applyCustomTheme(pColor, sColor);
    }

    // Inject Dark Mode CSS
    const style = document.createElement('style');
    style.textContent = `
        body.dark-mode {
            --bg-color: #1a1a2e;
            --sidebar-bg: #16213e;
            --card-bg: #1f2937;
            --text-main: #e0e0e0;
            --text-muted: #9ca3af;
            --border-color: #374151;
            background-color: var(--bg-color) !important;
            color: var(--text-main) !important;
        }
        body.dark-mode .sidebar { background: var(--sidebar-bg) !important; }
        body.dark-mode .view-section, body.dark-mode .main-content { background: var(--bg-color) !important; }
        body.dark-mode .card, 
        body.dark-mode .diary-book, 
        body.dark-mode .event-record-card, 
        body.dark-mode .todo-record-card, 
        body.dark-mode .ex-list-item, 
        body.dark-mode .list-row-item,
        body.dark-mode .modal-content,
        body.dark-mode .setting-card,
        body.dark-mode .stat-card,
        body.dark-mode .mini-calendar-widget,
        body.dark-mode .recent-item,
        body.dark-mode .dash-event-item,
        body.dark-mode input, body.dark-mode select, body.dark-mode textarea,
        body.dark-mode .fc-day {
            background-color: var(--card-bg) !important;
            color: var(--text-main) !important;
            border-color: var(--border-color) !important;
            box-shadow: none !important;
        }
        body.dark-mode h1, body.dark-mode h2, body.dark-mode h3, body.dark-mode h4, body.dark-mode h5 {
            color: #fff !important;
        }
        body.dark-mode .menu-item { color: var(--text-muted); }
        body.dark-mode .menu-item.active { background: rgba(255,255,255,0.1); color: #fff; }
        body.dark-mode .menu-item:hover { color: #fff; }

        /* Dark Mode Fixes for Search & Calendar */
        body.dark-mode #search-input, 
        body.dark-mode .search-bar input,
        body.dark-mode #mob-search-input, 
        body.dark-mode #search-scope,
        body.dark-mode #mob-search-scope {
            background-color: var(--bg-color) !important;
            color: var(--text-main) !important;
            border: 1px solid var(--border-color) !important;
        }
        body.dark-mode .mob-search-box {
            background-color: var(--card-bg) !important;
        }
        body.dark-mode .fc-day.active {
            background-color: rgba(108, 92, 231, 0.2) !important;
            border: 2px solid #a29bfe !important;
        }
        body.dark-mode .mini-calendar-grid span.today {
            background-color: #6c5ce7 !important;
            color: white !important;
            font-weight: bold;
        }
    `;
    document.head.appendChild(style);

    // Ensure Viewport Meta Tag exists for proper mobile scaling (iPhone XR support)
    if (!document.querySelector('meta[name="viewport"]')) {
        const meta = document.createElement('meta');
        meta.name = "viewport";
        meta.content = "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover";
        document.head.appendChild(meta);
    }

    // Inject Responsive CSS for iPad Pro 11" & iPhone XR
    const responsiveStyle = document.createElement('style');
    responsiveStyle.textContent = `
        :root {
            --safe-top: env(safe-area-inset-top, 0px);
            --safe-bottom: env(safe-area-inset-bottom, 0px);
            --safe-left: env(safe-area-inset-left, 0px);
            --safe-right: env(safe-area-inset-right, 0px);
        }

        /* Tablet Layout (iPad Pro 11" Portrait & Landscape) */
        @media screen and (max-width: 1200px) {
            .main-content {
                margin-left: 0 !important;
                width: 100% !important;
                padding: 20px 15px !important;
                padding-left: max(15px, var(--safe-left)) !important;
                padding-right: max(15px, var(--safe-right)) !important;
                padding-bottom: max(20px, var(--safe-bottom)) !important;
            }
            .sidebar {
                display: flex !important;
                flex-direction: column !important;
                position: fixed !important;
                left: 0 !important;
                top: 0 !important;
                bottom: 0 !important;
                height: 100% !important;
                width: 260px !important;
                z-index: 9999 !important;
                background-color: var(--sidebar-bg, #ffffff) !important;
                transform: translateX(-100%) !important;
                transition: transform 0.3s ease !important;
                box-shadow: 5px 0 15px rgba(0,0,0,0.1) !important;
                visibility: visible !important;
                padding-top: var(--safe-top) !important;
                padding-bottom: var(--safe-bottom) !important;
            }
            /* On mobile, 'collapsed' class will mean 'Active/Shown' */
            .sidebar.collapsed {
                transform: translateX(0) !important;
            }
            /* Ensure menu text is visible on mobile when open */
            .sidebar.collapsed .menu-item span {
                display: inline-block !important;
                opacity: 1 !important;
                visibility: visible !important;
            }
            #sidebar-overlay {
                position: fixed;
                top: 0; left: 0; right: 0; bottom: 0;
                background: rgba(0,0,0,0.5);
                z-index: 9998;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.3s ease;
                backdrop-filter: blur(2px);
            }
            #sidebar-overlay.active {
                opacity: 1;
                visibility: visible;
            }
            #sidebar-toggle {
                display: flex !important;
                position: fixed;
                top: max(15px, var(--safe-top));
                left: max(15px, var(--safe-left));
                z-index: 10000;
                background: var(--secondary-accent, #6c5ce7);
                color: white;
                border: none;
                border-radius: 50%;
                width: 45px;
                height: 45px;
                align-items: center;
                justify-content: center;
                box-shadow: 0 4px 12px rgba(0,0,0,0.2);
                cursor: pointer;
            }
            .dashboard-grid {
                grid-template-columns: 1fr 1fr !important; /* 2 Columns for Tablet Portrait */
            }
            .stats-container {
                grid-template-columns: repeat(2, 1fr) !important; /* 2 columns for stats */
                gap: 10px !important;
            }
            .modal-content {
                width: 85% !important;
                margin: 5% auto !important;
            }
        }
        
        /* iPhone XR & Mobile Portrait Specific */
        @media screen and (max-width: 768px) {
        @media screen and (max-width: 600px) {
            /* Global Reset for Mobile to prevent overflow */
            *, *::before, *::after { box-sizing: border-box !important; }
            html, body { overflow-x: hidden !important; width: 100% !important; margin: 0 !important; padding: 0 !important; }
            
            .main-content { 
                width: 100% !important; 
                overflow-x: hidden !important; 
                padding-left: 15px !important; 
                padding-right: 15px !important;
                padding-top: calc(70px + var(--safe-top)) !important;
                padding-bottom: calc(20px + var(--safe-bottom)) !important;
            }
            
            /* Auto-resize images and media */
            img, video, svg { max-width: 100% !important; height: auto !important; }
            
            .view-section { padding-top: 10px !important; padding-left: 0 !important; padding-right: 0 !important; width: 100% !important; }
            .card, .setting-card, .event-record-card, .todo-record-card, .ex-list-item, .list-row-item, .stat-card, .fin-card-monthly { width: 100% !important; max-width: 100% !important; margin-left: 0 !important; margin-right: 0 !important; }
            
            #full-calendar-grid, #finance-calendar-grid {
                display: grid !important;
                grid-template-columns: repeat(7, 1fr) !important;
                gap: 2px !important;
                width: 100% !important;
            }
            
            .fc-day { min-height: 11.5vh !important; height: auto !important; aspect-ratio: auto !important; font-size: 0.8rem !important; padding: 2px !important; overflow: hidden !important; }
            
            .fin-date-cell {
                aspect-ratio: auto !important;
                min-height: 50px !important;
                height: auto !important;
            }
            
            .mini-calendar-grid { gap: 2px !important; }
            
            /* Sidebar specific calendar adjustments */
            .sidebar .mini-calendar-grid { gap: 1px !important; }
            .sidebar .mini-calendar-grid span { font-size: 0.65rem !important; padding: 1px !important; }
            
            /* Target inner event items to prevent overflow */
            .fc-day > div > div {
                font-size: 0.55rem !important;
                padding: 1px !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
            }

            .fc-day-header { font-size: 0.7rem !important; padding: 5px 0 !important; }
            h1 { font-size: 1.5rem !important; }
            h2 { font-size: 1.3rem !important; }
            input, select, textarea { font-size: 16px !important; max-width: 100% !important; } /* Prevent iOS zoom */
            .card, .setting-card, .event-record-card, .todo-record-card { padding: 15px !important; }
            .sidebar { width: 80% !important; max-width: 300px !important; }
            .sidebar .menu-item {
                padding: 12px 15px !important;
                font-size: 0.95rem !important;
            }
            
            .dashboard-grid {
                grid-template-columns: 1fr !important; /* Stack to 1 Column on Phone */
                gap: 15px !important;
            }
            
            /* Stack modal grids (Exercise modal especially) */
            .modal-body > div[style*="grid-template-columns"]:not(.date-row) {
                grid-template-columns: 1fr !important;
                gap: 10px !important;
            }

            /* Finance Summary Stack on Mobile */
            .fin-monthly-summary-row {
                flex-direction: column !important;
            }
            .fin-monthly-summary-row > div {
                display: flex !important;
                justify-content: space-between !important;
                align-items: center !important;
                text-align: left !important;
                padding: 15px 20px !important;
            }

            /* Keep date inputs side-by-side on mobile */
            .date-row {
                grid-template-columns: 1fr !important;
                gap: 10px !important;
            }
            
            /* Compact Stats for Mobile (3 columns) */
            .stats-container {
                grid-template-columns: repeat(3, 1fr) !important; /* Force 3 columns */
                gap: 10px !important;
            }
            .stat-card {
                padding: 10px 5px !important;
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                text-align: center !important;
                aspect-ratio: 1 / 1 !important;
                min-height: auto !important;
            }
            .stat-card h3, .stat-card p, .stat-card .stat-label {
                font-size: 0.65rem !important;
                margin-bottom: 4px !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                width: 100% !important;
            }
            .stat-card p, .stat-card span[id] {
                font-size: 1rem !important;
                font-weight: 700 !important;
            }
            .stat-card .stat-icon {
                width: auto !important;
                height: auto !important;
                font-size: 1.2rem !important;
                margin-bottom: 6px !important;
            }
            
            .modal-content {
                width: 92% !important;
                max-height: 85vh !important;
                overflow-y: auto !important;
                margin: 0 !important;
                padding: 20px !important;
            }
            #universal-modal {
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                padding: 10px !important;
            }
            #universal-modal.hidden {
                display: none !important;
            }
            .chart-wrapper-responsive {
                height: 180px !important;
            }
            .chart-wrapper-responsive canvas {
                max-width: 100% !important;
            }
            
            /* Dashboard Activity Chart Specific */
            #activityChart {
                max-height: 180px !important;
            }

            /* Dashboard Events List Optimization for iPhone XR */
            .dash-event-item {
                padding: 10px 12px !important;
                margin-bottom: 8px !important;
                align-items: center !important;
            }
            .dash-event-item .date-box {
                width: 48px !important;
                height: 48px !important;
                min-width: 48px !important; /* Prevent squashing */
                margin-right: 12px !important;
                padding: 5px !important;
            }
            .dash-event-item .d-month { font-size: 0.7rem !important; }
            .dash-event-item .d-day { font-size: 1.1rem !important; }
            
            .dash-event-item .ev-details h4 {
                font-size: 0.95rem !important;
                margin-bottom: 3px !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
            }
            .dash-event-item .ev-details span {
                font-size: 0.8rem !important;
            }

            /* Finance List & Dashboard Widget - 3 Column Grid Design */
            #finance-recent-list, #recent-finance {
                display: grid !important;
                grid-template-columns: repeat(3, 1fr) !important;
                gap: 4px !important;
                margin-top: 10px !important;
            }

            #finance-recent-list .list-row-item, 
            #recent-finance .recent-item {
                display: flex !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                text-align: center !important;
                padding: 12px 5px !important;
                background: #f8f9fa !important;
                border-radius: 12px !important;
                border: 1px solid #eee !important;
                box-shadow: none !important;
                min-height: 80px !important;
            }

            #finance-recent-list .row-left,
            #recent-finance .recent-item-text {
                width: 100% !important;
                margin-bottom: 5px !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                font-size: 0.75rem !important;
                font-weight: 600 !important;
                color: var(--text-dark, #2d3436) !important;
                flex: none !important;
            }

            #finance-recent-list .row-icon {
                margin: 0 !important;
                width: 32px !important;
                height: 32px !important;
                font-size: 0.9rem !important;
                margin-bottom: 5px !important;
            }

            #finance-recent-list .list-row-item > div:nth-child(2),
            #recent-finance .recent-item-amount {
                font-size: 0.85rem !important;
                font-weight: 800 !important;
            }

            #finance-recent-list .row-info p, 
            #finance-recent-list button,
            #recent-finance .recent-item-meta {
                display: none !important;
            }
            
            #finance-recent-list .row-info h4 {
                font-size: 0.75rem !important;
                margin: 0 !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
            }
            
            /* Remove borders */
            .recent-item:not(:last-child) { border-bottom: none !important; }
            
            /* Dashboard Recent Items Optimization */
            /* .recent-item styles handled above */
            
            /* Diary Grid Auto-fit */
            #diary-list {
                display: grid !important;
                grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)) !important;
                gap: 15px !important;
            }
            .diary-book {
                width: 100% !important;
                margin: 0 !important;
                min-height: 160px !important;
                aspect-ratio: 4 / 5 !important;
            }
            
            /* Ensure text truncation works in flex containers to prevent overflow */
            .row-info, .recent-item-text, .ev-details h4, .ex-details h4 {
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                max-width: 100% !important;
            }
            
            /* Adjust Modal Form Grids to Stack */
            .form-group { margin-bottom: 10px !important; }

            /* --- DASHBOARD WIDGETS MOBILE OPTIMIZATION (iPhone XR fit) --- */
            .dashboard-top-section {
                display: flex !important;
                flex-direction: column !important;
                gap: 15px !important;
            }

            .stats-vertical-group {
                display: grid !important;
                grid-template-columns: repeat(3, 1fr) !important;
                gap: 6px !important;
                width: 100% !important;
            }

            /* Force Stat Cards to be compact vertical */
            .stats-vertical-group .stat-card {
                padding: 12px 4px !important;
                flex-direction: column !important;
                align-items: center !important;
                justify-content: center !important;
                text-align: center !important;
                min-height: 110px !important;
                aspect-ratio: auto !important;
            }

            .stats-vertical-group .stat-card > div:first-child {
                margin-bottom: 8px !important;
                width: 100% !important;
            }

            .stats-vertical-group .stat-card h3 {
                font-size: 0.7rem !important;
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                margin-bottom: 4px !important;
            }

            .stats-vertical-group .stat-card p {
                font-size: 1.1rem !important;
            }

            .stats-vertical-group .stat-card > div:last-child {
                width: 38px !important;
                height: 38px !important;
                font-size: 1rem !important;
                margin-left: 0 !important;
            }

            /* Calendar & Chart Card adjustments */
            #mini-calendar-widget, #activityChart {
                width: 100% !important;
            }
            
            .mini-calendar-grid {
                gap: 1px !important;
            }
            
            .mini-calendar-grid span {
                font-size: 0.85rem !important;
                padding: 4px !important;
            }

            /* Hide the main desktop search bar on mobile to avoid duplication */
            .search-bar, #search-input, #search-btn { display: none !important; }
            
            /* Exercise Layout Reordering */
            #exercise-charts-grid {
                display: flex !important;
                flex-direction: column !important;
            }
            #ex-card-calendar { order: 1 !important; }
            #ex-card-weight { order: 2 !important; }
            #ex-card-activity { display: none !important; }
        }

        .btn-timer-preset {
            padding: 4px 10px; font-size: 0.75rem; font-weight: 600;
            border-radius: 8px; border: 1px solid #dfe6e9;
            background: white; color: #636e72; cursor: pointer; transition: all 0.2s;
        }
        .btn-timer-preset:hover { background: #f8f9fa; border-color: #b2bec3; }
        body.dark-mode .btn-timer-preset {
            background: var(--border-color);
            border-color: #4b5563;
            color: var(--text-muted);
        }
        body.dark-mode .btn-timer-preset:hover { background: #4b5563; }

        /* Zen Mode Fixes for iPad/iPhone */
        .design-bible::before, .design-bible::after { display: none !important; content: none !important; }

        @media screen and (max-width: 1200px) {
            body.zen-mode .fin-breakdown-wrapper {
                flex-direction: column !important;
                align-items: center !important;
            }
            body.zen-mode .fin-breakdown-wrapper > div {
                width: 100% !important;
                flex: none !important;
            }
        }

        body.zen-mode .sidebar,
        body.zen-mode #mobile-header-bar,
        body.zen-mode #sidebar-toggle {
            display: none !important;
        }
        body.zen-mode .main-content {
            margin: 0 !important;
            width: 100vw !important;
            max-width: 100vw !important;
            padding: 20px !important;
            padding-top: max(20px, env(safe-area-inset-top)) !important;
            padding-bottom: max(20px, env(safe-area-inset-bottom)) !important;
            padding-left: max(20px, env(safe-area-inset-left)) !important;
            padding-right: max(20px, env(safe-area-inset-right)) !important;
            overflow-x: hidden !important;
        }
    `;
    document.head.appendChild(responsiveStyle);

    // Inject Sticky Note Colors
    const noteStyle = document.createElement('style');
    noteStyle.textContent = `
        .sticky-note.color-lavender { background: #e6e6fa; }
        .sticky-note.color-mint { background: #d1f2eb; }
        .sticky-note.color-sky { background: #d6eaf8; }
        .sticky-note.color-rose { background: #fadbd8; }
        .sticky-note.color-cream { background: #fffdd0; }
        .sticky-note.color-lilac { background: #f3e5f5; }
        .sticky-note.color-lemon { background: #fff9c4; }
        .sticky-note.color-azure { background: #e0f7fa; }
        
        body.dark-mode .sticky-note.color-lavender { background: #5e548e; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-mint { background: #2d6a4f; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-sky { background: #396b91; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-rose { background: #a65a5a; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-cream { background: #8c8a70; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-lilac { background: #7b5e7b; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-lemon { background: #8c8860; color: #e0e0e0; }
        body.dark-mode .sticky-note.color-azure { background: #4a6f75; color: #e0e0e0; }
    `;
    document.head.appendChild(noteStyle);

    // Inject Sidebar Overlay
    const overlay = document.createElement('div');
    overlay.id = 'sidebar-overlay';
    document.body.appendChild(overlay);

    overlay.addEventListener('click', () => {
        const sb = document.querySelector('.sidebar');
        if (sb) sb.classList.remove('collapsed');
        overlay.classList.remove('active');
    });

    // Inject Settings View Container
    if (!document.getElementById('view-settings')) {
        const main = document.querySelector('.main-content') || document.body;
        const div = document.createElement('section');
        div.id = 'view-settings';
        div.className = 'view-section hidden';
        div.innerHTML = '<div id="settings-content" style="padding:20px;"></div>';
        main.appendChild(div);
    }

    // Initialize Cloud Sync
    if (window.CloudSync) window.CloudSync.init();

    // Render all initial views
    Render.diary();
    Render.events(); // Note: Events render might affect calendar if we call renderCalendar inside it, or vice versa.
    Render.todo();
    Render.finance();
    Render.exercise();
    Render.dashboard(); // Render Dashboard Summary

    renderCalendar(); // Initial Calendar Render

    // --- Navigation ---
    const menuItems = document.querySelectorAll('.menu-item');

    // Remove Profile menu item if exists
    menuItems.forEach(item => {
        const text = item.textContent.toLowerCase();
        if (text.includes('profile') || text.includes('user')) {
            item.style.display = 'none';
        }
    });

    // Remove Profile Info Section (Image + Name)
    const profileSections = document.querySelectorAll('.user-profile, .profile-section, .profile, .user-info, .user-account');
    profileSections.forEach(section => section.remove());

    const sections = document.querySelectorAll('.view-section');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');

    // --- NEW SEARCH LISTENERS ---
    const setupSearch = (inputId, btnId, scopeId) => {
        const input = document.getElementById(inputId);
        const btn = document.getElementById(btnId);
        const scope = document.getElementById(scopeId);
        if (input) {
            // Real-time filtering on current view
            input.addEventListener('input', (e) => {
                window.performSearch(input.value);
            });
            // Global Search Result Modal on Enter
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const filter = scope ? scope.value : 'all';
                    window.showSearchResults(input.value, filter);
                    const mobContainer = document.getElementById('mob-search-container');
                    if (mobContainer) mobContainer.classList.remove('active');
                    input.blur();
                }
            });
        }
        if (btn) {
            btn.addEventListener('click', () => {
                if (input) {
                    const filter = scope ? scope.value : 'all';
                    window.showSearchResults(input.value, filter);
                    const mobContainer = document.getElementById('mob-search-container');
                    if (mobContainer) mobContainer.classList.remove('active');
                }
            });
        }
    };

    const filterSelect = document.getElementById('filter-select');
    if (filterSelect) {
        filterSelect.addEventListener('change', () => window.performSearch(window.currentSearchTerm));
    }

    function switchView(targetId, titleText) {
        sections.forEach(sec => {
            sec.classList.add('hidden');
            sec.classList.remove('active');
        });
        menuItems.forEach(item => item.classList.remove('active'));

        const targetSection = document.getElementById(targetId);
        if (targetSection) {
            targetSection.classList.remove('hidden');
            targetSection.classList.add('active');
        }

        const activeLink = document.querySelector(`.menu-item[data-target="${targetId}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        if (titleText) {
            if (pageTitle) pageTitle.textContent = titleText;
            if (targetId === 'view-dashboard') {
                if (pageSubtitle) pageSubtitle.style.display = 'block';
            } else {
                if (pageSubtitle) pageSubtitle.style.display = 'none';
            }
        }

        // Update Filter Options & Reset Search
        const viewName = targetId.replace('view-', '');
        if (window.updateFilterOptions) window.updateFilterOptions(viewName);
        window.performSearch(''); // Reset search on view switch

        // Trigger Re-render for charts to work (cannot render on hidden canvas)
        // Use setTimeout to ensure DOM layout is applied (Chart.js needs visible dimensions)
        if (Render[viewName]) {
            setTimeout(() => {
                Render[viewName]();
            }, 50);
        }
    }
    window.switchView = switchView;

    // Inject Settings Link into Sidebar
    const menuContainer = document.querySelector('.sidebar-menu') || document.querySelector('.menu-item')?.parentNode;

    // Add Login/Sync Button if not exists
    if (menuContainer && !document.getElementById('side-auth-btn')) {
        const authBtn = document.createElement('a');
        authBtn.href = "#";
        authBtn.id = "side-auth-btn";
        authBtn.className = "menu-item";
        authBtn.innerHTML = `<i class="fa-solid fa-cloud"></i> <span id="auth-menu-text">Login / Sync</span>`;
        authBtn.onclick = (e) => { e.preventDefault(); window.openLoginModal(); };
        // Insert before Settings or at end
        const settingsLink = menuContainer.querySelector('[data-target="view-settings"]');
        if (settingsLink) menuContainer.insertBefore(authBtn, settingsLink);
        else menuContainer.appendChild(authBtn);
    }

    if (menuContainer && !menuContainer.querySelector('[data-target="view-settings"]')) {
        const link = document.createElement('a');
        link.href = "#";
        link.className = "menu-item";
        link.dataset.target = "view-settings";
        link.innerHTML = `<i class="fa-solid fa-gear"></i> <span>Settings</span>`;
        link.addEventListener('click', (e) => {
            e.preventDefault();
            switchView('view-settings', 'Settings');
        });
        menuContainer.appendChild(link);
    }

    menuItems.forEach(item => {
        item.addEventListener('click', (e) => {
            const targetId = item.getAttribute('data-target');
            if (targetId) {
                e.preventDefault();
                const title = item.querySelector('span').textContent;
                switchView(targetId, title);
            }
        });
    });

    // Initialize: Ensure the visible section has 'active' class
    const initialVisible = document.querySelector('.view-section:not(.hidden)');
    if (initialVisible) {
        initialVisible.classList.add('active');
        const viewName = initialVisible.id.replace('view-', '');
        if (window.updateFilterOptions) window.updateFilterOptions(viewName);
    }

    const miniCalendar = document.getElementById('mini-calendar-widget');
    if (miniCalendar) {
        miniCalendar.addEventListener('click', () => {
            switchView('view-calendar', 'Calendar');
            document.querySelectorAll('.menu-item').forEach(i => i.classList.remove('active'));
            const calLink = document.querySelector('[data-target="view-calendar"]');
            if (calLink) calLink.classList.add('active');
        });
    }

    // --- MOBILE HEADER FOR IPHONE ---
    const mobHeader = document.createElement('div');
    mobHeader.id = 'mobile-header-bar';
    mobHeader.innerHTML = `
        <div style="display:flex; align-items:center; gap:15px;">
            <button id="mob-toggle-btn" style="background:none; border:none; font-size:1.2rem; color:inherit; cursor:pointer; padding:5px;"><i class="fa-solid fa-bars"></i></button>
        </div>
        <div style="display:flex; align-items:center; gap:15px;">
            <button id="mob-search-trigger" style="background:none; border:none; font-size:1.2rem; color:inherit; cursor:pointer; padding:5px;"><i class="fa-solid fa-magnifying-glass"></i></button>
            <button id="mob-cal-trigger" style="background:none; border:none; font-size:1.2rem; color:inherit; cursor:pointer; padding:5px;"><i class="fa-regular fa-calendar"></i></button>
        </div>
        <div id="mob-search-container" class="mob-search-box">
            <div style="display:flex; gap:10px;">
                <select id="mob-search-scope" style="padding:0 15px; border-radius:30px; border:none; background:var(--bg-color, #f5f6fa); color:var(--text-main, #2d3436); font-size:0.9rem; outline:none; box-shadow: inset 0 2px 5px rgba(0,0,0,0.03); cursor:pointer;">
                    <option value="all">All</option>
                    <option value="diary">Diary</option>
                    <option value="events">Events</option>
                    <option value="todo">To-Do</option>
                    <option value="finance">Finance</option>
                    <option value="exercise">Exercise</option>
                </select>
                <input type="text" id="mob-search-input" placeholder="Search..." style="flex:1; padding:12px 15px; border-radius:30px; border:none; background:var(--bg-color, #f5f6fa); color:var(--text-main, #2d3436); font-size:16px; outline:none; box-shadow: inset 0 2px 5px rgba(0,0,0,0.03);">
                <button id="mob-search-go" style="background:var(--secondary-accent); color:white; border:none; border-radius:50%; width:46px; height:46px; min-width:46px; display:flex; align-items:center; justify-content:center; cursor:pointer; box-shadow: 0 4px 12px rgba(108, 92, 231, 0.3);"><i class="fa-solid fa-magnifying-glass"></i></button>
            </div>
        </div>
    `;
    document.body.prepend(mobHeader);

    // Auto-Hide Header on Scroll
    let lastScrollTop = 0;
    window.addEventListener('scroll', () => {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        if (scrollTop > lastScrollTop && scrollTop > 60) {
            mobHeader.style.transform = 'translateY(-100%)';
        } else {
            mobHeader.style.transform = 'translateY(0)';
        }
        lastScrollTop = scrollTop <= 0 ? 0 : scrollTop;
    }, { passive: true });

    const mobStyles = document.createElement('style');
    mobStyles.textContent = `
        #mobile-header-bar {
            display: none;
            position: fixed;
            top: 0; left: 0; right: 0;
            height: calc(60px + env(safe-area-inset-top, 0px));
            padding-top: env(safe-area-inset-top, 0px);
            background: var(--card-bg, white);
            color: var(--text-main, #2d3436);
            z-index: 9990;
            padding-left: 15px;
            padding-right: 15px;
            justify-content: space-between;
            align-items: center;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
            transition: background 0.3s, color 0.3s, transform 0.3s ease;
        }
            @media screen and (max-width: 768px) {
            @media screen and (max-width: 600px) {
            #mobile-header-bar { display: flex; }
            #sidebar-toggle { display: none !important; }
            .main-content { padding-top: calc(80px + env(safe-area-inset-top, 0px)) !important; }

            /* Hide the main desktop search bar on mobile to avoid duplication */
            .search-bar, #search-input, #search-btn { display: none !important; }
        }

        .mob-search-box {
            position: absolute;
            top: 60px;
            left: 0;
            right: 0;
            background: var(--card-bg, white);
            padding: 20px;
            box-shadow: 0 15px 30px rgba(0,0,0,0.08);
            border-bottom-left-radius: 30px;
            border-bottom-right-radius: 30px;
            border-top: none;
            opacity: 0;
            transform: translateY(-10px);
            pointer-events: none;
            visibility: hidden;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .mob-search-box.active {
            opacity: 1;
            transform: translateY(0);
            pointer-events: auto;
            visibility: visible;
        }
    `;
    document.head.appendChild(mobStyles);

    // --- ENSURE DESKTOP SEARCH HAS IDs ---
    const desktopSearchContainer = document.querySelector('.search-bar');
    if (desktopSearchContainer) {
        const dsInput = desktopSearchContainer.querySelector('input');
        // Try to find a button or the search icon
        const dsBtn = desktopSearchContainer.querySelector('button') || desktopSearchContainer.querySelector('i');

        if (dsInput && !dsInput.id) dsInput.id = 'search-input';
        if (dsBtn) {
            if (!dsBtn.id) dsBtn.id = 'search-btn';
            dsBtn.style.cursor = 'pointer';
        }

        // Inject Scope Select for Desktop/iPad
        if (!document.getElementById('search-scope')) {
            const select = document.createElement('select');
            select.id = 'search-scope';
            select.innerHTML = `<option value="all">All</option><option value="diary">Diary</option><option value="events">Events</option><option value="todo">To-Do</option><option value="finance">Finance</option><option value="exercise">Exercise</option>`;
            select.style.cssText = "border:none; background:transparent; font-size:0.9rem; color:var(--text-light); outline:none; cursor:pointer; margin-right:8px; font-weight:600; padding:5px 0;";

            const input = desktopSearchContainer.querySelector('input');
            if (input) {
                desktopSearchContainer.insertBefore(select, input);
            }
        }
    }

    // Initialize Search Listeners (after mobile header is injected)
    setupSearch('search-input', 'search-btn', 'search-scope');
    setupSearch('mob-search-input', 'mob-search-go', 'mob-search-scope');

    // --- ENHANCE CALENDAR TODAY BUTTON ---
    const todayBtns = document.querySelectorAll('button[onclick="resetCalendar()"], button[onclick="window.resetCalendar()"]');
    todayBtns.forEach(btn => {
        btn.classList.add('custom-today-btn');
        if (btn.textContent.trim().toLowerCase() === 'today') {
            btn.innerHTML = '<i class="fa-solid fa-calendar-day"></i> Today';
        }
    });

    const uiStyles = document.createElement('style');
    uiStyles.textContent = `
        .dashboard-top-section {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-bottom: 20px;
        }
        .stats-vertical-group {
            display: flex;
            flex-direction: column;
            gap: 10px;
            justify-content: space-between;
            height: 100%;
        }
        .stats-vertical-group .stat-card {
            flex: 1;
        }
        @media screen and (max-width: 1400px) {
            .dashboard-top-section {
                grid-template-columns: repeat(2, 1fr);
            }
        }
        @media screen and (max-width: 768px) {
            .dashboard-top-section {
                grid-template-columns: 1fr;
            }
            .stats-vertical-group {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 10px;
            }
        }
        .custom-today-btn {
            background: linear-gradient(135deg, #6c5ce7, #a29bfe);
            color: white !important;
            border: none;
            padding: 8px 20px;
            border-radius: 25px;
            font-weight: 600;
            font-size: 0.9rem;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(108, 92, 231, 0.3);
            transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
            display: inline-flex;
            align-items: center;
            gap: 8px;
        }
        .custom-today-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(108, 92, 231, 0.4);
        }
        .custom-today-btn:active {
            transform: translateY(0);
        }
        .chart-wrapper-responsive {
            height: 150px;
            position: relative;
            width: 100%;
        }
    `;
    document.head.appendChild(uiStyles);

    document.getElementById('mob-toggle-btn').addEventListener('click', () => {
        const sb = document.querySelector('.sidebar');
        const ov = document.getElementById('sidebar-overlay');
        if (sb) sb.classList.toggle('collapsed');
        if (ov) {
            if (sb.classList.contains('collapsed')) ov.classList.add('active');
            else ov.classList.remove('active');
        }
    });
    document.getElementById('mob-cal-trigger').addEventListener('click', () => {
        const calLink = document.querySelector('.menu-item[data-target="view-calendar"]');
        if (calLink) calLink.click();
    });
    document.getElementById('mob-search-trigger').addEventListener('click', () => {
        const con = document.getElementById('mob-search-container');
        con.classList.toggle('active');
        if (con.classList.contains('active')) {
            setTimeout(() => document.getElementById('mob-search-input').focus(), 50);
        }
    });

    // Close mobile search when clicking outside
    document.addEventListener('click', (e) => {
        const con = document.getElementById('mob-search-container');
        const trig = document.getElementById('mob-search-trigger');
        if (con && con.classList.contains('active') && !con.contains(e.target) && !trig.contains(e.target)) {
            con.classList.remove('active');
        }
    });

    // --- ZEN MODE INIT ---
    const zenBtn = document.querySelector('.btn-zen');
    if (zenBtn) {
        zenBtn.addEventListener('click', () => {
            document.body.classList.toggle('zen-mode');
            // Force redraw/resize to fix chart layout issues
            setTimeout(() => {
                window.dispatchEvent(new Event('resize'));
                // Specifically for finance breakdown chart
                if (Render.finance) Render.finance();
            }, 350); // Wait for transition
        });
    }

    // --- Chart ---
    // Moved to Render.dashboard for real data sync
    // see renderDashboardChart()

    // --- SERVICE WORKER REGISTRATION (Mobile Push Support) ---
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.protocol === 'http:')) {
        navigator.serviceWorker.register('sw.js').catch(err => console.log('SW Reg Failed', err));
    }

    // --- TIMER SYSTEM INIT ---
    initTimerSystem();

    // --- FIREBASE INIT ---
    if (window.CloudSync) window.CloudSync.init();

    // --- WANDERING COMPANION INIT ---
    if (window.initWanderingCompanion) window.initWanderingCompanion();

    // --- DAILY NOTIFICATION CHECK ---
    setTimeout(window.checkDailyNotifications, 3000);
    setInterval(() => {
        window.checkDailyNotifications();
        if (window.performDailyCleanup) window.performDailyCleanup(true);
    }, 60000); // Check every minute

});

// --- TIMER SYSTEM LOGIC (Countdown & Stopwatch) ---
let timerInterval = null;
window.timerMode = localStorage.getItem('timer_mode') || 'countdown';

// --- NEW: ALARM SOUND HELPERS ---
// Base64 of a short silent WAV file (1 sec)
const SILENT_AUDIO_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
let keepAliveAudio = null;

function startKeepAlive() {
    if (keepAliveAudio) return; // Already running
    keepAliveAudio = new Audio(SILENT_AUDIO_URI);
    keepAliveAudio.loop = true;
    keepAliveAudio.volume = 0.01; // Nearly silent
    keepAliveAudio.play().catch(e => console.log('Keep-alive audio failed:', e));
}

function stopKeepAlive() {
    if (keepAliveAudio) {
        keepAliveAudio.pause();
        keepAliveAudio = null;
    }
}
// Valid short beep sound (1 second)
const ALARM_SOUND_DATA_URI = 'data:audio/wav;base64,UklGRnoAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgoKDhISFhYaHh4iJiYqKi4yMjY6OjpKSkpSUlZaWlpeXmJiYmZmampqbm5ycnJ2dnZ6enp+fn6CgoKChoaGioqKjo6OkpaWlpqamp6enqKioqKmpqaqqqqurq6yv';

function playAlarm() {
    const alarmSound = document.getElementById('alarm-sound');
    if (!alarmSound) return;

    alarmSound.volume = 1.0; // Maximize volume
    alarmSound.loop = true; // Loop until manually stopped

    // To ensure it can play in the background and interrupt other audio,
    // we use the <audio> element instead of the Web Audio API for the final alarm.
    if (!alarmSound.src || !alarmSound.src.startsWith('data:audio')) {
        alarmSound.src = ALARM_SOUND_DATA_URI;
    }

    alarmSound.load(); // Reload the audio source to ensure it is ready

    // The play() method returns a Promise which can be useful for handling errors.
    const playPromise = alarmSound.play();
    if (playPromise !== undefined) {
        playPromise.catch(error => {
            console.error("Alarm play failed:", error);
            // As a fallback, we can try the original Web Audio API sound
            if (window.playNotificationSound) {
                window.playNotificationSound();
            }
        });
    }
}

function stopAlarm() {
    const alarmSound = document.getElementById('alarm-sound');
    if (!alarmSound) return;

    // Stop Audio Element if playing
    if (!alarmSound.paused) {
        alarmSound.pause();
        alarmSound.currentTime = 0;
    }

    // Stop scheduled Web Audio alarm (for background)
    stopScheduledAlarm();

    // Remove visual effect
    const timerBox = document.querySelector('.ex-timer-box.alarm-ringing');
    if (timerBox) timerBox.classList.remove('alarm-ringing');
}

window.initTimerSystem = () => {
    // Start global interval to update UI if running
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        // --- Background check for countdown completion ---
        const cState = getCountdownState();
        if (cState.running) {
            // The 'endTime > 0' check is to ensure we don't trigger on initial state
            if (cState.endTime > 0) {
                const secondsLeft = Math.max(0, Math.round((cState.endTime - Date.now()) / 1000));
                if (secondsLeft <= 0) {
                    saveCountdownState({ ...cState, running: false, endTime: 0, pausedTime: 0 });
                    window.sendNotification("?뵒 Timer Finished!", "Your countdown timer has ended.");
                    // playAlarm(); // Removed sound as requested
                    stopKeepAlive(); // Stop silent audio when alarm starts (or keep it if you want extra safety, but alarm is audio too)
                    const timerBox = document.querySelector('#tool-timer-stopwatch .ex-timer-box');
                    if (timerBox) timerBox.classList.add('alarm-ringing');
                }
            }
        }

        // --- UI Update Logic ---
        // This part runs regardless of the timer's running state to keep the display updated.
        if (window.timerMode === 'countdown') {
            updateCountdownDisplay();
        } else {
            updateStopwatchDisplay();
        }
    }, 500);
};

window.switchTimerMode = () => {
    // Allow simultaneous execution: Do not pause when switching
    window.timerMode = window.timerMode === 'countdown' ? 'stopwatch' : 'countdown';
    localStorage.setItem('timer_mode', window.timerMode);
    window.updateTimerUIState();
};

window.toggleTimerAction = () => {
    const timerBox = document.querySelector('#tool-timer-stopwatch .ex-timer-box.alarm-ringing');
    if (timerBox) {
        stopAlarm();
        const state = getCountdownState();
        if (state.initialTime > 0) {
            saveCountdownState({ ...state, running: false, pausedTime: state.initialTime });
            updateCountdownDisplay();
        }
        return;
    }
    if (window.timerMode === 'countdown') window.toggleCountdown();
    else window.toggleStopwatch();
};

window.resetTimerAction = () => {
    if (window.timerMode === 'countdown') window.resetCountdown();
    else window.resetStopwatch();
};

window.handleTimerDisplayClick = () => {
    if (window.timerMode === 'countdown') window.promptForCountdownTime();
    // Stopwatch display click does nothing currently
};

window.updateTimerUIState = () => {
    const label = document.getElementById('timer-label');
    const presets = document.getElementById('timer-presets');
    const display = document.getElementById('timer-display');

    if (!label || !display) return;

    // NEW: Sync tool buttons
    const swBtn = document.getElementById('btn-tool-stopwatch');
    const tmBtn = document.getElementById('btn-tool-timer');
    const section = document.getElementById('tool-timer-stopwatch');

    if (section && section.style.display === 'block' && swBtn && tmBtn) {
        swBtn.classList.remove('active');
        tmBtn.classList.remove('active');
        if (window.timerMode === 'stopwatch') swBtn.classList.add('active');
        else tmBtn.classList.add('active');
    }

    if (window.timerMode === 'countdown') {
        label.innerHTML = '<i class="fa-solid fa-hourglass-start"></i> COUNTDOWN';
        if (presets) presets.style.display = 'flex';
        display.style.cursor = 'pointer';
        window.updateCountdownDisplay();
    } else {
        label.innerHTML = '<i class="fa-solid fa-stopwatch"></i> STOPWATCH';
        if (presets) presets.style.display = 'none';
        display.style.cursor = 'default';
        window.updateStopwatchDisplay();
    }
};

// --- COUNTDOWN LOGIC ---

function getCountdownState() {
    return {
        running: localStorage.getItem('countdown_running') === 'true',
        endTime: parseInt(localStorage.getItem('countdown_endTime') || '0'),
        pausedTime: parseInt(localStorage.getItem('countdown_pausedTime') || '0'), // Time left when paused
        initialTime: parseInt(localStorage.getItem('countdown_initialTime') || '0'), // Added to maintain record
    };
}

function saveCountdownState(state) {
    localStorage.setItem('countdown_running', state.running);
    localStorage.setItem('countdown_endTime', state.endTime);
    localStorage.setItem('countdown_pausedTime', state.pausedTime);
    if (state.initialTime !== undefined) {
        localStorage.setItem('countdown_initialTime', state.initialTime);
    }
}

// Called by preset buttons
window.addToCountdown = (seconds) => {
    const state = getCountdownState();
    if (state.running) return; // Don't change while running

    const newTime = (state.pausedTime || 0) + seconds;
    saveCountdownState({ ...state, running: false, pausedTime: newTime, initialTime: newTime });
    updateCountdownDisplay();
};

// Called by clicking the time display
window.promptForCountdownTime = () => {
    const state = getCountdownState();
    if (state.running) return;

    const input = prompt("Set countdown time (MM:SS or seconds):", "01:30");
    if (input) {
        let totalSeconds = 0;
        if (input.includes(':')) {
            const parts = input.split(':').map(Number);
            totalSeconds = (parts[0] || 0) * 60 + (parts[1] || 0);
        } else {
            totalSeconds = parseInt(input) || 0;
        }

        if (totalSeconds > 0) {
            saveCountdownState({ ...state, running: false, pausedTime: totalSeconds, initialTime: totalSeconds });
            updateCountdownDisplay();
        }
    }
};

window.toggleCountdown = () => {
    stopAlarm();
    const state = getCountdownState();
    const btn = document.getElementById('btn-timer-toggle');

    if (state.running) {
        // Pause/Stop
        stopKeepAlive();
        const remaining = Math.max(0, Math.round((state.endTime - Date.now()) / 1000));
        saveCountdownState({ ...state, running: false, endTime: 0, pausedTime: remaining });
        stopScheduledAlarm();

        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-play"></i>';
            btn.classList.add('play');
            btn.classList.remove('pause');
        }
    } else {
        // Start/Resume
        let duration = state.pausedTime;

        // If display is 00:00 or finished, restore the record
        if (duration <= 0 && state.initialTime > 0) {
            duration = state.initialTime;
        }

        if (duration <= 0) return;

        if (Notification.permission === 'default') Notification.requestPermission();

        startKeepAlive();
        scheduleAlarm(duration);
        const newEndTime = Date.now() + duration * 1000;
        saveCountdownState({ ...state, running: true, endTime: newEndTime, pausedTime: 0 });

        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            btn.classList.remove('play');
            btn.classList.add('pause');
        }
    }
    updateCountdownDisplay();
};

window.resetCountdown = () => {
    stopAlarm(); // Stop alarm on reset
    stopKeepAlive();
    // Reset to 00:00 as requested for the reset button specifically
    stopScheduledAlarm();
    saveCountdownState({ running: false, endTime: 0, pausedTime: 0, initialTime: 0 });
    updateCountdownDisplay();

    const btn = document.getElementById('btn-timer-toggle');
    if (btn) {
        btn.innerHTML = '<i class="fa-solid fa-play"></i>';
        btn.classList.add('play');
        btn.classList.remove('pause');
    }
};

function updateCountdownDisplay() {
    const display = document.getElementById('timer-display');
    if (!display) return;

    const state = getCountdownState();
    let secondsLeft = 0;

    if (state.running) {
        secondsLeft = Math.max(0, Math.round((state.endTime - Date.now()) / 1000));
    } else {
        secondsLeft = state.pausedTime;
    }

    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const fmt = (val) => val.toString().padStart(2, '0');
    display.textContent = `${fmt(mins)}:${fmt(secs)}`;

    // Check for completion
    if (state.running && secondsLeft <= 0) {
        saveCountdownState({ ...state, running: false, endTime: 0, pausedTime: 0 });

        // UI update
        const btn = document.getElementById('btn-timer-toggle');
        if (btn) {
            btn.innerHTML = '<i class="fa-solid fa-play"></i>';
            btn.classList.add('play');
            btn.classList.remove('pause');
        }

        display.textContent = "00:00";

        // Send Notification
        window.sendNotification("?뵒 Timer Finished!", "Your countdown timer has ended.");
    }

    // Also update button state in case modal was closed and reopened
    const btn = document.getElementById('btn-timer-toggle');
    if (btn) {
        if (state.running) {
            if (!btn.classList.contains('pause')) {
                btn.innerHTML = '<i class="fa-solid fa-pause"></i>';
                btn.classList.remove('play');
                btn.classList.add('pause');
            }
        } else {
            if (!btn.classList.contains('play')) {
                btn.innerHTML = '<i class="fa-solid fa-play"></i>';
                btn.classList.add('play');
                btn.classList.remove('pause');
            }
        }
    }
}

// --- STOPWATCH LOGIC ---

function getStopwatchState() {
    return {
        running: localStorage.getItem('stopwatch_running') === 'true',
        startTime: parseInt(localStorage.getItem('stopwatch_startTime') || '0'),
        accumulated: parseInt(localStorage.getItem('stopwatch_accumulated') || '0')
    };
}

function saveStopwatchState(state) {
    localStorage.setItem('stopwatch_running', state.running);
    localStorage.setItem('stopwatch_startTime', state.startTime);
    localStorage.setItem('stopwatch_accumulated', state.accumulated);
}

window.toggleStopwatch = () => {
    stopAlarm();
    const state = getStopwatchState();
    if (state.running) {
        // Pause
        stopKeepAlive();
        const now = Date.now();
        const elapsed = now - state.startTime;
        const total = state.accumulated + elapsed;
        saveStopwatchState({ running: false, startTime: 0, accumulated: total });
        const durationInput = document.getElementById('ex-duration');
        if (durationInput) durationInput.value = Math.ceil(total / 60000);
    } else {
        // Start
        startKeepAlive();
        saveStopwatchState({ running: true, startTime: Date.now(), accumulated: state.accumulated });
    }
    updateStopwatchDisplay();
};

window.resetStopwatch = () => {
    stopAlarm(); // Stop alarm on reset
    stopKeepAlive();
    saveStopwatchState({ running: false, startTime: 0, accumulated: 0 });
    updateStopwatchDisplay();

    // Reset Duration Input
    const durationInput = document.getElementById('ex-duration');
    if (durationInput) {
        durationInput.value = 0;
    }
};

function updateStopwatchDisplay() {
    const display = document.getElementById('timer-display');
    if (!display) return;

    const state = getStopwatchState();
    let totalMs = state.accumulated;
    if (state.running) {
        totalMs += (Date.now() - state.startTime);
    }

    const totalSeconds = Math.floor(totalMs / 1000);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    const fmt = (val) => val.toString().padStart(2, '0');
    display.textContent = `${fmt(mins)}:${fmt(secs)}`;

    const btn = document.getElementById('btn-timer-toggle');
    if (btn) {
        if (state.running) {
            btn.innerHTML = '<i class="fa-solid fa-pause"></i>';
            btn.classList.add('pause');
        } else {
            btn.innerHTML = '<i class="fa-solid fa-play"></i>';
            btn.classList.remove('pause');
        }
    }
};

// --- SCHEDULED ALARM (Background Support) ---
window.scheduledAlarmCtx = null;

function scheduleAlarm(seconds) {
    stopScheduledAlarm();
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        const ctx = new AudioContext();
        window.scheduledAlarmCtx = ctx;

        const now = ctx.currentTime;
        const startAt = now + seconds;

        // Schedule a sequence of beeps for 60 seconds (background friendly)
        for (let i = 0; i < 60; i++) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.type = 'square';
            osc.frequency.setValueAtTime(880, startAt + i);
            osc.frequency.setValueAtTime(1760, startAt + i + 0.1);

            gain.gain.setValueAtTime(0, startAt + i);
            gain.gain.linearRampToValueAtTime(0.1, startAt + i + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, startAt + i + 0.4);

            osc.start(startAt + i);
            osc.stop(startAt + i + 0.5);
        }
    } catch (e) {
        console.error("Failed to schedule alarm", e);
    }
}

function stopScheduledAlarm() {
    if (window.scheduledAlarmCtx) {
        try {
            window.scheduledAlarmCtx.close();
        } catch (e) { }
        window.scheduledAlarmCtx = null;
    }
}

// --- TEMPLATE MANAGEMENT ---
const defaultTemplates = []; // User requested to create their own (Empty Default)

function getTemplates() {
    let t = JSON.parse(localStorage.getItem('exercise_templates'));
    if (!t) {
        t = defaultTemplates;
        localStorage.setItem('exercise_templates', JSON.stringify(t));
    }
    return t;
}

function saveTemplate(tpl) {
    const list = getTemplates();
    tpl.id = Date.now();
    list.push(tpl);
    localStorage.setItem('exercise_templates', JSON.stringify(list));
    renderManageTemplatesList(); // Refresh list if open
}

function deleteTemplate(id) {
    if (!confirm('Delete this template?')) return;
    const list = getTemplates();
    const newList = list.filter(t => t.id != id);
    localStorage.setItem('exercise_templates', JSON.stringify(newList));

    // Reset form if deleting the currently edited item
    const btn = document.getElementById('btn-save-template');
    if (btn && btn.dataset.editId == id) {
        document.getElementById('new-tpl-name').value = '';
        document.getElementById('new-tpl-memo').value = '';
        btn.textContent = '+ Create Template';
        delete btn.dataset.editId;
        btn.style.background = 'var(--secondary-accent)';
    }

    renderManageTemplatesList(); // Refresh list
}

// Override existing applyExerciseTemplate with dynamic version
window.applyExerciseTemplate = (id) => {
    if (!id) return;
    const t = getTemplates().find(item => item.id == id);
    if (t) {
        document.getElementById('ex-activity').value = t.activity;
        // Apply memo if exists (look for textarea with name="memo" or create ID in openModal)
        // In openModal('exercise'), textarea name="memo". Let's give it an ID "ex-memo" usually or querySelector
        const memoField = document.querySelector('textarea[name="memo"]');
        if (memoField) memoField.value = t.memo || '';
    }
};

window.openManageTemplates = () => {
    openModal('manage_templates');
};

function renderManageTemplatesList() {
    const list = getTemplates();
    const container = document.getElementById('tpl-list-container');
    if (!container) return;

    container.innerHTML = '';
    if (list.length === 0) {
        container.innerHTML = '<p style="color:#aaa; text-align:center; padding:20px;">No templates yet. Create one below!</p>';
    }
    list.forEach(t => {
        container.innerHTML += `
            <div class="list-row-item" style="padding:10px 15px;">
                <div class="row-info">
                    <h4 style="font-size:0.95rem;">${t.name}</h4>
                    <p style="font-size:0.8rem;">${t.activity}</p>
                </div>
                <div style="display:flex; gap:10px;">
                    <button onclick="editTemplate(${t.id})" style="border:none; background:none; color:#74b9ff; cursor:pointer;"><i class="fa-solid fa-pen"></i></button>
                    <button onclick="deleteTemplate(${t.id})" style="border:none; background:none; color:#ff7675; cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
    `;
    });
}

// Hook to handle "Add Template" form submission inside Manage Modal
window.handleAddTemplateObj = (e) => {
    e.preventDefault();
    const name = document.getElementById('new-tpl-name').value;
    const activity = document.getElementById('new-tpl-activity').value;
    const memo = document.getElementById('new-tpl-memo').value;

    if (!name) {
        alert('Please fill in Template Name.');
        return;
    }

    const btn = document.getElementById('btn-save-template');
    const editId = btn ? btn.dataset.editId : null;

    if (editId) {
        const list = getTemplates();
        const idx = list.findIndex(t => t.id == editId);
        if (idx !== -1) {
            list[idx] = { ...list[idx], name, activity, memo };
            localStorage.setItem('exercise_templates', JSON.stringify(list));
            renderManageTemplatesList();
        }
        if (btn) {
            btn.textContent = '+ Create Template';
            delete btn.dataset.editId;
            btn.style.background = 'var(--secondary-accent)';
        }
    } else {
        saveTemplate({ name, activity, memo });
    }

    // Reset form
    document.getElementById('new-tpl-name').value = '';
    document.getElementById('new-tpl-memo').value = '';
};

window.editTemplate = (id) => {
    const list = getTemplates();
    const t = list.find(i => i.id == id);
    if (!t) return;

    document.getElementById('new-tpl-name').value = t.name;
    document.getElementById('new-tpl-activity').value = t.activity;
    document.getElementById('new-tpl-memo').value = t.memo || '';

    const btn = document.getElementById('btn-save-template');
    if (btn) {
        btn.textContent = 'Update Template';
        btn.dataset.editId = id;
        btn.style.background = '#00b894';
    }
};


// --- NOTIFICATIONS ---
window.requestNotificationPermission = () => {
    if (typeof Notification === 'undefined') {
        alert("This browser does not support desktop notifications or is in a non-secure context.");
        return;
    }
    if (Notification.permission === "granted") {
        window.sendNotification("Notifications Enabled!", "You will now receive alerts.");
        window.checkDailyNotifications();
    } else if (Notification.permission !== "denied") {
        Notification.requestPermission().then((permission) => {
            if (permission === "granted") {
                window.sendNotification("Notifications Enabled!", "You will now receive alerts.");
                window.checkDailyNotifications();
            }
        });
    }
};

window.playNotificationSound = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        const ctx = new AudioContext();

        const playTone = (freq, start, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);
            gain.gain.setValueAtTime(1.0, start); // Maximize volume (was 0.1)
            gain.gain.exponentialRampToValueAtTime(0.00001, start + duration);
            osc.start(start);
            osc.stop(start + duration);
        };

        const now = ctx.currentTime;
        playTone(880, now, 0.15);
        playTone(880, now + 0.2, 0.15);
        playTone(880, now + 0.4, 0.3);

        // Clean up context to prevent limit errors
        setTimeout(() => {
            if (ctx.state !== 'closed') ctx.close();
        }, 1000);
    } catch (e) {
        console.log('Sound play failed', e);
    }
};

window.sendNotification = (title, body) => {
    if (typeof Notification === 'undefined') return;
    window.playNotificationSound();
    if (Notification.permission === "granted") {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.ready.then(registration => {
                registration.showNotification(title, { body, vibrate: [200, 100, 200], requireInteraction: true });
            });
        } else if (typeof Notification !== 'undefined') {
            new Notification(title, { body, requireInteraction: true });
        }
    }
};

window.updateBriefingCategories = (key, value) => {
    const settings = JSON.parse(localStorage.getItem('daily_briefing_categories')) || { events: true, todo: true, habits: true, finance: true };
    settings[key] = value;
    localStorage.setItem('daily_briefing_categories', JSON.stringify(settings));
};

window.performDailyCleanup = (refreshUI = false) => {
    const d = new Date();
    const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    // 1. TODO CLEANUP
    const allTodos = DataManager.get('todo');
    const keptTodos = allTodos.filter(item => {
        // 1. Completed Tasks: Delete if completed before today
        if (item.completed) {
            if (item.completedDate && item.completedDate < todayStr) return false;
            return true;
        }
        // 2. Uncompleted Tasks: Delete if due date is before today
        if (item.dueDate && item.dueDate < todayStr) return false;

        return true;
    });

    // Reset Recurring To-Dos
    allTodos.forEach(item => {
        if (item.recurrence && item.recurrence !== 'none' && item.completed && item.completedDate < todayStr) {
            item.completed = false;
            delete item.completedDate;
        }
    });

    let todoChanged = false;
    if (keptTodos.length < allTodos.length) {
        DataManager.set('todo', keptTodos);
        todoChanged = true;
    }

    // 2. EVENT CLEANUP
    const allEvents = DataManager.get('events');
    const keptEvents = allEvents.filter(item => {
        if (item.type === 'capsule') return true; // Keep capsules
        const end = item.endDate || item.date || item.startDate;
        if (end && end < todayStr) return false;
        return true;
    });

    let eventsChanged = false;
    if (keptEvents.length < allEvents.length) {
        DataManager.set('events', keptEvents);
        eventsChanged = true;
    }

    if (refreshUI && (todoChanged || eventsChanged)) {
        const activeView = document.querySelector('.view-section.active');
        if (activeView) {
            if (activeView.id === 'view-todo' && todoChanged && Render.todo) Render.todo();
            if (activeView.id === 'view-events' && eventsChanged && Render.events) Render.events();
            if (activeView.id === 'view-dashboard' && Render.dashboard) Render.dashboard();
            if (activeView.id === 'view-calendar' && eventsChanged) renderCalendar();
        }
    }
};

window.checkDailyNotifications = () => {
    if (typeof Notification === 'undefined' || Notification.permission !== "granted") return;

    const now = new Date();
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();

    // 1. Get User Preferences (Start Time)
    const preferredTime = localStorage.getItem('daily_briefing_time') || '09:00';
    const [startHour, startMin] = preferredTime.split(':').map(Number);

    // 2. Quiet Hours Check (Before Start Time OR After 10 PM)
    if (currentHour < startHour || (currentHour === startHour && currentMin < startMin)) return;
    if (currentHour >= 22) return;

    // 3. Interval Check (Minimum 2 hours between notifications)
    const lastTs = parseInt(localStorage.getItem('last_auto_notification_ts') || '0');
    const diffMs = now.getTime() - lastTs;
    const intervalHours = parseInt(localStorage.getItem('notification_interval') || '2');
    const minInterval = intervalHours * 60 * 60 * 1000;

    if (diffMs < minInterval) return;

    // 4. Random Chance (2% per minute check -> Avg ~50 mins after interval)
    if (Math.random() > 0.02) return;

    // 5. Prepare Content
    const briefingCategories = JSON.parse(localStorage.getItem('daily_briefing_categories')) || { events: true, todo: true, habits: true, finance: true };
    const messages = [];
    const todayStr = now.toISOString().split('T')[0];

    // Habits (Priority in afternoon)
    if (briefingCategories.habits && currentHour >= 12) {
        let habitData = JSON.parse(localStorage.getItem('dash_habits_data'));
        if (habitData && habitData.date === todayStr) {
            const pending = habitData.items.filter(i => !i.done).length;
            if (pending > 0) messages.push({ title: "✨ Habit Check", body: `You have ${pending} habits left for today.` });
        }
    }

    // To-Do
    if (briefingCategories.todo) {
        const todos = DataManager.get('todo');
        const pendingTodos = todos.filter(t => !t.completed).length;
        if (pendingTodos > 0) messages.push({ title: "📝 To-Do Reminder", body: `You have ${pendingTodos} tasks remaining.` });
    }

    // Finance (If no logs today, Evening reminder)
    if (briefingCategories.finance && currentHour >= 18) {
        const finance = DataManager.get('finance');
        const hasLog = finance.some(f => f.date === todayStr);
        if (!hasLog) messages.push({ title: "?뮥 Finance Log", body: "Don't forget to record your expenses today!" });
    }

    // Companion (Always available filler)
    const companionMsgs = [
        "How are you feeling right now?",
        "Take a deep breath and stretch!",
        "Remember to drink some water.",
        "You are doing great!",
        "Time for a quick break?",
        "Have you written in your diary today?"
    ];

    // Add companion message to the pool (always add one option)
    messages.push({ title: "?맽 Companion", body: companionMsgs[Math.floor(Math.random() * companionMsgs.length)] });

    // Select Random Message
    const selected = messages[Math.floor(Math.random() * messages.length)];

    NotificationManager.send(selected.title, selected.body);
    localStorage.setItem('last_auto_notification_ts', now.getTime());
};

// ===============================================
// Dashboard Recent Items Rendering
// ===============================================

function renderDashboardRecentItems() {
    // Render recent todos (completed)
    const todos = window.getFilteredData('todo');
    const completedTodos = todos.filter(t => t.completed).slice(0, 3);
    const recentTodosContainer = document.getElementById('recent-todos');

    if (recentTodosContainer) {
        if (completedTodos.length === 0) {
            recentTodosContainer.innerHTML = '<div class="recent-items-empty">No completed tasks yet</div>';
        } else {
            recentTodosContainer.innerHTML = completedTodos.map(todo => `
                <div class="recent-item">
                    <div class="recent-item-text">${todo.title}</div>
                    <div class="recent-item-meta">${todo.category || ''}</div>
                </div>
            `).join('');
        }
    }

    // Render recent finance transactions
    const finance = window.getFilteredData('finance');
    const recentFinance = finance.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
    const recentFinanceContainer = document.getElementById('recent-finance');

    if (recentFinanceContainer) {
        if (recentFinance.length === 0) {
            recentFinanceContainer.innerHTML = '<div class="recent-items-empty">No transactions yet</div>';
        } else {
            recentFinanceContainer.innerHTML = recentFinance.map(item => {
                const amountClass = item.type === 'income' ? 'income' : 'expense';
                const amountPrefix = item.type === 'income' ? '+' : '-';
                return `
                    <div class="recent-item">
                        <div class="recent-item-text">${item.desc || item.category}</div>
                        <div class="recent-item-amount ${amountClass}">${amountPrefix}$${item.amount}</div>
                    </div>
                `;
            }).join('');
        }
    }

    // Render recent exercise
    const exercise = window.getFilteredData('exercise');
    const recentExercise = exercise.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3);
    const recentExerciseContainer = document.getElementById('recent-exercise');

    if (recentExerciseContainer) {
        if (recentExercise.length === 0) {
            recentExerciseContainer.innerHTML = '<div class="recent-items-empty">No workouts yet</div>';
        } else {
            recentExerciseContainer.innerHTML = recentExercise.map(item => `
                <div class="recent-item">
                    <div class="recent-item-text">${item.activity}</div>
                    <div class="recent-item-meta">${item.duration}m${item.distance ? ' 夷?' + item.distance + 'km' : ''}</div>
                </div>
            `).join('');
        }
    }
}

// Auto-refresh dashboard recent items when data changes
const originalDataManagerSet = DataManager.set;
DataManager.set = function (key, value) {
    originalDataManagerSet.call(this, key, value);
    if (['todo', 'finance', 'exercise'].includes(key)) {
        setTimeout(renderDashboardRecentItems, 100);
    }
};

const originalDataManagerAdd = DataManager.add;
DataManager.add = function (key, item) {
    originalDataManagerAdd.call(this, key, item);
    if (['todo', 'finance', 'exercise'].includes(key)) {
        setTimeout(renderDashboardRecentItems, 100);
    }
};

// --- DASHBOARD WIDGET HELPERS ---
window.renderHabitTracker = () => {
    const container = document.getElementById('habit-list');
    if (!container) return;

    const todayStr = new Date().toISOString().split('T')[0];
    let data = JSON.parse(localStorage.getItem('dash_habits_data'));

    if (!data) {
        data = { date: todayStr, items: [{ name: 'Drink Water', done: false }, { name: 'Read 10m', done: false }, { name: 'Stretch', done: false }] };
        localStorage.setItem('dash_habits_data', JSON.stringify(data));
    }

    // Reset if new day
    if (data.date !== todayStr) {
        data.items.forEach(i => i.done = false);
        data.date = todayStr;
        localStorage.setItem('dash_habits_data', JSON.stringify(data));
    }

    // Calculate Progress
    const total = data.items.length;
    const doneCount = data.items.filter(i => i.done).length;
    const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);

    let html = `
        <div style="margin-bottom:15px;">
            <div style="display:flex; justify-content:space-between; font-size:0.8rem; color:#b2bec3; margin-bottom:5px;">
                <span>Progress</span>
                <span>${percent}%</span>
            </div>
            <div style="width:100%; height:6px; background:#f1f2f6; border-radius:3px; overflow:hidden;">
                <div style="width:${percent}%; height:100%; background:linear-gradient(90deg, #00b894, #55efc4); transition:width 0.4s cubic-bezier(0.4, 0, 0.2, 1);"></div>
            </div>
        </div>
    `;

    html += data.items.map((item, idx) => `
        <div style="display:flex; align-items:center; justify-content:space-between; padding:10px; border-radius:12px; background:${item.done ? '#f8f9fa' : '#f5f6fa'}; transition:all 0.2s; margin-bottom:10px;">
            <div onclick="toggleHabit(${idx})" style="display:flex; align-items:center; gap:10px; cursor:pointer; flex:1;">
                <div style="width:22px; height:22px; border-radius:6px; border:2px solid ${item.done ? '#b2bec3' : '#dfe6e9'}; background:${item.done ? '#b2bec3' : 'transparent'}; display:flex; align-items:center; justify-content:center;">
                    ${item.done ? '<i class="fa-solid fa-check" style="color:white; font-size:0.8rem;"></i>' : ''}
                </div>
                <span style="font-size:0.95rem; font-weight:500; color:${item.done ? '#b2bec3' : '#2d3436'}; text-decoration:${item.done ? 'line-through' : 'none'}; font-style:${item.done ? 'italic' : 'normal'};">${item.done ? '// ' : ''}${item.name}</span>
            </div>
            <div style="display:flex; gap:5px;">
                <button onclick="event.stopPropagation(); editSingleHabit(${idx})" style="border:none; background:none; color:#b2bec3; cursor:pointer; padding:5px; transition:color 0.2s;" onmouseover="this.style.color='#74b9ff'" onmouseout="this.style.color='#b2bec3'"><i class="fa-solid fa-pen"></i></button>
                <button onclick="event.stopPropagation(); deleteHabit(${idx})" style="border:none; background:none; color:#b2bec3; cursor:pointer; padding:5px; transition:color 0.2s;" onmouseover="this.style.color='#ff7675'" onmouseout="this.style.color='#b2bec3'"><i class="fa-solid fa-xmark"></i></button>
            </div>
        </div>
    `).join('');

    container.innerHTML = html;
};

window.triggerConfetti = () => {
    if (typeof confetti === 'function') {
        confetti({
            particleCount: 150,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#6c5ce7', '#a29bfe', '#ff7675', '#55efc4']
        });
    } else {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.6.0/dist/confetti.browser.min.js';
        script.onload = () => {
            window.triggerConfetti();
        };
        document.body.appendChild(script);
    }
};

window.toggleHabit = (idx) => {
    let data = JSON.parse(localStorage.getItem('dash_habits_data'));
    if (data && data.items[idx]) {
        data.items[idx].done = !data.items[idx].done;
        localStorage.setItem('dash_habits_data', JSON.stringify(data));
        renderHabitTracker();
        if (typeof renderHabitTracker === 'function') renderHabitTracker();
        if (typeof renderDiaryHabits === 'function') renderDiaryHabits();
        if (data.items.every(i => i.done)) {
            triggerConfetti();
        }
    }
};

window.deleteHabit = (idx) => {
    let data = JSON.parse(localStorage.getItem('dash_habits_data'));
    if (data && data.items[idx]) {
        if (confirm('Delete this habit?')) {
            data.items.splice(idx, 1);
            localStorage.setItem('dash_habits_data', JSON.stringify(data));
            renderHabitTracker();
            if (typeof renderDiaryHabits === 'function') renderDiaryHabits();
        }
    }
};

window.editHabits = () => {
    let data = JSON.parse(localStorage.getItem('dash_habits_data')) || { items: [] };
    const currentNames = data.items.map(i => i.name).join(', ');
    const newNames = prompt("Enter 3 habits separated by comma:", currentNames);
    if (newNames) {
        const names = newNames.split(',').map(s => s.trim()).slice(0, 3);
        const newItems = names.map(n => {
            const existing = data.items.find(i => i.name === n);
            return { name: n, done: existing ? existing.done : false };
        });
        data.items = newItems;
        localStorage.setItem('dash_habits_data', JSON.stringify(data));
        renderHabitTracker();
    }
};

window.editSingleHabit = (idx) => {
    let data = JSON.parse(localStorage.getItem('dash_habits_data'));
    if (data && data.items[idx]) {
        const newName = prompt("Edit habit name:", data.items[idx].name);
        if (newName && newName.trim()) {
            data.items[idx].name = newName.trim();
            localStorage.setItem('dash_habits_data', JSON.stringify(data));
            renderHabitTracker();
        }
    }
};

window.editGoal = () => {
    let goalData = JSON.parse(localStorage.getItem('dash_goal_data')) || { title: 'Monthly Saving', current: 0, target: 1000, unit: '', step: 50 };
    const newTitle = prompt("Enter Goal Title:", goalData.title);
    if (newTitle !== null) {
        const newTarget = prompt("Enter Target Number:", goalData.target);
        if (newTarget !== null && !isNaN(newTarget)) {
            const newUnit = prompt("Enter Unit (e.g. $, kg, pages):", goalData.unit || '');
            const newStep = prompt("Enter Quick Add Amount (Step):", goalData.step || 50);

            goalData.title = newTitle;
            goalData.target = parseInt(newTarget);
            goalData.unit = newUnit !== null ? newUnit : (goalData.unit || '');
            goalData.step = newStep !== null && !isNaN(newStep) ? parseInt(newStep) : 50;

            localStorage.setItem('dash_goal_data', JSON.stringify(goalData));
            renderGoalTracker();
        }
    }
};

window.updateGoalProgress = (change) => {
    const defaults = { title: 'Monthly Saving', current: 0, target: 1000, unit: '', step: 50 };
    const loaded = JSON.parse(localStorage.getItem('dash_goal_data') || '{}');
    let goalData = { ...defaults, ...loaded };
    const oldPct = goalData.target > 0 ? (goalData.current / goalData.target) : 0;

    goalData.current += change;
    if (goalData.current < 0) goalData.current = 0;

    const newPct = goalData.target > 0 ? (goalData.current / goalData.target) : 0;

    localStorage.setItem('dash_goal_data', JSON.stringify(goalData));
    renderGoalTracker();

    if (newPct >= 1 && oldPct < 1) {
        window.triggerConfetti();
        if (window.showCompanionSpeech) window.showCompanionSpeech("Goal Reached! 🎉");
    }
};

window.customGoalAdd = () => {
    const val = prompt("Enter amount to add (use negative to subtract):");
    if (val !== null) {
        const num = parseInt(val);
        if (!isNaN(num)) {
            window.updateGoalProgress(num);
        }
    }
};

window.resetGoalProgress = () => {
    if (confirm('Reset current goal progress to 0?')) {
        const defaults = { title: 'Monthly Saving', current: 0, target: 1000, unit: '', step: 50 };
        const loaded = JSON.parse(localStorage.getItem('dash_goal_data') || '{}');
        let goalData = { ...defaults, ...loaded };
        goalData.current = 0;
        localStorage.setItem('dash_goal_data', JSON.stringify(goalData));
        window.renderGoalTracker();
    }
};

window.renderGoalTracker = () => {
    const card = document.getElementById('dash-goal-card');
    if (!card) return;

    const defaults = { title: 'Monthly Saving', current: 150, target: 500, unit: '', step: 50 };
    const loadedData = JSON.parse(localStorage.getItem('dash_goal_data') || '{}');
    let data = { ...defaults, ...loadedData };

    // Ensure numeric values to prevent errors
    data.current = Number(data.current) || 0;
    data.target = Number(data.target) || 0;
    if (!data.step) data.step = 50; // Default for legacy data

    const pct = data.target > 0 ? Math.min(100, Math.round((data.current / data.target) * 100)) : 0;
    const unit = data.unit || '';
    const step = data.step;
    const isCompleted = pct >= 100;

    card.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 15px;">
            <div style="display:flex; align-items:center; gap:12px;">
                <div style="width:42px; height:42px; border-radius:12px; background:${isCompleted ? '#00b894' : '#a29bfe'}; color:white; display:flex; align-items:center; justify-content:center; font-size:1.2rem; box-shadow:0 4px 10px rgba(0,0,0,0.1);">
                    <i class="fa-solid ${isCompleted ? 'fa-trophy' : 'fa-bullseye'}"></i>
                </div>
                <div>
                    <h3 style="font-size: 1rem; font-weight: 700; margin:0; color:var(--text-dark); line-height:1.2;">${data.title}</h3>
                    <p style="font-size: 0.8rem; color:var(--text-light); margin:0;">Target: ${data.target.toLocaleString()} ${unit}</p>
                </div>
            </div>
            <div style="display:flex; gap:6px;">
                <button onclick="resetGoalProgress()" title="Reset" style="width:32px; height:32px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; transition:all 0.2s; display:flex; align-items:center; justify-content:center;"><i class="fa-solid fa-rotate-left"></i></button>
                <button onclick="editGoal()" title="Edit" style="width:32px; height:32px; border:none; background:#f1f2f6; border-radius:8px; cursor:pointer; color:#636e72; transition:all 0.2s; display:flex; align-items:center; justify-content:center;"><i class="fa-solid fa-gear"></i></button>
            </div>
        </div>
        
        <div style="flex:1; display:flex; flex-direction:column; justify-content:center; padding:0 5px;">
            <div style="display:flex; align-items:baseline; justify-content:center; margin-bottom:8px;">
                <span style="font-size:2.4rem; font-weight:800; color:var(--text-dark); letter-spacing:-1px;">${data.current.toLocaleString()}</span>
                <span style="font-size:1rem; font-weight:600; color:#b2bec3; margin-left:6px;">${unit}</span>
            </div>
            
            <div style="position:relative; height:24px; background:#f1f2f6; border-radius:12px; overflow:hidden; margin-bottom:20px; box-shadow:inset 0 2px 5px rgba(0,0,0,0.03);">
                <div style="position:absolute; top:0; left:0; height:100%; width:${pct}%; background:linear-gradient(90deg, #6c5ce7, #a29bfe); border-radius:12px; transition:width 0.8s cubic-bezier(0.34, 1.56, 0.64, 1); box-shadow:0 2px 10px rgba(108, 92, 231, 0.3);">
                    ${pct > 12 ? `<span style="position:absolute; right:10px; top:50%; transform:translateY(-50%); color:white; font-size:0.75rem; font-weight:700; text-shadow:0 1px 2px rgba(0,0,0,0.2);">${pct}%</span>` : ''}
                </div>
            </div>

            <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px;">
                <button onclick="updateGoalProgress(-${step})" style="background:#fff5f5; border:1px solid #ffe3e3; padding:10px; border-radius:12px; cursor:pointer; font-weight:700; color:#ff7675; transition:all 0.2s; font-size:0.9rem; box-shadow:0 2px 5px rgba(255, 118, 117, 0.1);">- ${step}</button>
                <button onclick="updateGoalProgress(${step})" style="background:#e6fffa; border:1px solid #ccfbf1; padding:10px; border-radius:12px; cursor:pointer; font-weight:700; color:#00b894; transition:all 0.2s; font-size:0.9rem; box-shadow:0 2px 5px rgba(0, 184, 148, 0.1);">+ ${step}</button>
                <button onclick="window.customGoalAdd()" style="background:#f8f9fa; border:1px solid #e9ecef; padding:10px; border-radius:12px; cursor:pointer; font-weight:600; color:#636e72; transition:all 0.2s; font-size:0.9rem;">Custom</button>
            </div>
        </div>
    `;
};



// Initial render on page load
setTimeout(() => {
    // Restore Appearance
    if (localStorage.getItem('dark_mode') === 'true') document.body.classList.add('dark-mode');

    // Restore Theme
    const storedTheme = localStorage.getItem('app_theme');
    if (storedTheme && storedTheme !== 'default') {
        document.body.classList.add(`theme-${storedTheme}`);
    }

    const storedSize = localStorage.getItem('app_font_size');
    if (storedSize) document.documentElement.style.fontSize = `${storedSize}px`;

    renderDashboardRecentItems();
    NotificationManager.init();
}, 500);

// --- EXERCISE HELPERS ---
window.parseExerciseMemo = (text) => {
    let dist = 0, dur = 0, pace = 0; // pace in min/km

    // 1. Distance (e.g. 5k, 5.5km)
    const distMatch = text.match(/(\d+(\.\d+)?)\s*k/i);
    if (distMatch) dist = parseFloat(distMatch[1]);

    // 2. Duration (e.g. 40m, 40min) - exclude 'min/km'
    const durMatch = text.match(/(\d+)\s*(?:m|min|mins)\b/i);
    if (durMatch) dur = parseInt(durMatch[1]);

    // 3. Pace (e.g. 6:30, 6'30)
    const paceMatch = text.match(/(\d+):'/);
    if (paceMatch) {
        pace = parseInt(paceMatch[1]) + parseInt(paceMatch[2]) / 60;
    }

    return { dist, dur, pace };
};

window.updateExerciseLiveStats = (text) => {
    const stats = window.parseExerciseMemo(text);
    let { dist, dur, pace } = stats;

    // Auto-calculate missing variable
    if (dist && pace && !dur) {
        dur = Math.round(dist * pace);
        const durInput = document.getElementById('ex-duration');
        if (durInput) durInput.value = dur;
    } else if (dur && pace && !dist) {
        dist = parseFloat((dur / pace).toFixed(2));
    } else if (dist && dur && !pace) {
        pace = dur / dist;
    }

    // Update UI
    const display = document.getElementById('ex-live-stats');
    if (display) {
        let html = '';
        if (dist) html += `<span style="background:#e3f2fd; color:#0984e3; padding:2px 8px; border-radius:10px; font-size:0.75rem; margin-left:5px; font-weight:600;"><i class="fa-solid fa-route"></i> ${dist}km</span>`;
        if (dur) html += `<span style="background:#fff3e0; color:#e67e22; padding:2px 8px; border-radius:10px; font-size:0.75rem; margin-left:5px; font-weight:600;"><i class="fa-regular fa-clock"></i> ${dur}m</span>`;
        if (pace) {
            const pMin = Math.floor(pace);
            const pSec = Math.round((pace - pMin) * 60);
            html += `<span style="background:#e8f5e9; color:#00b894; padding:2px 8px; border-radius:10px; font-size:0.75rem; margin-left:5px; font-weight:600;"><i class="fa-solid fa-stopwatch"></i> ${pMin}'${pSec.toString().padStart(2, '0')}"/km</span>`;
        }
        display.innerHTML = html;
    }
};

window.showWeeklyRunningStats = (viewType = 'weekly') => {
    const list = window.getFilteredData('exercise');

    let startDate;
    let periodLabel;

    if (viewType === 'monthly') {
        const now = new Date();
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        periodLabel = 'This Month';
    } else {
        startDate = getGlobalStartOfWeek();
        periodLabel = 'This Week';
    }

    // Filter for Running activity
    const runningLogs = list.filter(item => {
        const d = parseLocalDate(item.date);
        return item.activity === 'Running' && d >= startDate;
    });

    const totalDist = runningLogs.reduce((sum, item) => sum + (parseFloat(item.distance) || 0), 0);
    const totalTime = runningLogs.reduce((sum, item) => sum + (parseInt(item.duration) || 0), 0);

    let avgPace = "0'00\"";
    if (totalDist > 0) {
        const paceDec = totalTime / totalDist;
        const pMin = Math.floor(paceDec);
        const pSec = Math.round((paceDec - pMin) * 60);
        avgPace = `${pMin}'${pSec.toString().padStart(2, '0')}"`;
    }

    const modal = document.getElementById('universal-modal');
    modal.classList.remove('hidden');
    document.getElementById('modal-title').textContent = 'Running Stats';

    const html = `
        <div style="display:flex; justify-content:center; gap:10px; margin-bottom:20px; background:#f8f9fa; padding:5px; border-radius:20px; width:fit-content; margin-left:auto; margin-right:auto;">
            <button onclick="showWeeklyRunningStats('weekly')" style="padding:6px 16px; border-radius:15px; border:none; cursor:pointer; font-size:0.85rem; font-weight:600; transition:all 0.2s; ${viewType === 'weekly' ? 'background:var(--secondary-accent); color:white; box-shadow:0 2px 5px rgba(0,0,0,0.1);' : 'background:transparent; color:#636e72;'}">Weekly</button>
            <button onclick="showWeeklyRunningStats('monthly')" style="padding:6px 16px; border-radius:15px; border:none; cursor:pointer; font-size:0.85rem; font-weight:600; transition:all 0.2s; ${viewType === 'monthly' ? 'background:var(--secondary-accent); color:white; box-shadow:0 2px 5px rgba(0,0,0,0.1);' : 'background:transparent; color:#636e72;'}">Monthly</button>
        </div>

        <div style="display:grid; grid-template-columns: 1fr 1fr 1fr; gap:10px; text-align:center; margin-bottom:20px;">
            <div style="background:#f8f9fa; padding:15px 10px; border-radius:15px;">
                <div style="font-size:0.75rem; color:#7f8c8d; margin-bottom:5px;">Distance</div>
                <div style="font-size:1.1rem; font-weight:800; color:#2d3436;">${totalDist.toFixed(1)} <span style="font-size:0.7rem;">km</span></div>
            </div>
            <div style="background:#f8f9fa; padding:15px 10px; border-radius:15px;">
                <div style="font-size:0.75rem; color:#7f8c8d; margin-bottom:5px;">Time</div>
                <div style="font-size:1.1rem; font-weight:800; color:#2d3436;">${totalTime} <span style="font-size:0.7rem;">min</span></div>
            </div>
            <div style="background:#f8f9fa; padding:15px 10px; border-radius:15px;">
                <div style="font-size:0.75rem; color:#7f8c8d; margin-bottom:5px;">Avg Pace</div>
                <div style="font-size:1.1rem; font-weight:800; color:#00b894;">${avgPace}</div>
            </div>
        </div>
        <div style="max-height:300px; overflow-y:auto;">
            <h4 style="font-size:0.85rem; margin-bottom:10px; color:#636e72; font-weight:700;">History (${periodLabel})</h4>
            ${runningLogs.length === 0 ? `<p style="color:#bdc3c7; text-align:center; font-size:0.9rem;">No running records ${periodLabel.toLowerCase()}.</p>` :
            runningLogs.sort((a, b) => new Date(b.date) - new Date(a.date)).map(item => {
                const p = item.distance ? (item.duration / item.distance) : 0;
                const pMin = Math.floor(p);
                const pSec = Math.round((p - pMin) * 60);
                const paceStr = item.distance ? `${pMin}'${pSec.toString().padStart(2, '0')}"` : '-';
                return `
                    <div style="display:flex; justify-content:space-between; padding:12px 5px; border-bottom:1px solid #f1f2f6; align-items:center;">
                        <span style="font-size:0.85rem; color:#2d3436; font-weight:500;">${item.date.substring(5)}</span>
                        <span style="font-size:0.85rem; color:#636e72;">${item.distance}km / ${item.duration}m</span>
                        <span style="font-size:0.85rem; font-weight:700; color:#00b894;">${paceStr}</span>
                    </div>
                  `;
            }).join('')
        }
        </div>
    `;

    document.getElementById('modal-body').innerHTML = html;
    document.querySelector('.modal-footer').style.display = 'none';

    const closeBtn = document.querySelector('.close-btn');
    const oldClose = closeBtn.onclick;
    closeBtn.onclick = () => {
        window.closeModal();
        document.querySelector('.modal-footer').style.display = 'flex';
        closeBtn.onclick = oldClose;
    };
};

window.setExerciseFilter = (val) => {
    window.exerciseFilter = val;
    if (ViewRender.exercise) ViewRender.exercise();
};

window.toggleExerciseMonth = (month) => {
    const header = event.currentTarget;
    const content = document.getElementById(`ex-month-content-${month}`);
    if (header && content) {
        const isCollapsed = content.classList.toggle('collapsed');
        header.classList.toggle('collapsed');
    }
};

// --- WEATHER WIDGET LOGIC ---
window.renderWeather = () => {
    const card = document.getElementById('dash-weather-card');
    if (!card) return;

    if (!navigator.geolocation) {
        card.innerHTML = '<div style="padding:10px; text-align:center; font-size:0.8rem; opacity:0.8;">Geolocation not supported</div>';
        return;
    }

    navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
            const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
            const data = await res.json();
            const w = data.current_weather;

            let icon = 'fa-sun';
            let desc = 'Clear';
            const code = w.weathercode;

            // WMO Weather interpretation
            if (code >= 1 && code <= 3) { icon = 'fa-cloud-sun'; desc = 'Partly Cloudy'; }
            else if (code === 45 || code === 48) { icon = 'fa-smog'; desc = 'Foggy'; }
            else if (code >= 51 && code <= 67) { icon = 'fa-cloud-rain'; desc = 'Rain'; }
            else if (code >= 71 && code <= 77) { icon = 'fa-snowflake'; desc = 'Snow'; }
            else if (code >= 80 && code <= 82) { icon = 'fa-cloud-showers-heavy'; desc = 'Showers'; }
            else if (code >= 95) { icon = 'fa-bolt'; desc = 'Thunderstorm'; }

            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start; z-index:2; position:relative; height:100%;">
                    <div style="display:flex; flex-direction:column; justify-content:center;">
                        <h3 style="font-size:0.9rem; font-weight:600; margin:0; opacity:0.9; text-transform:uppercase; letter-spacing:1px;">Weather</h3>
                        <div style="font-size:2.8rem; font-weight:800; margin:5px 0; line-height:1;">${Math.round(w.temperature)}°C</div>
                        <div style="font-size:0.95rem; font-weight:500; opacity:0.9;"><i class="fa-solid ${icon}"></i> ${desc}</div>
                    </div>
                    <div style="font-size:4rem; opacity:0.2; position:absolute; right:-10px; bottom:-20px;"><i class="fa-solid ${icon}"></i></div>
                </div>
            `;
        } catch (e) {
            card.innerHTML = '<div style="padding:10px; text-align:center; font-size:0.8rem; opacity:0.8;">Weather unavailable</div>';
        }
    }, (err) => {
        card.innerHTML = '<div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100%; text-align:center; color:white;"><i class="fa-solid fa-location-slash" style="font-size:1.5rem; margin-bottom:10px; opacity:0.6;"></i><p style="font-size:0.8rem; margin:0;">Location access needed</p></div>';
    }, { timeout: 20000, enableHighAccuracy: false, maximumAge: 600000 });
};

window.toggleExTool = (tool, btn) => {
    // 1. Identify sections
    const tplSection = document.getElementById('tool-template');
    const timerSection = document.getElementById('tool-timer-stopwatch');

    // 2. Identify buttons
    const tplBtn = document.getElementById('btn-tool-template');
    const swBtn = document.getElementById('btn-tool-stopwatch');
    const tmBtn = document.getElementById('btn-tool-timer');

    // Helper to close all
    const closeAll = () => {
        if (tplSection) tplSection.style.display = 'none';
        if (timerSection) timerSection.style.display = 'none';
        if (tplBtn) tplBtn.classList.remove('active');
        if (swBtn) swBtn.classList.remove('active');
        if (tmBtn) tmBtn.classList.remove('active');
    };

    // 3. Logic
    if (tool === 'template') {
        if (tplSection.style.display === 'block') {
            closeAll();
        } else {
            closeAll();
            tplSection.style.display = 'block';
            btn.classList.add('active');
        }
    } else if (tool === 'stopwatch' || tool === 'timer') {
        const targetMode = tool === 'stopwatch' ? 'stopwatch' : 'countdown';
        if (timerSection.style.display === 'block' && window.timerMode === targetMode) {
            closeAll();
        } else {
            closeAll();
            timerSection.style.display = 'block';
            btn.classList.add('active');
            if (window.timerMode !== targetMode) {
                window.timerMode = targetMode;
                window.updateTimerUIState();
            }
        }
    }
};

window.moveWanderingCompanion = () => {
    const el = document.getElementById('wandering-companion');
    const inner = document.getElementById('companion-inner');
    if (!el || !inner) return;

    // Check House Mode Expiry
    if (localStorage.getItem('companion_house_mode') === 'true') {
        const endTime = parseInt(localStorage.getItem('house_sleep_end') || '0');
        if (Date.now() > endTime) {
            localStorage.removeItem('companion_house_mode');
            localStorage.removeItem('house_sleep_end');
            window.renderWanderingCompanion();

            // Add Stretch Animation on Wake up
            const newInner = document.getElementById('companion-inner');
            if (newInner) {
                newInner.classList.add('pet-stretching');
                setTimeout(() => newInner.classList.remove('pet-stretching'), 2000);
            }
            window.showCompanionSpeech("Good nap! 💤");
        } else {
            if (!inner.classList.contains('pet-sleeping')) inner.classList.add('pet-sleeping');
            if (!inner.querySelector('.zzz-bubble')) {
                const zzz = document.createElement('div');
                zzz.className = 'zzz-bubble';
                zzz.textContent = 'Zzz';
                inner.appendChild(zzz);
            }
            return;
        }
    }

    const icon = inner.querySelector('i');
    const isSvg = inner.querySelector('svg');

    const isSitting = localStorage.getItem('companion_sit_mode') === 'true';
    const now = new Date();
    const hour = now.getHours();
    const isNight = hour >= 23 || hour < 7;
    const isDark = document.body.classList.contains('dark-mode');
    const isIdle = !window.lastInteractionTime || (Date.now() - window.lastInteractionTime > 10000);

    const action = Math.random();

    // Clean up previous states
    inner.classList.remove('pet-walking', 'pet-sleeping', 'pet-hungry', 'pet-surprised', 'pet-grooming', 'pet-stretching', 'pet-wiggle', 'pet-rolling', 'pet-spinning', 'pet-heart-effect', 'pet-twitch-ears', 'pet-head-tilt');

    const faceGroups = ['face-sleep', 'face-hungry', 'face-surprised', 'face-heart', 'face-playful', 'face-shy', 'face-bored', 'cat-blush', 'face-default'];
    faceGroups.forEach(g => {
        const group = inner.querySelector(`.${g}`);
        if (group) group.style.display = 'none';
    });

    if (icon) icon.classList.remove('pet-walking-icon', 'pet-sleeping');
    const zzz = inner.querySelector('.zzz-bubble');
    if (zzz) zzz.remove();
    const food = inner.querySelector('.hungry-bubble');
    if (food) food.remove();

    let currentFace = 'face-default';
    let sleepProb = 0.1; // Reduced from 0.25
    if (isDark) sleepProb = 0.3; // Reduced from 0.7
    if (isNight) sleepProb = 0.5; // Reduced from 1.0 (Keep moving even at night for user)

    if (isSitting) {
        if (action < sleepProb) {
            if (icon) icon.classList.add('pet-sleeping');
            if (isSvg) {
                inner.classList.add('pet-sleeping');
                currentFace = 'face-sleep';
            }
            if (!inner.querySelector('.zzz-bubble')) {
                const zzz = document.createElement('div');
                zzz.className = 'zzz-bubble';
                zzz.textContent = 'Zzz';
                inner.appendChild(zzz);
            }
            if (isDark) {
                const house = document.createElement('div');
                house.className = 'dark-mode-house';
                house.textContent = '🌙';
                house.style.cssText = "position:absolute; bottom:-10px; left:50%; transform:translateX(-50%); font-size:5rem; z-index:5; filter:drop-shadow(0 5px 10px rgba(0,0,0,0.2));";
                inner.appendChild(house);
                if (isSvg) isSvg.style.opacity = '0';
            }
            if (isDark && isIdle) {
                localStorage.setItem('companion_house_mode', 'true');
                localStorage.setItem('house_sleep_end', Date.now() + 300000);
                window.renderWanderingCompanion();
                return;
            }
        } else {
            if (Math.random() < 0.4 && isSvg) {
                inner.classList.add('pet-grooming');
                currentFace = 'face-shy';
            }
        }
        const faceEl = inner.querySelector(`.${currentFace}`);
        if (faceEl) faceEl.style.display = 'block';
        return;
    }

    if (action < sleepProb) {
        if (icon) icon.classList.add('pet-sleeping');
        if (isSvg) {
            inner.classList.add('pet-sleeping');
            currentFace = 'face-sleep';
        }
        if (!inner.querySelector('.zzz-bubble')) {
            const zzz = document.createElement('div');
            zzz.className = 'zzz-bubble';
            zzz.textContent = 'Zzz';
            inner.appendChild(zzz);
        }
        if (isDark) {
            const house = document.createElement('div');
            house.className = 'dark-mode-house';
            house.textContent = '🏠';
            house.style.cssText = "position:absolute; bottom:-10px; left:50%; transform:translateX(-50%); font-size:5rem; z-index:5; filter:drop-shadow(0 5px 10px rgba(0,0,0,0.2));";
            inner.appendChild(house);
            if (isSvg) isSvg.style.opacity = '0';
        }
        if (isDark && isIdle) {
            localStorage.setItem('companion_house_mode', 'true');
            localStorage.setItem('house_sleep_end', Date.now() + 300000);
            window.renderWanderingCompanion();
            return;
        }

    } else if (action < sleepProb + 0.1) { // Reduced hungry prob
        if (isSvg) {
            inner.classList.add('pet-hungry');
            currentFace = 'face-hungry';
        }
        const b = document.createElement('div');
        b.className = 'hungry-bubble';
        b.textContent = '🍔';
        inner.appendChild(b);
    } else if (action < sleepProb + 0.3) {
        const idleRand = Math.random();
        if (idleRand < 0.3) {
            // Replaced Heart Face with Playful Face
            currentFace = 'face-playful';
            window.showCompanionSpeech('Love you! ❤️');
        } else if (idleRand < 0.6) {
            if (isSvg) {
                inner.classList.add('pet-grooming');
                currentFace = 'face-shy';
            }
        } else if (idleRand < 0.7) {
            if (isSvg) {
                inner.classList.add('pet-head-tilt');
                currentFace = 'face-default';
            }
        } else {
            if (isSvg) {
                inner.classList.add('pet-twitch-ears');
                currentFace = 'face-default';
            }
        }
    } else if (action < sleepProb + 0.4) {
        const expRand = Math.random();
        if (isSvg) {
            if (expRand < 0.4) {
                currentFace = 'face-playful';
                inner.classList.add('pet-heart-effect');
            } else if (expRand < 0.7) {
                currentFace = 'face-playful';
            } else {
                currentFace = 'face-bored';
            }
        }
    } else if (action < sleepProb + 0.5) {
        const bhvRand = Math.random();
        if (bhvRand < 0.5) {
            inner.classList.add('pet-rolling');
            currentFace = 'face-playful';
            window.showCompanionSpeech('Roll! 🌀');
        } else {
            inner.classList.add('pet-spinning');
            currentFace = 'face-playful';
            window.showCompanionSpeech('Tail! 🐕✨');
        }
    } else {
        // WALK (Increased walking chance)
        if (icon) icon.classList.add('pet-walking-icon');
        if (isSvg) {
            inner.classList.add('pet-walking');
            currentFace = 'face-default';
        }

        const margin = 120;
        const maxX = Math.max(20, window.innerWidth - margin);
        const maxY = Math.max(20, window.innerHeight - margin);
        const newX = Math.max(margin / 2, Math.random() * maxX);
        const newY = Math.max(margin / 2, Math.random() * maxY);

        const currentX = parseFloat(el.style.left) || 0;

        if (newX > currentX) inner.style.transform = 'scaleX(-1)';
        else inner.style.transform = 'scaleX(1)';

        // Correct Speed: Slow(8s) or Fast(3s) based on probability
        const isFast = Math.random() < 0.3;
        const moveTime = isFast ? 3 : 8;

        el.style.transition = `top ${moveTime}s ease-in-out, left ${moveTime}s ease-in-out`;
        el.style.left = `${newX}px`;
        el.style.top = `${newY}px`;
    }

    const finalFaceEl = inner.querySelector(`.${currentFace}`);
    if (finalFaceEl) {
        faceGroups.forEach(g => {
            const group = inner.querySelector(`.${g}`);
            if (group) group.style.display = 'none';
        });
        finalFaceEl.style.display = 'block';
    }
};

window.initWanderingCompanion();

// --- GLOBAL CONTEXT MENU INTERCEPTOR ---
document.addEventListener('contextmenu', (e) => {
    // Block context menu on any button with btn-secondary class or that looks like a cancel button
    const target = e.target.closest('.btn-secondary, .close-btn, [onclick*="closeModal"]');
    if (target) {
        e.preventDefault();
        return false;
    }
}, true);

// UI Initialization
document.addEventListener('DOMContentLoaded', () => {
    // Sidebar Toggle
    const sidebarToggleBtn = document.getElementById('sidebar-toggle');
    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', () => window.toggleSidebar());
    }

    // Initialize Settings if visible
    if (Render.settings && document.getElementById('settings-category-list')) {
        Render.settings();
    }
});

// --- NOTEBOOK FUNCTIONALITY ---
window.notebookState = {
    isDrawing: false,
    currentTool: 'pen',
    lastX: 0,
    lastY: 0
};

window.initNotebook = () => {
    const bgImg = document.getElementById('notebook-bg-img');
    const canvas = document.getElementById('notebook-canvas');
    if (!bgImg || !canvas) return;

    // Wait for image to load if not already
    if (bgImg.complete) {
        setupCanvas();
    } else {
        bgImg.onload = setupCanvas;
    }

    function setupCanvas() {
        const dpr = window.devicePixelRatio || 1;
        const rect = bgImg.getBoundingClientRect();

        // If canvas is already sized correctly, skip to avoid clearing
        if (canvas.width === rect.width * dpr && canvas.height === rect.height * dpr) return;

        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;

        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }
};

window.setTool = (tool) => {
    window.notebookState.currentTool = tool;
    document.querySelectorAll('.btn-tool').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById('btn-tool-' + tool);
    if (btn) btn.classList.add('active');
};

window.clearCanvas = () => {
    const canvas = document.getElementById('notebook-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    // Clear using logical coordinates or physical? 
    // clearRect affects the transformer state.
    // Since we scaled by DPR, we clear using logical dimensions (CSS pixels)
    const rect = canvas.getBoundingClientRect();
    ctx.clearRect(0, 0, rect.width, rect.height);
};

window.saveNotebookPage = () => {
    const canvas = document.getElementById('notebook-canvas');
    const bg = document.getElementById('notebook-bg-img');
    if (!canvas || !bg) return;

    // Create a temp canvas to merge
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const ctx = tempCanvas.getContext('2d');

    // Draw BG
    ctx.drawImage(bg, 0, 0, tempCanvas.width, tempCanvas.height);
    // Draw Lines
    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement('a');
    link.download = 'my-notebook-page.png';
    link.href = tempCanvas.toDataURL();
    link.click();
};

// Canvas Event Listeners
const nbCanvas = document.getElementById('notebook-canvas');
if (nbCanvas) {
    nbCanvas.addEventListener('pointerdown', startDrawing);
    nbCanvas.addEventListener('pointermove', notebookDraw);
    nbCanvas.addEventListener('pointerup', stopDrawing);
    nbCanvas.addEventListener('pointerout', stopDrawing);

    // Apple Pencil Double Tap (Simulated via Double Click on Canvas)
    nbCanvas.addEventListener('dblclick', (e) => {
        if (e.pointerType === 'pen') {
            e.preventDefault();
            const newTool = window.notebookState.currentTool === 'eraser' ? 'pen' : 'eraser';
            window.setTool(newTool);
        }
    });

    // Prevent touch scrolling and selection on canvas
    nbCanvas.style.touchAction = 'none';
    nbCanvas.addEventListener('contextmenu', e => e.preventDefault());
    nbCanvas.addEventListener('touchstart', e => {
        // Prevent default touch actions (like long-press for menu, scrolling, zooming)
        // Since we handle drawing via Pointer Events, this stops the browser from interfering
        if (e.cancelable) {
            e.preventDefault();
        }
    }, { passive: false });
}

function startDrawing(e) {
    // Restrict to Pen Only for palm rejection
    if (e.pointerType !== 'pen') return;

    // Only draw if left mouse or pen/touch
    if (e.button !== 0 && e.button !== -1 && e.button !== 5) return;
    e.preventDefault(); // Prevent text selection/context menu on start

    window.notebookState.isDrawing = true;
    const { x, y } = getCoordinates(e);
    window.notebookState.lastX = x;
    window.notebookState.lastY = y;

    const canvas = document.getElementById('notebook-canvas');
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
}

function notebookDraw(e) {
    if (!window.notebookState.isDrawing || e.pointerType !== 'pen') return;
    e.preventDefault();

    const canvas = document.getElementById('notebook-canvas');
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();

    const baseWidth = parseInt(document.getElementById('pen-width').value) || 2;

    if (window.notebookState.currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = baseWidth * 5; // Eraser is bigger
    } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = document.getElementById('pen-color').value;
        ctx.lineWidth = baseWidth;
    }

    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];

    events.forEach(evt => {
        const x = evt.clientX - rect.left;
        const y = evt.clientY - rect.top;

        if (window.notebookState.currentTool === 'pen') {
            const midX = (window.notebookState.lastX + x) / 2;
            const midY = (window.notebookState.lastY + y) / 2;

            ctx.quadraticCurveTo(window.notebookState.lastX, window.notebookState.lastY, midX, midY);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(midX, midY);
        } else {
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x, y);
        }
        window.notebookState.lastX = x;
        window.notebookState.lastY = y;
    });
}

function stopDrawing() {
    window.notebookState.isDrawing = false;
    const canvas = document.getElementById('notebook-canvas');
    const ctx = canvas.getContext('2d');
    ctx.beginPath();
}

function getCoordinates(e) {
    const canvas = document.getElementById('notebook-canvas');
    const rect = canvas.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

// Bind to Notebook MenuItem
document.addEventListener('click', (e) => {
    const target = e.target.closest('.menu-item');
    if (target && target.dataset.target === 'view-notebook') {
        // UI switching is handled by existing logic (hopefully)
        // We just ensure canvas is ready
        setTimeout(window.initNotebook, 100);
    }
});

// Also init on load if it happened to be active (persisted state)
if (document.querySelector('#view-notebook.active')) {
    window.initNotebook();
}


// Explicitly handle Notebook View Switching to ensure it works
document.addEventListener('click', (e) => {
    const target = e.target.closest('.menu-item');
    if (target && target.dataset.target === 'view-notebook') {
        e.preventDefault();
        // Hide all views
        document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
        // Show notebook
        const noteView = document.getElementById('view-notebook');
        if (noteView) noteView.classList.remove('hidden');

        // Update menu active state
        document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
        target.classList.add('active');

        // Close sidebar on mobile if needed
        if (window.innerWidth <= 768) {
            const sidebar = document.querySelector('.sidebar');
            const overlay = document.getElementById('sidebar-overlay');
            if (sidebar) sidebar.classList.add('collapsed');
            if (overlay) overlay.classList.remove('active');
        }

        // Init canvas
        setTimeout(window.initNotebook, 100);

        // Apply no-select to entire main content for notebook palm rejection
        document.querySelector('.main-content').classList.add('no-select-all');
        document.querySelector('.main-content').oncontextmenu = (e) => e.preventDefault();
    } else if (target && target.dataset.target !== 'view-notebook') {
        // Remove no-select when leaving notebook
        document.querySelector('.main-content').classList.remove('no-select-all');
        document.querySelector('.main-content').oncontextmenu = null;
    }
});

// --- STICKY NOTE RESIZE HELPER (With Content Scaling) ---
window.enableStickyResize = (element, id) => {
    let handle = element.querySelector('.sticky-resize-handle');
    if (!handle) {
        handle = document.createElement('div');
        handle.className = 'sticky-resize-handle';
        handle.style.cssText = 'position:absolute; bottom:0; right:0; width:25px; height:25px; cursor:nwse-resize; z-index:20; background: linear-gradient(135deg, transparent 50%, rgba(0,0,0,0.1) 50%); border-bottom-right-radius: 0; touch-action: none;';
        handle.ondragstart = () => false;

        element.appendChild(handle);

        const startResize = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const startX = e.clientX || e.touches[0].clientX;
            const startY = e.clientY || e.touches[0].clientY;
            const startWidth = element.offsetWidth;
            const startHeight = element.offsetHeight;

            const doDrag = (e) => {
                const clientX = e.clientX || e.touches[0].clientX;
                const clientY = e.clientY || e.touches[0].clientY;
                const newW = Math.max(150, startWidth + (clientX - startX));
                const newH = Math.max(150, startHeight + (clientY - startY));
                element.style.width = newW + 'px';
                element.style.height = newH + 'px';

                // Scale content font size based on width (Base ~150px -> 1.5rem-ish)
                const fontSize = Math.max(14, newW / 10);
                element.style.fontSize = fontSize + 'px';
            };

            const stopDrag = () => {
                document.removeEventListener('mousemove', doDrag);
                document.removeEventListener('mouseup', stopDrag);
                document.removeEventListener('touchmove', doDrag);
                document.removeEventListener('touchend', stopDrag);

                // Save new size and font size to DataManager
                const list = DataManager.get('todo');
                const item = list.find(i => i.id == id);
                if (item) {
                    item.width = element.style.width;
                    item.height = element.style.height;
                    item.fontSize = element.style.fontSize;
                    DataManager.set('todo', list);
                }
            };

            document.addEventListener('mousemove', doDrag);
            document.addEventListener('mouseup', stopDrag);
            document.addEventListener('touchmove', doDrag, { passive: false });
            document.addEventListener('touchend', stopDrag);
        };

        handle.addEventListener('mousedown', startResize);
        handle.addEventListener('touchstart', startResize, { passive: false });
        handle.addEventListener('click', e => e.stopPropagation());
    }
};

// --- STICKY NOTE DRAG HELPER ---
window.enableStickyDrag = (element, id) => {
    let isDragging = false;
    let startX, startY, initialLeft, initialTop;

    element.ondragstart = () => false;

    const startDrag = (e) => {
        // Ignore if clicking on resize handle or buttons
        if (e.target.closest('.sticky-resize-handle') ||
            e.target.closest('button') ||
            e.target.closest('i') ||
            e.target.closest('input')) return;

        e.preventDefault();

        isDragging = true;
        element.dataset.isDragging = 'false'; // Reset drag flag

        // Bring to front
        element.style.zIndex = 100;

        // Convert to absolute if not already (first drag)
        if (window.getComputedStyle(element).position !== 'absolute') {
            const rect = element.getBoundingClientRect();
            const parentRect = element.parentElement.getBoundingClientRect();
            element.style.position = 'absolute';
            element.style.left = (rect.left - parentRect.left) + 'px';
            element.style.top = (rect.top - parentRect.top) + 'px';
            element.style.margin = '0';
        }

        startX = e.clientX || e.touches[0].clientX;
        startY = e.clientY || e.touches[0].clientY;
        initialLeft = parseFloat(element.style.left) || 0;
        initialTop = parseFloat(element.style.top) || 0;

        document.addEventListener('mousemove', doDrag);
        document.addEventListener('touchmove', doDrag, { passive: false });
        document.addEventListener('mouseup', stopDrag);
        document.addEventListener('touchend', stopDrag);
    };

    const doDrag = (e) => {
        if (!isDragging) return;
        const clientX = e.clientX || e.touches[0].clientX;
        const clientY = e.clientY || e.touches[0].clientY;

        if (Math.abs(clientX - startX) > 5 || Math.abs(clientY - startY) > 5) {
            element.dataset.isDragging = 'true'; // Mark as dragged to prevent click event
        }

        e.preventDefault();
        const dx = clientX - startX;
        const dy = clientY - startY;
        element.style.left = (initialLeft + dx) + 'px';
        element.style.top = (initialTop + dy) + 'px';
    };

    const stopDrag = () => {
        if (!isDragging) return;
        isDragging = false;
        element.style.zIndex = 10;

        document.removeEventListener('mousemove', doDrag);
        document.removeEventListener('touchmove', doDrag);
        document.removeEventListener('mouseup', stopDrag);
        document.removeEventListener('touchend', stopDrag);

        // Save position
        const list = DataManager.get('todo');
        const item = list.find(i => i.id == id);
        if (item) {
            item.x = parseFloat(element.style.left);
            item.y = parseFloat(element.style.top);
            item.zIndex = 10;
            DataManager.set('todo', list);
        }
    };

    element.addEventListener('mousedown', startDrag);
    element.addEventListener('touchstart', startDrag, { passive: false });
};

// --- CUSTOM MODAL RESIZE HELPER (Mobile/Touch Support) ---
window.enableModalResize = (modalContent) => {
    // Ensure modal layout supports resizing with scrolling content
    modalContent.style.display = 'flex';
    modalContent.style.flexDirection = 'column';
    modalContent.style.position = 'relative';
    modalContent.style.width = '500px'; // Initial width
    modalContent.style.maxWidth = '95vw';

    // Ensure body takes available space and scrolls
    const modalBody = document.getElementById('modal-body');
    if (modalBody) {
        modalBody.style.flex = '1';
        modalBody.style.overflowY = 'auto';
        modalBody.style.minHeight = '0';
    }

    // Add Custom Handle
    let handle = modalContent.querySelector('.custom-resize-handle');
    if (!handle) {
        handle = document.createElement('div');
        handle.className = 'custom-resize-handle';
        handle.style.cssText = 'position:absolute; bottom:0; right:0; width:35px; height:35px; cursor:nwse-resize; z-index:1000; background: linear-gradient(135deg, transparent 50%, var(--secondary-accent, #6c5ce7) 50%); border-bottom-right-radius: 12px; opacity: 0.8; touch-action: none;';
        modalContent.appendChild(handle);

        const startResize = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const startX = e.clientX || e.touches[0].clientX;
            const startY = e.clientY || e.touches[0].clientY;
            const startWidth = modalContent.offsetWidth;
            const startHeight = modalContent.offsetHeight;

            const doDrag = (e) => {
                const clientX = e.clientX || e.touches[0].clientX;
                const clientY = e.clientY || e.touches[0].clientY;
                modalContent.style.width = Math.max(300, startWidth + (clientX - startX)) + 'px';
                modalContent.style.height = Math.max(200, startHeight + (clientY - startY)) + 'px';
            };

            const stopDrag = () => {
                document.removeEventListener('mousemove', doDrag);
                document.removeEventListener('mouseup', stopDrag);
                document.removeEventListener('touchmove', doDrag);
                document.removeEventListener('touchend', stopDrag);
            };

            document.addEventListener('mousemove', doDrag);
            document.addEventListener('mouseup', stopDrag);
            document.addEventListener('touchmove', doDrag, { passive: false });
            document.addEventListener('touchend', stopDrag);
        };

        handle.addEventListener('mousedown', startResize);
        handle.addEventListener('touchstart', startResize, { passive: false });
    }
};

// --- DIARY HELPER FUNCTIONS (Restored) ---
window.copyDiaryText = (id) => {
    const list = DataManager.get('diary');
    const item = list.find(i => i.id == id);
    if (!item) return;

    const textToCopy = `${item.title}\n\n${item.content || ''}`;
    navigator.clipboard.writeText(textToCopy).then(() => {
        alert('내용이 클립보드에 복사되었습니다.');
    }).catch(err => {
        console.error('Copy failed', err);
    });
};

window.toggleDiaryLike = (id, el) => {
    const list = DataManager.get('diary');
    const idx = list.findIndex(i => i.id == id);
    if (idx === -1) return;

    list[idx].liked = !list[idx].liked;
    DataManager.set('diary', list);

    // Update UI
    if (el) {
        if (list[idx].liked) {
            el.classList.remove('fa-regular');
            el.classList.add('fa-solid', 'liked');
        } else {
            el.classList.remove('fa-solid', 'liked');
            el.classList.add('fa-regular');
        }
    }

    // Refresh diary list if viewing the list
    if (Render.diary) Render.diary();
};

window.shareDiaryEntry = (id) => {
    const list = DataManager.get('diary');
    const item = list.find(i => i.id == id);
    if (!item) return;

    if (navigator.share) {
        navigator.share({
            title: item.title,
            text: item.content,
            url: window.location.href
        }).catch(err => console.log('Error sharing', err));
    } else {
        // Fallback: Copy link
        navigator.clipboard.writeText(window.location.href).then(() => {
            alert('공유 링크가 클립보드에 복사되었습니다.');
        });
    }
}

// --- STICKER / DAKKU SYSTEM ---
window.openStickerPalette = () => {
    let palette = document.getElementById('sticker-palette');
    if (palette) {
        palette.style.display = palette.style.display === 'none' ? 'flex' : 'none';
        return;
    }

    palette = document.createElement('div');
    palette.id = 'sticker-palette';
    palette.style.cssText = `
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
        background: white; border-radius: 20px; box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        padding: 25px; z-index: 10000; width: 320px; display: flex; flex-direction: column; gap: 15px;
        animation: modalFadeIn 0.3s ease-out;
    `;

    const emojis = ['🎈', '✨', '🎁', '🎂', '🥳', '🎉', '🎊', '🎀', '⭐', '🌟', '🌙', '🌤️', '🍀', '🍓', '🍑', '🍒', '🧁', '🍦', '🍭', '🎨', '🧶', '🐈', '🐕', '🏠', '💌'];

    palette.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3 style="margin:0; font-size:1.1rem; color:#2d3436;">Pick a Sticker</h3>
            <button onclick="this.parentElement.parentElement.style.display='none'" style="background:none; border:none; font-size:1.5rem; cursor:pointer; color:#b2bec3;">&times;</button>
        </div>
        <div style="display:grid; grid-template-columns: repeat(6, 1fr); gap:12px;">
            ${emojis.map(e => `<span onclick="window.addStickerToPage('${e}')" style="font-size:1.8rem; cursor:pointer; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">${e}</span>`).join('')}
        </div>
        <p style="font-size:0.75rem; color:#b2bec3; text-align:center; margin-top:5px;">Drag to move stickers once added!</p>
    `;

    document.body.appendChild(palette);
};

window.addStickerToPage = (emoji) => {
    const spread = document.querySelector('.diary-spread');
    if (!spread) return;

    const sticker = {
        id: Date.now(),
        emoji: emoji,
        x: 200 + (Math.random() * 50),
        y: 200 + (Math.random() * 50),
        rotation: (Math.random() * 20 - 10)
    };

    if (!window.diaryEditorState.stickers) window.diaryEditorState.stickers = [];
    window.diaryEditorState.stickers.push(sticker);

    // If in integrated viewer mode, refresh it
    const mc = document.querySelector('.modal-content.diary-modal-active');
    if (mc && document.getElementById('diary-spread-container')) {
        window.viewDiaryEntry(window.diaryEditorState.id, window.currentDiaryPage || 0, null, true);
    } else {
        window.renderStickerInEditor(sticker);
    }

    // Close palette
    const palette = document.getElementById('sticker-palette');
    if (palette) palette.style.display = 'none';
};

window.renderStickerInEditor = (s) => {
    const spread = document.querySelector('.diary-spread');
    if (!spread) return;

    const el = document.createElement('div');
    el.className = 'diary-sticker draggable-sticker';
    el.dataset.id = s.id;
    el.style.cssText = `
        position: absolute; left: ${s.x}px; top: ${s.y}px;
        font-size: 3rem; transform: rotate(${s.rotation}deg);
        cursor: move; z-index: 200; user-select: none;
        transition: transform 0.2s;
    `;
    el.innerHTML = s.emoji;

    el.title = "Double click to remove";
    el.ondblclick = (e) => {
        e.stopPropagation();
        window.diaryEditorState.stickers = window.diaryEditorState.stickers.filter(stick => stick.id != s.id);
        el.remove();
    };

    spread.appendChild(el);
    window.enableStickerDrag(el, s.id);
};

window.enableStickerDrag = (el, id) => {
    let isDragging = false;
    let startX, startY, initialX, initialY;

    const onStart = (e) => {
        e.preventDefault();
        isDragging = true;
        startX = (e.clientX || (e.touches ? e.touches[0].clientX : 0));
        startY = (e.clientY || (e.touches ? e.touches[0].clientY : 0));
        initialX = parseFloat(el.style.left);
        initialY = parseFloat(el.style.top);

        document.addEventListener('mousemove', onMove);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('mouseup', onEnd);
        document.addEventListener('touchend', onEnd);
    };

    const onMove = (e) => {
        if (!isDragging) return;
        e.preventDefault();
        const curX = (e.clientX || (e.touches ? e.touches[0].clientX : 0));
        const curY = (e.clientY || (e.touches ? e.touches[0].clientY : 0));

        const dx = curX - startX;
        const dy = curY - startY;

        el.style.left = (initialX + dx) + 'px';
        el.style.top = (initialY + dy) + 'px';
    };

    const onEnd = () => {
        isDragging = false;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('mouseup', onEnd);
        document.removeEventListener('touchend', onEnd);

        // Update state
        if (window.diaryEditorState && window.diaryEditorState.stickers) {
            const s = window.diaryEditorState.stickers.find(st => st.id == id);
            if (s) {
                s.x = parseFloat(el.style.left);
                s.y = parseFloat(el.style.top);
            }
        }
    };

    el.addEventListener('mousedown', onStart);
    el.addEventListener('touchstart', onStart, { passive: false });
};

// --- VIEWER MODE STICKER SUPPORT ---
// Viewer-specific sticker palette
window.openStickerPaletteInViewer = (diaryId) => {
    window.currentViewerDiaryId = diaryId; // Store the current diary ID for viewer mode

    let palette = document.getElementById('sticker-palette');
    if (palette) {
        palette.style.display = palette.style.display === 'none' ? 'flex' : 'none';
        return;
    }

    palette = document.createElement('div');
    palette.id = 'sticker-palette';
    palette.style.cssText = `
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
        background: white; border-radius: 20px; box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        padding: 25px; z-index: 10000; width: 320px; display: flex; flex-direction: column; gap: 15px;
        animation: modalFadeIn 0.3s ease-out;
    `;

    const emojis = ['🎈', '✨', '🎁', '🎂', '🥳', '🎉', '🎊', '🎀', '⭐', '🌟', '🌙', '🌤️', '🍀', '🍓', '🍑', '🍒', '🧁', '🍦', '🍭', '🎨', '🧶', '🐈', '🐕', '🏠', '💌'];

    palette.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3 style="margin:0; font-size:1.1rem; color:#2d3436;">Pick a Sticker</h3>
            <button onclick="this.parentElement.parentElement.style.display='none'" style="background:none; border:none; font-size:1.5rem; cursor:pointer; color:#b2bec3;">&times;</button>
        </div>
        <div style="display:grid; grid-template-columns: repeat(6, 1fr); gap:12px;">
            ${emojis.map(e => `<span onclick="window.addStickerInViewer('${e}')" style="font-size:1.8rem; cursor:pointer; transition:transform 0.2s;" onmouseover="this.style.transform='scale(1.3)'" onmouseout="this.style.transform='scale(1)'">${e}</span>`).join('')}
        </div>
        <p style="font-size:0.75rem; color:#b2bec3; text-align:center; margin-top:5px;">Drag to move stickers! Changes auto-save.</p>
    `;

    document.body.appendChild(palette);
};

// Add sticker in viewer mode
window.addStickerInViewer = (emoji) => {
    const diaryId = window.currentViewerDiaryId;
    if (!diaryId) return;

    const spread = document.querySelector('.diary-spread');
    if (!spread) return;

    const sticker = {
        id: Date.now(),
        emoji: emoji,
        x: 200 + (Math.random() * 50),
        y: 200 + (Math.random() * 50),
        rotation: (Math.random() * 20 - 10)
    };

    // Get diary item and update stickers
    const list = DataManager.get('diary');
    const item = list.find(i => i.id == diaryId);
    if (item) {
        if (!item.stickers) item.stickers = [];
        if (typeof item.stickers === 'string') item.stickers = JSON.parse(item.stickers);
        item.stickers.push(sticker);
        DataManager.set('diary', list);
    }

    // Render sticker in viewer
    const el = document.createElement('div');
    el.className = 'diary-sticker draggable-sticker';
    el.dataset.id = sticker.id;
    el.style.cssText = `
        position: absolute; left: ${sticker.x}px; top: ${sticker.y}px;
        font-size: 3rem; transform: rotate(${sticker.rotation}deg);
        cursor: move; z-index: 200; user-select: none;
        transition: transform 0.2s; pointer-events: auto;
    `;
    el.innerHTML = sticker.emoji;

    el.title = "Double click to remove";
    el.ondblclick = (e) => {
        e.stopPropagation();
        const list = DataManager.get('diary');
        const item = list.find(i => i.id == diaryId);
        if (item && item.stickers) {
            item.stickers = item.stickers.filter(s => s.id != sticker.id);
            DataManager.set('diary', list);
        }
        el.remove();
    };

    spread.appendChild(el);
    window.enableStickerDragInViewer(el, sticker.id, diaryId);

    // Close palette
    const palette = document.getElementById('sticker-palette');
    if (palette) palette.style.display = 'none';
};

// Enable drag for stickers in viewer mode (with auto-save)
window.enableStickerDragInViewer = (el, stickerId, diaryId) => {
    let isDragging = false;
    let startX, startY, initialX, initialY;

    const onStart = (e) => {
        e.preventDefault();
        isDragging = true;
        startX = (e.clientX || (e.touches ? e.touches[0].clientX : 0));
        startY = (e.clientY || (e.touches ? e.touches[0].clientY : 0));
        initialX = parseFloat(el.style.left);
        initialY = parseFloat(el.style.top);

        document.addEventListener('mousemove', onMove);
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('mouseup', onEnd);
        document.addEventListener('touchend', onEnd);
    };

    const onMove = (e) => {
        if (!isDragging) return;
        e.preventDefault();
        const curX = (e.clientX || (e.touches ? e.touches[0].clientX : 0));
        const curY = (e.clientY || (e.touches ? e.touches[0].clientY : 0));

        const dx = curX - startX;
        const dy = curY - startY;

        el.style.left = (initialX + dx) + 'px';
        el.style.top = (initialY + dy) + 'px';
    };

    const onEnd = () => {
        isDragging = false;
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('mouseup', onEnd);
        document.removeEventListener('touchend', onEnd);

        // Auto-save position
        const list = DataManager.get('diary');
        const item = list.find(i => i.id == diaryId);
        if (item && item.stickers) {
            const s = item.stickers.find(st => st.id == stickerId);
            if (s) {
                s.x = parseFloat(el.style.left);
                s.y = parseFloat(el.style.top);
                DataManager.set('diary', list);
            }
        }
    };

    el.addEventListener('mousedown', onStart);
    el.addEventListener('touchstart', onStart, { passive: false });
};

// --- FLOATING IMAGE MANAGER (PERSISTENT LAYERS) ---
// --- FLOATING IMAGE MANAGER (PERSISTENT LAYERS) ---
window.renderFloatingImage = (imgObj, container) => {
    if (!container) container = document.getElementById('diary-image-layer');
    if (!container) return; // Should pass container from init

    let wrapper = document.getElementById(`img-wrapper-${imgObj.id}`);
    if (wrapper) return;

    wrapper = document.createElement('div');
    wrapper.id = `img-wrapper-${imgObj.id}`;
    wrapper.className = 'diary-floating-image';

    // Default Style (Polaroid)
    if (!imgObj.styleType) imgObj.styleType = 'polaroid';

    let extraStyle = '';
    if (imgObj.styleType === 'polaroid') {
        extraStyle = `
            background: #fff;
            padding: 12px 12px 45px 12px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.15);
            display: flex;
            flex-direction: column;
            border-radius: 2px;
        `;
    }

    wrapper.style.cssText = `
        position: absolute; 
        left: ${imgObj.x}px; 
        top: ${imgObj.y}px; 
        width: ${imgObj.width}px; 
        height: ${imgObj.height}px; 
        z-index: 5; 
        touch-action: none;
        pointer-events: auto;
        cursor: ${imgObj.isLocked ? 'default' : 'move'};
        ${extraStyle}
    `;

    // Inner container for image to handle flex sizing properly
    const imgContainer = document.createElement('div');
    imgContainer.style.cssText = "flex: 1; overflow: hidden; position: relative; width: 100%; display: flex; align-items: center; justify-content: center; background: #f0f0f0;";

    const img = document.createElement('img');
    const loadSrc = async () => {
        let src = imgObj.src;
        if (src.startsWith('indexeddb://')) src = await window.IndexedDBManager.getAsset(src);
        img.src = src;
    };
    loadSrc();

    // STRICTLY PREVENT DRAGGING INNER IMAGE
    img.style.cssText = "width:100%; height:100%; object-fit: cover; display:block; pointer-events:none; user-select:none; -webkit-user-drag: none;";
    img.draggable = false;
    img.ondragstart = (e) => { e.preventDefault(); return false; };

    // Caption Input
    const captionInput = document.createElement('input');
    captionInput.type = 'text';
    captionInput.value = imgObj.caption || '';
    captionInput.placeholder = 'Write a caption...';
    captionInput.className = 'diary-photo-caption-input'; // Reusing existing class style
    captionInput.style.cssText = `
        width: 100%;
        border: none;
        background: transparent;
        text-align: center;
        font-family: 'Nanum Pen Script', cursive;
        font-size: 1.2rem;
        outline: none;
        margin-top: 8px;
        height: 30px;
        color: #2d3436;
        pointer-events: auto; /* Allow interaction */
    `;

    // Stop propagation on input interaction so we don't drag while typing
    const stopProp = (e) => {
        e.stopPropagation();
        // Critical: Allow default behavior for input focus
    };
    // Use capture phase to ensure we intercept before any potential parent handlers
    captionInput.addEventListener('mousedown', stopProp, true);
    captionInput.addEventListener('touchstart', (e) => {
        e.stopPropagation();
        // Don't prevent default on touchstart to allow focus, but stop propagation
    }, { passive: false });
    captionInput.addEventListener('click', stopProp, true);
    captionInput.addEventListener('input', (e) => {
        imgObj.caption = e.target.value;
        // Debounce save? Or save on blur? Let's just flush periodically or on blur.
        if (window.flushDiaryDrawing) {
            clearTimeout(window._captionSaveTimeout);
            window._captionSaveTimeout = setTimeout(() => window.flushDiaryDrawing(), 1000);
        }
    });

    // Controls
    const controls = document.createElement('div');
    controls.className = 'img-controls';
    controls.style.cssText = "display:none; position:absolute; top:-35px; right:0; gap:5px; background:rgba(255,255,255,0.9); padding:4px; border-radius:4px; box-shadow:0 2px 5px rgba(0,0,0,0.1); z-index: 10;";

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
    btnDel.title = "Delete";
    btnDel.style.cssText = "background:#ff7675; color:white; border:none; border-radius:4px; width:24px; height:24px; cursor:pointer;";
    btnDel.onclick = (e) => {
        e.stopPropagation();
        const state = window.diaryDrawingState;
        if (state.pages[state.currentPage] && state.pages[state.currentPage].images) {
            state.pages[state.currentPage].images = state.pages[state.currentPage].images.filter(i => i.id !== imgObj.id);
        }
        wrapper.remove();
        if (window.flushDiaryDrawing) window.flushDiaryDrawing();
        window.activeFloatingImage = null;
    };

    const btnLock = document.createElement('button');
    btnLock.type = 'button';
    btnLock.innerHTML = imgObj.isLocked ? '<i class="fa-solid fa-lock"></i>' : '<i class="fa-solid fa-lock-open"></i>';
    btnLock.title = imgObj.isLocked ? "Unlock" : "Lock Position";
    btnLock.style.cssText = `background:${imgObj.isLocked ? '#fdcb6e' : '#00b894'}; color:white; border:none; border-radius:4px; width:24px; height:24px; cursor:pointer;`;
    btnLock.onclick = (e) => {
        e.stopPropagation();
        imgObj.isLocked = !imgObj.isLocked;
        btnLock.innerHTML = imgObj.isLocked ? '<i class="fa-solid fa-lock"></i>' : '<i class="fa-solid fa-lock-open"></i>';
        btnLock.style.background = imgObj.isLocked ? '#fdcb6e' : '#00b894';
        btnLock.title = imgObj.isLocked ? "Unlock" : "Lock Position";
        wrapper.style.cursor = imgObj.isLocked ? 'default' : 'move';

        if (imgObj.isLocked) {
            wrapper.style.border = 'none';
            resizeHandle.style.display = 'none';
        } else {
            wrapper.style.border = '2px dashed #6c5ce7';
            resizeHandle.style.display = 'flex';
        }
        if (window.flushDiaryDrawing) window.flushDiaryDrawing();
    };

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.innerHTML = '<i class="fa-solid fa-pen"></i>';
    btnEdit.title = "Replace Image";
    btnEdit.style.cssText = "background:#6c5ce7; color:white; border:none; border-radius:4px; width:24px; height:24px; cursor:pointer;";

    const triggerEdit = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = (ev) => {
            const file = ev.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (re) => {
                const newSrc = re.target.result;
                img.src = newSrc;
                imgObj.src = newSrc; // State will be updated via flush
                const tempImg = new Image();
                tempImg.src = newSrc;
                tempImg.onload = () => {
                    // Keep current wrapper dimensions, just let inner image fit
                    if (window.flushDiaryDrawing) window.flushDiaryDrawing();
                };
            };
            reader.readAsDataURL(file);
        };
        input.click();
    };
    btnEdit.onclick = (e) => { e.stopPropagation(); triggerEdit(); };

    // Double click to edit/show controls
    wrapper.addEventListener('dblclick', (e) => {
        if (e.target === captionInput) return; // Ignore dblclick on input
        e.stopPropagation();
        controls.style.display = 'flex';
    });

    const resizeHandle = document.createElement('div');
    resizeHandle.className = 'resize-handle';
    resizeHandle.style.cssText = "display:none; position:absolute; bottom:-10px; right:-10px; width:24px; height:24px; background:#6c5ce7; border-radius:50%; cursor:nwse-resize; touch-action:none; z-index:10; display:flex; align-items:center; justify-content:center; color:white; font-size:10px;";
    resizeHandle.innerHTML = '<i class="fa-solid fa-up-right-and-down-left-from-center"></i>';

    controls.appendChild(btnLock);
    controls.appendChild(btnEdit);
    controls.appendChild(btnDel);

    imgContainer.appendChild(img);
    wrapper.appendChild(controls);
    wrapper.appendChild(imgContainer);
    wrapper.appendChild(captionInput);
    wrapper.appendChild(resizeHandle);
    container.appendChild(wrapper);

    // Interaction 
    let isDragging = false;
    let isResizing = false;
    let startX, startY, startW, startH, initialX, initialY;

    wrapper.setSelected = (selected) => {
        if (imgObj.isLocked) {
            wrapper.style.border = selected ? '2px solid rgba(108, 92, 231, 0.3)' : 'none'; // Subtle feedback for locked
            resizeHandle.style.display = 'none';
            controls.style.display = 'none'; // Hidden by default on simple click
            wrapper.style.zIndex = selected ? 7 : 5;
            return;
        }
        if (selected) {
            wrapper.style.border = '2px dashed #6c5ce7';
            controls.style.display = 'flex';
            resizeHandle.style.display = 'flex';
            wrapper.style.zIndex = 6;
        } else {
            wrapper.style.border = 'none';
            controls.style.display = 'none';
            resizeHandle.style.display = 'none';
            wrapper.style.zIndex = 5;
        }
    };

    const isTouch = (e) => e.type.startsWith('touch');
    const getClientX = (e) => isTouch(e) ? e.touches[0].clientX : e.clientX;
    const getClientY = (e) => isTouch(e) ? e.touches[0].clientY : e.clientY;

    const onDragStart = (e) => {
        if (e.target === captionInput) return; // Allow input focus
        if (imgObj.isLocked) {
            document.querySelectorAll('.diary-floating-image').forEach(el => el.setSelected(false));
            wrapper.setSelected(true);
            window.activeFloatingImage = wrapper;
            return;
        }
        if (e.target.closest('.resize-handle') || e.target.closest('button')) return;

        isDragging = true;
        startX = getClientX(e);
        startY = getClientY(e);
        initialX = parseFloat(wrapper.style.left);
        initialY = parseFloat(wrapper.style.top);
        document.querySelectorAll('.diary-floating-image').forEach(el => el.setSelected(false));
        wrapper.setSelected(true);
        window.activeFloatingImage = wrapper;
    };

    const onDragMove = (e) => {
        if (!isDragging) return;
        const cx = getClientX(e);
        const cy = getClientY(e);
        const dx = cx - startX;
        const dy = cy - startY;
        const newX = initialX + dx;
        const newY = initialY + dy;
        wrapper.style.left = newX + 'px';
        wrapper.style.top = newY + 'px';
        imgObj.x = newX;
        imgObj.y = newY;
        if (e.cancelable) e.preventDefault();
    };

    const onDragEnd = () => {
        isDragging = false;
        if (window.flushDiaryDrawing) window.flushDiaryDrawing();
    };

    const onResizeStart = (e) => {
        if (imgObj.isLocked) return;
        e.stopPropagation();
        isResizing = true;
        startX = getClientX(e);
        startY = getClientY(e);
        startW = wrapper.offsetWidth;
        startH = wrapper.offsetHeight;
        if (e.cancelable) e.preventDefault();
    };

    const onResizeMove = (e) => {
        if (!isResizing) return;
        const cx = getClientX(e);
        const cy = getClientY(e);
        const newW = Math.max(100, startW + (cx - startX)); // Min width 100
        const newH = Math.max(120, startH + (cy - startY)); // Min height 120
        wrapper.style.width = newW + 'px';
        wrapper.style.height = newH + 'px';
        imgObj.width = newW;
        imgObj.height = newH;
        if (e.cancelable) e.preventDefault();
    };

    const onResizeEnd = () => {
        isResizing = false;
        if (window.flushDiaryDrawing) window.flushDiaryDrawing();
    };

    const bindGlobal = (moveFn, endFn) => {
        const move = (e) => { if (isDragging || isResizing) moveFn(e); };
        const end = () => {
            endFn();
            document.removeEventListener('mousemove', move);
            document.removeEventListener('mouseup', end);
            document.removeEventListener('touchmove', move);
            document.removeEventListener('touchend', end);
        };
        document.addEventListener('mousemove', move);
        document.addEventListener('mouseup', end);
        document.addEventListener('touchmove', move, { passive: false });
        document.addEventListener('touchend', end);
    };

    wrapper.addEventListener('mousedown', (e) => { onDragStart(e); bindGlobal(onDragMove, onDragEnd); });
    wrapper.addEventListener('touchstart', (e) => { onDragStart(e); bindGlobal(onDragMove, onDragEnd); }, { passive: false });
    resizeHandle.addEventListener('mousedown', (e) => { onResizeStart(e); bindGlobal(onResizeMove, onResizeEnd); });
    resizeHandle.addEventListener('touchstart', (e) => { onResizeStart(e); bindGlobal(onResizeMove, onResizeEnd); }, { passive: false });
};

// Redefine addFloatingImage
window.addFloatingImage = (src) => {
    const state = window.diaryDrawingState;
    if (!state || !state.pages) return;

    // Ensure current page has proper structure (Legacy fix)
    if (typeof state.pages[state.currentPage] === 'string') {
        state.pages[state.currentPage] = {
            sketch: state.pages[state.currentPage],
            images: []
        };
    }
    if (!state.pages[state.currentPage]) {
        state.pages[state.currentPage] = { images: [] };
    }
    if (!state.pages[state.currentPage].images) {
        state.pages[state.currentPage].images = [];
    }

    const i = new Image();
    i.src = src;
    i.onload = () => {
        const ratio = i.height / i.width;
        // Default size logic
        const container = document.getElementById('diary-drawing-container');
        const containerW = container ? container.offsetWidth : 800;

        // Base width for Polaroid (about 1/3 of screen width or fixed size)
        let baseW = Math.min(300, containerW * 0.4);
        let baseH = baseW * ratio + 60; // Add space for bottom caption

        const imgObj = {
            id: crypto.randomUUID(),
            src: src,
            x: 50 + (Math.random() * 50),
            y: 100 + (Math.random() * 50),
            width: baseW,
            height: baseH,
            styleType: 'polaroid',
            caption: '',
            isLocked: false
        };
        state.pages[state.currentPage].images.push(imgObj);
        window.renderFloatingImage(imgObj, document.getElementById('diary-image-layer'));
        if (window.flushDiaryDrawing) window.flushDiaryDrawing();
    };
    i.onerror = () => {
        console.error('Failed to load image:', src);
        alert('이미지를 불러오는데 실패했습니다.');
    };
};

window.initDiaryCanvas = () => {
    const canvas = document.getElementById('diary-sketch-canvas');
    const bgCanvas = document.getElementById('diary-bg-canvas');
    const container = document.getElementById('diary-drawing-container');
    if (!canvas || !container) return;

    // --- SETUP LAYERS ---
    let imgLayer = document.getElementById('diary-image-layer');
    if (!imgLayer) {
        imgLayer = document.createElement('div');
        imgLayer.id = 'diary-image-layer';
        imgLayer.style.cssText = "position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; overflow:hidden; z-index:5;";
        container.insertBefore(imgLayer, canvas);
    }

    // --- CLEANUP ---
    if (canvas._diaryCleanup) canvas._diaryCleanup.forEach(fn => fn());
    canvas._diaryCleanup = [];
    const addListener = (target, type, handler, options) => {
        target.addEventListener(type, handler, options);
        canvas._diaryCleanup.push(() => target.removeEventListener(type, handler, options));
    };

    const ctx = canvas.getContext('2d', { alpha: true });
    let canvasRect = canvas.getBoundingClientRect();
    const updateCanvasRect = () => canvasRect = canvas.getBoundingClientRect();
    addListener(window, 'resize', updateCanvasRect);
    addListener(window, 'scroll', updateCanvasRect, true);

    // Expose background drawer globally
    window.drawDiaryBackground = (targetCtx = null, targetW = null, targetH = null, forceTheme = null) => {
        const ctx = targetCtx || (bgCanvas ? bgCanvas.getContext('2d') : null);
        if (!ctx) return;

        // Use provided dimensions or fallback to canvas internal dimensions
        const internalW = targetW || (bgCanvas ? bgCanvas.width : 0);
        const internalH = targetH || (bgCanvas ? bgCanvas.height : 0);

        if (internalW <= 0 || internalH <= 0) return;

        // UNIFIED SCALING: Match the coordinate system used by the drawing context
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssWidth = internalW / dpr;

        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(dpr, dpr); // Base scale for High DPI

        // Design scale: Map virtual 800px design to actual CSS width
        const designScale = cssWidth / 800;
        ctx.scale(designScale, designScale);

        const w = 800;
        const h = (internalH / dpr) / designScale;

        // Clear
        ctx.clearRect(0, 0, w, h);

        const modalContent = document.querySelector('.modal-content');
        let currentTheme = forceTheme;
        if (!currentTheme && modalContent) {
            if (modalContent.classList.contains('bible-theme')) currentTheme = 'bible';
            else if (modalContent.classList.contains('regular-book-theme')) currentTheme = 'regular-book';
            else currentTheme = 'notebook';
        }
        if (!currentTheme) currentTheme = 'notebook';

        if (currentTheme === 'bible') {
            // Bible Theme: Pale Cream / Vintage
            const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
            // Simplified Live Overlay detection: If the wrapper is visible, we are drawing on top of HTML.
            // Keep it transparent to see the HTML lines/design through.
            const isLiveOverlay = scrollWrapper && !scrollWrapper.classList.contains('hidden') && !targetCtx && !forceTheme;

            // If it's a live overlay (inline drawing), we skip the background fills and rings
            // to allow the underlying page design to show through perfectly.
            if (!isLiveOverlay) {
                ctx.fillStyle = '#FAF3DD'; // Lighter cream to match user image
                ctx.fillRect(0, 0, w, h);

                // Vintage Vignette (Subtle)
                const grad = ctx.createRadialGradient(w / 2, h / 2, w / 4, w / 2, h / 2, Math.max(w, h));
                grad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
                grad.addColorStop(1, 'rgba(139, 69, 19, 0.04)');
                ctx.fillStyle = grad;
                ctx.fillRect(0, 0, w, h);

                // Distinct Border
                ctx.strokeStyle = 'rgba(120, 80, 40, 0.3)';
                ctx.lineWidth = 4;
                ctx.strokeRect(5, 5, w - 10, h - 10);
                ctx.strokeStyle = 'rgba(160, 116, 52, 0.2)';
                ctx.lineWidth = 1;
                ctx.strokeRect(12, 12, w - 24, h - 24);

                // Dash Line at top
                ctx.beginPath();
                ctx.setLineDash([8, 6]);
                ctx.strokeStyle = 'rgba(160, 116, 52, 0.3)';
                ctx.moveTo(30, 60);
                ctx.lineTo(w - 30, 60);
                ctx.stroke();
                ctx.setLineDash([]); // Reset

                // Enhanced text lines
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(91, 70, 54, 0.25)'; // Darker
                ctx.lineWidth = 1;
                const step = 72;
                for (let y = 100; y < h - 40; y += step) {
                    ctx.moveTo(40, y);
                    ctx.lineTo(w - 40, y);
                }
                ctx.stroke();
            }
        } else if (currentTheme === 'regular-book') {
            // Classic Theme: Natural Book Feel
            const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
            const isLiveOverlay = scrollWrapper && !scrollWrapper.classList.contains('hidden') && !targetCtx && !forceTheme;

            // If it's a live overlay (inline drawing), we skip the background fills and lines
            // to allow the underlying page design to show through perfectly.
            if (!isLiveOverlay) {
                // Soft cream background (like aged paper)
                ctx.fillStyle = '#FFFEF7';
                ctx.fillRect(0, 0, w, h);

                // Subtle paper texture with noise
                const imageData = ctx.getImageData(0, 0, w, h);
                const data = imageData.data;
                for (let i = 0; i < data.length; i += 4) {
                    const noise = (Math.random() - 0.5) * 6;
                    data[i] += noise;     // R
                    data[i + 1] += noise; // G
                    data[i + 2] += noise; // B
                }
                ctx.putImageData(imageData, 0, 0);

                // Subtle vignette for depth
                const vignette = ctx.createRadialGradient(w / 2, h / 2, w / 3, w / 2, h / 2, Math.max(w, h) * 0.7);
                vignette.addColorStop(0, 'rgba(255, 254, 247, 0)');
                vignette.addColorStop(1, 'rgba(230, 225, 210, 0.15)');
                ctx.fillStyle = vignette;
                ctx.fillRect(0, 0, w, h);

                // Left margin line (like a book margin)
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(160, 140, 120, 0.5)'; // Darker
                ctx.lineWidth = 1.5;
                const marginX = 80;
                ctx.moveTo(marginX, 20);
                ctx.lineTo(marginX, h - 20);
                ctx.stroke();

                // Horizontal lines for writing (subtle and natural)
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(120, 110, 100, 0.35)'; // Darker
                ctx.lineWidth = 1;
                const lineSpacing = 72; // 2x spacing (was 36)
                const startY = 80;

                for (let y = startY; y < h - 30; y += lineSpacing) {
                    // Slightly wavy lines for natural feel
                    ctx.moveTo(marginX + 10, y);
                    for (let x = marginX + 10; x < w - 30; x += 20) {
                        const wave = Math.sin(x * 0.01) * 0.3;
                        ctx.lineTo(x, y + wave);
                    }
                    ctx.lineTo(w - 30, y);
                }
                ctx.stroke();

                // Corner accents
                ctx.strokeStyle = 'rgba(160, 116, 52, 0.4)';
                ctx.lineWidth = 1.5;

                // Top left corner accent
                ctx.beginPath();
                ctx.moveTo(25, 25);
                ctx.lineTo(50, 25);
                ctx.moveTo(25, 25);
                ctx.lineTo(25, 50);
                ctx.stroke();

                // Top right corner accent
                ctx.beginPath();
                ctx.moveTo(w - 25, 25);
                ctx.lineTo(w - 50, 25);
                ctx.moveTo(w - 25, 25);
                ctx.lineTo(w - 25, 50);
                ctx.stroke();
            }
        } else {
            // Notebook Theme: Realistic Lines
            const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
            const isLiveOverlay = scrollWrapper && !scrollWrapper.classList.contains('hidden') && !targetCtx && !forceTheme;

            if (!isLiveOverlay) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, w, h);

                // Blue Lines (Much More Visible)
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(100, 149, 237, 0.45)'; // High Contrast
                ctx.lineWidth = 1.2;
                const step = 60; // 2x spacing (was 30)
                for (let y = 60; y < h; y += step) {
                    ctx.moveTo(0, y);
                    ctx.lineTo(w, y);
                }
                ctx.stroke();

                // Red Margin Line
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(255, 80, 80, 0.6)'; // High Contrast
                ctx.lineWidth = 2.5;
                const marginX = 70;
                ctx.moveTo(marginX, 0);
                ctx.lineTo(marginX, h);
                ctx.stroke();
            }
        }
    };

    const initSetup = () => {
        // Prevent multiple initializations (only if we want singleton behavior, but here we might prefer re-run)
        // if (canvas._diaryInitialized) return; 
        canvas._diaryInitialized = true;

        // Force a stable ratio for consistent drawing
        window.loadedNotebookRatio = 1.35;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = container.clientWidth;
        const targetHeight = width * window.loadedNotebookRatio;

        [canvas, bgCanvas].forEach(c => {
            if (c) {
                c.width = width * dpr;
                c.height = targetHeight * dpr;
                c.style.width = width + 'px';
                c.style.height = targetHeight + 'px';

                if (c === bgCanvas) {
                    // ALWAYS use procedural background drawer in the editor.
                    // It correctly handles the 'isLiveOverlay' flag to stay transparent
                    // when overlaying HTML diary pages, avoiding double-line/background conflicts.
                    window.drawDiaryBackground();
                } else {
                    const cCtx = c.getContext('2d');
                    cCtx.setTransform(1, 0, 0, 1, 0, 0);
                    cCtx.scale(dpr, dpr);
                }
            }
        });

        container.style.height = targetHeight + 'px';
        imgLayer.style.height = targetHeight + 'px';

        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = document.getElementById('sketch-color')?.value || '#000000';
        ctx.lineWidth = window.diaryDrawingState.currentWidth || 4;

        updateCanvasRect();

        // --- LOAD DATA ---
        const pageData = window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] || {};
        imgLayer.innerHTML = '';
        if (pageData.images && Array.isArray(pageData.images)) {
            pageData.images.forEach(img => window.renderFloatingImage(img, imgLayer));
        }
        if (pageData.sketch) {
            const loadSketch = async () => {
                let src = pageData.sketch;
                if (src.startsWith('indexeddb://')) src = await window.IndexedDBManager.getAsset(src);
                const i = new Image();
                i.onload = () => ctx.drawImage(i, 0, 0, width, targetHeight);
                i.src = src;
            };
            loadSketch();
        }
    };

    // Always init immediately, don't wait for bgImg since we are procedural now
    initSetup();

    // --- INTERACTION ---
    let drawing = false;
    let isScrolling = false;
    let startScrollY = 0;
    const scrollWrapper = document.getElementById('diary-drawing-scroll-wrapper');
    let lastX = 0, lastY = 0;
    let lastMidX = 0, lastMidY = 0;

    const hitTestImage = (x, y) => {
        const images = Array.from(imgLayer.children).reverse();
        for (let wrapper of images) {
            const r = wrapper.getBoundingClientRect();
            if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return wrapper;
        }
        return null;
    };

    const startDraw = (e) => {
        // Restrict to Apple Pencil / S-Pen only
        if (e.pointerType && e.pointerType !== 'pen') return;

        if (e.cancelable) e.preventDefault();
        if (window.diaryDrawingState.currentTool === 'text') return window.addFloatingText(e.clientX, e.clientY);

        // Allow drawing with touch/mouse if no image is hit
        const hit = hitTestImage(e.clientX, e.clientY);
        if (hit) {
            document.querySelectorAll('.diary-floating-image').forEach(el => el.setSelected(false));
            hit.setSelected(true);
            return;
        }

        // FORCE STOP SCROLLING
        isScrolling = false;

        e.stopPropagation();
        window.getSelection().removeAllRanges();
        document.querySelectorAll('.diary-floating-image').forEach(el => el.setSelected(false));

        drawing = true;
        updateCanvasRect();

        // High Precision Coordinate Mapping (Accounting for CSS scaling/zoom)
        const rect = canvasRect;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scaleX = (canvas.width / dpr) / rect.width;
        const scaleY = (canvas.height / dpr) / rect.height;

        lastX = (e.clientX - rect.left) * scaleX;
        lastY = (e.clientY - rect.top) * scaleY;
        lastMidX = lastX;
        lastMidY = lastY;

        ctx.beginPath();
        ctx.moveTo(lastX, lastY);

        if (window.diaryDrawingState.currentTool === 'eraser') {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.lineWidth = 40; // Larger width for eraser
            ctx.strokeStyle = '#000000'; // Must be opaque for destination-out to work
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = document.getElementById('sketch-color')?.value || '#000000';
            ctx.lineWidth = (window.diaryDrawingState.currentWidth || 4);
        }
    };

    const draw = (e) => {
        if (!drawing) return;
        // Restrict to Apple Pencil / S-Pen only as requested
        if (e.pointerType !== 'pen') return;

        e.preventDefault();
        e.stopPropagation();
        const rect = canvasRect;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scaleX = (canvas.width / dpr) / rect.width;
        const scaleY = (canvas.height / dpr) / rect.height;

        // Use coalesced events for higher precision if available
        const events = (e.getCoalescedEvents && e.getCoalescedEvents().length > 0) ? e.getCoalescedEvents() : [e];

        for (const ev of events) {
            const cx = (ev.clientX - rect.left) * scaleX;
            const cy = (ev.clientY - rect.top) * scaleY;

            if (cx === lastX && cy === lastY) continue;

            if (window.diaryDrawingState.currentTool === 'pen') {
                const mx = (lastX + cx) / 2;
                const my = (lastY + cy) / 2;

                ctx.beginPath();
                ctx.moveTo(lastMidX, lastMidY);
                ctx.quadraticCurveTo(lastX, lastY, mx, my);
                ctx.stroke();

                lastMidX = mx;
                lastMidY = my;
            } else {
                ctx.beginPath();
                ctx.moveTo(lastX, lastY);
                ctx.lineTo(cx, cy);
                ctx.stroke();
            }
            lastX = cx; lastY = cy;
        }

        // Force clear selection during draw to prevent "Highlight/Copy" popups
        if (window.getSelection().rangeCount > 0) window.getSelection().removeAllRanges();
    };

    const stopDraw = () => {
        if (drawing) {
            // Flush the last line segment to the exact final position
            ctx.beginPath();
            ctx.moveTo(lastMidX, lastMidY);
            ctx.lineTo(lastX, lastY);
            ctx.stroke();

            drawing = false;
            if (window._saveTimer) clearTimeout(window._saveTimer);
            window._saveTimer = setTimeout(window.flushDiaryDrawing, 2000);
        }
    };

    // --- SCROLL (1 & 2 Fingers) ---
    const onTouchStart = (e) => {
        if (drawing) return;

        // Force immediate response by preventing default if possible
        if (e.cancelable) e.preventDefault();

        if (e.touches.length >= 1) {
            if (e.touches.length === 2) {
                isScrolling = true;
                startScrollY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            } else if (e.touches.length === 1) {
                const hit = hitTestImage(e.touches[0].clientX, e.touches[0].clientY);
                if (hit) {
                    isScrolling = false;
                } else {
                    // Finger touch is for scrolling as drawing is pen-only
                    isScrolling = true;
                    startScrollY = e.touches[0].clientY;
                }
            }
        }
    };

    const onTouchMove = (e) => {
        if (isScrolling) {
            let cy;
            if (e.touches.length === 2) cy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
            else if (e.touches.length === 1) cy = e.touches[0].clientY;

            if (cy !== undefined) {
                const dy = startScrollY - cy;
                if (scrollWrapper) scrollWrapper.scrollTop += dy;
                startScrollY = cy;
                if (e.cancelable) e.preventDefault();
            }
        }
    };

    const onTouchEnd = (e) => { if (e.touches.length === 0) isScrolling = false; };

    addListener(canvas, 'pointerdown', startDraw, { passive: false });
    addListener(canvas, 'pointermove', draw, { passive: false });
    addListener(canvas, 'pointerup', stopDraw, { passive: false });
    addListener(canvas, 'pointerleave', stopDraw, { passive: false });
    addListener(canvas, 'touchstart', onTouchStart, { passive: false });

    // Prevent context menu (long press) to stop selection/link popups
    addListener(container, 'contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
    }, { passive: false });

    // Additional protection for selection/popups
    const blockSelect = (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (document.querySelector('.diary-drawing-mode-active')) {
            e.preventDefault();
        }
    };
    addListener(window, 'selectstart', blockSelect);
    addListener(window, 'dragstart', blockSelect);

    addListener(container, 'selectstart', (e) => {
        e.preventDefault();
    });
    addListener(container, 'dragstart', (e) => {
        e.preventDefault();
    });

    addListener(canvas, 'touchmove', onTouchMove, { passive: false });
    addListener(canvas, 'touchend', onTouchEnd, { passive: false });

    // Force clear selection on any touch/click in container during drawing mode
    addListener(container, 'touchstart', (e) => {
        if (e.cancelable) e.preventDefault();
        if (window.getSelection().rangeCount > 0) window.getSelection().removeAllRanges();
    }, { passive: false });

    addListener(canvas, 'touchmove', onTouchMove, { passive: false });
    addListener(canvas, 'touchend', onTouchEnd, { passive: false });

    addListener(canvas, 'dblclick', (e) => {
        if (e.pointerType === 'pen') {
            e.preventDefault();
            window.setDiaryTool(window.diaryDrawingState.currentTool === 'eraser' ? 'pen' : 'eraser');
        }
    });

    canvas.style.touchAction = 'none';
    canvas.style.webkitUserSelect = 'none';
    canvas.style.userSelect = 'none';
    canvas.oncontextmenu = (e) => { e.preventDefault(); return false; };

    // --- SAVE LOGIC (With Queue to prevent state loss) ---
    window._flushQueue = [];
    window._isFlushing = false;

    window.flushDiaryDrawing = async () => {
        if (window._isFlushing) {
            return new Promise((resolve) => {
                window._flushQueue.push(resolve);
            });
        }
        window._isFlushing = true;

        try {
            const hiddenInput = document.getElementById('diary-drawing-hidden');
            if (!hiddenInput || !window.diaryDrawingState) return;

            const sketchCanvas = document.getElementById('diary-sketch-canvas');
            if (sketchCanvas && window.diaryDrawingState.pages[window.diaryDrawingState.currentPage]) {
                const currentPage = window.diaryDrawingState.pages[window.diaryDrawingState.currentPage];
                // Deep ensure object structure
                if (typeof currentPage === 'string') {
                    window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = {
                        sketch: currentPage,
                        images: []
                    };
                } else if (!currentPage) {
                    window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = { sketch: '', images: [] };
                }

                // Save current canvas to current page
                const dataURL = sketchCanvas.toDataURL('image/png');
                if (window.diaryDrawingState.pages[window.diaryDrawingState.currentPage].sketch !== dataURL) {
                    window.diaryDrawingState.pages[window.diaryDrawingState.currentPage].sketch = dataURL;
                }
            }

            // Map and process pages without replacing the whole array to avoid race conditions
            const originalPages = [...window.diaryDrawingState.pages];
            const processedPages = await Promise.all(originalPages.map(async (pageStrOrObj) => {
                let page = (typeof pageStrOrObj === 'string') ? { sketch: pageStrOrObj, images: [] } : { ...pageStrOrObj };
                if (!page.images) page.images = [];

                if (page.sketch && !page.sketch.startsWith('indexeddb://')) {
                    page.sketch = await window.IndexedDBManager.saveAsset(page.sketch);
                }

                if (page.images && Array.isArray(page.images)) {
                    page.images = await Promise.all(page.images.map(async img => {
                        if (img.src && !img.src.startsWith('indexeddb://')) {
                            const newSrc = await window.IndexedDBManager.saveAsset(img.src);
                            return { ...img, src: newSrc };
                        }
                        return img;
                    }));
                }

                // Composite BG for Viewer
                const tempC = document.createElement('canvas');
                const w = (sketchCanvas && sketchCanvas.width > 0) ? sketchCanvas.width : 800;
                const h = (sketchCanvas && sketchCanvas.height > 0) ? sketchCanvas.height : (800 * 1.35);
                tempC.width = w;
                tempC.height = h;
                const ctx = tempC.getContext('2d');

                const currentTheme = document.getElementById('diary-design-input')?.value || 'notebook';
                if (window.drawDiaryBackground) window.drawDiaryBackground(ctx, w, h, currentTheme);

                const dpr = (sketchCanvas && sketchCanvas.offsetWidth) ? (sketchCanvas.width / sketchCanvas.offsetWidth) : 2;

                if (page.images && page.images.length > 0) {
                    for (const imgData of page.images) {
                        try {
                            const img = new Image();
                            let src = imgData.src;
                            if (src.startsWith('indexeddb://')) src = await window.IndexedDBManager.getAsset(src);
                            img.src = src;
                            await new Promise((resolve) => {
                                img.onload = resolve;
                                img.onerror = resolve;
                                setTimeout(resolve, 3000);
                            });
                            if (img.complete && img.naturalWidth > 0) {
                                ctx.drawImage(img, imgData.x * dpr, imgData.y * dpr, imgData.width * dpr, imgData.height * dpr);
                            }
                        } catch (err) { console.error(err); }
                    }
                }

                page.bg = await window.IndexedDBManager.saveAsset(tempC.toDataURL('image/jpeg', 0.8));
                return page;
            }));

            // Safely merge processed results back into state without losing fresh additions
            processedPages.forEach((p, idx) => {
                const localPage = window.diaryDrawingState.pages[idx];
                if (localPage) {
                    // Update sketch URL only if it was converted to indexeddb and hasn't been changed locally to a new dataURL
                    if (typeof localPage.sketch === 'string' && localPage.sketch.startsWith('data:') && p.sketch && p.sketch.startsWith('indexeddb://')) {
                        // Check if it's the same content (this is hard without hashing, so we trust idx for now)
                        localPage.sketch = p.sketch;
                    } else if (!localPage.sketch) {
                        localPage.sketch = p.sketch;
                    }

                    // Background is always a composite, safe to update
                    localPage.bg = p.bg;

                    // Update image URLs by ID
                    if (p.images && localPage.images) {
                        p.images.forEach(pImg => {
                            const localImg = localPage.images.find(li => li.id === pImg.id);
                            if (localImg && localImg.src && localImg.src.startsWith('data:') && pImg.src && pImg.src.startsWith('indexeddb://')) {
                                localImg.src = pImg.src;
                            }
                        });
                    }
                } else {
                    window.diaryDrawingState.pages[idx] = p;
                }
            });

            hiddenInput.value = JSON.stringify(window.diaryDrawingState.pages);
            if (window.diaryEditorState) {
                window.diaryEditorState.drawing = window.diaryDrawingState.pages;
            }
        } finally {
            window._isFlushing = false;
            if (window._flushQueue.length > 0) {
                const next = window._flushQueue.shift();
                window.flushDiaryDrawing().then(next);
            }
        }
    };

};
// --- Integrated Editor Helpers ---
window.addIntegratedPage = () => {
    if (!window.diaryEditorState) return;
    const content = window.diaryEditorState.content || '';
    window.diaryEditorState.content = content + '[PAGE_BREAK]';
    const newPages = window.diaryEditorState.content.split('[PAGE_BREAK]');
    window.viewDiaryEntry(window.diaryEditorState.id, newPages.length - 1, null, true);
};

window.saveIntegratedEntry = async (id) => {
    // Robust sync and flush before saving
    if (window.diaryDrawingState && window.diaryDrawingState.pages && window.diaryDrawingState.pages.length > 0) {
        const sketchCanvas = document.getElementById('diary-sketch-canvas');
        if (sketchCanvas && window.getDiaryLayerData) {
            window.diaryDrawingState.pages[window.diaryDrawingState.currentPage] = window.getDiaryLayerData();
        }
        if (window.flushDiaryDrawing) {
            await window.flushDiaryDrawing();
            if (window.diaryEditorState) {
                window.diaryEditorState.drawing = window.diaryDrawingState.pages;
            }
        }
    }

    const state = window.diaryEditorState;
    if (!state) return;
    const titleEl = document.querySelector('.diary-title-viewer');
    if (titleEl) state.title = titleEl.textContent.trim();
    const contentEls = document.querySelectorAll('.diary-content');
    const pages = (state.content || '').split('[PAGE_BREAK]');
    const curIdx = window.currentDiaryPage || 0;
    if (contentEls.length > 0) {
        pages[curIdx] = contentEls[0].innerHTML;
        if (contentEls.length > 1) { pages[curIdx + 1] = contentEls[1].innerHTML; }
    }
    state.content = pages.join('[PAGE_BREAK]');
    const list = DataManager.get('diary');
    const newItem = { ...state, id: id || Date.now(), date: state.date || window.formatLocalDate(new Date()) };
    if (id) { const idx = list.findIndex(i => i.id == id); if (idx !== -1) list[idx] = newItem; }
    else { list.push(newItem); }
    DataManager.set('diary', list);
    window.diaryEditorState = null;
    closeModal();
    if (Render.diary) Render.diary();
    if (Render.dashboard) Render.dashboard();
    setTimeout(() => window.viewDiaryEntry(newItem.id), 100);
};

// --- APP INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    // Initialize Managers
    if (DataManager && typeof DataManager.init === 'function') DataManager.init();
    if (NotificationManager && typeof NotificationManager.init === 'function') NotificationManager.init();

    // Initial Render for Active View
    const activeSection = document.querySelector('.view-section.active');
    if (activeSection) {
        const viewName = activeSection.id.replace('view-', '');
        if (Render && Render[viewName]) {
            Render[viewName]();
        }
    }

    console.log('MyDiary: App Initialized');

    // --- WIDGET ACTION HANDLER ---
    const urlParams = new URLSearchParams(window.location.search);
    const action = urlParams.get('action');

    if (action) {
        // Clean URL immediately
        window.history.replaceState({}, document.title, window.location.pathname);

        setTimeout(() => {
            if (action === 'new_memo' || action === 'new_todo') {
                const btn = document.querySelector('.menu-item[data-target="view-todo"]');
                if (btn) {
                    btn.click();
                    setTimeout(() => {
                        window.openModal('todo');
                    }, 400);
                }
            } else if (action === 'calendar' || action === 'events') {
                const btn = document.querySelector('.menu-item[data-target="view-events"]');
                if (btn) btn.click();
            } else if (action === 'finance') {
                const btn = document.querySelector('.menu-item[data-target="view-finance"]');
                if (btn) btn.click();
            }
        }, 100);
    }

    // Handle view specific item (from widget list)
    const view = urlParams.get('view');
    const targetId = urlParams.get('id');
    if (view === 'todo' && targetId) {
        setTimeout(() => {
            const btn = document.querySelector('.menu-item[data-target="view-todo"]');
            if (btn) {
                btn.click();
                setTimeout(() => {
                    window.openModal('todo', parseInt(targetId));
                }, 400);
            }
        }, 100);
    }
});
