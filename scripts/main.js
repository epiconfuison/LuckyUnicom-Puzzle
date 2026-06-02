const screens = [...document.querySelectorAll(".screen")];
const toast = document.querySelector("#toast");

const loaderBar = document.querySelector("#loaderBar");
const loaderHead = document.querySelector("#loaderHead");
const loaderText = document.querySelector("#loaderText");

const puzzleBoard = document.querySelector("#puzzleBoard");
const puzzleMovesEl = document.querySelector("#puzzleMoves");
const puzzleTimeEl = document.querySelector("#puzzleTime");
const puzzleProgressEl = document.querySelector("#puzzleProgress");
const puzzleHintEl = document.querySelector("#puzzleHint");

const matchBoard = document.querySelector("#matchBoard");
const matchScoreEl = document.querySelector("#matchScore");
const matchMovesEl = document.querySelector("#matchMoves");

const resultImage = document.querySelector("#resultImage");
const resultKicker = document.querySelector("#resultKicker");
const resultTitle = document.querySelector("#resultTitle");
const resultBlessing = document.querySelector("#resultBlessing");
const resultText = document.querySelector("#resultText");

const puzzleImage = "./assets/images/puzzle-reference.jpg";
const matchAssets = ['./assets/images/horse-1.png','./assets/images/horse-2.png','./assets/images/horse-3.png','./assets/images/horse-4.png','./assets/images/horse-5.png','./assets/images/horse-6.png'];
const blessings = [
  "\u4e00\u9a6c\u5f53\u5148\uff0c\u9a6c\u5230\u6210\u529f",
  "\u9f99\u9a6c\u7cbe\u795e\uff0c\u9a8f\u4e1a\u5b8f\u5f00",
  "\u5929\u9a6c\u884c\u7a7a\uff0c\u624d\u534e\u6a2a\u6ea2",
  "\u91d1\u978d\u5b9d\u9a79\uff0c\u9e3f\u8fd0\u5f53\u5934",
  "\u5feb\u9a6c\u52a0\u97ad\uff0c\u524d\u7a0b\u4f3c\u9526",
  "\u4eba\u6b22\u9a6c\u53eb\uff0c\u56db\u5b63\u5e73\u5b89",
];

const puzzleSize = 3;
const solvedPuzzle = [1, 2, 3, 4, 5, 6, 7, 8, 0];
let puzzleState = [...solvedPuzzle];
let puzzleMoves = 0;
let puzzleStartedAt = 0;
let puzzleTimer = 0;
let puzzleComplete = false;

const matchSize = 6;
let matchGrid = [];
let selectedCell = null;
let matchScore = 0;
let matchMoves = 18;
let matchCombo = 0;
let matchLocked = false;

function showScreen(name) {
  screens.forEach((screen) => {
    screen.classList.toggle("is-active", screen.dataset.screen === name);
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("is-visible"), 1700);
}

document.querySelectorAll("[data-start]").forEach((button) => {
  button.addEventListener("click", () => {
    const target = button.dataset.start;
    if (target === "puzzle") {
      startPuzzle();
      showScreen("puzzle");
    } else {
      startMatch();
      showScreen("match");
    }
  });
});

document.querySelectorAll("[data-nav]").forEach((button) => {
  button.addEventListener("click", () => showScreen(button.dataset.nav));
});

document.querySelectorAll("[data-reset]").forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.reset === "puzzle") {
      startPuzzle();
    } else {
      startMatch();
    }
  });
});

function runLoader() {
  let progress = 0;
  const timer = window.setInterval(() => {
    progress = Math.min(100, progress + 4);
    loaderBar.style.width = `${progress}%`;
    loaderHead.style.left = `${progress}%`;
    loaderText.textContent = `${progress}%`;
    if (progress >= 100) {
      window.clearInterval(timer);
      window.setTimeout(() => showScreen("home"), 260);
    }
  }, 55);
}

function startPuzzle() {
  stopPuzzleTimer();
  puzzleMoves = 0;
  puzzleComplete = false;
  puzzleStartedAt = Date.now();
  puzzleState = shuffledPuzzle();
  renderPuzzle();
  updatePuzzleStats();
  puzzleHintEl.textContent = "\u79fb\u52a8\u76f8\u90bb\u56fe\u5757\uff0c\u8ba9\u56fe\u6848\u6062\u590d\u5b8c\u6574\u3002";
  puzzleTimer = window.setInterval(updatePuzzleStats, 1000);
}

function shuffledPuzzle() {
  let state = [...solvedPuzzle];
  let emptyIndex = 8;
  for (let i = 0; i < 120; i += 1) {
    const neighbors = puzzleNeighbors(emptyIndex);
    const next = neighbors[Math.floor(Math.random() * neighbors.length)];
    [state[emptyIndex], state[next]] = [state[next], state[emptyIndex]];
    emptyIndex = next;
  }
  return isPuzzleSolved(state) ? shuffledPuzzle() : state;
}

