document.addEventListener('DOMContentLoaded', () => {
   if (navigator.userAgent.match(/samsung/i)) {
       alert("삼성 인터넷의 경우 설정에 따라 배경이 어둡게 표시되는 문제가 있습니다." + 
             "\n설정 -> 밝게 보기를 누르거나 다른 브라우저를 사용하여 주세요." +
             "\n\n" + "크롬, 네이버, 웨일을 권장합니다.");
   }

  // Firebase 초기화
  firebase.initializeApp(firebaseConfig);
  const db = firebase.database();

  // --- State Variables ---
  let activeTeamId = null;
  let userId = sessionStorage.getItem('userId');

  // 사용자 ID가 없으면 생성하고 세션에 저장
  if (!userId) {
    userId = 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    sessionStorage.setItem('userId', userId);
  }

  const teamNameElement = document.getElementById('TeamName');

  // 활성화된 팀의 변경을 실시간으로 감지
  db.ref('activeTeam').on('value', (snapshot) => {
    activeTeamId = snapshot.val();
    if (activeTeamId) {
      // 활성화된 팀의 이름을 가져와 표시
      db.ref(`teams/${activeTeamId}/name`).on('value', (nameSnapshot) => {
        const teamName = nameSnapshot.val() || '이름 없음';
        teamNameElement.innerText = `현재 팀 : ${teamName}`;
      });
    } else {
      teamNameElement.innerText = '현재 활성화된 팀이 없습니다.';
    }
  });

  // 전역 함수로 투표 함수를 노출
  window.voteForActiveTeam = function() {
    if (!activeTeamId) {
      alert('현재 활성화된 투표가 없습니다.');
      return;
    }

    if (!userId) {
      alert("유효한 사용자 ID가 없습니다. 새로고침 후 다시 시도해주세요.");
      return;
    }

    const userVoteRef = db.ref(`votes/${activeTeamId}/${userId}`);

    userVoteRef.once('value', (snapshot) => {
      if (snapshot.exists()) {
        alert('이미 이 팀에 투표하셨습니다.');
      } else {
        // 투표 기록
        userVoteRef.set(true).then(() => {
          // 팀 점수 증가
          const teamScoreRef = db.ref(`teams/${activeTeamId}/score`);
          teamScoreRef.transaction(score => (score || 0) + 1);
          alert('투표가 완료되었습니다.');
        }).catch(error => {
            console.error("투표 처리 중 오류 발생:", error);
            alert("투표 처리 중 오류가 발생했습니다.");
        });
      }
    });
  }
});

