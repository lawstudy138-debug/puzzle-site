// Sliding puzzle game (3x3, 4x4, 5x5). Vanilla JS.
(() => {
  const boardEl = document.getElementById('board');
  const movesEl = document.getElementById('moves');
  const timeEl = document.getElementById('time');
  const bestEl = document.getElementById('best');
  const shuffleBtn = document.getElementById('shuffleBtn');
  const resetBtn = document.getElementById('resetBtn');
  const sizeSelect = document.getElementById('sizeSelect');
  const message = document.getElementById('message');
  const msgText = document.getElementById('msgText');
  const closeMsg = document.getElementById('closeMsg');

  let size = parseInt(sizeSelect.value, 10);
  let tiles = []; // array of numbers, 0 is empty
  let moves = 0;
  let timer = null;
  let seconds = 0;
  let started = false;

  function initBoard(n) {
    size = n;
    boardEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
    boardEl.style.gridAutoRows = `minmax(60px, ${Math.floor(520/size)}px)`;
    resetGame();
  }

  function resetGame() {
    tiles = Array.from({length: size*size}, (_,i) => i+1);
    tiles[tiles.length-1] = 0; // empty last
    moves = 0;
    seconds = 0;
    started = false;
    stopTimer();
    updateUI();
    render();
    loadBest();
  }

  function render() {
    boardEl.innerHTML = '';
    tiles.forEach((val, idx) => {
      const tile = document.createElement('div');
      tile.className = 'tile' + (val===0 ? ' empty' : '');
      tile.dataset.index = idx;
      if(val !== 0) tile.textContent = val;
      tile.addEventListener('click', onTileClick);
      boardEl.appendChild(tile);
    });
  }

  function onTileClick(e) {
    const idx = Number(e.currentTarget.dataset.index);
    if (tryMove(idx)) {
      if (!started) startTimer();
      moves++;
      updateUI();
      render();
      if (isSolved()) win();
    }
  }

  function tryMove(index) {
    const emptyIndex = tiles.indexOf(0);
    const neighbors = getNeighbors(emptyIndex);
    if (neighbors.includes(index)) {
      // swap
      [tiles[emptyIndex], tiles[index]] = [tiles[index], tiles[emptyIndex]];
      return true;
    }
    return false;
  }

  function getNeighbors(idx) {
    const r = Math.floor(idx / size);
    const c = idx % size;
    const neigh = [];
    if (r > 0) neigh.push((r-1)*size + c);
    if (r < size-1) neigh.push((r+1)*size + c);
    if (c > 0) neigh.push(r*size + (c-1));
    if (c < size-1) neigh.push(r*size + (c+1));
    return neigh;
  }

  function shuffle() {
    // generate random permutation until solvable and not solved
    const N = size*size;
    let arr;
    do {
      arr = Array.from({length:N}, (_,i)=>i+1);
      arr[N-1] = 0;
      // Fisher-Yates shuffle
      for (let i=N-1;i>0;i--){
        const j = Math.floor(Math.random()*(i+1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    } while(!isSolvable(arr) || isSameArray(arr, Array.from({length:N}, (_,i)=>i+1).map(x=>x===N?0:x)));
    tiles = arr;
    moves = 0;
    seconds = 0;
    started = false;
    stopTimer();
    render();
    updateUI();
  }

  function isSameArray(a,b){ return a.length===b.length && a.every((v,i)=>v===b[i]); }

  function isSolved() {
    const N = size*size;
    for (let i=0;i<N-1;i++){
      if (tiles[i] !== i+1) return false;
    }
    return tiles[N-1] === 0;
  }

  function isSolvable(arr) {
    // count inversions ignoring 0
    const nums = arr.filter(x=>x!==0);
    let inv = 0;
    for (let i=0;i<nums.length;i++){
      for (let j=i+1;j<nums.length;j++){
        if (nums[i] > nums[j]) inv++;
      }
    }
    if (size % 2 === 1) {
      // odd grid: solvable if inversions even
      return inv % 2 === 0;
    } else {
      // even grid: blank row counting from bottom (1-based)
      const blankIndex = arr.indexOf(0);
      const blankRowFromBottom = size - Math.floor(blankIndex / size);
      return (inv + blankRowFromBottom) % 2 === 0;
    }
  }

  function updateUI() {
    movesEl.textContent = moves;
    timeEl.textContent = formatTime(seconds);
    loadBest();
  }

  function startTimer() {
    if (timer) return;
    started = true;
    timer = setInterval(() => {
      seconds++;
      timeEl.textContent = formatTime(seconds);
    }, 1000);
  }

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function formatTime(s) {
    const m = Math.floor(s/60).toString().padStart(2,'0');
    const sec = (s%60).toString().padStart(2,'0');
    return `${m}:${sec}`;
  }

  function win() {
    stopTimer();
    const timeStr = formatTime(seconds);
    msgText.innerHTML = `Solved in <strong>${moves}</strong> moves and <strong>${timeStr}</strong>.`;
    message.classList.remove('hidden');
    saveBest();
  }

  function saveBest() {
    const key = `puzzle_best_${size}`;
    const current = JSON.parse(localStorage.getItem(key) || 'null');
    const score = {moves, seconds, date: Date.now()};
    // better if fewer moves, or equal moves but less time
    if (!current || score.moves < current.moves || (score.moves === current.moves && score.seconds < current.seconds)) {
      localStorage.setItem(key, JSON.stringify(score));
    }
    loadBest();
  }

  function loadBest() {
    const key = `puzzle_best_${size}`;
    const best = JSON.parse(localStorage.getItem(key) || 'null');
    if (best) {
      bestEl.textContent = `${best.moves} moves · ${formatTime(best.seconds)}`;
    } else {
      bestEl.textContent = '—';
    }
  }

  // keyboard control
  window.addEventListener('keydown', (e) => {
    const emptyIndex = tiles.indexOf(0);
    const r = Math.floor(emptyIndex / size);
    const c = emptyIndex % size;
    let target = null;
    if (e.key === 'ArrowUp') { // move tile below into empty (empty moves down visually)
      if (r < size-1) target = (r+1)*size + c;
    } else if (e.key === 'ArrowDown') {
      if (r > 0) target = (r-1)*size + c;
    } else if (e.key === 'ArrowLeft') {
      if (c < size-1) target = r*size + (c+1);
    } else if (e.key === 'ArrowRight') {
      if (c > 0) target = r*size + (c-1);
    }
    if (target !== null) {
      if (tryMove(target)) {
        if (!started) startTimer();
        moves++;
        updateUI();
        render();
        if (isSolved()) win();
      }
      e.preventDefault();
    }
  });

  // UI hooks
  shuffleBtn.addEventListener('click', () => { shuffle(); });
  resetBtn.addEventListener('click', () => { resetGame(); });
  sizeSelect.addEventListener('change', (e) => { initBoard(parseInt(e.target.value,10)); });
  closeMsg.addEventListener('click', () => { message.classList.add('hidden'); });

  // init default
  initBoard(size);
})();
