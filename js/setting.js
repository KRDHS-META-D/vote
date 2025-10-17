firebase.initializeApp(firebaseConfig);

const db = firebase.database();

function getNumberOfTeams() {
  const teamsInput = document.getElementById('number-of-teams-input');
  return parseInt(teamsInput.value, 10) || 0;
}

function updateTeamCardUI(teamId, isActive) {
  const teamCardElement = document.getElementById(teamId);
  if (!teamCardElement) return;

  const activationButtons = teamCardElement.querySelector('.activation-buttons');
  if (isActive) {
    teamCardElement.classList.add('active-team');
    activationButtons.innerHTML = `<button class="button deactivate-button" onclick="deactivateTeam('${teamId}')">비활성화</button>`;
  } else {
    teamCardElement.classList.remove('active-team');
    activationButtons.innerHTML = `<button class="button activate-button" onclick="activateTeam('${teamId}')">활성화</button>`;
  }
}

function generateTeamCards(numberOfTeams) {
  const teamsGrid = document.querySelector('.teams-grid');
  const scoreTeamSelect = document.getElementById('score-team-select');
  teamsGrid.innerHTML = ''; // Clear existing cards
  scoreTeamSelect.innerHTML = ''; // Clear existing options

  if (numberOfTeams === 0) return;

  for (let i = 1; i <= numberOfTeams; i++) {
    const teamId = `team${i}`;
    const teamCard = document.createElement('div');
    teamCard.classList.add('team-card');
    teamCard.id = teamId;
    teamCard.innerHTML = `
      <h3 id="${teamId}-name" contenteditable="true">팀 ${i}</h3>
      <div class="team-config">
        <div class="style-input">
          <label for="${teamId}-bg-color">배경색:</label>
          <input type="color" id="${teamId}-bg-color" value="#f0f0f0">
        </div>
        <div class="style-input">
          <label for="${teamId}-text-color">글자색:</label>
          <input type="color" id="${teamId}-text-color" value="#333333">
        </div>
      </div>
      <div class="activation-buttons">
        <button class="button activate-button" onclick="activateTeam('${teamId}')">활성화</button>
      </div>
    `;
    teamsGrid.appendChild(teamCard);

    // Add team to score manipulation dropdown
    const option = document.createElement('option');
    option.value = teamId;
    option.textContent = `팀 ${i}`;
    scoreTeamSelect.appendChild(option);
  }

  db.ref().once('value').then(snapshot => {
    const data = snapshot.val();
    const teams = data ? data.teams : null;
    const activeTeamId = data ? data.activeTeam : null;

    if (teams) {
      for (let i = 1; i <= numberOfTeams; i++) {
        const teamId = `team${i}`;
        const teamData = teams[teamId];
        
        if (teamData) {
          const teamNameElement = document.getElementById(`${teamId}-name`);
          if (teamData.name && teamNameElement) {
            teamNameElement.innerText = teamData.name;
            // Update dropdown text as well
            const optionToUpdate = scoreTeamSelect.querySelector(`option[value="${teamId}"]`);
            if(optionToUpdate) optionToUpdate.textContent = teamData.name;
          }

          if (teamData.style) {
            const bgColorInput = document.getElementById(`${teamId}-bg-color`);
            const textColorInput = document.getElementById(`${teamId}-text-color`);
            if (bgColorInput) bgColorInput.value = teamData.style.backgroundColor || '#f0f0f0';
            if (textColorInput) textColorInput.value = teamData.style.textColor || '#333333';
          }
        }
        updateTeamCardUI(teamId, teamId === activeTeamId);
      }
    }
  });
}

