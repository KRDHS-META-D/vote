document.addEventListener('DOMContentLoaded', () => {
  // Firebase 초기화
  firebase.initializeApp(firebaseConfig);
  const db = firebase.database();

  // --- DOM Elements ---
  const teamNameElement = document.getElementById('teamName');
  const voteCountElement = document.getElementById('voteCount');
  const voteContainer = document.querySelector('.vote-container');
  const rankingContainer = document.getElementById('ranking-container');
  const drumrollEffect = document.getElementById('drumroll-effect');
  const rankItems = {
    1: { name: document.querySelector('#rank-1 .team-name'), score: document.querySelector('#rank-1 .team-score') },
    2: { name: document.querySelector('#rank-2 .team-name'), score: document.querySelector('#rank-2 .team-score') },
    3: { name: document.querySelector('#rank-3 .team-name'), score: document.querySelector('#rank-3 .team-score') }
  };
  const rankElements = {
      1: document.getElementById('rank-1'),
      2: document.getElementById('rank-2'),
      3: document.getElementById('rank-3')
  };
  const resetRankingButton = document.getElementById('reset-ranking-button');
  const voteGif = document.getElementById('vote-gif');
  const voteQR = document.getElementById('vote-QR');

  // --- Default Styles ---
  const defaultBackgroundColor = '#f0f0f0';
  const defaultTextColor = '#333333';

  // --- State Variables ---
  let previousVoteCount = 0;
  let currentTeamName = '';
  let activeTeamListener = null;
  let animationFrameId = null;
  let sortedTeams = [];
  let scheduledAnimationTimers = [];

  // --- Functions ---
  function updateGifVisibility() {
    const showGif = localStorage.getItem('showVoteGif') === 'true';
    if (showGif) {
      voteGif.classList.remove('hidden');
      setTimeout(() => voteGif.classList.add('visible'), 10);
    } else {
      voteGif.classList.remove('visible');
      setTimeout(() => voteGif.classList.add('hidden'), 500);
    }
  }

  function updateQRVisibility() {
    const showQR = localStorage.getItem('showQRcode') === 'true';
    if (showQR) {
      voteQR.classList.remove('hidden');
      setTimeout(() => voteQR.classList.add('visible'), 10);
    } else {
      voteQR.classList.remove('visible');
      setTimeout(() => voteQR.classList.add('hidden'), 500);
    }
  }

  function animateValue(element, start, end, duration) {
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    if (start === end) {
      element.innerText = end;
      return;
    }
    const range = end - start;
    let startTime = null;
    function step(timestamp) {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      element.innerText = Math.floor(progress * range + start);
      if (progress < 1) {
        animationFrameId = requestAnimationFrame(step);
      } else {
        element.innerText = end;
      }
    }
    animationFrameId = requestAnimationFrame(step);
  }

  function applyStyles(style) {
    const bgColor = style ? style.backgroundColor : defaultBackgroundColor;
    const textColor = style ? style.textColor : defaultTextColor;
    document.body.style.backgroundColor = bgColor;
    document.body.style.color = textColor;
    teamNameElement.style.color = textColor;
    voteCountElement.style.color = textColor;
  }

  function handleActiveTeamChange(activeTeamId) {
      if (activeTeamListener) activeTeamListener.off();
      if (activeTeamId) {
        activeTeamListener = db.ref(`teams/${activeTeamId}`);
        activeTeamListener.on('value', (teamSnapshot) => {
          const teamData = teamSnapshot.val();
          if (!teamData) return;
          applyStyles(teamData.style);
          const newTeamName = teamData.name || '이름 없음';
          const currentVoteCount = teamData.score || 0;
          if (newTeamName !== currentTeamName) {
            currentTeamName = newTeamName;
            teamNameElement.classList.add('team-change-animate');
            setTimeout(() => {
              teamNameElement.innerText = `현재 팀: ${newTeamName}`;
              teamNameElement.classList.remove('team-change-animate');
            }, 500);
          }
          if (currentVoteCount !== previousVoteCount) {
            animateValue(voteCountElement, previousVoteCount, currentVoteCount, 300);
            previousVoteCount = currentVoteCount;
          }
        });
      } else {
        applyStyles(null);
        const noTeamText = "현재 활성화된 팀이 없습니다.";
        if (currentTeamName !== noTeamText) {
          currentTeamName = noTeamText;
          teamNameElement.classList.add('team-change-animate');
          setTimeout(() => {
            teamNameElement.innerText = noTeamText;
            voteCountElement.innerText = 0;
            previousVoteCount = 0;
            teamNameElement.classList.remove('team-change-animate');
          }, 500);
        }
      }
  }

  function startRankingMode() {
    applyStyles(null);
    document.body.classList.add('ranking-background');
    voteContainer.classList.add('hidden');
    rankingContainer.classList.remove('hidden');
    document.getElementById('rankings').style.display = 'none';
    Object.values(rankItems).forEach(item => { 
      item.name.textContent = ''; 
      item.score.textContent = ''; 
    });
    Object.values(rankElements).forEach(el => el.classList.remove('reveal'));
    drumrollEffect.textContent = '두구두구두구...';
    drumrollEffect.classList.remove('hidden');
    db.ref('teams').once('value', (snapshot) => {
      const teamsData = snapshot.val();
      sortedTeams = Object.keys(teamsData || {}).map(key => ({
        id: key,
        ...teamsData[key]
      })).filter(team => typeof team.score !== 'undefined');
      sortedTeams.sort((a, b) => b.score - a.score);
    });
  }

  function revealRankManually(rank) {
      if (sortedTeams.length === 0 || !rank) return;
      drumrollEffect.classList.add('hidden');
      document.getElementById('rankings').style.display = 'flex';
      const team = sortedTeams[rank - 1];
      if (team && rankItems[rank]) {
          rankItems[rank].name.textContent = team.name || team.id;
          rankItems[rank].score.textContent = `${team.score}점`;
          rankElements[rank].classList.add('reveal');
      }
  }

  function resetToVoteView() {
      document.getElementById('rankings').style.display = 'flex';
      document.body.classList.remove('ranking-background');
      rankingContainer.classList.add('hidden');
      voteContainer.classList.remove('hidden');
      teamNameElement.innerText = '활성화된 팀을 확인 중...';
      voteCountElement.innerText = '0';
      previousVoteCount = 0;
      currentTeamName = '';
      applyStyles(null);
      const previousActiveTeam = localStorage.getItem('previousActiveTeam');
      if (previousActiveTeam) {
        db.ref('activeTeam').set(previousActiveTeam);
        localStorage.removeItem('previousActiveTeam');
      }
      db.ref('/config').update({
          showRankings: false,
          revealRank: null
      });
      db.ref('activeTeam').once('value', (snapshot) => {
          handleActiveTeamChange(snapshot.val());
      });
  }

  // --- Event Listeners ---
  updateGifVisibility();
  updateQRVisibility();

  window.addEventListener('storage', (e) => {
    if (e.key === 'showVoteGif') updateGifVisibility();
    if (e.key === 'showQRcode') updateQRVisibility();

    if (e.key === 'risingText') {
      const data = JSON.parse(e.newValue);
      if (!data || !data.text) return;
      const container = document.getElementById('rising-text-container');
            const { text, effect = 'smoke', quantity = 1, duration = 5, delay = 0, color = '#FFFFFF' } = data;
      
            const spawnWithDelay = (index) => {
              if (index >= quantity) return;
      
              const textElement = document.createElement('div');
              textElement.classList.add('animated-text', `effect-${effect}`);
              textElement.textContent = text;
              textElement.style.color = color; // 적용된 색상으로 설정
              textElement.style.animationDuration = `${duration}s`;
        switch (effect) {
          case 'smoke': textElement.style.left = `${Math.random() * 80 + 10}%`; break;
          case 'fade': textElement.style.left = `${Math.random() * 60 + 20}%`; textElement.style.top = `${Math.random() * 60 + 20}%`; break;
          case 'rain': textElement.style.left = `${Math.random() * 95}%`; textElement.style.animationDelay = `${Math.random() * duration * 0.5}s`; break;
          case 'notice': break;
        }
        container.appendChild(textElement);
        textElement.addEventListener('animationend', () => { textElement.remove(); });
        const timerId = setTimeout(() => { spawnWithDelay(index + 1); }, delay * 1000);
        scheduledAnimationTimers.push(timerId);
      };
      spawnWithDelay(0);
    }

    if (e.key === 'clearAnimations') {
      const container = document.getElementById('rising-text-container');
      container.innerHTML = '';
      scheduledAnimationTimers.forEach(timerId => clearTimeout(timerId));
      scheduledAnimationTimers = [];
    }
  });

  resetRankingButton.addEventListener('click', resetToVoteView);

  db.ref('activeTeam').on('value', (snapshot) => {
    db.ref('/config/showRankings').once('value', showRankingsSnap => {
      if (showRankingsSnap.val()) return;
      handleActiveTeamChange(snapshot.val());
    });
  });

  db.ref('/config/showRankings').on('value', (snapshot) => {
      const showRankings = snapshot.val();
      if (showRankings) {
          startRankingMode();
      } else {
          if (rankingContainer.classList.contains('hidden')) {
          } else {
              resetToVoteView();
          }
      }
  });

  db.ref('/config/revealRank').on('value', (snapshot) => {
      const rankToReveal = snapshot.val();
      if (rankToReveal) {
          revealRankManually(rankToReveal);
      }
  });
});