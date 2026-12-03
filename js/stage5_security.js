GameEngine.registerStage(5, {
  badge: "STAGE 5 · K-SECURITY (Gilles의 서울 바이러스 폭우 피하기)",
  title: "Cyber Rain Dodge: Survive the Hacker Barrage!",
  titleKo: "Gilles(Cyber Guardian)의 보안 사수전: 바이러스 폭우 피하기!",
  descEn: "No time limit! While everyone is tipsy from Somaek, hackers are raining viruses down on Seoul!\nMove left and right to dodge every falling virus and lightning bolt. Skim close to threats for a GRAZE bonus—one direct hit ends the run!",
  descKo: "시간 제한 없음! 모두가 소맥에 취한 사이, 해커들이 서울 서버에 바이러스 폭우를 쏟아붓고 있습니다!\n 좌우로 움직여 떨어지는 모든 바이러스와 번개를 피하세요! 아슬아슬하게 스쳐 피하면 GRAZE 보너스가 터지며, 한 번이라도 맞으면 즉시 종료됩니다!",
  ruleEn: "No Time Limit · Move Mouse / Drag to Dodge · One Hit = Game Over!",
  ruleKo: "시간 제한 없음 · 마우스 이동 / 드래그로 전부 피하기 · 한 번이라도 맞으면 종료!",
  hint: "No timer! Move your mouse left & right to dodge all falling viruses!"
}, (engine) => {
  if (window._stage5Cleanup) window._stage5Cleanup();
  engine.clearLoops();

  const area = document.getElementById('play-area');
  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';
  const english = isEn();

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

      if (type === 'graze') {
        const freq = SCALE[step % SCALE.length];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.09);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
      } else if (type === 'waveUp') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.06);
        osc.frequency.setValueAtTime(783.99, now + 0.12);
        osc.frequency.setValueAtTime(1046.50, now + 0.18);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);
      } else if (type === 'shieldSave') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(960, now + 0.26);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'breach') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(580, now);
        osc.frequency.linearRampToValueAtTime(320, now + 0.22);
        osc.frequency.linearRampToValueAtTime(620, now + 0.44);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(44, now + 0.45);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      }
    } catch (e) {}
  };

  // ==========================================
  // 2. 로비 버프 로드 (PX26 달팽이 방패 = 1회 부활, VIP/QR 배율)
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
  // 3. 바이러스 폭우 피하기 물리 상태 변수
  // ==========================================
  const TWO_PI = Math.PI * 2;

  const THREAT_POOL = [
    { type: 'VIRUS', icon: '👾', radius: 17, baseSpeed: 290, color: '#ff0055' },
    { type: 'BOMB',  icon: '💣', radius: 19, baseSpeed: 265, color: '#f97316' },
    { type: 'BOLT',  icon: '⚡', radius: 15, baseSpeed: 410, color: '#ffeb3b' },
    { type: 'DEMON', icon: '👹', radius: 20, baseSpeed: 315, color: '#a855f7' }
  ];

  let combo = 0;
  let dodgedCount = 0;
  let waveNum = 1;
  let isVipWave = false;

  let isGameActive = false;
  let isStageEnded = false;
  let isGameOverTransition = false;

  // 플레이어 (Gilles) 위치 및 조작 상태
  let playerX = 180;
  let targetX = 180;
  let playerTilt = 0;
  let invulnUntil = 0;
  let keysDown = { left: false, right: false };

  // 상단 해커 UFO 위치 & 낙하 위협 배열
  let ufoX = 180;
  let ufoDir = 1;
  let threats = [];     // { x, y, vx, vy, radius, icon, color, grazed, rot, vrot }
  let warnings = [];    // { x, timer, maxTimer } 번개 낙하 전 경고선
  let sparks = [];      // { x, y, vx, vy, alpha, color, size }
  let shockwaves = [];  // { x, y, r, maxR, alpha, color }
  let bgLines = [];

  let spawnAccumulator = 0;
  let survivalScoreAcc = 0;
  let lastFrameTime = 0;

  let rafId = null;
  let cutsceneTimers = [];

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysDown.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysDown.right = true;
  };
  const handleKeyUp = (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysDown.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysDown.right = false;
  };
  const handleGlobalMove = (e) => {
    if (typeof e.clientX === 'number') {
      updatePointerTarget(e.clientX);
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('pointermove', handleGlobalMove, { passive: true });
  window.addEventListener('mousemove', handleGlobalMove, { passive: true });

  window._stage5Cleanup = () => {
    isStageEnded = true;
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('pointermove', handleGlobalMove);
    window.removeEventListener('mousemove', handleGlobalMove);
    if (rafId) cancelAnimationFrame(rafId);
    cutsceneTimers.forEach(t => clearTimeout(t));
  };

  engine.updateHud('∞', combo);

  // ==========================================
  // 4. 화면 UI 구성 (4.6초 오프닝 컷신 + 바이러스 폭우 캔버스)
  // ==========================================
  area.innerHTML = `
    <style>
      @keyframes csProgress5 {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      @keyframes firewallCrack5 {
        0% { transform: scale(1); }
        40% { transform: scale(1.2) rotate(-6deg); filter: brightness(2.2); }
        100% { transform: scale(0.95); }
      }
      @keyframes intruderPop5A { 0% { transform: translate(0,0) scale(0.3); opacity:0; } 30% { opacity:1; } 100% { transform: translate(-105px, -85px) scale(1.25); opacity:0.95; } }
      @keyframes intruderPop5B { 0% { transform: translate(0,0) scale(0.3); opacity:0; } 30% { opacity:1; } 100% { transform: translate(105px, -80px) scale(1.25); opacity:0.95; } }
      @keyframes intruderPop5C { 0% { transform: translate(0,0) scale(0.3); opacity:0; } 30% { opacity:1; } 100% { transform: translate(0px, 75px) scale(1.3); opacity:0.95; } }
    </style>

    <!-- [오프닝 컷신] 총 4.6초: 1장면(2.2초) -> 2장면(2.4초) -->
    <div id="s5-cutscene" style="
      position: absolute; inset: 0; z-index: 140;
      background: radial-gradient(circle at 50% 45%, #1e1b4b 0%, #05070c 82%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; text-align: center; cursor: pointer;
    ">
      <div style="position:relative; width:100%; max-width:320px; min-height:255px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        
        <!-- SCENE 1 (0.0s ~ 2.2s): 소맥 폭주 직후 Gilles의 보안 근무 -->
        <div id="s5-cs-beat1" style="display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#38bdf8; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(56,189,248,0.5); margin-bottom:14px;">
            ${english ? '🛡️ SCENE 1/2 · Gilles (for Cyber Guardian Jean-Marc)' : '🛡️ 장면 1/2 · Gilles (Cyber Guardian Jean-Marc 대리 근무)'}
          </div>
          <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
            <span style="font-size:2.4rem; opacity:0.8;">🥴🍻</span>
            ${typeof window.renderExecAvatar === 'function'
              ? window.renderExecAvatar('gilles', 86)
              : '<span style="font-size:4rem; line-height:1; filter:drop-shadow(0 0 20px #38bdf8);">👨‍💼🛡️</span>'}
          </div>
          <div style="background:rgba(15, 23, 42, 0.9); border:1.5px solid #38bdf8; border-radius:14px; padding:12px 16px; font-size:0.9rem; font-weight:900; color:#fff; line-height:1.45; word-break:keep-all;">
            ${english
              ? '"While everyone is tipsy from Somaek…<br><span style="color:#00f3ff;">I’m guarding Cyber Guardian Jean-Marc’s firewall!</span>"'
              : '"모두가 Jim의 소맥에 취한 사이…<br><span style="color:#00f3ff;">Cyber Guardian Jean-Marc의 빈자리는 나 Gilles가 지킨다!</span>"'}
          </div>
        </div>

        <!-- SCENE 2 (2.2s ~ 4.6s): 방화벽 붕괴 & 바이러스 폭우 시작 -->
        <div id="s5-cs-beat2" class="hidden" style="position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%;">
          <div style="position:absolute; font-size:2.5rem; animation: intruderPop5A 2.0s ease-out forwards;">👾</div>
          <div style="position:absolute; font-size:2.5rem; animation: intruderPop5B 2.0s ease-out forwards;">⚡</div>
          <div style="position:absolute; font-size:2.6rem; animation: intruderPop5C 2.0s ease-out forwards;">💣</div>

          <div style="font-size:0.78rem; font-weight:900; color:#ff0055; background:rgba(0,0,0,0.75); padding:5px 14px; border-radius:999px; border:1px solid rgba(255,0,85,0.6); margin-bottom:12px;">
            ${english ? '🚨 SCENE 2/2 · VIRUS RAIN INCOMING!' : '🚨 장면 2/2 · 서울 보안망 바이러스 폭우!'}
          </div>

          <div style="font-size:4rem; line-height:1; animation: firewallCrack5 0.5s ease-out forwards; filter:drop-shadow(0 0 24px #ff0055);">
            🧱💥
          </div>

          <div style="margin-top:14px; background:#ff0055; color:#fff; font-size:0.9rem; font-weight:900; padding:8px 16px; border-radius:14px; box-shadow:0 0 24px rgba(255,0,85,0.8); line-height:1.35; word-break:keep-all;">
            ${english
              ? '🚨 MOVE MOUSE OR DRAG TO DODGE!<br>SURVIVE THE VIRUS STORM!'
              : '🚨 마우스를 움직이거나 좌우 드래그로<br>바이러스 폭우를 끝까지 피하라!'}
          </div>
        </div>
      </div>

      <div style="position:absolute; bottom:18px; width:82%; max-width:300px;">
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.15); border-radius:999px; overflow:hidden; margin-bottom:8px;">
          <div style="height:100%; background:#ff0055; animation: csProgress5 4.6s linear forwards;"></div>
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1; font-weight:700;">
          ${english ? 'TAP ANYWHERE TO SKIP ⏭' : '화면을 터치하면 바로 시작 ⏭'}
        </div>
      </div>
    </div>

    <!-- 상단 서바이벌 상태바 -->
    <div style="position:absolute; top:0; left:0; width:100%; height:36px; z-index:30; background:#05070e; border-bottom:1px solid rgba(0,243,255,0.25); padding:0 12px; display:flex; align-items:center; justify-content:space-between;">
      <span id="s5-dodge-badge" style="font-size:0.8rem; font-weight:900; color:#00f3ff;">
        🛡️ 0 DODGED
      </span>
      <span id="s5-wave-pill" style="font-size:0.72rem; font-weight:900; color:#ffeb3b;">
        ${english ? 'WAVE 1 · DODGE ALL!' : 'WAVE 1 · 전부 피하기!'}
      </span>
      <span id="s5-shield-badge" style="font-size:0.7rem; font-weight:900; color:#00ff66;">
        ${shieldCharges > 0 ? '🐌방패(1회)' : ''}
      </span>
    </div>

    <!-- 메인 바이러스 폭우 회피 캔버스 스테이지 -->
    <div id="s5-arena" style="
      position: absolute; top: 36px; bottom: 0; left: 0; right: 0;
      background: radial-gradient(circle at 50% 35%, #111b36 0%, #070a14 72%, #030408 100%);
      overflow: hidden; touch-action: none; cursor: ew-resize;
    ">
      <canvas id="s5-canvas" style="width:100%; height:100%; display:block;"></canvas>
      <div id="s5-fx-layer" style="position:absolute; inset:0; pointer-events:none; z-index:45;"></div>

      <div style="position:absolute; bottom:10px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.72); border:1px solid rgba(0,243,255,0.4); padding:4px 16px; border-radius:999px; font-size:0.72rem; font-weight:900; color:#e2e8f0; white-space:nowrap; pointer-events:none; z-index:40;">
        👈👉 ${english ? 'MOVE MOUSE OR DRAG TO MOVE GILLES' : '마우스 이동 또는 좌우 드래그로 이동!'}
      </div>
    </div>
  `;

  const arena = document.getElementById('s5-arena');
  const canvas = document.getElementById('s5-canvas');
  const ctx = canvas.getContext('2d');
  const fxLayer = document.getElementById('s5-fx-layer');
  const dodgeBadge = document.getElementById('s5-dodge-badge');
  const wavePill = document.getElementById('s5-wave-pill');

  // ==========================================
  // 5. 초기화 & 포인터 좌우 추적 조작 (클릭 불필요)
  // ==========================================
  const initArenaEntities = () => {
    const w = arena.clientWidth || 360;
    playerX = w / 2;
    targetX = w / 2;
    ufoX = w / 2;
    ufoDir = 1;
    threats = [];
    warnings = [];
    sparks = [];
    shockwaves = [];
    waveNum = 1;
    isVipWave = false;
    spawnAccumulator = 0;
    survivalScoreAcc = 0;

    bgLines = [];
    for (let i = 0; i < 14; i++) {
      bgLines.push({
        x: (i + 0.5) / 14,
        y: Math.random(),
        speed: 0.1 + Math.random() * 0.16,
        len: 28 + Math.random() * 55
      });
    }
    updateTopHud();
  };

  function updatePointerTarget(clientX) {
    if (!isGameActive || isStageEnded || isGameOverTransition || !arena) return;
    const rect = arena.getBoundingClientRect();
    const w = rect.width || 360;
    const rawX = clientX - rect.left;
    targetX = Math.max(26, Math.min(w - 26, rawX));
  }

  arena.onpointerdown = (e) => {
    e.preventDefault();
    updatePointerTarget(e.clientX);
  };
  arena.onpointermove = (e) => {
    e.preventDefault();
    updatePointerTarget(e.clientX);
  };

  const updateTopHud = () => {
    if (dodgeBadge) {
      dodgeBadge.innerText = `🛡️ ${dodgedCount} DODGED`;
    }
    if (wavePill) {
      if (isVipWave) {
        wavePill.innerText = english ? `👑 VIP STORM WAVE ${waveNum} (2X!)` : `👑 Cyber Guardian 특급 방어 WAVE ${waveNum} (2배!)`;
        wavePill.style.color = '#00f3ff';
      } else {
        wavePill.innerText = english ? `WAVE ${waveNum} · DODGE ALL!` : `WAVE ${waveNum} · 바이러스 회피!`;
        wavePill.style.color = '#ffeb3b';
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
    el.style.fontSize = '0.96rem';
    el.style.whiteSpace = 'nowrap';
    el.innerText = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 580);
  };

  const spawnSparks = (x, y, color, count = 16) => {
    for (let i = 0; i < count; i++) {
      const ang = (TWO_PI * i) / count + Math.random() * 0.25;
      const spd = 110 + Math.random() * 230;
      sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 1.0,
        color,
        size: 3 + Math.random() * 4.5
      });
    }
  };

  // ==========================================
  // 6. 바이러스 폭우 스폰 로직 (웨이브별 패턴)
  // ==========================================
  const spawnThreat = (w) => {
    const speedScale = 1 + Math.min(1.35, (waveNum - 1) * 0.13);
    const margin = 24;

    if (waveNum >= 2 && Math.random() < 0.25) {
      const strikeX = margin + Math.random() * (w - margin * 2);
      warnings.push({
        x: strikeX,
        timer: 0.55,
        maxTimer: 0.55,
        speed: THREAT_POOL[2].baseSpeed * speedScale
      });
      return;
    }

    const specPool = waveNum === 1 ? [THREAT_POOL[0], THREAT_POOL[1]] : [THREAT_POOL[0], THREAT_POOL[1], THREAT_POOL[3]];
    const spec = specPool[Math.floor(Math.random() * specPool.length)];

    const spawnX = Math.random() < 0.45
      ? Math.max(margin, Math.min(w - margin, ufoX + (Math.random() - 0.5) * 60))
      : margin + Math.random() * (w - margin * 2);

    const driftVx = (waveNum >= 3 && Math.random() < 0.35)
      ? (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 65)
      : 0;

    threats.push({
      x: spawnX,
      y: 52,
      vx: driftVx,
      vy: spec.baseSpeed * speedScale * (0.92 + Math.random() * 0.2),
      radius: spec.radius,
      icon: spec.icon,
      color: spec.color,
      grazed: false,
      rot: 0,
      vrot: (Math.random() - 0.5) * 4
    });
  };

  // ==========================================
  // 7. 피격 게임 오버 & 달팽이 방패 부활 처리
  // ==========================================
  const triggerDodgeGameOver = (hitX, hitY) => {
    isGameOverTransition = true;
    playSfx('gameover');
    if (navigator.vibrate) navigator.vibrate([90, 40, 150]);
    engine.triggerShake();

    spawnSparks(hitX, hitY, '#ff0055', 28);
    shockwaves.push({ x: hitX, y: hitY, r: 16, maxR: 130, alpha: 1.0, color: '#ff0055' });

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: absolute; top: 46%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(5, 7, 15, 0.94); border: 2.5px solid #ff0055;
      border-radius: 18px; padding: 16px 24px; text-align: center; z-index: 80;
      box-shadow: 0 0 30px rgba(255, 0, 85, 0.65); white-space: nowrap;
    `;
    banner.innerHTML = `
      <div style="font-size:0.76rem; font-family:monospace; font-weight:900; color:#ff0055; margin-bottom:4px;">
        ${english ? 'HIT BY CYBER VIRUS!' : '바이러스 폭우에 피격당했습니다!'}
      </div>
      <div style="font-size:1.45rem; font-weight:900; color:#ffeb3b;">
        🛡️ WAVE ${waveNum} · ${dodgedCount} ${english ? 'DODGED!' : '개 회피 달성!'}
      </div>
    `;
    fxLayer.appendChild(banner);

    setTimeout(() => {
      if (!isStageEnded) {
        window._stage5Cleanup();
        engine.nextStageOrEnd();
      }
    }, 1050);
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

    const playerY = h - 72;
    const playerHitRadius = 15;

    if (isGameActive && !isGameOverTransition) {
      const keySpeed = 420;
      if (keysDown.left) targetX = Math.max(26, targetX - keySpeed * dt);
      if (keysDown.right) targetX = Math.min(w - 26, targetX + keySpeed * dt);

      const prevX = playerX;
      playerX += (targetX - playerX) * Math.min(1, dt * 26);
      const vx = (playerX - prevX) / Math.max(0.001, dt);
      playerTilt = Math.max(-0.28, Math.min(0.28, vx * 0.00055));

      const ufoSpeed = 130 + Math.min(180, (waveNum - 1) * 20);
      ufoX += ufoDir * ufoSpeed * dt;
      if (ufoX <= 36) {
        ufoX = 36;
        ufoDir = 1;
      } else if (ufoX >= w - 36) {
        ufoX = w - 36;
        ufoDir = -1;
      }

      survivalScoreAcc += dt * 45;
      if (survivalScoreAcc >= 10) {
        const add = Math.floor(survivalScoreAcc);
        survivalScoreAcc -= add;
        const waveMult = isVipWave ? 2 : 1;
        engine.totalScore += Math.round(add * waveMult * scoreMult);
        engine.updateHud('∞', combo, false);
      }

      const spawnInterval = Math.max(0.19, 0.48 - (waveNum - 1) * 0.036);
      spawnAccumulator += dt;
      while (spawnAccumulator >= spawnInterval) {
        spawnAccumulator -= spawnInterval;
        spawnThreat(w);
      }

      for (let i = warnings.length - 1; i >= 0; i--) {
        const warn = warnings[i];
        warn.timer -= dt;
        if (warn.timer <= 0) {
          threats.push({
            x: warn.x,
            y: 48,
            vx: 0,
            vy: warn.speed,
            radius: 15,
            icon: '⚡',
            color: '#ffeb3b',
            grazed: false,
            rot: 0,
            vrot: 0
          });
          warnings.splice(i, 1);
        }
      }

      const isInvuln = Date.now() < invulnUntil;

      for (let i = threats.length - 1; i >= 0; i--) {
        const th = threats[i];
        th.x += th.vx * dt;
        th.y += th.vy * dt;
        th.rot += th.vrot * dt;

        if (th.x <= 18) {
          th.x = 18;
          th.vx = Math.abs(th.vx);
        } else if (th.x >= w - 18) {
          th.x = w - 18;
          th.vx = -Math.abs(th.vx);
        }

        const dx = th.x - playerX;
        const dy = th.y - playerY;
        const dist = Math.hypot(dx, dy);
        const collideDist = th.radius * 0.78 + playerHitRadius;
        const grazeDist = collideDist + 24;

        if (!isInvuln && dist < collideDist) {
          if (shieldCharges > 0) {
            shieldCharges--;
            const sBadge = document.getElementById('s5-shield-badge');
            if (sBadge) sBadge.innerText = '';
            invulnUntil = Date.now() + 1400;
            threats = [];
            warnings = [];

            playSfx('shieldSave');
            if (navigator.vibrate) navigator.vibrate([40, 25, 65]);
            shockwaves.push({ x: playerX, y: playerY, r: 20, maxR: 220, alpha: 1.0, color: '#00ff66' });
            spawnSparks(playerX, playerY, '#00ff66', 26);
            spawnFloatMsg(playerX, playerY - 36, english ? '🐌 SNAIL SHIELD CLEAR!' : '🐌 달팽이 방패 전체 방어!', '#00ff66');
            break;
          } else {
            triggerDodgeGameOver(playerX, playerY);
            break;
          }
        }

        if (!th.grazed && dist >= collideDist && dist < grazeDist && th.y > playerY - 8) {
          th.grazed = true;
          combo++;
          playSfx('graze', combo);
          if (navigator.vibrate) navigator.vibrate(14);

          const waveMult = isVipWave ? 2 : 1;
          const grazeGain = Math.round((80 + Math.min(160, combo * 10)) * waveMult * scoreMult);
          engine.totalScore += grazeGain;
          engine.updateHud('∞', combo, combo > 1 && combo % 5 === 0);

          spawnSparks(th.x, th.y, '#00f3ff', 8);
          spawnFloatMsg(playerX, playerY - 34, `⚡ GRAZE! +${grazeGain}`, '#00f3ff');
        }

        if (th.y > h + 28) {
          threats.splice(i, 1);
          dodgedCount++;
          if (dodgeBadge) dodgeBadge.innerText = `🛡️ ${dodgedCount} DODGED`;

          const waveMult = isVipWave ? 2 : 1;
          engine.totalScore += Math.round(25 * waveMult * scoreMult);
          engine.updateHud('∞', combo, false);

          if (dodgedCount % 14 === 0) {
            waveNum++;
            isVipWave = (waveNum % 3 === 0);
            updateTopHud();
            playSfx('waveUp');
            if (navigator.vibrate) navigator.vibrate([25, 20, 45]);

            const waveBonus = Math.round((250 + waveNum * 50) * (isVipWave ? 2 : 1) * scoreMult);
            engine.totalScore += waveBonus;
            engine.updateHud('∞', combo, true);
            spawnFloatMsg(
              w / 2,
              h * 0.36,
              english ? `🛡️ WAVE ${waveNum}! +${waveBonus}` : `🛡️ WAVE ${waveNum} 돌입! +${waveBonus}`,
              isVipWave ? '#00f3ff' : '#ffeb3b'
            );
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

    bgLines.forEach(ln => {
      ln.y += ln.speed * dt;
      if (ln.y > 1.2) ln.y = -0.2;
      const lx = ln.x * w;
      const ly = ln.y * h;
      const grad = ctx.createLinearGradient(0, ly - ln.len, 0, ly);
      grad.addColorStop(0, 'rgba(0, 243, 255, 0)');
      grad.addColorStop(1, 'rgba(0, 243, 255, 0.12)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, ly - ln.len);
      ctx.lineTo(lx, ly);
      ctx.stroke();
    });

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(12, playerY + 24);
    ctx.lineTo(w - 12, playerY + 24);
    ctx.strokeStyle = isVipWave ? 'rgba(0, 243, 255, 0.55)' : 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(ufoX, 32);
    ctx.shadowColor = '#ff0055';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TWO_PI);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.strokeStyle = '#ff0055';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.font = '22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(waveNum >= 3 ? '👹' : '👾', 0, 1);
    ctx.restore();

    warnings.forEach(warn => {
      const ratio = 1 - warn.timer / warn.maxTimer;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([6, 6]);
      ctx.moveTo(warn.x, 42);
      ctx.lineTo(warn.x, h - 40);
      ctx.strokeStyle = `rgba(255, 235, 59, ${0.25 + ratio * 0.65})`;
      ctx.lineWidth = 2 + ratio * 2;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠️', warn.x, 62);
      ctx.restore();
    });

    threats.forEach(th => {
      ctx.save();
      const tailGrad = ctx.createLinearGradient(0, th.y - 34, 0, th.y);
      tailGrad.addColorStop(0, 'rgba(0,0,0,0)');
      tailGrad.addColorStop(1, th.color + '66');
      ctx.fillStyle = tailGrad;
      ctx.beginPath();
      ctx.moveTo(th.x - th.radius * 0.7, th.y);
      ctx.lineTo(th.x + th.radius * 0.7, th.y);
      ctx.lineTo(th.x, th.y - 36);
      ctx.closePath();
      ctx.fill();

      ctx.translate(th.x, th.y);
      ctx.rotate(th.rot);

      // 배경 네온 오라만 그림자로 먼저 그린 뒤 shadowBlur 초기화 (iOS 이모지 증발 방지)
      ctx.shadowColor = th.color;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, th.radius * 0.85, 0, TWO_PI);
      ctx.fillStyle = th.color + '26';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowColor = 'transparent';

      ctx.font = `${Math.round(th.radius * 1.65)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(th.icon, 0, 1);
      ctx.restore();
    });

    if (!isGameOverTransition) {
      const isInvuln = Date.now() < invulnUntil;
      ctx.save();
      ctx.translate(playerX, playerY);
      ctx.rotate(playerTilt);

      if (isInvuln) {
        ctx.globalAlpha = 0.55 + 0.45 * Math.sin(now * 0.04);
      }

      ctx.shadowColor = isInvuln ? '#00ff66' : '#00f3ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, 23, Math.PI, TWO_PI);
      ctx.strokeStyle = isInvuln ? '#00ff66' : '#00f3ff';
      ctx.lineWidth = 3.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(-24, 10, 48, 8, 4);
      ctx.fillStyle = isInvuln ? '#00ff66' : '#38bdf8';
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('👨‍💼', 0, -2);

      ctx.restore();
    }

    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.r += 260 * dt;
      sw.alpha -= 2.8 * dt;
      if (sw.alpha <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, TWO_PI);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.alpha -= 2.8 * dt;
      if (sp.alpha <= 0) {
        sparks.splice(i, 1);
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
    const cs = document.getElementById('s5-cutscene');
    if (cs) cs.remove();

    playSfx('waveUp');
    initArenaEntities();
    lastFrameTime = 0;
    rafId = requestAnimationFrame(renderLoop);
  };

  const cutsceneEl = document.getElementById('s5-cutscene');
  if (cutsceneEl) {
    cutsceneEl.onpointerdown = (e) => {
      e.stopPropagation();
      beginGameplay();
    };

    cutsceneTimers.push(setTimeout(() => {
      if (isGameActive || isStageEnded) return;
      playSfx('breach');
      if (navigator.vibrate) navigator.vibrate([70, 40, 100]);
      const b1 = document.getElementById('s5-cs-beat1');
      const b2 = document.getElementById('s5-cs-beat2');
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