function manipulateScore(operation) {
  const teamId = document.getElementById('score-team-select').value;
  const scoreInput = document.getElementById('score-manipulate-input');
  const value = parseInt(scoreInput.value, 10);

  if (!teamId) {
    alert('팀을 선택해주세요.');
    return;
  }
  if (isNaN(value) || value <= 0) {
    alert('유효한 점수를 입력해주세요.');
    return;
  }

  const scoreRef = db.ref(`teams/${teamId}/score`);
  scoreRef.transaction(currentScore => {
    if (operation === 'add') {
      return (currentScore || 0) + value;
    } else { // subtract
      const newScore = (currentScore || 0) - value;
      return newScore < 0 ? 0 : newScore; // 점수가 0 미만으로 내려가지 않도록
    }
  }).then(() => {
    const teamName = document.getElementById('score-team-select').selectedOptions[0].text;
    alert(`${teamName}의 점수가 성공적으로 조작되었습니다.`);
  }).catch(error => {
    alert('점수 조작에 실패했습니다.');
    console.error('Score manipulation failed:', error);
  });
}

function showRisingText() {
  const input = document.getElementById('rising-text-input');
  const colorInput = document.getElementById('rising-text-color');
  const effectSelect = document.getElementById('effect-select');
  const quantityInput = document.getElementById('quantity-input');
  const durationInput = document.getElementById('duration-input');
  const delayInput = document.getElementById('delay-input');

  const text = input.value.trim();
  if (text) {
    const data = {
      text: text,
      color: colorInput.value,
      effect: effectSelect.value,
      quantity: parseInt(quantityInput.value, 10) || 1,
      duration: parseInt(durationInput.value, 10) || 5,
      delay: parseFloat(delayInput.value) || 0,
      timestamp: new Date().getTime()
    };
    localStorage.setItem('risingText', JSON.stringify(data));
    // input.value = '';
  }
}

function forceClearAnimations() {
  localStorage.setItem('clearAnimations', new Date().getTime());
}

// --- 초기화 및 이벤트 리스너 ---
document.addEventListener('DOMContentLoaded', () => {
  const applyButton = document.getElementById('apply-teams-button');
  const teamsInput = document.getElementById('number-of-teams-input');
  const toggleGifButton = document.getElementById('toggle-gif-button');
  const toggleQRcodeButton = document.getElementById('toggle-qrcode')

  // Initialize button state from localStorage
  const showGif = localStorage.getItem('showVoteGif') === 'true';
  toggleGifButton.textContent = showGif ? '투표 집계 보이기' : '투표 집계 숨기기';

  const showQR = localStorage.getItem('showQRcode') === 'true';
  toggleQRcodeButton.textContent = showQR ? "QR코드 보여주기" : "QR코드 숨기기";

  toggleGifButton.addEventListener('click', () => {
    const currentShowGif = localStorage.getItem('showVoteGif') === 'true';
    localStorage.setItem('showVoteGif', !currentShowGif);
    toggleGifButton.textContent = !currentShowGif ? '투표 집계 보이기' : '투표 집계 숨기기';
  });

  toggleQRcodeButton.addEventListener('click', () => {
    const currentShowQR = localStorage.getItem('showQRcode') === 'true';
    localStorage.setItem('showQRcode', !currentShowQR);
    toggleGifButton.textContent = !currentShowGif ? 'QR코드 보여주기' : 'QR코드 숨기기';
  });
  
  // Load existing number of teams
  db.ref('/config/numberOfTeams').once('value').then(snapshot => {
    const numberOfTeams = snapshot.val() || 5;
    teamsInput.value = numberOfTeams;
    generateTeamCards(numberOfTeams);
  });

  applyButton.addEventListener('click', () => {
    const newNumberOfTeams = getNumberOfTeams();
    if (newNumberOfTeams > 0 && newNumberOfTeams <= 20) {
      db.ref('/config').update({ numberOfTeams: newNumberOfTeams })
        .then(() => {
          alert('팀 수가 적용되었습니다.');
          generateTeamCards(newNumberOfTeams);
        });
    } else {
      alert('유효한 팀 수를 입력해주세요 (1-20).');
    }
  });
});

