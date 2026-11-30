// Ember Clash — a complete two-player fighting game. Original fighters, art and names.
// P1 Ember: A/D move, W jump, S block, F punch, G kick. P2 Frost: arrows + K punch, L kick.
// Best of 3 rounds, 60 seconds a round. Click to start.
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const W = 960, H = 540, GROUND = 460;
const keys = {};
addEventListener('keydown', e => { keys[e.key.toLowerCase()] = true; if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault(); onKey(e.key.toLowerCase()); });
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
cv.addEventListener('click', () => { if (!state.started || state.over) startRound(); });

function makeFighter(name, color, x, face) {
  return { name, color, x, y: GROUND, w: 56, h: 110, vx: 0, vy: 0, face, hp: 100, wins: 0, attack: null, attackT: 0, cooldown: 0, blocking: false, hitT: 0 };
}
const state = {
  started: false, over: false, round: 1, timer: 60, timerT: 0,
  p1: makeFighter('Ember', '#ff7043', 260, 1),
  p2: makeFighter('Frost', '#4fc3f7', 700, -1),
  msg: 'Click to start — Ember vs Frost', msgT: 9999, winner: ''
};
function say(m, t) { state.msg = m; state.msgT = t || 150; }
function startRound() {
  state.p1 = makeFighter('Ember', '#ff7043', 260, 1); state.p1.wins = state.p1wins || 0;
  state.p2 = makeFighter('Frost', '#4fc3f7', 700, -1); state.p2.wins = state.p2wins || 0;
  state.timer = 60; state.started = true; state.over = false; state.winner = '';
  say('Round ' + state.round + ' — FIGHT!', 120);
}
function doAttack(f, kind) {
  if (!state.started || state.over || f.cooldown > 0 || f.attack) return;
  f.attack = kind; f.attackT = kind === 'punch' ? 12 : 20; f.cooldown = kind === 'punch' ? 22 : 36;
}
function onKey(k) {
  if (k === 'f') doAttack(state.p1, 'punch');
  if (k === 'g') doAttack(state.p1, 'kick');
  if (k === 'k') doAttack(state.p2, 'punch');
  if (k === 'l') doAttack(state.p2, 'kick');
  if ((k === 'r' || k === 'enter') && state.over) { state.round = 1; state.p1wins = 0; state.p2wins = 0; startRound(); }
}
function hitbox(f) {
  const reach = f.attack === 'kick' ? 78 : 58;
  const x = f.face === 1 ? f.x + f.w / 2 : f.x - f.w / 2 - reach;
  return { x, y: f.y - 78, w: reach, h: 52 };
}
function overlaps(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
function resolveHit(att, def) {
  if (!att.attack || att.attackT <= 0) return;
  // Hit lands once, mid-swing.
  if (att.attackT !== 8 && att.attackT !== 14) return;
  const hb = hitbox(att);
  const body = { x: def.x - def.w / 2, y: def.y - def.h, w: def.w, h: def.h };
  if (!overlaps(hb, body)) return;
  let dmg = att.attack === 'kick' ? 10 : 6;
  if (def.blocking) dmg = 1;
  def.hp = Math.max(0, def.hp - dmg);
  def.hitT = 10;
  def.x += att.face * (def.blocking ? 4 : 14);
  att.attackT = 0; att.attack = null;
  say(att.name + ' hits ' + def.name + ' for ' + dmg + '!', 60);
}
function updateFighter(f, opp, move) {
  const speed = 3.2;
  f.face = opp.x > f.x ? 1 : -1;
  f.blocking = !!move.block;
  if (!f.attack) {
    f.x += move.dx * speed;
    if (move.jump && f.y >= GROUND) f.vy = -11;
  }
  f.vy += 0.6; f.y += f.vy;
  if (f.y > GROUND) { f.y = GROUND; f.vy = 0; }
  f.x = Math.max(40, Math.min(W - 40, f.x));
  if (f.attackT > 0) f.attackT--;
  else if (f.attack) f.attack = null;
  if (f.cooldown > 0) f.cooldown--;
  if (f.hitT > 0) f.hitT--;
}
function endRound(winner) {
  state.over = true; state.winner = winner.name;
  if (winner === state.p1) { state.p1wins = (state.p1wins || 0) + 1; } else { state.p2wins = (state.p2wins || 0) + 1; }
  const p1w = state.p1wins || 0, p2w = state.p2wins || 0;
  if (p1w >= 2 || p2w >= 2) { say(winner.name + ' WINS THE MATCH! Press R for rematch.', 9999); }
  else { state.round++; say(winner.name + ' takes Round ' + (state.round - 1) + '! Click for next round.', 9999); }
}
function update() {
  if (!state.started || state.over) { if (state.msgT > 0) state.msgT--; return; }
  state.timerT++;
  if (state.timerT >= 60) { state.timerT = 0; state.timer--; if (state.timer <= 0) { endRound(state.p1.hp >= state.p2.hp ? state.p1 : state.p2); return; } }
  updateFighter(state.p1, state.p2, { dx: (keys['d'] ? 1 : 0) - (keys['a'] ? 1 : 0), jump: !!keys['w'], block: !!keys['s'] });
  updateFighter(state.p2, state.p1, { dx: (keys['arrowright'] ? 1 : 0) - (keys['arrowleft'] ? 1 : 0), jump: !!keys['arrowup'], block: !!keys['arrowdown'] });
  // Keep fighters from walking through each other.
  const minD = 60;
  if (Math.abs(state.p1.x - state.p2.x) < minD) {
    const mid = (state.p1.x + state.p2.x) / 2;
    state.p1.x = mid - minD / 2 * Math.sign(state.p1.x - state.p2.x || 1);
    state.p2.x = mid + minD / 2 * Math.sign(state.p2.x - state.p1.x || 1);
  }
  resolveHit(state.p1, state.p2); resolveHit(state.p2, state.p1);
  if (state.p1.hp <= 0) endRound(state.p2);
  else if (state.p2.hp <= 0) endRound(state.p1);
  if (state.msgT > 0) state.msgT--;
  document.getElementById('hud-p1').textContent = '🔥 Ember ' + Math.round(state.p1.hp) + '  (' + (state.p1wins || 0) + ' wins)';
  document.getElementById('hud-time').textContent = '⏱ ' + state.timer + '  •  Round ' + state.round;
  document.getElementById('hud-p2').textContent = '❄ Frost ' + Math.round(state.p2.hp) + '  (' + (state.p2wins || 0) + ' wins)';
}
function bar(x, y, w, hp, color, flip) {
  ctx.fillStyle = '#222'; ctx.fillRect(x, y, w, 20);
  ctx.fillStyle = color; const bw = w * hp / 100;
  ctx.fillRect(flip ? x + w - bw : x, y, bw, 20);
  ctx.strokeStyle = '#fff'; ctx.strokeRect(x, y, w, 20);
}
function drawFighter(f) {
  const x = f.x - f.w / 2, y = f.y - f.h;
  ctx.fillStyle = f.hitT > 0 ? '#fff' : f.color;
  ctx.fillRect(x, y, f.w, f.h);
  // Head + eyes, facing the opponent.
  ctx.fillStyle = '#ffe0b2'; ctx.fillRect(x + 10, y - 26, 36, 26);
  ctx.fillStyle = '#000'; ctx.fillRect(x + (f.face === 1 ? 32 : 12), y - 18, 5, 5);
  if (f.blocking) { ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + (f.face === 1 ? f.w - 6 : 0), y + 10, 6, 70); }
  if (f.attack) {
    const reach = f.attack === 'kick' ? 78 : 58;
    ctx.fillStyle = f.attack === 'kick' ? '#ffeb3b' : '#fff59d';
    const ax = f.face === 1 ? x + f.w : x - reach;
    ctx.fillRect(ax, y + (f.attack === 'kick' ? 62 : 30), reach, f.attack === 'kick' ? 14 : 12);
  }
  ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(f.name, f.x, f.y + 22); ctx.textAlign = 'left';
}
function draw() {
  ctx.fillStyle = '#2b1d3a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3d2c5a'; ctx.fillRect(0, 0, W, 90);
  ctx.fillStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(880, 46, 24, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a2c6a'; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#6d4c41'; ctx.fillRect(0, GROUND, W, 8);
  bar(30, 100, 340, state.p1.hp, '#ff7043', false);
  bar(590, 100, 340, state.p2.hp, '#4fc3f7', true);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('🔥 Ember  vs  Frost ❄', W / 2, 118); ctx.textAlign = 'left';
  drawFighter(state.p1); drawFighter(state.p2);
  if (state.msgT > 0) { ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(180, 500, 600, 26); ctx.fillStyle = '#fff'; ctx.font = '15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(state.msg, 480, 518); ctx.textAlign = 'left'; }
  if (state.over) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(state.winner + ' wins!', W / 2, H / 2 - 20);
    ctx.font = '18px sans-serif';
    ctx.fillText('Ember ' + (state.p1wins || 0) + ' — ' + (state.p2wins || 0) + ' Frost', W / 2, H / 2 + 16);
    ctx.fillText('Click for next round, R for rematch', W / 2, H / 2 + 48); ctx.textAlign = 'left';
    document.getElementById('overlay').textContent = state.winner + ' WINS';
  }
}
function loop() { update(); draw(); requestAnimationFrame(loop); }
loop();
