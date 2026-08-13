// Screens
const mainMenu = document.getElementById('mainMenu');
const gameScreen = document.getElementById('gameScreen');

// Buttons
const pvpStartBtn = document.getElementById('pvpStartBtn');
const pveStartBtn = document.getElementById('pveStartBtn');
const backBtn = document.getElementById('backBtn');
const restartBtn = document.getElementById('restartBtn');
const historyToggle = document.getElementById('historyToggle');
const resetHistoryBtn = document.getElementById('resetHistoryBtn');

// Game Elements
const cells = document.querySelectorAll('.cell');
const statusText = document.querySelector('#statusText');
const modeTitle = document.getElementById('modeTitle');
const scoreboard = document.getElementById('scoreboard');
const player1Label = document.getElementById('player1Label');
const player2Label = document.getElementById('player2Label');
const player1ScoreEl = document.getElementById('player1Score');
const player2ScoreEl = document.getElementById('player2Score');

// Game State
const winConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // Cols
    [0, 4, 8], [2, 4, 6]             // Diagonals
];

let options = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let running = false;
let isPvE = false;

// History State
let scores = {
    pvp: { x: 0, o: 0 },
    pve: { player: 0, computer: 0 }
};

let showHistory = true;

// Initialization
initializeEvents();

function initializeEvents() {
    pvpStartBtn.addEventListener('click', () => startGame(false));
    pveStartBtn.addEventListener('click', () => startGame(true));
    backBtn.addEventListener('click', goBackToMenu);
    restartBtn.addEventListener('click', restartGame);
    historyToggle.addEventListener('change', toggleHistory);
    resetHistoryBtn.addEventListener('click', resetHistory);
    
    cells.forEach(cell => cell.addEventListener('click', cellClicked));
    
    // Set initial toggle state
    showHistory = historyToggle.checked;
    updateHistoryVisibility();
}

function startGame(pve) {
    isPvE = pve;
    modeTitle.textContent = isPvE ? "Player vs Computer" : "Player vs Player";
    
    // Update Scoreboard labels
    if (isPvE) {
        player1Label.textContent = "Player (X)";
        player2Label.textContent = "Computer (O)";
    } else {
        player1Label.textContent = "Player X";
        player2Label.textContent = "Player O";
    }
    
    updateScoreDisplay();
    
    // Switch screens
    mainMenu.classList.add('hidden');
    gameScreen.classList.remove('hidden');
    
    restartGame();
}

function goBackToMenu() {
    gameScreen.classList.add('hidden');
    mainMenu.classList.remove('hidden');
    running = false; // Stop any ongoing game
}

function toggleHistory(e) {
    showHistory = e.target.checked;
    updateHistoryVisibility();
}

function resetHistory() {
    scores = {
        pvp: { x: 0, o: 0 },
        pve: { player: 0, computer: 0 }
    };
    updateScoreDisplay();
}

function updateHistoryVisibility() {
    if (showHistory) {
        scoreboard.classList.remove('hidden');
    } else {
        scoreboard.classList.add('hidden');
    }
}

function updateScoreDisplay() {
    if (isPvE) {
        player1ScoreEl.textContent = scores.pve.player;
        player2ScoreEl.textContent = scores.pve.computer;
    } else {
        player1ScoreEl.textContent = scores.pvp.x;
        player2ScoreEl.textContent = scores.pvp.o;
    }
}

function recordWin(winner) {
    if (isPvE) {
        if (winner === "X") scores.pve.player++;
        else if (winner === "O") scores.pve.computer++;
    } else {
        if (winner === "X") scores.pvp.x++;
        else if (winner === "O") scores.pvp.o++;
    }
    updateScoreDisplay();
}

function cellClicked() {
    const cellIndex = this.getAttribute('data-index');

    if (options[cellIndex] != "" || !running) {
        return;
    }

    // In PvE mode, prevent player from clicking during computer's turn
    if (isPvE && currentPlayer === "O") {
        return;
    }

    updateCell(this, cellIndex);
    checkWinner();

    if (running && isPvE && currentPlayer === "O") {
        statusText.textContent = "Computer is thinking...";
        setTimeout(computerMove, 600);
    }
}

function updateCell(cell, index) {
    options[index] = currentPlayer;
    cell.textContent = currentPlayer;
    cell.classList.add(currentPlayer.toLowerCase());
}

function changePlayer() {
    currentPlayer = (currentPlayer === "X") ? "O" : "X";
    if (!isPvE || currentPlayer === "X") {
        statusText.textContent = `Player ${currentPlayer}'s Turn`;
    }
}

function checkWinner() {
    let roundWon = false;
    let winningCells = [];

    for (let i = 0; i < winConditions.length; i++) {
        const condition = winConditions[i];
        const cellA = options[condition[0]];
        const cellB = options[condition[1]];
        const cellC = options[condition[2]];

        if (cellA == "" || cellB == "" || cellC == "") {
            continue;
        }
        if (cellA == cellB && cellB == cellC) {
            roundWon = true;
            winningCells = condition;
            break;
        }
    }

    if (roundWon) {
        let winnerName = currentPlayer;
        if (isPvE && currentPlayer === "O") winnerName = "Computer";
        else if (isPvE && currentPlayer === "X") winnerName = "Player";
        else winnerName = `Player ${currentPlayer}`;
        
        statusText.textContent = `${winnerName} Wins!`;
        running = false;
        highlightWinningCells(winningCells);
        recordWin(currentPlayer); // Add to history
    } else if (!options.includes("")) {
        statusText.textContent = `Draw!`;
        running = false;
    } else {
        changePlayer();
    }
}

function highlightWinningCells(winningCells) {
    winningCells.forEach(index => {
        cells[index].classList.add('win');
    });
}

function restartGame() {
    currentPlayer = "X";
    options = ["", "", "", "", "", "", "", "", ""];
    statusText.textContent = `Player ${currentPlayer}'s Turn`;
    cells.forEach(cell => {
        cell.textContent = "";
        cell.classList.remove('x', 'o', 'win');
    });
    running = true;
}

// Simple AI logic
function computerMove() {
    if (!running) return;

    let availableCells = [];
    for (let i = 0; i < options.length; i++) {
        if (options[i] === "") {
            availableCells.push(i);
        }
    }

    if (availableCells.length === 0) return;

    // First try to win
    let move = findBestMove("O");
    if (move === -1) {
        // Then try to block X
        move = findBestMove("X");
    }
    
    // If no win or block, pick a random cell (prefer center if available)
    if (move === -1) {
        if (options[4] === "") {
            move = 4;
        } else {
            const randomIndex = Math.floor(Math.random() * availableCells.length);
            move = availableCells[randomIndex];
        }
    }

    const cell = document.querySelector(`.cell[data-index="${move}"]`);
    updateCell(cell, move);
    checkWinner();
}

function findBestMove(player) {
    for (let i = 0; i < winConditions.length; i++) {
        const condition = winConditions[i];
        let count = 0;
        let emptyIndex = -1;

        for (let j = 0; j < 3; j++) {
            if (options[condition[j]] === player) {
                count++;
            } else if (options[condition[j]] === "") {
                emptyIndex = condition[j];
            }
        }

        if (count === 2 && emptyIndex !== -1) {
            return emptyIndex;
        }
    }
    return -1;
}
