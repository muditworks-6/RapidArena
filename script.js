const gameArea = document.getElementById("gameArea");
const scoreEl = document.getElementById("score");
const comboEl = document.getElementById("combo");
const timeEl = document.getElementById("time");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const themeToggle = document.getElementById("themeToggle");
const highscoreBtn = document.getElementById("highscoreBtn");
const highscoreDisplayLeft = document.getElementById("highscoreDisplayLeft");

const hitSound = document.getElementById("hitSound");
const missSound = document.getElementById("missSound");

let highScore = 0;

/* LOAD high score from localStorage */
const savedHighScore = localStorage.getItem("reflexArenaHighScore");
if (savedHighScore !== null) {
    highScore = JSON.parse(savedHighScore);
}

// ===== GAME STATE =====
let score = 0, combo = 1;
let gameDuration = 15, timeLeft = 15;
let gameInterval = null, targetTimeout = null, comboTimeout = null;
let gameRunning = false, currentShape = "circle";

// ===== SHAPE UNLOCKS =====
const unlocks = [
    { shape: "square", score: 500 },
    { shape: "hexagon", score: 1000 },
    { shape: "bubble", score: 2000 },
    { shape: "skull", score: 3000 },
    { shape: "disco", score: 4500 }
];

// ===== DIALOG BOX =====
function showDialogue(msg) {
    const d = document.createElement("div");
    d.className = "dialogue-box";
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2000);
}

// ===== TIMER BUTTONS =====
document.querySelectorAll(".duration-btn").forEach(btn => {
    btn.onclick = () => {
        gameDuration = parseInt(btn.dataset.time);
        if (!gameRunning) {
            timeLeft = gameDuration;
            timeEl.textContent = timeLeft;
        }
    };
});

