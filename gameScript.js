"use strict";

const modes = {
    easy: { name: "Easy", rows: 3, columns: 4 },
    medium: { name: "Medium", rows: 4, columns: 4 },
    advanced: { name: "Advanced", rows: 4, columns: 5 },
    hard: { name: "Hard", rows: 5, columns: 6 },
    expert: { name: "Expert", rows: 6, columns: 6 }
};

const symbols = [
    { id: "star", label: "Star", color: "#c89aff" },
    { id: "planet", label: "Planet", color: "#70e5ff" },
    { id: "gem", label: "Gem", color: "#a6a1ff" },
    { id: "bolt", label: "Lightning", color: "#ffe17a" },
    { id: "flower", label: "Flower", color: "#ff9bcf" },
    { id: "moon", label: "Moon", color: "#92c7ff" },
    { id: "target", label: "Target", color: "#80edc3" },
    { id: "heart", label: "Heart", color: "#ff8eac" },
    { id: "leaf", label: "Leaf", color: "#9ce88c" },
    { id: "trophy", label: "Trophy", color: "#ffd27a" },
    { id: "crown", label: "Crown", color: "#d5a0ff" },
    { id: "shell", label: "Shell", color: "#79e9e3" },
    { id: "music", label: "Music", color: "#b1a3ff" },
    { id: "flame", label: "Flame", color: "#ff9c78" },
    { id: "sun", label: "Sun", color: "#ffe27e" },
    { id: "shield", label: "Shield", color: "#80d9ff" },
    { id: "puzzle", label: "Puzzle", color: "#a6edaa" },
    { id: "rocket", label: "Rocket", color: "#ff9ad0" }
];
const bestScoresKey = "memoryQuestBestScores";
const elements = {
    welcome: document.getElementById("welcome-screen"),
    game: document.getElementById("game-screen"),
    board: document.getElementById("game-board"),
    currentMode: document.getElementById("current-mode"),
    time: document.getElementById("time-stat"),
    moves: document.getElementById("moves-stat"),
    pairs: document.getElementById("pairs-stat"),
    pairsTotal: document.getElementById("pairs-total"),
    accuracy: document.getElementById("accuracy-stat"),
    best: document.getElementById("best-score"),
    progress: document.getElementById("progress-track"),
    progressBar: document.getElementById("progress-bar"),
    backdrop: document.getElementById("modal-backdrop"),
    modal: document.getElementById("game-modal"),
    modalContent: document.getElementById("modal-content"),
    confetti: document.getElementById("modal-confetti"),
    soundIcon: document.getElementById("sound-icon"),
    soundButton: document.getElementById("sound-button")
};

let state = {
    mode: null,
    moves: 0,
    matchedPairs: 0,
    elapsedSeconds: 0,
    firstCard: null,
    secondCard: null,
    resolving: false,
    paused: false,
    complete: false,
    clockStarted: false,
    soundEnabled: true,
    timerId: null,
    resolveId: null,
    audioContext: null,
    previousFocus: null
};

function clearTimer() {
    if (state.timerId !== null) {
        window.clearInterval(state.timerId);
        state.timerId = null;
    }
}

function clearPendingResolution() {
    if (state.resolveId !== null) {
        window.clearTimeout(state.resolveId);
        state.resolveId = null;
    }
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function shuffled(values) {
    const result = values.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1));
        [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
}

function readBestScores() {
    let stored;
    try {
        stored = window.localStorage.getItem(bestScoresKey);
    } catch (error) {
        console.warn("Memory Quest could not access saved best scores.", error);
        return {};
    }
    if (!stored) return {};
    try {
        const scores = JSON.parse(stored);
        return scores && typeof scores === "object" && !Array.isArray(scores) ? scores : {};
    } catch (error) {
        console.warn("Memory Quest could not read saved best scores.", error);
        return {};
    }
}

function updateBestScore() {
    const scores = readBestScores();
    const score = scores[state.mode] && Number.isFinite(scores[state.mode].score) ? scores[state.mode] : null;
    elements.best.textContent = score ? `${score.score.toLocaleString()} · ${formatTime(score.time)}` : "—";
}

