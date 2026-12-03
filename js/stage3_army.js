GameEngine.registerStage(3, {
  badge: "STAGE 3 · ARMY & PX (James의 비밀 PX 무한 타워)",
  title: "PX Supply Stack: Build the Ultimate Ration Tower!",
  titleKo: "James의 비밀 PX 창고: 떨어질 때까지 무한 쌓기!",
  descEn: "No time limit! James (PX Commander) unlocked the secret PX vault!\nTap anywhere to drop sliding PX supply boxes (🐌🍗🍓) cleanly onto the stack. One complete miss ends the run—chain 3+ PERFECTs to widen your box!",
  descKo: "시간 제한 없음! James(PX Commander)가 비밀 PX 창고를 개방했습니다!\n좌우로 움직이는 PX 보급 박스를 터치해 한 번도 떨어뜨리지 않고 최대한 높이 쌓으세요! 3연속 PERFECT 달성 시 좁아진 박스가 다시 넓어집니다!",
  ruleEn: "No Time Limit · One Miss = Game Over · 3+ PERFECTs Widen Box!",
  ruleKo: "시간 제한 없음 · 한 번이라도 떨어지면 종료 · 3연속 PERFECT 시 박스 확장!",
  hint: "No timer! Keep stacking until a box drops! Chain PERFECTs!"
}, (engine) => {
  if (window._stage3Cleanup) window._stage3Cleanup();
  engine.clearLoops();

  const area = document.getElementById('play-area');
  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';
  const english = isEn();

  const SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
  const playSfx = (type, streak = 0) => {
    try {
      const ctx = window._sharedAudioCtx || new (window.AudioContext || window.webkitAudioContext)();
      window._sharedAudioCtx = ctx;
      if (ctx.state === 'suspended') ctx.resume();

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'perfect') {
        const freq = SCALE[streak % SCALE.length];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.11);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'slice') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.09);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'vault') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(540, now + 0.4);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.start(now);
        osc.stop(now + 0.42);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      }
    } catch (e) {}
  };

  const savedBuffs = JSON.parse(localStorage.getItem('khunters_buffs') || '[]');
  let shieldCharges = 0;
  savedBuffs.forEach(b => {
    if (b.id === 'code_PX26') shieldCharges = 1;
  });

  const PX_CRATES = [
    { icon: '🐌', ko: '달팽이크림', en: 'SNAIL CREAM', bg: 'linear-gradient(90deg, #065f46, #047857)', border: '#34d399' },
    { icon: '🍗', ko: '슈넬치킨',   en: 'SCHNELL CHKN', bg: 'linear-gradient(90deg, #92400e, #b45309)', border: '#fbbf24' },
    { icon: '🍓', ko: '딸기몽쉘',   en: 'BERRY PIE',    bg: 'linear-gradient(90deg, #9f1239, #be123c)', border: '#fb7185' },
    { icon: '🌶️', ko: '전설의맛다시', en: 'MATDASI',    bg: 'linear-gradient(90deg, #991b1b, #b91c1c)', border: '#f87171' },
    { icon: '🎁', ko: 'James특급보급', en: 'JAMES VIP',  bg: 'linear-gradient(90deg, #581c87, #7e22ce)', border: '#00f3ff' }
  ];

  let combo = 0;
  let perfectStreak = 0;
  let currentFloor = 0;
  let isGameActive = false;
  let isStageEnded = false;
  let isGameOverTransition = false;

  let arenaW = 360;
  let arenaH = 440;
  const BLOCK_H = 34;
  let initialWidth = 180;
  let stack = [];
  let mover = null;

  let rafId = null;
  let cutsceneTimers = [];

  const handleKeyDown = (e) => {
    if (!isGameActive || isStageEnded || isGameOverTransition) return;
    if (e.code === 'Space' || e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault();
      dropCurrentBlock();
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  window._stage3Cleanup = () => {
    isStageEnded = true;
    window.removeEventListener('keydown', handleKeyDown);
    if (rafId) cancelAnimationFrame(rafId);
    cutsceneTimers.forEach(t => clearTimeout(t));
  };

  engine.updateHud('∞', combo);

  area.innerHTML = `
    <style>
      @keyframes csProgress3 {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      @keyframes vaultDoorLeft {
        0% { transform: translateX(0); }
        100% { transform: translateX(-82px) rotate(-6deg); opacity: 0.35; }
      }
      @keyframes vaultDoorRight {
        0% { transform: translateX(0); }
        100% { transform: translateX(82px) rotate(6deg); opacity: 0.35; }
      }
      @keyframes crateLaunch1 { 0% { transform: translate(0, 15px) scale(0.4); opacity:0; } 25% { opacity:1; } 100% { transform: translate(-95px, -95px) rotate(-20deg) scale(1.25); opacity:0.95; } }
      @keyframes crateLaunch2 { 0% { transform: translate(0, 15px) scale(0.4); opacity:0; } 25% { opacity:1; } 100% { transform: translate(0px, -110px) scale(1.3); opacity:0.95; } }
      @keyframes crateLaunch3 { 0% { transform: translate(0, 15px) scale(0.4); opacity:0; } 25% { opacity:1; } 100% { transform: translate(95px, -95px) rotate(20deg) scale(1.25); opacity:0.95; } }

      @keyframes sliceFallLeft {
        0% { transform: translateY(0) rotate(0deg); opacity: 1; }
        100% { transform: translate(-45px, 160px) rotate(-45deg); opacity: 0; }
      }
      @keyframes sliceFallRight {
        0% { transform: translateY(0) rotate(0deg); opacity: 1; }
        100% { transform: translate(45px, 160px) rotate(45deg); opacity: 0; }
      }
      @keyframes perfectFlash {
        0% { box-shadow: 0 0 0 0 rgba(0, 243, 255, 0.9); filter: brightness(1.8); }
        100% { box-shadow: 0 0 28px 14px rgba(0, 243, 255, 0); filter: brightness(1); }
      }
      .slice-left { animation: sliceFallLeft 0.48s ease-in forwards; }
      .slice-right { animation: sliceFallRight 0.48s ease-in forwards; }
      .perfect-snap { animation: perfectFlash 0.35s ease-out; }
    </style>

    <!-- [오프닝 컷신] 총 4.6초: 1장면(2.2초) -> 2장면(2.4초) -->
    <div id="s3-cutscene" style="
      position: absolute; inset: 0; z-index: 140;
      background: radial-gradient(circle at 50% 45%, #064e3b 0%, #05070c 82%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; text-align: center; cursor: pointer;
    ">
      <div style="position:relative; width:100%; max-width:320px; min-height:250px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        
        <!-- SCENE 1 (0.0s ~ 2.2s): James PX Commander 복지 전략 발동 -->
        <div id="s3-cs-beat1" style="display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#ffeb3b; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(255,235,59,0.5); margin-bottom:14px;">
            ${english ? '🪖 SCENE 1/2 · James (PX Commander)' : '🪖 장면 1/2 · James (PX Commander)'}
          </div>
          ${window.renderExecAvatar('james', 88)}
          <div style="background:rgba(15, 23, 42, 0.9); border:1.5px solid #34d399; border-radius:14px; padding:12px 16px; font-size:0.92rem; font-weight:900; color:#fff; line-height:1.45; word-break:keep-all;">
            ${english
              ? '"Employee welfare is on me!<br><span style="color:#ffeb3b;">Opening the Secret PX Vault!</span>"'
              : '"한약으로 회복 완료! 이제 복지 차례다!<br><span style="color:#ffeb3b;">지금 비밀 PX 창고를 개방한다!</span>"'}
          </div>
        </div>

        <!-- SCENE 2 (2.2s ~ 4.6s): 비밀 금고 개방 & 보급품 등장 -->
        <div id="s3-cs-beat2" class="hidden" style="position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%;">
          <div style="position:absolute; font-size:2.5rem; animation: crateLaunch1 2.0s ease-out forwards;">🐌</div>
          <div style="position:absolute; font-size:2.7rem; animation: crateLaunch2 2.0s ease-out forwards;">🍗</div>
          <div style="position:absolute; font-size:2.5rem; animation: crateLaunch3 2.0s ease-out forwards;">🍓</div>

          <div style="font-size:0.78rem; font-weight:900; color:#34d399; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(52,211,153,0.5); margin-bottom:14px;">
            ${english ? '🔓 SCENE 2/2 · SECRET PX UNLOCKED!' : '🔓 장면 2/2 · 비밀 PX 창고 개방!'}
          </div>

          <div style="display:flex; gap:8px; align-items:center; justify-content:center;">
            <div style="width:62px; height:88px; background:#1e293b; border:3px solid #fbbf24; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.9rem; animation: vaultDoorLeft 0.8s ease-out forwards;">🔐</div>
            <div style="font-size:3.2rem; filter:drop-shadow(0 0 22px #ffeb3b);">✨</div>
            <div style="width:62px; height:88px; background:#1e293b; border:3px solid #fbbf24; border-radius:10px; display:flex; align-items:center; justify-content:center; font-size:1.9rem; animation: vaultDoorRight 0.8s ease-out forwards;">🔐</div>
          </div>

          <div style="margin-top:16px; background:#ff0055; color:#fff; font-size:0.9rem; font-weight:900; padding:8px 16px; border-radius:14px; box-shadow:0 0 22px rgba(255,0,85,0.7); line-height:1.35; word-break:keep-all;">
            ${english
              ? '🚨 ENDLESS PX STACK!<br>STACK HIGH UNTIL YOU DROP!'
              : '🚨 달팽이크림·슈넬치킨 출격!<br>떨어뜨리지 말고 높이 쌓아라!'}
          </div>
        </div>
      </div>

      <!-- 하단 진행 게이지 & 스킵 안내 -->
      <div style="position:absolute; bottom:18px; width:82%; max-width:300px;">
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.15); border-radius:999px; overflow:hidden; margin-bottom:8px;">
          <div style="height:100%; background:#34d399; animation: csProgress3 4.6s linear forwards;"></div>
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1; font-weight:700;">
          ${english ? 'TAP ANYWHERE TO SKIP ⏭' : '화면을 터치하면 바로 시작 ⏭'}
        </div>
      </div>
    </div>

    <!-- 상단 상태바 -->
    <div style="position:absolute; top:0; left:0; width:100%; height:36px; z-index:30; background:#05070e; border-bottom:1px solid rgba(0,243,255,0.25); padding:0 12px; display:flex; align-items:center; justify-content:space-between;">
      <span id="s3-floor-badge" style="font-size:0.8rem; font-weight:900; color:#34d399;">
        🏗️ 0 FLOOR
      </span>
      <span id="s3-streak-pill" style="font-size:0.72rem; font-weight:900; color:#ffeb3b;">
        ${english ? 'SURVIVAL · DON’T MISS!' : '서바이벌 · 떨어지면 종료!'}
      </span>
      <span id="s3-shield-badge" style="font-size:0.7rem; font-weight:900; color:#00ff66;">
        ${shieldCharges > 0 ? '🐌방패(1회)' : ''}
      </span>
    </div>

    <!-- 메인 타워 스택 스테이지 -->
    <div id="s3-arena" style="
      position: absolute; top: 36px; bottom: 0; left: 0; right: 0;
      background: linear-gradient(180deg, #060918 0%, #0f172a 55%, #064e3b 100%);
      overflow: hidden; touch-action: none; cursor: pointer;
    ">
      <div style="position:absolute; inset:0; background-image: linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px); background-size: 32px 32px; pointer-events:none;"></div>

      <div id="s3-tower-world" style="position:absolute; left:0; right:0; bottom:0; height:100%; transition: transform 0.18s cubic-bezier(0.2, 0.9, 0.3, 1);"></div>
      <div id="s3-fx-layer" style="position:absolute; inset:0; pointer-events:none; z-index:45;"></div>

      <div style="position:absolute; bottom:10px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.65); border:1px solid rgba(255,255,255,0.2); padding:4px 14px; border-radius:999px; font-size:0.72rem; font-weight:900; color:#cbd5e1; white-space:nowrap; pointer-events:none; z-index:40;">
        👆 ${english ? 'TAP ANYWHERE TO STACK' : '화면 아무 곳이나 터치해 투하!'}
      </div>
    </div>
  `;

  const arena = document.getElementById('s3-arena');
  const towerWorld = document.getElementById('s3-tower-world');
  const fxLayer = document.getElementById('s3-fx-layer');
  const floorBadge = document.getElementById('s3-floor-badge');
  const streakPill = document.getElementById('s3-streak-pill');

  const initTower = () => {
    arenaW = arena.clientWidth || 360;
    arenaH = arena.clientHeight || 440;
    initialWidth = Math.min(194, Math.round(arenaW * 0.52));

    currentFloor = 0;
    perfectStreak = 0;
    stack = [{
      x: (arenaW - initialWidth) / 2,
      width: initialWidth,
      floor: 0,
      crate: { icon: '🏛️', ko: 'PX 보급 베이스', en: 'PX BASE', bg: 'linear-gradient(90deg, #1e293b, #334155)', border: '#94a3b8' }
    }];

    updateFloorUi();
    spawnNextMover();
    renderTower();
  };

  const spawnNextMover = () => {
    const topBlock = stack[stack.length - 1];
    const nextFloor = topBlock.floor + 1;
    const crate = PX_CRATES[(nextFloor - 1) % PX_CRATES.length];
    const fromLeft = (nextFloor % 2 === 1);
    const baseSpeed = 3.2 + Math.min(6.2, nextFloor * 0.22);

    mover = {
      x: fromLeft ? 0 : (arenaW - topBlock.width),
      width: topBlock.width,
      dir: fromLeft ? 1 : -1,
      speed: baseSpeed,
      floor: nextFloor,
      crate
    };
  };

  const updateFloorUi = () => {
    if (floorBadge) floorBadge.innerText = `🏗️ ${currentFloor} FLOOR`;
    if (streakPill) {
      if (perfectStreak >= 3) {
        streakPill.innerText = english ? `🔥 ${perfectStreak} PERFECT! EXPAND!` : `🔥 ${perfectStreak}연속 PERFECT! 박스 확장!`;
        streakPill.style.color = '#00f3ff';
      } else if (perfectStreak > 0) {
        streakPill.innerText = `⚡ ${perfectStreak} PERFECT!`;
        streakPill.style.color = '#ffeb3b';
      } else {
        streakPill.innerText = english ? 'SURVIVAL · DON’T MISS!' : '서바이벌 · 떨어지면 종료!';
        streakPill.style.color = '#ffeb3b';
      }
    }
  };

  const renderTower = (snapLast = false) => {
    if (!towerWorld) return;
    const baseBottom = 42;
    const cameraOffset = Math.max(0, (stack.length - 6) * BLOCK_H);
    towerWorld.style.transform = `translateY(${cameraOffset}px)`;

    const visibleStack = stack.slice(-15);
    let html = visibleStack.map((b, idx) => {
      const isTop = (idx === visibleStack.length - 1);
      const bottomPx = baseBottom + b.floor * BLOCK_H;
      const snapClass = (isTop && snapLast) ? 'perfect-snap' : '';
      return `
        <div class="${snapClass}" style="
          position: absolute;
          left: ${b.x}px; bottom: ${bottomPx}px;
          width: ${b.width}px; height: ${BLOCK_H - 2}px;
          background: ${b.crate.bg};
          border: 2px solid ${b.crate.border};
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center; gap: 5px;
          box-shadow: 0 4px 10px rgba(0,0,0,0.5);
          overflow: hidden; white-space: nowrap;
        ">
          <span style="font-size:1.15rem; line-height:1;">${b.crate.icon}</span>
          ${b.width >= 68 ? `<span style="font-size:0.68rem; font-weight:900; color:#fff;">${b.floor === 0 ? 'PX BASE' : `${b.floor}F`}</span>` : ''}
        </div>
      `;
    }).join('');

    if (mover && !isGameOverTransition) {
      const moverBottom = baseBottom + mover.floor * BLOCK_H;
      html += `
        <div id="s3-active-mover" style="
          position: absolute;
          left: ${mover.x}px; bottom: ${moverBottom}px;
          width: ${mover.width}px; height: ${BLOCK_H - 2}px;
          background: ${mover.crate.bg};
          border: 2.5px solid #ffffff;
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center; gap: 5px;
          box-shadow: 0 0 18px rgba(255, 255, 255, 0.45);
          overflow: hidden; white-space: nowrap;
        ">
          <span style="font-size:1.2rem; line-height:1;">${mover.crate.icon}</span>
          ${mover.width >= 78 ? `<span style="font-size:0.68rem; font-weight:900; color:#ffeb3b;">${english ? mover.crate.en : mover.crate.ko}</span>` : ''}
        </div>
      `;
    }

    towerWorld.innerHTML = html;
  };

  const spawnSlicePiece = (x, width, floor, crate, side) => {
    const cameraOffset = Math.max(0, (stack.length - 6) * BLOCK_H);
    const screenBottom = 42 + floor * BLOCK_H - cameraOffset;

    const piece = document.createElement('div');
    piece.className = side === 'LEFT' ? 'slice-left' : 'slice-right';
    piece.style.cssText = `
      position: absolute;
      left: ${x}px; bottom: ${screenBottom}px;
      width: ${width}px; height: ${BLOCK_H - 2}px;
      background: ${crate.bg}; border: 2px solid #ff0055;
      border-radius: 6px; opacity: 0.9;
    `;
    fxLayer.appendChild(piece);
    setTimeout(() => piece.remove(), 500);
  };

  const spawnFloatMsg = (centerX, floor, text, color) => {
    const cameraOffset = Math.max(0, (stack.length - 6) * BLOCK_H);
    const screenBottom = 42 + floor * BLOCK_H - cameraOffset + 24;

    const el = document.createElement('div');
    el.className = 'float-score';
    el.style.left = centerX + 'px';
    el.style.bottom = screenBottom + 'px';
    el.style.transform = 'translateX(-50%)';
    el.style.color = color;
    el.style.fontSize = '0.96rem';
    el.innerText = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 600);
  };

  const triggerTowerFallGameOver = (missedMover, side) => {
    isGameOverTransition = true;
    playSfx('gameover');
    if (navigator.vibrate) navigator.vibrate([80, 40, 140]);
    engine.triggerShake();

    spawnSlicePiece(missedMover.x, missedMover.width, missedMover.floor, missedMover.crate, side);
    mover = null;
    renderTower(false);

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: absolute; top: 45%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(5, 7, 15, 0.92); border: 2.5px solid #ff0055;
      border-radius: 18px; padding: 16px 24px; text-align: center; z-index: 80;
      box-shadow: 0 0 30px rgba(255, 0, 85, 0.6); white-space: nowrap;
    `;
    banner.innerHTML = `
      <div style="font-size:0.75rem; font-family:monospace; font-weight:900; color:#ff0055; margin-bottom:4px;">
        ${english ? 'BOX DROPPED!' : '보급 박스 추락!'}
      </div>
      <div style="font-size:1.45rem; font-weight:900; color:#ffeb3b;">
        🏗️ ${currentFloor} ${english ? 'FLOORS RECORD!' : '층 기록 달성!'}
      </div>
    `;
    fxLayer.appendChild(banner);

    setTimeout(() => {
      if (!isStageEnded) {
        window._stage3Cleanup();
        engine.nextStageOrEnd();
      }
    }, 1050);
  };

  const dropCurrentBlock = () => {
    if (!isGameActive || isStageEnded || isGameOverTransition || !mover) return;

    const prev = stack[stack.length - 1];
    const delta = mover.x - prev.x;
    const absDelta = Math.abs(delta);
    const PERFECT_TOLERANCE = 11;

    if (absDelta >= prev.width) {
      if (shieldCharges > 0) {
        shieldCharges--;
        const sBadge = document.getElementById('s3-shield-badge');
        if (sBadge) sBadge.innerText = '';
        mover.x = prev.x;
        playSfx('perfect', 5);
        if (navigator.vibrate) navigator.vibrate([30, 20, 50]);
        spawnFloatMsg(prev.x + prev.width / 2, mover.floor, english ? '🐌 SNAIL SHIELD SAVED!' : '🐌 달팽이 방패 부활!', '#00ff66');
      } else {
        triggerTowerFallGameOver(mover, delta < 0 ? 'LEFT' : 'RIGHT');
        return;
      }
    }

    const finalDelta = mover.x - prev.x;
    const finalAbsDelta = Math.abs(finalDelta);

    if (finalAbsDelta <= PERFECT_TOLERANCE) {
      combo++;
      perfectStreak++;
      currentFloor = mover.floor;

      playSfx('perfect', perfectStreak);
      if (navigator.vibrate) navigator.vibrate(22);

      let newX = prev.x;
      let newWidth = prev.width;
      let expanded = false;
      if (perfectStreak >= 3 && newWidth < initialWidth) {
        const grow = Math.min(16, initialWidth - newWidth);
        newWidth += grow;
        newX = Math.max(10, Math.min(arenaW - newWidth - 10, newX - grow / 2));
        expanded = true;
      }

      stack.push({
        x: newX,
        width: newWidth,
        floor: currentFloor,
        crate: mover.crate
      });

      const gain = 150 + Math.min(250, perfectStreak * 30) + currentFloor * 12;
      engine.totalScore += gain;
      engine.updateHud('∞', combo, perfectStreak > 1);

      const label = expanded
        ? (english ? `⚡ PERFECT + EXPAND! +${gain}` : `⚡ 퍼펙트 + 박스 확장! +${gain}`)
        : (english ? `⚡ PERFECT! +${gain}` : `⚡ 퍼펙트! +${gain}`);
      spawnFloatMsg(newX + newWidth / 2, currentFloor, label, '#00f3ff');

      updateFloorUi();
      spawnNextMover();
      renderTower(true);
      return;
    }

    combo++;
    perfectStreak = 0;
    currentFloor = mover.floor;

    playSfx('slice');
    if (navigator.vibrate) navigator.vibrate(15);

    const overlapWidth = prev.width - finalAbsDelta;
    const overlapX = finalDelta > 0 ? mover.x : prev.x;

    if (finalDelta < 0) {
      spawnSlicePiece(mover.x, finalAbsDelta, currentFloor, mover.crate, 'LEFT');
    } else {
      spawnSlicePiece(prev.x + prev.width, finalAbsDelta, currentFloor, mover.crate, 'RIGHT');
    }

    stack.push({
      x: overlapX,
      width: overlapWidth,
      floor: currentFloor,
      crate: mover.crate
    });

    const gain = 90 + currentFloor * 10;
    engine.totalScore += gain;
    engine.updateHud('∞', combo, false);
    spawnFloatMsg(overlapX + overlapWidth / 2, currentFloor, `+${gain}`, '#ffeb3b');

    updateFloorUi();
    spawnNextMover();
    renderTower(false);
  };

  const animateMover = () => {
    if (isStageEnded) return;
    if (isGameActive && mover && !isGameOverTransition) {
      mover.x += mover.dir * mover.speed;
      if (mover.x <= 0) {
        mover.x = 0;
        mover.dir = 1;
      } else if (mover.x + mover.width >= arenaW) {
        mover.x = arenaW - mover.width;
        mover.dir = -1;
      }
      const activeEl = document.getElementById('s3-active-mover');
      if (activeEl) activeEl.style.left = mover.x + 'px';
    }
    rafId = requestAnimationFrame(animateMover);
  };

  arena.onpointerdown = (e) => {
    e.preventDefault();
    dropCurrentBlock();
  };

  // ==========================================
  // 10. 여유 있는 4.6초 오프닝 컷신 실행
  // ==========================================
  const beginGameplay = () => {
    if (isGameActive || isStageEnded) return;
    isGameActive = true;
    cutsceneTimers.forEach(t => clearTimeout(t));
    const cs = document.getElementById('s3-cutscene');
    if (cs) cs.remove();

    playSfx('perfect', 4);
    initTower();
    rafId = requestAnimationFrame(animateMover);
  };

  const cutsceneEl = document.getElementById('s3-cutscene');
  if (cutsceneEl) {
    cutsceneEl.onpointerdown = (e) => {
      e.stopPropagation();
      beginGameplay();
    };

    // 2.2초 후: 2장면(비밀 금고 개방 + 보급품 등장)으로 전환
    cutsceneTimers.push(setTimeout(() => {
      if (isGameActive || isStageEnded) return;
      playSfx('vault');
      if (navigator.vibrate) navigator.vibrate([50, 30, 80]);
      const b1 = document.getElementById('s3-cs-beat1');
      const b2 = document.getElementById('s3-cs-beat2');
      if (b1) b1.classList.add('hidden');
      if (b2) b2.classList.remove('hidden');
    }, 2200));

    // 4.6초 후: 자동으로 본 게임 시작
    cutsceneTimers.push(setTimeout(() => {
      beginGameplay();
    }, 4600));
  } else {
    beginGameplay();
  }
});