function renderPuzzle() {
  const emptyIndex = puzzleState.indexOf(0);
  puzzleBoard.innerHTML = "";
  puzzleBoard.style.setProperty("--puzzle-image", `url("${puzzleImage}")`);
  puzzleState.forEach((tile, index) => {
    if (tile === 0) {
      const empty = document.createElement("div");
      empty.className = "puzzle-empty";
      empty.setAttribute("aria-label", "\u62fc\u56fe\u7a7a\u683c");
      puzzleBoard.appendChild(empty);
      return;
    }

    const button = document.createElement("button");
    const originalIndex = tile - 1;
    const row = Math.floor(originalIndex / puzzleSize);
    const col = originalIndex % puzzleSize;
    button.type = "button";
    button.className = "puzzle-tile";
    button.dataset.num = tile;
    button.style.setProperty("--tile-pos", `${col * 50}% ${row * 50}%`);
    button.setAttribute("aria-label", `\u7b2c${tile}\u5757\u62fc\u56fe`);
    if (puzzleNeighbors(emptyIndex).includes(index)) button.classList.add("can-move");
    button.addEventListener("click", () => movePuzzleTile(index));
    puzzleBoard.appendChild(button);
  });
}

function movePuzzleTile(index) {
  if (puzzleComplete) return;
  const emptyIndex = puzzleState.indexOf(0);
  if (!puzzleNeighbors(emptyIndex).includes(index)) {
    showToast("\u53ea\u80fd\u79fb\u52a8\u7a7a\u683c\u65c1\u8fb9\u7684\u56fe\u5757");
    return;
  }
  [puzzleState[emptyIndex], puzzleState[index]] = [puzzleState[index], puzzleState[emptyIndex]];
  puzzleMoves += 1;
  renderPuzzle();
  updatePuzzleStats();
  if (isPuzzleSolved(puzzleState)) {
    puzzleComplete = true;
    stopPuzzleTimer();
    puzzleHintEl.textContent = "\u62fc\u56fe\u5b8c\u6210\uff0c\u516d\u8272\u9a6c\u58a9\u58a9\u597d\u8fd0\u6b63\u5728\u9001\u8fbe\u3002";
    window.setTimeout(() => showLuckyResult("puzzle"), 420);
  }
}

function puzzleNeighbors(index) {
  const row = Math.floor(index / puzzleSize);
  const col = index % puzzleSize;
  return [
    row > 0 ? index - puzzleSize : -1,
    row < puzzleSize - 1 ? index + puzzleSize : -1,
    col > 0 ? index - 1 : -1,
    col < puzzleSize - 1 ? index + 1 : -1,
  ].filter((value) => value >= 0);
}

function isPuzzleSolved(state) {
  return state.every((tile, index) => tile === solvedPuzzle[index]);
}

function updatePuzzleStats() {
  const seconds = Math.floor((Date.now() - puzzleStartedAt) / 1000);
  const fixedTiles = puzzleState.filter((tile, index) => tile !== 0 && tile === solvedPuzzle[index]).length;
  puzzleMovesEl.textContent = puzzleMoves;
  puzzleTimeEl.textContent = `${seconds}s`;
  puzzleProgressEl.textContent = `${fixedTiles}/8`;
}

function stopPuzzleTimer() {
  if (puzzleTimer) window.clearInterval(puzzleTimer);
  puzzleTimer = 0;
}

function startMatch() {
  matchScore = 0;
  matchMoves = 18;
  matchCombo = 0;
  selectedCell = null;
  matchLocked = false;
  buildMatchGrid();
  renderMatch();
  updateMatchStats();
}

function buildMatchGrid() {
  matchGrid = Array.from({ length: matchSize }, () => Array(matchSize).fill(0));
  for (let row = 0; row < matchSize; row += 1) {
    for (let col = 0; col < matchSize; col += 1) {
      let value = randomTile();
      while (
        (col >= 2 && matchGrid[row][col - 1] === value && matchGrid[row][col - 2] === value) ||
        (row >= 2 && matchGrid[row - 1][col] === value && matchGrid[row - 2][col] === value)
      ) {
        value = randomTile();
      }
      matchGrid[row][col] = value;
    }
  }
}

function randomTile() {
  return Math.floor(Math.random() * matchAssets.length);
}

function renderMatch(clearing = new Set()) {
  matchBoard.innerHTML = "";
  for (let row = 0; row < matchSize; row += 1) {
    for (let col = 0; col < matchSize; col += 1) {
      const button = document.createElement("button");
      const key = cellKey(row, col);
      button.type = "button";
      button.className = "match-cell";
      button.dataset.row = row;
      button.dataset.col = col;
      button.setAttribute("aria-label", `\u7b2c${row + 1}\u884c\u7b2c${col + 1}\u5217\u9a6c\u58a9\u58a9`);
      if (selectedCell && selectedCell.row === row && selectedCell.col === col) {
        button.classList.add("is-selected");
      }
      if (clearing.has(key)) {
        button.classList.add("is-clearing");
      }
      const img = document.createElement("img");
      img.src = matchAssets[matchGrid[row][col]];
      img.alt = "";
      button.appendChild(img);
      button.addEventListener("click", () => selectMatchCell(row, col));
      matchBoard.appendChild(button);
    }
  }
}

