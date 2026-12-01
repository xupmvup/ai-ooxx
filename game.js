const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // 橫
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // 直
  [0, 4, 8], [2, 4, 6],            // 斜
];
const CPU_DELAY_MS = 400;
const HUMAN = 'X';
const COMPUTER = 'O';

const LABELS = {
  pvp: ['X 勝', 'O 勝', '和局'],
  cpu: ['玩家勝', '電腦勝', '和局'],
};

// 回傳 { winner, line }；無人連線則為 null
function findWinner(board) {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line };
    }
  }
  return null;
}

function emptyCells(board) {
  const cells = [];
  board.forEach((v, i) => {
    if (!v) cells.push(i);
  });
  return cells;
}

// 完整 minimax：電腦（COMPUTER）得正分、玩家得負分；
// 以 depth 修正分數，讓電腦優先選最快獲勝、最慢落敗的路
function minimax(board, player, depth) {
  const result = findWinner(board);
  if (result) return result.winner === COMPUTER ? 10 - depth : depth - 10;
  const empties = emptyCells(board);
  if (empties.length === 0) return 0;

  const next = player === COMPUTER ? HUMAN : COMPUTER;
  let best = player === COMPUTER ? -Infinity : Infinity;
  for (const i of empties) {
    board[i] = player;
    const score = minimax(board, next, depth + 1);
    board[i] = null;
    best = player === COMPUTER ? Math.max(best, score) : Math.min(best, score);
  }
  return best;
}

function pickHardMove(board) {
  let bestScore = -Infinity;
  let bestMove = -1;
  for (const i of emptyCells(board)) {
    board[i] = COMPUTER;
    const score = minimax(board, HUMAN, 1);
    board[i] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = i;
    }
  }
  return bestMove;
}

function pickEasyMove(board) {
  const empties = emptyCells(board);
  return empties[Math.floor(Math.random() * empties.length)];
}

// ---- 以下為畫面與狀態 ----

const state = {
  board: Array(9).fill(null),
  turn: 'X',
  over: false,
  thinking: false,
  mode: 'pvp',
  difficulty: 'easy',
  scores: { x: 0, o: 0, draw: 0 },
  timer: null,
};

const els = {
  mode: document.getElementById('mode'),
  difficulty: document.getElementById('difficulty'),
  difficultyField: document.getElementById('difficulty-field'),
  status: document.getElementById('status'),
  cells: Array.from(document.querySelectorAll('.cell')),
  labels: [
    document.getElementById('label-x'),
    document.getElementById('label-o'),
    document.getElementById('label-draw'),
  ],
  scoreX: document.getElementById('score-x'),
  scoreO: document.getElementById('score-o'),
  scoreDraw: document.getElementById('score-draw'),
  restart: document.getElementById('restart'),
  resetScores: document.getElementById('reset-scores'),
};

function statusText() {
  if (state.thinking) return '電腦思考中…';
  return `輪到 ${state.turn}`;
}

function render(winLine) {
  els.cells.forEach((cell, i) => {
    const mark = state.board[i];
    cell.textContent = mark || '';
    if (mark) cell.dataset.mark = mark;
    else delete cell.dataset.mark;
    cell.classList.toggle('win', !!winLine && winLine.includes(i));
    // 已有棋子、對局結束、電腦思考期間皆不可點
    cell.disabled = !!mark || state.over || state.thinking;
  });
  els.scoreX.textContent = state.scores.x;
  els.scoreO.textContent = state.scores.o;
  els.scoreDraw.textContent = state.scores.draw;
}

function renderLabels() {
  LABELS[state.mode].forEach((text, i) => {
    els.labels[i].textContent = text;
  });
  els.difficultyField.hidden = state.mode !== 'cpu';
}

function cancelTimer() {
  if (state.timer !== null) {
    clearTimeout(state.timer);
    state.timer = null;
  }
  state.thinking = false;
}

function newRound() {
  cancelTimer();
  state.board = Array(9).fill(null);
  state.turn = 'X';
  state.over = false;
  els.status.textContent = statusText();
  render(null);
}

function place(index) {
  state.board[index] = state.turn;
  const result = findWinner(state.board);
  if (result) {
    state.over = true;
    state.scores[result.winner === 'X' ? 'x' : 'o'] += 1;
    els.status.textContent = `${result.winner} 獲勝！`;
    render(result.line);
    return;
  }
  if (emptyCells(state.board).length === 0) {
    state.over = true;
    state.scores.draw += 1;
    els.status.textContent = '和局';
    render(null);
    return;
  }
  state.turn = state.turn === 'X' ? 'O' : 'X';
  if (state.mode === 'cpu' && state.turn === COMPUTER) {
    state.thinking = true;
    state.timer = setTimeout(computerMove, CPU_DELAY_MS);
  }
  els.status.textContent = statusText();
  render(null);
}

function computerMove() {
  state.timer = null;
  state.thinking = false;
  const index = state.difficulty === 'hard'
    ? pickHardMove(state.board)
    : pickEasyMove(state.board);
  place(index);
}

function onCellClick(index) {
  if (state.over || state.thinking || state.board[index]) return;
  place(index);
}

function resetAll() {
  state.scores = { x: 0, o: 0, draw: 0 };
  renderLabels();
  newRound();
}

els.cells.forEach((cell, i) => {
  cell.addEventListener('click', () => onCellClick(i));
});
els.restart.addEventListener('click', newRound);
els.resetScores.addEventListener('click', resetAll);
els.mode.addEventListener('change', () => {
  state.mode = els.mode.value;
  resetAll();
});
els.difficulty.addEventListener('change', () => {
  state.difficulty = els.difficulty.value;
  resetAll();
});

// 瀏覽器重新整理時可能還原表單值，以畫面上的選單為準
state.mode = els.mode.value;
state.difficulty = els.difficulty.value;
resetAll();
