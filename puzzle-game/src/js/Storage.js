/**
 * Storage.js — Persist best scores to localStorage.
 *
 * Score record shape: { moves: number, time: number (seconds) }
 * Key format in localStorage: "sliding-puzzle-scores"
 *
 * Best score = fewest moves; tie-break = shortest time.
 */
class Storage {
  constructor() {
    this._key = 'sliding-puzzle-scores';
  }

  /* ── Public API ──────────────────────────────────────────────── */

  /**
   * Returns the best score object for the given grid size, or null.
   * @param {number} size
   * @returns {{ moves: number, time: number }|null}
   */
  getBest(size) {
    return this._load()[`${size}`] ?? null;
  }

  /**
   * Attempts to update the best score for the given size.
   * @param {number} size
   * @param {number} moves
   * @param {number} time  seconds elapsed
   * @returns {boolean}  true if this score is a new personal best
   */
  tryUpdate(size, moves, time) {
    const all  = this._load();
    const key  = `${size}`;
    const prev = all[key];

    const isNewBest =
      !prev ||
      moves < prev.moves ||
      (moves === prev.moves && time < prev.time);

    if (isNewBest) {
      all[key] = { moves, time };
      this._save(all);
    }

    return isNewBest;
  }

  /** Format a score object as a human-readable string. */
  static format(score) {
    if (!score) return '--';
    const m = Math.floor(score.time / 60);
    const s = String(score.time % 60).padStart(2, '0');
    return `${score.moves} moves · ${m}:${s}`;
  }

  /* ── Private ─────────────────────────────────────────────────── */

  _load() {
    try {
      return JSON.parse(localStorage.getItem(this._key)) ?? {};
    } catch {
      return {};
    }
  }

  _save(data) {
    try {
      localStorage.setItem(this._key, JSON.stringify(data));
    } catch {
      // Storage quota exceeded — silently ignore.
    }
  }
}
