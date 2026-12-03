GameEngine.registerStage(1, {
  badge: "STAGE 1 · K-SHAMANISM (영혼 결계 돌파 서바이벌)",
  title: "Spirit Ward Escape: Slap Talismans Through the Gaps!",
  titleKo: "미영의 점집 대소동: 회전 결계 돌파 & 영혼 부적 봉인!",
  descEn: "No time limit! Miyoung (Fortune Master) broke the forbidden seal—trapping escaped spirits inside the Grim Reaper's rotating talisman wards!\nTap anywhere when a ward's gap (and escaping ghost) aligns with the 12 o'clock thread to fire a Golden Talisman (🧧) and send them to the Grim Reaper (🎩)!",
  descKo: "시간 제한 없음! 미영(Fortune Master)이 금지된 부적을 건드려 영혼들이 저승사자의 회전 결계 속으로 탈출했습니다!\n결계 고리의 빈틈(탈출 영혼 👻)이 12시 점선에 올 때 터치해 황금 부적(🧧)을 날려 봉인하고 저승사자(🎩) 명부로 압송하세요!",
  ruleEn: "No Time Limit · Shoot Talismans (🧧) Into Gaps (👻) · Hit Ward Wall = Game Over!",
  ruleKo: "시간 제한 없음 · 12시 빈틈 영혼(👻)에 부적(🧧) 명중 · 결계 벽 충돌 시 종료!",
  hint: "No timer! Tap when the spirit in the ring gap aligns at 12 o'clock!"
}, (engine) => {
  if (window._stage1Cleanup) window._stage1Cleanup();
  engine.clearLoops();

  const area = document.getElementById('play-area');
  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';
  const english = isEn();

  // ==========================================
  // 1. 무당 방울 & 부적 타격 음계 상승 사운드 (Web Audio)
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

      if (type === 'seal') {
        const freq = SCALE[step % SCALE.length];
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.1);
        gain.gain.setValueAtTime(0.24, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === 'multi') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.setValueAtTime(880.00, now + 0.06);
        osc.frequency.setValueAtTime(1174.66, now + 0.12);
        gain.gain.setValueAtTime(0.26, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (type === 'awaken') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.5);
        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
        osc.start(now);
        osc.stop(now + 0.52);
      } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(46, now + 0.45);
        gain.gain.setValueAtTime(0.3, now);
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
  // 3. 샤머니즘 결계 고리 & 탈출 영혼 상태 변수
  // ==========================================
  const TWO_PI = Math.PI * 2;
  const AIM_ANGLE = -Math.PI / 2; // 12시 방향 고정
  const VISIBLE_RINGS = 5;

  // 오방색 네온 결계 팔레트
  const WARD_PALETTE = [
    { stroke: '#00f3ff', glow: 'rgba(0, 243, 255, 0.55)', rune: '封' },   // 청(방위)
    { stroke: '#ff0055', glow: 'rgba(255, 0, 85, 0.5)',   rune: '鬼' },   // 적(악령)
    { stroke: '#a855f7', glow: 'rgba(168, 85, 247, 0.5)', rune: '魂' },   // 자(영혼)
    { stroke: '#38bdf8', glow: 'rgba(56, 189, 248, 0.5)', rune: '勅' },   // 수(결계)
    { stroke: '#10b981', glow: 'rgba(16, 185, 129, 0.5)', rune: '靈' }    // 목(신령)
  ];

  const ESCAPED_SPIRITS = ['👻', '💀', '👿', '🧿'];

  let combo = 0;
  let sealedSoulsCount = 0;
  let ringSeqCounter = 0;
  let isGameActive = false;
  let isStageEnded = false;
  let isGameOverTransition = false;

  // 회전 결계 배열 (0번이 가장 안쪽 타겟 결계)
  let rings = [];
  let brokenRings = [];   // { radius, angle, gapHalf, color, alpha }
  let capturedSouls = []; // 봉인되어 저승사자 명부(상단)로 빨려 올라가는 영혼 { x, y, targetY, icon, alpha }
  let sparks = [];        // 부적 파편 & 도깨비불 스파크
  let embers = [];        // 배경 부유 도깨비불 입자
  let bgRunicAngle = 0;
  let reaperPulse = 0;

  // 중앙에서 12시로 발사되는 황금 부적 상태
  let talismanState = 'READY'; // 'READY' | 'SHOOTING'
  let talismanDist = 0;
  let shotPierceCount = 0;
  let lastFrameTime = 0;

  let rafId = null;
  let cutsceneTimers = [];

  const handleKeyDown = (e) => {
    if (!isGameActive || isStageEnded || isGameOverTransition) return;
    if ((e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowUp') && !e.repeat) {
      e.preventDefault();
      fireTalisman();
    }
  };
  window.addEventListener('keydown', handleKeyDown);

  window._stage1Cleanup = () => {
    isStageEnded = true;
    window.removeEventListener('keydown', handleKeyDown);
    if (rafId) cancelAnimationFrame(rafId);
    cutsceneTimers.forEach(t => clearTimeout(t));
  };

  engine.updateHud('∞', combo);

  // ==========================================
  // 4. 화면 UI 구성 (4.6초 오프닝 컷신 + 영혼 결계 캔버스)
  // ==========================================
  area.innerHTML = `
    <style>
      @keyframes csProgress1 {
        0% { width: 0%; }
        100% { width: 100%; }
      }
      @keyframes handReach1 {
        0% { transform: translate(-48px, 24px) scale(0.85); opacity: 0.4; }
        65% { transform: translate(-12px, 6px) scale(1); opacity: 1; }
        100% { transform: translate(4px, 0px) scale(1.15); opacity: 1; }
      }
      @keyframes talismanCrack1 {
        0% { transform: scale(1) rotate(0deg); filter: brightness(1); }
        50% { transform: scale(1.4) rotate(-14deg); filter: brightness(2.8) drop-shadow(0 0 28px #ff0055); }
        100% { transform: scale(0.2) rotate(25deg); opacity: 0; }
      }
      @keyframes reaperRise1 {
        0% { transform: translateY(45px) scale(0.5); opacity: 0; }
        60% { transform: translateY(-6px) scale(1.1); opacity: 1; }
        100% { transform: translateY(0) scale(1); opacity: 1; }
      }
      @keyframes spiritFloat1A { 0% { transform: translate(0,0) scale(0.3); opacity: 0; } 25% { opacity: 1; } 100% { transform: translate(-110px, -95px) scale(1.25); opacity: 0.95; } }
      @keyframes spiritFloat1B { 0% { transform: translate(0,0) scale(0.3); opacity: 0; } 25% { opacity: 1; } 100% { transform: translate(110px, -85px) scale(1.25); opacity: 0.95; } }
      @keyframes spiritFloat1C { 0% { transform: translate(0,0) scale(0.3); opacity: 0; } 25% { opacity: 1; } 100% { transform: translate(-95px, 65px) scale(1.15); opacity: 0.95; } }
      @keyframes spiritFloat1D { 0% { transform: translate(0,0) scale(0.3); opacity: 0; } 25% { opacity: 1; } 100% { transform: translate(95px, 70px) scale(1.15); opacity: 0.95; } }
    </style>

    <!-- [오프닝 컷신] 총 4.6초: 1장면(2.2초) -> 2장면(2.4초) -->
    <div id="s1-cutscene" style="
      position: absolute; inset: 0; z-index: 140;
      background: radial-gradient(circle at 50% 45%, #2e1065 0%, #05050a 82%);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 20px; text-align: center; cursor: pointer;
    ">
      <div style="position:relative; width:100%; max-width:320px; min-height:250px; display:flex; flex-direction:column; align-items:center; justify-content:center;">
        
        <!-- SCENE 1 (0.0s ~ 2.2s): 미영이 점집에서 금지된 부적을 건드리는 장면 -->
        <div id="cs-beat1" style="display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="font-size:0.78rem; font-weight:900; color:#ffeb3b; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(255,235,59,0.5); margin-bottom:16px;">
            ${english ? '🔮 SCENE 1/2 · Fortune Teller Shop' : '🔮 장면 1/2 · 신년 운세 점집'}
          </div>

          <div style="position:relative; display:flex; align-items:center; justify-content:center; gap:16px; margin-bottom:16px;">
            <div style="display:flex; flex-direction:column; align-items:center;">
              ${window.renderExecAvatar('miyoung', 88)}
              <span style="font-size:0.72rem; font-weight:900; color:#e879f9; margin-top:4px;">미영 (Fortune Master)</span>
            </div>

            <div style="font-size:2.4rem; animation: handReach1 1.5s ease-out forwards;">👉</div>

            <div style="display:flex; flex-direction:column; align-items:center;">
              <div id="cs-talisman" style="font-size:4rem; line-height:1; filter:drop-shadow(0 0 20px #ff0055);">📜🚫</div>
              <span style="font-size:0.72rem; font-weight:900; color:#ff80ab; margin-top:4px;">
                ${english ? 'FORBIDDEN SEAL' : '금지된 봉인 부적'}
              </span>
            </div>
          </div>

          <div style="background:rgba(15, 23, 42, 0.88); border:1.5px solid #a855f7; border-radius:14px; padding:11px 16px; font-size:0.92rem; font-weight:900; color:#fff; line-height:1.45; word-break:keep-all;">
            ${english
              ? '"Wishing for a mega 2027!<br><span style="color:#ffeb3b;">Ooh, what happens if I touch this?</span>"'
              : '"2027년 대박 기원! 어?<br><span style="color:#ffeb3b;">이 빛나는 부적을 건드리면 어떻게 되지?</span>"'}
          </div>
        </div>

        <!-- SCENE 2 (2.2s ~ 4.6s): 저승사자 각성 & 회전 영혼 결계 발동 -->
        <div id="cs-beat2" class="hidden" style="position:relative; display:flex; flex-direction:column; align-items:center; width:100%;">
          <div style="position:absolute; font-size:2.5rem; animation: spiritFloat1A 2.1s ease-out forwards;">👻</div>
          <div style="position:absolute; font-size:2.5rem; animation: spiritFloat1B 2.1s ease-out forwards;">💀</div>
          <div style="position:absolute; font-size:2.3rem; animation: spiritFloat1C 2.1s ease-out forwards;">👿</div>
          <div style="position:absolute; font-size:2.3rem; animation: spiritFloat1D 2.1s ease-out forwards;">👻</div>

          <div style="font-size:0.78rem; font-weight:900; color:#38bdf8; background:rgba(0,0,0,0.7); padding:5px 14px; border-radius:999px; border:1px solid rgba(56,189,248,0.5); margin-bottom:12px;">
            ${english ? '⚡ SCENE 2/2 · SEAL BROKEN!' : '⚡ 장면 2/2 · 봉인 해제 대참사!'}
          </div>

          <div style="animation: reaperRise1 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2) forwards; text-align:center;">
            <div style="font-size:4.1rem; line-height:0.9; filter:drop-shadow(0 0 24px #00f3ff);">🎩</div>
            <div style="font-size:3.6rem; line-height:0.85;">👤</div>
          </div>

          <div style="margin-top:14px; background:#ff0055; color:#fff; font-size:0.92rem; font-weight:900; padding:8px 16px; border-radius:14px; box-shadow:0 0 24px rgba(255,0,85,0.75); line-height:1.35; word-break:keep-all;">
            ${english
              ? '🚨 GRIM REAPER AWAKENED!<br>FIRE TALISMANS AT ESCAPING SPIRITS!'
              : '🚨 저승사자가 깨어나 영혼들이 탈출했다!<br>결계 빈틈의 영혼(👻)에 부적(🧧)을 꽂아 봉인하라!'}
          </div>
        </div>
      </div>

      <div style="position:absolute; bottom:18px; width:82%; max-width:300px;">
        <div style="width:100%; height:4px; background:rgba(255,255,255,0.15); border-radius:999px; overflow:hidden; margin-bottom:8px;">
          <div style="height:100%; background:#00f3ff; animation: csProgress1 4.6s linear forwards;"></div>
        </div>
        <div style="font-size:0.74rem; color:#cbd5e1; font-weight:700;">
          ${english ? 'TAP ANYWHERE TO SKIP ⏭' : '화면을 터치하면 바로 시작 ⏭'}
        </div>
      </div>
    </div>

    <!-- 상단 서바이벌 상태바 -->
    <div style="position:absolute; top:0; left:0; width:100%; height:36px; z-index:30; background:#05070e; border-bottom:1px solid rgba(0,243,255,0.25); padding:0 12px; display:flex; align-items:center; justify-content:space-between;">
      <span id="s1-sealed-badge" style="font-size:0.8rem; font-weight:900; color:#00f3ff;">
        🧧 0 SEALED
      </span>
      <span id="s1-status-pill" style="font-size:0.72rem; font-weight:900; color:#ffeb3b;">
        ${english ? 'SURVIVAL · SEAL GHOSTS IN GAPS!' : '서바이벌 · 12시 영혼(👻)에 부적 발사!'}
      </span>
      <span id="s1-shield-badge" style="font-size:0.7rem; font-weight:900; color:#00ff66;">
        ${shieldCharges > 0 ? '🐌방패(1회)' : ''}
      </span>
    </div>

    <!-- 메인 샤머니즘 영혼 결계 아레나 -->
    <div id="s1-arena" style="
      position: absolute; top: 36px; bottom: 0; left: 0; right: 0;
      background: radial-gradient(circle at 50% 58%, #1d103b 0%, #090714 68%, #030308 100%);
      overflow: hidden; touch-action: none; cursor: pointer;
    ">
      <canvas id="s1-canvas" style="width:100%; height:100%; display:block;"></canvas>
      <div id="s1-fx-layer" style="position:absolute; inset:0; pointer-events:none; z-index:45;"></div>

      <div style="position:absolute; bottom:12px; left:50%; transform:translateX(-50%); background:rgba(0,0,0,0.72); border:1px solid rgba(250,204,21,0.45); padding:5px 16px; border-radius:999px; font-size:0.74rem; font-weight:900; color:#fef08a; white-space:nowrap; pointer-events:none; z-index:40;">
        🧧 ${english ? 'TAP WHEN GHOST GAP HITS 12 O’CLOCK!' : '결계 틈의 영혼(👻)이 12시에 올 때 터치!'}
      </div>
    </div>
  `;

  const arena = document.getElementById('s1-arena');
  const canvas = document.getElementById('s1-canvas');
  const ctx = canvas.getContext('2d');
  const fxLayer = document.getElementById('s1-fx-layer');
  const sealedBadge = document.getElementById('s1-sealed-badge');
  const statusPill = document.getElementById('s1-status-pill');

  // ==========================================
  // 5. 각도 유틸리티 & 영혼 결계 생성기
  // ==========================================
  const normalizeAngle = (a) => ((a % TWO_PI) + TWO_PI) % TWO_PI;
  const shortestAngleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  const createSpiritWardRing = (seqNum, startRadius) => {
    const isVip = (seqNum > 0 && seqNum % 5 === 0);
    const speedMag = 2.1 + Math.min(2.4, seqNum * 0.13);
    const dir = (seqNum % 2 === 0) ? 1 : -1;
    // 결계 고리의 뚫린 틈 크기 (영혼이 들어갈 공간 확보)
    const gapHalf = Math.max(0.38, 0.68 - seqNum * 0.015);

    let initAngle = Math.random() * TWO_PI;
    if (seqNum === 0) {
      initAngle = normalizeAngle(AIM_ANGLE + (Math.random() < 0.5 ? 1.35 : -1.35));
    }

    const spiritIcon = isVip
      ? '👹'
      : ESCAPED_SPIRITS[seqNum % ESCAPED_SPIRITS.length];

    return {
      seq: seqNum,
      isVip,
      spiritIcon,
      angle: initAngle,
      vel: dir * speedMag,
      gapHalf,
      currentRadius: startRadius,
      targetRadius: startRadius
    };
  };

  const initWardsAndEmbers = () => {
    const w = arena.clientWidth || 360;
    const h = arena.clientHeight || 440;
    const baseR = Math.min(w, h) * 0.215;
    const stepR = Math.min(w, h) * 0.088;

    rings = [];
    ringSeqCounter = 0;
    for (let i = 0; i < VISIBLE_RINGS; i++) {
      const r = baseR + i * stepR;
      rings.push(createSpiritWardRing(ringSeqCounter++, r));
    }

    embers = [];
    for (let i = 0; i < 32; i++) {
      embers.push({
        x: Math.random(),
        y: Math.random(),
        size: 1.4 + Math.random() * 2.2,
        speedY: 0.02 + Math.random() * 0.04,
        color: Math.random() < 0.5 ? 'rgba(0, 243, 255, 0.35)' : 'rgba(168, 85, 247, 0.35)'
      });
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
    setTimeout(() => el.remove(), 620);
  };

  const spawnTalismanSparks = (x, y, color, count = 18) => {
    for (let i = 0; i < count; i++) {
      const ang = (TWO_PI * i) / count + Math.random() * 0.25;
      const spd = 110 + Math.random() * 220;
      sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 1.0,
        color,
        size: 3 + Math.random() * 4
      });
    }
  };

  // ==========================================
  // 6. 결계 벽 충돌 게임 오버 & 부적 발사 로직
  // ==========================================
  const triggerWardCrashGameOver = (hitX, hitY) => {
    isGameOverTransition = true;
    talismanState = 'READY';
    talismanDist = 0;
    playSfx('gameover');
    if (navigator.vibrate) navigator.vibrate([90, 40, 150]);
    engine.triggerShake();

    spawnTalismanSparks(hitX, hitY, '#ff0055', 28);

    const banner = document.createElement('div');
    banner.style.cssText = `
      position: absolute; top: 46%; left: 50%; transform: translate(-50%, -50%);
      background: rgba(5, 7, 15, 0.94); border: 2.5px solid #ff0055;
      border-radius: 18px; padding: 16px 24px; text-align: center; z-index: 80;
      box-shadow: 0 0 30px rgba(255, 0, 85, 0.65); white-space: nowrap;
    `;
    banner.innerHTML = `
      <div style="font-size:0.76rem; font-family:monospace; font-weight:900; color:#ff0055; margin-bottom:4px;">
        ${english ? 'TALISMAN BURNED ON THE WARD!' : '부적이 결계 벽에 부딪혀 소멸했습니다!'}
      </div>
      <div style="font-size:1.45rem; font-weight:900; color:#ffeb3b;">
        🧧 ${sealedSoulsCount} ${english ? 'SOULS SEALED!' : '마리 영혼 봉인!'}
      </div>
    `;
    fxLayer.appendChild(banner);

    setTimeout(() => {
      if (!isStageEnded) {
        window._stage1Cleanup();
        engine.nextStageOrEnd();
      }
    }, 1050);
  };

  const fireTalisman = () => {
    if (!isGameActive || isStageEnded || isGameOverTransition) return;
    if (talismanState !== 'READY') return;

    talismanState = 'SHOOTING';
    talismanDist = 0;
    shotPierceCount = 0;
  };

  arena.onpointerdown = (e) => {
    e.preventDefault();
    fireTalisman();
  };

  // ==========================================
  // 7. 60fps 샤머니즘 고해상도 캔버스 물리 & 렌더링 루프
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
    const cy = h * 0.58;
    const baseR = Math.min(w, h) * 0.215;
    const stepR = Math.min(w, h) * 0.088;
    const reaperY = Math.max(46, cy - baseR - stepR * 3.15);

    bgRunicAngle += 0.25 * dt;
    if (reaperPulse > 0) reaperPulse = Math.max(0, reaperPulse - dt * 3.5);

    // 1) 결계 고리 회전 및 반지름 보간
    rings.forEach((r, idx) => {
      r.targetRadius = baseR + idx * stepR;
      r.currentRadius += (r.targetRadius - r.currentRadius) * Math.min(1, dt * 14);
      if (isGameActive && !isGameOverTransition) {
        r.angle = normalizeAngle(r.angle + r.vel * dt);
      }
    });

    // 2) 발사된 황금 부적(🧧)의 결계 빈틈(영혼) 명중 / 벽 충돌 판정
    if (isGameActive && talismanState === 'SHOOTING' && !isGameOverTransition && rings.length > 0) {
      talismanDist += 1800 * dt;

      while (rings.length > 0 && talismanDist >= rings[0].currentRadius) {
        const frontRing = rings[0];
        const diff = Math.abs(shortestAngleDiff(frontRing.angle, AIM_ANGLE));
        const margin = 0.06;

        if (diff <= frontRing.gapHalf + margin) {
          // 영혼 봉인 성공!
          shotPierceCount++;
          combo++;
          sealedSoulsCount++;
          reaperPulse = 1.0;
          if (sealedBadge) sealedBadge.innerText = `🧧 ${sealedSoulsCount} SEALED`;

          const pal = frontRing.isVip
            ? { stroke: '#ffeb3b', glow: 'rgba(255, 235, 59, 0.75)' }
            : WARD_PALETTE[frontRing.seq % WARD_PALETTE.length];

          const hitY = cy - frontRing.currentRadius;

          // 깨지는 결계 고리 이펙트
          brokenRings.push({
            radius: frontRing.currentRadius,
            angle: frontRing.angle,
            gapHalf: frontRing.gapHalf,
            color: pal.stroke,
            alpha: 0.95
          });

          // 부적이 붙어 저승사자 명부(상단)로 끌려 올라가는 영혼 연출
          capturedSouls.push({
            x: cx,
            y: hitY,
            targetY: reaperY + 12,
            icon: frontRing.spiritIcon,
            alpha: 1.0
          });

          spawnTalismanSparks(cx, hitY, pal.stroke, 14);

          const vipMult = frontRing.isVip ? 2 : 1;
          const multiMult = shotPierceCount >= 2 ? shotPierceCount : 1;
          const rawGain = (110 + Math.min(200, combo * 10)) * vipMult * multiMult;
          const gain = Math.round(rawGain * scoreMult);
          engine.totalScore += gain;
          engine.updateHud('∞', combo, shotPierceCount >= 2 || (combo > 1 && combo % 5 === 0));

          if (shotPierceCount >= 2) {
            playSfx('multi');
            if (navigator.vibrate) navigator.vibrate([25, 20, 45]);
            spawnFloatMsg(cx, hitY - 22, english ? `⚡ ${shotPierceCount}X SOUL SEAL! +${gain}` : `⚡ ${shotPierceCount}연속 영혼 봉인! +${gain}`, '#ffeb3b');
          } else {
            playSfx('seal', combo);
            if (navigator.vibrate) navigator.vibrate(16);
            const label = frontRing.isVip
              ? (english ? `👹 DEMON SEALED! +${gain}` : `👹 대악령 봉인! +${gain}`)
              : `🧧 +${gain}`;
            spawnFloatMsg(cx + 38, hitY - 14, label, frontRing.isVip ? '#ffeb3b' : '#00f3ff');
          }

          // 안쪽 고리 제거 후 외곽 새 결계 추가
          rings.shift();
          rings.push(createSpiritWardRing(ringSeqCounter++, baseR + VISIBLE_RINGS * stepR));

          // 다음 고리의 틈(영혼)도 12시에 겹쳐 있으면 연속 관통, 아니면 발사대 복귀
          const nextRing = rings[0];
          const nextDiff = Math.abs(shortestAngleDiff(nextRing.angle, AIM_ANGLE));
          if (nextDiff > nextRing.gapHalf + margin) {
            talismanState = 'READY';
            talismanDist = 0;
            break;
          }
        } else {
          // 결계 벽에 충돌!
          const hitY = cy - frontRing.currentRadius;

          if (shieldCharges > 0) {
            shieldCharges--;
            const sBadge = document.getElementById('s1-shield-badge');
            if (sBadge) sBadge.innerText = '';
            playSfx('multi');
            if (navigator.vibrate) navigator.vibrate([35, 20, 55]);

            brokenRings.push({
              radius: frontRing.currentRadius,
              angle: frontRing.angle,
              gapHalf: frontRing.gapHalf,
              color: '#00ff66',
              alpha: 1.0
            });
            rings.shift();
            rings.push(createSpiritWardRing(ringSeqCounter++, baseR + VISIBLE_RINGS * stepR));

            talismanState = 'READY';
            talismanDist = 0;
            spawnFloatMsg(cx, hitY - 20, english ? '🐌 SNAIL SHIELD SAVED!' : '🐌 달팽이 방패 돌파!', '#00ff66');
            break;
          }

          triggerWardCrashGameOver(cx, hitY);
          break;
        }
      }
    }

    // ==========================================
    // 캔버스 그리기 시작
    // ==========================================
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    // A) 배경 도깨비불 부유 입자
    embers.forEach(em => {
      em.y -= em.speedY * dt;
      if (em.y < 0) em.y = 1;
      ctx.beginPath();
      ctx.arc(em.x * w, em.y * h, em.size, 0, TWO_PI);
      ctx.fillStyle = em.color;
      ctx.fill();
    });

    // B) 배경 은은한 회전 팔괘(八괘) 신당 문양
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(bgRunicAngle);
    ctx.beginPath();
    ctx.arc(0, 0, baseR + stepR * 3.2, 0, TWO_PI);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 10]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // C) 12시 최상단: 깨어난 저승사자 & 명부 포탈 + 봉인 카운트
    ctx.save();
    const scaleBoost = 1 + reaperPulse * 0.16;
    ctx.translate(cx, reaperY);
    ctx.scale(scaleBoost, scaleBoost);

    // 저승사자 뒤쪽 푸른 영혼 오라
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, TWO_PI);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 243, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎩', 0, -4);

    ctx.font = '900 16px "Black Han Sans", sans-serif';
    ctx.fillStyle = '#ffeb3b';
    ctx.fillText(`${sealedSoulsCount}`, 0, 18);
    ctx.restore();

    // D) 12시 방향 신당 금줄(점선 조준선)
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([4, 7]);
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx, reaperY + 32);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // E) 동심원 회전 영혼 결계 & 빈틈 속 탈출 영혼 렌더링
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      const isInnermost = (i === 0);
      const pal = r.isVip
        ? { stroke: '#ffeb3b', glow: 'rgba(255, 235, 59, 0.7)' }
        : WARD_PALETTE[r.seq % WARD_PALETTE.length];

      const startArc = r.angle + r.gapHalf;
      const endArc = r.angle + TWO_PI - r.gapHalf;
      const ringAlpha = isInnermost ? 1.0 : Math.max(0.32, 0.85 - i * 0.14);

      // 1) 결계 고리 실선 (부적 방어벽)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r.currentRadius, startArc, endArc);
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = isInnermost ? 10 : 7;
      ctx.lineCap = 'round';
      ctx.globalAlpha = ringAlpha;
      ctx.shadowColor = pal.glow;
      ctx.shadowBlur = isInnermost ? 22 : 10;
      ctx.stroke();

      // 2) 결계 벽 양 끝의 도깨비불/봉인 매듭 점
      const p1x = cx + Math.cos(startArc) * r.currentRadius;
      const p1y = cy + Math.sin(startArc) * r.currentRadius;
      const p2x = cx + Math.cos(endArc) * r.currentRadius;
      const p2y = cy + Math.sin(endArc) * r.currentRadius;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p1x, p1y, isInnermost ? 4.5 : 3, 0, TWO_PI);
      ctx.arc(p2x, p2y, isInnermost ? 4.5 : 3, 0, TWO_PI);
      ctx.fill();
      ctx.restore();

      // 3) 결계 빈틈(r.angle) 속에서 탈출을 시도하는 영혼 아이콘!
      const gx = cx + Math.cos(r.angle) * r.currentRadius;
      const gy = cy + Math.sin(r.angle) * r.currentRadius;

      ctx.save();
      ctx.globalAlpha = isInnermost ? 1.0 : Math.max(0.45, 0.9 - i * 0.14);
      ctx.font = isInnermost ? '24px sans-serif' : '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(r.spiritIcon, gx, gy);
      ctx.restore();
    }

    // F) 돌파된 결계 확산 소멸 이펙트
    for (let i = brokenRings.length - 1; i >= 0; i--) {
      const br = brokenRings[i];
      br.radius += 150 * dt;
      br.alpha -= 3.2 * dt;
      if (br.alpha <= 0) {
        brokenRings.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, br.radius, br.angle + br.gapHalf, br.angle + TWO_PI - br.gapHalf);
      ctx.strokeStyle = br.color;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.globalAlpha = Math.max(0, br.alpha);
      ctx.stroke();
      ctx.restore();
    }

    // G) 부적이 붙어 저승사자 명부로 빨려 올라가는 영혼 애니메이션
    for (let i = capturedSouls.length - 1; i >= 0; i--) {
      const cs = capturedSouls[i];
      cs.y += (cs.targetY - cs.y) * Math.min(1, dt * 11);
      cs.alpha -= dt * 1.9;
      if (cs.alpha <= 0.05) {
        capturedSouls.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, cs.alpha);
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(cs.icon, cs.x - 8, cs.y);
      ctx.fillText('🧧', cs.x + 8, cs.y);
      ctx.restore();
    }

    // H) 중앙 신당 발사대 & 황금 부적 (장전 / 발사)
    ctx.save();
    // 신당 발사대 원형 진법
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, TWO_PI);
    ctx.fillStyle = 'rgba(255, 0, 85, 0.22)';
    ctx.fill();
    ctx.strokeStyle = '#ffeb3b';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (!isGameOverTransition) {
      const talY = cy - talismanDist;
      ctx.shadowColor = '#ffeb3b';
      ctx.shadowBlur = 16;
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🧧', cx, talY);
    }
    ctx.restore();

    // I) 부적 파편 스파크 파티클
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
  // 8. 4.6초 오프닝 컷신 실행
  // ==========================================
  const beginGameplay = () => {
    if (isGameActive || isStageEnded) return;
    isGameActive = true;
    cutsceneTimers.forEach(t => clearTimeout(t));
    const cs = document.getElementById('s1-cutscene');
    if (cs) cs.remove();

    playSfx('seal', 3);
    initWardsAndEmbers();
    lastFrameTime = 0;
    rafId = requestAnimationFrame(renderLoop);
  };

  const cutsceneEl = document.getElementById('s1-cutscene');
  if (cutsceneEl) {
    cutsceneEl.onpointerdown = (e) => {
      e.stopPropagation();
      beginGameplay();
    };

    cutsceneTimers.push(setTimeout(() => {
      if (isGameActive || isStageEnded) return;
      const talisman = document.getElementById('cs-talisman');
      if (talisman) talisman.style.animation = 'talismanCrack1 0.4s forwards';
      playSfx('awaken');
      if (navigator.vibrate) navigator.vibrate([60, 40, 90]);

      cutsceneTimers.push(setTimeout(() => {
        if (isGameActive || isStageEnded) return;
        const b1 = document.getElementById('cs-beat1');
        const b2 = document.getElementById('cs-beat2');
        if (b1) b1.classList.add('hidden');
        if (b2) b2.classList.remove('hidden');
      }, 400));
    }, 1800));

    cutsceneTimers.push(setTimeout(() => {
      beginGameplay();
    }, 4600));
  } else {
    beginGameplay();
  }
});