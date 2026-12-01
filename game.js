(() => {
  const SIZE = 3;
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  const boardElement = document.getElementById('board');
  const turnMark = document.getElementById('turn-mark');
  const turnLabel = document.getElementById('turn-label');
  const turnHint = document.getElementById('turn-hint');
  const scoreXLabel = document.getElementById('score-x-label');
  const scoreOLabel = document.getElementById('score-o-label');
  const scoreX = document.getElementById('score-x');
  const scoreO = document.getElementById('score-o');
  const scoreDraws = document.getElementById('score-draws');
  const resultOverlay = document.getElementById('result-overlay');
  const resultIcon = document.getElementById('result-icon');
  const resultTitle = document.getElementById('result-title');
  const resultMessage = document.getElementById('result-message');
  const modeButtons = document.querySelectorAll('[data-mode]');
  let mode = 'computer';
  let board = Array(SIZE * SIZE).fill(null);
  let currentMark = 'X';
  let state = 'playing';
  let thinking = false;
  let computerTimer = 0;
  const scores = { X: 0, O: 0, draws: 0 };

  function getWinner(cells) {
    for (const line of LINES) {
      const mark = cells[line[0]];
      if (mark && line.every(index => cells[index] === mark)) return { mark, line };
    }
    return null;
  }

  function updateScoreboard() {
    scoreXLabel.textContent = mode === 'computer' ? 'You · X' : 'Player X';
    scoreOLabel.textContent = mode === 'computer' ? 'Computer · O' : 'Player O';
    scoreX.textContent = scores.X;
    scoreO.textContent = scores.O;
    scoreDraws.textContent = scores.draws;
  }

  function updateTurnDisplay() {
    turnMark.textContent = currentMark;
    turnMark.className = `turn-mark ${currentMark === 'X' ? 'mark-x' : 'mark-o'}`;
    if (state !== 'playing') {
      turnLabel.textContent = state === 'draw' ? 'Round drawn' : 'Round complete';
    } else {
      turnLabel.textContent = thinking
        ? 'Computer is thinking…'
        : mode === 'computer'
          ? currentMark === 'X' ? 'Your turn' : 'Computer turn'
          : `Player ${currentMark}’s turn`;
    }
    turnHint.textContent = mode === 'computer' ? 'You are X · Computer is O' : 'Two players · Pass the device';
  }

  function renderBoard(winning = []) {
    boardElement.replaceChildren();
    board.forEach((mark, index) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = `cell${mark ? ` mark-${mark.toLowerCase()}` : ''}${winning.includes(index) ? ' winning-cell' : ''}`;
      cell.textContent = mark || '';
      cell.setAttribute('role', 'gridcell');
      cell.setAttribute('aria-label', `Row ${Math.floor(index / SIZE) + 1}, column ${index % SIZE + 1}${mark ? `, ${mark}` : ', empty'}`);
      cell.disabled = state !== 'playing' || Boolean(mark) || (mode === 'computer' && currentMark === 'O');
      cell.addEventListener('click', () => playAt(index));
      boardElement.append(cell);
    });
    updateTurnDisplay();
  }

  function newRound() {
    clearTimeout(computerTimer);
    thinking = false;
    state = 'playing';
    currentMark = 'X';
    board = Array(SIZE * SIZE).fill(null);
    resultOverlay.classList.remove('is-winner');
    resultOverlay.classList.add('hidden');
    renderBoard();
  }

  function finishGame(winner, line) {
    clearTimeout(computerTimer);
    state = winner ? 'won' : 'draw';
    thinking = false;
    if (winner) {
      scores[winner] += 1;
      const winnerName = mode === 'computer'
        ? winner === 'X' ? 'You' : 'The computer'
        : `Player ${winner}`;
      resultIcon.textContent = winner === 'X' ? '⚡' : '🏆';
      resultTitle.textContent = 'Congratulations!';
      resultMessage.textContent = `${winnerName} wins with three in a row!`;
      resultOverlay.classList.add('is-winner');
      renderBoard(line);
    } else {
      scores.draws += 1;
      resultIcon.textContent = '🤝';
      resultTitle.textContent = 'It’s a draw!';
      resultMessage.textContent = 'No spaces left. Give it another go.';
      renderBoard();
    }
    updateScoreboard();
    resultOverlay.classList.remove('hidden');
  }

  function playAt(index, isComputer = false) {
    if (state !== 'playing' || board[index] || (!isComputer && mode === 'computer' && currentMark === 'O')) return;
    board[index] = currentMark;
    const result = getWinner(board);
    if (result) {
      finishGame(result.mark, result.line);
      return;
    }
    if (board.every(Boolean)) {
      finishGame(null, []);
      return;
    }

    currentMark = currentMark === 'X' ? 'O' : 'X';
    if (mode === 'computer' && currentMark === 'O') {
      thinking = true;
      renderBoard();
      computerTimer = window.setTimeout(makeComputerMove, 430);
    } else {
      renderBoard();
    }
  }

  function minimax(cells, mark, depth, alpha, beta) {
    const result = getWinner(cells);
    if (result) return result.mark === 'O' ? 10 - depth : depth - 10;
    const available = cells.reduce((positions, cell, index) => {
      if (!cell) positions.push(index);
      return positions;
    }, []);
    if (!available.length) return 0;

    if (mark === 'O') {
      let best = -Infinity;
      for (const index of available) {
        cells[index] = mark;
        best = Math.max(best, minimax(cells, 'X', depth + 1, alpha, beta));
        cells[index] = null;
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
      return best;
    }

    let best = Infinity;
    for (const index of available) {
      cells[index] = mark;
      best = Math.min(best, minimax(cells, 'O', depth + 1, alpha, beta));
      cells[index] = null;
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }

  function chooseComputerMove() {
    let bestIndex = -1;
    let bestScore = -Infinity;
    for (let index = 0; index < board.length; index += 1) {
      if (board[index]) continue;
      board[index] = 'O';
      const score = minimax(board, 'X', 0, -Infinity, Infinity);
      board[index] = null;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    }
    return bestIndex;
  }

  function makeComputerMove() {
    if (state !== 'playing' || mode !== 'computer' || currentMark !== 'O') return;
    const index = chooseComputerMove();
    thinking = false;
    if (index >= 0) playAt(index, true);
  }

  modeButtons.forEach(button => {
    button.addEventListener('click', () => {
      if (mode === button.dataset.mode) return;
      mode = button.dataset.mode;
      modeButtons.forEach(option => {
        const selected = option === button;
        option.classList.toggle('active', selected);
        option.setAttribute('aria-pressed', String(selected));
      });
      scores.X = 0;
      scores.O = 0;
      scores.draws = 0;
      updateScoreboard();
      newRound();
    });
  });
  document.getElementById('restart-round').addEventListener('click', newRound);
  document.getElementById('new-game').addEventListener('click', () => {
    scores.X = 0;
    scores.O = 0;
    scores.draws = 0;
    updateScoreboard();
    newRound();
  });
  document.getElementById('continue-button').addEventListener('click', newRound);

  updateScoreboard();
  newRound();
})();
