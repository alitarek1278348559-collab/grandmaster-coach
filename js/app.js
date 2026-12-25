/**
 * Grandmaster Coach — Main Application Controller
 * Multi-View UI Architecture (Home / Play / Openings Lab / Analysis / Settings)
 */
(function () {
  const E = window.GM_ENGINE;
  const OP = window.GM_OPENINGS;
  const P = window.GM_PIECES;
  const I18N = window.GM_I18N;

  const STORAGE_KEY = 'gm_coach_state_v1';

  const BOARD_THEMES = [
    { id: 'wood', key: 'boardWood', light: '#e4cfa9', dark: '#9c6a3e' },
    { id: 'tournament', key: 'boardTournament', light: '#eeeed2', dark: '#547f4d' },
    { id: 'marble', key: 'boardMarble', light: '#eceae4', dark: '#6f767d' },
    { id: 'ocean', key: 'boardOcean', light: '#dde8f0', dark: '#436c8e' },
    { id: 'contrast', key: 'boardContrast', light: '#ffffff', dark: '#20262e' }
  ];

  const PIECE_STYLES = [
    { id: 'unicode', key: 'pieceUnicode' },
    { id: 'geometric', key: 'pieceGeometric' },
    { id: 'letters', key: 'pieceLetters' },
    { id: 'themed', key: 'pieceThemed' }
  ];

  const defaultSettings = {
    onboarded: false,
    lang: 'ar',
    mode: 'light',
    boardTheme: 'wood',
    pieceStyle: 'themed',
    helpLevel: 'balanced', // minimal | balanced | coach
    audio: true,
    playerColor: 'w',
    level: 5
  };

  const state = {
    settings: { ...defaultSettings },
    activeScreen: 'home',
    // Active Play game
    game: null, // { state, history: [], moveRecords: [], playerColor, engineLevel, flipped, result, reason, winner, startTime }
    selectedSq: -1,
    legalTargets: [],
    hintSquares: null, // { from, to, san }
    pendingPromo: null, // { from, to, context: 'play' | 'open' }
    engineThinking: false,
    illegalMsgKey: '',
    // Saved games history
    savedGames: [],
    // Openings Lab state
    openSubTab: 'library',
    openFilterStyle: 'all',
    openFilterColor: 'all',
    selectedOpeningId: 'italian',
    openMode: 'study', // study | train
    openShowingTrap: false,
    openStep: 0,
    openStates: [],
    openSelectedSq: -1,
    openLegalTargets: [],
    openHintSquares: null,
    openTrainFeedback: null, // { ok: bool, text: string }
    // Analysis state
    selectedAnalysisId: 'current', // 'current' | 'sample' | saved id
    analysisReplayPly: 0,
    cachedAnalysis: null,
    // Onboarding draft
    obDraft: { lang: 'ar', mode: 'light', color: 'w', level: 5, screen: 'play' },
    // Home setup draft
    homeColor: 'w',
    homeLevel: 5,
    // Drag state
    dragFrom: -1,
    dragContext: null
  };

  // ---------- Helpers ----------
  function t(key) {
    const dict = I18N.TRANSLATIONS[state.settings.lang] || I18N.TRANSLATIONS.ar;
    return dict[key] !== undefined ? dict[key] : key;
  }

  function showToast(msg) {
    const wrap = document.getElementById('toast-container');
    wrap.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2600);
  }

  // Synthesized Web Audio cues (no external files)
  let audioCtx = null;
  function playTone(type) {
    if (!state.settings.audio) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (type === 'move') {
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.06);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.start(now); osc.stop(now + 0.075);
      } else if (type === 'capture') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.11);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.125);
      } else if (type === 'check') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.setValueAtTime(660, now + 0.06);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now); osc.stop(now + 0.19);
      } else if (type === 'error') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.13);
      } else if (type === 'win') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554, now + 0.09);
        osc.frequency.setValueAtTime(659, now + 0.18);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now); osc.stop(now + 0.36);
      }
    } catch (_) { /* ignore audio errors in restricted environments */ }
  }

  function saveToStorage() {
    try {
      const payload = {
        settings: state.settings,
        savedGames: state.savedGames.slice(0, 20),
        activeGame: state.game ? {
          fen: E.toFen(state.game.state),
          fens: state.game.history.map(s => E.toFen(s)),
          moveRecords: state.game.moveRecords,
          playerColor: state.game.playerColor,
          engineLevel: state.game.engineLevel,
          flipped: state.game.flipped,
          result: state.game.result,
          reason: state.game.reason,
          winner: state.game.winner,
          startTime: state.game.startTime
        } : null
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (_) { /* storage full or disabled */ }
  }

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.settings) state.settings = { ...defaultSettings, ...parsed.settings };
      if (Array.isArray(parsed.savedGames)) state.savedGames = parsed.savedGames;
      if (parsed.activeGame && parsed.activeGame.fen) {
        const ag = parsed.activeGame;
        state.game = {
          state: E.loadFen(ag.fen),
          history: (ag.fens || []).map(f => E.loadFen(f)),
          moveRecords: ag.moveRecords || [],
          playerColor: ag.playerColor || 'w',
          engineLevel: ag.engineLevel || 5,
          flipped: !!ag.flipped,
          result: ag.result || null,
          reason: ag.reason || null,
          winner: ag.winner || null,
          startTime: ag.startTime || Date.now()
        };
      }
    } catch (_) { /* ignore corrupt storage */ }
  }

  function formatEval(cp) {
    if (Math.abs(cp) >= 50000) return cp > 0 ? '+M' : '-M';
    const val = (cp / 100);
    return (val >= 0 ? '+' : '') + val.toFixed(1);
  }

  function badgeLabel(badge) {
    const map = {
      brilliant: t('badgeBrilliant'),
      great: t('badgeGreat'),
      good: t('badgeGood'),
      book: t('badgeBook'),
      inaccuracy: t('badgeInaccuracy'),
      mistake: t('badgeMistake'),
      blunder: t('badgeBlunder')
    };
    return map[badge] || badge;
  }

  // ---------- Theme & i18n Application ----------
  function applyAppearance() {
    const html = document.documentElement;
    html.lang = state.settings.lang;
    html.dir = t('dir');
    html.setAttribute('data-mode', state.settings.mode);
    html.setAttribute('data-board', state.settings.boardTheme);

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      el.textContent = t(k);
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const k = el.getAttribute('data-i18n-placeholder');
      el.setAttribute('placeholder', t(k));
    });

    const langBtn = document.getElementById('quick-lang-btn');
    if (langBtn) langBtn.textContent = state.settings.lang === 'ar' ? 'EN' : 'عربي';
    const modeBtn = document.getElementById('quick-mode-btn');
    if (modeBtn) modeBtn.textContent = state.settings.mode === 'dark' ? '☀' : '☾';

    updateLevelReadout('home-level-readout', state.homeLevel);
    updateLevelReadout('ob-level-readout', state.obDraft.level);
  }

  function updateLevelReadout(elId, lvl) {
    const el = document.getElementById(elId);
    if (!el) return;
    const elo = E.LEVEL_ELO[Math.max(0, Math.min(9, lvl - 1))];
    const names = t('levelNames');
    el.textContent = `${lvl} · ${names[lvl - 1] || ''} (~${elo} ELO)`;
  }

  function navigate(screen) {
    const valid = ['home', 'play', 'openings', 'analysis', 'settings'];
    if (!valid.includes(screen)) return;
    state.activeScreen = screen;
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(`screen-${screen}`).classList.add('active');

    document.querySelectorAll('.nav-tab, .mobile-nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.screen === screen);
    });

    if (screen === 'home') renderHome();
    if (screen === 'play') renderPlay();
    if (screen === 'openings') renderOpenings();
    if (screen === 'analysis') renderAnalysis();
    if (screen === 'settings') renderSettings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- Generic Board Renderer ----------
  function renderBoard(container, chessState, opts = {}) {
    const {
      flipped = false,
      lastMove = null,
      selectedSq = -1,
      legalTargets = [],
      hintSquares = null,
      interactive = false,
      onSquareClick = null,
      onDropMove = null,
      context = 'play'
    } = opts;

    const checkedColor = E.inCheck(chessState, chessState.turn) ? chessState.turn : null;
    const kingInCheckSq = checkedColor
      ? chessState.board.findIndex(p => p === checkedColor + 'K')
      : -1;

    container.innerHTML = '';

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;
        const sq = E.coordToIdx(r, c);
        const isLight = ((r + c) & 1) === 0;
        const piece = chessState.board[sq];

        const cell = document.createElement('div');
        cell.className = `sq ${isLight ? 'light' : 'dark'}`;
        cell.dataset.sq = String(sq);

        if (lastMove && (sq === lastMove.from || sq === lastMove.to)) cell.classList.add('last-move');
        if (sq === selectedSq) cell.classList.add('selected');
        if (sq === kingInCheckSq) cell.classList.add('in-check');
        if (hintSquares && (sq === hintSquares.from || sq === hintSquares.to)) {
          cell.classList.add(sq === hintSquares.from ? 'hint-from' : 'hint-to');
        }

        // Coordinates on outer left file and bottom rank
        if (vc === 0) {
          const rk = document.createElement('span');
          rk.className = 'coord coord-rank';
          rk.textContent = E.RANKS[r];
          cell.appendChild(rk);
        }
        if (vr === 7) {
          const fl = document.createElement('span');
          fl.className = 'coord coord-file';
          fl.textContent = E.FILES[c];
          cell.appendChild(fl);
        }

        // Legal target indicator
        if (legalTargets.includes(sq)) {
          const ind = document.createElement('div');
          ind.className = piece ? 'target-ring' : 'target-dot';
          cell.appendChild(ind);
        }

        // Piece element
        if (piece) {
          const pw = document.createElement('div');
          pw.className = 'piece-wrap';
          pw.innerHTML = P.renderPiece(piece, state.settings.pieceStyle, state.settings.lang);
          if (interactive && piece[0] === chessState.turn) {
            pw.draggable = true;
            pw.addEventListener('dragstart', e => {
              state.dragFrom = sq;
              state.dragContext = context;
              e.dataTransfer.setData('text/plain', String(sq));
              e.dataTransfer.effectAllowed = 'move';
            });
          }
          cell.appendChild(pw);
        }

        if (interactive) {
          cell.addEventListener('click', () => onSquareClick && onSquareClick(sq));
          cell.addEventListener('dragover', e => {
            if (state.dragContext === context && state.dragFrom >= 0) {
              e.preventDefault();
              cell.classList.add('drag-over');
            }
          });
          cell.addEventListener('dragleave', () => cell.classList.remove('drag-over'));
          cell.addEventListener('drop', e => {
            e.preventDefault();
            cell.classList.remove('drag-over');
            const from = state.dragFrom;
            state.dragFrom = -1;
            if (state.dragContext === context && from >= 0 && from !== sq && onDropMove) {
              onDropMove(from, sq);
            }
          });
        }

        container.appendChild(cell);
      }
    }
  }

  // ---------- Game Creation & Play Logic ----------
  function startNewGame(colorPref, level) {
    let pColor = colorPref;
    if (pColor === 'random') pColor = Math.random() < 0.5 ? 'w' : 'b';
    const lvl = Math.max(1, Math.min(10, parseInt(level, 10) || 5));

    state.settings.playerColor = pColor;
    state.settings.level = lvl;
    state.game = {
      state: E.createInitialState(),
      history: [],
      moveRecords: [],
      playerColor: pColor,
      engineLevel: lvl,
      flipped: pColor === 'b',
      result: null,
      reason: null,
      winner: null,
      startTime: Date.now()
    };
    state.selectedSq = -1;
    state.legalTargets = [];
    state.hintSquares = null;
    state.illegalMsgKey = '';
    state.engineThinking = false;
    state.selectedAnalysisId = 'current';
    saveToStorage();
    navigate('play');

    if (pColor === 'b') {
      scheduleEngineMove();
    }
  }

  function recordCompletedGameIfNeeded() {
    if (!state.game || !state.game.result || state.game.savedId) return;
    const audit = E.auditGame(state.game.moveRecords, state.game.playerColor, state.game.engineLevel, state.settings.lang);
    const id = 'g_' + Date.now();
    state.game.savedId = id;
    state.savedGames.unshift({
      id,
      date: new Date().toISOString().slice(0, 10),
      playerColor: state.game.playerColor,
      engineLevel: state.game.engineLevel,
      result: state.game.result,
      reason: state.game.reason,
      winner: state.game.winner,
      accuracy: audit ? audit.playerAcc : 80,
      perfElo: audit ? audit.perfElo : E.LEVEL_ELO[state.game.engineLevel - 1],
      moveRecords: state.game.moveRecords.slice(),
      sans: state.game.moveRecords.map(m => m.san)
    });
    saveToStorage();
  }

  function isBookMoveAt(playedSansBefore, san) {
    const cleanNext = OP.normalizeSan(san);
    const cleanPrev = playedSansBefore.map(OP.normalizeSan);
    for (const op of OP.OPENINGS) {
      if (cleanPrev.length >= op.moves.length) continue;
      let match = true;
      for (let i = 0; i < cleanPrev.length; i++) {
        if (OP.normalizeSan(op.moves[i]) !== cleanPrev[i]) { match = false; break; }
      }
      if (match && OP.normalizeSan(op.moves[cleanPrev.length]) === cleanNext) return true;
    }
    return false;
  }

  function commitMoveOnPlay(res, isPlayerMove) {
    const g = state.game;
    const prevState = g.state;
    const moverColor = prevState.turn;
    const plyBefore = g.moveRecords.length;
    const phase = E.detectPhase(prevState, plyBefore);
    const playedSansBefore = g.moveRecords.map(m => m.san);
    const isBook = plyBefore < 16 && isBookMoveAt(playedSansBefore, res.san);

    // Quick search eval before move for classification (fast depth 2 for player moves)
    let bestSan = res.san;
    let bestEvalWhite = E.evaluate(prevState);
    if (isPlayerMove && !isBook) {
      const quick = E.searchBestMove(prevState, 4);
      if (quick.bestSan) {
        bestSan = quick.bestSan;
        bestEvalWhite = quick.bestEvalWhiteCp;
      }
    }

    const evalAfterWhite = E.evaluate(res.nextState);
    const sign = moverColor === 'w' ? 1 : -1;
    const bestForMover = bestEvalWhite * sign;
    const actualForMover = evalAfterWhite * sign;
    const cpLoss = isBook ? 0 : Math.max(0, Math.round(bestForMover - actualForMover));

    // Check tactical brilliance (sacrifice with strong eval retention)
    const gaveUpPiece = !!(res.move.capture === undefined && res.move.piece[1] !== 'P' &&
      E.detectThreats(res.nextState, moverColor, 'en').length > 0 && cpLoss <= 20);
    const isBrilliant = gaveUpPiece && !isBook && plyBefore >= 8;
    const isGreat = !isBook && cpLoss <= 12 && res.san.includes('+');
    const badge = E.classifyMove(cpLoss, isBook, isGreat, isBrilliant);

    g.history.push(prevState);
    g.state = res.nextState;
    g.moveRecords.push({
      san: res.san,
      from: res.move.from,
      to: res.move.to,
      piece: res.move.piece,
      capture: res.move.capture || null,
      color: moverColor,
      phase,
      isBook,
      bestSan,
      cpLoss,
      evalBefore: bestEvalWhite,
      evalAfter: evalAfterWhite,
      badge
    });

    state.selectedSq = -1;
    state.legalTargets = [];
    state.hintSquares = null;
    state.illegalMsgKey = '';

    // Sound cue
    const status = E.getGameStatus(g.state);
    if (status.over) {
      g.result = status.result;
      g.reason = status.reason;
      g.winner = status.winner;
      playTone('win');
      recordCompletedGameIfNeeded();
    } else if (status.inCheck) {
      playTone('check');
    } else if (res.move.capture) {
      playTone('capture');
    } else {
      playTone('move');
    }

    saveToStorage();
    renderPlay();

    if (!status.over && g.state.turn !== g.playerColor) {
      scheduleEngineMove();
    }
  }

  function scheduleEngineMove() {
    if (!state.game || state.game.result) return;
    state.engineThinking = true;
    renderPlayStatus();

    setTimeout(() => {
      if (!state.game || state.game.result || state.game.state.turn === state.game.playerColor) {
        state.engineThinking = false;
        return;
      }
      // Try book move first in opening for natural play
      const g = state.game;
      const played = g.moveRecords.map(m => m.san).map(OP.normalizeSan);
      let bookMoveRes = null;
      if (played.length < 10 && g.engineLevel >= 3) {
        const candidates = [];
        for (const op of OP.OPENINGS) {
          if (played.length >= op.moves.length) continue;
          let ok = true;
          for (let i = 0; i < played.length; i++) {
            if (OP.normalizeSan(op.moves[i]) !== played[i]) { ok = false; break; }
          }
          if (ok) candidates.push(op.moves[played.length]);
        }
        if (candidates.length > 0 && Math.random() < 0.78) {
          const pickSan = candidates[Math.floor(Math.random() * candidates.length)];
          const parsed = E.parseAndValidateSan(g.state, pickSan);
          if (parsed.ok) bookMoveRes = parsed;
        }
      }

      if (bookMoveRes) {
        state.engineThinking = false;
        commitMoveOnPlay(bookMoveRes, false);
        return;
      }

      const search = E.searchBestMove(g.state, g.engineLevel);
      state.engineThinking = false;
      if (search.chosenMove) {
        const res = E.validateFromTo(g.state, search.chosenMove.from, search.chosenMove.to, search.chosenMove.promo);
        if (res.ok) commitMoveOnPlay(res, false);
      }
    }, 240);
  }

  function attemptPlayMove(from, to, promo = null) {
    const g = state.game;
    if (!g) return;
    if (g.result) {
      showIllegal('errGameOver');
      return;
    }
    if (state.engineThinking || g.state.turn !== g.playerColor) {
      showIllegal('errNotYourTurn');
      return;
    }
    // Check if promotion picker needed
    const piece = g.state.board[from];
    const toRank = to >> 3;
    if (piece && piece[1] === 'P' && (toRank === 0 || toRank === 7) && !promo) {
      const test = E.validateFromTo(g.state, from, to, 'Q');
      if (test.ok) {
        openPromoModal(from, to, piece[0]);
        return;
      }
    }
    const res = E.validateFromTo(g.state, from, to, promo);
    if (!res.ok) {
      showIllegal(res.errorKey);
      state.selectedSq = -1;
      state.legalTargets = [];
      renderPlay();
      return;
    }
    commitMoveOnPlay(res, true);
  }

  function showIllegal(errorKey) {
    state.illegalMsgKey = errorKey;
    playTone('error');
    const el = document.getElementById('play-illegal-banner');
    if (el) {
      el.textContent = t(errorKey);
      el.classList.remove('hidden');
    }
  }

  function openPromoModal(from, to, color) {
    const modal = document.getElementById('promo-modal');
    const grid = document.getElementById('promo-grid');
    grid.innerHTML = '';
    for (const type of ['Q', 'R', 'B', 'N']) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'promo-btn';
      btn.innerHTML = P.renderPiece(color + type, state.settings.pieceStyle, state.settings.lang);
      btn.addEventListener('click', () => {
        modal.classList.add('hidden');
        attemptPlayMove(from, to, type);
      });
      grid.appendChild(btn);
    }
    modal.classList.remove('hidden');
  }

  function onPlaySquareClick(sq) {
    const g = state.game;
    if (!g || g.result || state.engineThinking || g.state.turn !== g.playerColor) return;

    if (state.selectedSq >= 0) {
      if (sq === state.selectedSq) {
        state.selectedSq = -1;
        state.legalTargets = [];
        renderPlay();
        return;
      }
      if (state.legalTargets.includes(sq)) {
        attemptPlayMove(state.selectedSq, sq);
        return;
      }
      const p = g.state.board[sq];
      if (p && p[0] === g.state.turn) {
        selectPlaySquare(sq);
        return;
      }
      // Clicked invalid square -> single-line illegal feedback without changing board
      attemptPlayMove(state.selectedSq, sq);
      return;
    }

    const piece = g.state.board[sq];
    if (piece && piece[0] === g.state.turn) {
      selectPlaySquare(sq);
    }
  }

  function selectPlaySquare(sq) {
    state.selectedSq = sq;
    const legal = E.generateLegalMoves(state.game.state, state.game.state.turn);
    state.legalTargets = legal.filter(m => m.from === sq).map(m => m.to);
    state.illegalMsgKey = '';
    renderPlay();
  }

  function handleSanSubmit(raw) {
    if (!state.game) startNewGame(state.settings.playerColor, state.settings.level);
    const g = state.game;
    if (g.result) { showIllegal('errGameOver'); return; }
    if (state.engineThinking || g.state.turn !== g.playerColor) { showIllegal('errNotYourTurn'); return; }
    const res = E.parseAndValidateSan(g.state, raw);
    if (!res.ok) {
      showIllegal(res.errorKey);
      return;
    }
    commitMoveOnPlay(res, true);
  }

  // ---------- Coach Actions ----------
  function runHint() {
    if (!state.game || state.game.result) return;
    if (state.activeScreen !== 'play') navigate('play');
    const search = E.searchBestMove(state.game.state, 6);
    if (!search.bestMove) return;
    state.hintSquares = { from: search.bestMove.from, to: search.bestMove.to, san: search.bestSan };
    renderPlay();
    showToast(`${t('hintLabel')}: ${search.bestSan} (${formatEval(search.bestEvalWhiteCp)})`);
  }

  function openAnatomyModal() {
    if (!state.game) startNewGame(state.settings.playerColor, state.settings.level);
    const g = state.game;
    const lang = state.settings.lang;
    const anat = E.analyzeAnatomy(g.state, g.moveRecords.length, lang);
    const threats = E.detectThreats(g.state, g.state.turn, lang);
    const phaseName = anat.phase === 'opening' ? t('phaseOpening') : anat.phase === 'middlegame' ? t('phaseMiddle') : t('phaseEnd');

    document.getElementById('info-modal-title').textContent = t('anatTitle');
    document.getElementById('info-modal-body').innerHTML = `
      <div class="anat-grid">
        <div class="anat-box"><div class="anat-lbl">${t('anatPhase')}</div><strong>${phaseName}</strong></div>
        <div class="anat-box"><div class="anat-lbl">${t('anatEval')}</div><strong class="mono">${formatEval(anat.evalCp)}</strong></div>
        <div class="anat-box"><div class="anat-lbl">${t('anatMaterial')}</div><strong>${anat.material.diff === 0 ? t('playMaterialEven') : (anat.material.diff > 0 ? `+${anat.material.diff} (${t('white')})` : `+${Math.abs(anat.material.diff)} (${t('black')})`)}</strong></div>
        <div class="anat-box"><div class="anat-lbl">${t('anatCenter')}</div><span>${t('white')}: ${anat.center.white} · ${t('black')}: ${anat.center.black}</span></div>
        <div class="anat-box"><div class="anat-lbl">${t('anatDev')}</div><span>${t('white')}: ${anat.development.white}/4 · ${t('black')}: ${anat.development.black}/4</span></div>
        <div class="anat-box"><div class="anat-lbl">${t('anatKingSafety')}</div><span>${t('white')}: ${anat.kingSafety.white}<br/>${t('black')}: ${anat.kingSafety.black}</span></div>
      </div>
      <div class="info-block" style="margin-top:14px;">
        <h4>${t('playActiveThreats')}</h4>
        <p>${threats.length ? threats.join(' • ') : t('playNoThreats')}</p>
      </div>
    `;
    document.getElementById('info-modal').classList.remove('hidden');
  }

  function openTrapModal() {
    const lang = state.settings.lang;
    const sans = state.game ? state.game.moveRecords.map(m => m.san) : [];
    const match = OP.detectOpeningBadge(sans);
    document.getElementById('info-modal-title').textContent = t('playTrapBtn');
    if (match && match.opening && match.opening.trap) {
      const tr = match.opening.trap;
      document.getElementById('info-modal-body').innerHTML = `
        <div class="info-block">
          <span class="eco-tag">${match.opening.eco}</span>
          <h4 style="margin-top:8px;">${tr.name[lang]}</h4>
          <p>${tr.desc[lang]}</p>
        </div>
        <div class="info-block">
          <div class="mono" style="font-size:12.5px;background:var(--bg-subtle);padding:10px;border-radius:8px;">${tr.moves.join(' ')}</div>
          <button type="button" class="btn btn-primary btn-sm" id="modal-go-trap" style="margin-top:12px;">${t('openShowTrap')}</button>
        </div>
      `;
      document.getElementById('modal-go-trap').addEventListener('click', () => {
        document.getElementById('info-modal').classList.add('hidden');
        state.selectedOpeningId = match.opening.id;
        state.openSubTab = 'library';
        state.openMode = 'study';
        state.openShowingTrap = true;
        buildOpeningStates();
        state.openStep = Math.min(state.openStates.length - 1, Math.max(0, state.openStates.length - 1));
        navigate('openings');
      });
    } else {
      document.getElementById('info-modal-body').innerHTML = `<p style="color:var(--ink-muted);margin:0;">${t('trapNoTrap')}</p>`;
    }
    document.getElementById('info-modal').classList.remove('hidden');
  }

  // ---------- Render Screen 1: Home ----------
  function renderHome() {
    const resumeBtn = document.getElementById('home-resume-btn');
    if (state.game && !state.game.result && state.game.moveRecords.length > 0) {
      resumeBtn.classList.remove('hidden');
      resumeBtn.textContent = `${t('homeResumeGame')} (${state.game.moveRecords.length} ${t('homeMoveCount')})`;
    } else {
      resumeBtn.classList.add('hidden');
    }

    document.querySelectorAll('#home-color-group .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.val === state.homeColor);
    });
    document.getElementById('home-level-slider').value = state.homeLevel;
    updateLevelReadout('home-level-readout', state.homeLevel);

    const games = state.savedGames;
    document.getElementById('stat-games').textContent = games.length;
    const wins = games.filter(g => g.winner === g.playerColor).length;
    document.getElementById('stat-wins').textContent = wins;
    if (games.length > 0) {
      const avgAcc = Math.round(games.reduce((a, g) => a + (g.accuracy || 0), 0) / games.length);
      document.getElementById('stat-acc').textContent = `${avgAcc}%`;
      document.getElementById('stat-elo').textContent = games[0].perfElo || '—';
    } else {
      document.getElementById('stat-acc').textContent = '—';
      document.getElementById('stat-elo').textContent = '—';
    }
  }

  // ---------- Render Screen 2: Play ----------
  function renderPlayStatus() {
    const g = state.game;
    if (!g) return;
    const statusEl = document.getElementById('play-status-text');
    if (g.result) {
      if (g.reason === 'checkmate') statusEl.textContent = g.winner === 'w' ? t('playCheckmateWhite') : t('playCheckmateBlack');
      else if (g.reason === 'stalemate') statusEl.textContent = t('playStalemate');
      else if (g.reason === 'material') statusEl.textContent = t('playDrawMaterial');
      else if (g.reason === 'fifty') statusEl.textContent = t('playDrawFifty');
      else if (g.reason === 'repetition') statusEl.textContent = t('playDrawRepetition');
      else if (g.reason === 'resign') statusEl.textContent = g.winner === 'b' ? t('playResignedWhite') : t('playResignedBlack');
    } else if (state.engineThinking) {
      statusEl.textContent = t('playThinking');
    } else {
      const turnText = g.state.turn === 'w' ? t('playStatusWhite') : t('playStatusBlack');
      statusEl.textContent = E.inCheck(g.state, g.state.turn) ? `${turnText} — ${t('playCheck')}` : turnText;
    }

    const opMatch = OP.detectOpeningBadge(g.moveRecords.map(m => m.san));
    const opEl = document.getElementById('play-opening-text');
    if (opMatch) {
      opEl.textContent = `${opMatch.opening.eco} · ${opMatch.opening.name[state.settings.lang]}`;
    } else {
      opEl.textContent = '';
    }
  }

  function renderPlay() {
    if (!state.game) {
      state.game = {
        state: E.createInitialState(),
        history: [],
        moveRecords: [],
        playerColor: state.settings.playerColor,
        engineLevel: state.settings.level,
        flipped: state.settings.playerColor === 'b',
        result: null, reason: null, winner: null, startTime: Date.now()
      };
    }
    const g = state.game;
    const lastRec = g.moveRecords[g.moveRecords.length - 1] || null;
    const lastMove = lastRec ? { from: lastRec.from, to: lastRec.to } : null;

    // Render board
    renderBoard(document.getElementById('play-board'), g.state, {
      flipped: g.flipped,
      lastMove,
      selectedSq: state.selectedSq,
      legalTargets: state.legalTargets,
      hintSquares: state.hintSquares,
      interactive: !g.result,
      onSquareClick: onPlaySquareClick,
      onDropMove: (from, to) => attemptPlayMove(from, to),
      context: 'play'
    });

    // Player strips & material
    const mat = E.getMaterialBalance(g.state.board);
    const topColor = g.flipped ? 'w' : 'b';
    const botColor = g.flipped ? 'b' : 'w';
    const elo = E.LEVEL_ELO[Math.max(0, Math.min(9, g.engineLevel - 1))];

    const labelFor = c => c === g.playerColor ? t('playYou') : `${t('playEngine')} (L${g.engineLevel} · ${elo})`;
    const capGlyphs = list => list.map(p => P.UNICODE[p] || '').join('');

    document.getElementById('top-dot').className = `player-dot ${topColor}`;
    document.getElementById('bottom-dot').className = `player-dot ${botColor}`;
    document.getElementById('top-name').textContent = labelFor(topColor);
    document.getElementById('bottom-name').textContent = labelFor(botColor);
    document.getElementById('top-captured').textContent = capGlyphs(topColor === 'w' ? mat.capturedByWhite : mat.capturedByBlack);
    document.getElementById('bottom-captured').textContent = capGlyphs(botColor === 'w' ? mat.capturedByWhite : mat.capturedByBlack);

    document.getElementById('top-mat').textContent =
      (topColor === 'w' && mat.diff > 0) ? `+${mat.diff}` :
      (topColor === 'b' && mat.diff < 0) ? `+${Math.abs(mat.diff)}` : '';
    document.getElementById('bottom-mat').textContent =
      (botColor === 'w' && mat.diff > 0) ? `+${mat.diff}` :
      (botColor === 'b' && mat.diff < 0) ? `+${Math.abs(mat.diff)}` : '';

    // Eval bar
    const cp = E.evaluate(g.state);
    const pct = Math.max(5, Math.min(95, 50 + (cp / 10)));
    document.getElementById('play-eval-bar').classList.toggle('flipped', g.flipped);
    document.getElementById('play-eval-fill').style.height = `${pct}%`;
    document.getElementById('play-eval-label').textContent = formatEval(cp);
    document.getElementById('play-eval-num').textContent = formatEval(cp);

    // Status & illegal banner
    renderPlayStatus();
    const banner = document.getElementById('play-illegal-banner');
    if (state.illegalMsgKey) {
      banner.textContent = t(state.illegalMsgKey);
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }

    // Quick Eval Card
    const badgeEl = document.getElementById('qe-badge');
    const lastMoveEl = document.getElementById('qe-last-move');
    const threatsEl = document.getElementById('qe-threats');
    const ideaEl = document.getElementById('qe-idea');
    const helpLvl = state.settings.helpLevel;

    if (lastRec) {
      badgeEl.className = `move-badge ${lastRec.badge}`;
      badgeEl.textContent = badgeLabel(lastRec.badge);
      lastMoveEl.textContent = `${t('playLastMove')}: ${lastRec.san}` +
        (lastRec.bestSan && lastRec.bestSan !== lastRec.san && lastRec.cpLoss >= 50
          ? ` (${t('anaBest')}: ${lastRec.bestSan})` : '');
    } else {
      badgeEl.className = 'move-badge';
      badgeEl.textContent = '—';
      lastMoveEl.textContent = '';
    }

    const threats = E.detectThreats(g.state, g.playerColor, state.settings.lang);
    if (threats.length > 0) {
      threatsEl.innerHTML = `<ul class="qe-threat-list">${threats.map(x => `<li>${x}</li>`).join('')}</ul>`;
    } else {
      threatsEl.textContent = t('playNoThreats');
    }

    if (helpLvl === 'minimal') {
      ideaEl.parentElement.classList.add('hidden');
    } else {
      ideaEl.parentElement.classList.remove('hidden');
      if (g.moveRecords.length === 0) {
        ideaEl.textContent = t('playInitialIdea');
      } else {
        const sug = state.hintSquares ? state.hintSquares.san : (lastRec && lastRec.bestSan ? lastRec.bestSan : null);
        ideaEl.textContent = E.generateNextIdea(g.state, sug, g.moveRecords.length, state.settings.lang);
      }
    }

    // Move history list
    const listEl = document.getElementById('play-moves-list');
    if (g.moveRecords.length === 0) {
      listEl.innerHTML = `<div style="color:var(--ink-soft);padding:12px;text-align:center;">${t('playNoMoves')}</div>`;
    } else {
      let html = '';
      for (let i = 0; i < g.moveRecords.length; i += 2) {
        const w = g.moveRecords[i];
        const b = g.moveRecords[i + 1];
        const wAct = i === g.moveRecords.length - 1 ? 'active' : '';
        const bAct = (i + 1) === g.moveRecords.length - 1 ? 'active' : '';
        html += `<div class="move-row">
          <span class="move-num">${Math.floor(i / 2) + 1}.</span>
          <span class="move-cell ${wAct}">${w.san}</span>
          <span class="move-cell ${bAct}">${b ? b.san : ''}</span>
        </div>`;
      }
      listEl.innerHTML = html;
      listEl.scrollTop = listEl.scrollHeight;
    }

    // Disable resign if game over
    document.getElementById('btn-resign').disabled = !!g.result;
  }

  // ---------- Render Screen 3: Openings Lab ----------
  function getSelectedOpening() {
    return OP.OPENINGS.find(o => o.id === state.selectedOpeningId) || OP.OPENINGS[0];
  }

  function buildOpeningStates() {
    const op = getSelectedOpening();
    const moves = state.openShowingTrap && op.trap ? op.trap.moves : op.moves;
    const states = [E.createInitialState()];
    const applied = [];
    for (const san of moves) {
      const prev = states[states.length - 1];
      const res = E.parseAndValidateSan(prev, san);
      if (!res.ok) break;
      states.push(res.nextState);
      applied.push({ san: res.san, from: res.move.from, to: res.move.to });
    }
    state.openStates = states;
    state.openApplied = applied;
    if (state.openStep >= states.length) state.openStep = 0;
  }

  function renderOpenings() {
    document.querySelectorAll('#open-subtabs .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.sub === state.openSubTab);
    });
    document.getElementById('open-sub-library').classList.toggle('hidden', state.openSubTab !== 'library');
    document.getElementById('open-sub-audit').classList.toggle('hidden', state.openSubTab !== 'audit');

    if (state.openSubTab === 'audit') {
      renderOpeningAudit();
      return;
    }

    // Filter buttons
    document.querySelectorAll('#open-style-filters .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.style === state.openFilterStyle);
    });
    document.querySelectorAll('#open-color-filters .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.color === state.openFilterColor);
    });

    const filtered = OP.OPENINGS.filter(op =>
      (state.openFilterStyle === 'all' || op.style === state.openFilterStyle) &&
      (state.openFilterColor === 'all' || op.forColor === state.openFilterColor)
    );

    const listEl = document.getElementById('opening-list');
    const lang = state.settings.lang;
    const userLvl = state.settings.level;

    listEl.innerHTML = filtered.map(op => {
      const rec = userLvl >= op.levelMin && userLvl <= op.levelMax;
      const styleKey = 'style' + op.style[0].toUpperCase() + op.style.slice(1);
      return `<button type="button" class="opening-item ${op.id === state.selectedOpeningId ? 'active' : ''}" data-opid="${op.id}">
        <div class="op-meta">
          <span class="eco-tag">${op.eco}</span>
          <span class="op-tag">${t(styleKey)}</span>
          <span class="op-tag">${op.forColor === 'w' ? t('openForWhite') : t('openForBlack')}</span>
          ${rec ? `<span class="op-tag" style="color:var(--accent);font-weight:700;">★ ${t('openRecommended')}</span>` : ''}
        </div>
        <div class="op-name">${op.name[lang]}</div>
      </button>`;
    }).join('');

    listEl.querySelectorAll('.opening-item').forEach(btn => {
      btn.addEventListener('click', () => {
        state.selectedOpeningId = btn.dataset.opid;
        state.openShowingTrap = false;
        state.openStep = 0;
        state.openSelectedSq = -1;
        state.openLegalTargets = [];
        state.openHintSquares = null;
        state.openTrainFeedback = null;
        buildOpeningStates();
        renderOpenings();
      });
    });

    if (!state.openStates.length) buildOpeningStates();
    const op = getSelectedOpening();
    document.getElementById('op-detail-eco').textContent = op.eco;
    document.getElementById('op-detail-name').textContent = op.name[lang];
    document.getElementById('op-detail-idea').textContent = op.idea[lang];
    document.getElementById('op-detail-dev').textContent = op.dev[lang];
    document.getElementById('op-trap-title').textContent = `${t('openTrapTitle')}: ${op.trap.name[lang]}`;
    document.getElementById('op-detail-trap').textContent = op.trap.desc[lang];

    document.querySelectorAll('#open-mode-toggle .seg-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.opmode === state.openMode);
    });
    document.getElementById('op-hint-btn').classList.toggle('hidden', state.openMode !== 'train');

    const curState = state.openStates[state.openStep] || state.openStates[0];
    const lastApplied = state.openStep > 0 ? state.openApplied[state.openStep - 1] : null;
    const isTrain = state.openMode === 'train';

    renderBoard(document.getElementById('open-board'), curState, {
      flipped: op.forColor === 'b',
      lastMove: lastApplied ? { from: lastApplied.from, to: lastApplied.to } : null,
      selectedSq: state.openSelectedSq,
      legalTargets: state.openLegalTargets,
      hintSquares: state.openHintSquares,
      interactive: isTrain,
      onSquareClick: onOpenSquareClick,
      onDropMove: (from, to) => attemptOpenMove(from, to),
      context: 'open'
    });

    // Move line preview
    const lineMoves = state.openApplied.map((m, i) => {
      const prefix = i % 2 === 0 ? `${Math.floor(i / 2) + 1}. ` : '';
      const active = i === state.openStep - 1;
      const hidden = isTrain && i >= state.openStep;
      return `<span style="${active ? 'color:var(--accent);font-weight:700;' : ''}">${prefix}${hidden ? '••' : m.san}</span>`;
    }).join(' ');
    document.getElementById('op-line-display').innerHTML = lineMoves;

    const fb = document.getElementById('op-train-feedback');
    if (isTrain) {
      if (state.openTrainFeedback) {
        fb.className = `train-feedback ${state.openTrainFeedback.ok ? 'ok' : 'bad'}`;
        fb.textContent = state.openTrainFeedback.text;
        fb.classList.remove('hidden');
      } else if (state.openStep >= state.openApplied.length) {
        fb.className = 'train-feedback ok';
        fb.textContent = t('openTrainDone');
        fb.classList.remove('hidden');
      } else {
        fb.className = 'train-feedback';
        fb.textContent = t('openTrainPrompt');
        fb.classList.remove('hidden');
      }
    } else {
      fb.classList.add('hidden');
    }
  }

  function onOpenSquareClick(sq) {
    if (state.openMode !== 'train' || state.openStep >= state.openApplied.length) return;
    const cur = state.openStates[state.openStep];
    if (state.openSelectedSq >= 0) {
      if (sq === state.openSelectedSq) {
        state.openSelectedSq = -1; state.openLegalTargets = []; renderOpenings(); return;
      }
      if (state.openLegalTargets.includes(sq)) {
        attemptOpenMove(state.openSelectedSq, sq); return;
      }
    }
    const p = cur.board[sq];
    if (p && p[0] === cur.turn) {
      state.openSelectedSq = sq;
      state.openLegalTargets = E.generateLegalMoves(cur, cur.turn).filter(m => m.from === sq).map(m => m.to);
      renderOpenings();
    }
  }

  function attemptOpenMove(from, to) {
    if (state.openStep >= state.openApplied.length) return;
    const cur = state.openStates[state.openStep];
    const expected = state.openApplied[state.openStep];
    const res = E.validateFromTo(cur, from, to, 'Q');
    if (!res.ok) return;

    state.openSelectedSq = -1;
    state.openLegalTargets = [];
    if (OP.normalizeSan(res.san) === OP.normalizeSan(expected.san)) {
      state.openStep++;
      state.openHintSquares = null;
      playTone('move');
      if (state.openStep >= state.openApplied.length) {
        state.openTrainFeedback = { ok: true, text: t('openTrainDone') };
        playTone('win');
      } else {
        state.openTrainFeedback = { ok: true, text: `${t('openTrainCorrect')} ${expected.san}` };
        // Auto-reply opponent's next book move gently after brief pause if not finished
        const op = getSelectedOpening();
        if (state.openStates[state.openStep].turn !== op.forColor && state.openStep < state.openApplied.length) {
          setTimeout(() => {
            if (state.openMode === 'train' && state.openStep < state.openApplied.length) {
              state.openStep++;
              renderOpenings();
            }
          }, 420);
        }
      }
    } else {
      playTone('error');
      state.openTrainFeedback = { ok: false, text: `${t('openTrainWrong')} ${expected.san}` };
    }
    renderOpenings();
  }

  function renderOpeningAudit() {
    const container = document.getElementById('open-audit-content');
    const sans = state.game && state.game.moveRecords.length > 0
      ? state.game.moveRecords.map(m => m.san)
      : (state.savedGames[0] ? state.savedGames[0].sans : []);

    if (!sans || sans.length === 0) {
      container.innerHTML = `<div class="empty-state">
        <div class="empty-icon">📖</div>
        <h3>${t('openAuditTitle')}</h3>
        <p style="color:var(--ink-muted);max-width:44ch;margin:8px auto 18px;">${t('openAuditEmpty')}</p>
        <button type="button" class="btn btn-primary" id="audit-go-play">${t('openAuditGoPlay')}</button>
      </div>`;
      document.getElementById('audit-go-play').addEventListener('click', () => navigate('play'));
      return;
    }

    const report = OP.auditOpening(sans, state.settings.lang);
    const op = report.detected;
    container.innerHTML = `
      <div class="card">
        <h3 style="margin-bottom:14px;">${t('openAuditTitle')}</h3>
        <div class="audit-hero">
          <div class="audit-score-box">
            <div class="audit-big">${report.score}/100</div>
            <div class="kpi-lbl">${t('openAuditScore')}</div>
          </div>
          <div class="audit-score-box">
            <div class="audit-big" style="color:var(--gold);">${report.grade}</div>
            <div class="kpi-lbl">${t('openAuditGrade')}</div>
          </div>
          <div class="audit-score-box">
            <div style="font-size:18px;font-weight:700;margin-top:8px;">${op.eco} · ${op.name[state.settings.lang]}</div>
            <div class="kpi-lbl">${t('openAuditDetected')}</div>
          </div>
        </div>
        <p style="font-size:14px;color:var(--ink);margin:0 0 16px;">${report.summary}</p>
        <div class="anat-grid">
          <div class="anat-box">
            <div class="anat-lbl">${t('openAuditOutOfBook')}</div>
            <strong>${report.inBook ? t('openAuditStillInBook') : `${Math.ceil(report.outOfBookPly / 2)}. ${report.outOfBookSan}`}</strong>
          </div>
          <div class="anat-box">
            <div class="anat-lbl">${t('openAuditBestAlt')}</div>
            <strong class="mono">${report.bestAltSan || '—'}</strong>
          </div>
        </div>
        <div class="info-block" style="margin-top:16px;">
          <h4>${t('openAuditMoveList')}</h4>
          <div class="mono" style="font-size:13px;background:var(--bg-subtle);padding:10px 12px;border-radius:8px;margin-top:6px;">
            ${sans.slice(0, 14).map((s, i) => `${i % 2 === 0 ? Math.floor(i / 2) + 1 + '.' : ''}${s}`).join(' ')}
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Render Screen 4: Analysis & Audit ----------
  function buildSampleRecords() {
    const sg = OP.SAMPLE_GAME;
    let cur = E.createInitialState();
    const records = [];
    for (let i = 0; i < sg.moves.length; i++) {
      const san = sg.moves[i];
      const res = E.parseAndValidateSan(cur, san);
      if (!res.ok) break;
      const evalBefore = E.evaluate(cur);
      const isBook = i < 8;
      let bestSan = res.san;
      let bestEvalWhite = evalBefore;
      let evalAfterWhite = E.evaluate(res.nextState);
      if (!isBook) {
        const quick = E.searchBestMove(cur, 4);
        const reply = E.searchBestMove(res.nextState, 2);
        bestSan = quick.bestSan || res.san;
        bestEvalWhite = quick.bestEvalWhiteCp ?? evalBefore;
        evalAfterWhite = reply.bestEvalWhiteCp ?? evalAfterWhite;
      }
      const sign = cur.turn === 'w' ? 1 : -1;
      const cpLoss = isBook ? 0 : Math.max(0, Math.round((bestEvalWhite - evalAfterWhite) * sign));
      const badge = E.classifyMove(cpLoss, isBook);
      records.push({
        san: res.san,
        from: res.move.from,
        to: res.move.to,
        piece: res.move.piece,
        color: cur.turn,
        phase: E.detectPhase(cur, i),
        isBook,
        bestSan,
        cpLoss,
        evalBefore,
        evalAfter: evalAfterWhite,
        badge
      });
      cur = res.nextState;
    }
    return {
      title: sg.name[state.settings.lang],
      playerColor: sg.playerColor,
      engineLevel: sg.engineLevel,
      moveRecords: records
    };
  }

  function populateAnalysisSelect() {
    const sel = document.getElementById('ana-game-select');
    const options = [];
    if (state.game && state.game.moveRecords.length > 0) {
      options.push({ id: 'current', label: `${t('anaCurrentGame')} (${state.game.moveRecords.length} ${t('homeMoveCount')})` });
    }
    options.push({ id: 'sample', label: OP.SAMPLE_GAME.name[state.settings.lang] });
    for (const g of state.savedGames) {
      options.push({ id: g.id, label: `${g.date} · L${g.engineLevel} · ${g.result} (${g.accuracy}%)` });
    }
    if (!options.some(o => o.id === state.selectedAnalysisId)) {
      state.selectedAnalysisId = options[0].id;
    }
    sel.innerHTML = options.map(o => `<option value="${o.id}" ${o.id === state.selectedAnalysisId ? 'selected' : ''}>${o.label}</option>`).join('');
  }

  function getAnalysisDataset() {
    if (state.selectedAnalysisId === 'current' && state.game && state.game.moveRecords.length > 0) {
      return {
        playerColor: state.game.playerColor,
        engineLevel: state.game.engineLevel,
        moveRecords: state.game.moveRecords
      };
    }
    if (state.selectedAnalysisId === 'sample') {
      return buildSampleRecords();
    }
    const saved = state.savedGames.find(g => g.id === state.selectedAnalysisId);
    if (saved) return saved;
    if (state.game && state.game.moveRecords.length > 0) {
      return {
        playerColor: state.game.playerColor,
        engineLevel: state.game.engineLevel,
        moveRecords: state.game.moveRecords
      };
    }
    return null;
  }

  function buildStatesFromRecords(records) {
    const states = [E.createInitialState()];
    for (const rec of records) {
      const prev = states[states.length - 1];
      const res = E.parseAndValidateSan(prev, rec.san);
      if (!res.ok) break;
      states.push(res.nextState);
    }
    return states;
  }

  function renderEvalChartSvg(records) {
    const w = 540, h = 140, pad = 12;
    const pts = [0].concat(records.map(r => Math.max(-700, Math.min(700, r.evalAfter || 0))));
    const maxAbs = Math.max(250, ...pts.map(Math.abs));
    const xStep = pts.length > 1 ? (w - pad * 2) / (pts.length - 1) : 1;
    const yFor = val => (h / 2) - (val / maxAbs) * (h / 2 - pad);

    const coords = pts.map((v, i) => `${(pad + i * xStep).toFixed(1)},${yFor(v).toFixed(1)}`);
    const linePath = `M ${coords.join(' L ')}`;
    const areaPath = `${linePath} L ${(pad + (pts.length - 1) * xStep).toFixed(1)},${h / 2} L ${pad},${h / 2} Z`;
    const curIdx = Math.min(state.analysisReplayPly, pts.length - 1);
    const cx = pad + curIdx * xStep;
    const cy = yFor(pts[curIdx]);

    return `<svg viewBox="0 0 ${w} ${h}" class="eval-chart-svg" id="ana-eval-svg">
      <line x1="${pad}" y1="${h / 2}" x2="${w - pad}" y2="${h / 2}" stroke="var(--border-strong)" stroke-dasharray="4 4" stroke-width="1"/>
      <path d="${areaPath}" fill="var(--accent)" opacity="0.16"/>
      <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round"/>
      ${pts.map((v, i) => `<circle class="chart-dot" data-ply="${i}" cx="${(pad + i * xStep).toFixed(1)}" cy="${yFor(v).toFixed(1)}" r="${i === curIdx ? 5 : 3}" fill="${i === curIdx ? 'var(--gold)' : 'transparent'}" style="cursor:pointer;"/>`).join('')}
      <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="var(--gold)" stroke="var(--surface)" stroke-width="2" pointer-events="none"/>
    </svg>`;
  }

  function renderAnalysis() {
    populateAnalysisSelect();
    const container = document.getElementById('analysis-content');
    const dataset = getAnalysisDataset();

    if (!dataset || !dataset.moveRecords || dataset.moveRecords.length === 0) {
      container.innerHTML = `<div class="empty-state">
        <div class="empty-icon">📊</div>
        <h3>${t('anaEmptyTitle')}</h3>
        <p style="color:var(--ink-muted);max-width:46ch;margin:8px auto 18px;">${t('anaEmptyDesc')}</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="empty-load-sample">${t('anaLoadSample')}</button>
          <button type="button" class="btn btn-secondary" id="empty-go-play">${t('anaPlayNow')}</button>
        </div>
      </div>`;
      document.getElementById('empty-load-sample').addEventListener('click', () => {
        state.selectedAnalysisId = 'sample';
        state.analysisReplayPly = 0;
        renderAnalysis();
      });
      document.getElementById('empty-go-play').addEventListener('click', () => navigate('play'));
      return;
    }

    const audit = E.auditGame(dataset.moveRecords, dataset.playerColor, dataset.engineLevel, state.settings.lang);
    const replayStates = buildStatesFromRecords(dataset.moveRecords);
    if (state.analysisReplayPly >= replayStates.length) state.analysisReplayPly = replayStates.length - 1;
    const pc = audit.counts[dataset.playerColor];

    const phaseBlock = (label, data) => {
      if (data.score === null) {
        return `<div class="phase-row"><div class="phase-top"><span>${label}</span><span style="color:var(--ink-soft);font-size:12px;">${t('anaPhaseNone')}</span></div><div class="bar-track"><div class="bar-fill" style="width:0%;"></div></div></div>`;
      }
      return `<div class="phase-row">
        <div class="phase-top"><span>${label}</span><span class="mono">${data.score}% · ${data.grade}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${data.score}%;"></div></div>
      </div>`;
    };

    container.innerHTML = `
      <div class="analysis-kpis">
        <div class="kpi-card">
          <div class="kpi-val accent">${audit.overallScore}/100</div>
          <div class="kpi-lbl">${t('anaOverallScore')} (${audit.grade})</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${audit.perfElo}</div>
          <div class="kpi-lbl">${t('anaPerfElo')}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${audit.whiteAcc}%</div>
          <div class="kpi-lbl">${t('anaWhiteAcc')}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-val">${audit.blackAcc}%</div>
          <div class="kpi-lbl">${t('anaBlackAcc')}</div>
        </div>
      </div>

      <div class="analysis-grid">
        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="card">
            <h3>${t('anaGraphTitle')}</h3>
            <p style="font-size:12px;color:var(--ink-muted);margin:3px 0 0;">${t('anaGraphHint')}</p>
            <div class="eval-chart-wrap">${renderEvalChartSvg(dataset.moveRecords)}</div>
          </div>

          <div class="card">
            <h3 style="margin-bottom:14px;">${t('anaPhasesTitle')}</h3>
            ${phaseBlock(t('anaPhaseOpening'), audit.phaseScores.opening)}
            ${phaseBlock(t('anaPhaseMiddle'), audit.phaseScores.middlegame)}
            ${phaseBlock(t('anaPhaseEnd'), audit.phaseScores.endgame)}
          </div>

          <div class="card">
            <h3>${t('anaCountsTitle')} (${t('playYou')})</h3>
            <div class="counts-grid">
              <div class="count-item"><div class="count-num" style="color:var(--b-brilliant);">${pc.brilliant}</div><div class="stat-lbl">${t('badgeBrilliant')}</div></div>
              <div class="count-item"><div class="count-num" style="color:var(--b-great);">${pc.great}</div><div class="stat-lbl">${t('badgeGreat')}</div></div>
              <div class="count-item"><div class="count-num" style="color:var(--b-good);">${pc.good}</div><div class="stat-lbl">${t('badgeGood')}</div></div>
              <div class="count-item"><div class="count-num" style="color:var(--b-inaccuracy);">${pc.inaccuracy}</div><div class="stat-lbl">${t('badgeInaccuracy')}</div></div>
              <div class="count-item"><div class="count-num" style="color:var(--b-mistake);">${pc.mistake}</div><div class="stat-lbl">${t('badgeMistake')}</div></div>
              <div class="count-item"><div class="count-num" style="color:var(--b-blunder);">${pc.blunder}</div><div class="stat-lbl">${t('badgeBlunder')}</div></div>
            </div>
          </div>

          <div class="card">
            <h3>${t('anaPlanTitle')}</h3>
            <ul class="plan-list">${audit.trainingPlan.map(p => `<li>${p}</li>`).join('')}</ul>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px;">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <h3>${t('anaReplayTitle')}</h3>
              <span class="mono" style="font-size:12px;color:var(--ink-muted);">${state.analysisReplayPly}/${dataset.moveRecords.length}</span>
            </div>
            <div class="replay-board-wrap">
              <div class="board-frame">
                <div class="chess-board" id="ana-replay-board"></div>
              </div>
              <div class="coach-action-row" style="margin-top:10px;justify-content:center;">
                <button type="button" class="btn btn-ghost btn-sm" id="ana-first">⏮</button>
                <button type="button" class="btn btn-secondary btn-sm" id="ana-prev">${t('openPrev')}</button>
                <button type="button" class="btn btn-secondary btn-sm" id="ana-next">${t('openNext')}</button>
                <button type="button" class="btn btn-ghost btn-sm" id="ana-last">⏭</button>
              </div>
            </div>
          </div>

          <div class="card">
            <h3 style="margin-bottom:12px;">${t('anaTurningTitle')}</h3>
            ${audit.turningPoints.length === 0
              ? `<p style="color:var(--ink-muted);font-size:13px;margin:0;">${t('anaTurningNone')}</p>`
              : audit.turningPoints.map(tp => `
                <button type="button" class="turning-item" data-ply="${tp.ply}">
                  <div>
                    <div style="font-size:13.5px;font-weight:700;">
                      ${tp.moveNumber}${tp.color === 'w' ? '.' : '...'} <span class="mono">${tp.played}</span>
                      <span class="move-badge ${tp.badge}" style="margin-inline-start:6px;">${badgeLabel(tp.badge)}</span>
                    </div>
                    <div style="font-size:12px;color:var(--ink-muted);margin-top:3px;">
                      ${t('anaBest')}: <strong class="mono">${tp.best}</strong>
                    </div>
                  </div>
                  <span class="mono" style="font-size:12px;color:var(--danger);font-weight:700;">-${(tp.cpLoss / 100).toFixed(1)}</span>
                </button>`).join('')
            }
          </div>
        </div>
      </div>
    `;

    // Render replay board
    const lastRec = state.analysisReplayPly > 0 ? dataset.moveRecords[state.analysisReplayPly - 1] : null;
    renderBoard(document.getElementById('ana-replay-board'), replayStates[state.analysisReplayPly], {
      flipped: dataset.playerColor === 'b',
      lastMove: lastRec ? { from: lastRec.from, to: lastRec.to } : null,
      interactive: false
    });

    // Replay controls
    document.getElementById('ana-first').addEventListener('click', () => { state.analysisReplayPly = 0; renderAnalysis(); });
    document.getElementById('ana-prev').addEventListener('click', () => { state.analysisReplayPly = Math.max(0, state.analysisReplayPly - 1); renderAnalysis(); });
    document.getElementById('ana-next').addEventListener('click', () => { state.analysisReplayPly = Math.min(replayStates.length - 1, state.analysisReplayPly + 1); renderAnalysis(); });
    document.getElementById('ana-last').addEventListener('click', () => { state.analysisReplayPly = replayStates.length - 1; renderAnalysis(); });

    container.querySelectorAll('.turning-item').forEach(btn => {
      btn.addEventListener('click', () => {
        state.analysisReplayPly = Math.min(replayStates.length - 1, parseInt(btn.dataset.ply, 10));
        renderAnalysis();
      });
    });

    container.querySelectorAll('.chart-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        state.analysisReplayPly = parseInt(dot.dataset.ply, 10);
        renderAnalysis();
      });
    });
  }

  // ---------- Render Screen 5: Settings ----------
  function renderSettings() {
    document.querySelectorAll('#set-lang-group .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === state.settings.lang));
    document.querySelectorAll('#set-mode-group .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === state.settings.mode));
    document.querySelectorAll('#set-audio-group .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === (state.settings.audio ? 'on' : 'off')));
    document.querySelectorAll('#set-help-group .help-option').forEach(b => b.classList.toggle('active', b.dataset.val === state.settings.helpLevel));

    // Board theme swatches
    const bWrap = document.getElementById('set-board-swatches');
    bWrap.innerHTML = BOARD_THEMES.map(bt => {
      let cells = '';
      for (let i = 0; i < 16; i++) {
        const r = i >> 2, c = i & 3;
        cells += `<span style="background:${((r + c) & 1) === 0 ? bt.light : bt.dark};"></span>`;
      }
      return `<button type="button" class="board-swatch ${state.settings.boardTheme === bt.id ? 'active' : ''}" data-board="${bt.id}">
        <div class="mini-grid">${cells}</div>
        <div style="font-size:12px;font-weight:700;">${t(bt.key)}</div>
      </button>`;
    }).join('');
    bWrap.querySelectorAll('.board-swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        state.settings.boardTheme = btn.dataset.board;
        applyAppearance();
        renderSettings();
        saveToStorage();
      });
    });

    // Piece style swatches
    const pWrap = document.getElementById('set-piece-swatches');
    pWrap.innerHTML = PIECE_STYLES.map(ps => `
      <button type="button" class="piece-swatch ${state.settings.pieceStyle === ps.id ? 'active' : ''}" data-piece="${ps.id}">
        <div class="piece-swatch-row">
          ${P.renderPiece('wK', ps.id, state.settings.lang)}
          ${P.renderPiece('wN', ps.id, state.settings.lang)}
          ${P.renderPiece('bQ', ps.id, state.settings.lang)}
        </div>
        <div style="font-size:12.5px;font-weight:700;">${t(ps.key)}</div>
      </button>
    `).join('');
    pWrap.querySelectorAll('.piece-swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        state.settings.pieceStyle = btn.dataset.piece;
        renderSettings();
        saveToStorage();
      });
    });
  }

  // ---------- Onboarding ----------
  function openOnboarding() {
    state.obDraft = {
      lang: state.settings.lang,
      mode: state.settings.mode,
      color: state.settings.playerColor,
      level: state.settings.level,
      screen: state.activeScreen === 'home' ? 'play' : state.activeScreen
    };
    syncOnboardingUI();
    document.getElementById('onboard-modal').classList.remove('hidden');
  }

  function syncOnboardingUI() {
    document.querySelectorAll('#ob-lang .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === state.obDraft.lang));
    document.querySelectorAll('#ob-mode .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === state.obDraft.mode));
    document.querySelectorAll('#ob-color .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === state.obDraft.color));
    document.querySelectorAll('#ob-screen .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.val === state.obDraft.screen));
    document.getElementById('ob-level').value = state.obDraft.level;
    updateLevelReadout('ob-level-readout', state.obDraft.level);
  }

  // ---------- Quick Command Handler ----------
  function executeCommand(raw) {
    const cmd = I18N.parseCommand(raw);
    const fb = document.getElementById('cmd-feedback');
    if (!cmd) return;

    fb.className = 'cmd-feedback hidden';
    if (cmd.type === 'lang') {
      state.settings.lang = cmd.value;
      applyAppearance();
      navigate(state.activeScreen);
      saveToStorage();
      showToast(cmd.value === 'ar' ? 'تم التبديل للعربية' : 'Switched to English');
    } else if (cmd.type === 'theme') {
      state.settings.mode = cmd.value;
      applyAppearance();
      saveToStorage();
      showToast(cmd.value === 'dark' ? (state.settings.lang === 'ar' ? 'الوضع الداكن' : 'Dark mode') : (state.settings.lang === 'ar' ? 'الوضع الفاتح' : 'Light mode'));
    } else if (cmd.type === 'screen') {
      navigate(cmd.value);
    } else if (cmd.type === 'action') {
      if (cmd.value === 'hint') runHint();
      else if (cmd.value === 'anatomy') openAnatomyModal();
      else if (cmd.value === 'trap') openTrapModal();
      else if (cmd.value === 'openingAudit') { state.openSubTab = 'audit'; navigate('openings'); }
      else if (cmd.value === 'gameAudit') { state.selectedAnalysisId = 'current'; navigate('analysis'); }
      else if (cmd.value === 'undo') undoMove();
      else if (cmd.value === 'flip') flipBoard();
    } else if (cmd.type === 'san') {
      // Try as SAN move if on play screen or starts like a chess move
      if (state.activeScreen === 'play') {
        handleSanSubmit(cmd.value);
      } else {
        fb.textContent = t('cmdUnknown');
        fb.className = 'cmd-feedback error';
      }
    }
  }

  function undoMove() {
    const g = state.game;
    if (!g || g.history.length === 0) return;
    // Undo back to player's turn (usually 2 plies)
    const steps = (g.state.turn === g.playerColor && g.history.length >= 2) ? 2 : 1;
    for (let i = 0; i < steps && g.history.length > 0; i++) {
      g.state = g.history.pop();
      g.moveRecords.pop();
    }
    g.result = null; g.reason = null; g.winner = null;
    state.selectedSq = -1; state.legalTargets = []; state.hintSquares = null; state.illegalMsgKey = '';
    saveToStorage();
    renderPlay();
  }

  function flipBoard() {
    if (!state.game) return;
    state.game.flipped = !state.game.flipped;
    saveToStorage();
    renderPlay();
  }

  // ---------- Event Binding ----------
  function bindEvents() {
    // Nav tabs & mobile nav
    document.querySelectorAll('.nav-tab, .mobile-nav-btn').forEach(btn => {
      btn.addEventListener('click', () => navigate(btn.dataset.screen));
    });

    // Quick header toggles
    document.getElementById('quick-lang-btn').addEventListener('click', () => {
      state.settings.lang = state.settings.lang === 'ar' ? 'en' : 'ar';
      applyAppearance();
      navigate(state.activeScreen);
      saveToStorage();
    });
    document.getElementById('quick-mode-btn').addEventListener('click', () => {
      state.settings.mode = state.settings.mode === 'dark' ? 'light' : 'dark';
      applyAppearance();
      saveToStorage();
    });

    // Command bar
    const cmdWrap = document.getElementById('cmd-bar-wrap');
    const cmdInput = document.getElementById('cmd-input');
    document.getElementById('toggle-cmd-btn').addEventListener('click', () => {
      cmdWrap.classList.toggle('hidden');
      if (!cmdWrap.classList.contains('hidden')) cmdInput.focus();
    });
    document.getElementById('cmd-form').addEventListener('submit', e => {
      e.preventDefault();
      executeCommand(cmdInput.value);
      cmdInput.value = '';
    });
    document.addEventListener('keydown', e => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'SELECT') {
        e.preventDefault();
        cmdWrap.classList.remove('hidden');
        cmdInput.focus();
      } else if (e.key === 'Escape') {
        document.getElementById('info-modal').classList.add('hidden');
        cmdWrap.classList.add('hidden');
      }
    });

    // Home
    document.querySelectorAll('#home-color-group .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.homeColor = btn.dataset.val;
        renderHome();
      });
    });
    document.getElementById('home-level-slider').addEventListener('input', e => {
      state.homeLevel = parseInt(e.target.value, 10);
      updateLevelReadout('home-level-readout', state.homeLevel);
    });
    document.getElementById('home-start-btn').addEventListener('click', () => startNewGame(state.homeColor, state.homeLevel));
    document.getElementById('home-resume-btn').addEventListener('click', () => navigate('play'));
    document.getElementById('home-reopen-onboard').addEventListener('click', openOnboarding);
    document.querySelectorAll('[data-jump]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.jump)));

    // Play actions
    document.getElementById('san-form').addEventListener('submit', e => {
      e.preventDefault();
      const inp = document.getElementById('san-input');
      handleSanSubmit(inp.value);
      inp.value = '';
    });
    document.getElementById('btn-hint').addEventListener('click', runHint);
    document.getElementById('btn-anatomy').addEventListener('click', openAnatomyModal);
    document.getElementById('btn-trap').addEventListener('click', openTrapModal);
    document.getElementById('btn-open-audit').addEventListener('click', () => { state.openSubTab = 'audit'; navigate('openings'); });
    document.getElementById('btn-game-audit').addEventListener('click', () => { state.selectedAnalysisId = 'current'; navigate('analysis'); });
    document.getElementById('btn-undo').addEventListener('click', undoMove);
    document.getElementById('btn-flip').addEventListener('click', flipBoard);
    document.getElementById('btn-resign').addEventListener('click', () => {
      if (!state.game || state.game.result) return;
      if (confirm(t('playConfirmResign'))) {
        state.game.result = state.game.playerColor === 'w' ? '0-1' : '1-0';
        state.game.reason = 'resign';
        state.game.winner = E.oppColor(state.game.playerColor);
        recordCompletedGameIfNeeded();
        playTone('error');
        renderPlay();
      }
    });
    document.getElementById('btn-new-game').addEventListener('click', () => startNewGame(state.homeColor, state.homeLevel));

    // Openings Lab
    document.querySelectorAll('#open-subtabs .seg-btn').forEach(b => {
      b.addEventListener('click', () => { state.openSubTab = b.dataset.sub; renderOpenings(); });
    });
    document.querySelectorAll('#open-style-filters .seg-btn').forEach(b => {
      b.addEventListener('click', () => { state.openFilterStyle = b.dataset.style; renderOpenings(); });
    });
    document.querySelectorAll('#open-color-filters .seg-btn').forEach(b => {
      b.addEventListener('click', () => { state.openFilterColor = b.dataset.color; renderOpenings(); });
    });
    document.querySelectorAll('#open-mode-toggle .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.openMode = b.dataset.opmode;
        state.openStep = 0;
        state.openSelectedSq = -1;
        state.openLegalTargets = [];
        state.openHintSquares = null;
        state.openTrainFeedback = null;
        buildOpeningStates();
        // If training as Black, auto-play White's first move
        const op = getSelectedOpening();
        if (state.openMode === 'train' && op.forColor === 'b' && state.openApplied.length > 0) {
          state.openStep = 1;
        }
        renderOpenings();
      });
    });
    document.getElementById('op-prev-btn').addEventListener('click', () => {
      state.openStep = Math.max(0, state.openStep - 1);
      state.openHintSquares = null;
      renderOpenings();
    });
    document.getElementById('op-next-btn').addEventListener('click', () => {
      state.openStep = Math.min(state.openStates.length - 1, state.openStep + 1);
      state.openHintSquares = null;
      renderOpenings();
    });
    document.getElementById('op-restart-btn').addEventListener('click', () => {
      state.openStep = 0;
      state.openHintSquares = null;
      state.openTrainFeedback = null;
      const op = getSelectedOpening();
      if (state.openMode === 'train' && op.forColor === 'b' && state.openApplied.length > 0) state.openStep = 1;
      renderOpenings();
    });
    document.getElementById('op-hint-btn').addEventListener('click', () => {
      if (state.openStep < state.openApplied.length) {
        const exp = state.openApplied[state.openStep];
        state.openHintSquares = { from: exp.from, to: exp.to };
        renderOpenings();
      }
    });
    document.getElementById('op-show-trap-btn').addEventListener('click', () => {
      state.openShowingTrap = !state.openShowingTrap;
      state.openMode = 'study';
      state.openStep = 0;
      buildOpeningStates();
      if (state.openShowingTrap && state.openStates.length > 1) state.openStep = state.openStates.length - 1;
      renderOpenings();
    });

    // Analysis
    document.getElementById('ana-game-select').addEventListener('change', e => {
      state.selectedAnalysisId = e.target.value;
      state.analysisReplayPly = 0;
      renderAnalysis();
    });
    document.getElementById('ana-load-sample-btn').addEventListener('click', () => {
      state.selectedAnalysisId = 'sample';
      state.analysisReplayPly = 0;
      renderAnalysis();
    });

    // Settings
    document.querySelectorAll('#set-lang-group .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.settings.lang = b.dataset.val;
        applyAppearance();
        renderSettings();
        saveToStorage();
      });
    });
    document.querySelectorAll('#set-mode-group .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.settings.mode = b.dataset.val;
        applyAppearance();
        renderSettings();
        saveToStorage();
      });
    });
    document.querySelectorAll('#set-audio-group .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.settings.audio = b.dataset.val === 'on';
        renderSettings();
        saveToStorage();
      });
    });
    document.querySelectorAll('#set-help-group .help-option').forEach(b => {
      b.addEventListener('click', () => {
        state.settings.helpLevel = b.dataset.val;
        renderSettings();
        saveToStorage();
      });
    });
    document.getElementById('set-reopen-onboard').addEventListener('click', openOnboarding);
    document.getElementById('set-clear-data').addEventListener('click', () => {
      state.savedGames = [];
      state.game = null;
      saveToStorage();
      showToast(t('setClearedMsg'));
    });

    // Info modal close
    document.getElementById('info-modal-close').addEventListener('click', () => {
      document.getElementById('info-modal').classList.add('hidden');
    });
    document.getElementById('info-modal').addEventListener('click', e => {
      if (e.target.id === 'info-modal') e.target.classList.add('hidden');
    });

    // Onboarding controls
    document.querySelectorAll('#ob-lang .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.obDraft.lang = b.dataset.val;
        state.settings.lang = b.dataset.val;
        applyAppearance();
        syncOnboardingUI();
      });
    });
    document.querySelectorAll('#ob-mode .seg-btn').forEach(b => {
      b.addEventListener('click', () => {
        state.obDraft.mode = b.dataset.val;
        state.settings.mode = b.dataset.val;
        applyAppearance();
        syncOnboardingUI();
      });
    });
    document.querySelectorAll('#ob-color .seg-btn').forEach(b => {
      b.addEventListener('click', () => { state.obDraft.color = b.dataset.val; syncOnboardingUI(); });
    });
    document.querySelectorAll('#ob-screen .seg-btn').forEach(b => {
      b.addEventListener('click', () => { state.obDraft.screen = b.dataset.val; syncOnboardingUI(); });
    });
    document.getElementById('ob-level').addEventListener('input', e => {
      state.obDraft.level = parseInt(e.target.value, 10);
      updateLevelReadout('ob-level-readout', state.obDraft.level);
    });
    document.getElementById('ob-start-btn').addEventListener('click', () => {
      state.settings.onboarded = true;
      state.settings.lang = state.obDraft.lang;
      state.settings.mode = state.obDraft.mode;
      state.settings.playerColor = state.obDraft.color;
      state.settings.level = state.obDraft.level;
      state.homeColor = state.obDraft.color;
      state.homeLevel = state.obDraft.level;
      document.getElementById('onboard-modal').classList.add('hidden');
      applyAppearance();
      saveToStorage();
      if (state.obDraft.screen === 'play') {
        startNewGame(state.obDraft.color, state.obDraft.level);
      } else {
        navigate(state.obDraft.screen);
      }
    });
  }

  // ---------- Init ----------
  function init() {
    loadFromStorage();
    state.homeColor = state.settings.playerColor;
    state.homeLevel = state.settings.level;
    applyAppearance();
    bindEvents();
    buildOpeningStates();
    navigate('home');
    if (!state.settings.onboarded) {
      openOnboarding();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