// ===== SHAPE SELECTION =====
document.querySelectorAll(".shape-btn").forEach(btn => {
    btn.onclick = () => {
        if (btn.classList.contains("locked")) return;

        if (gameRunning && btn.dataset.shape !== currentShape) {
            showDialogue("Shape changed! Combo reset!");
            combo = 1;
            comboEl.textContent = combo + "x";
        }

        document.querySelectorAll(".shape-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        currentShape = btn.dataset.shape;
    };
});

// ===== CONTROLS =====
startBtn.onclick = startGame;
stopBtn.onclick = stopGame;

themeToggle.onclick = () => {
    document.body.classList.toggle("light-mode");
    document.body.classList.toggle("dark-mode");
};

highscoreBtn.onclick = () => {
    highscoreDisplayLeft.style.display = "block";
    highscoreDisplayLeft.textContent = "Highscore: " + highScore;
    setTimeout(() => highscoreDisplayLeft.style.display = "none", 2000);
};

// ===== START GAME =====
function startGame() {
    stopGame();
    gameRunning = true;
    score = 0;
    combo = 1;
    timeLeft = gameDuration;

    scoreEl.textContent = score;
    comboEl.textContent = combo + "x";
    timeEl.textContent = timeLeft;

    spawnTarget();

    gameInterval = setInterval(() => {
        timeLeft--;
        timeEl.textContent = timeLeft;
        if (timeLeft <= 0) endGame();
    }, 1000);
}

// ===== STOP GAME =====
function stopGame() {
    gameRunning = false;
    clearInterval(gameInterval);
    clearTimeout(targetTimeout);
    clearTimeout(comboTimeout);
    gameArea.innerHTML = "";
    combo = 1;
    comboEl.textContent = combo + "x";
}

// ===== END GAME =====
function endGame() {
    stopGame();

    if (score > highScore) {
        highScore = score;

        localStorage.setItem(
            "reflexArenaHighScore",
            JSON.stringify(highScore)
        );
    }

    unlockShapes();
    showDialogue("Game Over! Score: " + score);
}

// ===== SPAWN TARGET =====
function spawnTarget() {
    if (!gameRunning) return;

    clearTimeout(targetTimeout);
    gameArea.innerHTML = "";

    const t = document.createElement("div");
    t.className = "target";
    t.style.width = "50px";
    t.style.height = "50px";

    t.style.left = Math.random() * (gameArea.clientWidth - 50) + "px";
    t.style.top = Math.random() * (gameArea.clientHeight - 50) + "px";

    // RESET
    t.innerHTML = "";
    t.style.backgroundColor = "";
    t.style.boxShadow = "";
    t.style.display = "flex";
    t.style.alignItems = "center";
    t.style.justifyContent = "center";
    t.style.fontSize = "32px";

    // ===== SHAPES =====
    if (currentShape === "circle") {
        t.style.borderRadius = "50%";
    }

    if (currentShape === "hexagon") {
        t.style.clipPath = "polygon(25% 0%,75% 0%,100% 50%,75% 100%,25% 100%,0% 50%)";
    }

    if (currentShape === "bubble") {
        t.style.borderRadius = "50%";
        t.style.backgroundColor = randomColor();
    }

    if (currentShape === "skull") {
        t.style.borderRadius = "50%";
        t.innerHTML = "💀";
        t.style.backgroundColor = "#111";
    }

    if (currentShape === "disco") {
        t.style.borderRadius = "50%";
        t.innerHTML = "🪩";
        randomDiscoGlow(t);
    }

    // ===== CLICK =====
    t.onclick = () => {
        clearTimeout(targetTimeout);

        if (score >= 3000) combo = 5;
        else if (score >= 2000) combo = 4.5;
        else if (score >= 1500) combo = 4;
        else if (score >= 1000) combo = 3.5;
        else combo = Math.min(combo + 1, 3);

        comboEl.textContent = combo + "x";
        score += 10 * combo;
        scoreEl.textContent = score;

        hitSound.currentTime = 0;
        hitSound.play().catch(() => { });

        gameArea.classList.add("hit-effect");
        setTimeout(() => gameArea.classList.remove("hit-effect"), 150);

        if (currentShape === "bubble") {
            t.style.backgroundColor = randomColor();
        }

        if (currentShape === "disco") {
            randomDiscoGlow(t);
        }

        clearTimeout(comboTimeout);
        comboTimeout = setTimeout(() => {
            combo = 1;
            comboEl.textContent = combo + "x";
        }, 1500);

        spawnTarget();
    };

    gameArea.appendChild(t);

    targetTimeout = setTimeout(() => {
    if (!gameRunning) return;

    // MISS SOUND
    if (missSound) {
        missSound.currentTime = 0;
        missSound.play().catch(() => {});
    }

    // 🔥 FORCE VIBRATION SHAKE
    gameArea.classList.remove("shake");
    void gameArea.offsetWidth; // force reflow
    gameArea.classList.add("shake");

    setTimeout(() => gameArea.classList.remove("shake"), 400);

    // RESET COMBO
    combo = 1;
    comboEl.textContent = combo + "x";

    // 🔁 KEEP TARGET MOVING
    spawnTarget();

}, 1000);
}

// ===== UNLOCK SHAPES =====
function unlockShapes() {
    unlocks.forEach(u => {
        if (highScore >= u.score) {
            const btn = document.querySelector(`[data-shape="${u.shape}"]`);
            btn.classList.remove("locked");
            btn.textContent =
                u.shape === "square" ? "■" :
                    u.shape === "hexagon" ? "⬢" :
                        u.shape === "bubble" ? "●" :
                            u.shape === "skull" ? "💀" : "🪩";
        }
    });
}

// ===== HELPERS =====
function randomColor() {
    return "#" + Math.floor(Math.random() * 16777215).toString(16);
}

function randomDiscoGlow(el) {
    const c1 = randomColor();
    const c2 = randomColor();
    const c3 = randomColor();
    el.style.boxShadow = `
        0 0 10px ${c1},
        0 0 20px ${c2},
        0 0 30px ${c3}
    `;
}

//Unlock shapes after page load (safe for GitHub Pages)
setTimeout(() => {
    unlockShapes();
}, 100);
