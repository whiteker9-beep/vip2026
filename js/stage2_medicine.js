GameEngine.registerStage(2, {
  badge: "STAGE 2 · K-MEDICINE (Alexandre CFO의 황금 침술 서바이벌)",
  title: "Acupuncture Hit: Pierce the Spinning Herbal Core!",
  titleKo: "Alexandre의 한의원 대란: 빈틈에 황금 침 꽂기!",
  descEn: "No time limit! Alexandre (Herbal Master) pulls out golden acupuncture needles!\nTap anywhere to fire needles into the spinning herbal core without hitting existing needles. Clear waves as the spin reverses and accelerates—one collision ends the run!",
  descKo: "시간 제한 없음! Alexandre(Herbal Master)가 특급 황금 침술을 꺼내 들었습니다!\n화면 아무 곳이나 터치해 회전하는 약재판의 빈틈에 침을 꽂으세요! 웨이브가 올라갈수록 역회전과 급가속이 등장하며, 꽂힌 침끼리 부딪히면 즉시 종료됩니다!",
  ruleEn: "No Time Limit · Tap to Shoot Needles · Avoid Stuck Needles!",
  ruleKo: "시간 제한 없음 · 원터치 발사 · 꽂힌 침과 부딪히면 종료!",
  hint: "No timer! Tap to shoot needles into empty gaps on the spinning wheel!"
}, (engine) => {
  if (window._stage2Cleanup) window._stage2Cleanup();
  engine.clearLoops();

  const area = document.getElementById('play-area');
  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';
  const english = isEn();

  // ==========================================
  // 1. 토스 스타일 음계 상승 & 타격 효과음 (Web Audio)
  // ==========================================
  const SCALE = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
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

      if (type === 'stick') {
        const freq = SCALE[step % SCALE.length];
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.08);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'waveClear') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.06);
        osc.frequency.setValueAtTime(783.99, now + 0.12);
        osc.frequency.setValueAtTime(1046.50, now + 0.18);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === 'fire') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(460, now + 0.32);
        gain.gain.setValueAtTime(0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(46, now + 0.45);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.start(now);
        osc.stop(now + 0.48);
      }
    } catch (e) {}
  };

  // ==========================================
  // 2. 로비 버프 로드 (PX26 달팽이 방패 = 1회 충돌 방어, VIP/QR 배율)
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
  // 3. 칼꽂기(황금 침술) 물리 상태 변수
  // ==========================================
  const TWO_PI = Math.PI * 2;
  const COLLISION_ARC = 0.21; // 침 간 충돌 판정 각도 (약 12도)
  const PIN_LENGTH = 54;

  const CORE_THEMES = [
    { icon: '☯️', ko: '음양 약재판', en: 'YIN-YANG CORE', ring: '#34d399', fill: '#064e3b' },
    { icon: '🫚', ko: '천년 산삼핵', en: 'GINSENG CORE',  ring: '#fbbf24', fill: '#78350f' },
    { icon: '🌿', ko: '비방 약초환', en: 'HERBAL ORB',    ring: '#00f3ff', fill: '#0f172a' },
    { icon: '👑', ko: 'CFO 황금 공진단', en: 'VIP ELIXIR', ring: '#ff0055', fill: '#4c0519' }
  ];

  let combo = 0;
  let waveNum = 1;
  let totalNeedlesStuck = 0;
  let needlesRemaining = 6;
  let isVipWave = false;

  let isGameActive = false;
  let isStageEnded = false;
  let isGameOverTransition = false;
  let isWaveTransition = false;

  // 회전판 상태
  let wheelAngle = 0;
  let baseAngularVel = 1.9;
  let spinTime = 0;
  let spinPattern = 'STEADY'; // STEADY, REVERSE, SURGE, FLIP
  let flipTimer = 0;
  let wheelBump = 0;
  let stuckPins = []; // { angle: number, isPreset: boolean }

  // 발사 중인 침 & 튕겨나가는 실패 침 & 파편
  let flyingPin = null;    // { y: number }
  let deflectedPin = null; // { x, y, vx, vy, rot, vrot }
  let particles = [];      // { x, y, vx, vy, alpha, color, size }
  let lastFrameTime = 0;

  let rafId = null;
  let cutsceneTimers = [];

  const handleKeyDown = (e) => {
    if (!isGameActive || isStageEnded || isGameOverTransition || isWaveTransition) return;
    if ((e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowUp') && !e.repeat) {
      e.preventDefault();
      shootNeedle();
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  window._stage2Cleanup = () => {
    isStageEnded = true;
    window.removeEventListener('keydown', handleKeyDown);
    if (rafId) cancelAnimationFrame(rafId);
    cutsceneTimers.forEach(t => clearTimeout(t));
  };

  engine.updateHud('∞', combo);

  // ==========================================
  // 4. 화면 UI 구성 (4.6초 오프닝 컷신 + 칼꽂기 캔버스)
  // ==========================================
  area.innerHTML = `
    <style>
      @keyframes csProgress2 {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      @keyframes needleLaunchCs {
        0% { transform: translateY(24px) scale(0.7); opacity: 0; }
        60% { transform: translateY(-6px) scale(1.15); opacity: 1; }
        100% { transform: translateY(0) scale(1); opacity: 1; }
      }
    </style>

    <!-- [오프닝 컷신] 총 4.6초: 1장면(2.2초) -> 2장면(2.4초) -->
    <div id="s2-cutscene" style="
      position: absolute; inset: 0; z-index: 140;
      background: radial-gradient(circle at 50% 45%, #064e3b 0%, #05050a 82%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; text-align: center; cursor: pointer;
    ">
      <div style="position:relative; width:100%; max-width:320px; min-height:250px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        
        <!-- SCENE 1 (0.0s ~ 2.2s): 한의원 약재 부족 사태를 확인한 Alexandre Herbal Master -->
        <div id="s2-cs-beat1" style="display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#34d399; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(52,211,153,0.5); margin-bottom:14px;">
            ${english ? '🌿 SCENE 1/2 · Alexandre (Herbal Master)' : '🌿 장면 1/2 · 열정맨 Alexandre (Herbal Master)'}
          </div>

          <div style="display:flex; align-items:center; justify-content:center; gap:14px; margin-bottom:14px;">
            ${window.renderExecAvatar('alex', 88)}
            <div style="font-size:2.6rem; line-height:1; background:rgba(255,0,85,0.2); border:1.5px solid #ff0055; padding:8px 12px; border-radius:14px;">
              🫚❌
            </div>
          </div>

          <div style="background:rgba(15, 23, 42, 0.9); border:1.5px solid #34d399; border-radius:14px; padding:11px 16px; font-size:0.9rem; font-weight:900; color:#fff; line-height:1.45; word-break:keep-all;">
            ${english
              ? '"Spirit chaos drained everyone!<br><span style="color:#ffeb3b;">The clinic’s herbal stock is empty!</span>"'
              : '"영혼 소동으로 기 빨린 손님이 몰려<br><span style="color:#ffeb3b;">한의원 약재가 싹 동나버렸다!</span>"'}
          </div>
        </div>

        <!-- SCENE 2 (2.2s ~ 4.6s): 황금 침술 회전판 전개 -->
        <div id="s2-cs-beat2" class="hidden" style="position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#ffeb3b; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(255,235,59,0.5); margin-bottom:12px;">
            ${english ? '📍 SCENE 2/2 · GOLDEN ACUPUNCTURE!' : '📍 장면 2/2 · 특급 황금 침술 발동!'}
          </div>

          <div style="animation: needleLaunchCs 0.5s ease-out forwards; text-align:center;">
            <div style="font-size:4.2rem; line-height:1; filter:drop-shadow(0 0 24px #34d399);">☯️✨</div>
            <div style="font-size:2rem; line-height:1; margin-top:4px;">📍 📍 📍</div>
          </div>

          <div style="margin-top:14px; background:#ff0055; color:#fff; font-size:0.9rem; font-weight:900; padding:8px 16px; border-radius:14px; box-shadow:0 0 24px rgba(255,0,85,0.75); line-height:1.35; word-break:keep-all;">
            ${english
              ? '🚨 PIERCE THE OPEN GAPS!<br>DON’T HIT EXISTING NEEDLES!'
              : '🚨 회전하는 약재판 빈틈에 침을 꽂아라!<br>꽂힌 침끼리 부딪히면 즉시 종료!'}
          </div>
        </div>
      </div>

      <div style="position:absolute; bottom:18px; width:82%; max-width:300px;">
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.15); border-radius:999px; overflow:hidden; margin-bottom:8px;">
          <div style="height:100%; background:#34d399; animation: csProgress2 4.6s linear forwards;"></div>
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1; font-weight:700;">
          ${english ? 'TAP ANYWHERE TO SKIP ⏭' : '화면을 터치하면 바로 시작 ⏭'}
        </div>
      </div>
    </div>

    <!-- 상단 서바이벌 상태바 -->
    <div style="position:absolute; top:0; left:0; width:100%; height:36px; z-index:30; background:#05070e; border-bottom:1px solid rgba(0,243,255,0.25); padding:0 12px; display:flex; align-items:center; justify-content:space-between;">
      <span id="s2-wave-badge" style="font-size:0.8rem; font-weight:900; color:#34d399;">
        📍 WAVE 1 · 0 HIT
      </span>
      <span id="s2-pattern-pill" style="font-size:0.72rem; font-weight:900; color:#ffeb3b;">
        ${english ? 'SURVIVAL · AIM FOR GAPS!' : '서바이벌 · 빈틈에 침 꽂기!'}
      </span>
      <span id="s2-shield-badge" style="font-size:0.7rem; font-weight:900; color:#00ff66;">
        ${shieldCharges > 0 ? '🐌방패(1회)' : ''}
      </span>
    </div>

    <!-- 메인 칼꽂기(황금 침술) 캔버스 스테이지 -->
    <div id="s2-arena" style="
      position: absolute; top: 36px; bottom: 0; left: 0; right: 0;
      background: radial-gradient(circle at 50% 38%, #0f2922 0%, #090b12 72%, #040508 100%);
      overflow: hidden; touch-action: none; cursor: pointer;
    ">
      <canvas id="s2-canvas" style="width:100%; height:100%; display:block;"></canvas>
      <div id="s2-fx-layer" style="position:absolute; inset:0; pointer-events:none; z-index:45;"></div>

      <div style="position:absolute; bottom:12px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.68); border:1px solid rgba(52,211,153,0.4); padding:5px 16px; border-radius:999px; font-size:0.74rem; font-weight:900; color:#e2e8f0; white-space:nowrap; pointer-events:none; z-index:40;">
        👆 ${english ? 'TAP ANYWHERE TO FIRE NEEDLE' : '화면 아무 곳이나 터치해 침 발사!'}
      </div>
    </div>
  `;

  const arena = document.getElementById('s2-arena');
  const canvas = document.getElementById('s2-canvas');
  const ctx = canvas.getContext('2d');
  const fxLayer = document.getElementById('s2-fx-layer');
  const waveBadge = document.getElementById('s2-wave-badge');
  const patternPill = document.getElementById('s2-pattern-pill');

  // ==========================================
  // 5. 각도 유틸리티 & 웨이브 생성
  // ==========================================
  const normalizeAngle = (a) => ((a % TWO_PI) + TWO_PI) % TWO_PI;
  const shortestAngleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  const setupWave = (wave) => {
    waveNum = wave;
    isVipWave = (wave % 3 === 0);
    flyingPin = null;
    deflectedPin = null;
    wheelAngle = 0;
    spinTime = 0;
    flipTimer = 2.1;

    // 웨이브별 목표 침 개수 & 기본 꽂혀있는 방해 침 개수
    needlesRemaining = Math.min(11, 5 + wave);
    const presetCount = Math.min(4, Math.floor((wave + 1) / 2));

    // 겹치지 않게 기본 침 배치
    stuckPins = [];
    let attempts = 0;
    while (stuckPins.length < presetCount && attempts < 60) {
      attempts++;
      const candidate = Math.random() * TWO_PI;
      const tooClose = stuckPins.some(p => Math.abs(shortestAngleDiff(candidate, p.angle)) < 0.65);
      if (!tooClose) {
        stuckPins.push({ angle: candidate, isPreset: true });
      }
    }

    // 웨이브별 회전 패턴 & 속도 결정
    const dir = (wave % 2 === 1) ? 1 : -1;
    const speedMag = 1.85 + Math.min(2.1, (wave - 1) * 0.22);
    baseAngularVel = dir * speedMag;

    if (wave === 1) {
      spinPattern = 'STEADY';
    } else if (wave === 2) {
      spinPattern = 'REVERSE';
    } else if (wave % 3 === 0) {
      spinPattern = 'SURGE'; // 가속 & 감속 리듬
    } else {
      spinPattern = 'FLIP';  // 주기적 방향 반전
    }

    updateTopHud();
  };

  const updateTopHud = () => {
    if (waveBadge) {
      waveBadge.innerText = `📍 WAVE ${waveNum} · ${totalNeedlesStuck} HIT`;
    }
    if (patternPill) {
      if (isVipWave) {
        patternPill.innerText = english ? '👑 CFO VIP CORE (2X PTS!)' : '👑 CFO 특급 약재판 (점수 2배!)';
        patternPill.style.color = '#00f3ff';
      } else if (spinPattern === 'SURGE') {
        patternPill.innerText = english ? '⚡ VARIABLE SPEED!' : '⚡ 변속 회전 주의!';
        patternPill.style.color = '#ffeb3b';
      } else if (spinPattern === 'FLIP') {
        patternPill.innerText = english ? '🔄 AUTO REVERSE!' : '🔄 역회전 전환 주의!';
        patternPill.style.color = '#ff80ab';
      } else {
        patternPill.innerText = english ? 'SURVIVAL · AIM FOR GAPS!' : '서바이벌 · 빈틈에 침 꽂기!';
        patternPill.style.color = '#ffeb3b';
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
    el.style.fontSize = '1.02rem';
    el.style.whiteSpace = 'nowrap';
    el.innerText = text;
    fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 600);
  };

  const spawnBurstParticles = (cx, cy, color) => {
    for (let i = 0; i < 22; i++) {
      const ang = (TWO_PI * i) / 22 + Math.random() * 0.2;
      const spd = 140 + Math.random() * 240;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 1.0,
        color,
        size: 4 + Math.random() * 5
      });
    }
  };

  // ==========================================
  // 6. 충돌 게임 오버 & 침 발사 로직
  // ==========================================
  const triggerCollisionGameOver = (impactX, impactY) => {
    isGameOverTransition = true;
    playSfx('gameover');
    if (navigator.vibrate) navigator.vibrate([90, 40, 150]);
    engine.triggerShake();

    // 튕겨나가는 침 물리 연출
    deflectedPin = {
      x: impactX,
      y: impactY,
      vx: (Math.random() < 0.5 ? -1 : 1) * 260,
      vy: 340,
      rot: 0,
      vrot: 14
    };

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: absolute; top: 46%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(5, 7, 15, 0.94); border: 2.5px solid #ff0055;
      border-radius: 18px; padding: 16px 24px; text-align: center; z-index: 80;
      box-shadow: 0 0 30px rgba(255, 0, 85, 0.65); white-space: nowrap;
    `;
    banner.innerHTML = `
      <div style="font-size:0.76rem; font-family:monospace; font-weight:900; color:#ff0055; margin-bottom:4px;">
        ${english ? 'NEEDLES COLLIDED!' : '꽂혀 있는 침과 충돌!'}
      </div>
      <div style="font-size:1.45rem; font-weight:900; color:#ffeb3b;">
        📍 WAVE ${waveNum} · ${totalNeedlesStuck} ${english ? 'NEEDLES!' : '개 명중!'}
      </div>
    `;
    fxLayer.appendChild(banner);

    setTimeout(() => {
      if (!isStageEnded) {
        window._stage2Cleanup();
        engine.nextStageOrEnd();
      }
    }, 1050);
  };

  const shootNeedle = () => {
    if (!isGameActive || isStageEnded || isGameOverTransition || isWaveTransition) return;
    if (flyingPin || needlesRemaining <= 0) return;

    const h = arena.clientHeight || 440;
    flyingPin = { y: h - 78 };
  };

  arena.onpointerdown = (e) => {
    e.preventDefault();
    shootNeedle();
  };

  // ==========================================
  // 7. 60fps 고해상도 캔버스 물리 & 렌더링 루프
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

    const cx = w / 2;
    const cy = h * 0.37;
    const radius = Math.min(w, h) * 0.23;
    const theme = isVipWave ? CORE_THEMES[3] : CORE_THEMES[(waveNum - 1) % 3];

    // 1) 회전판 각속도 계산
    if (isGameActive && !isGameOverTransition && !isWaveTransition) {
      spinTime += dt;
      let currentVel = baseAngularVel;

      if (spinPattern === 'SURGE') {
        // 부드러운 가속·감속 리듬 (멈추지 않고 속도 변화)
        const factor = 0.45 + 0.95 * ((Math.sin(spinTime * 2.6) + 1) / 2);
        currentVel = baseAngularVel * factor;
      } else if (spinPattern === 'FLIP') {
        flipTimer -= dt;
        if (flipTimer <= 0) {
          baseAngularVel *= -1;
          flipTimer = 1.6 + Math.random() * 1.1;
        }
        currentVel = baseAngularVel;
      }

      wheelAngle = normalizeAngle(wheelAngle + currentVel * dt);
    }

    if (wheelBump > 0) wheelBump = Math.max(0, wheelBump - dt * 5);

    // 2) 발사된 침 이동 & 명중/충돌 판정
    if (flyingPin && !isGameOverTransition) {
      flyingPin.y -= 1750 * dt;
      const impactY = cy + radius;

      if (flyingPin.y <= impactY) {
        flyingPin = null;
        // 회전판 하단 정중앙(Math.PI / 2) 기준 로컬 각도 변환
        const impactLocalAngle = normalizeAngle(Math.PI / 2 - wheelAngle);

        // 기존에 꽂힌 침과 충돌 검사
        const collidedIdx = stuckPins.findIndex(
          p => Math.abs(shortestAngleDiff(impactLocalAngle, p.angle)) < COLLISION_ARC
        );

        if (collidedIdx !== -1) {
          // 충돌 발생! PX26 달팽이 방패 보유 시 기존 침 파괴 후 계속 진행
          if (shieldCharges > 0) {
            shieldCharges--;
            const sBadge = document.getElementById('s2-shield-badge');
            if (sBadge) sBadge.innerText = '';
            stuckPins.splice(collidedIdx, 1);
            playSfx('waveClear');
            if (navigator.vibrate) navigator.vibrate([30, 20, 50]);
            spawnFloatMsg(cx, impactY + 28, english ? '🐌 SNAIL SHIELD SAVED!' : '🐌 달팽이 방패 방어!', '#00ff66');
          } else {
            triggerCollisionGameOver(cx, impactY + 24);
          }
        } else {
          // 명중 성공!
          stuckPins.push({ angle: impactLocalAngle, isPreset: false });
          combo++;
          totalNeedlesStuck++;
          needlesRemaining--;
          wheelBump = 1.0;

          playSfx('stick', combo);
          if (navigator.vibrate) navigator.vibrate(18);

          const waveMult = isVipWave ? 2 : 1;
          const rawGain = (110 + Math.min(220, combo * 12)) * waveMult;
          const gain = Math.round(rawGain * scoreMult);
          engine.totalScore += gain;
          engine.updateHud('∞', combo, combo > 1 && combo % 5 === 0);
          updateTopHud();

          spawnFloatMsg(cx + 42, impactY + 20, `+${gain}`, isVipWave ? '#00f3ff' : '#4ade80');

          // 웨이브 목표 개수 모두 꽂았을 때!
          if (needlesRemaining <= 0) {
            isWaveTransition = true;
            playSfx('waveClear');
            if (navigator.vibrate) navigator.vibrate([35, 25, 60]);

            const clearBonus = Math.round((250 + waveNum * 50) * waveMult * scoreMult);
            engine.totalScore += clearBonus;
            engine.updateHud('∞', combo, true);

            spawnBurstParticles(cx, cy, theme.ring);
            spawnFloatMsg(
              cx,
              cy - radius - 22,
              english ? `🎉 WAVE ${waveNum} CLEAR! +${clearBonus}` : `🎉 WAVE ${waveNum} 돌파! +${clearBonus}`,
              '#ffeb3b'
            );

            setTimeout(() => {
              if (!isStageEnded && !isGameOverTransition) {
                isWaveTransition = false;
                setupWave(waveNum + 1);
              }
            }, 340);
          }
        }
      }
    }

    // 3) 튕겨나가는 실패 침 물리 업데이트
    if (deflectedPin) {
      deflectedPin.x += deflectedPin.vx * dt;
      deflectedPin.y += deflectedPin.vy * dt;
      deflectedPin.vy += 900 * dt;
      deflectedPin.rot += deflectedPin.vrot * dt;
    }

    // ==========================================
    // 캔버스 그리기 시작
    // ==========================================
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // A) 왼쪽 하단 남은 침 개수 인디케이터 (세로 도트 스택)
    const maxDisplay = Math.min(11, 5 + waveNum);
    for (let i = 0; i < maxDisplay; i++) {
      const dotY = h - 92 - i * 16;
      const isAvail = i < needlesRemaining;
      ctx.beginPath();
      ctx.roundRect(18, dotY, 22, 9, 4);
      ctx.fillStyle = isAvail ? (isVipWave ? '#00f3ff' : '#fbbf24') : 'rgba(255,255,255,0.12)';
      ctx.fill();
    }

    // B) 회전판에 이미 꽂혀 있는 침들 그리기
    const drawRadius = radius - wheelBump * 5;
    stuckPins.forEach(p => {
      const worldAng = wheelAngle + p.angle;
      const cos = Math.cos(worldAng);
      const sin = Math.sin(worldAng);

      const x1 = cx + cos * (drawRadius - 4);
      const y1 = cy + sin * (drawRadius - 4);
      const x2 = cx + cos * (drawRadius + PIN_LENGTH);
      const y2 = cy + sin * (drawRadius + PIN_LENGTH);

      // 침 몸통
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = p.isPreset ? '#94a3b8' : '#fde047';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 침 손잡이 구슬
      ctx.beginPath();
      ctx.arc(x2, y2, 6.5, 0, TWO_PI);
      ctx.fillStyle = p.isPreset ? '#64748b' : (isVipWave ? '#00f3ff' : '#f59e0b');
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // C) 중앙 약재판 코어
    if (!isWaveTransition) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(wheelAngle);

      // 외곽 네온 글로우
      ctx.shadowColor = theme.ring;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(0, 0, drawRadius, 0, TWO_PI);
      ctx.fillStyle = theme.fill;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = theme.ring;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 내부 회전 기준선 (회전 속도와 방향을 직관적으로 인지하도록 돕는 문양)
      ctx.beginPath();
      ctx.arc(0, 0, drawRadius * 0.72, 0, TWO_PI);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let k = 0; k < 4; k++) {
        const markAng = (Math.PI / 2) * k;
        ctx.beginPath();
        ctx.moveTo(Math.cos(markAng) * (drawRadius * 0.52), Math.sin(markAng) * (drawRadius * 0.52));
        ctx.lineTo(Math.cos(markAng) * (drawRadius * 0.88), Math.sin(markAng) * (drawRadius * 0.88));
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.restore();

      // 중앙 아이콘 & 남은 침 숫자
      ctx.font = '30px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(theme.icon, cx, cy - 11);

      ctx.font = 'bold 20px "Black Han Sans", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${needlesRemaining}`, cx, cy + 17);
    }

    // D) 발사 중인 침 또는 하단 대기 침 그리기
    const drawReadyNeedle = (nx, ny) => {
      ctx.save();
      ctx.shadowColor = '#fbbf24';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(nx, ny);
      ctx.lineTo(nx, ny + PIN_LENGTH);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // 침 끝 화살촉
      ctx.beginPath();
      ctx.moveTo(nx, ny - 6);
      ctx.lineTo(nx - 5, ny + 6);
      ctx.lineTo(nx + 5, ny + 6);
      ctx.closePath();
      ctx.fillStyle = '#00f3ff';
      ctx.fill();

      // 하단 손잡이
      ctx.beginPath();
      ctx.arc(nx, ny + PIN_LENGTH, 7.5, 0, TWO_PI);
      ctx.fillStyle = isVipWave ? '#00f3ff' : '#f59e0b';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    };

    if (flyingPin && !isGameOverTransition) {
      drawReadyNeedle(cx, flyingPin.y);
    } else if (!isGameOverTransition && !isWaveTransition && needlesRemaining > 0) {
      drawReadyNeedle(cx, h - 116);
    }

    // E) 튕겨나가는 실패 침 그리기
    if (deflectedPin) {
      ctx.save();
      ctx.translate(deflectedPin.x, deflectedPin.y);
      ctx.rotate(deflectedPin.rot);
      ctx.beginPath();
      ctx.moveTo(0, -25);
      ctx.lineTo(0, 25);
      ctx.strokeStyle = '#ff0055';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // F) 웨이브 클리어 폭발 파티클
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.alpha -= dt * 2.6;
      if (pt.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.alpha);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, TWO_PI);
      ctx.fillStyle = pt.color;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    rafId = requestAnimationFrame(renderLoop);
  };

  // ==========================================
  // 8. 4.6초 오프닝 컷신 실행
  // ==========================================
  const beginGameplay = () => {
    if (isGameActive || isStageEnded) return;
    isGameActive = true;
    cutsceneTimers.forEach(t => clearTimeout(t));
    const cs = document.getElementById('s2-cutscene');
    if (cs) cs.remove();

    playSfx('stick', 3);
    setupWave(1);
    lastFrameTime = 0;
    rafId = requestAnimationFrame(renderLoop);
  };

  const cutsceneEl = document.getElementById('s2-cutscene');
  if (cutsceneEl) {
    cutsceneEl.onpointerdown = (e) => {
      e.stopPropagation();
      beginGameplay();
    };

    cutsceneTimers.push(setTimeout(() => {
      if (isGameActive || isStageEnded) return;
      playSfx('fire');
      if (navigator.vibrate) navigator.vibrate([50, 30, 80]);
      const b1 = document.getElementById('s2-cs-beat1');
      const b2 = document.getElementById('s2-cs-beat2');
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