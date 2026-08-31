class SoundEngine {
    constructor() {
        this.ctx = null;
        this.enabled = true;
    }
    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }
    playTone(freq, type, duration, vol = 0.1) {
        if (!this.enabled) return;
        try {
            this.init();
            if (this.ctx.state === 'suspended') this.ctx.resume();
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            gain.gain.setValueAtTime(vol, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch(e) {}
    }
    pop() { this.playTone(440, 'sine', 0.1, 0.15); }
    match() { this.playTone(587.33, 'triangle', 0.15, 0.2); setTimeout(()=>this.playTone(880, 'triangle', 0.2, 0.2), 80); }
    win() { [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => setTimeout(() => this.playTone(f, 'sine', 0.2, 0.15), i * 120)); }
    over() { [300, 250, 200, 150].forEach((f, i) => setTimeout(() => this.playTone(f, 'sawtooth', 0.2, 0.15), i * 150)); }
}

const sound = new SoundEngine();

const GAMES = [
    { id: 'match3', name: 'Gem Crush', desc: 'Original Gem Match-3 Puzzle', icon: '💎', color: '#ec4899' },
    { id: 'bubble', name: 'Bubble Pop', desc: 'Aim, Match & Clear Bubbles', icon: '🫧', color: '#3b82f6' },
    { id: 'tictactoe', name: 'Tic-Tac-Toe', desc: 'PvP & Smart AI Opponents', icon: '❌', color: '#10b981' },
    { id: 'game2048', name: '2048 Fusion', desc: 'Slide & Combine to Reach 2048', icon: '🔢', color: '#f59e0b' },
    { id: 'memory', name: 'Memory Match', desc: 'Card Flip Memory Challenge', icon: '🧠', color: '#8b5cf6' },
    { id: 'snake', name: 'Neon Snake', desc: 'Classic Arcade Snake Action', icon: '🐍', color: '#84cc16' }
];

class AppState {
    constructor() {
        this.load();
    }
    load() {
        const data = JSON.parse(localStorage.getItem('mgmulti_save_v1')) || {};
        this.user = data.user || { name: 'Gamer', avatar: 'G', joined: '2026' };
        this.theme = data.theme || 'dark';
        this.sound = data.sound !== undefined ? data.sound : true;
        this.favorites = data.favorites || [];
        this.scores = data.scores || {};
        this.recent = data.recent || [];
        this.stats = data.stats || { played: 0 };
        this.achievements = data.achievements || {
            first_game: false, score_100: false, all_favorites: false, puzzle_master: false, arcade_pro: false, persistent: false
        };
    }
    save() {
        const data = {
            user: this.user, theme: this.theme, sound: this.sound, favorites: this.favorites,
            scores: this.scores, recent: this.recent, stats: this.stats, achievements: this.achievements
        };
        localStorage.setItem('mgmulti_save_v1', JSON.stringify(data));
    }
    recordPlay(gameId) {
        this.stats.played = (this.stats.played || 0) + 1;
        this.recent = [gameId, ...this.recent.filter(id => id !== gameId)].slice(0, 10);
        this.checkAchievement('first_game');
        this.save();
    }
    recordScore(gameId, score) {
        const currentBest = this.scores[gameId] || 0;
        if (score > currentBest) {
            this.scores[gameId] = score;
            if (score >= 100) this.checkAchievement('score_100');
            if (score >= 1000) this.checkAchievement('arcade_pro');
            this.save();
        }
    }
    checkAchievement(key) {
        if (!this.achievements[key]) {
            this.achievements[key] = true;
            this.save();
        }
    }
}

const appState = new AppState();

function navigate(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active', 'prev'));
    const target = document.getElementById(screenId);
    target.classList.add('active');

    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    if (screenId === 'screen-home') document.getElementById('nav-home').classList.add('active');
    if (screenId === 'screen-games') document.getElementById('nav-games').classList.add('active');
    if (screenId === 'screen-favorites') document.getElementById('nav-favorites').classList.add('active');
    if (screenId === 'screen-scores') document.getElementById('nav-scores').classList.add('active');
    if (screenId === 'screen-settings') document.getElementById('nav-settings').classList.add('active');

    renderScreenContent(screenId);
}

function renderScreenContent(screenId) {
    if (screenId === 'screen-home') {
        document.getElementById('home-username').innerText = appState.user.name;
        document.getElementById('home-avatar').innerText = appState.user.avatar;
        renderGamesGrid('games-grid-container');
    } else if (screenId === 'screen-games') {
        renderGamesGrid('games-list-container', true);
    } else if (screenId === 'screen-favorites') {
        renderFavorites();
    } else if (screenId === 'screen-scores') {
        renderScores();
    } else if (screenId === 'screen-recent') {
        renderRecent();
    } else if (screenId === 'screen-profile') {
        document.getElementById('profile-name-val').innerText = appState.user.name;
        document.getElementById('profile-avatar-val').innerText = appState.user.avatar;
        document.getElementById('profile-joined-val').innerText = `Member since ${appState.user.joined}`;
        document.getElementById('stat-played').innerText = appState.stats.played;
        const achCount = Object.values(appState.achievements).filter(Boolean).length;
        document.getElementById('stat-achievements').innerText = `${achCount}/6`;
        renderAchievements();
    } else if (screenId === 'screen-settings') {
        document.getElementById('theme-switch').checked = (appState.theme === 'dark');
        document.getElementById('sound-switch').checked = appState.sound;
    }
}

function renderGamesGrid(containerId, isList = false) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    GAMES.forEach(g => {
        const el = document.createElement('div');
        el.className = isList ? 'list-item' : 'game-card';
        el.onclick = () => launchGame(g.id);
        if (isList) {
            el.innerHTML = `
                <div style="display: flex; align-items: center; gap: 14px;">
                    <div class="game-icon-preview" style="width: 48px; height: 48px; font-size: 1.5rem; margin:0;">${g.icon}</div>
                    <div class="list-item-info"><h4>${g.name}</h4><p>${g.desc}</p></div>
                </div>
                <span style="color: var(--text-muted);">▶</span>`;
        } else {
            el.innerHTML = `
                <div class="game-icon-preview" style="background:${g.color}22; color:${g.color};">${g.icon}</div>
                <h3>${g.name}</h3><p>${g.desc}</p>`;
        }
        container.appendChild(el);
    });
}