function selectMatchCell(row, col) {
  if (matchLocked || matchMoves <= 0) return;
  if (!selectedCell) {
    selectedCell = { row, col };
    renderMatch();
    return;
  }
  if (selectedCell.row === row && selectedCell.col === col) {
    selectedCell = null;
    renderMatch();
    return;
  }
  if (!areGridNeighbors(selectedCell, { row, col })) {
    selectedCell = { row, col };
    renderMatch();
    return;
  }
  swapCells(selectedCell, { row, col });
  const matches = findMatches();
  if (matches.size === 0) {
    swapCells(selectedCell, { row, col });
    selectedCell = null;
    renderMatch();
    showToast("\u8fd9\u4e00\u6b65\u6ca1\u6709\u8fde\u6210 3 \u4e2a\uff0c\u518d\u8bd5\u8bd5");
    return;
  }
  selectedCell = null;
  matchMoves -= 1;
  updateMatchStats();
  resolveMatches(matches);
}

function areGridNeighbors(a, b) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

function swapCells(a, b) {
  [matchGrid[a.row][a.col], matchGrid[b.row][b.col]] = [matchGrid[b.row][b.col], matchGrid[a.row][a.col]];
}

function findMatches() {
  const matches = new Set();
  for (let row = 0; row < matchSize; row += 1) {
    let runStart = 0;
    for (let col = 1; col <= matchSize; col += 1) {
      if (col < matchSize && matchGrid[row][col] === matchGrid[row][runStart]) continue;
      if (col - runStart >= 3) {
        for (let matchCol = runStart; matchCol < col; matchCol += 1) matches.add(cellKey(row, matchCol));
      }
      runStart = col;
    }
  }
  for (let col = 0; col < matchSize; col += 1) {
    let runStart = 0;
    for (let row = 1; row <= matchSize; row += 1) {
      if (row < matchSize && matchGrid[row][col] === matchGrid[runStart][col]) continue;
      if (row - runStart >= 3) {
        for (let matchRow = runStart; matchRow < row; matchRow += 1) matches.add(cellKey(matchRow, col));
      }
      runStart = row;
    }
  }
  return matches;
}

function resolveMatches(matches) {
  matchLocked = true;
  matchCombo += 1;
  matchScore += matches.size * 10 * matchCombo;
  renderMatch(matches);
  updateMatchStats();
  window.setTimeout(() => {
    collapseMatches(matches);
    const nextMatches = findMatches();
    if (nextMatches.size > 0) {
      resolveMatches(nextMatches);
    } else {
      matchLocked = false;
      matchCombo = 0;
      updateMatchStats();
      renderMatch();
      checkMatchEnd();
    }
  }, 250);
}

function collapseMatches(matches) {
  for (let col = 0; col < matchSize; col += 1) {
    const survivors = [];
    for (let row = matchSize - 1; row >= 0; row -= 1) {
      if (!matches.has(cellKey(row, col))) survivors.push(matchGrid[row][col]);
    }
    while (survivors.length < matchSize) survivors.push(randomTile());
    for (let row = matchSize - 1; row >= 0; row -= 1) {
      matchGrid[row][col] = survivors[matchSize - 1 - row];
    }
  }
  renderMatch();
}

function checkMatchEnd() {
  if (matchMoves <= 0) {
    showLuckyResult("match");
  }
}

function updateMatchStats() {
  matchScoreEl.textContent = matchScore;
  matchMovesEl.textContent = matchMoves;
}

function cellKey(row, col) {
  return `${row}-${col}`;
}

function showLuckyResult(source) {
  const index = Math.floor(Math.random() * matchAssets.length);
  resultImage.src = matchAssets[index];
  resultKicker.textContent = source === "puzzle" ? "\u62fc\u56fe\u5b8c\u6210" : "18 \u6b65\u6311\u6218\u5b8c\u6210";
  resultTitle.textContent = "\u62bd\u4e2d\u516d\u8272\u9a6c\u58a9\u58a9";
  resultBlessing.textContent = blessings[index];
  resultText.textContent = source === "puzzle"
    ? `\u4f60\u7528 ${puzzleMoves} \u6b65\u62fc\u51fa\u4e86\u8054\u901a\u597d\u8fd0\u56fe\u9274\uff0c${blessings[index]}\u3002`
    : `\u672c\u5c40\u83b7\u5f97 ${matchScore} \u5206\uff0c${blessings[index]}\u3002`;
  showScreen("result");
}

startPuzzle();
startMatch();
runLoader();