function activateTeam(teamId) {
  const numberOfTeams = getNumberOfTeams();
  db.ref('activeTeam').set(teamId)
    .then(() => {
      alert(`${teamId} 투표가 활성화되었습니다.`);
      for (let i = 1; i <= numberOfTeams; i++) {
        updateTeamCardUI(`team${i}`, `team${i}` === teamId);
      }
    })
    .catch(error => {
      console.error('팀 활성화 실패:', error);
      alert('팀 활성화에 실패했습니다.');
    });
}

function deactivateTeam(teamId) {
  db.ref('activeTeam').remove()
    .then(() => {
        alert(`${teamId} 투표가 비활성화되었습니다.`);
        updateTeamCardUI(teamId, false);
    })
    .catch(error => {
        console.error('팀 비활성화 실패:', error);
        alert('팀 비활성화에 실패했습니다.');
    });
}

function announceRankings() {
  if (confirm('순위 발표를 시작하시겠습니까? vote.html 페이지에 순위가 표시됩니다.')) {
    // Store the current active team before clearing it
    db.ref('activeTeam').once('value').then(snapshot => {
      const activeTeam = snapshot.val();
      if (activeTeam) {
        localStorage.setItem('previousActiveTeam', activeTeam);
      }

      const updates = {
        '/config/showRankings': true,
        '/config/revealRank': null, // Clear previous rank reveals
        '/activeTeam': null
      };
      db.ref().update(updates)
        .then(() => {
          alert('순위 발표 신호를 보냈습니다.');
          document.getElementById('ranking-controls').classList.remove('hidden');
        })
        .catch(error => console.error('순위 발표 실패:', error));
    });
  }
}

function revealRank(rank) {
  db.ref('/config').update({ revealRank: rank });
}

function resetscore() {
  if (confirm('정말로 모든 팀의 점수를 초기화하시겠습니까?')) {
    const updates = {};
    const numberOfTeams = getNumberOfTeams();
    for (let i = 1; i <= numberOfTeams; i++) {
      updates[`teams/team${i}/score`] = 0;
    }
    db.ref().update(updates)
      .then(() => alert('모든 팀의 점수가 0으로 초기화되었습니다.'))
      .catch(error => console.error('점수 초기화 실패:', error));
  }
}

function saveAllTeamData() {
  const updates = {};
  let allNamesValid = true;
  const numberOfTeams = getNumberOfTeams();
  const scoreTeamSelect = document.getElementById('score-team-select');

  for (let i = 1; i <= numberOfTeams; i++) {
    const teamId = `team${i}`;
    
    // Get team name
    const teamNameElement = document.getElementById(`${teamId}-name`);
    const newName = teamNameElement ? teamNameElement.innerText.trim() : '';

    if (newName) {
      updates[`teams/${teamId}/name`] = newName;

      // Update the dropdown option text as well
      const optionToUpdate = scoreTeamSelect.querySelector(`option[value="${teamId}"]`);
      if (optionToUpdate) {
        optionToUpdate.textContent = newName;
      }

    } else {
      allNamesValid = false;
    }

    // Get style data
    const bgColorInput = document.getElementById(`${teamId}-bg-color`);
    const textColorInput = document.getElementById(`${teamId}-text-color`);
    if (bgColorInput && textColorInput) {
        updates[`teams/${teamId}/style`] = {
            backgroundColor: bgColorInput.value,
            textColor: textColorInput.value
        };
    }
  }

  if (!allNamesValid) {
    alert("모든 팀의 이름을 입력해주세요.");
    return;
  }

  if (Object.keys(updates).length > 0) {
    db.ref().update(updates)
      .then(() => alert('모든 팀의 이름과 스타일이 성공적으로 저장되었습니다.'))
      .catch(error => console.error('팀 데이터 저장 실패:', error));
  } else {
    alert('저장할 데이터가 없습니다.');
  }
}
