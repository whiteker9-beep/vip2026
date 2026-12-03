window.ExecutiveAvatars = (() => {
  const PROFILES = {
    hunter: {
      img: 'assets/khunter_agent.png',
      accent: '#00f3ff',
      glow: 'rgba(0, 243, 255, 0.65)',
      svg: `
        <svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="clip-hunter"><circle cx="60" cy="60" r="55"/></clipPath>
            <radialGradient id="bg-hunter" cx="50%" cy="42%" r="58%">
              <stop offset="0%" stop-color="#1e1b4b"/>
              <stop offset="65%" stop-color="#0b1120"/>
              <stop offset="100%" stop-color="#05070c"/>
            </radialGradient>
            <linearGradient id="gat-crown" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#1e293b"/>
              <stop offset="100%" stop-color="#090d16"/>
            </linearGradient>
          </defs>
          <g clip-path="url(#clip-hunter)">
            <rect width="120" height="120" fill="url(#bg-hunter)"/>
            <!-- 배경 퇴마 마법진 링 -->
            <circle cx="60" cy="62" r="46" fill="none" stroke="rgba(0,243,255,0.24)" stroke-width="1.2" stroke-dasharray="5 4"/>
            <circle cx="60" cy="62" r="38" fill="none" stroke="rgba(255,0,85,0.22)" stroke-width="1"/>

            <!-- 택티컬 블랙 한복 재킷 & 네온 트림 -->
            <path d="M16 118 C20 89, 40 82, 60 82 C80 82, 100 89, 104 118 Z" fill="#0f172a" stroke="#00f3ff" stroke-width="1.2"/>
            <!-- 한복 깃 (화이트 동정 + 네온 레드/시안 라인) -->
            <polygon points="44,82 76,82 60,105" fill="#1e293b"/>
            <path d="M45 82 L60 103 L75 82" fill="none" stroke="#f8fafc" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M43 84 L60 107 L77 84" fill="none" stroke="#ff0055" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
            <!-- 가슴 헌터 코어 엠블럼 -->
            <polygon points="60,108 64,113 60,118 56,113" fill="#00f3ff"/>

            <!-- 목 & 샤프한 얼굴 윤곽 -->
            <rect x="53.5" y="73" width="13" height="12" rx="4" fill="#d9a682"/>
            <path d="M42 47 C42 33, 78 33, 78 47 C78 66, 70 77, 60 77 C50 77, 42 66, 42 47 Z" fill="#ecc0a2"/>

            <!-- 다크 사이드 헤어 -->
            <path d="M40 52 C39 39, 44 35, 48 38 L44 55 Z" fill="#111827"/>
            <path d="M80 52 C81 39, 76 35, 72 38 L76 55 Z" fill="#111827"/>

            <!-- 갓끈 (사이버 시안 & 골드 구슬) -->
            <path d="M42 43 Q45 69 60 79 Q75 69 78 43" fill="none" stroke="#00f3ff" stroke-width="1.2" opacity="0.85"/>
            <circle cx="60" cy="79" r="2.2" fill="#ffeb3b"/>

            <!-- 카리스마 눈썹 & 각성한 네온 시안 눈빛 -->
            <path d="M45 48 L54 50.5" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
            <path d="M75 48 L66 50.5" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
            <ellipse cx="50" cy="52.5" rx="3" ry="1.8" fill="#00f3ff"/>
            <ellipse cx="70" cy="52.5" rx="3" ry="1.8" fill="#00f3ff"/>
            <circle cx="50" cy="52.5" r="1" fill="#ffffff"/>
            <circle cx="70" cy="52.5" r="1" fill="#ffffff"/>

            <!-- 코 & 여유 있는 헌터 미소 -->
            <path d="M60 53 L59.2 60 L61.2 61" fill="none" stroke="rgba(140,85,55,0.45)" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M54.5 66.5 Q60 69.5 66 65.5" fill="none" stroke="#881337" stroke-width="1.8" stroke-linecap="round"/>

            <!-- 미래형 사이버 갓 (대우 + 양태) -->
            <rect x="44" y="15" width="32" height="23" rx="3.5" fill="url(#gat-crown)" stroke="#334155" stroke-width="1.2"/>
            <line x1="44" y1="33" x2="76" y2="33" stroke="#ff0055" stroke-width="2"/>
            <ellipse cx="60" cy="39.5" rx="45" ry="8" fill="rgba(9, 13, 22, 0.92)" stroke="#00f3ff" stroke-width="1.8"/>
            <ellipse cx="60" cy="39.5" rx="36" ry="5" fill="none" stroke="rgba(0,243,255,0.35)" stroke-width="0.9"/>
          </g>
          <circle cx="60" cy="60" r="55" fill="none" stroke="#00f3ff" stroke-width="2.5"/>
        </svg>`
    },
    
    // 1. 제임스 (Stage 3) - Frontier Hunter (카우보이 햇 & 웨스턴 헌터 코트)
    james: {
      img: 'assets/james.png',
      accent: '#fbbf24',
      glow: 'rgba(251, 191, 36, 0.55)',
      svg: `
        <svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="clip-james"><circle cx="60" cy="60" r="55"/></clipPath>
            <radialGradient id="bg-james" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stop-color="#451a03"/>
              <stop offset="100%" stop-color="#090b10"/>
            </radialGradient>
          </defs>
          <g clip-path="url(#clip-james)">
            <rect width="120" height="120" fill="url(#bg-james)"/>
            <!-- 헌터 매직 서클 배경 -->
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(251,191,36,0.22)" stroke-width="1" stroke-dasharray="4 4"/>

            <!-- 트렌치코트 & 베스트 -->
            <path d="M18 118 C22 90, 40 83, 60 83 C80 83, 98 90, 102 118 Z" fill="#3d2817"/>
            <polygon points="46,83 74,83 60,112" fill="#523720"/>
            <polygon points="50,83 70,83 60,98" fill="#111827"/>
            <!-- 코트 라펠 & 골드 헌터 트리밍 -->
            <polygon points="45,81 35,98 49,101" fill="#5e3f25" stroke="#fbbf24" stroke-width="0.9"/>
            <polygon points="75,81 85,98 71,101" fill="#5e3f25" stroke="#fbbf24" stroke-width="0.9"/>
            <!-- 헌터 엠블럼 핀 -->
            <polygon points="41,92 43,95 46,95 43.5,97 44.5,100 41,98 37.5,100 38.5,97 36,95 39,95" fill="#fbbf24"/>

            <!-- 목 & 얼굴 -->
            <rect x="53" y="73" width="14" height="13" rx="4" fill="#d4a07a"/>
            <path d="M42 48 C42 35, 78 35, 78 48 C78 67, 71 78, 60 78 C49 78, 42 67, 42 48 Z" fill="#e2b08a"/>
            <!-- 광대/턱 은은한 입체 음영 -->
            <path d="M45 61 Q50 66 53 71" fill="none" stroke="rgba(140,85,50,0.3)" stroke-width="1.4" stroke-linecap="round"/>
            <path d="M75 61 Q70 66 67 71" fill="none" stroke="rgba(140,85,50,0.3)" stroke-width="1.4" stroke-linecap="round"/>

            <!-- 카리스마 있는 눈썹 & 눈매 -->
            <path d="M45 50 L54 51.5" stroke="#1c1917" stroke-width="2.3" stroke-linecap="round"/>
            <path d="M75 50 L66 51.5" stroke="#1c1917" stroke-width="2.3" stroke-linecap="round"/>
            <ellipse cx="49.5" cy="54" rx="2.4" ry="1.9" fill="#1c1917"/>
            <ellipse cx="70.5" cy="54" rx="2.4" ry="1.9" fill="#1c1917"/>
            <!-- 코 & 다부진 입매 -->
            <path d="M60 53 L59 61 L61.5 62" fill="none" stroke="rgba(130,75,45,0.45)" stroke-width="1.3" stroke-linecap="round"/>
            <path d="M54 68 Q60 69.5 66 68" fill="none" stroke="#8c4a32" stroke-width="2" stroke-linecap="round"/>

            <!-- 카우보이 햇 -->
            <path d="M17 43 C26 50, 94 50, 103 43 C99 36, 85 39, 79 39 L73 19 C65 15, 55 15, 47 19 L41 39 C35 39, 21 36, 17 43 Z" fill="#4f331d" stroke="#29180b" stroke-width="1.5"/>
            <path d="M40 39 Q60 44 80 39" fill="none" stroke="#fbbf24" stroke-width="1.8"/>
          </g>
          <circle cx="60" cy="60" r="55" fill="none" stroke="#fbbf24" stroke-width="2.5"/>
        </svg>`
    },

    // 2. 미영 (Stage 1) - Spirit Weaver (긴 생머리 + 드롭 이어링 + 화이트 블라우스 + 헌터 룬)
    miyoung: {
      img: 'assets/miyoung.png',
      accent: '#e879f9',
      glow: 'rgba(232, 121, 249, 0.55)',
      svg: `
        <svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="clip-my"><circle cx="60" cy="60" r="55"/></clipPath>
            <radialGradient id="bg-my" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stop-color="#3b0764"/>
              <stop offset="100%" stop-color="#090b12"/>
            </radialGradient>
            <linearGradient id="hair-my" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#23232e"/>
              <stop offset="50%" stop-color="#14141b"/>
              <stop offset="100%" stop-color="#0c0c12"/>
            </linearGradient>
          </defs>
          <g clip-path="url(#clip-my)">
            <rect width="120" height="120" fill="url(#bg-my)"/>
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(232,121,249,0.25)" stroke-width="1" stroke-dasharray="3 5"/>

            <!-- 어깨 아래로 자연스럽게 흐르는 긴 생머리 (뒷레이어) -->
            <path d="M35 44 C31 68, 29 94, 31 118 L89 118 C91 94, 89 68, 85 44 Z" fill="url(#hair-my)"/>

            <!-- 화이트 프릴 블라우스 & 다크 헌터 숄더 망토 트림 -->
            <path d="M24 118 C28 90, 44 83, 60 83 C76 83, 92 90, 96 118 Z" fill="#f8fafc"/>
            <path d="M24 118 C27 95, 36 86, 45 84 L41 118 Z" fill="#1e1b4b" stroke="#e879f9" stroke-width="0.8"/>
            <path d="M96 118 C93 95, 84 86, 75 84 L79 118 Z" fill="#1e1b4b" stroke="#e879f9" stroke-width="0.8"/>
            <path d="M46 84 Q60 97 74 84" fill="none" stroke="#cbd5e1" stroke-width="2.2"/>
            <!-- 네온 시안 펜던트 -->
            <circle cx="60" cy="93" r="2.2" fill="#00f3ff"/>

            <!-- 목 & 갸름한 얼굴형 -->
            <rect x="54.5" y="73" width="11" height="12" rx="4" fill="#f0c7b0"/>
            <path d="M43 47 C43 32, 77 32, 77 47 C77 65, 69 76, 60 76 C51 76, 43 65, 43 47 Z" fill="#f8d7c3"/>

            <!-- 어깨 앞으로 자연스럽게 뻗은 긴 생머리 (좌/우 앞레이어) -->
            <path d="M43 43 C37 58, 35 88, 36 118 L43 118 C42 90, 42 66, 44 49 Z" fill="#16161e"/>
            <path d="M77 43 C83 58, 85 88, 84 118 L77 118 C78 90, 78 66, 76 49 Z" fill="#16161e"/>

            <!-- 우아한 사이드 가르마 앞머리 -->
            <path d="M37 48 C37 24, 83 24, 83 48 C79 35, 70 32, 63 34 C54 37, 45 42, 37 48 Z" fill="#16161e"/>
            <!-- 은은한 생머리 윤기 결 -->
            <path d="M45 31 Q60 27 75 31" fill="none" stroke="rgba(232,121,249,0.3)" stroke-width="1.5" stroke-linecap="round"/>
            <line x1="39" y1="68" x2="39" y2="104" stroke="rgba(255,255,255,0.14)" stroke-width="1.3" stroke-linecap="round"/>
            <line x1="81" y1="68" x2="81" y2="104" stroke="rgba(255,255,255,0.14)" stroke-width="1.3" stroke-linecap="round"/>

            <!-- 우아한 드롭 이어링 (헌터 크리스탈 포인트) -->
            <line x1="42" y1="57" x2="41.5" y2="69" stroke="#e2e8f0" stroke-width="1.4"/>
            <circle cx="41.5" cy="71" r="2.2" fill="#00f3ff"/>
            <line x1="78" y1="57" x2="78.5" y2="69" stroke="#e2e8f0" stroke-width="1.4"/>
            <circle cx="78.5" cy="71" r="2.2" fill="#00f3ff"/>

            <!-- 차분하고 지적인 눈썹 & 눈매 -->
            <path d="M46.5 47.5 Q51 45.8 55 47.5" fill="none" stroke="#27272a" stroke-width="1.5" stroke-linecap="round"/>
            <path d="M65 47.5 Q69 45.8 73.5 47.5" fill="none" stroke="#27272a" stroke-width="1.5" stroke-linecap="round"/>
            <ellipse cx="51" cy="50.5" rx="2.3" ry="1.8" fill="#18181b"/>
            <ellipse cx="69" cy="50.5" rx="2.3" ry="1.8" fill="#18181b"/>
            <circle cx="51.6" cy="49.9" r="0.6" fill="#ffffff"/>
            <circle cx="69.6" cy="49.9" r="0.6" fill="#ffffff"/>

            <!-- 코 & 온화한 미소 -->
            <path d="M60 51 L59.3 58 L61 59" fill="none" stroke="rgba(160,100,80,0.4)" stroke-width="1.1" stroke-linecap="round"/>
            <path d="M54.5 64 Q60 68 65.5 64" fill="none" stroke="#be185d" stroke-width="1.8" stroke-linecap="round"/>
          </g>
          <circle cx="60" cy="60" r="55" fill="none" stroke="#e879f9" stroke-width="2.5"/>
        </svg>`
    },

    // 3. 알렉스 (Stage 2) - Arcane Hunter (자연스러운 밝은 브라운 웨이브 곱슬 + 푸른 눈 + 수염)
    alex: {
      img: 'assets/alex.png',
      accent: '#34d399',
      glow: 'rgba(52, 211, 153, 0.55)',
      svg: `
        <svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="clip-alex"><circle cx="60" cy="60" r="55"/></clipPath>
            <radialGradient id="bg-alex" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stop-color="#064e3b"/>
              <stop offset="100%" stop-color="#090d12"/>
            </radialGradient>
          </defs>
          <g clip-path="url(#clip-alex)">
            <rect width="120" height="120" fill="url(#bg-alex)"/>
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(52,211,153,0.22)" stroke-width="1" stroke-dasharray="4 4"/>

            <!-- 그레이 블루 헌터 블레이저 & 하늘색 셔츠 -->
            <path d="M20 118 C24 90, 42 83, 60 83 C78 83, 96 90, 100 118 Z" fill="#475569"/>
            <polygon points="48,83 72,83 60,106" fill="#bae6fd"/>
            <polygon points="47,82 39,102 53,106" fill="#334155" stroke="#34d399" stroke-width="0.9"/>
            <polygon points="73,82 81,102 67,106" fill="#334155" stroke="#34d399" stroke-width="0.9"/>

            <!-- 목 & 얼굴 -->
            <rect x="53" y="73" width="14" height="13" rx="4" fill="#efc0a6"/>
            <path d="M42 48 C42 33, 78 33, 78 48 C78 67, 70 78, 60 78 C50 78, 42 67, 42 48 Z" fill="#f9d3bd"/>

            <!-- 깔끔하게 다듬어진 턱수염 -->
            <path d="M43 57 C44 72, 52 78, 60 78 C68 78, 76 72, 77 57 C73 67, 67 70, 60 70 C53 70, 47 67, 43 57 Z" fill="rgba(110, 68, 36, 0.45)"/>

            <!-- 자연스럽고 풍성한 밝은 브라운 웨이브 곱슬 헤어 -->
            <path d="M36 51 C33 43, 34 34, 39 28 C43 21, 51 19, 60 20 C69 19, 77 21, 81 28 C86 34, 87 43, 84 51 C82 41, 76 37, 69 36 C63 35, 56 36, 49 37 C42 38, 38 42, 36 51 Z" fill="#7c4d28"/>
            <!-- 밝은 카라멜 브라운 웨이브 컬 하이라이트 -->
            <path d="M40 33 Q47 24 56 26 Q64 22 73 27 Q80 31 81 40" fill="none" stroke="#a66b3c" stroke-width="3.2" stroke-linecap="round"/>
            <path d="M43 38 Q51 32 59 34 Q67 31 76 37" fill="none" stroke="#b87a48" stroke-width="2.4" stroke-linecap="round"/>

            <!-- 눈썹 & 푸른 눈동자 -->
            <path d="M45 46.5 Q49.5 44.8 54 46.5" fill="none" stroke="#633b1c" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M66 46.5 Q70.5 44.8 75 46.5" fill="none" stroke="#633b1c" stroke-width="1.8" stroke-linecap="round"/>
            <ellipse cx="49.5" cy="50.5" rx="2.5" ry="2" fill="#0284c7"/>
            <ellipse cx="70.5" cy="50.5" rx="2.5" ry="2" fill="#0284c7"/>
            <circle cx="50.2" cy="49.8" r="0.7" fill="#ffffff"/>
            <circle cx="71.2" cy="49.8" r="0.7" fill="#ffffff"/>

            <!-- 코 & 온화한 미소 -->
            <path d="M60 51 L59 59 L61.5 60" fill="none" stroke="rgba(155,95,65,0.45)" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M54 65 Q60 69.5 66 65" fill="none" stroke="#9f1239" stroke-width="1.9" stroke-linecap="round"/>
          </g>
          <circle cx="60" cy="60" r="55" fill="none" stroke="#34d399" stroke-width="2.5"/>
        </svg>`
    },

    // 4. 짐 (Stage 4) - Night Striker (네온 오렌지 테마)
    jim: {
      img: 'assets/jim.png',
      accent: '#ff7a00',
      glow: 'rgba(255, 122, 0, 0.65)',
      svg: `
        <svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="clip-jim"><circle cx="60" cy="60" r="55"/></clipPath>
            <radialGradient id="bg-jim" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stop-color="#9a3412"/>
              <stop offset="100%" stop-color="#140905"/>
            </radialGradient>
            <pattern id="jim-stripes" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="2" height="4" fill="#f8fafc"/>
              <rect x="2" width="2" height="4" fill="#60a5fa"/>
            </pattern>
          </defs>
          <g clip-path="url(#clip-jim)">
            <rect width="120" height="120" fill="url(#bg-jim)"/>
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,122,0,0.32)" stroke-width="1.2" stroke-dasharray="4 4"/>

            <!-- 차콜 헌터 수트 & 블루 스트라이프 오픈칼라 셔츠 -->
            <path d="M18 118 C22 90, 42 83, 60 83 C78 83, 98 90, 102 118 Z" fill="#374151"/>
            <polygon points="47,83 73,83 60,108" fill="url(#jim-stripes)"/>
            <polygon points="47,83 42,95 55,94" fill="#f8fafc" stroke="#93c5fd" stroke-width="0.9"/>
            <polygon points="73,83 78,95 65,94" fill="#f8fafc" stroke="#93c5fd" stroke-width="0.9"/>
            <!-- 재킷 라펠 & 네온 오렌지 헌터 트리밍 -->
            <polygon points="45,82 37,103 52,107" fill="#4b5563" stroke="#ff7a00" stroke-width="1.1"/>
            <polygon points="75,82 83,103 68,107" fill="#4b5563" stroke="#ff7a00" stroke-width="1.1"/>

            <!-- 목 & 균형 잡힌 얼굴형 -->
            <rect x="53.5" y="73" width="13" height="12" rx="4" fill="#d49e77"/>
            <path d="M41 48 C41 32, 79 32, 79 48 C79 67, 71 78, 60 78 C49 78, 41 67, 41 48 Z" fill="#e0ac86"/>

            <!-- 자연스러운 다크 브라운 6:4 가르마 애즈펌 헤어 -->
            <path d="M38 49 C37 25, 52 21, 58 24 C65 21, 83 25, 82 49 C80 41, 74 37, 67 36 C63 35, 59 33, 57 30 C55 33, 51 35, 47 36 C42 38, 39 42, 38 49 Z" fill="#2f1e15"/>
            <path d="M56 26 C49 27, 43 33, 42 42 C46 39, 51 38, 54 41 C54 35, 55 30, 56 26 Z" fill="#3a251a"/>
            <path d="M58 26 C66 27, 74 33, 77 42 C72 39, 66 38, 62 41 C61 35, 59 30, 58 26 Z" fill="#3a251a"/>
            <path d="M44 33 Q50 28 55 28 M60 28 Q68 28 74 34" fill="none" stroke="#543829" stroke-width="1.3" stroke-linecap="round"/>

            <!-- 눈썹 -->
            <path d="M44.5 46 Q49.5 44.5 54 46" fill="none" stroke="#261710" stroke-width="1.8" stroke-linecap="round"/>
            <path d="M66 46 Q70.5 44.5 75.5 46" fill="none" stroke="#261710" stroke-width="1.8" stroke-linecap="round"/>

            <!-- 얇은 다크 메탈 원형 안경 -->
            <circle cx="49.5" cy="51.5" r="7.5" fill="rgba(255,255,255,0.05)" stroke="#334155" stroke-width="1.3"/>
            <circle cx="70.5" cy="51.5" r="7.5" fill="rgba(255,255,255,0.05)" stroke="#334155" stroke-width="1.3"/>
            <path d="M57 50.5 Q60 49 63 50.5" fill="none" stroke="#334155" stroke-width="1.3"/>
            <line x1="40" y1="50.5" x2="42" y2="50.5" stroke="#334155" stroke-width="1.3"/>
            <line x1="78" y1="50.5" x2="80" y2="50.5" stroke="#334155" stroke-width="1.3"/>

            <!-- 눈동자 & 코 & 여유 있는 미소 -->
            <ellipse cx="49.5" cy="51.5" rx="2.2" ry="1.8" fill="#1c1917"/>
            <ellipse cx="70.5" cy="51.5" rx="2.2" ry="1.8" fill="#1c1917"/>
            <circle cx="50.1" cy="50.9" r="0.6" fill="#ffffff"/>
            <circle cx="71.1" cy="50.9" r="0.6" fill="#ffffff"/>
            <path d="M60 52 L59.2 59.5 L61.3 60.5" fill="none" stroke="rgba(140,85,55,0.45)" stroke-width="1.2" stroke-linecap="round"/>
            <path d="M53.5 66 Q60 69.8 66.5 66" fill="none" stroke="#9a3412" stroke-width="1.9" stroke-linecap="round"/>
          </g>
          <circle cx="60" cy="60" r="55" fill="none" stroke="#ff7a00" stroke-width="3"/>
        </svg>`
    },

    // 5. 질 (Stage 5) - Cyber Sentinel (블랙 사각 뿔테 + 사이버 HUD 렌즈 + 고티 수염 + 네이비 수트)
    gilles: {
      img: 'assets/gilles.png',
      accent: '#38bdf8',
      glow: 'rgba(56, 189, 248, 0.55)',
      svg: `
        <svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <clipPath id="clip-gl"><circle cx="60" cy="60" r="55"/></clipPath>
            <radialGradient id="bg-gl" cx="50%" cy="42%" r="55%">
              <stop offset="0%" stop-color="#0c4a6e"/>
              <stop offset="100%" stop-color="#070a12"/>
            </radialGradient>
          </defs>
          <g clip-path="url(#clip-gl)">
            <rect width="120" height="120" fill="url(#bg-gl)"/>
            <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(56,189,248,0.25)" stroke-width="1" stroke-dasharray="4 4"/>

            <!-- 다크 네이비 헌터 수트 & 연핑크 오픈칼라 셔츠 -->
            <path d="M18 118 C22 90, 42 83, 60 83 C78 83, 98 90, 102 118 Z" fill="#1e293b"/>
            <polygon points="47,83 73,83 60,108" fill="#f3d5df"/>
            <polygon points="47,83 41,96 55,95" fill="#fce7f3" stroke="#e2b4c3" stroke-width="0.9"/>
            <polygon points="73,83 79,96 65,95" fill="#fce7f3" stroke="#e2b4c3" stroke-width="0.9"/>
            <!-- 네이비 라펠 & 사이버 시안 트리밍 -->
            <polygon points="45,82 37,103 52,107" fill="#0f172a" stroke="#38bdf8" stroke-width="0.8"/>
            <polygon points="75,82 83,103 68,107" fill="#0f172a" stroke="#38bdf8" stroke-width="0.8"/>
            <!-- 서울 보안 방패 엠블럼 -->
            <path d="M80 91 L86 93 V98 C86 102 83 104 80 105 C77 104 74 102 74 98 V93 Z" fill="#0284c7" stroke="#00f3ff" stroke-width="1"/>

            <!-- 목 & 얼굴 -->
            <rect x="53" y="73" width="14" height="13" rx="4" fill="#eabaa0"/>
            <path d="M41 46 C41 27, 79 27, 79 46 C79 67, 71 79, 60 79 C49 79, 41 67, 41 46 Z" fill="#f5cbb3"/>

            <!-- 자연스러운 짧은 크롭 헤어 (과장 없는 부드러운 헤어라인) -->
            <path d="M39 48 C38 33, 43 24, 52 22 C57 21, 63 21, 68 22 C77 24, 82 33, 81 48 C79 38, 76 31, 71 28 C64 26, 56 26, 49 28 C44 31, 41 38, 39 48 Z" fill="#3b2f2a"/>
            <path d="M48 25 Q60 22 72 25" fill="none" stroke="rgba(59,47,42,0.45)" stroke-width="3" stroke-linecap="round"/>

            <!-- 이마 은은한 음영 & 눈썹 -->
            <path d="M51 35 Q60 34 69 35" fill="none" stroke="rgba(170,105,85,0.35)" stroke-width="1"/>
            <path d="M43 45 Q49.5 43.2 55 45" fill="none" stroke="#2c221e" stroke-width="2" stroke-linecap="round"/>
            <path d="M65 45 Q70.5 43.2 77 45" fill="none" stroke="#2c221e" stroke-width="2" stroke-linecap="round"/>

            <!-- 볼드한 블랙 사각 뿔테 안경 & 사이버 HUD 반사광 -->
            <rect x="42" y="47" width="15.5" height="9.5" rx="2.2" fill="rgba(0,243,255,0.08)" stroke="#18181b" stroke-width="2.1"/>
            <rect x="62.5" y="47" width="15.5" height="9.5" rx="2.2" fill="rgba(0,243,255,0.08)" stroke="#18181b" stroke-width="2.1"/>
            <line x1="57.5" y1="49.5" x2="62.5" y2="49.5" stroke="#18181b" stroke-width="2.2"/>
            <line x1="39.5" y1="49" x2="42" y2="49" stroke="#18181b" stroke-width="2.1"/>
            <line x1="78" y1="49" x2="80.5" y2="49" stroke="#18181b" stroke-width="2.1"/>
            <!-- 렌즈 위 은은한 시안 반사선 -->
            <line x1="44.5" y1="49" x2="47.5" y2="54" stroke="rgba(0,243,255,0.35)" stroke-width="1.2" stroke-linecap="round"/>
            <line x1="65" y1="49" x2="68" y2="54" stroke="rgba(0,243,255,0.35)" stroke-width="1.2" stroke-linecap="round"/>

            <!-- 눈동자 & 코 -->
            <ellipse cx="49.8" cy="51.8" rx="2.2" ry="1.8" fill="#1c1917"/>
            <ellipse cx="70.2" cy="51.8" rx="2.2" ry="1.8" fill="#1c1917"/>
            <path d="M60 51 L59 58.5 L61.5 59.5" fill="none" stroke="rgba(165,100,80,0.45)" stroke-width="1.2" stroke-linecap="round"/>

            <!-- 자연스럽게 다듬어진 고티 턱수염 (콧수염 + 턱수염 연결) -->
            <path d="M51 62.5 Q60 60 69 62.5 L70 72.5 C66 77.5, 54 77.5, 50 72.5 Z" fill="#463933"/>
            <!-- 수염 내 입 주변 피부 & 차분한 입매 -->
            <path d="M53.5 64.5 Q60 63 66.5 64.5 Q66.5 69.5 60 69.5 Q53.5 69.5 53.5 64.5 Z" fill="#f0c1a8"/>
            <path d="M55 66.5 Q60 67.2 65 66.5" fill="none" stroke="#881337" stroke-width="1.6" stroke-linecap="round"/>
            <!-- 수염 질감 하이라이트 -->
            <path d="M53 73.5 Q60 75.5 67 73.5" fill="none" stroke="rgba(148,163,184,0.35)" stroke-width="1.2" stroke-linecap="round"/>
          </g>
          <circle cx="60" cy="60" r="55" fill="none" stroke="#38bdf8" stroke-width="2.5"/>
        </svg>`
    }
  };

  const render = (key, size = 88) => {
    const p = PROFILES[key] || PROFILES.miyoung;
    return `
      <div style="
        width: ${size}px; height: ${size}px;
        border-radius: 50%; overflow: hidden;
        box-shadow: 0 0 22px ${p.glow};
        background: #090b10;
        display: inline-flex; align-items: center; justify-content: center;
        flex-shrink: 0;
      ">
        <img src="${p.img}" alt="${key}"
          style="width:100%; height:100%; object-fit:cover; display:block;"
          onerror="this.style.display='none'; this.nextElementSibling.style.display='block';"
        />
        <div style="display:none; width:100%; height:100%;">${p.svg}</div>
      </div>
    `;
  };

  return { render };
})();

window.renderExecAvatar = (key, size = 88) => window.ExecutiveAvatars.render(key, size);