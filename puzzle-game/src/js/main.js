/**
 * main.js — App coordinator.
 *
 * Responsibilities:
 *  • Wire up the Puzzle and Storage classes to the DOM.
 *  • Render and animate tiles.
 *  • Manage the game timer.
 *  • Handle user input (clicks, keyboard).
 *  • Show the win overlay and hint system.
 */

/* ─── Constants ──────────────────────────────────────────────────── */

// Tile dimensions and gaps for each grid size
const TILE_CONFIG = {
  3: { size: 110, gap: 8, font: '2rem'   },
  4: { size: 86,  gap: 7, font: '1.6rem' },
  5: { size: 68,  gap: 6, font: '1.2rem' },
};

// Spectrum of gradient colours for tiles (hue based on tile value)
function tileGradient(val, total) {
  const hue = Math.round((val / total) * 290); // 0° → 290° (red → purple)
  return `linear-gradient(135deg, hsl(${hue},72%,56%), hsl(${hue + 35},82%,40%))`;
}

/* ─── GameApp ────────────────────────────────────────────────────── */

class GameApp {
  constructor() {
    // Core objects
    this.puzzle  = null;
    this.storage = new Storage();

    // State
    this.gridSize     = 3;
    this.seconds      = 0;
    this._timerId     = null;
    this._started     = false;   // timer fires on first move
    this._hintVal     = null;    // currently highlighted tile value

    // Tile DOM map: value → <div class="tile">
    this._tiles = new Map();

    // DOM refs
    this._board      = document.getElementById('board');
    this._movesEl    = document.getElementById('moves');
    this._timerEl    = document.getElementById('timer');
    this._bestEl     = document.getElementById('best');
    this._hintTextEl = document.getElementById('hint-text');
    this._winOverlay = document.getElementById('win-overlay');
    this._winStats   = document.getElementById('win-stats');
    this._winBestMsg = document.getElementById('win-best-msg');

    this._bindEvents();
    this._newGame();
  }

  /* ── Event wiring ──────────────────────────────────────────── */