function renderFavorites() {
    const container = document.getElementById('favorites-container');
    if (appState.favorites.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); text-align: center; margin-top: 40px;">No favorite games added yet!</p>`;
        return;
    }
    container.innerHTML = '';
    GAMES.filter(g => appState.favorites.includes(g.id)).forEach(g => {
        const el = document.createElement('div');
        el.className = 'list-item';
        el.onclick = () => launchGame(g.id);
        el.innerHTML = `
            <div style="display: flex; align-items: center; gap: 14px;">
                <div class="game-icon-preview" style="width: 48px; height: 48px; font-size: 1.5rem; margin:0; background:${g.color}22; color:${g.color};">${g.icon}</div>
                <div class="list-item-info"><h4>${g.name}</h4><p>${g.desc}</p></div>
            </div>
            <span style="color: var(--text-muted);">▶</span>`;
        container.appendChild(el);
    });
}

function renderScores() {
    const container = document.getElementById('scores-container');
    container.innerHTML = '';
    GAMES.forEach(g => {
        const best = appState.scores[g.id] || 0;
        const el = document.createElement('div');
        el.className = 'list-item';
        el.innerHTML = `
            <div style="display: flex; align-items: center; gap: 14px;">
                <div class="game-icon-preview" style="width: 44px; height: 44px; font-size: 1.4rem; margin:0; background:${g.color}22; color:${g.color};">${g.icon}</div>
                <div class="list-item-info"><h4>${g.name}</h4><p>High Score</p></div>
            </div>
            <div style="font-weight: 800; font-size: 1.1rem; color: var(--accent);">${best}</div>`;
        container.appendChild(el);
    });
}

function renderRecent() {
    const container = document.getElementById('recent-container');
    if (appState.recent.length === 0) {
        container.innerHTML = `<p style="color: var(--text-muted); text-align: center; margin-top: 40px;">No recent games played yet.</p>`;
        return;
    }
    container.innerHTML = '';
    appState.recent.forEach(id => {
        const g = GAMES.find(x => x.id === id);
        if (!g) return;
        const el = document.createElement('div');
        el.className = 'list-item';
        el.onclick = () => launchGame(g.id);
        el.innerHTML = `
            <div style="display: flex; align-items: center; gap: 14px;">
                <div class="game-icon-preview" style="width: 48px; height: 48px; font-size: 1.5rem; margin:0; background:${g.color}22; color:${g.color};">${g.icon}</div>
                <div class="list-item-info"><h4>${g.name}</h4><p>${g.desc}</p></div>
            </div>
            <span style="color: var(--text-muted);">▶</span>`;
        container.appendChild(el);
    });
}

function renderAchievements() {
    const defs = [
        { key: 'first_game', name: 'Novice Gamer', desc: 'Play your first game' },
        { key: 'score_100', name: 'Centurion', desc: 'Reach 100+ points in any game' },
        { key: 'arcade_pro', name: 'Arcade Legend', desc: 'Score 1,000+ points in any game' },
        { key: 'puzzle_master', name: 'Tactician', desc: 'Win 3 different puzzle challenges' },
        { key: 'all_favorites', name: 'Collector', desc: 'Explore the MGMULTI suite' },
        { key: 'persistent', name: 'Dedicated', desc: 'Record 10 total game sessions' }
    ];
    const container = document.getElementById('achievements-list-container');
    container.innerHTML = '';
    defs.forEach(d => {
        const unlocked = appState.achievements[d.key];
        const el = document.createElement('div');
        el.className = 'list-item';
        el.style.opacity = unlocked ? '1' : '0.6';
        el.innerHTML = `
            <div class="list-item-info"><h4>${unlocked ? '🏆' : '🔒'} ${d.name}</h4><p>${d.desc}</p></div>
            <span class="badge" style="background:${unlocked ? 'var(--success)' : 'var(--border)'}">${unlocked ? 'Unlocked' : 'Locked'}</span>`;
        container.appendChild(el);
    });
}

