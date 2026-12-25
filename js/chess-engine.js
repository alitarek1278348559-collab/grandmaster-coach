/**
 * Grandmaster Coach — Complete Chess Rules Engine, AI Search,
 * Threat Detector, Position Anatomy, Move Classifier & Game Auditor.
 * Zero external dependencies. Works in Browser and Node.js.
 */
(function (global) {
  const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const PIECE_VALUES = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };

  // Level 1..10 approximate ELO mapping
  const LEVEL_ELO = [600, 800, 950, 1100, 1250, 1400, 1550, 1750, 1950, 2150];

  // Piece-square tables from White's perspective (index 0 = a8, index 63 = h1)
  const PST = {
    P: [
       0,  0,  0,  0,  0,  0,  0,  0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 30, 30, 20, 10, 10,
       5,  5, 10, 27, 27, 10,  5,  5,
       0,  0,  0, 24, 24,  0,  0,  0,
       5, -5,-10,  0,  0,-10, -5,  5,
       5, 10, 10,-20,-20, 10, 10,  5,
       0,  0,  0,  0,  0,  0,  0,  0
    ],
    N: [
      -50,-40,-30,-30,-30,-30,-40,-50,
      -40,-20,  0,  0,  0,  0,-20,-40,
      -30,  0, 10, 15, 15, 10,  0,-30,
      -30,  5, 15, 20, 20, 15,  5,-30,
      -30,  0, 15, 20, 20, 15,  0,-30,
      -30,  5, 10, 15, 15, 10,  5,-30,
      -40,-20,  0,  5,  5,  0,-20,-40,
      -50,-40,-30,-30,-30,-30,-40,-50
    ],
    B: [
      -20,-10,-10,-10,-10,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5, 10, 10,  5,  0,-10,
      -10,  5,  5, 10, 10,  5,  5,-10,
      -10,  0, 10, 10, 10, 10,  0,-10,
      -10, 10, 10, 10, 10, 10, 10,-10,
      -10,  5,  0,  0,  0,  0,  5,-10,
      -20,-10,-10,-10,-10,-10,-10,-20
    ],
    R: [
       0,  0,  0,  0,  0,  0,  0,  0,
       5, 10, 10, 10, 10, 10, 10,  5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
      -5,  0,  0,  0,  0,  0,  0, -5,
       0,  0,  0,  6,  6,  0,  0,  0
    ],
    Q: [
      -20,-10,-10, -5, -5,-10,-10,-20,
      -10,  0,  0,  0,  0,  0,  0,-10,
      -10,  0,  5,  5,  5,  5,  0,-10,
       -5,  0,  5,  5,  5,  5,  0, -5,
        0,  0,  5,  5,  5,  5,  0, -5,
      -10,  5,  5,  5,  5,  5,  0,-10,
      -10,  0,  5,  0,  0,  0,  0,-10,
      -20,-10,-10, -5, -5,-10,-10,-20
    ],
    K: [
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -30,-40,-40,-50,-50,-40,-40,-30,
      -20,-30,-30,-40,-40,-30,-30,-20,
      -10,-20,-20,-20,-20,-20,-20,-10,
       20, 20,  0,  0,  0,  0, 20, 20,
       20, 30, 10,  0,  0, 10, 30, 20
    ],
    K_END: [
      -50,-40,-30,-20,-20,-30,-40,-50,
      -30,-20,-10,  0,  0,-10,-20,-30,
      -30,-10, 20, 30, 30, 20,-10,-30,
      -30,-10, 30, 40, 40, 30,-10,-30,
      -30,-10, 30, 40, 40, 30,-10,-30,
      -30,-10, 20, 30, 30, 20,-10,-30,
      -30,-30,  0,  0,  0,  0,-30,-30,
      -50,-30,-30,-30,-30,-30,-30,-50
    ]
  };

  function idxToCoord(idx) {
    return { r: idx >> 3, c: idx & 7 };
  }
  function coordToIdx(r, c) {
    return (r << 3) + c;
  }
  function idxToAlg(idx) {
    return FILES[idx & 7] + RANKS[idx >> 3];
  }
  function algToIdx(alg) {
    if (!alg || alg.length !== 2) return -1;
    const c = FILES.indexOf(alg[0].toLowerCase());
    const r = RANKS.indexOf(alg[1]);
    if (c < 0 || r < 0) return -1;
    return coordToIdx(r, c);
  }
  function oppColor(color) {
    return color === 'w' ? 'b' : 'w';
  }

  function createInitialState() {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    return loadFen(startFen);
  }

  function cloneState(s) {
    return {
      board: s.board.slice(),
      turn: s.turn,
      castling: { K: s.castling.K, Q: s.castling.Q, k: s.castling.k, q: s.castling.q },
      ep: s.ep,
      halfmove: s.halfmove,
      fullmove: s.fullmove,
      positionCounts: { ...s.positionCounts }
    };
  }

  function positionKey(s) {
    const b = s.board.map(p => p || '.').join('');
    const cast = (s.castling.K ? 'K' : '') + (s.castling.Q ? 'Q' : '') +
                 (s.castling.k ? 'k' : '') + (s.castling.q ? 'q' : '') || '-';
    return `${b}|${s.turn}|${cast}|${s.ep}`;
  }

  function loadFen(fen) {
    const parts = fen.trim().split(/\s+/);
    const board = new Array(64).fill(null);
    const rows = parts[0].split('/');
    for (let r = 0; r < 8; r++) {
      let c = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') {
          c += parseInt(ch, 10);
        } else {
          const isUpper = ch === ch.toUpperCase();
          board[coordToIdx(r, c)] = (isUpper ? 'w' : 'b') + ch.toUpperCase();
          c++;
        }
      }
    }
    const turn = parts[1] === 'b' ? 'b' : 'w';
    const castStr = parts[2] || '-';
    const castling = {
      K: castStr.includes('K'),
      Q: castStr.includes('Q'),
      k: castStr.includes('k'),
      q: castStr.includes('q')
    };
    const ep = parts[3] && parts[3] !== '-' ? algToIdx(parts[3]) : -1;
    const halfmove = parseInt(parts[4] || '0', 10) || 0;
    const fullmove = parseInt(parts[5] || '1', 10) || 1;
    const state = { board, turn, castling, ep, halfmove, fullmove, positionCounts: {} };
    state.positionCounts[positionKey(state)] = 1;
    return state;
  }

  function toFen(s) {
    const rows = [];
    for (let r = 0; r < 8; r++) {
      let empty = 0;
      let row = '';
      for (let c = 0; c < 8; c++) {
        const p = s.board[coordToIdx(r, c)];
        if (!p) {
          empty++;
        } else {
          if (empty) { row += empty; empty = 0; }
          row += p[0] === 'w' ? p[1] : p[1].toLowerCase();
        }
      }
      if (empty) row += empty;
      rows.push(row);
    }
    const cast = (s.castling.K ? 'K' : '') + (s.castling.Q ? 'Q' : '') +
                 (s.castling.k ? 'k' : '') + (s.castling.q ? 'q' : '') || '-';
    const ep = s.ep >= 0 ? idxToAlg(s.ep) : '-';
    return `${rows.join('/')} ${s.turn} ${cast} ${ep} ${s.halfmove} ${s.fullmove}`;
  }

  function findKing(board, color) {
    const target = color + 'K';
    for (let i = 0; i < 64; i++) {
      if (board[i] === target) return i;
    }
    return -1;
  }

  const KNIGHT_OFFSETS = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
  const BISHOP_DIRS = [[-1,-1],[-1,1],[1,-1],[1,1]];
  const ROOK_DIRS = [[-1,0],[1,0],[0,-1],[0,1]];
  const KING_OFFSETS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

  function isSquareAttacked(board, sq, byColor) {
    const { r, c } = idxToCoord(sq);
    // Pawns
    const pawnDir = byColor === 'w' ? 1 : -1;
    const pr = r + pawnDir;
    if (pr >= 0 && pr < 8) {
      if (c > 0 && board[coordToIdx(pr, c - 1)] === byColor + 'P') return true;
      if (c < 7 && board[coordToIdx(pr, c + 1)] === byColor + 'P') return true;
    }
    // Knights
    for (const [dr, dc] of KNIGHT_OFFSETS) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[coordToIdx(nr, nc)] === byColor + 'N') return true;
    }
    // King
    for (const [dr, dc] of KING_OFFSETS) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[coordToIdx(nr, nc)] === byColor + 'K') return true;
    }
    // Diagonals (B, Q)
    for (const [dr, dc] of BISHOP_DIRS) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[coordToIdx(nr, nc)];
        if (p) {
          if (p[0] === byColor && (p[1] === 'B' || p[1] === 'Q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    // Orthogonals (R, Q)
    for (const [dr, dc] of ROOK_DIRS) {
      let nr = r + dr, nc = c + dc;
      while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
        const p = board[coordToIdx(nr, nc)];
        if (p) {
          if (p[0] === byColor && (p[1] === 'R' || p[1] === 'Q')) return true;
          break;
        }
        nr += dr; nc += dc;
      }
    }
    return false;
  }

  function inCheck(state, color = state.turn) {
    const kSq = findKing(state.board, color);
    if (kSq < 0) return false;
    return isSquareAttacked(state.board, kSq, oppColor(color));
  }

  function generatePseudoMoves(state, color = state.turn, capturesOnly = false) {
    const moves = [];
    const board = state.board;
    const enemy = oppColor(color);

    for (let sq = 0; sq < 64; sq++) {
      const p = board[sq];
      if (!p || p[0] !== color) continue;
      const type = p[1];
      const { r, c } = idxToCoord(sq);

      if (type === 'P') {
        const dir = color === 'w' ? -1 : 1;
        const startRank = color === 'w' ? 6 : 1;
        const promoRank = color === 'w' ? 0 : 7;
        const nr = r + dir;

        // Forward pushes
        if (!capturesOnly && nr >= 0 && nr < 8) {
          const fwd = coordToIdx(nr, c);
          if (!board[fwd]) {
            if (nr === promoRank) {
              for (const pr of ['Q', 'R', 'B', 'N']) {
                moves.push({ from: sq, to: fwd, piece: p, promo: pr });
              }
            } else {
              moves.push({ from: sq, to: fwd, piece: p });
              if (r === startRank) {
                const fwd2 = coordToIdx(r + dir * 2, c);
                if (!board[fwd2]) {
                  moves.push({ from: sq, to: fwd2, piece: p, doublePush: true });
                }
              }
            }
          }
        }
        // Captures & en passant
        if (nr >= 0 && nr < 8) {
          for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (nc < 0 || nc >= 8) continue;
            const targetSq = coordToIdx(nr, nc);
            const target = board[targetSq];
            if (target && target[0] === enemy) {
              if (nr === promoRank) {
                for (const pr of ['Q', 'R', 'B', 'N']) {
                  moves.push({ from: sq, to: targetSq, piece: p, capture: target, promo: pr });
                }
              } else {
                moves.push({ from: sq, to: targetSq, piece: p, capture: target });
              }
            } else if (targetSq === state.ep) {
              moves.push({ from: sq, to: targetSq, piece: p, capture: enemy + 'P', ep: true });
            }
          }
        }
      } else if (type === 'N') {
        for (const [dr, dc] of KNIGHT_OFFSETS) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const tSq = coordToIdx(nr, nc);
          const t = board[tSq];
          if (!t && !capturesOnly) moves.push({ from: sq, to: tSq, piece: p });
          else if (t && t[0] === enemy) moves.push({ from: sq, to: tSq, piece: p, capture: t });
        }
      } else if (type === 'B' || type === 'R' || type === 'Q') {
        const dirs = type === 'B' ? BISHOP_DIRS : type === 'R' ? ROOK_DIRS : BISHOP_DIRS.concat(ROOK_DIRS);
        for (const [dr, dc] of dirs) {
          let nr = r + dr, nc = c + dc;
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const tSq = coordToIdx(nr, nc);
            const t = board[tSq];
            if (!t) {
              if (!capturesOnly) moves.push({ from: sq, to: tSq, piece: p });
            } else {
              if (t[0] === enemy) moves.push({ from: sq, to: tSq, piece: p, capture: t });
              break;
            }
            nr += dr; nc += dc;
          }
        }
      } else if (type === 'K') {
        for (const [dr, dc] of KING_OFFSETS) {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
          const tSq = coordToIdx(nr, nc);
          const t = board[tSq];
          if (!t && !capturesOnly) moves.push({ from: sq, to: tSq, piece: p });
          else if (t && t[0] === enemy) moves.push({ from: sq, to: tSq, piece: p, capture: t });
        }
        // Castling
        if (!capturesOnly) {
          const baseRank = color === 'w' ? 7 : 0;
          if (r === baseRank && c === 4 && !isSquareAttacked(board, sq, enemy)) {
            if (color === 'w' ? state.castling.K : state.castling.k) {
              const f = coordToIdx(baseRank, 5), g = coordToIdx(baseRank, 6);
              if (!board[f] && !board[g] &&
                  !isSquareAttacked(board, f, enemy) &&
                  !isSquareAttacked(board, g, enemy)) {
                moves.push({ from: sq, to: g, piece: p, castle: 'K' });
              }
            }
            if (color === 'w' ? state.castling.Q : state.castling.q) {
              const d = coordToIdx(baseRank, 3), cc = coordToIdx(baseRank, 2), b = coordToIdx(baseRank, 1);
              if (!board[d] && !board[cc] && !board[b] &&
                  !isSquareAttacked(board, d, enemy) &&
                  !isSquareAttacked(board, cc, enemy)) {
                moves.push({ from: sq, to: cc, piece: p, castle: 'Q' });
              }
            }
          }
        }
      }
    }
    return moves;
  }

  function applyMoveRaw(state, move) {
    const next = {
      board: state.board.slice(),
      turn: oppColor(state.turn),
      castling: { ...state.castling },
      ep: -1,
      halfmove: (move.capture || move.piece[1] === 'P') ? 0 : state.halfmove + 1,
      fullmove: state.turn === 'b' ? state.fullmove + 1 : state.fullmove,
      positionCounts: state.positionCounts
    };

    const { from, to, piece } = move;
    next.board[from] = null;

    if (move.ep) {
      const capRank = piece[0] === 'w' ? (to >> 3) + 1 : (to >> 3) - 1;
      next.board[coordToIdx(capRank, to & 7)] = null;
    }

    if (move.castle) {
      const rank = piece[0] === 'w' ? 7 : 0;
      if (move.castle === 'K') {
        next.board[coordToIdx(rank, 5)] = piece[0] + 'R';
        next.board[coordToIdx(rank, 7)] = null;
      } else {
        next.board[coordToIdx(rank, 3)] = piece[0] + 'R';
        next.board[coordToIdx(rank, 0)] = null;
      }
    }

    next.board[to] = move.promo ? (piece[0] + move.promo) : piece;

    if (move.doublePush) {
      const epRank = piece[0] === 'w' ? (from >> 3) - 1 : (from >> 3) + 1;
      next.ep = coordToIdx(epRank, from & 7);
    }

    // Update castling rights
    if (piece === 'wK') { next.castling.K = false; next.castling.Q = false; }
    if (piece === 'bK') { next.castling.k = false; next.castling.q = false; }
    if (from === 63 || to === 63) next.castling.K = false;
    if (from === 56 || to === 56) next.castling.Q = false;
    if (from === 7 || to === 7) next.castling.k = false;
    if (from === 0 || to === 0) next.castling.q = false;

    return next;
  }

  function applyMove(state, move) {
    const next = applyMoveRaw(state, move);
    next.positionCounts = { ...state.positionCounts };
    const key = positionKey(next);
    next.positionCounts[key] = (next.positionCounts[key] || 0) + 1;
    return next;
  }

  function generateLegalMoves(state, color = state.turn, capturesOnly = false) {
    const pseudo = generatePseudoMoves(state, color, capturesOnly);
    const legal = [];
    for (const m of pseudo) {
      const next = applyMoveRaw(state, m);
      if (!inCheck(next, color)) legal.push(m);
    }
    return legal;
  }

  function formatSan(state, move, allLegal) {
    const legal = allLegal || generateLegalMoves(state, state.turn);
    let san = '';
    if (move.castle === 'K') {
      san = 'O-O';
    } else if (move.castle === 'Q') {
      san = 'O-O-O';
    } else {
      const pType = move.piece[1];
      if (pType !== 'P') {
        san += pType;
        // Disambiguation
        const others = legal.filter(m =>
          m.piece === move.piece && m.to === move.to && m.from !== move.from
        );
        if (others.length > 0) {
          const sameFile = others.some(m => (m.from & 7) === (move.from & 7));
          const sameRank = others.some(m => (m.from >> 3) === (move.from >> 3));
          if (!sameFile) san += FILES[move.from & 7];
          else if (!sameRank) san += RANKS[move.from >> 3];
          else san += idxToAlg(move.from);
        }
      } else if (move.capture) {
        san += FILES[move.from & 7];
      }
      if (move.capture) san += 'x';
      san += idxToAlg(move.to);
      if (move.promo) san += '=' + move.promo;
    }

    const next = applyMoveRaw(state, move);
    if (inCheck(next, next.turn)) {
      const resp = generateLegalMoves(next, next.turn);
      san += resp.length === 0 ? '#' : '+';
    }
    return san;
  }

  /**
   * Strictly validate a move given (from, to, promo) or SAN string.
   * Returns { ok: true, move, san, nextState } or { ok: false, errorKey }.
   */
  function validateFromTo(state, from, to, promo = null) {
    const piece = state.board[from];
    if (!piece || piece[0] !== state.turn) {
      return { ok: false, errorKey: 'errNoPiece' };
    }
    const legal = generateLegalMoves(state, state.turn);
    const matching = legal.filter(m => m.from === from && m.to === to);
    if (matching.length > 0) {
      let chosen = matching[0];
      if (matching.length > 1) {
        const pr = promo || 'Q';
        chosen = matching.find(m => m.promo === pr) || matching[0];
      }
      const san = formatSan(state, chosen, legal);
      const nextState = applyMove(state, chosen);
      return { ok: true, move: chosen, san, nextState };
    }

    // Diagnose why it failed for crisp single-line feedback
    const pseudo = generatePseudoMoves(state, state.turn).filter(m => m.from === from && m.to === to);
    if (pseudo.length > 0) {
      return { ok: false, errorKey: 'errLeavesKingInCheck' };
    }
    // Check castling attempt
    if (piece[1] === 'K' && Math.abs((to & 7) - (from & 7)) === 2 && (to >> 3) === (from >> 3)) {
      const kingside = (to & 7) > (from & 7);
      const hasRight = state.turn === 'w'
        ? (kingside ? state.castling.K : state.castling.Q)
        : (kingside ? state.castling.k : state.castling.q);
      return { ok: false, errorKey: hasRight ? 'errCastleBlocked' : 'errCastleRights' };
    }
    return { ok: false, errorKey: 'errIllegalPiece' };
  }

  function parseAndValidateSan(state, rawInput) {
    const clean = (rawInput || '').trim()
      .replace(/[+#!?]+$/g, '')
      .replace(/0/g, 'O');
    if (!clean) return { ok: false, errorKey: 'errBadSan' };

    const legal = generateLegalMoves(state, state.turn);

    // Castling
    if (/^O-O$/i.test(clean)) {
      const m = legal.find(x => x.castle === 'K');
      if (m) return { ok: true, move: m, san: formatSan(state, m, legal), nextState: applyMove(state, m) };
      const hasRight = state.turn === 'w' ? state.castling.K : state.castling.k;
      return { ok: false, errorKey: hasRight ? 'errCastleBlocked' : 'errCastleRights' };
    }
    if (/^O-O-O$/i.test(clean)) {
      const m = legal.find(x => x.castle === 'Q');
      if (m) return { ok: true, move: m, san: formatSan(state, m, legal), nextState: applyMove(state, m) };
      const hasRight = state.turn === 'w' ? state.castling.Q : state.castling.q;
      return { ok: false, errorKey: hasRight ? 'errCastleBlocked' : 'errCastleRights' };
    }

    // Standard move regex: [KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?
    const match = clean.match(/^([KQRBN])?([a-h])?([1-8])?(x)?([a-h][1-8])(?:=([QRBNqrbn]))?$/);
    if (!match) return { ok: false, errorKey: 'errBadSan' };

    const pieceType = match[1] || 'P';
    const disFile = match[2] || null;
    const disRank = match[3] || null;
    const targetSq = algToIdx(match[5]);
    const promo = match[6] ? match[6].toUpperCase() : null;

    let candidates = legal.filter(m =>
      m.piece[1] === pieceType &&
      m.to === targetSq &&
      (!disFile || FILES[m.from & 7] === disFile) &&
      (!disRank || RANKS[m.from >> 3] === disRank)
    );

    if (candidates.length > 1) {
      if (promo) {
        candidates = candidates.filter(m => m.promo === promo);
      } else if (candidates.every(m => m.from === candidates[0].from && m.promo)) {
        // Default pawn promotion to Q if omitted
        candidates = [candidates.find(m => m.promo === 'Q') || candidates[0]];
      }
    }

    if (candidates.length === 1) {
      const chosen = candidates[0];
      return { ok: true, move: chosen, san: formatSan(state, chosen, legal), nextState: applyMove(state, chosen) };
    }
    if (candidates.length > 1) return { ok: false, errorKey: 'errAmbiguous' };

    // Check if pseudo-legal (leaves king in check)
    const pseudo = generatePseudoMoves(state, state.turn).filter(m =>
      m.piece[1] === pieceType && m.to === targetSq &&
      (!disFile || FILES[m.from & 7] === disFile) &&
      (!disRank || RANKS[m.from >> 3] === disRank)
    );
    if (pseudo.length > 0) return { ok: false, errorKey: 'errLeavesKingInCheck' };
    return { ok: false, errorKey: 'errNoMoveFound' };
  }

  function isInsufficientMaterial(board) {
    const pieces = [];
    for (let i = 0; i < 64; i++) {
      if (board[i] && board[i][1] !== 'K') pieces.push({ p: board[i], idx: i });
    }
    if (pieces.length === 0) return true;
    if (pieces.length === 1 && (pieces[0].p[1] === 'N' || pieces[0].p[1] === 'B')) return true;
    if (pieces.length === 2 &&
        pieces[0].p[1] === 'B' && pieces[1].p[1] === 'B' &&
        pieces[0].p[0] !== pieces[1].p[0]) {
      const sqColor0 = ((pieces[0].idx >> 3) + (pieces[0].idx & 7)) & 1;
      const sqColor1 = ((pieces[1].idx >> 3) + (pieces[1].idx & 7)) & 1;
      if (sqColor0 === sqColor1) return true;
    }
    return false;
  }

  function getGameStatus(state) {
    const legal = generateLegalMoves(state, state.turn);
    const checked = inCheck(state, state.turn);
    if (legal.length === 0) {
      if (checked) {
        return { over: true, result: state.turn === 'w' ? '0-1' : '1-0', reason: 'checkmate', winner: oppColor(state.turn), inCheck: true };
      }
      return { over: true, result: '1/2-1/2', reason: 'stalemate', winner: null, inCheck: false };
    }
    if (isInsufficientMaterial(state.board)) {
      return { over: true, result: '1/2-1/2', reason: 'material', winner: null, inCheck: checked };
    }
    if (state.halfmove >= 100) {
      return { over: true, result: '1/2-1/2', reason: 'fifty', winner: null, inCheck: checked };
    }
    const key = positionKey(state);
    if ((state.positionCounts[key] || 0) >= 3) {
      return { over: true, result: '1/2-1/2', reason: 'repetition', winner: null, inCheck: checked };
    }
    return { over: false, result: null, reason: null, winner: null, inCheck: checked };
  }

  function getMaterialBalance(board) {
    let white = 0, black = 0;
    const capturedByWhite = [], capturedByBlack = [];
    const startCounts = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
    const wCounts = { P: 0, N: 0, B: 0, R: 0, Q: 0 };
    const bCounts = { P: 0, N: 0, B: 0, R: 0, Q: 0 };
    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p || p[1] === 'K') continue;
      if (p[0] === 'w') { white += PIECE_VALUES[p[1]]; wCounts[p[1]]++; }
      else { black += PIECE_VALUES[p[1]]; bCounts[p[1]]++; }
    }
    for (const t of ['Q', 'R', 'B', 'N', 'P']) {
      for (let k = 0; k < Math.max(0, startCounts[t] - bCounts[t]); k++) capturedByWhite.push('b' + t);
      for (let k = 0; k < Math.max(0, startCounts[t] - wCounts[t]); k++) capturedByBlack.push('w' + t);
    }
    return {
      white: Math.round(white / 100),
      black: Math.round(black / 100),
      diff: Math.round((white - black) / 100),
      rawDiff: white - black,
      capturedByWhite,
      capturedByBlack
    };
  }

  function detectPhase(state, plyCount) {
    let nonPawn = 0;
    let queens = 0;
    for (let i = 0; i < 64; i++) {
      const p = state.board[i];
      if (!p || p[1] === 'K' || p[1] === 'P') continue;
      nonPawn += PIECE_VALUES[p[1]];
      if (p[1] === 'Q') queens++;
    }
    if (nonPawn <= 2400 || (queens === 0 && nonPawn <= 3400)) return 'endgame';
    if (plyCount < 16 && nonPawn >= 4800) return 'opening';
    return 'middlegame';
  }

  /**
   * Static evaluation in centipawns from White's perspective.
   */
  function evaluate(state) {
    const board = state.board;
    let score = 0;
    let wBishops = 0, bBishops = 0;
    let nonPawnMaterial = 0;

    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      const type = p[1];
      if (type !== 'K' && type !== 'P') nonPawnMaterial += PIECE_VALUES[type];
    }
    const isEndgame = nonPawnMaterial <= 2600;

    for (let i = 0; i < 64; i++) {
      const p = board[i];
      if (!p) continue;
      const isW = p[0] === 'w';
      const type = p[1];
      const val = PIECE_VALUES[type];
      const table = (type === 'K' && isEndgame) ? PST.K_END : PST[type];
      const pstIdx = isW ? i : ((7 - (i >> 3)) << 3) + (i & 7);
      const total = val + (table ? table[pstIdx] : 0);
      score += isW ? total : -total;
      if (type === 'B') { if (isW) wBishops++; else bBishops++; }
    }

    if (wBishops >= 2) score += 32;
    if (bBishops >= 2) score -= 32;

    // Center occupancy bonus
    const center = [27, 28, 35, 36]; // d5, e5, d4, e4
    for (const sq of center) {
      const p = board[sq];
      if (!p) continue;
      if (p[1] === 'P') score += p[0] === 'w' ? 14 : -14;
      else if (p[1] === 'N' || p[1] === 'B') score += p[0] === 'w' ? 10 : -10;
    }

    return score;
  }

  function orderMoves(moves) {
    return moves.sort((a, b) => scoreMoveHeuristic(b) - scoreMoveHeuristic(a));
  }

  function scoreMoveHeuristic(m) {
    let s = 0;
    if (m.capture) {
      s += 1000 + PIECE_VALUES[m.capture[1]] * 10 - PIECE_VALUES[m.piece[1]];
    }
    if (m.promo) s += 900 + PIECE_VALUES[m.promo];
    if (m.castle) s += 120;
    // Center preference
    const r = m.to >> 3, c = m.to & 7;
    const dist = Math.abs(3.5 - r) + Math.abs(3.5 - c);
    s += (7 - dist) * 4;
    return s;
  }

  function quiescence(state, alpha, beta, qDepth) {
    const stand = evaluate(state);
    const sign = state.turn === 'w' ? 1 : -1;
    const standPat = stand * sign;
    if (qDepth <= 0) return standPat;
    if (standPat >= beta) return beta;
    if (alpha < standPat) alpha = standPat;

    const captures = orderMoves(generateLegalMoves(state, state.turn, true));
    for (const m of captures) {
      const next = applyMoveRaw(state, m);
      const score = -quiescence(next, -beta, -alpha, qDepth - 1);
      if (score >= beta) return beta;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }

  function negamax(state, depth, alpha, beta, qDepth) {
    if (depth === 0) return quiescence(state, alpha, beta, qDepth);
    const legal = generateLegalMoves(state, state.turn);
    if (legal.length === 0) {
      if (inCheck(state, state.turn)) return -100000 - depth;
      return 0;
    }
    orderMoves(legal);
    let best = -Infinity;
    for (const m of legal) {
      const next = applyMoveRaw(state, m);
      const score = -negamax(next, depth - 1, -beta, -alpha, qDepth);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  }

  /**
   * Search best moves ranked from White's perspective or side-to-move perspective.
   * Returns { bestMove, bestSan, evalWhiteCp, candidates }.
   */
  function searchBestMove(state, level = 6) {
    const legal = generateLegalMoves(state, state.turn);
    if (legal.length === 0) return { bestMove: null, bestSan: null, evalWhiteCp: 0, candidates: [] };

    // Depth & quiescence scaling by level (kept snappy in browser!)
    let depth = 2;
    let qDepth = 2;
    let noise = 0;
    let pickTopN = 1;

    if (level <= 1) { depth = 1; qDepth = 0; noise = 260; pickTopN = 4; }
    else if (level === 2) { depth = 1; qDepth = 1; noise = 180; pickTopN = 3; }
    else if (level === 3) { depth = 2; qDepth = 0; noise = 140; pickTopN = 3; }
    else if (level === 4) { depth = 2; qDepth = 1; noise = 95; pickTopN = 2; }
    else if (level === 5) { depth = 2; qDepth = 2; noise = 60; pickTopN = 2; }
    else if (level === 6) { depth = 2; qDepth = 2; noise = 30; pickTopN = 1; }
    else if (level === 7) { depth = 3; qDepth = 1; noise = 18; pickTopN = 1; }
    else if (level === 8) { depth = 3; qDepth = 2; noise = 8; pickTopN = 1; }
    else if (level === 9) { depth = 3; qDepth = 3; noise = 0; pickTopN = 1; }
    else { depth = 3; qDepth = 4; noise = 0; pickTopN = 1; }

    // If very few pieces (endgame), boost depth by 1 safely
    let piecesCount = 0;
    for (let i = 0; i < 64; i++) if (state.board[i]) piecesCount++;
    if (piecesCount <= 10 && level >= 6) depth = Math.min(depth + 1, 4);

    orderMoves(legal);
    const sign = state.turn === 'w' ? 1 : -1;
    const scored = [];

    for (const m of legal) {
      const next = applyMoveRaw(state, m);
      const raw = -negamax(next, depth - 1, -Infinity, Infinity, qDepth);
      const evalForTurn = raw;
      const noisy = evalForTurn + (noise ? (Math.random() * 2 - 1) * noise : 0);
      scored.push({
        move: m,
        san: formatSan(state, m, legal),
        scoreTurn: evalForTurn,
        noisyScore: noisy,
        evalWhiteCp: evalForTurn * sign
      });
    }

    scored.sort((a, b) => b.scoreTurn - a.scoreTurn);
    const byNoise = scored.slice().sort((a, b) => b.noisyScore - a.noisyScore);
    const chosen = level <= 2 && Math.random() < 0.35
      ? byNoise[Math.min(Math.floor(Math.random() * pickTopN), byNoise.length - 1)]
      : byNoise[0];

    return {
      bestMove: scored[0].move,
      bestSan: scored[0].san,
      bestEvalWhiteCp: scored[0].evalWhiteCp,
      chosenMove: chosen.move,
      chosenSan: chosen.san,
      chosenEvalWhiteCp: chosen.evalWhiteCp,
      candidates: scored.slice(0, 4)
    };
  }

  /**
   * Quick evaluation of a single move (for the Quick Eval card & full game audit).
   */
  function classifyMove(cpLoss, isBookMove = false, isOnlyGreat = false, isSacBrilliant = false) {
    if (isBookMove) return 'book';
    if (isSacBrilliant && cpLoss <= 25) return 'brilliant';
    if (isOnlyGreat && cpLoss <= 15) return 'great';
    if (cpLoss <= 35) return 'good';
    if (cpLoss <= 95) return 'inaccuracy';
    if (cpLoss <= 220) return 'mistake';
    return 'blunder';
  }

  /**
   * Detect active threats on the board for a given color (what opponent threatens right now).
   */
  function detectThreats(state, targetColor, lang = 'ar') {
    const threats = [];
    const enemy = oppColor(targetColor);
    const board = state.board;

    if (inCheck(state, targetColor)) {
      threats.push(lang === 'ar'
        ? 'ملكك تحت الكش مباشرة — يجب إزالة الكش فورًا.'
        : 'Your king is currently in check — respond immediately.');
    }

    // Hanging or attacked valuable pieces
    const enemyPseudo = generatePseudoMoves({ ...state, turn: enemy }, enemy, true);
    const attackedSquares = new Map();
    for (const m of enemyPseudo) {
      if (m.capture && m.capture[0] === targetColor && m.capture[1] !== 'K') {
        const prev = attackedSquares.get(m.to);
        if (!prev || PIECE_VALUES[m.piece[1]] < PIECE_VALUES[prev.attacker[1]]) {
          attackedSquares.set(m.to, { attacker: m.piece, target: m.capture, sq: m.to });
        }
      }
    }

    const pieceNamesAr = { P: 'بيدق', N: 'حصان', B: 'فيل', R: 'رخ', Q: 'وزير', K: 'ملك' };
    const pieceNamesEn = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };

    for (const info of attackedSquares.values()) {
      const defended = isSquareAttacked(board, info.sq, targetColor);
      const valTarget = PIECE_VALUES[info.target[1]];
      const valAtk = PIECE_VALUES[info.attacker[1]];
      const sqName = idxToAlg(info.sq);
      if (!defended && valTarget >= 300) {
        threats.push(lang === 'ar'
          ? `${pieceNamesAr[info.target[1]]} غير محمي في ${sqName} ومهدد بالأسر.`
          : `Undefended ${pieceNamesEn[info.target[1]]} on ${sqName} is under attack.`);
      } else if (valAtk < valTarget) {
        threats.push(lang === 'ar'
          ? `${pieceNamesAr[info.target[1]]} في ${sqName} مهدد بقطعة أقل قيمة (${pieceNamesAr[info.attacker[1]]}).`
          : `${pieceNamesEn[info.target[1]]} on ${sqName} is attacked by a lower-value ${pieceNamesEn[info.attacker[1]]}.`);
      }
    }

    // Immediate mate-in-1 threat by enemy
    if (!inCheck(state, enemy)) {
      const testState = { ...state, turn: enemy };
      const eMoves = generateLegalMoves(testState, enemy);
      for (const m of eMoves) {
        const after = applyMoveRaw(testState, m);
        if (inCheck(after, targetColor) && generateLegalMoves(after, targetColor).length === 0) {
          const san = formatSan(testState, m, eMoves);
          threats.push(lang === 'ar'
            ? `تهديد كش مات مباشر في نقلة واحدة (${san})!`
            : `Immediate mate-in-1 threat (${san})!`);
          break;
        }
      }
    }

    return threats.slice(0, 3);
  }

  /**
   * Analyze position anatomy (center, development, king safety, material).
   */
  function analyzeAnatomy(state, plyCount, lang = 'ar') {
    const mat = getMaterialBalance(state.board);
    const phase = detectPhase(state, plyCount);
    const cp = evaluate(state);

    // Center control
    const center = [27, 28, 35, 36];
    let wCenter = 0, bCenter = 0;
    for (const sq of center) {
      if (state.board[sq]) {
        if (state.board[sq][0] === 'w') wCenter += 2; else bCenter += 2;
      }
      if (isSquareAttacked(state.board, sq, 'w')) wCenter += 1;
      if (isSquareAttacked(state.board, sq, 'b')) bCenter += 1;
    }

    // Development (minors off starting squares)
    const wHome = [57, 58, 61, 62]; // b1,c1,f1,g1
    const bHome = [1, 2, 5, 6];     // b8,c8,f8,g8
    let wDev = 4, bDev = 4;
    for (const sq of wHome) if (state.board[sq] === 'wN' || state.board[sq] === 'wB') wDev--;
    for (const sq of bHome) if (state.board[sq] === 'bN' || state.board[sq] === 'bB') bDev--;

    const wKingSq = findKing(state.board, 'w');
    const bKingSq = findKing(state.board, 'b');
    const wCastled = wKingSq === 62 || wKingSq === 58;
    const bCastled = bKingSq === 6 || bKingSq === 2;

    const wSafe = wCastled ? (lang === 'ar' ? 'آمن (مبيّت)' : 'Safe (castled)') :
      (phase === 'opening' ? (lang === 'ar' ? 'ينصح بالتبييت قريبًا' : 'Castle soon') :
      (lang === 'ar' ? 'في الوسط (مكشوف نسبيًا)' : 'Un-castled in center'));
    const bSafe = bCastled ? (lang === 'ar' ? 'آمن (مبيّت)' : 'Safe (castled)') :
      (phase === 'opening' ? (lang === 'ar' ? 'ينصح بالتبييت قريبًا' : 'Castle soon') :
      (lang === 'ar' ? 'في الوسط (مكشوف نسبيًا)' : 'Un-castled in center'));

    return {
      phase,
      evalCp: cp,
      material: mat,
      center: { white: wCenter, black: bCenter },
      development: { white: wDev, black: bDev, wCastled, bCastled },
      kingSafety: { white: wSafe, black: bSafe }
    };
  }

  /**
   * Generate a concise strategic "next idea" note for a position.
   */
  function generateNextIdea(state, bestSan, plyCount, lang = 'ar') {
    const anat = analyzeAnatomy(state, plyCount, lang);
    const turn = state.turn;
    const isW = turn === 'w';
    const dev = isW ? anat.development.white : anat.development.black;
    const castled = isW ? anat.development.wCastled : anat.development.bCastled;

    if (inCheck(state, turn)) {
      return lang === 'ar'
        ? `تخلّص من الكش فورًا — النقلة المقترحة: ${bestSan || 'تحريك الملك أو التغطية'}.`
        : `Escape check immediately — best reply looks like ${bestSan || 'blocking or moving the king'}.`;
    }
    if (anat.phase === 'opening' && dev < 3) {
      return lang === 'ar'
        ? `استكمل انتشار القطع الخفيفة نحو الوسط. مرشّح قوي: ${bestSan || '—'}.`
        : `Keep developing minor pieces toward the center. Strong candidate: ${bestSan || '—'}.`;
    }
    if (anat.phase === 'opening' && !castled) {
      return lang === 'ar'
        ? `بيّت ملكك لحمايته وربط الرخين. فكرة جيدة: ${bestSan || 'O-O'}.`
        : `Castle to secure your king and connect rooks. Good idea: ${bestSan || 'O-O'}.`;
    }
    if (anat.phase === 'endgame') {
      return lang === 'ar'
        ? `نشّط الملك وادفع البيادق الحرة للترقية. أفضل نقلة مرئية: ${bestSan || '—'}.`
        : `Activate your king and push passed pawns. Strongest idea: ${bestSan || '—'}.`;
    }
    return lang === 'ar'
      ? `حسّن تنسيق قطعك واضغط على نقاط الضعف. النقلة الأقوى الآن: ${bestSan || '—'}.`
      : `Improve piece coordination and pressure weak squares. Strongest line: ${bestSan || '—'}.`;
  }

  /**
   * Full Game Audit: computes accuracy %, phase grades, mistake counts,
   * top 3 turning points, estimated performance ELO, and training plan.
   */
  function auditGame(moveRecords, playerColor, engineLevel, lang = 'ar') {
    if (!moveRecords || moveRecords.length === 0) return null;

    const counts = {
      w: { brilliant: 0, great: 0, good: 0, book: 0, inaccuracy: 0, mistake: 0, blunder: 0 },
      b: { brilliant: 0, great: 0, good: 0, book: 0, inaccuracy: 0, mistake: 0, blunder: 0 }
    };
    const phases = {
      opening: { losses: [], moves: 0 },
      middlegame: { losses: [], moves: 0 },
      endgame: { losses: [], moves: 0 }
    };
    const playerLosses = [];
    const whiteLosses = [];
    const blackLosses = [];
    const turningPoints = [];

    // Re-evaluate moves cleanly if any lack cpLoss/bestSan
    moveRecords.forEach((rec, i) => {
      const color = rec.color || (i % 2 === 0 ? 'w' : 'b');
      const loss = Math.max(0, rec.cpLoss || 0);
      const badge = rec.badge || classifyMove(loss, rec.isBook);
      counts[color][badge] = (counts[color][badge] || 0) + 1;

      if (color === 'w') whiteLosses.push(loss);
      else blackLosses.push(loss);

      if (color === playerColor) {
        playerLosses.push(loss);
        const ph = rec.phase || (i < 16 ? 'opening' : i < 40 ? 'middlegame' : 'endgame');
        phases[ph].losses.push(loss);
        phases[ph].moves++;
      }

      if (rec.bestSan && rec.bestSan !== rec.san && loss >= 70) {
        turningPoints.push({
          ply: i + 1,
          moveNumber: Math.floor(i / 2) + 1,
          color,
          played: rec.san,
          best: rec.bestSan,
          cpLoss: loss,
          evalBefore: rec.evalBefore ?? 0,
          evalAfter: rec.evalAfter ?? 0,
          badge,
          phase: rec.phase || 'middlegame'
        });
      }
    });

    function accFromLosses(arr) {
      if (!arr.length) return null;
      // Smooth CAPS-style accuracy curve
      const perMove = arr.map(l => 103.1668 * Math.exp(-0.0042 * l) - 3.1668);
      const avg = perMove.reduce((a, b) => a + Math.max(0, Math.min(100, b)), 0) / arr.length;
      return Math.round(Math.max(15, Math.min(99, avg)));
    }

    const whiteAcc = accFromLosses(whiteLosses) ?? 80;
    const blackAcc = accFromLosses(blackLosses) ?? 80;
    const playerAcc = playerColor === 'w' ? whiteAcc : blackAcc;
    const overallScore = Math.round(
      Math.max(20, Math.min(99, playerAcc - (counts[playerColor].blunder * 3) + (counts[playerColor].brilliant * 2)))
    );

    const oppElo = LEVEL_ELO[Math.max(0, Math.min(9, (engineLevel || 5) - 1))];
    const perfElo = Math.round(Math.max(500, Math.min(2500, oppElo + (playerAcc - 72) * 14)));

    function gradeFor(acc) {
      if (acc === null) return null;
      if (acc >= 93) return 'A+';
      if (acc >= 87) return 'A';
      if (acc >= 80) return 'B+';
      if (acc >= 72) return 'B';
      if (acc >= 64) return 'C+';
      if (acc >= 54) return 'C';
      return 'D';
    }

    const phaseScores = {
      opening: { score: accFromLosses(phases.opening.losses), moves: phases.opening.moves },
      middlegame: { score: accFromLosses(phases.middlegame.losses), moves: phases.middlegame.moves },
      endgame: { score: accFromLosses(phases.endgame.losses), moves: phases.endgame.moves }
    };
    phaseScores.opening.grade = gradeFor(phaseScores.opening.score);
    phaseScores.middlegame.grade = gradeFor(phaseScores.middlegame.score);
    phaseScores.endgame.grade = gradeFor(phaseScores.endgame.score);

    // Top 3 turning points (prioritize biggest swings; prefer player's critical swings first)
    turningPoints.sort((a, b) => b.cpLoss - a.cpLoss);
    const topTurning = turningPoints.slice(0, 3);

    // Build targeted training plan
    const plan = [];
    const pc = counts[playerColor];
    if (pc.blunder >= 1) {
      plan.push(lang === 'ar'
        ? `فحص الأمان قبل كل نقلة (CCT): لديك ${pc.blunder} خطأ فادح — طبّق قاعدة الكش/الأسر/التهديد قبل تحريك القطعة.`
        : `Blunder Check (Checks, Captures, Threats): You had ${pc.blunder} blunder(s). Scan enemy forcing replies before finalizing every move.`);
    }
    if (phaseScores.opening.score !== null && phaseScores.opening.score < 78) {
      plan.push(lang === 'ar'
        ? 'تثبيت الافتتاحية: تدرّب على أول 6–8 نقلات في مختبر الافتتاحيات لضمان الانتشار والتبييت المبكر.'
        : 'Opening Stability: Drill your first 6–8 moves in the Openings Lab to nail development and early castling.');
    }
    if (phaseScores.middlegame.score !== null && phaseScores.middlegame.score < 78) {
      plan.push(lang === 'ar'
        ? 'تكتيكات منتصف الدور: خصّص 15 دقيقة يوميًا لألغاز الشوكة والربط وكشف القطع غير المحمية.'
        : 'Middlegame Tactics: Spend 15 minutes daily spotting forks, pins, and undefended pieces.');
    }
    if (phaseScores.endgame.score !== null && phaseScores.endgame.score < 78) {
      plan.push(lang === 'ar'
        ? 'أساسيات النهاية: راجع نشاط الملك، قاعدة المعارضة، ودفع البيادق الحرة.'
        : 'Endgame Fundamentals: Review king activity, opposition, and passed pawn races.');
    }
    if (pc.inaccuracy >= 2 && plan.length < 3) {
      plan.push(lang === 'ar'
        ? 'دقة التمركز: قبل كل نقلة هادئة اسأل نفسك: ما هي أسوأ قطعة لدي وكيف أحسّنها؟'
        : 'Positional Accuracy: On quiet moves, ask which piece is least active and improve it.');
    }
    if (plan.length === 0) {
      plan.push(lang === 'ar'
        ? 'أداء ممتاز ومتوازن! ارفع مستوى المحرك درجة واحدة لزيادة التحدي التكتيكي.'
        : 'Strong, balanced play! Bump the engine strength up one level for a sharper tactical challenge.');
    }

    return {
      overallScore,
      perfElo,
      grade: gradeFor(overallScore),
      whiteAcc,
      blackAcc,
      playerAcc,
      playerColor,
      counts,
      phaseScores,
      turningPoints: topTurning,
      trainingPlan: plan
    };
  }

  global.GM_ENGINE = {
    FILES,
    RANKS,
    PIECE_VALUES,
    LEVEL_ELO,
    idxToCoord,
    coordToIdx,
    idxToAlg,
    algToIdx,
    oppColor,
    createInitialState,
    cloneState,
    loadFen,
    toFen,
    inCheck,
    generateLegalMoves,
    formatSan,
    applyMove,
    validateFromTo,
    parseAndValidateSan,
    getGameStatus,
    getMaterialBalance,
    detectPhase,
    evaluate,
    searchBestMove,
    classifyMove,
    detectThreats,
    analyzeAnatomy,
    generateNextIdea,
    auditGame
  };
})(window);