  _bindEvents() {
    // Difficulty selector
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.gridSize = parseInt(btn.dataset.size, 10);
        this._newGame();
      });
    });

    // Shuffle
    document.getElementById('shuffle-btn').addEventListener('click', () => {
      this._shuffle();
    });

    // Hint
    document.getElementById('hint-btn').addEventListener('click', () => {
      this._showHint();
    });

    // Play again (in win overlay)
    document.getElementById('play-again-btn').addEventListener('click', () => {
      this._winOverlay.classList.add('hidden');
      this._shuffle();
    });

    // Keyboard — arrow keys slide the empty slot in the given direction
    document.addEventListener('keydown', e => {
      const dirMap = {
        ArrowUp:    [+1,  0],   // blank moves up → tile below slides up
        ArrowDown:  [-1,  0],
        ArrowLeft:  [ 0, +1],
        ArrowRight: [ 0, -1],
      };
      if (!dirMap[e.key]) return;
      e.preventDefault();
      const [dr, dc] = dirMap[e.key];
      const { row: er, col: ec } = this.puzzle.empty;
      this._attemptMove(er + dr, ec + dc);
    });
  }

  /* ── Game lifecycle ────────────────────────────────────────── */

  _newGame() {
    this.puzzle = new Puzzle(this.gridSize);
    this._stopTimer();
    this.seconds  = 0;
    this._started = false;
    this._hintVal = null;
    this._hintTextEl.textContent = '';
    this._winOverlay.classList.add('hidden');
    this._updateStats();
    this._updateBest();
    this._render();
  }

  _shuffle() {
    const iterations = this.gridSize * this.gridSize * 25;
    this.puzzle.shuffle(iterations);
    this._stopTimer();
    this.seconds  = 0;
    this._started = false;
    this._hintVal = null;
    this._hintTextEl.textContent = '';
    this._winOverlay.classList.add('hidden');
    this._updateStats();
    this._render();
  }

  /* ── Rendering ─────────────────────────────────────────────── */

  _render() {
    this._board.innerHTML = '';
    this._tiles.clear();

    const cfg   = TILE_CONFIG[this.gridSize];
    const total = this.gridSize * this.gridSize - 1; // max tile value

    // Board container dimensions
    const boardPx = cfg.size * this.gridSize + cfg.gap * (this.gridSize - 1);
    this._board.style.width  = boardPx + 'px';
    this._board.style.height = boardPx + 'px';

    const grid = this.puzzle.getGrid();

    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const val = grid[r][c];
        if (val === 0) continue; // skip empty slot

        const el = document.createElement('div');
        el.className     = 'tile';
        el.textContent   = val;
        el.dataset.row   = r;
        el.dataset.col   = c;
        el.style.width   = cfg.size + 'px';
        el.style.height  = cfg.size + 'px';
        el.style.fontSize        = cfg.font;
        el.style.background      = tileGradient(val, total);
        el.style.transform       = this._tileTransform(r, c, cfg);
        // Disable transition for initial render (no animation)
        el.style.transition = 'none';

        el.addEventListener('click', () => {
          this._attemptMove(
            parseInt(el.dataset.row, 10),
            parseInt(el.dataset.col, 10),
          );
        });

        this._tiles.set(val, el);
        this._board.appendChild(el);
      }
    }

    // Re-enable transitions on next frame so initial placement is instant
    requestAnimationFrame(() => {
      this._tiles.forEach(el => {
        el.style.transition = '';
      });
    });
  }

  /* ── Move handling ─────────────────────────────────────────── */

  _attemptMove(row, col) {
    if (!this.puzzle.canMove(row, col)) return;
    if (this.puzzle.solved) return;

    // Clear hint state
    this._clearHint();

    // Capture where the empty slot currently is (tile's destination)
    const destRow = this.puzzle.empty.row;
    const destCol = this.puzzle.empty.col;
    const val     = this.puzzle.grid[row][col];

    // Apply the move in the model
    this.puzzle.move(row, col);

    // Start timer on first move
    if (!this._started) {
      this._started = true;
      this._startTimer();
    }

    // Animate the tile
    const tileEl = this._tiles.get(val);
    const cfg    = TILE_CONFIG[this.gridSize];
    tileEl.style.transform = this._tileTransform(destRow, destCol, cfg);
    tileEl.dataset.row = destRow;
    tileEl.dataset.col = destCol;

    this._updateStats();

    if (this.puzzle.solved) {
      this._stopTimer();
      // Wait for slide animation to finish before overlay
      setTimeout(() => this._showWin(), 250);
    }
  }

  /* ── Hint ──────────────────────────────────────────────────── */

  _showHint() {
    this._clearHint();
    const val = this.puzzle.getHint();
    if (val === null) return;

    this._hintVal = val;
    const tileEl = this._tiles.get(val);
    if (tileEl) tileEl.classList.add('hinted');
    this._hintTextEl.textContent = `Hint: slide tile ${val}`;

    // Auto-clear after 2 s
    setTimeout(() => this._clearHint(), 2000);
  }

  _clearHint() {
    if (this._hintVal !== null) {
      const tileEl = this._tiles.get(this._hintVal);
      if (tileEl) tileEl.classList.remove('hinted');
      this._hintVal = null;
    }
    this._hintTextEl.textContent = '';
  }

  /* ── Win ───────────────────────────────────────────────────── */

  _showWin() {
    const isNewBest = this.storage.tryUpdate(this.gridSize, this.puzzle.moves, this.seconds);
    const m = Math.floor(this.seconds / 60);
    const s = String(this.seconds % 60).padStart(2, '0');

    this._winStats.textContent =
      `${this.puzzle.moves} moves in ${m}:${s}`;

    this._winBestMsg.textContent = isNewBest ? '★ New Personal Best!' : '';

    this._winOverlay.classList.remove('hidden');
    this._updateBest();
  }

  /* ── Stats & Timer ─────────────────────────────────────────── */

  _startTimer() {
    this._timerId = setInterval(() => {
      this.seconds++;
      this._renderTimer();
    }, 1000);
  }

  _stopTimer() {
    if (this._timerId) {
      clearInterval(this._timerId);
      this._timerId = null;
    }
  }

  _renderTimer() {
    const m = Math.floor(this.seconds / 60);
    const s = String(this.seconds % 60).padStart(2, '0');
    this._timerEl.textContent = `${m}:${s}`;
  }

  _updateStats() {
    this._movesEl.textContent = this.puzzle ? this.puzzle.moves : 0;
    this._renderTimer();
  }

  _updateBest() {
    const best = this.storage.getBest(this.gridSize);
    this._bestEl.textContent = best ? Storage.format(best) : '--';
  }

  /* ── Helpers ───────────────────────────────────────────────── */

  _tileTransform(row, col, cfg) {
    const x = col * (cfg.size + cfg.gap);
    const y = row * (cfg.size + cfg.gap);
    return `translate(${x}px, ${y}px)`;
  }
}

/* ─── Bootstrap ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  new GameApp();
});
