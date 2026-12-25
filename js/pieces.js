/**
 * Four distinct chess piece renderers:
 * 1. unicode   - Crisp classic Unicode glyphs
 * 2. geometric - Minimalist Bauhaus/architectural SVG pieces
 * 3. letters   - Clean typographic badge tokens (EN SAN / AR initials)
 * 4. themed    - Staunton-inspired colored SVG pieces synced with active mode
 */
(function (global) {
  const UNICODE = {
    wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
    bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
  };

  const LETTERS_EN = { K: 'K', Q: 'Q', R: 'R', B: 'B', N: 'N', P: 'P' };
  const LETTERS_AR = { K: 'م', Q: 'و', R: 'ر', B: 'ف', N: 'ح', P: 'ب' };

  function geometricSvg(type, fill, stroke, accent) {
    const shapes = {
      K: `
        <rect x="21" y="6" width="3" height="10" rx="1" fill="${stroke}"/>
        <rect x="17.5" y="9" width="10" height="3" rx="1" fill="${stroke}"/>
        <polygon points="12,35 15,17 22.5,21 30,17 33,35" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="10" y="34.5" width="25" height="4.5" rx="2" fill="${accent}" stroke="${stroke}" stroke-width="2"/>`,
      Q: `
        <circle cx="10" cy="14" r="2.6" fill="${accent}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="22.5" cy="10" r="2.8" fill="${accent}" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="35" cy="14" r="2.6" fill="${accent}" stroke="${stroke}" stroke-width="1.8"/>
        <polygon points="11,34 10,16 17,24 22.5,12.5 28,24 35,16 34,34" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="10" y="34" width="25" height="5" rx="2" fill="${accent}" stroke="${stroke}" stroke-width="2"/>`,
      R: `
        <path d="M12 10h4.5v4.5h3.5V10h5v4.5h3.5V10H33v8l-3 3v13H15V21l-3-3z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="11" y="34" width="23" height="5" rx="2" fill="${accent}" stroke="${stroke}" stroke-width="2"/>`,
      B: `
        <circle cx="22.5" cy="9.5" r="2.5" fill="${accent}" stroke="${stroke}" stroke-width="1.8"/>
        <path d="M22.5 12.5C17 17 14 23 16 34h13c2-11-1-17-6.5-21.5z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <line x1="18.5" y1="22.5" x2="26.5" y2="18.5" stroke="${stroke}" stroke-width="2" stroke-linecap="round"/>
        <rect x="12" y="34" width="21" height="5" rx="2" fill="${accent}" stroke="${stroke}" stroke-width="2"/>`,
      N: `
        <path d="M14 34c0-9 1-14 7-19l-1-5 7 3c5 2 6 8 4 14l-5-3-2 10z" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="24" cy="17.5" r="1.5" fill="${stroke}"/>
        <rect x="11" y="34" width="23" height="5" rx="2" fill="${accent}" stroke="${stroke}" stroke-width="2"/>`,
      P: `
        <circle cx="22.5" cy="15.5" r="5.5" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
        <polygon points="15,34 19,21 26,21 30,34" fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"/>
        <rect x="12.5" y="34" width="20" height="5" rx="2" fill="${accent}" stroke="${stroke}" stroke-width="2"/>`
    };
    return `<svg viewBox="0 0 45 45" class="piece-svg" aria-hidden="true">${shapes[type]}</svg>`;
  }

  function stauntonSvg(type, fill, stroke, detail, baseAccent) {
    const shapes = {
      K: `
        <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22.5 11.63V6M20 8h5" fill="none"/>
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="${fill}"/>
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="${fill}"/>
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="${detail}"/>
          <path d="M12.5 36.5c5-2.6 15-2.6 20 0" fill="none" stroke="${baseAccent}" stroke-width="2"/>
        </g>`,
      Q: `
        <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="6" cy="12" r="2" fill="${baseAccent}"/>
          <circle cx="14" cy="9" r="2" fill="${baseAccent}"/>
          <circle cx="22.5" cy="8" r="2" fill="${baseAccent}"/>
          <circle cx="31" cy="9" r="2" fill="${baseAccent}"/>
          <circle cx="39" cy="12" r="2" fill="${baseAccent}"/>
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15L14 11v14L7 14l2 12z" fill="${fill}"/>
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" fill="${fill}"/>
          <path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none" stroke="${detail}"/>
        </g>`,
      R: `
        <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" fill="${fill}"/>
          <path d="M34 14l-3 3H14l-3-3" fill="${fill}"/>
          <path d="M31 17v12.5H14V17" fill="${fill}"/>
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" fill="${baseAccent}"/>
          <path d="M11 14h23" fill="none" stroke="${detail}"/>
        </g>`,
      B: `
        <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.35.49-2.32.47-3-.5 1.35-1.94 3-2 3-2z" fill="${fill}"/>
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" fill="${fill}"/>
          <circle cx="22.5" cy="8" r="2.5" fill="${baseAccent}"/>
          <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" stroke="${detail}"/>
        </g>`,
      N: `
        <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="${fill}"/>
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.99-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.99 2.5-3c1 0 1 3 1 3" fill="${fill}"/>
          <circle cx="15" cy="15.5" r="1.2" fill="${detail}" stroke="none"/>
          <path d="M9.5 25.5a.6 .6 0 1 1-1.2 0" fill="${detail}"/>
          <path d="M15 38.5h23" stroke="${baseAccent}" stroke-width="2"/>
        </g>`,
      P: `
        <g stroke="${stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${fill}"/>
          <path d="M12.5 38h20" stroke="${baseAccent}" stroke-width="2"/>
        </g>`
    };
    return `<svg viewBox="0 0 45 45" class="piece-svg" aria-hidden="true">${shapes[type]}</svg>`;
  }

  function renderPiece(piece, style, lang) {
    if (!piece) return '';
    const color = piece[0]; // 'w' or 'b'
    const type = piece[1];  // 'K','Q','R','B','N','P'
    const isWhite = color === 'w';

    if (style === 'unicode') {
      return `<span class="piece-unicode ${isWhite ? 'piece-w' : 'piece-b'}">${UNICODE[piece] || ''}</span>`;
    }
    if (style === 'letters') {
      const map = lang === 'ar' ? LETTERS_AR : LETTERS_EN;
      return `<span class="piece-letter ${isWhite ? 'piece-letter-w' : 'piece-letter-b'}">${map[type]}</span>`;
    }
    if (style === 'geometric') {
      const fill = isWhite ? '#FAF6EE' : '#24211D';
      const stroke = isWhite ? '#2E2720' : '#0E0D0B';
      const accent = isWhite ? '#E5D3B3' : '#4E463B';
      return geometricSvg(type, fill, stroke, accent);
    }
    // themed: rich colored pieces dynamically coordinated via CSS vars or palette
    const fill = isWhite ? 'var(--piece-theme-w-fill)' : 'var(--piece-theme-b-fill)';
    const stroke = isWhite ? 'var(--piece-theme-w-stroke)' : 'var(--piece-theme-b-stroke)';
    const detail = isWhite ? 'var(--piece-theme-w-detail)' : 'var(--piece-theme-b-detail)';
    const accent = isWhite ? 'var(--piece-theme-w-accent)' : 'var(--piece-theme-b-accent)';
    return stauntonSvg(type, fill, stroke, detail, accent);
  }

  global.GM_PIECES = { renderPiece, UNICODE };
})(window);
