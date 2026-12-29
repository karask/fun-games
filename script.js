import { generateLeaderboardHTML } from './assets/highscore.js';
import { renderScores, scoreKey } from './games/snake/records.js';

// Game Data
const games = [
    {
        id: 'snake',
        title: 'Neon Snake',
        genre: 'Classic Arcade',
        thumb: 'assets/snake_thumb.png',
        url: 'games/snake/index.html'
    },
    {
        id: 'pong',
        title: 'Cyber Pong',
        genre: 'Sports Arcade',
        thumb: 'assets/pong_thumb.png',
        url: 'games/pong/index.html'
    },
    {
        id: 'survival',
        title: 'Neon Survival',
        genre: 'Top-Down Shooter',
        thumb: 'assets/survival_thumb.png',
        url: 'games/survival/index.html'
    },
    {
        id: 'tinydungeon',
        title: 'Tiny Dungeon',
        genre: 'Roguelike RPG',
        thumb: 'assets/tinydungeon_thumb.png',
        url: 'games/tinydungeon/index.html'
    },
    {
        id: 'breakout',
        title: 'Neon Breakout',
        genre: 'Brick Breaker',
        thumb: 'assets/breakout_thumb.png',
        url: 'games/breakout/index.html'
    },
    {
        id: 'neondog',
        title: 'Neon Dog',
        genre: 'Platformer',
        thumb: 'assets/neondog_thumb.png',
        url: 'games/neondog/index.html'
    },
    {
        id: 'textadventure',
        title: 'The Shattered Crown',
        genre: 'Text Adventure',
        thumb: 'assets/textadventure_thumb.png',
        url: 'games/textadventure/index.html'
    },
    {
        id: 'towerdefense',
        title: 'Kingdom Defense',
        genre: 'Tower Defense',
        thumb: 'assets/towerdefense_thumb.png',
        url: 'games/towerdefense/index.html'
    },
    {
        id: 'slimetales',
        title: 'Slime Tales',
        genre: 'Platformer',
        thumb: 'assets/slimetales_thumb.png',
        url: 'games/slimetales/index.html'
    }
];

// DOM Elements
const gameListEl = document.getElementById('game-list');
const gameFrame = document.getElementById('game-frame');
const emptyState = document.getElementById('empty-state');
const currentGameTitle = document.getElementById('current-game-title');

// Modal Elements
const leaderboardBtn = document.getElementById('leaderboard-btn');
const hsModal = document.getElementById('hs-modal');
const closeModalBtn = document.getElementById('close-modal');
const hsTabs = document.getElementById('hs-tabs');
const hsContent = document.getElementById('hs-content');

// Initialize App
function init() {
    renderGameList();
    setupLeaderboardUI();

    // Phones show either the list or the game; leaving a game also stops it.
    document.getElementById('back-btn').addEventListener('click', () => {
        document.body.classList.remove('playing');
        gameFrame.src = 'about:blank';
    });

    // Handle iframe load event for smooth appearance
    gameFrame.addEventListener('load', () => {
        if (gameFrame.src && gameFrame.src !== window.location.href && gameFrame.src !== 'about:blank') {
            gameFrame.classList.add('loaded');
            gameFrame.focus();
        }
    });
}

// Render dynamic game list in sidebar
function renderGameList() {
    gameListEl.innerHTML = '';

    games.forEach(game => {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.dataset.id = game.id;

        card.innerHTML = `
            <img src="${game.thumb}" alt="${game.title}" class="game-thumb">
            <div class="game-info">
                <span class="game-title">${game.title}</span>
                <span class="game-genre">${game.genre}</span>
            </div>
        `;

        card.addEventListener('click', () => selectGame(game));
        gameListEl.appendChild(card);
    });
}

// Handle game selection
function selectGame(game) {
    // Update active styling
    document.querySelectorAll('.game-card').forEach(el => {
        el.classList.remove('active');
        if (el.dataset.id === game.id) {
            el.classList.add('active');
        }
    });

    document.body.classList.add('playing');

    // Update UI headers
    currentGameTitle.textContent = game.title;

    // Switch views
    emptyState.style.display = 'none';

    // Load game (smooth transition reset)
    gameFrame.classList.remove('loaded');
    gameFrame.style.display = 'block';

    // Slight delay before changing src ensures the fade-out effect
    setTimeout(() => {
        gameFrame.src = game.url;
    }, 50);
}

// Setup Modal
function setupLeaderboardUI() {
    leaderboardBtn.addEventListener('click', () => {
        hsModal.classList.add('show');
        renderLeaderboardModal();
    });

    closeModalBtn.addEventListener('click', () => {
        hsModal.classList.remove('show');
    });

    window.addEventListener('click', (e) => {
        if (e.target === hsModal) {
            hsModal.classList.remove('show');
        }
    });
}

function renderLeaderboardModal() {
    hsTabs.innerHTML = '';
    
    // Create tabs
    games.forEach((game, index) => {
        const btn = document.createElement('button');
        btn.className = `tab-btn ${index === 0 ? 'active' : ''}`;
        btn.textContent = game.title;
        btn.onclick = () => renderTabContent(game.id, btn);
        hsTabs.appendChild(btn);
    });

    // Render first tab by default
    if (games.length > 0) {
        renderTabContent(games[0].id, hsTabs.firstChild);
    }
}

function renderTabContent(gameId, activeBtn) {
    // Update active tab styles
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    activeBtn.classList.add('active');

    if (gameId === 'snake') {
        hsContent.replaceChildren();
        const label = document.createElement('label');
        label.textContent = 'Solo difficulty ';
        const select = document.createElement('select');
        select.style.cssText = 'padding:8px;margin:0 0 16px 8px;font:inherit';
        for (const [value, name] of [['classic', 'Classic'], ['relaxed', 'Relaxed'], ['fast', 'Fast'], ['legacy', 'Previous version (mixed modes)']]) {
            select.add(new Option(name, value));
        }
        label.append(select);
        const scores = document.createElement('div');
        const description = document.createElement('p');
        description.textContent = 'Personal bests on this device. Two-player matches use a separate first-to-three tally.';
        const refresh = () => renderScores(scores, select.value === 'legacy' ? 'snake' : scoreKey(select.value));
        select.addEventListener('change', refresh);
        hsContent.append(label, scores, description);
        refresh();
        return;
    }

    // Get and set html from our shared library
    hsContent.innerHTML = generateLeaderboardHTML(gameId);
}

// Bootstrap
document.addEventListener('DOMContentLoaded', init);
