GameEngine.registerStage(4, {
  badge: "STAGE 4 · SOMAEK & MZ (Jim의 멀티 폭탄주 도미노 타워)",
  title: "Rainbow Bomb Domino: Stack Multi-Tier Shots!",
  titleKo: "Jim의 소맥 폭주: 콜라·복분자·석류 다단 폭탄주 도미노!",
  descEn: "No time limit! Recharged to 200%, Jim brings out Soju, Cola, Bokbunja, Pomegranate & Honey shots!\nTap anywhere to stack shots onto the 4 beer mugs. As you clear tables, towers grow from 1-tier to 2-tier and 3-tier—complete all 4 mugs to trigger a massive rainbow domino splash!",
  descKo: "시간 제한 없음! 에너지 200% Jim이 소주·콜라·복분자·석류·꿀주 샷잔을 총출동시켰습니다!\n터치해서 맥주잔 4개 위에 샷잔을 쌓으세요! 테이블이 올라갈수록 1단 → 2단 → 3단 폭탄주 타워로 높아지며, 4잔을 모두 채우면 도미노처럼 한꺼번에 빠지며 회오리가 폭발합니다!",
  ruleEn: "No Time Limit · Stack Soju/Cola/Bokbunja/Pomegranate · 1→2→3 Tier Towers!",
  ruleKo: "시간 제한 없음 · 콜라·복분자·석류 다단 쌓기 · 4잔 완성 시 도미노 폭발!",
  hint: "No timer! Tap to stack shots onto all 4 mugs—towers grow taller each round!"
}, (engine) => {
  if (window._stage4Cleanup) window._stage4Cleanup();
  engine.clearLoops();

  const area = document.getElementById('play-area');
  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';
  const english = isEn();

  // ==========================================
  // 1. 토스 스타일 음계 상승 & 도미노 연쇄 효과음 (Web Audio)
  // ==========================================
  const SCALE = [293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];
  const playSfx = (type, step = 0) => {
    try {
      const ctx = window._sharedAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
      window._sharedAudioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'rim') {
        const freq = SCALE[step % SCALE.length];
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.09);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'dominoSplash') {
        const freqs = [523.25, 659.25, 783.99, 1046.50];
        const f = freqs[step % freqs.length];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.85, now);
        osc.frequency.exponentialRampToValueAtTime(f * 1.4, now + 0.12);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'pop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.16);
        gain.gain.setValueAtTime(0.26, now);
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
  // 2. 로비 버프 로드 (PX26 달팽이 방패 = 1회 보호, VIP/QR 배율)
  // ==========================================
  const savedBuffs = JSON.parse(localStorage.getItem('khunters_buffs') || '[]');
  let shieldCharges = 0;
  let scoreMult = 1.0;
  let peerApplied = false;

  savedBuffs.forEach(b => {
    if (b.id === 'code_PX26') shieldCharges = 1;
    if (b.id.startsWith('vip_')) scoreMult += 0.5;
    else if (b.id === 'code_NIGHT') scoreMult += 0.5;
    else if (b.id === 'sec_verified') scoreMult += 0.3;
    else if (b.id.startsWith('peer_') && !peerApplied) {
      scoreMult += 0.2;
      peerApplied = true;
    }
  });

  // ==========================================
  // 3. 다양한 주종(소주/콜라/복분자/석류/꿀/복숭아) 데이터
  // ==========================================
  const TWO_PI = Math.PI * 2;
  const MUG_COUNT = 4;
  const SHOT_HEIGHT = 24;

  const SHOT_TYPES = [
    { id: 'SOJU',        ko: '소주',   en: 'SOJU',        liquid: '#10b981', rim: '#6ee7b7', tint: '#84cc16' },
    { id: 'COLA',        ko: '콜라',   en: 'COLA',        liquid: '#3b1d0e', rim: '#f59e0b', tint: '#92400e' },
    { id: 'BOKBUNJA',    ko: '복분자', en: 'BOKBUNJA',    liquid: '#7e22ce', rim: '#e879f9', tint: '#a855f7' },
    { id: 'POMEGRANATE', ko: '석류',   en: 'POMEGRANATE', liquid: '#e11d48', rim: '#fda4af', tint: '#f43f5e' },
    { id: 'HONEY',       ko: '꿀주',   en: 'HONEY',       liquid: '#d97706', rim: '#fde047', tint: '#facc15' },
    { id: 'PEACH',       ko: '복숭아', en: 'PEACH',       liquid: '#db2777', rim: '#f9a8d4', tint: '#ec4899' }
  ];

  let combo = 0;
  let shotsStackedTotal = 0;
  let tableNum = 1;
  let requiredTiers = 1; // 테이블 진행에 따라 1단 -> 2단 -> 3단 증가
  let isVipTable = false;

  let isGameActive = false;
  let isStageEnded = false;
  let isGameOverTransition = false;
  let isDominoAnimating = false;

  // 4개 맥주잔 배열: { idx, shots: [{ type, offsetX }], submerged, bumpY, foamSurge, mixedColor }
  let mugs = [];
  // 상단 이동/낙하 샷잔 상태
  let currentShotType = SHOT_TYPES[0];
  let shotState = 'SLIDING'; // 'SLIDING' | 'DROPPING'
  let shotX = 180;
  let shotY = 66;
  let shotDir = 1;
  let slideSpeed = 230;

  let splashes = [];
  let lastFrameTime = 0;

  let rafId = null;
  let cutsceneTimers = [];
  let dominoTimers = [];

  const handleKeyDown = (e) => {
    if (!isGameActive || isStageEnded || isGameOverTransition || isDominoAnimating) return;
    if ((e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowDown') && !e.repeat) {
      e.preventDefault();
      dropShotGlass();
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  window._stage4Cleanup = () => {
    isStageEnded = true;
    window.removeEventListener('keydown', handleKeyDown);
    if (rafId) cancelAnimationFrame(rafId);
    cutsceneTimers.forEach(t => clearTimeout(t));
    dominoTimers.forEach(t => clearTimeout(t));
  };

  engine.updateHud('∞', combo);

  // ==========================================
  // 4. 화면 UI 구성 (4.6초 오프닝 컷신 + 멀티 폭탄주 바 테이블)
  // ==========================================
  area.innerHTML = `
    <style>
      @keyframes csProgress4 {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      @keyframes bottleClinkLeft {
        0% { transform: translateX(-35px) rotate(-25deg); }
        60% { transform: translateX(6px) rotate(12deg); }
        100% { transform: translateX(0px) rotate(6deg); }
      }
      @keyframes bottleClinkRight {
        0% { transform: translateX(35px) rotate(25deg); }
        60% { transform: translateX(-6px) rotate(-12deg); }
        100% { transform: translateX(0px) rotate(-6deg); }
      }
    </style>

    <!-- [오프닝 컷신] 총 4.6초: 1장면(2.2초) -> 2장면(2.4초) -->
    <div id="s4-cutscene" style="
      position: absolute; inset: 0; z-index: 140;
      background: radial-gradient(circle at 50% 45%, #713f12 0%, #05070c 82%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; text-align: center; cursor: pointer;
    ">
      <div style="position:relative; width:100%; max-width:320px; min-height:255px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        
        <!-- SCENE 1 (0.0s ~ 2.2s): 체력 200% 충전된 Jim 등장 -->
        <div id="s4-cs-beat1" style="display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#ffeb3b; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(255,235,59,0.5); margin-bottom:14px;">
            ${english ? '⚡ SCENE 1/2 · Jim at 200% Energy' : '⚡ 장면 1/2 · 에너지 200% 풀충전 Jim'}
          </div>
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px;">
            <span style="font-size:2.2rem;">🍵</span>
            ${window.renderExecAvatar('jim', 88)}
            <span style="font-size:2.2rem;">🍗</span>
          </div>
          <div style="background:rgba(15, 23, 42, 0.9); border:1.5px solid #facc15; border-radius:14px; padding:12px 16px; font-size:0.92rem; font-weight:900; color:#fff; line-height:1.45; word-break:keep-all;">
            ${english
              ? '"Fully recharged by herbs & PX snacks!<br><span style="color:#ffeb3b;">Let’s mix Cola, Bokbunja & Pomegranate!</span>"'
              : '"한약에 PX 보급까지 풀충전 완료!<br><span style="color:#ffeb3b;">소주·콜라·복분자·석류까지 다 말아버려!</span>"'}
          </div>
        </div>

        <!-- SCENE 2 (2.2s ~ 4.6s): 다단 폭탄주 도미노 타워 세팅 -->
        <div id="s4-cs-beat2" class="hidden" style="position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#00f3ff; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(0,243,255,0.5); margin-bottom:14px;">
            ${english ? '🌪️ SCENE 2/2 · MULTI-TIER BOMB TOWERS!' : '🌪️ 장면 2/2 · 다단 폭탄주 도미노 타워!'}
          </div>

          <div style="position:relative; height:96px; width:240px; display:flex; align-items:center; justify-content:center; gap:8px;">
            <span style="font-size:2.6rem; animation: bottleClinkLeft 0.7s ease-out forwards;">🥤</span>
            <span style="font-size:2.6rem;">🍇</span>
            <span style="font-size:2.6rem;">🍷</span>
            <span style="font-size:2.8rem; animation: bottleClinkRight 0.7s ease-out forwards;">🍺</span>
          </div>

          <div style="margin-top:14px; background:#ff0055; color:#fff; font-size:0.9rem; font-weight:900; padding:8px 16px; border-radius:14px; box-shadow:0 0 22px rgba(255,0,85,0.7); line-height:1.35; word-break:keep-all;">
            ${english
              ? '🚨 STACK MULTI-TIER SHOTS ON 4 MUGS!<br>TRIGGER THE RAINBOW DOMINO SPLASH!'
              : '🚨 4개 맥주잔 위에 다단 샷잔을 쌓아<br>무지개 도미노 회오리를 터뜨려라!'}
          </div>
        </div>
      </div>

      <div style="position:absolute; bottom:18px; width:82%; max-width:300px;">
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.15); border-radius:999px; overflow:hidden; margin-bottom:8px;">
          <div style="height:100%; background:#facc15; animation: csProgress4 4.6s linear forwards;"></div>
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1; font-weight:700;">
          ${english ? 'TAP ANYWHERE TO SKIP ⏭' : '화면을 터치하면 바로 시작 ⏭'}
        </div>
      </div>
    </div>

    <!-- 상단 서바이벌 상태바 -->
    <div style="position:absolute; top:0; left:0; width:100%; height:36px; z-index:30; background:#05070e; border-bottom:1px solid rgba(0,243,255,0.25); padding:0 12px; display:flex; align-items:center; justify-content:space-between;">
      <span id="s4-cups-badge" style="font-size:0.8rem; font-weight:900; color:#facc15;">
        🍻 0 SHOTS
      </span>
      <span id="s4-table-pill" style="font-size:0.72rem; font-weight:900; color:#00f3ff;">
        ${english ? 'TABLE #1 · 1-TIER (0/4)' : 'TABLE #1 · 1단 쌓기 (0/4)'}
      </span>
      <span id="s4-shield-badge" style="font-size:0.7rem; font-weight:900; color:#00ff66;">
        ${shieldCharges > 0 ? '🐌방패(1회)' : ''}
      </span>
    </div>

    <!-- 메인 멀티 폭탄주 도미노 캔버스 스테이지 -->
    <div id="s4-arena" style="
      position: absolute; top: 36px; bottom: 0; left: 0; right: 0;
      background: radial-gradient(circle at 50% 42%, #291a0d 0%, #090b14 75%, #040509 100%);
      overflow: hidden; touch-action: none; cursor: pointer;
    ">
      <canvas id="s4-canvas" style="width:100%; height:100%; display:block;"></canvas>
      <div id="s4-fx-layer" style="position:absolute; inset:0; pointer-events:none; z-index:45;"></div>

      <div style="position:absolute; bottom:12px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.72); border:1px solid rgba(250,204,21,0.45); padding:5px 16px; border-radius:999px; font-size:0.74rem; font-weight:900; color:#fef08a; white-space:nowrap; pointer-events:none; z-index:40;">
        👆 ${english ? 'TAP TO STACK SHOTS ON THE 4 MUGS' : '맥주잔 위를 지날 때 화면 터치해 쌓기!'}
      </div>
    </div>
  `;

  const arena = document.getElementById('s4-arena');
  const canvas = document.getElementById('s4-canvas');
  const ctx = canvas.getContext('2d');
  const fxLayer = document.getElementById('s4-fx-layer');
  const cupsBadge = document.getElementById('s4-cups-badge');
  const tablePill = document.getElementById('s4-table-pill');

  // ==========================================
  // 5. 테이블(4잔) 초기화 & 레이아웃 계산
  // ==========================================
  const getLayoutMetrics = (w, h) => {
    const padX = 18;
    const gap = 12;
    const mugW = Math.min(76, Math.floor((w - padX * 2 - gap * (MUG_COUNT - 1)) / MUG_COUNT));
    const mugH = Math.min(104, Math.round(h * 0.24));
    const totalRowW = mugW * MUG_COUNT + gap * (MUG_COUNT - 1);
    const startX = (w - totalRowW) / 2;
    const mugTopY = h - 68 - mugH;
    const railY = Math.max(66, Math.round(h * 0.16));
    return { padX, gap, mugW, mugH, startX, mugTopY, railY };
  };

  const pickNextShotType = () => {
    // 1번 테이블은 소주+콜라(고진감래), 2번 테이블부터 복분자·석류·꿀·복숭아까지 모두 등장
    const poolSize = tableNum === 1 ? 2 : SHOT_TYPES.length;
    return SHOT_TYPES[Math.floor(Math.random() * poolSize)];
  };

  const setupTable = (tNum) => {
    tableNum = tNum;
    isVipTable = (tNum % 3 === 0);
    isDominoAnimating = false;

    // 갈수록 1단 -> 2단 -> 3단 폭탄주 타워로 증가!
    if (tNum <= 2) requiredTiers = 1;
    else if (tNum <= 5) requiredTiers = 2;
    else requiredTiers = 3;

    mugs = [];
    for (let i = 0; i < MUG_COUNT; i++) {
      mugs.push({
        idx: i,
        shots: [], // { type, offsetX }
        submerged: false,
        bumpY: 0,
        foamSurge: 0,
        mixedColor: '#facc15'
      });
    }

    // 단수가 올라갈 때 속도를 살짝 보정한 뒤 점진적 가속
    const tierOffset = (requiredTiers - 1) * 28;
    slideSpeed = 230 + Math.min(230, (tNum - 1) * 22 - tierOffset);
    resetShotToRail();
    updateTopHud();
  };

  const resetShotToRail = () => {
    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const { railY } = getLayoutMetrics(w, h);
    currentShotType = pickNextShotType();
    shotState = 'SLIDING';
    shotY = railY;
    if (Math.random() < 0.5) {
      shotX = 34;
      shotDir = 1;
    } else {
      shotX = w - 34;
      shotDir = -1;
    }
  };

  const updateTopHud = () => {
    if (cupsBadge) {
      cupsBadge.innerText = `🍻 ${shotsStackedTotal} SHOTS`;
    }
    if (tablePill) {
      const placedTotal = mugs.reduce((acc, m) => acc + m.shots.length, 0);
      const goalTotal = MUG_COUNT * requiredTiers;
      const tierText = english ? `${requiredTiers}-TIER` : `${requiredTiers}단 타워`;

      if (isVipTable) {
        tablePill.innerText = `👑 VIP #${tableNum} · ${tierText} (${placedTotal}/${goalTotal})`;
        tablePill.style.color = '#ffeb3b';
      } else {
        tablePill.innerText = `TABLE #${tableNum} · ${tierText} (${placedTotal}/${goalTotal})`;
        tablePill.style.color = '#00f3ff';
      }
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
    el.style.fontSize = '1.0rem';
    el.style.whiteSpace = 'nowrap';
    el.innerText = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 620);
  };

  const spawnBeerSplashes = (cx, cy, color, count = 16) => {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 135 + Math.random() * 235;
      splashes.push({
        x: cx + (Math.random() - 0.5) * 16,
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
  // 6. 게임 오버 & 다단 도미노 연쇄 폭발 연출
  // ==========================================
  const triggerDominoGameOver = (reasonKo, reasonEn, crashX, crashY) => {
    isGameOverTransition = true;
    playSfx('gameover');
    if (navigator.vibrate) navigator.vibrate([90, 40, 150]);
    engine.triggerShake();

    spawnBeerSplashes(crashX, crashY, '#ff0055', 24);

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(5, 7, 15, 0.94); border: 2.5px solid #ff0055;
      border-radius: 18px; padding: 16px 24px; text-align: center; z-index: 80;
      box-shadow: 0 0 30px rgba(255, 0, 85, 0.65); white-space: nowrap;
    `;
    banner.innerHTML = `
      <div style="font-size:0.76rem; font-family:monospace; font-weight:900; color:#ff0055; margin-bottom:4px;">
        ${english ? reasonEn : reasonKo}
      </div>
      <div style="font-size:1.45rem; font-weight:900; color:#ffeb3b;">
        🍻 ${shotsStackedTotal} ${english ? 'SHOTS STACKED!' : '잔 폭탄주 적층!'}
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

  const triggerDominoChainSequence = () => {
    isDominoAnimating = true;
    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const { mugW, gap, startX, mugTopY } = getLayoutMetrics(w, h);

    // 4개의 맥주잔에 쌓인 다단 샷잔들이 0 -> 1 -> 2 -> 3 순서대로 퐁당!
    mugs.forEach((m, idx) => {
      dominoTimers.push(setTimeout(() => {
        if (isStageEnded) return;
        m.submerged = true;
        m.bumpY = 9 + requiredTiers * 2;
        m.foamSurge = 1.0 + requiredTiers * 0.25;

        // 마지막에 올라간 샷잔 색깔로 맥주칵테일 색 변환
        const topShot = m.shots[m.shots.length - 1];
        m.mixedColor = topShot ? topShot.type.tint : '#facc15';

        playSfx('dominoSplash', idx);
        if (navigator.vibrate) navigator.vibrate(24);

        const mugCenterX = startX + idx * (mugW + gap) + mugW / 2;
        spawnBeerSplashes(mugCenterX, mugTopY + 8, m.mixedColor, 14 + requiredTiers * 4);
      }, idx * 95));
    });

    // 연쇄 폭발 완료 후 보너스 지급 & 다음 테이블 세팅
    dominoTimers.push(setTimeout(() => {
      if (isStageEnded) return;
      const vipMult = isVipTable ? 2 : 1;
      const clearBonus = Math.round((350 * requiredTiers + tableNum * 65) * vipMult * scoreMult);
      engine.totalScore += clearBonus;
      engine.updateHud('∞', combo, true);

      const bannerMsg = english
        ? `🌪️ ${requiredTiers}-TIER DOMINO! +${clearBonus}`
        : `🌪️ ${requiredTiers}단 무지개 도미노! +${clearBonus}`;
      spawnFloatMsg(w / 2, mugTopY - 46, bannerMsg, isVipTable ? '#00f3ff' : '#ffeb3b');

      dominoTimers.push(setTimeout(() => {
        if (!isStageEnded && !isGameOverTransition) {
          setupTable(tableNum + 1);
        }
      }, 380));
    }, 430));
  };

  // ==========================================
  // 7. 원터치 다단 샷잔 투하 로직
  // ==========================================
  const dropShotGlass = () => {
    if (!isGameActive || isStageEnded || isGameOverTransition || isDominoAnimating) return;
    if (shotState !== 'SLIDING') return;

    shotState = 'DROPPING';
  };

  arena.onpointerdown = (e) => {
    e.preventDefault();
    dropShotGlass();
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

    const { mugW, mugH, gap, startX, mugTopY, railY } = getLayoutMetrics(w, h);

    // 1) 맥주잔 바운스 & 거품 복원
    mugs.forEach(m => {
      if (m.bumpY > 0) m.bumpY = Math.max(0, m.bumpY - dt * 36);
      if (m.foamSurge > 0) m.foamSurge = Math.max(0, m.foamSurge - dt * 2.2);
    });

    // 2) 샷잔 좌우 이동 / 수직 낙하 물리
    if (isGameActive && !isGameOverTransition && !isDominoAnimating) {
      if (shotState === 'SLIDING') {
        shotX += shotDir * slideSpeed * dt;
        const minX = startX + 12;
        const maxX = startX + MUG_COUNT * mugW + (MUG_COUNT - 1) * gap - 12;
        if (shotX <= minX) {
          shotX = minX;
          shotDir = 1;
        } else if (shotX >= maxX) {
          shotX = maxX;
          shotDir = -1;
        }
      } else if (shotState === 'DROPPING') {
        shotY += 1750 * dt;

        // 현재 shotX 아래에 있는 맥주잔 탐색
        let landedMug = null;
        let minCenterDist = Infinity;
        mugs.forEach(m => {
          const mCenterX = startX + m.idx * (mugW + gap) + mugW / 2;
          const dist = Math.abs(shotX - mCenterX);
          if (dist <= mugW * 0.46 && dist < minCenterDist) {
            minCenterDist = dist;
            landedMug = m;
          }
        });

        // 목표 충돌 높이 계산 (기존 층수 반영)
        const existingCount = landedMug ? landedMug.shots.length : 0;
        const targetY = landedMug
          ? (mugTopY - 13 - existingCount * SHOT_HEIGHT)
          : (mugTopY + 8);

        if (shotY >= targetY) {
          if (landedMug && landedMug.shots.length < requiredTiers) {
            // 다단 적층 성공!
            const mCenterX = startX + landedMug.idx * (mugW + gap) + mugW / 2;
            const prevOffset = landedMug.shots.length > 0
              ? landedMug.shots[landedMug.shots.length - 1].offsetX
              : 0;
            const targetCenterX = mCenterX + prevOffset;
            const offset = shotX - targetCenterX;
            const isPerfect = Math.abs(offset) <= 10;

            landedMug.shots.push({
              type: currentShotType,
              offsetX: prevOffset + offset * 0.35
            });
            landedMug.bumpY = 6;

            combo++;
            shotsStackedTotal++;
            playSfx('rim', combo);
            if (navigator.vibrate) navigator.vibrate(isPerfect ? 26 : 16);

            const vipMult = isVipTable ? 2 : 1;
            const tierBonus = (landedMug.shots.length - 1) * 35;
            const rawGain = ((isPerfect ? 170 : 115) + tierBonus + Math.min(200, combo * 12)) * vipMult;
            const gain = Math.round(rawGain * scoreMult);
            engine.totalScore += gain;
            engine.updateHud('∞', combo, combo > 1 && combo % 4 === 0);
            updateTopHud();

            const drinkName = english ? currentShotType.en : currentShotType.ko;
            const label = isPerfect
              ? `⚡ ${drinkName} PERFECT! +${gain}`
              : `${drinkName} +${gain}`;
            spawnFloatMsg(mCenterX, targetY - 24, label, isPerfect ? '#00f3ff' : '#4ade80');

            // 4잔 모두 목표 단수(requiredTiers)까지 찼는지 확인!
            const allCompleted = mugs.every(m => m.shots.length >= requiredTiers);
            if (allCompleted) {
              shotState = 'SLIDING';
              shotY = railY;
              triggerDominoChainSequence();
            } else {
              resetShotToRail();
            }
          } else {
            // 실패: 이미 목표 단수가 꽉 찬 잔에 투하 OR 허공 추락!
            const isFullTower = Boolean(landedMug && landedMug.shots.length >= requiredTiers);

            if (shieldCharges > 0) {
              const targetMug = mugs.find(m => m.shots.length < requiredTiers);
              if (targetMug) {
                shieldCharges--;
                const sBadge = document.getElementById('s4-shield-badge');
                if (sBadge) sBadge.innerText = '';

                const prevOffset = targetMug.shots.length > 0
                  ? targetMug.shots[targetMug.shots.length - 1].offsetX
                  : 0;
                targetMug.shots.push({
                  type: currentShotType,
                  offsetX: prevOffset
                });
                targetMug.bumpY = 8;
                combo++;
                shotsStackedTotal++;
                playSfx('dominoSplash', 3);
                if (navigator.vibrate) navigator.vibrate([30, 20, 50]);

                const mCenterX = startX + targetMug.idx * (mugW + gap) + mugW / 2;
                spawnFloatMsg(mCenterX, mugTopY - 36, english ? '🐌 SNAIL SHIELD SAVED!' : '🐌 달팽이 방패 보정!', '#00ff66');
                updateTopHud();

                if (mugs.every(m => m.shots.length >= requiredTiers)) {
                  shotState = 'SLIDING';
                  shotY = railY;
                  triggerDominoChainSequence();
                } else {
                  resetShotToRail();
                }
              }
            } else {
              const failKo = isFullTower
                ? `이미 ${requiredTiers}단 완성된 잔입니다!`
                : '맥주잔을 빗나가 깨졌습니다!';
              const failEn = isFullTower
                ? `MUG ALREADY AT ${requiredTiers} TIERS!`
                : 'MISSED THE BEER MUG!';
              triggerDominoGameOver(failKo, failEn, shotX, targetY);
            }
          }
        }
      }
    }

    // ==========================================
    // 캔버스 그리기 시작
    // ==========================================
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // A) 상단 이동 레일 선
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(startX, railY);
    ctx.lineTo(startX + MUG_COUNT * mugW + (MUG_COUNT - 1) * gap, railY);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // B) 수직 점선 조준 가이드라인
    if (!isGameOverTransition && !isDominoAnimating && shotState === 'SLIDING') {
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([4, 6]);
      ctx.moveTo(shotX, shotY + 18);
      ctx.lineTo(shotX, mugTopY - 12);
      ctx.strokeStyle = 'rgba(0, 243, 255, 0.38)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // C) 하단 네온 바 테이블 받침대
    const tableY = mugTopY + mugH + 4;
    ctx.save();
    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(10, tableY, w - 20, 14);
    ctx.strokeStyle = isVipTable ? '#00f3ff' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.strokeRect(10, tableY, w - 20, 14);
    ctx.restore();

    // D) 샷잔 그리기 헬퍼 (주종별 컬러 반영)
    const drawShotGlass = (cx, cy, shotType, tilt = 0, submerged = false, showLabel = false) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      if (submerged) ctx.globalAlpha = 0.78;

      const sw = 28;
      const sh = 26;

      // 유리잔 외곽
      ctx.beginPath();
      ctx.moveTo(-sw / 2, -sh / 2);
      ctx.lineTo(sw / 2, -sh / 2);
      ctx.lineTo(sw * 0.38, sh / 2);
      ctx.lineTo(-sw * 0.38, sh / 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.fill();
      ctx.strokeStyle = shotType.rim;
      ctx.lineWidth = 2;
      ctx.stroke();

      // 음료 액체 (콜라/복분자/석류/소주/꿀/복숭아)
      ctx.beginPath();
      ctx.moveTo(-sw * 0.43, -sh * 0.15);
      ctx.lineTo(sw * 0.43, -sh * 0.15);
      ctx.lineTo(sw * 0.35, sh * 0.44);
      ctx.lineTo(-sw * 0.35, sh * 0.44);
      ctx.closePath();
      ctx.fillStyle = shotType.liquid;
      ctx.fill();

      // 레일 위에서 현재 주종 이름 태그 표시
      if (showLabel) {
        const tagText = english ? shotType.en : shotType.ko;
        ctx.font = '900 11px "Noto Sans KR", sans-serif';
        const textW = ctx.measureText(tagText).width + 12;
        ctx.fillStyle = 'rgba(5, 7, 15, 0.88)';
        ctx.beginPath();
        ctx.roundRect(-textW / 2, -sh / 2 - 20, textW, 16, 6);
        ctx.fill();
        ctx.strokeStyle = shotType.rim;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagText, 0, -sh / 2 - 12);
      }

      ctx.restore();
    };

    // E) 4개의 맥주잔 & 다단 샷잔 타워 렌더링
    mugs.forEach(m => {
      const mx = startX + m.idx * (mugW + gap);
      const my = mugTopY + m.bumpY;
      const mCenterX = mx + mugW / 2;
      const isFull = m.shots.length >= requiredTiers;

      ctx.save();
      // 맥주잔 손잡이
      ctx.beginPath();
      ctx.roundRect(mx + mugW - 3, my + mugH * 0.24, 11, mugH * 0.48, [0, 8, 8, 0]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 맥주잔 몸통
      ctx.beginPath();
      ctx.roundRect(mx, my, mugW, mugH, [2, 2, 12, 12]);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();

      ctx.save();
      ctx.clip();

      // 맥주 액체 (도미노 빠진 후에는 섞인 주종 컬러로 그라데이션!)
      const beerLevel = m.submerged ? 0.90 : 0.72;
      const beerH = mugH * beerLevel;
      const beerY = my + mugH - beerH;

      const grad = ctx.createLinearGradient(0, beerY, 0, my + mugH);
      if (m.submerged) {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.45, m.mixedColor);
        grad.addColorStop(1, '#1e1b4b');
      } else {
        grad.addColorStop(0, '#fde047');
        grad.addColorStop(1, '#d97706');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(mx, beerY, mugW, beerH);

      // 하얀 맥주 거품 헤드
      const foamH = 11 + m.foamSurge * 12;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(mx, beerY - 4, mugW, foamH);

      // 도미노로 빠진 샷잔들은 맥주잔 내부 하단에 표시
      if (m.submerged) {
        m.shots.forEach((s, sIdx) => {
          drawShotGlass(
            mCenterX + (sIdx - 0.5) * 8,
            my + mugH - 16 - sIdx * 10,
            s.type,
            0.25 * (sIdx % 2 === 0 ? 1 : -1),
            true,
            false
          );
        });
      }
      ctx.restore();

      // 맥주잔 외곽 테두리
      ctx.beginPath();
      ctx.roundRect(mx, my, mugW, mugH, [2, 2, 12, 12]);
      ctx.strokeStyle = isFull
        ? (m.submerged ? '#00f3ff' : '#4ade80')
        : (isVipTable ? '#ffeb3b' : 'rgba(255, 255, 255, 0.85)');
      ctx.lineWidth = isFull ? 3 : 2.5;
      ctx.stroke();

      // 테두리 위에 1단 -> 2단 -> 3단으로 쌓인 샷잔 타워 렌더링
      if (!m.submerged) {
        m.shots.forEach((s, tierIdx) => {
          const stackY = my - 13 - tierIdx * SHOT_HEIGHT;
          drawShotGlass(mCenterX + s.offsetX, stackY, s.type, s.offsetX * 0.02, false, false);
        });
      }

      // 하단 테이블 바 위에 각 잔의 적층 진행도 점(● ○) 표시
      const dotSpacing = 12;
      const dotsStartX = mCenterX - ((requiredTiers - 1) * dotSpacing) / 2;
      for (let t = 0; t < requiredTiers; t++) {
        const filled = t < m.shots.length;
        ctx.beginPath();
        ctx.arc(dotsStartX + t * dotSpacing, tableY + 7, 3.5, 0, TWO_PI);
        ctx.fillStyle = filled ? '#4ade80' : 'rgba(255, 255, 255, 0.25)';
        ctx.fill();
      }

      ctx.restore();
    });

    // F) 상단 레일에서 이동하거나 낙하 중인 현재 샷잔
    if (!isGameOverTransition && !isDominoAnimating) {
      drawShotGlass(shotX, shotY, currentShotType, 0, false, shotState === 'SLIDING');
    }

    // G) 무지개 거품 물방울 스플래시 파티클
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
  // 9. 4.6초 오프닝 컷신 실행
  // ==========================================
  const beginGameplay = () => {
    if (isGameActive || isStageEnded) return;
    isGameActive = true;
    cutsceneTimers.forEach(t => clearTimeout(t));
    const cs = document.getElementById('s4-cutscene');
    if (cs) cs.remove();

    playSfx('rim', 3);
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
    }, 2200));

    cutsceneTimers.push(setTimeout(() => {
      beginGameplay();
    }, 4600));
  } else {
    beginGameplay();
  }
});