# Sliding Puzzle

A classic sliding-tile puzzle game built with vanilla HTML, CSS, and JavaScript. No build tools or dependencies required — just open `index.html` in any modern browser.

## Features

- **Three difficulty levels** — 3×3 (Easy), 4×4 (Medium), 5×5 (Hard)
- **Smooth tile animations** via CSS transforms
- **Timer & move counter** — starts on your first move
- **Personal best scores** — persisted in `localStorage`
- **Hint system** — highlights a good next move
- **Keyboard support** — arrow keys slide the blank slot

## How to play

1. Click **Shuffle** to scramble the tiles.
2. Click any tile adjacent to the blank space to slide it in.
3. Arrange the tiles in numerical order (1 … N) with the blank in the bottom-right corner.
4. Try to beat your best move count and time!

## Project structure

```
puzzle-game/
├── index.html          # Entry point — HTML skeleton & script tags
├── .gitignore
├── README.md
├── assets/             # Static assets (images, sounds, etc.)
│   └── .gitkeep
└── src/
    ├── css/
    │   └── style.css   # All styling — layout, tiles, animations, overlay
    └── js/
        ├── Puzzle.js   # Pure game logic (grid state, moves, win check, hints)
        ├── Storage.js  # localStorage wrapper for best scores
        └── main.js     # UI coordinator — rendering, events, timer, win flow
```

## Architecture

| File | Responsibility |
|------|---------------|
| `Puzzle.js` | Stateful model: grid, empty position, shuffle, move validation, win detection, hint calculation (Manhattan distance) |
| `Storage.js` | Thin wrapper around `localStorage`; stores one best-score record per grid size |
| `main.js` | `GameApp` class — wires Puzzle + Storage to the DOM, manages tile elements, CSS transitions, timer, and the win overlay |

## Running locally

No server needed for basic play:

```bash
# macOS / Linux
open puzzle-game/index.html

# Windows
start puzzle-game/index.html
```

If your browser restricts local `file://` access, use any static file server:

```bash
npx serve puzzle-game
# or
python -m http.server --directory puzzle-game 8080
```

## Keyboard controls

| Key | Action |
|-----|--------|
| `↑` | Slide tile below blank upward |
| `↓` | Slide tile above blank downward |
| `←` | Slide tile to the right of blank leftward |
| `→` | Slide tile to the left of blank rightward |