function updateStats() {
    elements.time.textContent = formatTime(state.elapsedSeconds);
    elements.moves.textContent = String(state.moves);
    elements.pairs.textContent = String(state.matchedPairs);
    elements.accuracy.textContent = state.moves === 0 ? "—" : `${Math.round((state.matchedPairs / state.moves) * 100)}%`;
    elements.progress.setAttribute("aria-valuenow", String(state.matchedPairs));
    const totalPairs = (modes[state.mode].rows * modes[state.mode].columns) / 2;
    elements.progressBar.style.width = `${(state.matchedPairs / totalPairs) * 100}%`;
}

function playSound(kind) {
    if (!state.soundEnabled || !window.AudioContext) return;
    if (!state.audioContext) state.audioContext = new window.AudioContext();
    if (state.audioContext.state === "suspended") state.audioContext.resume();

    const settings = {
        flip: { frequency: 410, duration: 0.075, type: "sine" },
        match: { frequency: 720, duration: 0.16, type: "triangle" },
        win: { frequency: 880, duration: 0.3, type: "sine" }
    }[kind];
    const oscillator = state.audioContext.createOscillator();
    const gain = state.audioContext.createGain();
    const now = state.audioContext.currentTime;
    oscillator.type = settings.type;
    oscillator.frequency.setValueAtTime(settings.frequency, now);
    if (kind === "win") oscillator.frequency.exponentialRampToValueAtTime(1320, now + settings.duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration);
    oscillator.connect(gain);
    gain.connect(state.audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + settings.duration);
}

function startClock() {
    if (state.clockStarted || state.paused || state.complete) return;
    state.clockStarted = true;
    state.timerId = window.setInterval(() => {
        state.elapsedSeconds += 1;
        updateStats();
    }, 1000);
}

function createCard(symbol, index) {
    const card = document.createElement("button");
    card.className = "memory-card";
    card.type = "button";
    card.dataset.symbol = symbol.id;
    card.dataset.label = symbol.label;
    card.style.setProperty("--card-accent", symbol.color);
    card.setAttribute("aria-label", `Card ${index + 1}, hidden`);
    card.setAttribute("aria-pressed", "false");
    card.innerHTML = `
        <span class="card-inner">
            <span class="card-face card-back"><span class="card-mark" aria-hidden="true">M</span></span>
            <span class="card-face card-front" aria-hidden="true"><svg class="card-art" viewBox="0 0 48 48"><use href="#icon-${symbol.id}" stroke="currentColor" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></use></svg></span>
        </span>`;
    return card;
}

function startGame(modeName) {
    const mode = modes[modeName];
    if (!mode) return;
    clearTimer();
    clearPendingResolution();
    closeModal(false);

    state = {
        ...state,
        mode: modeName,
        moves: 0,
        matchedPairs: 0,
        elapsedSeconds: 0,
        firstCard: null,
        secondCard: null,
        resolving: false,
        paused: false,
        complete: false,
        clockStarted: false,
        timerId: null,
        resolveId: null
    };

    const pairCount = (mode.rows * mode.columns) / 2;
    const cards = shuffled([...symbols.slice(0, pairCount), ...symbols.slice(0, pairCount)]);
    elements.board.style.setProperty("--columns", String(mode.columns));
    elements.board.replaceChildren(...cards.map(createCard));
    elements.board.setAttribute("aria-label", `${mode.name} memory game board, ${mode.rows} rows by ${mode.columns} columns`);
    elements.currentMode.textContent = `${mode.name.toUpperCase()} MODE`;
    elements.pairsTotal.textContent = ` / ${pairCount}`;
    elements.progress.setAttribute("aria-valuemax", String(pairCount));
    elements.welcome.hidden = true;
    elements.game.hidden = false;
    updateStats();
    updateBestScore();
    window.scrollTo({ top: 0, behavior: "smooth" });
    elements.board.querySelector("button")?.focus({ preventScroll: true });
}

function flipCard(card) {
    card.classList.add("is-flipped");
    card.setAttribute("aria-pressed", "true");
    card.setAttribute("aria-label", `Revealed ${card.dataset.label}`);
    playSound("flip");
}

function hideCard(card) {
    card.classList.remove("is-flipped", "is-mismatched");
    card.setAttribute("aria-pressed", "false");
    card.setAttribute("aria-label", "Hidden memory card");
}

