const GameEngine = (() => {
  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbx_V8VQ8XwPSN37f6dtZZwiWOMIaYincOgI2zo_1TlkJIsdT0ciyEBkVipDtPUULvyU/exec";

  const stages = {};
  let currentStageNum = 1;
  let expandedStageNum = 1; // 현재 설명이 펼쳐진 스테이지 번호 (null이면 모두 접힘)
  let currentRankTab = 'total';
  let totalScore = 0;      // 현재 스테이지 점수
  let campaignScore = 0;   // 1→5 연속 진행 누적 점수
  let playerNickname = "";

  let gameLoop = null;
  let timerInterval = null;

  // DOM Elements
  const screenIntro = document.getElementById('screen-intro');
  const screenRanking = document.getElementById('screen-ranking');
  const screenGame = document.getElementById('screen-game');
  const screenResult = document.getElementById('screen-result');
  const stageList = document.getElementById('stage-list');
  const playArea = document.getElementById('play-area');
  
  const timeVal = document.getElementById('time-val');
  const scoreVal = document.getElementById('score-val');
  const comboVal = document.getElementById('combo-val');
  const comboToast = document.getElementById('combo-toast');

  const isEn = () => (localStorage.getItem('khunters_lang') || 'ko') === 'en';

  const escapeHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const stageUI = {
    1: {
      icon: '🔮',
      title: 'Stage 1 · K-Shamanism',
      guardian: '미영 / Miyoung (Fortune Master)',
      subKo: '미영(Fortune Master) · 회전 결계 탈출 & 부적 봉인',
      subEn: 'Miyoung (Fortune Master) · Spirit Ward Escape'
    },
    2: {
      icon: '🌿',
      title: 'Stage 2 · K-Medicine',
      guardian: 'Alexandre (Herbal Master)',
      subKo: 'Alexandre(Herbal Master) · 빈틈에 황금 침 꽂기',
      subEn: 'Alexandre (Herbal Master) · Golden Acupuncture Hit'
    },
    3: {
      icon: '🪖',
      title: 'Stage 3 · Army & PX',
      guardian: 'James (PX Commander)',
      subKo: 'James(PX Commander) · 비밀 PX 박스 무한 쌓기',
      subEn: 'James (PX Commander) · Endless PX Box Stack'
    },
    4: {
      icon: '🍻',
      title: 'Stage 4 · Somaek & MZ',
      guardian: 'Jim (Somaek Master)',
      subKo: 'Jim (Somaek Master) · 다단 폭탄주 도미노 연쇄 폭발',
      subEn: 'Jim (Somaek Master) · Multi-Tier Bomb Domino'
    },
    5: {
      icon: '🛡️',
      title: 'Stage 5 · K-Security',
      guardian: 'Gilles (for Cyber Guardian Jean-Marc)',
      subKo: 'Gilles(for Cyber Guardian) · 서울 바이러스 폭우 피하기',
      subEn: 'Gilles (for Cyber Guardian) · Cyber Rain Dodge'
    }
  };

  const STORY_BRIDGES = {
    1: {
      ko: "🧧 미영(Fortune Master)의 회전 결계를 돌파하고 탈출 영혼들을 봉인했습니다!\n하지만 기가 빨린 사람들이 한의원에 몰려 약재가 싹 동났습니다. 다음 수호자 Alexandre(Herbal Master)의 황금 침술을 도우러 가세요!",
      en: "🧧 You pierced Miyoung's rotating wards and sealed the escaped spirits!\nHowever, drained citizens flooded the Korean medicine clinic—wiping out all herbs. Go assist Alexandre (Herbal Master) next!"
    },
    2: {
      ko: "📍 Alexandre의 신들린 황금 침술로 직원들 기력 회복 완료!\n이제 사기와 보급을 책임지기 위해 James(PX Commander)가 비밀 PX 창고를 개방합니다. 보급품을 하늘 높이 쌓아 올리세요!",
      en: "📍 Employees recovered thanks to Alexandre's golden acupuncture!\nNow James (PX Commander) unlocks the secret PX vault. Stack the supplies sky-high!"
    },
    3: {
      ko: "📦 한약에 PX 보급까지 풀충전 완료!\n에너지 200%가 된 Jim (Somaek Master)이 소주·콜라·복분자·석류를 꺼내 들고 \"오늘 밤을 불태워!\"라며 다단 폭탄주 도미노 파티를 선언했습니다!",
      en: "📦 Fully recharged by herbs and PX supplies!\nAt 200% energy, Jim (Somaek Master) brings out Soju, Cola, Bokbunja & Pomegranate shots for a multi-tier domino party!"
    },
    4: {
      ko: "🚨 긴급 경보! Jim의 폭탄주 파티에 모두가 취한 사이,\nCyber Guardian Jean-Marc의 빈자리를 지키던 절친 Gilles의 방화벽 위로 바이러스 폭우가 쏟아집니다! 마지막 회피전에 투입되세요!",
      en: "🚨 ALERT! While everyone is tipsy from Jim's bomb shots,\nhackers rain viruses down on the firewall guarded by Gilles (for Cyber Guardian Jean-Marc)! Enter the final dodge!"
    },
    5: {
      ko: "🎉 SEOUL SAVED! 5명의 수호자와 함께 끝없는 위기를 버텨내고 서울 결계를 완벽히 사수했습니다!\n진정한 K-HUNTER여, 이제 2026 연말 파티를 마음껏 즐기세요!",
      en: "🎉 SEOUL SAVED! You survived every wave alongside all 5 guardians and defended Seoul!\nTrue K-HUNTER, enjoy the 2026 year-end party!"
    }
  };

  const TAB_TITLES = {
    total:  { ko: '👑 종합 TOP 10 요원', en: '👑 OVERALL TOP 10 AGENTS' },
    stage1: { ko: '🔮 STAGE 01 · 영혼 결계 TOP 10', en: '🔮 STAGE 01 · WARD TOP 10' },
    stage2: { ko: '🌿 STAGE 02 · 황금 침술 TOP 10', en: '🌿 STAGE 02 · NEEDLE TOP 10' },
    stage3: { ko: '🪖 STAGE 03 · PX 타워 TOP 10', en: '🪖 STAGE 03 · PX STACK TOP 10' },
    stage4: { ko: '🍻 STAGE 04 · 폭탄주 도미노 TOP 10', en: '🍻 STAGE 04 · SOMAEK TOP 10' },
    stage5: { ko: '🛡️ STAGE 05 · 바이러스 방어 TOP 10', en: '🛡️ STAGE 05 · DODGE TOP 10' }
  };

  const getSavedMultiplier = () => {
    const savedBuffs = JSON.parse(localStorage.getItem('khunters_buffs') || '[]');
    let mult = 1.0;
    savedBuffs.forEach(b => {
      if (b.id === 'sec_verified') mult += 0.3;
    });
    return mult;
  };

  const registerStage = (num, config, initFunc) => {
    stages[num] = { config, initFunc };
  };

  const showScreen = (screenEl) => {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    if (screenEl) screenEl.classList.add('active');
  };

  const removeGuideOverlay = () => {
    const existing = document.getElementById('mission-guide-overlay');
    if (existing) existing.remove();
  };

  const cleanupAllStages = () => {
    for (let i = 1; i <= 5; i++) {
      if (typeof window[`_stage${i}Cleanup`] === 'function') {
        window[`_stage${i}Cleanup`]();
      }
    }
  };

  const showIntro = () => {
    clearLoops();
    removeGuideOverlay();
    cleanupAllStages();
    totalScore = 0;
    campaignScore = 0;
    window._phase5Verified = false;
    expandedStageNum = currentStageNum;

    const savedNick = localStorage.getItem('vip2026_nickname');
    if (savedNick) document.getElementById('nickname').value = savedNick;

    renderStageList();
    if (typeof window.updatePersonalProgress === 'function') {
      window.updatePersonalProgress();
    }
    showScreen(screenIntro);
  };

  // 전용 랭킹 화면 열기
  const showRanking = (type = 'total') => {
    clearLoops();
    removeGuideOverlay();
    cleanupAllStages();
    currentRankTab = type;

    if (typeof window.updatePersonalProgress === 'function') {
      window.updatePersonalProgress();
    }
    if (typeof window.renderAgentCardAvatar === 'function') {
      window.renderAgentCardAvatar();
    }

    document.querySelectorAll('.rank-tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === type);
    });

    showScreen(screenRanking);
    loadRankings(type);
  };

  // 스테이지 목록 + 바로 아래 인라인 아코디언 설명(접기/펼치기) 렌더링
  const renderStageList = () => {
    if (!stageList) return;
    stageList.innerHTML = '';
    const english = isEn();
    const lang = english ? 'en' : 'ko';
    const briefings = (typeof STAGE_BRIEFINGS !== 'undefined' ? STAGE_BRIEFINGS : window.STAGE_BRIEFINGS) || {};

    [1, 2, 3, 4, 5].forEach(num => {
      if (!stages[num]) return;
      const ui = stageUI[num];
      const brief = briefings[num];
      const bestScore = localStorage.getItem(`vip2026_best_${num}`) || 0;
      const isSelected = currentStageNum === num;
      const isExpanded = (expandedStageNum === num) && Boolean(brief);
      
      const btn = document.createElement('div');
      btn.className = `stage-btn ${isSelected ? 'selected' : ''} ${isExpanded ? 'expanded' : ''}`;
      if (isExpanded && brief && brief.accentColor) {
        btn.style.borderColor = brief.accentColor;
      }

      btn.innerHTML = `
        <div class="stage-icon">${ui.icon}</div>
        <div class="stage-info">
          <div class="stage-title">${ui.title}</div>
          <div class="stage-sub">${english ? ui.subEn : ui.subKo}</div>
        </div>
        <div class="stage-best">Best: <br/>${Number(bestScore).toLocaleString()}</div>
        <i class="fas fa-chevron-down stage-toggle-chevron"></i>
      `;

      btn.onclick = () => {
        if (currentStageNum === num) {
          expandedStageNum = (expandedStageNum === num) ? null : num;
        } else {
          currentStageNum = num;
          expandedStageNum = num;
        }
        renderStageList();
      };

      stageList.appendChild(btn);

      // 선택된 스테이지 바로 밑에 상세 브리핑 드로어 렌더링
      if (isExpanded && brief) {
        const avatarHtml = (typeof window.renderExecAvatar === 'function')
          ? window.renderExecAvatar(brief.avatarKey, 54)
          : '';

        const drawer = document.createElement('div');
        drawer.className = 'stage-accordion-drawer';
        if (brief.accentColor) {
          drawer.style.borderColor = brief.accentColor;
        }
        drawer.innerHTML = `
          ${avatarHtml ? `<div style="flex-shrink:0;">${avatarHtml}</div>` : ''}
          <div class="brief-content">
            <div class="brief-guardian">
              <span style="color:${brief.accentColor || '#ffeb3b'};">${brief.guardian}</span>
              <span style="color:var(--neon-cyan); font-family:monospace; font-size:0.66rem;">STAGE 0${num} · ∞</span>
            </div>
            <p class="brief-story">${brief.story[lang]}</p>
            <p class="brief-mission">${brief.mission[lang]}</p>
          </div>
        `;
        stageList.appendChild(drawer);
      }
    });
  };

  const launchStage = (stageNum) => {
    if (stageNum === 5 && !window._phase5Verified && typeof window.openSecurityQuiz === 'function') {
      currentStageNum = 5;
      window.openSecurityQuiz();
      return;
    }

    const english = isEn();
    currentStageNum = stageNum;
    totalScore = 0;

    clearLoops();
    cleanupAllStages();
    removeGuideOverlay();

    const progressLabel = document.getElementById('ingame-stage-progress');
    if (progressLabel) {
      progressLabel.textContent = `CHAPTER 0${stageNum} / 05 · ∞ SURVIVAL`;
    }

    showScreen(screenGame);
    const st = stages[stageNum];
    const cfg = (st && st.config) || {};
    const ui = stageUI[stageNum];
    playArea.innerHTML = '';
    updateHud('∞', 0);

    const cdObj = document.getElementById('countdown-overlay');
    if (cdObj) cdObj.classList.add('hidden');

    const titleText = english ? (cfg.title || ui.title) : (cfg.titleKo || cfg.title || ui.title);
    const descText = english ? (cfg.descEn || '') : (cfg.descKo || cfg.descEn || '');
    const ruleText = english ? (cfg.ruleEn || '') : (cfg.ruleKo || cfg.ruleEn || '');

    const guideOverlay = document.createElement('div');
    guideOverlay.id = 'mission-guide-overlay';
    guideOverlay.style.cssText = `
      position: absolute; inset: 0; z-index: 250;
      background: rgba(5, 7, 15, 0.94); backdrop-filter: blur(6px);
      display: flex; flex-direction: column; justify-content: center; align-items: center;
      padding: 20px 16px; text-align: center;
    `;
    guideOverlay.innerHTML = `
      <div style="
        width: 100%; max-width: 360px;
        background: linear-gradient(160deg, #131728 0%, #090b12 100%);
        border: 2px solid #00f3ff; border-radius: 22px; padding: 22px 18px;
        box-shadow: 0 0 30px rgba(0, 243, 255, 0.25);
      ">
        <div style="display:inline-block; font-family:monospace; font-size:0.68rem; font-weight:900; color:#00ff66; background:rgba(0,255,102,0.12); border:1px solid rgba(0,255,102,0.4); padding:2px 10px; border-radius:999px; margin-bottom:8px;">
          CHAPTER 0${stageNum} / 05 · ${ui.guardian}
        </div>
        <div style="font-size: 2.5rem; line-height: 1; margin-bottom: 6px;">${ui.icon}</div>
        <div style="font-family: monospace; font-size: 0.7rem; font-weight: 900; color: #ff0055; letter-spacing: 1px; margin-bottom: 6px;">
          ${cfg.badge || ui.title}
        </div>
        <h2 style="margin: 0 0 10px 0; font-size: 1.15rem; font-weight: 900; color: #ffffff; line-height: 1.3; word-break: keep-all;">
          ${titleText}
        </h2>
        <p style="margin: 0 0 14px 0; font-size: 0.8rem; color: #cbd5e1; line-height: 1.5; white-space: pre-line; word-break: keep-all;">
          ${descText}
        </p>
        ${ruleText ? `
          <div style="background: rgba(0, 243, 255, 0.1); border: 1px solid rgba(0, 243, 255, 0.4); border-radius: 12px; padding: 9px 10px; margin-bottom: 16px; font-size: 0.76rem; font-weight: 900; color: #ffeb3b; word-break: keep-all;">
            ⚡ ${ruleText}
          </div>
        ` : ''}
        <button id="guide-confirm-btn" style="
          width: 100%; padding: 15px; border-radius: 14px; border: 2px solid rgba(255,255,255,0.35);
          background: linear-gradient(135deg, #ff0055 0%, #b026ff 100%);
          color: #fff; font-size: 1.05rem; font-weight: 900; cursor: pointer;
          box-shadow: 0 0 22px rgba(255,0,85,0.6);
        ">
          🔥 ${english ? `START STAGE 0${stageNum} SURVIVAL!` : `STAGE 0${stageNum} 서바이벌 시작!`}
        </button>
      </div>
    `;
    screenGame.appendChild(guideOverlay);

    document.getElementById('guide-confirm-btn').onclick = () => {
      try {
        if (!window._sharedAudioCtx) {
          window._sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (window._sharedAudioCtx.state === 'suspended') window._sharedAudioCtx.resume();
      } catch (e) {}

      removeGuideOverlay();
      if (st && st.initFunc) st.initFunc(GameEngine);
    };
  };

  const startSelectedStage = () => {
    const english = isEn();
    const nick = document.getElementById('nickname').value.trim();
    if (!nick) {
      alert(english ? "Please enter your Agent Codename!" : "요원 코드네임(닉네임)을 입력해주세요!");
      return;
    }
    if (!currentStageNum) currentStageNum = 1;
    
    playerNickname = nick;
    localStorage.setItem('vip2026_nickname', nick);
    campaignScore = 0;

    launchStage(currentStageNum);
  };

  const proceedToNextStage = () => {
    const nextNum = currentStageNum + 1;
    if (nextNum > 5 || !stages[nextNum]) {
      showRanking('total');
      return;
    }

    if (nextNum === 5 && !window._phase5Verified && typeof window.openSecurityQuiz === 'function') {
      currentStageNum = 5;
      window.openSecurityQuiz();
      return;
    }

    launchStage(nextNum);
  };

  const clearLoops = () => {
    if (gameLoop) clearInterval(gameLoop);
    if (timerInterval) clearInterval(timerInterval);
    gameLoop = null;
    timerInterval = null;
  };

  const updateHud = (time, combo, showComboEffect = false) => {
    timeVal.innerText = time;
    timeVal.style.color = '#facc15';
    scoreVal.innerText = totalScore.toLocaleString();
    comboVal.innerText = combo;
    if (showComboEffect && combo > 1) triggerComboToast(`${combo} COMBO!`);
  };

  const updateCountdown = (timeLeft) => {
    if (typeof timeLeft !== 'number') {
      timeVal.style.color = '#facc15';
      return;
    }
    if (timeLeft <= 5 && timeLeft > 0) {
      timeVal.style.color = '#ef4444';
      timeVal.style.transform = 'scale(1.3)';
      setTimeout(() => timeVal.style.transform = 'scale(1)', 200);
    } else {
      timeVal.style.color = '#facc15';
    }
  };

  const triggerComboToast = (text) => {
    comboToast.innerText = text;
    comboToast.style.opacity = '1';
    comboToast.style.transform = 'translate(-50%, -50%) scale(1.2)';
    setTimeout(() => {
      comboToast.style.opacity = '0';
      comboToast.style.transform = 'translate(-50%, -50%) scale(1)';
    }, 500);
  };

  const triggerShake = () => {
    playArea.classList.add('shake');
    setTimeout(() => playArea.classList.remove('shake'), 300);
  };

  const nextStageOrEnd = () => {
    clearLoops();
    const english = isEn();
    
    let finalScore = totalScore;
    if (currentStageNum === 3) {
      finalScore = Math.round(finalScore * getSavedMultiplier());
    }

    totalScore = finalScore;
    campaignScore += finalScore;

    const clearedList = JSON.parse(localStorage.getItem('khunters_cleared_stages') || '[]');
    if (!clearedList.includes(currentStageNum)) {
      clearedList.push(currentStageNum);
      localStorage.setItem('khunters_cleared_stages', JSON.stringify(clearedList));
    }

    const prevBest = Number(localStorage.getItem(`vip2026_best_${currentStageNum}`)) || 0;
    if (finalScore > prevBest) {
      localStorage.setItem(`vip2026_best_${currentStageNum}`, finalScore);
    }

    if (typeof window.updatePersonalProgress === 'function') {
      window.updatePersonalProgress();
    }

    showScreen(screenResult);

    const hasNext = currentStageNum < 5 && Boolean(stages[currentStageNum + 1]);
    const resBadge = document.getElementById('res-badge-text');
    const resTitle = document.getElementById('res-main-title');
    const resStageName = document.getElementById('res-stage-name');
    const bridgeBox = document.getElementById('story-bridge-text');
    const campaignEl = document.getElementById('res-campaign-score');
    const nextBtn = document.getElementById('res-next-btn');

    if (resBadge) {
      resBadge.textContent = hasNext ? `SECTOR 0${currentStageNum} / 05 RECORDED` : 'ALL 5 SECTORS RECORDED';
    }
    if (resTitle) {
      resTitle.textContent = hasNext ? `STAGE 0${currentStageNum} RECORD!` : 'SEOUL SAVED!';
    }
    if (resStageName) {
      resStageName.innerText = `${stageUI[currentStageNum].title} — ${stageUI[currentStageNum].guardian}`;
    }
    if (bridgeBox) {
      const bridge = STORY_BRIDGES[currentStageNum];
      bridgeBox.innerText = bridge ? bridge[english ? 'en' : 'ko'] : '';
    }
    if (campaignEl) {
      campaignEl.innerText = english
        ? `CAMPAIGN TOTAL: ${campaignScore.toLocaleString()} PTS`
        : `연속 작전 누적 총점: ${campaignScore.toLocaleString()}점`;
    }
    if (nextBtn) {
      if (hasNext) {
        const nextUi = stageUI[currentStageNum + 1];
        nextBtn.innerHTML = english
          ? `<i class="fas fa-forward"></i> NEXT: STAGE 0${currentStageNum + 1} (${nextUi.guardian.split(' ')[0]}) ➔`
          : `<i class="fas fa-forward"></i> 다음 스토리: STAGE 0${currentStageNum + 1} (${nextUi.guardian.split(' ')[0]}) ➔`;
      } else {
        nextBtn.innerHTML = english
          ? `<i class="fas fa-trophy"></i> MISSION COMPLETE · VIEW RANKING`
          : `<i class="fas fa-trophy"></i> 작전 완수 · 최종 랭킹 확인하기`;
      }
    }

    const resScoreEl = document.getElementById('res-score');
    resScoreEl.innerText = '0';
    
    let visualScore = 0;
    const scoreAnim = setInterval(() => {
      visualScore += Math.ceil(finalScore / 15) || 1;
      if (visualScore >= finalScore) {
        visualScore = finalScore;
        clearInterval(scoreAnim);
      }
      resScoreEl.innerText = visualScore.toLocaleString();
    }, 30);

    submitScore(currentStageNum, finalScore);
  };

  const submitScore = (stageNum, score) => {
    const statusEl = document.getElementById('save-status');
    statusEl.innerText = isEn() ? "Transmitting record to HQ..." : "Saving your record... (본부 서버 전송 중)";
    statusEl.style.color = "#facc15";

    fetch(SCRIPT_URL, {
      method: "POST",
      body: JSON.stringify({ action: "saveScore", nickname: playerNickname, stage: stageNum, score: score })
    })
    .then(res => res.json())
    .then(data => {
      statusEl.innerText = isEn()
        ? `✅ Saved! (HQ Total Score: ${data.totalScore.toLocaleString()} pts)`
        : `✅ Saved! (본부 합산 점수: ${data.totalScore.toLocaleString()}점)`;
      statusEl.style.color = "#4ade80";
    })
    .catch(() => {
      statusEl.innerText = "❌ Network Error.";
      statusEl.style.color = "#ef4444";
    });
  };

  const loadRankings = (type = 'total') => {
    currentRankTab = type;
    const english = isEn();
    const lobbyBody = document.getElementById('lobby-rank-body');
    const podiumGrid = document.getElementById('rank-podium-grid');
    const subTitle = document.getElementById('rank-board-subtitle');
    const myPosEl = document.getElementById('rank-screen-mypos');

    if (subTitle && TAB_TITLES[type]) {
      subTitle.textContent = TAB_TITLES[type][english ? 'en' : 'ko'];
    }
    if (podiumGrid) podiumGrid.innerHTML = '';
    if (lobbyBody) {
      lobbyBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:20px 0; color:#6b7280;">${english ? 'Loading Rankings...' : '순위 불러오는 중...'}</td></tr>`;
    }

    fetch(`${SCRIPT_URL}?action=getRankings&type=${type}`)
      .then(res => res.json())
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        const myNick = (document.getElementById('nickname')?.value || localStorage.getItem('vip2026_nickname') || '').trim();

        if (myPosEl) {
          const myIdx = myNick ? list.findIndex(r => String(r.nickname).trim() === myNick) : -1;
          if (myIdx >= 0) {
            myPosEl.innerHTML = `#${myIdx + 1}<br/><span style="font-size:0.68rem; color:#00ff66;">${Number(list[myIdx].score).toLocaleString()}</span>`;
          } else {
            myPosEl.textContent = english ? 'UNRANKED' : 'TOP 10 도전!';
          }
        }

        if (podiumGrid) {
          if (list.length > 0) {
            const slots = [
              { idx: 1, medal: '🥈', cls: 'rank-2' },
              { idx: 0, medal: '🥇', cls: 'rank-1' },
              { idx: 2, medal: '🥉', cls: 'rank-3' }
            ];
            podiumGrid.innerHTML = slots.map(s => {
              const item = list[s.idx];
              if (!item) {
                return `<div class="podium-card ${s.cls}" style="opacity:0.35;">
                  <div class="podium-medal">${s.medal}</div>
                  <div class="podium-nick">-</div>
                  <div class="podium-score">0</div>
                </div>`;
              }
              return `<div class="podium-card ${s.cls}">
                <div class="podium-medal">${s.medal}</div>
                <div class="podium-nick">${escapeHtml(item.nickname)}</div>
                <div class="podium-score">${Number(item.score).toLocaleString()}</div>
              </div>`;
            }).join('');
          } else {
            podiumGrid.innerHTML = '';
          }
        }

        const tableRows = list.length > 3
          ? list.slice(3).map((r, idx) => ({ rank: idx + 4, ...r }))
          : list.map((r, idx) => ({ rank: idx + 1, ...r }));

        if (lobbyBody) {
          lobbyBody.innerHTML = tableRows.map(r => {
            const isMe = myNick && String(r.nickname).trim() === myNick;
            return `<tr class="${isMe ? 'my-row' : ''}">
              <td style="color:#9ca3af; font-family:monospace;">#${r.rank}</td>
              <td>${escapeHtml(r.nickname)} ${isMe ? '<span style="font-size:0.65rem; background:#00f3ff; color:#000; padding:1px 5px; border-radius:4px; margin-left:4px;">ME</span>' : ''}</td>
              <td style="color:#4ade80; text-align:right; font-family:monospace;">${Number(r.score).toLocaleString()}</td>
            </tr>`;
          }).join('') || `<tr><td colspan="3" style="text-align:center; padding:20px 0; color:#6b7280;">${english ? 'No records yet' : '아직 등록된 기록이 없습니다'}</td></tr>`;
        }
      })
      .catch(() => {
        if (lobbyBody) {
          lobbyBody.innerHTML = `<tr><td colspan="3" style="text-align:center; padding:20px 0; color:#ef4444;">${english ? 'Sync failed' : '조회 실패'}</td></tr>`;
        }
      });
  };

  const switchRankTab = (type, btnEl) => {
    document.querySelectorAll('.rank-tab-btn').forEach(b => b.classList.remove('active'));
    if (btnEl) btnEl.classList.add('active');
    loadRankings(type);
  };

  return {
    _stageAccordionHooked: true,
    registerStage, showIntro, showRanking, startSelectedStage, launchStage, proceedToNextStage,
    nextStageOrEnd, updateHud, updateCountdown, triggerComboToast, triggerShake,
    clearLoops, loadRankings, switchRankTab, renderStageList,
    get currentStageNum() { return currentStageNum; },
    get currentRankTab() { return currentRankTab; },
    get totalScore() { return totalScore; },
    set totalScore(val) { totalScore = val; },
    set gameLoop(val) { gameLoop = val; },
    set timerInterval(val) { timerInterval = val; }
  };
})();

window.GameEngine = GameEngine;
window.onload = () => setTimeout(() => GameEngine.showIntro(), 100);