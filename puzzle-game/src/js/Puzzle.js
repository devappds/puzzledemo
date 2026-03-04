/**
 * Puzzle.js — Core sliding-tile puzzle logic.
 *
 * The grid is a 2-D array of integers.
 *  • Numbers 1 … (size²-1) represent the tiles.
 *  • 0 represents the empty (blank) slot.
 *
 * Solved state example for size 3:
 *   [ [1, 2, 3],
 *     [4, 5, 6],
 *     [7, 8, 0] ]
 */
class Puzzle {
  /**
   * @param {number} size  Grid dimension (3 = 3×3, 4 = 4×4, 5 = 5×5)
   */
  constructor(size = 4) {
    this.size  = size;
    this.grid  = [];
    this.empty = { row: size - 1, col: size - 1 };
    this.moves = 0;
    this.solved = false;
    this._reset();
  }

  /* ── Public API ──────────────────────────────────────────────── */

  /** Re-initialise to the solved configuration. */
  _reset() {
    let n = 1;
    this.grid = [];
    for (let r = 0; r < this.size; r++) {
      this.grid[r] = [];
      for (let c = 0; c < this.size; c++) {
        this.grid[r][c] = (n === this.size * this.size) ? 0 : n;
        n++;
      }
    }
    this.empty  = { row: this.size - 1, col: this.size - 1 };
    this.moves  = 0;
    this.solved = false;
  }

  /**
   * Shuffle the board by performing `iterations` random valid swaps.
   * Always produces a solvable state (by construction — random valid moves).
   * @param {number} iterations
   */
  shuffle(iterations = 120) {
    this._reset();
    for (let i = 0; i < iterations; i++) {
      const neighbors = this._neighbors();
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      this._swap(pick.row, pick.col);
    }
    this.moves  = 0;
    this.solved = false;
  }

  /**
   * Attempt to slide the tile at (row, col) into the empty space.
   * @returns {boolean} true if the move was legal and applied.
   */
  move(row, col) {
    if (!this.canMove(row, col)) return false;
    this._swap(row, col);
    this.moves++;
    this.solved = this._checkWin();
    return true;
  }

  /**
   * Returns true if the tile at (row, col) is adjacent to the empty slot.
   */
  canMove(row, col) {
    const { row: er, col: ec } = this.empty;
    return (
      (row === er && Math.abs(col - ec) === 1) ||
      (col === ec && Math.abs(row - er) === 1)
    );
  }

  /**
   * Returns a shallow copy of the grid (rows are new arrays).
   */
  getGrid() {
    return this.grid.map(row => row.slice());
  }

  /**
   * Returns the (row, col) of the tile whose value equals `val`,
   * or null if not found.
   * @param {number} val
   */
  findTile(val) {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.grid[r][c] === val) return { row: r, col: c };
      }
    }
    return null;
  }

  /**
   * Returns the "correct" position for tile value `val` in a solved board.
   * @param {number} val
   */
  correctPos(val) {
    if (val === 0) return { row: this.size - 1, col: this.size - 1 };
    const idx = val - 1;
    return { row: Math.floor(idx / this.size), col: idx % this.size };
  }

  /**
   * Returns a simple hint: the tile value that should move next
   * (the misplaced tile closest to its goal using Manhattan distance).
   * @returns {number|null}  tile value, or null if already solved
   */
  getHint() {
    if (this.solved) return null;

    // Find the tile adjacent to the empty that, when moved, makes the most
    // progress (reduces Manhattan distance the most).
    let bestVal   = null;
    let bestGain  = -Infinity;

    for (const { row, col } of this._neighbors()) {
      const val = this.grid[row][col];
      if (val === 0) continue;

      const before = this._manhattan(val, row, col);
      // After moving, the tile sits at the current empty position
      const after  = this._manhattan(val, this.empty.row, this.empty.col);
      const gain   = before - after;

      if (gain > bestGain) {
        bestGain = gain;
        bestVal  = val;
      }
    }

    return bestVal;
  }

  /* ── Private helpers ─────────────────────────────────────────── */

  _swap(row, col) {
    const { row: er, col: ec } = this.empty;
    this.grid[er][ec] = this.grid[row][col];
    this.grid[row][col] = 0;
    this.empty = { row, col };
  }

  _neighbors() {
    const { row: er, col: ec } = this.empty;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    return dirs
      .map(([dr, dc]) => ({ row: er + dr, col: ec + dc }))
      .filter(({ row, col }) =>
        row >= 0 && row < this.size && col >= 0 && col < this.size
      );
  }

  _checkWin() {
    let expected = 1;
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        const isLast = (r === this.size - 1 && c === this.size - 1);
        if (this.grid[r][c] !== (isLast ? 0 : expected)) return false;
        expected++;
      }
    }
    return true;
  }

  _manhattan(val, fromRow, fromCol) {
    const { row: gr, col: gc } = this.correctPos(val);
    return Math.abs(fromRow - gr) + Math.abs(fromCol - gc);
  }
}