function handleCardClick(event) {
    const card = event.target.closest(".memory-card");
    if (!card || !elements.board.contains(card) || card.disabled || state.paused || state.complete || state.resolving) return;
    if (card === state.firstCard) return;

    startClock();
    flipCard(card);
    if (!state.firstCard) {
        state.firstCard = card;
        return;
    }

    state.secondCard = card;
    state.moves += 1;
    state.resolving = true;
    updateStats();

    if (state.firstCard.dataset.symbol === state.secondCard.dataset.symbol) {
        state.firstCard.classList.add("is-matched");
        state.secondCard.classList.add("is-matched");
        state.firstCard.disabled = true;
        state.secondCard.disabled = true;
        state.firstCard.setAttribute("aria-label", `Matched ${state.firstCard.dataset.label}`);
        state.secondCard.setAttribute("aria-label", `Matched ${state.secondCard.dataset.label}`);
        state.matchedPairs += 1;
        updateStats();
        playSound("match");
        state.firstCard = null;
        state.secondCard = null;
        state.resolving = false;
        if (state.matchedPairs === (modes[state.mode].rows * modes[state.mode].columns) / 2) finishGame();
        return;
    }

    state.firstCard.classList.add("is-mismatched");
    state.secondCard.classList.add("is-mismatched");
    state.resolveId = window.setTimeout(() => {
        hideCard(state.firstCard);
        hideCard(state.secondCard);
        state.firstCard = null;
        state.secondCard = null;
        state.resolveId = null;
        state.resolving = false;
    }, 850);
}

function calculateScore(accuracy) {
    const pairs = (modes[state.mode].rows * modes[state.mode].columns) / 2;
    return Math.max(0, 1000 + pairs * 100 + accuracy * 5 - state.moves * 15 - state.elapsedSeconds * 2);
}

function saveBestScore(score) {
    const scores = readBestScores();
    const previous = scores[state.mode];
    if (previous && Number.isFinite(previous.score) && previous.score >= score) return false;
    scores[state.mode] = { score, time: state.elapsedSeconds, moves: state.moves };
    try {
        window.localStorage.setItem(bestScoresKey, JSON.stringify(scores));
    } catch (error) {
        console.warn("Memory Quest could not save this best score.", error);
        return false;
    }
    return true;
}

function showConfetti() {
    const colors = ["#62e9ff", "#a76bff", "#75e6b6", "#ff8ac2", "#ffe17a"];
    const pieces = Array.from({ length: 48 }, (_, index) => {
        const piece = document.createElement("span");
        piece.className = "confetti-piece";
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.setProperty("--confetti-color", colors[index % colors.length]);
        piece.style.setProperty("--confetti-delay", `${Math.random() * 0.7}s`);
        piece.style.setProperty("--confetti-drift", `${Math.round(Math.random() * 100 - 50)}px`);
        return piece;
    });
    elements.confetti.replaceChildren(...pieces);
}

function finishGame() {
    state.complete = true;
    state.resolving = true;
    clearTimer();
    const accuracy = Math.round((state.matchedPairs / state.moves) * 100);
    const score = calculateScore(accuracy);
    const isNewBest = saveBestScore(score);
    updateBestScore();
    playSound("win");
    state.resolveId = window.setTimeout(() => {
        state.resolveId = null;
        elements.modalContent.innerHTML = `
            <div class="modal-badge" aria-hidden="true">✦</div>
            <p class="modal-kicker">QUEST COMPLETE${isNewBest ? " · NEW PERSONAL BEST" : ""}</p>
            <h2 id="modal-title">Brilliantly played!</h2>
            <p class="modal-copy">You cleared ${state.mode.charAt(0).toUpperCase() + state.mode.slice(1)} mode. Your focus is on another level.</p>
            <div class="result-grid">
                <div class="result-item"><span>TIME</span><strong>${formatTime(state.elapsedSeconds)}</strong></div>
                <div class="result-item"><span>MOVES</span><strong>${state.moves}</strong></div>
                <div class="result-item"><span>ACCURACY</span><strong>${accuracy}%</strong></div>
                <div class="result-item"><span>SCORE</span><strong>${score.toLocaleString()}</strong></div>
            </div>
            <div class="modal-actions">
                <button class="button button-primary" data-action="again" type="button">Play again</button>
                <button class="button button-secondary" data-action="modes" type="button">Change difficulty</button>
                <button class="button button-secondary" data-action="home" type="button">Home</button>
            </div>`;
        showModal();
        showConfetti();
    }, 500);
}

