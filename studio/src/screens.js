// The TV cycles through Jack's work; the monitor shows whatever he's typing.
import * as THREE from 'three';

const TVS = [
  ['WORKBENCH', 'Mission Bay Daily', '#1f5d7a'], ['CASE STUDY', 'Aeroflow Health', '#3c5a46'], ['WORKBENCH', 'Blown: a San Diego surf atlas', '#2b4f8c'],
  ['CASE STUDY', 'Workiva', '#4a3f6b'], ['WORKBENCH', 'North PB Weather', '#8a5a2b'], ['CASE STUDY', 'Go Bag', '#7a2f2a'],
  ['WORKBENCH', 'La Jolla Cove Chat', '#245e5a'], ['CASE STUDY', 'Grundéns', '#2f4f5f'], ['WORKBENCH', 'Bay Records 2027', '#3d4a2a'],
  ['CASE STUDY', 'Exploding Kittens', '#6b3a2a'], ['WORKBENCH', 'R2, my AI home base', '#33373d'], ['CASE STUDY', 'Ancient Nutrition', '#5a4a2e']];
const FONT = 'Archivo, system-ui, sans-serif', MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
function wrapText(g, s, x, y, maxW, lh) { const w = s.split(' '); let line = ''; for (const word of w) { const t = line ? line + ' ' + word : word; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = word; y += lh; } else line = t; } g.fillText(line, x, y); }

export function createScreens(room) {
  const tv = room.tv.scr, mon = room.desk.scr; let tvI = Math.random() * TVS.length | 0, tvT = 0, monT = 0, row = 0, night = 0;
  const glow = new THREE.PointLight('#88aacc', 0, 4, 1.6); glow.position.set(0, 0.45, 0.55); glow.visible = false; room.tv.g.add(glow);
  const col = new THREE.Color();
  function drawTV() {
    const [k, title, c] = TVS[tvI % TVS.length], g = tv.g, W = tv.c.width, H = tv.c.height;
    const gr = g.createLinearGradient(0, 0, W, H); col.set(c); gr.addColorStop(0, '#' + col.clone().offsetHSL(0, 0.05, 0.06).getHexString()); gr.addColorStop(1, '#' + col.clone().offsetHSL(0.02, 0, -0.07).getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(W * 0.86, H * 0.86, 70 + i * 44, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.075)'; g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.78)'; g.font = `500 24px ${MONO}`; g.fillText(k, 44, 70);
    g.fillStyle = '#fff'; g.font = `700 62px ${FONT}`; wrapText(g, title, 44, 156, W - 110, 68);
    g.fillStyle = '#A8382C'; g.fillRect(44, H - 62, 56, 6); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `500 20px ${MONO}`; g.fillText('Jack Rometty', 116, H - 52);
    tv.t.needsUpdate = true; glow.color.set(c).offsetHSL(0, 0.1, 0.25);
  }
  const CODE = [[0, 'kw', 'const'], [0, 'id', ' studio'], [0, 'op', ' = '], [0, 'fn', 'build'], [0, 'op', '({'], [1, 'id', 'room'], [1, 'op', ': '], [1, 'str', "'north pb'"], [1, 'op', ','], [2, 'id', 'dog'], [2, 'op', ': '], [2, 'str', "'apollo'"], [2, 'op', ','], [3, 'id', 'light'], [3, 'op', ': '], [3, 'fn', 'sun'], [3, 'op', '(now),'], [4, 'op', '})'], [5, '', ''], [6, 'kw', 'await'], [6, 'fn', ' ship'], [6, 'op', '(studio)'], [7, 'cm', '// throw the ball']];
  const COL = { kw: '#c58af9', id: '#e6edf3', op: '#9aa7b4', fn: '#79c0ff', str: '#a5d6a0', cm: '#6e7b88', '': '#fff' };
  function drawMon() {
    const g = mon.g, W = mon.c.width, H = mon.c.height; g.fillStyle = '#10151c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#19212b'; g.fillRect(0, 0, W, 30); g.fillStyle = '#0c1016'; g.fillRect(0, 30, 92, H);
    for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) { g.fillStyle = c; g.beginPath(); g.arc(18 + i * 18, 15, 5.5, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 7; i++) { g.fillStyle = i === 2 ? '#2b3a4d' : '#1a2230'; g.fillRect(10, 44 + i * 22, 50 + (i * 37 % 26), 9); }
    g.font = `500 25px ${MONO}`; g.textBaseline = 'middle';
    const upto = row % (CODE.length + 10); let x = 108, line = -1, n = 0;
    for (const [l, k, s] of CODE) { if (n++ > upto) break; if (l !== line) { line = l; x = 108 + (l > 0 && l < 4 ? 22 : 0); g.fillStyle = '#3b4756'; g.fillText(String(l + 1), 100, 56 + l * 31); x = 140 + (l > 0 && l < 4 ? 28 : 0); } g.fillStyle = COL[k]; g.fillText(s, x, 56 + l * 31); x += g.measureText(s).width; }
    if (Math.floor(monT * 2) % 2 === 0) { g.fillStyle = '#e6edf3'; g.fillRect(x + 3, 56 + Math.max(0, line) * 31 - 12, 11, 24); }
    mon.t.needsUpdate = true;
  }
  let step = 0;
  drawTV(); drawMon();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { drawTV(); drawMon(); });
  return {
    tick(dt) {
      tvT += dt; if (tvT > 7) { tvT = 0; tvI++; drawTV(); }
      monT += dt; step += dt; if (step > 0.32) { step = 0; row++; drawMon(); }
      glow.intensity = glow.visible ? 1.5 * night * (0.92 + 0.08 * Math.sin(tvT * 3)) : 0;
    },
    glow, setNight(n) { night = n; }, setLamps(on) { glow.visible = on; }, next() { tvI++; tvT = 0; drawTV(); },
  };
}