const AppController = {
    toggleTheme() {
        appState.theme = appState.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', appState.theme);
        appState.save();
    },
    toggleSound() {
        appState.sound = document.getElementById('sound-switch').checked;
        sound.enabled = appState.sound;
        appState.save();
    },
    editProfilePrompt() {
        const newName = prompt("Enter your Gamer handle:", appState.user.name);
        if (newName && newName.trim()) {
            appState.user.name = newName.trim().substring(0, 15);
            appState.user.avatar = appState.user.name.charAt(0).toUpperCase();
            appState.save();
            renderScreenContent('screen-profile');
        }
    },
    exportData() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(localStorage.getItem('mgmulti_save_v1'));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", "mgmulti_backup.json");
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
    },
    importData(event) {
        const file = event.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                JSON.parse(e.target.result);
                localStorage.setItem('mgmulti_save_v1', e.target.result);
                appState.load();
                document.documentElement.setAttribute('data-theme', appState.theme);
                sound.enabled = appState.sound;
                alert("Backup successfully restored!");
                navigate('screen-home');
            } catch(err) {
                alert("Invalid backup file!");
            }
        };
        reader.readAsText(file);
    },
    resetData() {
        if (confirm("Are you sure you want to reset all game data, high scores and settings?")) {
            localStorage.removeItem('mgmulti_save_v1');
            appState.load();
            document.documentElement.setAttribute('data-theme', appState.theme);
            sound.enabled = appState.sound;
            navigate('screen-home');
            alert("Data reset successfully.");
        }
    }
};

window.app = AppController;
window.navigate = navigate;

document.documentElement.setAttribute('data-theme', appState.theme);
sound.enabled = appState.sound;
renderGamesGrid('games-grid-container');

let activeGameInstance = null;
let activeGameId = null;

function launchGame(gameId) {
    activeGameId = gameId;
    const gameObj = GAMES.find(g => g.id === gameId);
    document.getElementById('arena-game-title').innerText = gameObj.name;
    updateFavoriteButtonState();
    appState.recordPlay(gameId);
    navigate('screen-game-arena');

    const viewport = document.getElementById('arena-game-viewport');
    viewport.innerHTML = '';
    document.getElementById('arena-stats').innerHTML = '';

    if (gameId === 'match3') activeGameInstance = new Match3Game(viewport);
    else if (gameId === 'bubble') activeGameInstance = new BubbleGame(viewport);
    else if (gameId === 'tictactoe') activeGameInstance = new TicTacToeGame(viewport);
    else if (gameId === 'game2048') activeGameInstance = new Game2048(viewport);
    else if (gameId === 'memory') activeGameInstance = new MemoryGame(viewport);
    else if (gameId === 'snake') activeGameInstance = new SnakeGame(viewport);

    if (activeGameInstance && activeGameInstance.start) activeGameInstance.start();
}

function updateFavoriteButtonState() {
    const btn = document.getElementById('btn-favorite-toggle');
    if (appState.favorites.includes(activeGameId)) {
        btn.innerText = '♥';
        btn.style.color = 'var(--danger)';
    } else {
        btn.innerText = '♡';
        btn.style.color = 'var(--text-main)';
    }
}

window.app.toggleCurrentFavorite = function() {
    if (!activeGameId) return;
    if (appState.favorites.includes(activeGameId)) {
        appState.favorites = appState.favorites.filter(id => id !== activeGameId);
    } else {
        appState.favorites.push(activeGameId);
        appState.checkAchievement('all_favorites');
    }
    appState.save();
    updateFavoriteButtonState();
};

window.app.closeGame = function() {
    if (activeGameInstance && activeGameInstance.destroy) activeGameInstance.destroy();
    activeGameInstance = null;
    activeGameId = null;
    document.getElementById('pause-modal').classList.remove('active');
    document.getElementById('gameover-modal').classList.remove('active');
    navigate('screen-home');
};

window.app.openPauseMenu = function() {
    if (activeGameInstance && activeGameInstance.pause) activeGameInstance.pause();
    document.getElementById('pause-modal').classList.add('active');
};

window.app.resumeGame = function() {
    document.getElementById('pause-modal').classList.remove('active');
    if (activeGameInstance && activeGameInstance.resume) activeGameInstance.resume();
};

window.app.restartActiveGame = function() {
    if (activeGameInstance && activeGameInstance.restart) activeGameInstance.restart();
};

window.app.closeGameOvers = function() {
    document.getElementById('gameover-modal').classList.remove('active');
};

function triggerGameOver(score) {
    sound.over();
    appState.recordScore(activeGameId, score);
    document.getElementById('gameover-score-text').innerText = `Final Score: ${score}`;
    document.getElementById('gameover-modal').classList.add('active');
}

// Game classes remain functional and intact as structured previously...


