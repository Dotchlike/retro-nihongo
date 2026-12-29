# 고전게임 일본어

번역 없는 고전 게임을 원어로 읽기 위한 일본어·한자 학습 웹앱입니다.

- 앱: https://dotchlike.github.io/retro-nihongo/
- 루트의 파일들은 `source/tools/build_web.py`로 만든 배포본입니다.
- 원본은 `source/` 폴더에 있습니다.

## 나선의 탑 (`tower/`)

기사와 궁수가 나선계단을 오르는 256x240 도트 액션 게임입니다. 빌드 없이 `tower/index.html`을 열면 실행됩니다.

- `sprites/archer-animated.gif`: 기사 깃털의 움직임을 옮겨 만든 궁수 애니메이션 (`tools/make_archer_gif.py`)
- `font.js`: Galmuri(SIL OFL 1.1)에서 쓰는 글자만 뽑은 비트맵. 게임 문구를 바꾸면 `tools/build_font.py`로 다시 만듭니다.
