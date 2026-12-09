GameEngine.registerStage(4, {
  badge: "STAGE 4 · SOMAEK & MZ (Jim의 무빙 푸어링 쏘맥 도미노)",
  title: "Moving Bottle Pour: Catch & Fill Each Mug!",
  titleKo: "Jim의 소맥 폭주: 움직이는 병을 잔 위에서 눌러 황금비율 채우기!",
  descEn: "No time limit! As the bottle glides across 4 mugs, press and hold right above an unfilled mug to pour, then release at its glowing line!\nStart with Somaek (Soju + Beer), then master 3-layer rainbow bombs!",
  descKo: "시간 제한 없음! 위에서 좌우로 움직이는 병이 잔 위에 왔을 때 꾹 눌러 따르고, 각 잔의 빛나는 눈금선에서 손을 떼세요!\n쏘맥(소주+맥주)으로 시작해 3층 무지개 폭탄주 도미노까지 완성하세요!",
  ruleEn: "Catch Mug & Hold to Pour · Release on Line · Overflow = Game Over!",
  ruleKo: "잔 위에서 꾹 눌러 따르기 · 눈금선에서 손 떼기 · 넘치면 게임 오버!",
  hint: "Wait for the bottle to pass over a mug, hold to pour, and release on the line!"
}, (engine) => {
  if (window._stage4Cleanup) window._stage4Cleanup();
  engine.clearLoops();

  const area = document.getElementById('play-area');
  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';
  const english = isEn();

  // ==========================================
  // 1. Web Audio 실시간 푸어링 음계 & 회오리 효과음
  // ==========================================
  const SCALE = [293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
  let pourOsc = null;
  let pourGain = null;

  const getAudioCtx = () => {
    const ctx = window._sharedAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
    window._sharedAudioCtx = ctx;
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };

  const startPourSound = () => {
    try {
      stopPourSound();
      const ctx = getAudioCtx();
      pourOsc = ctx.createOscillator();
      pourGain = ctx.createGain();
      pourOsc.type = 'sine';
      pourOsc.frequency.setValueAtTime(220, ctx.currentTime);
      pourGain.gain.setValueAtTime(0.08, ctx.currentTime);
      pourOsc.connect(pourGain);
      pourGain.connect(ctx.destination);
      pourOsc.start();
    } catch (e) {}
  };

  const updatePourSound = (progressRatio) => {
    try {
      if (!pourOsc || !window._sharedAudioCtx) return;
      const now = window._sharedAudioCtx.currentTime;
      const freq = 220 + Math.min(1.2, progressRatio) * 540;
      pourOsc.frequency.setTargetAtTime(freq, now, 0.02);
    } catch (e) {}
  };

  const stopPourSound = () => {
    try {
      if (pourOsc) {
        pourOsc.stop();
        pourOsc.disconnect();
        pourOsc = null;
      }
      if (pourGain) {
        pourGain.disconnect();
        pourGain = null;
      }
    } catch (e) {}
  };

  const playSfx = (type, step = 0) => {
    try {
      const ctx = getAudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'lock') {
        const freq = SCALE[step % SCALE.length];
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.1);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'miss' || type === 'underfill') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(190, now + 0.13);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'dominoTornado') {
        const freqs = [523.25, 659.25, 783.99, 1046.50];
        const f = freqs[step % freqs.length];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.15);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (type === 'pop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.45);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      }
    } catch (e) {}
  };

  // ==========================================
  // 2. 주종 데이터 & 게임 상태 변수
  // ==========================================
  const TWO_PI = Math.PI * 2;
  const MUG_COUNT = 4;

  const DRINKS = {
    SOJU:        { id: 'SOJU',        ko: '소주',   en: 'SOJU',        top: '#6ee7b7', bottom: '#059669', bottle: '#10b981' },
    BEER:        { id: 'BEER',        ko: '맥주',   en: 'BEER',        top: '#fde047', bottom: '#d97706', bottle: '#f59e0b' },
    COLA:        { id: 'COLA',        ko: '콜라',   en: 'COLA',        top: '#92400e', bottom: '#271108', bottle: '#451a03' },
    BOKBUNJA:    { id: 'BOKBUNJA',    ko: '복분자', en: 'BOKBUNJA',    top: '#c084fc', bottom: '#581c87', bottle: '#7e22ce' },
    POMEGRANATE: { id: 'POMEGRANATE', ko: '석류',   en: 'POMEGRANATE', top: '#fda4af', bottom: '#be123c', bottle: '#e11d48' },
    HONEY:       { id: 'HONEY',       ko: '꿀주',   en: 'HONEY',       top: '#fef08a', bottom: '#b45309', bottle: '#d97706' }
  };

  let combo = 0;
  let layersCompletedTotal = 0;
  let tableNum = 1;
  let requiredTiers = 2; // Table 1부터 바로 [소주 + 맥주] 2층 쏘맥으로 시작
  let isVipTable = false;

  let tierRecipes = [];
  let activeTierIdx = 0; // 현재 채우는 층 (0: 1층, 1: 2층, 2: 3층)
  let lockedMugIdx = -1; // 현재 병이 락온(고정)되어 따르고 있는 잔 인덱스 (-1이면 좌우 이동 중)

  // 4개 맥주잔 상태
  let mugs = [];

  // 병 좌우 왕복 & 푸어링 물리 파라미터
  let isPouring = false;
  let bottleX = 180;
  let bottleDir = 1;
  let bottleMoveSpeed = 165; // 좌우 왕복 속도 (px/s)
  let bottleTilt = 0;

  let pourSpeed = 0.56;
  let targetTolerance = 0.064;
  let overflowMargin = 0.054;

  let isGameActive = false;
  let isStageEnded = false;
  let isGameOverTransition = false;
  let isDominoAnimating = false;

  let streamParticles = [];
  let splashes = [];
  let lastFrameTime = 0;
  let rafId = null;
  let cutsceneTimers = [];
  let dominoTimers = [];

  // ==========================================
  // 3. 입력 핸들러 (터치 홀드 & 릴리즈 / 스페이스바)
  // ==========================================
  const handleKeyDown = (e) => {
    if (!isGameActive || isStageEnded || isGameOverTransition || isDominoAnimating) return;
    if ((e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') && !e.repeat) {
      e.preventDefault();
      beginPour();
    }
  };

  const handleKeyUp = (e) => {
    if (e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      releasePour();
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);

  window._stage4Cleanup = () => {
    isStageEnded = true;
    stopPourSound();
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    if (rafId) cancelAnimationFrame(rafId);
    cutsceneTimers.forEach(t => clearTimeout(t));
    dominoTimers.forEach(t => clearTimeout(t));
  };

  engine.updateHud('∞', combo);

  // ==========================================
  // 4. 화면 UI 구성 (오프닝 컷신 + 중앙 배치 쏘맥 테이블)
  // ==========================================
  area.innerHTML = `
    <style>
      @keyframes csProgress4 {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      @keyframes bottleTiltAnim {
        0% { transform: rotate(0deg); }
        60% { transform: rotate(-42deg); }
        100% { transform: rotate(-35deg); }
      }
    </style>

    <!-- [오프닝 컷신] 총 4.2초 -->
    <div id="s4-cutscene" style="
      position: absolute; inset: 0; z-index: 140;
      background: radial-gradient(circle at 50% 45%, #713f12 0%, #05070c 82%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; text-align: center; cursor: pointer;
    ">
      <div style="position:relative; width:100%; max-width:320px; min-height:255px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        
        <!-- SCENE 1 -->
        <div id="s4-cs-beat1" style="display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#ffeb3b; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(255,235,59,0.5); margin-bottom:14px;">
            ${english ? '⚡ SCENE 1/2 · Jim at 200% Energy' : '⚡ 장면 1/2 · 에너지 200% 풀충전 Jim'}
          </div>
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
            <span style="font-size:2.2rem;">🍶</span>
            ${window.renderExecAvatar('jim', 88)}
            <span style="font-size:2.2rem;">🍺</span>
          </div>
          <div style="background:rgba(15, 23, 42, 0.9); border:1.5px solid #facc15; border-radius:14px; padding:12px 16px; font-size:0.92rem; font-weight:900; color:#fff; line-height:1.45; word-break:keep-all;">
            ${english
              ? '"First round is classic Somaek!<br><span style="color:#ffeb3b;">Hold when the moving bottle passes a mug, then release on the line!</span>"'
              : '"첫 판은 근본 쏘맥으로 시작한다!<br><span style="color:#ffeb3b;">병이 잔 위를 지날 때 꾹 눌러 따르고, 눈금에서 떼라!</span>"'}
          </div>
        </div>

        <!-- SCENE 2 -->
        <div id="s4-cs-beat2" class="hidden" style="position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#00f3ff; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(0,243,255,0.5); margin-bottom:14px;">
            ${english ? '🌪️ SCENE 2/2 · CATCH, POUR & DOMINO!' : '🌪️ 장면 2/2 · 포착해서 채우고 회오리 폭발!'}
          </div>

          <div style="position:relative; height:96px; width:240px; display:flex; align-items:center; justify-content:center; gap:12px;">
            <span style="font-size:2.8rem; animation: bottleTiltAnim 0.8s ease-out forwards;">🍶</span>
            <span style="font-size:2.8rem;">🍺</span>
            <span style="font-size:2.6rem;">🌪️</span>
          </div>

          <div style="margin-top:14px; background:#ff0055; color:#fff; font-size:0.9rem; font-weight:900; padding:8px 16px; border-radius:14px; box-shadow:0 0 22px rgba(255,0,85,0.7); line-height:1.35; word-break:keep-all;">
            ${english
              ? '🚨 HOLD ABOVE A MUG TO POUR!<br>RELEASE ON THE LINE · DON’T OVERFLOW!'
              : '🚨 잔 위에서 꾹 눌러 채우고 눈금선에서 손 떼기!<br>넘치면 즉시 게임 오버!'}
          </div>
        </div>
      </div>

      <div style="position:absolute; bottom:18px; width:82%; max-width:300px;">
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.15); border-radius:999px; overflow:hidden; margin-bottom:8px;">
          <div style="height:100%; background:#facc15; animation: csProgress4 4.2s linear forwards;"></div>
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1; font-weight:700;">
          ${english ? 'TAP ANYWHERE TO SKIP ⏭' : '화면을 터치하면 바로 시작 ⏭'}
        </div>
      </div>
    </div>

    <!-- 상단 상태바 -->
    <div style="position:absolute; top:0; left:0; width:100%; height:36px; z-index:30; background:#05070e; border-bottom:1px solid rgba(0,243,255,0.25); padding:0 12px; display:flex; align-items:center; justify-content:space-between;">
      <span id="s4-cups-badge" style="font-size:0.8rem; font-weight:900; color:#facc15;">
        🍻 0 LAYERS
      </span>
      <span id="s4-table-pill" style="font-size:0.74rem; font-weight:900; color:#00f3ff;">
        ${english ? 'TABLE #1 · SOMAEK (1/2)' : 'TABLE #1 · 쏘맥 (1/2층)'}
      </span>
      <span id="s4-recipe-badge" style="font-size:0.72rem; font-weight:900; color:#6ee7b7;">
        🍶 소주
      </span>
    </div>

    <!-- 메인 푸어링 & 도미노 캔버스 스테이지 -->
    <div id="s4-arena" style="
      position: absolute; top: 36px; bottom: 0; left: 0; right: 0;
      background: radial-gradient(circle at 50% 45%, #291a0d 0%, #090b14 75%, #040509 100%);
      overflow: hidden; touch-action: none; cursor: pointer; user-select: none;
    ">
      <canvas id="s4-canvas" style="width:100%; height:100%; display:block;"></canvas>
      <div id="s4-fx-layer" style="position:absolute; inset:0; pointer-events:none; z-index:45;"></div>

      <div style="position:absolute; bottom:18px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.76); border:1px solid rgba(250,204,21,0.5); padding:6px 16px; border-radius:999px; font-size:0.74rem; font-weight:900; color:#fef08a; white-space:nowrap; pointer-events:none; z-index:40;">
        👇 ${english ? 'HOLD WHEN BOTTLE IS OVER A MUG · RELEASE ON LINE' : '병이 잔 위에 왔을 때 꾹 누르고 눈금선에서 손 떼기!'}
      </div>
    </div>
  `;

  const arena = document.getElementById('s4-arena');
  const canvas = document.getElementById('s4-canvas');
  const ctx = canvas.getContext('2d');
  const fxLayer = document.getElementById('s4-fx-layer');
  const cupsBadge = document.getElementById('s4-cups-badge');
  const tablePill = document.getElementById('s4-table-pill');
  const recipeBadge = document.getElementById('s4-recipe-badge');

  // ==========================================
  // 5. 화면 중앙 기준 레이아웃 계산 (엄지 가림 방지)
  // ==========================================
  const getLayoutMetrics = (w, h) => {
    const padX = 18;
    const gap = 12;
    const mugW = Math.min(78, Math.floor((w - padX * 2 - gap * (MUG_COUNT - 1)) / MUG_COUNT));
    const mugH = Math.min(148, Math.max(112, Math.round(h * 0.32)));
    const totalRowW = mugW * MUG_COUNT + gap * (MUG_COUNT - 1);
    const startX = (w - totalRowW) / 2;

    // 화면 세로 중앙(약 44% 지점)에 맥주잔을 배치하여 하단 엄지 터치 공간과 분리!
    const centerY = h * 0.50;
    const mugTopY = Math.round(centerY - mugH * 0.35);
    const bottleY = Math.max(54, mugTopY - 62);

    return { padX, gap, mugW, mugH, startX, mugTopY, bottleY };
  };

  // 잔마다 서로 다른 목표 높이 배열 생성
  const generateCustomMugHeights = (tiers, mugIndex) => {
    const presets2Tier = [
      [0.20, 0.68],
      [0.36, 0.84],
      [0.16, 0.80],
      [0.30, 0.64]
    ];
    const presets3Tier = [
      [0.18, 0.42, 0.76],
      [0.28, 0.56, 0.84],
      [0.16, 0.48, 0.72],
      [0.24, 0.52, 0.82]
    ];

    const baseList = tiers === 2 ? presets2Tier : presets3Tier;
    const pattern = baseList[(mugIndex + tableNum) % baseList.length];
    return pattern.map(val => {
      const jitter = (Math.random() - 0.5) * 0.04;
      return Math.max(0.14, Math.min(0.86, Number((val + jitter).toFixed(2))));
    });
  };

  const setupTable = (tNum) => {
    tableNum = tNum;
    isVipTable = (tNum % 3 === 0);
    isDominoAnimating = false;
    isPouring = false;
    lockedMugIdx = -1;
    stopPourSound();

    // Table 1~2: 2종류(소주 + 맥주 쏘맥), Table 3~: 3종류 칵테일 폭탄주로 확장
    if (tNum <= 2) {
      requiredTiers = 2;
      tierRecipes = [DRINKS.SOJU, DRINKS.BEER];
    } else if (tNum === 3) {
      requiredTiers = 3;
      tierRecipes = [DRINKS.COLA, DRINKS.SOJU, DRINKS.BEER];
    } else if (tNum === 4) {
      requiredTiers = 3;
      tierRecipes = [DRINKS.BOKBUNJA, DRINKS.SOJU, DRINKS.BEER];
    } else {
      requiredTiers = 3;
      const bases = [DRINKS.COLA, DRINKS.BOKBUNJA, DRINKS.POMEGRANATE, DRINKS.HONEY];
      const basePick = bases[Math.floor(Math.random() * bases.length)];
      const midPick = Math.random() < 0.7 ? DRINKS.SOJU : DRINKS.HONEY;
      const topPick = Math.random() < 0.8 ? DRINKS.BEER : DRINKS.POMEGRANATE;
      tierRecipes = [basePick, midPick, topPick];
    }

    activeTierIdx = 0;

    mugs = [];
    for (let i = 0; i < MUG_COUNT; i++) {
      mugs.push({
        idx: i,
        targetHeights: generateCustomMugHeights(requiredTiers, i),
        layers: [],
        currentFill: 0,
        retriesLeft: 2,
        bumpY: 0,
        swirlPhase: 0,
        mixed: false
      });
    }

    // 좌우 왕복 속도 & 액체 상승 속도 설정
    bottleMoveSpeed = 155 + Math.min(135, (tNum - 1) * 16);
    pourSpeed = 0.56 + Math.min(0.42, (tNum - 1) * 0.045);
    targetTolerance = Math.max(0.044, 0.066 - (tNum - 1) * 0.0025);
    overflowMargin = Math.max(0.040, 0.056 - (tNum - 1) * 0.002);

    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const { mugW, gap, startX } = getLayoutMetrics(w, h);
    bottleX = startX + mugW / 2;
    bottleDir = 1;

    updateTopHud();
  };

  const updateTopHud = () => {
    if (cupsBadge) {
      cupsBadge.innerText = `🍻 ${layersCompletedTotal} LAYERS`;
    }
    const currentDrink = tierRecipes[activeTierIdx] || DRINKS.SOJU;
    const drinkName = english ? currentDrink.en : currentDrink.ko;

    if (tablePill) {
      const modeName = requiredTiers === 2
        ? (english ? 'SOMAEK' : '쏘맥')
        : (english ? '3-MIX BOMB' : '3종 폭탄주');
      const tierLabel = `${modeName} (${activeTierIdx + 1}/${requiredTiers})`;

      if (isVipTable) {
        tablePill.innerText = `👑 VIP #${tableNum} · ${tierLabel}`;
        tablePill.style.color = '#ffeb3b';
      } else {
        tablePill.innerText = `TABLE #${tableNum} · ${tierLabel}`;
        tablePill.style.color = '#00f3ff';
      }
    }
    if (recipeBadge) {
      recipeBadge.innerText = `🍾 ${drinkName}`;
      recipeBadge.style.color = currentDrink.top;
    }
  };

  const spawnFloatMsg = (x, y, text, color) => {
    if (!fxLayer || isStageEnded) return;
    const el = document.createElement('div');
    el.className = 'float-score';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.transform = 'translateX(-50%)';
    el.style.color = color;
    el.style.fontSize = '0.96rem';
    el.style.fontWeight = '900';
    el.style.whiteSpace = 'nowrap';
    el.innerText = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 650);
  };

  const spawnSplashes = (cx, cy, color, count = 16) => {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.12 + Math.random() * 0.76);
      const spd = 130 + Math.random() * 220;
      splashes.push({
        x: cx + (Math.random() - 0.5) * 18,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 1.0,
        color,
        size: 3.5 + Math.random() * 4.5
      });
    }
  };

  // ==========================================
  // 6. 게임 오버 & 도미노 회오리 연쇄 연출
  // ==========================================
  const triggerGameOver = (reasonKo, reasonEn, crashX, crashY) => {
    isPouring = false;
    lockedMugIdx = -1;
    stopPourSound();
    isGameOverTransition = true;
    playSfx('gameover');
    if (navigator.vibrate) navigator.vibrate([90, 40, 150]);
    engine.triggerShake();

    spawnSplashes(crashX, crashY, '#ff0055', 26);

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: absolute; top: 44%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(5, 7, 15, 0.94); border: 2.5px solid #ff0055;
      border-radius: 18px; padding: 16px 24px; text-align: center; z-index: 80;
      box-shadow: 0 0 30px rgba(255, 0, 85, 0.65); white-space: nowrap;
    `;
    banner.innerHTML = `
      <div style="font-size:0.78rem; font-family:monospace; font-weight:900; color:#ff0055; margin-bottom:4px;">
        ${english ? reasonEn : reasonKo}
      </div>
      <div style="font-size:1.45rem; font-weight:900; color:#ffeb3b;">
        🍻 ${layersCompletedTotal} ${english ? 'LAYERS POURED!' : '층 황금비율 완성!'}
      </div>
    `;
    fxLayer.appendChild(banner);

    setTimeout(() => {
      if (!isStageEnded) {
        window._stage4Cleanup();
        engine.nextStageOrEnd();
      }
    }, 1050);
  };

  const triggerDominoTornadoSequence = () => {
    isDominoAnimating = true;
    isPouring = false;
    lockedMugIdx = -1;
    stopPourSound();

    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const { mugW, gap, startX, mugTopY } = getLayoutMetrics(w, h);

    // 1번 잔부터 4번 잔까지 도미노처럼 차례로 회오리 폭발!
    mugs.forEach((m, idx) => {
      dominoTimers.push(setTimeout(() => {
        if (isStageEnded) return;
        m.mixed = true;
        m.bumpY = 10 + requiredTiers * 2;
        m.swirlPhase = 1.0;

        const topDrink = tierRecipes[tierRecipes.length - 1] || DRINKS.BEER;
        playSfx('dominoTornado', idx);
        if (navigator.vibrate) navigator.vibrate(25);

        const mugCenterX = startX + idx * (mugW + gap) + mugW / 2;
        spawnSplashes(mugCenterX, mugTopY + 12, topDrink.top, 16 + requiredTiers * 4);
      }, idx * 105));
    });

    // 연쇄 회오리 완료 후 테이블 보너스 지급 & 다음 테이블 세팅
    dominoTimers.push(setTimeout(() => {
      if (isStageEnded) return;
      const vipMult = isVipTable ? 2 : 1;
      const clearBonus = (450 * requiredTiers + tableNum * 85) * vipMult;
      engine.totalScore += clearBonus;
      engine.updateHud('∞', combo, true);

      const bannerMsg = requiredTiers === 2
        ? (english ? `🌪️ SOMAEK DOMINO! +${clearBonus}` : `🌪️ 황금 쏘맥 도미노 폭발! +${clearBonus}`)
        : (english ? `🌪️ 3-MIX RAINBOW DOMINO! +${clearBonus}` : `🌪️ 3종 무지개 회오리 도미노! +${clearBonus}`);
      spawnFloatMsg(w / 2, mugTopY - 38, bannerMsg, isVipTable ? '#00f3ff' : '#ffeb3b');

      dominoTimers.push(setTimeout(() => {
        if (!isStageEnded && !isGameOverTransition) {
          setupTable(tableNum + 1);
        }
      }, 420));
    }, 480));
  };

  // ==========================================
  // 7. 병 위치 포착 홀드(beginPour) & 손 떼기 판정(releasePour)
  // ==========================================
  const getHoveredMug = (w, h) => {
    const { mugW, gap, startX } = getLayoutMetrics(w, h);
    let found = null;
    let bestDist = Infinity;

    mugs.forEach(m => {
      const mCenterX = startX + m.idx * (mugW + gap) + mugW / 2;
      const dist = Math.abs(bottleX - mCenterX);
      // 잔 너비의 절반(넉넉한 판정) 안에 병이 들어와 있는지 확인
      if (dist <= mugW * 0.54 && dist < bestDist) {
        bestDist = dist;
        found = m;
      }
    });
    return found;
  };

  const beginPour = () => {
    if (!isGameActive || isStageEnded || isGameOverTransition || isDominoAnimating) return;
    if (isPouring) return;

    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const { mugW, gap, startX, mugTopY } = getLayoutMetrics(w, h);

    const hoveredMug = getHoveredMug(w, h);

    // 1) 허공에서 누른 경우 -> 헛손질 경고 & 콤보 리셋
    if (!hoveredMug) {
      combo = 0;
      engine.updateHud('∞', combo);
      playSfx('miss');
      spawnFloatMsg(
        bottleX,
        mugTopY - 26,
        english ? 'AIM OVER A MUG!' : '잔 위에서 누르세요!',
        '#fb7185'
      );
      return;
    }

    // 2) 이미 현재 층이 완성된 잔 위에서 누른 경우 -> 경고 & 콤보 리셋
    if (hoveredMug.layers.length > activeTierIdx) {
      combo = 0;
      engine.updateHud('∞', combo);
      playSfx('miss');
      const mCenterX = startX + hoveredMug.idx * (mugW + gap) + mugW / 2;
      spawnFloatMsg(
        mCenterX,
        mugTopY - 26,
        english ? 'ALREADY FILLED!' : '이미 채운 잔입니다!',
        '#fbbf24'
      );
      return;
    }

    // 3) 유효한 미완성 잔 포착 성공! 병을 해당 잔 정중앙에 락온하고 따르기 시작
    lockedMugIdx = hoveredMug.idx;
    bottleX = startX + lockedMugIdx * (mugW + gap) + mugW / 2;
    isPouring = true;
    startPourSound();
  };

  const releasePour = () => {
    if (!isPouring || lockedMugIdx < 0 || !isGameActive || isStageEnded || isGameOverTransition || isDominoAnimating) return;

    const targetIdx = lockedMugIdx;
    isPouring = false;
    lockedMugIdx = -1;
    stopPourSound();

    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const { mugW, gap, startX, mugTopY } = getLayoutMetrics(w, h);

    const mug = mugs[targetIdx];
    const target = mug.targetHeights[activeTierIdx];
    const diff = mug.currentFill - target;
    const mCenterX = startX + targetIdx * (mugW + gap) + mugW / 2;
    const currentDrink = tierRecipes[activeTierIdx];
    const drinkName = english ? currentDrink.en : currentDrink.ko;

    // 1) 목표 눈금선 구간 내 안착 성공!
    if (Math.abs(diff) <= targetTolerance) {
      const isPerfect = Math.abs(diff) <= targetTolerance * 0.42;
      mug.layers.push({ drink: currentDrink, topRatio: mug.currentFill });
      mug.bumpY = 7;

      combo++;
      layersCompletedTotal++;
      playSfx('lock', combo);
      if (navigator.vibrate) navigator.vibrate(isPerfect ? 26 : 15);

      const vipMult = isVipTable ? 2 : 1;
      const tierBonus = activeTierIdx * 45;
      const gain = ((isPerfect ? 190 : 130) + tierBonus + Math.min(220, combo * 14)) * vipMult;
      engine.totalScore += gain;
      engine.updateHud('∞', combo, combo > 1 && combo % 4 === 0);

      const label = isPerfect
        ? `⚡ ${drinkName} PERFECT! +${gain}`
        : `${drinkName} GOOD! +${gain}`;
      spawnFloatMsg(mCenterX, mugTopY - 22, label, isPerfect ? '#00f3ff' : '#4ade80');

      // 현재 층에서 4잔이 모두 완성되었는지 확인!
      const allMugsDoneForTier = mugs.every(m => m.layers.length > activeTierIdx);
      if (allMugsDoneForTier) {
        if (activeTierIdx < requiredTiers - 1) {
          activeTierIdx++;
          mugs.forEach(m => { m.retriesLeft = 2; });
          updateTopHud();

          const nextDrink = tierRecipes[activeTierIdx];
          const nextName = english ? nextDrink.en : nextDrink.ko;
          spawnFloatMsg(
            w / 2,
            mugTopY - 52,
            english ? `🍺 NEXT POUR: ${nextName}!` : `🍺 다음 주종 체인지: ${nextName} 따르기!`,
            nextDrink.top
          );
        } else {
          updateTopHud();
          triggerDominoTornadoSequence();
        }
      } else {
        updateTopHud();
      }
      return;
    }

    // 2) 눈금선에 못 미쳐 일찍 손을 뗀 경우 (Underfill)
    if (diff < -targetTolerance) {
      combo = 0;
      engine.updateHud('∞', combo);
      playSfx('underfill');

      if (mug.retriesLeft > 0) {
        mug.retriesLeft--;
        spawnFloatMsg(
          mCenterX,
          mugTopY - 20,
          english ? `TOO LOW! CATCH AGAIN (${mug.retriesLeft})` : `부족해요! 다시 맞춰 따르세요 (${mug.retriesLeft})`,
          '#fbbf24'
        );
      } else {
        triggerGameOver(
          '정량을 채우지 못했습니다!',
          'UNDERFILLED THE GOLDEN RATIO!',
          mCenterX,
          mugTopY + 30
        );
      }
    }
  };

  arena.onpointerdown = (e) => {
    e.preventDefault();
    beginPour();
  };
  arena.onpointerup = (e) => {
    e.preventDefault();
    releasePour();
  };
  arena.onpointercancel = () => {
    releasePour();
  };

  // ==========================================
  // 8. 60fps 고해상도 캔버스 물리 & 렌더링 루프
  // ==========================================
  const renderLoop = (now) => {
    if (isStageEnded) return;
    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    const { mugW, mugH, gap, startX, mugTopY, bottleY } = getLayoutMetrics(w, h);

    // 1) 병 이동 또는 락온 푸어링 물리
    if (isGameActive && !isGameOverTransition && !isDominoAnimating) {
      if (!isPouring) {
        // 상단 레일 위에서 4개의 잔 범위를 좌우 왕복
        bottleX += bottleDir * bottleMoveSpeed * dt;
        const minX = startX + mugW * 0.35;
        const maxX = startX + MUG_COUNT * mugW + (MUG_COUNT - 1) * gap - mugW * 0.35;
        if (bottleX <= minX) {
          bottleX = minX;
          bottleDir = 1;
        } else if (bottleX >= maxX) {
          bottleX = maxX;
          bottleDir = -1;
        }
      } else if (lockedMugIdx >= 0) {
        // 락온된 잔에 액체 채우기 & 넘침 판정
        const mug = mugs[lockedMugIdx];
        const target = mug.targetHeights[activeTierIdx];
        const mCenterX = startX + lockedMugIdx * (mugW + gap) + mugW / 2;

        mug.currentFill += pourSpeed * dt;
        updatePourSound(mug.currentFill / target);

        const currentDrink = tierRecipes[activeTierIdx];
        const liquidSurfaceY = mugTopY + mugH * (1 - mug.currentFill);
        streamParticles.push({
          x: mCenterX + (Math.random() - 0.5) * 3,
          y: bottleY + 14,
          targetY: liquidSurfaceY,
          color: currentDrink.top,
          alpha: 1.0
        });

        if (mug.currentFill > target + overflowMargin) {
          triggerGameOver(
            '목표 눈금선을 넘쳐 흘렀습니다!',
            'OVERFLOWED THE TARGET LINE!',
            mCenterX,
            mugTopY
          );
        }
      }
    }

    const targetTilt = isPouring ? -0.78 : 0;
    bottleTilt += (targetTilt - bottleTilt) * Math.min(1, dt * 18);

    // 2) 맥주잔 바운스 & 회오리 애니메이션 업데이트
    mugs.forEach(m => {
      if (m.bumpY > 0) m.bumpY = Math.max(0, m.bumpY - dt * 36);
      if (m.swirlPhase > 0) m.swirlPhase += dt * 12;
    });

    // ==========================================
    // 캔버스 그리기 시작
    // ==========================================
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // A) 상단 병 이동 레일 가이드 선
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(startX, bottleY);
    ctx.lineTo(startX + MUG_COUNT * mugW + (MUG_COUNT - 1) * gap, bottleY);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // B) 병 아래 수직 조준 가이드선 (이동 중일 때 어느 잔 위인지 직관적으로 표시)
    const hoveredMug = !isPouring ? getHoveredMug(w, h) : mugs[lockedMugIdx];
    if (!isGameOverTransition && !isDominoAnimating) {
      const canPourHere = hoveredMug && hoveredMug.layers.length <= activeTierIdx;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 5]);
      ctx.moveTo(bottleX, bottleY + 18);
      ctx.lineTo(bottleX, mugTopY - 8);
      ctx.strokeStyle = canPourHere ? 'rgba(0, 243, 255, 0.55)' : 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // C) 중앙 바 테이블 받침대
    const tableY = mugTopY + mugH + 4;
    ctx.save();
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(10, tableY, w - 20, 14);
    ctx.strokeStyle = isVipTable ? '#00f3ff' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, tableY, w - 20, 14);
    ctx.restore();

    // D) 4개의 맥주잔 & 잔별 고유 목표 눈금선 + 다층 레이어 렌더링
    const activeDrink = tierRecipes[activeTierIdx] || DRINKS.SOJU;

    mugs.forEach((m, idx) => {
      const mx = startX + idx * (mugW + gap);
      const my = mugTopY + m.bumpY;
      const mCenterX = mx + mugW / 2;
      const isLayerDone = m.layers.length > activeTierIdx;
      const isHoveredValid = (!isDominoAnimating && !isGameOverTransition && hoveredMug && hoveredMug.idx === idx && !isLayerDone);
      const isLockedTarget = (isPouring && lockedMugIdx === idx);
      const mugTargetRatio = m.targetHeights[activeTierIdx];

      ctx.save();

      // 맥주잔 손잡이
      ctx.beginPath();
      ctx.roundRect(mx + mugW - 3, my + mugH * 0.24, 11, mugH * 0.48, [0, 8, 8, 0]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 맥주잔 유리 배경
      ctx.beginPath();
      ctx.roundRect(mx, my, mugW, mugH, [3, 3, 12, 12]);
      ctx.fillStyle = (isLockedTarget || isHoveredValid)
        ? 'rgba(0, 243, 255, 0.12)'
        : 'rgba(255, 255, 255, 0.05)';
      ctx.fill();

      ctx.save();
      ctx.clip();

      if (m.mixed) {
        // 도미노 회오리 완성 후: 쏘맥/무지개 그라데이션 회오리로 섞임
        const totalH = mugH * m.currentFill;
        const topY = my + mugH - totalH;
        const mixGrad = ctx.createLinearGradient(mx, topY, mx + mugW, my + mugH);
        mixGrad.addColorStop(0, tierRecipes[tierRecipes.length - 1].top);
        mixGrad.addColorStop(0.5, tierRecipes[0].top);
        mixGrad.addColorStop(1, '#facc15');
        ctx.fillStyle = mixGrad;
        ctx.fillRect(mx, topY, mugW, totalH);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 2.5;
        for (let s = 0; s < 3; s++) {
          const sy = topY + (totalH * (s + 0.5)) / 3;
          const wave = Math.sin(m.swirlPhase + s * 1.5) * 10;
          ctx.beginPath();
          ctx.ellipse(mCenterX + wave * 0.3, sy, mugW * 0.36, 6, 0, 0, TWO_PI);
          ctx.stroke();
        }

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx, topY - 4, mugW, 14);
      } else {
        // 1) 이미 확정된 아래층 레이어들
        let prevBottomRatio = 0;
        m.layers.forEach(layer => {
          const layerBottomY = my + mugH * (1 - prevBottomRatio);
          const layerTopY = my + mugH * (1 - layer.topRatio);
          const layerH = layerBottomY - layerTopY;

          const grad = ctx.createLinearGradient(0, layerTopY, 0, layerBottomY);
          grad.addColorStop(0, layer.drink.top);
          grad.addColorStop(1, layer.drink.bottom);
          ctx.fillStyle = grad;
          ctx.fillRect(mx, layerTopY, mugW, layerH);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.fillRect(mx, layerTopY, mugW, 1.5);

          prevBottomRatio = layer.topRatio;
        });

        // 2) 현재 채우고 있는 활성 층
        if (m.currentFill > prevBottomRatio) {
          const activeBottomY = my + mugH * (1 - prevBottomRatio);
          const activeTopY = my + mugH * (1 - m.currentFill);
          const activeH = activeBottomY - activeTopY;

          const grad = ctx.createLinearGradient(0, activeTopY, 0, activeBottomY);
          grad.addColorStop(0, activeDrink.top);
          grad.addColorStop(1, activeDrink.bottom);
          ctx.fillStyle = grad;
          ctx.fillRect(mx, activeTopY, mugW, activeH);

          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillRect(mx, activeTopY - 2, mugW, 4);
        }
      }

      // 3) 각 잔마다 다른 목표 눈금선(Golden Zone) & 미래 층 미리보기 눈금
      if (!m.mixed && !isLayerDone) {
        const targetLineY = my + mugH * (1 - mugTargetRatio);
        const zoneTopY = my + mugH * (1 - (mugTargetRatio + targetTolerance));
        const zoneBottomY = my + mugH * (1 - (mugTargetRatio - targetTolerance));

        ctx.fillStyle = (isLockedTarget || isHoveredValid)
          ? 'rgba(0, 243, 255, 0.25)'
          : 'rgba(255, 255, 255, 0.10)';
        ctx.fillRect(mx, zoneTopY, mugW, zoneBottomY - zoneTopY);

        ctx.beginPath();
        ctx.setLineDash([4, 3]);
        ctx.moveTo(mx + 2, targetLineY);
        ctx.lineTo(mx + mugW - 2, targetLineY);
        ctx.strokeStyle = (isLockedTarget || isHoveredValid) ? '#00f3ff' : 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = (isLockedTarget || isHoveredValid) ? 2.2 : 1.4;
        ctx.stroke();
        ctx.setLineDash([]);

        // 미래 층 목표선 미리보기
        for (let futureT = activeTierIdx + 1; futureT < requiredTiers; futureT++) {
          const fY = my + mugH * (1 - m.targetHeights[futureT]);
          ctx.beginPath();
          ctx.setLineDash([2, 4]);
          ctx.moveTo(mx + 4, fY);
          ctx.lineTo(mx + mugW - 4, fY);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // 빨간 오버플로우 한계선
        if (isLockedTarget || isHoveredValid) {
          const overflowY = my + mugH * (1 - (mugTargetRatio + overflowMargin));
          ctx.beginPath();
          ctx.moveTo(mx + 2, overflowY);
          ctx.lineTo(mx + mugW - 2, overflowY);
          ctx.strokeStyle = 'rgba(255, 0, 85, 0.85)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      ctx.restore();

      // 맥주잔 외곽 테두리
      ctx.beginPath();
      ctx.roundRect(mx, my, mugW, mugH, [3, 3, 12, 12]);
      ctx.strokeStyle = isLayerDone
        ? '#4ade80'
        : ((isLockedTarget || isHoveredValid) ? '#00f3ff' : 'rgba(255, 255, 255, 0.65)');
      ctx.lineWidth = (isLockedTarget || isHoveredValid) ? 3 : 2;
      ctx.stroke();

      // 하단 테이블 바 위에 층별 진행도 점(● ○) 표시
      const dotSpacing = 12;
      const dotsStartX = mCenterX - ((requiredTiers - 1) * dotSpacing) / 2;
      for (let t = 0; t < requiredTiers; t++) {
        const filled = t < m.layers.length;
        ctx.beginPath();
        ctx.arc(dotsStartX + t * dotSpacing, tableY + 7, 3.5, 0, TWO_PI);
        ctx.fillStyle = filled ? (tierRecipes[t]?.top || '#4ade80') : 'rgba(255, 255, 255, 0.25)';
        ctx.fill();
      }

      ctx.restore();
    });

    // E) 쏟아지는 음료 액체 줄기 렌더링
    for (let i = streamParticles.length - 1; i >= 0; i--) {
      const sp = streamParticles[i];
      sp.alpha -= 6.5 * dt;
      if (sp.alpha <= 0) {
        streamParticles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.alpha);
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x, Math.max(sp.y + 8, sp.targetY));
      ctx.stroke();
      ctx.restore();
    }

    // F) 상단 주류 병 & 현재 주종 라벨 렌더링
    if (!isGameOverTransition && !isDominoAnimating) {
      ctx.save();
      ctx.translate(bottleX + (isPouring ? 26 : 0), bottleY);
      ctx.rotate(bottleTilt);

      ctx.fillStyle = activeDrink.bottle;
      ctx.beginPath();
      ctx.roundRect(-11, -18, 22, 36, 5);
      ctx.fill();
      ctx.strokeStyle = activeDrink.top;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = activeDrink.top;
      ctx.fillRect(-5, -30, 10, 13);
      ctx.restore();

      const tagText = english ? activeDrink.en : activeDrink.ko;
      ctx.font = '900 11px "Noto Sans KR", sans-serif';
      const textW = ctx.measureText(tagText).width + 14;
      ctx.fillStyle = 'rgba(5, 7, 15, 0.88)';
      ctx.beginPath();
      ctx.roundRect(bottleX - textW / 2, bottleY - 46, textW, 18, 7);
      ctx.fill();
      ctx.strokeStyle = activeDrink.top;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tagText, bottleX, bottleY - 37);
    }

    // G) 회오리 스플래시 파티클
    for (let i = splashes.length - 1; i >= 0; i--) {
      const sp = splashes[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 650 * dt;
      sp.alpha -= 2.4 * dt;
      if (sp.alpha <= 0) {
        splashes.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, sp.alpha);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, TWO_PI);
      ctx.fillStyle = sp.color;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    rafId = requestAnimationFrame(renderLoop);
  };

  // ==========================================
  // 9. 오프닝 컷신 실행
  // ==========================================
  const beginGameplay = () => {
    if (isGameActive || isStageEnded) return;
    isGameActive = true;
    cutsceneTimers.forEach(t => clearTimeout(t));
    const cs = document.getElementById('s4-cutscene');
    if (cs) cs.remove();

    playSfx('lock', 3);
    setupTable(1);
    lastFrameTime = 0;
    rafId = requestAnimationFrame(renderLoop);
  };

  const cutsceneEl = document.getElementById('s4-cutscene');
  if (cutsceneEl) {
    cutsceneEl.onpointerdown = (e) => {
      e.stopPropagation();
      beginGameplay();
    };

    cutsceneTimers.push(setTimeout(() => {
      if (isGameActive || isStageEnded) return;
      playSfx('pop');
      if (navigator.vibrate) navigator.vibrate([50, 30, 80]);
      const b1 = document.getElementById('s4-cs-beat1');
      const b2 = document.getElementById('s4-cs-beat2');
      if (b1) b1.classList.add('hidden');
      if (b2) b2.classList.remove('hidden');
    }, 2000));

    cutsceneTimers.push(setTimeout(() => {
      beginGameplay();
    }, 4200));
  } else {
    beginGameplay();
  }
});