function showModal() {
    state.previousFocus = document.activeElement;
    elements.backdrop.hidden = false;
    elements.modal.querySelector(".modal-close").focus();
}

function closeModal(restoreFocus = true) {
    if (elements.backdrop.hidden) return;
    elements.backdrop.hidden = true;
    elements.confetti.replaceChildren();
    if (restoreFocus && state.previousFocus instanceof HTMLElement && state.previousFocus.isConnected) {
        state.previousFocus.focus({ preventScroll: true });
    }
}

function goHome() {
    clearTimer();
    clearPendingResolution();
    state.paused = false;
    state.complete = false;
    state.resolving = false;
    state.firstCard = null;
    state.secondCard = null;
    closeModal(false);
    elements.game.hidden = true;
    elements.welcome.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("brand-home").focus({ preventScroll: true });
}

function pauseGame() {
    if (!state.mode || state.complete || state.paused || state.resolving) return;
    state.paused = true;
    clearTimer();
    elements.modalContent.innerHTML = `
        <div class="modal-badge" aria-hidden="true">Ⅱ</div>
        <p class="modal-kicker">TAKE YOUR TIME</p>
        <h2 id="modal-title">Game paused</h2>
        <p class="modal-copy">Your board and stats are right where you left them.</p>
        <div class="modal-actions"><button class="button button-primary" data-action="resume" type="button">Resume game</button></div>`;
    showModal();
}

function resumeGame() {
    closeModal();
    state.paused = false;
    if (state.clockStarted) {
        state.timerId = window.setInterval(() => {
            state.elapsedSeconds += 1;
            updateStats();
        }, 1000);
    }
    document.getElementById("pause-button").focus({ preventScroll: true });
}

function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    elements.soundIcon.textContent = state.soundEnabled ? "♫" : "♪";
    elements.soundButton.setAttribute("aria-label", state.soundEnabled ? "Mute sounds" : "Enable sounds");
    elements.soundButton.classList.toggle("sound-muted", !state.soundEnabled);
    if (state.soundEnabled) playSound("flip");
}

document.querySelectorAll(".mode-play").forEach((button) => {
    button.addEventListener("click", () => startGame(button.dataset.mode));
});
document.getElementById("play-now").addEventListener("click", () => {
    document.getElementById("modes").scrollIntoView({ behavior: "smooth" });
    document.querySelector(".mode-play").focus({ preventScroll: true });
});
document.getElementById("nav-modes").addEventListener("click", (event) => {
    if (!elements.welcome.hidden) return;
    event.preventDefault();
    goHome();
    window.setTimeout(() => document.getElementById("modes").scrollIntoView({ behavior: "smooth" }), 0);
});
document.getElementById("brand-home").addEventListener("click", (event) => {
    if (elements.game.hidden) return;
    event.preventDefault();
    goHome();
});
document.getElementById("home-button").addEventListener("click", goHome);
document.getElementById("restart-button").addEventListener("click", () => {
    if (state.mode) startGame(state.mode);
});
document.getElementById("pause-button").addEventListener("click", pauseGame);
elements.soundButton.addEventListener("click", toggleSound);
elements.board.addEventListener("click", handleCardClick);
document.getElementById("modal-close").addEventListener("click", () => {
    if (state.paused) resumeGame();
    else goHome();
});
elements.modalContent.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "resume") resumeGame();
    if (action === "again" && state.mode) startGame(state.mode);
    if (action === "modes") {
        goHome();
        window.setTimeout(() => document.getElementById("modes").scrollIntoView({ behavior: "smooth" }), 0);
    }
    if (action === "home") goHome();
});
elements.backdrop.addEventListener("click", (event) => {
    if (event.target !== elements.backdrop) return;
    if (state.paused) resumeGame();
});
document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || elements.backdrop.hidden) return;
    if (state.paused) resumeGame();
    else goHome();
});
