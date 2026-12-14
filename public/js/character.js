'use strict';

const _pixelTreeSprites = {};
function getPixelTreeSprite(stage, isFarmable) {
  const key = `32_${stage}_${isFarmable ? 'f' : 'n'}`;
  if (_pixelTreeSprites[key]) return _pixelTreeSprites[key];
  const pal = isFarmable ? {
    O: '#052e16', E: '#14532d', D: '#15803d', G: '#16a34a', H: '#4ade80', S: '#bbf7d0',
    K: '#2a1608', T: '#5c381c', t: '#7c4d28', L: '#9c663b'
  } : {
    O: '#0b2e13', E: '#14532d', D: '#1b6633', G: '#2ea04b', H: '#65d67c', S: '#bbf7d0',
    K: '#2a1608', T: '#5c381c', t: '#7c4d28', L: '#9c663b'
  };
  const grids = [["................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "................................", "..........OOO......OOO..........", ".........OHGGO....ODDDO.........", "........OSSHGGO..OGGGDDO........", ".......OHHHHHGGOODGGGDDDO.......", ".......OGHHHGGGOODGGGDDDO.......", ".......OGGHGGGGOODDDDDDDO.......", "........OGGGGGO..ODDDDDO........", ".........OGGGOKTtKODDDO.........", "..........OOO.KTtK.OOO..........", "..............KTtK..............", "..............KTtK..............", "..............KTtK..............", "..............KTtK..............", "..............KTtK..............", "..............KTtK..............", "..............KTtK..............", ".............KTTttK.............", "............KKKKKKKK............"], ["................................", "................................", "................................", "...............OOO..............", ".............HHHGDOO............", "...........OHHHHHGGDOO..........", "...........HHSSHHHGGDO..........", "..........OHHHHHHHGGDDO.........", "..........GHHHHHHHGGGDO.........", "........OOHGHHHHHGGGGDDO........", ".......ODHHHGHHHGGGGGDDDO.......", "......ODHHHHHGGGGGGGDDDDDO......", "......ODGHHHGGGGGGGGDDDDDO......", ".....ODDGGHGGGGGGGGDDDDDDDO.....", ".....ODDDGGGGGGGGDDDDDDDDDO.....", ".....ODDDDGGGDDDDDDDDDDDDDO.....", "......ODDDDDDDDDDDDDDDDDDO......", "......ODDDDDDDDDDDDDDDDDDO......", ".......ODDDDDDDOODDDDDDDO.......", "........OODDDOOLtOODDDOO........", "..........OOO.KLtK.OOO..........", "..............KLtK..............", "..............KLtK..............", "..............KLtK..............", "..............KLtK..............", "..............KLtK..............", "..............KLtK..............", ".............KTLtTK.............", ".............KTLtTK.............", ".............KTLtTK.............", ".............KTLtTK.............", "...........KKKKKKKKKK..........."], [".............OOOOOOO............", "..........OOODGGGGDOOO..........", "........OODDDGSSHGGDEEOO........", "......OODGHHGHHHHHGGDDDEOO......", "......ODGHSSHHHHHHGGGGDDEO......", ".....ODGHHHHHHHHHHGGGGDDDEO.....", ".....ODGHHHHHHHHHGGGGGGDDEO.....", "....OEDGGHHHHGGGGGGGGGGDDEEO....", "....ODGGGGHHGGGGGGGGGGDDDDEO....", "...ODGHSHHGGHSHHGGGGGGDDDDDEO...", "..OODGHHHHGGHHHHGGGGDDDDDDDEOO..", "..ODDGHHHHGGHHHHGGGDDDDDDDDEEO..", "..ODDGGHHGGGGHHGGGGDDDDDDDDDEO..", "..ODDGGGGGGGGGGGGGGDDDDDDDDEEO..", "..OEDDGGGGGGGGGGGGGDDDDDDDDEEO..", "..OEDDDDDDDDGGGGGGDDDDDDDDDEEO..", "..OOEDDDDDDDDDDDDDDDDDDDDDEEOO..", "...OEEEDDDEEDDDDDDDDEEDEEEEEO...", "....OOEEEEEOEDDDDDDEEEEEEEOO....", ".....OOOOOOOOEEEEEEEOOOOOOO.....", "............OOEEEEEOO...........", ".............KOOOOO.............", ".............KTLtTK.............", ".............KTKtTK.............", ".............KTLKTK.............", ".............KTLtTK.............", "............KTTLtTTK............", "............KTTLtTTK............", "............KTTLtTTK............", "...........KTTTLtTTTK...........", "...........KTTTLtTTTK...........", "..........KKKKKKKKKKKK.........."]];
  const grid = grids[stage] || grids[2];
  const c = document.createElement('canvas');
  c.width = 32; c.height = 32;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  for (let y = 0; y < 32; y++) {
    const row = grid[y];
    for (let x = 0; x < 32; x++) {
      const ch = row[x];
      if (!ch || ch === '.' || !pal[ch]) continue;
      g.fillStyle = pal[ch];
      g.fillRect(x, y, 1, 1);
    }
  }
  _pixelTreeSprites[key] = c;
  return c;
}

function drawTree(tx, ty, tree, now) {
  const sx = tx * TILE - state.camera.x;
  const sy = ty * TILE - state.camera.y;
  const pct = Math.min(1, (now - tree.plantedAt) / tree.duration);
  const item = ITEMS[tree.grows];
  const stage = pct >= 1 ? 2 : pct >= 0.4 ? 1 : 0;
  const sway = stage === 2 ? Math.round(Math.sin(now * 0.0022 + tx * 0.8) * 1.1) : 0;

  const spr = getPixelTreeSprite(stage, Boolean(item && item.farmable));
  const sw = state.tileSwayMap[`${tx},${ty}`];
  const swAng = (sw && sw.amp > 0.01) ? (Math.sin(sw.phase) * 0.14 * sw.amp + (sw.dir || 1) * 0.05 * sw.amp) : 0;
  ctx.save();
  if (swAng !== 0) {
    ctx.translate(sx + TILE / 2, sy + TILE);
    ctx.rotate(swAng);
    ctx.translate(-(sx + TILE / 2), -(sy + TILE));
  }
  ctx.drawImage(spr, sx + sway, sy, TILE, TILE);

  if (pct >= 1) {
    // Draw the actual grown item sprite as the tree's fruits!
    const fruitCanvas = getItemIconCanvas(tree.grows);
    const pulse = 0.88 + Math.sin(now * 0.007 + tx) * 0.12;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = pulse;
    const fruitPos = [
      [sx + 5 + sway, sy + 5],
      [sx + 18 + sway, sy + 7],
      [sx + 11 + sway, sy + 13]
    ];
    fruitPos.forEach(([fx, fy]) => {
      ctx.drawImage(fruitCanvas, fx, fy, 8, 8);
    });
    ctx.restore();
    ctx.restore();
  } else {
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.beginPath(); ctx.roundRect(sx + 3, sy - 7, 26, 4.5, 2); ctx.fill();
    ctx.fillStyle = item && item.farmable ? '#fde047' : '#6ef2a0';
    ctx.beginPath(); ctx.roundRect(sx + 3, sy - 7, Math.max(2, Math.round(26 * pct)), 4.5, 2); ctx.fill();
  }
}


let _messyEspressoHairSprite = null;
function getMessyEspressoHairSprite() {
  if (_messyEspressoHairSprite) return _messyEspressoHairSprite;
  const pts = [[1,0,"#211d27"],[2,0,"#342d3e"],[3,0,"#423751"],[19,0,"#342d3e"],[2,1,"#211d27"],[3,1,"#211d27"],[4,1,"#342d3e"],[5,1,"#423751"],[7,1,"#342d3e"],[8,1,"#342d3e"],[9,1,"#342d3e"],[10,1,"#342d3e"],[11,1,"#342d3e"],[12,1,"#342d3e"],[13,1,"#342d3e"],[14,1,"#342d3e"],[15,1,"#342d3e"],[17,1,"#211d27"],[18,1,"#423751"],[3,2,"#211d27"],[4,2,"#211d27"],[5,2,"#342d3e"],[6,2,"#423751"],[7,2,"#342d3e"],[8,2,"#423751"],[9,2,"#423751"],[10,2,"#423751"],[11,2,"#423751"],[12,2,"#423751"],[13,2,"#423751"],[14,2,"#423751"],[15,2,"#423751"],[16,2,"#423751"],[17,2,"#342d3e"],[18,2,"#342d3e"],[19,2,"#342d3e"],[20,2,"#342d3e"],[21,2,"#342d3e"],[22,2,"#342d3e"],[23,2,"#342d3e"],[2,3,"#211d27"],[3,3,"#342d3e"],[4,3,"#342d3e"],[5,3,"#423751"],[6,3,"#423751"],[7,3,"#423751"],[8,3,"#342d3e"],[9,3,"#423751"],[10,3,"#423751"],[11,3,"#423751"],[12,3,"#423751"],[13,3,"#342d3e"],[14,3,"#342d3e"],[15,3,"#423751"],[16,3,"#423751"],[17,3,"#423751"],[18,3,"#423751"],[19,3,"#342d3e"],[20,3,"#342d3e"],[21,3,"#342d3e"],[22,3,"#342d3e"],[23,3,"#423751"],[24,3,"#342d3e"],[1,4,"#211d27"],[2,4,"#342d3e"],[3,4,"#342d3e"],[4,4,"#342d3e"],[5,4,"#342d3e"],[6,4,"#342d3e"],[7,4,"#423751"],[8,4,"#423751"],[9,4,"#342d3e"],[10,4,"#342d3e"],[11,4,"#423751"],[12,4,"#423751"],[13,4,"#342d3e"],[14,4,"#342d3e"],[15,4,"#342d3e"],[16,4,"#342d3e"],[17,4,"#423751"],[18,4,"#423751"],[19,4,"#342d3e"],[20,4,"#211d27"],[21,4,"#211d27"],[22,4,"#211d27"],[23,4,"#342d3e"],[24,4,"#342d3e"],[25,4,"#342d3e"],[0,5,"#211d27"],[1,5,"#211d27"],[2,5,"#342d3e"],[3,5,"#211d27"],[4,5,"#211d27"],[5,5,"#342d3e"],[6,5,"#423751"],[7,5,"#423751"],[8,5,"#342d3e"],[9,5,"#211d27"],[10,5,"#211d27"],[11,5,"#342d3e"],[12,5,"#423751"],[13,5,"#423751"],[14,5,"#342d3e"],[15,5,"#211d27"],[16,5,"#211d27"],[17,5,"#342d3e"],[18,5,"#342d3e"],[19,5,"#423751"],[20,5,"#342d3e"],[21,5,"#211d27"],[22,5,"#211d27"],[23,5,"#211d27"],[24,5,"#211d27"],[25,5,"#342d3e"],[0,6,"#211d27"],[1,6,"#342d3e"],[2,6,"#342d3e"],[3,6,"#211d27"],[4,6,"#211d27"],[5,6,"#342d3e"],[6,6,"#423751"],[7,6,"#423751"],[8,6,"#342d3e"],[11,6,"#211d27"],[12,6,"#211d27"],[13,6,"#342d3e"],[14,6,"#423751"],[16,6,"#211d27"],[17,6,"#211d27"],[18,6,"#211d27"],[19,6,"#342d3e"],[20,6,"#342d3e"],[21,6,"#423751"],[22,6,"#423751"],[23,6,"#342d3e"],[0,7,"#211d27"],[1,7,"#342d3e"],[2,7,"#342d3e"],[4,7,"#211d27"],[5,7,"#211d27"],[6,7,"#342d3e"],[7,7,"#342d3e"],[12,7,"#211d27"],[13,7,"#211d27"],[14,7,"#342d3e"],[15,7,"#342d3e"],[18,7,"#211d27"],[19,7,"#211d27"],[20,7,"#211d27"],[21,7,"#342d3e"],[22,7,"#423751"],[23,7,"#423751"],[24,7,"#342d3e"],[0,8,"#211d27"],[1,8,"#342d3e"],[2,8,"#342d3e"],[5,8,"#211d27"],[6,8,"#342d3e"],[13,8,"#211d27"],[14,8,"#211d27"],[15,8,"#211d27"],[20,8,"#211d27"],[21,8,"#211d27"],[22,8,"#342d3e"],[23,8,"#423751"],[24,8,"#342d3e"],[0,9,"#211d27"],[1,9,"#342d3e"],[6,9,"#211d27"],[22,9,"#211d27"],[23,9,"#342d3e"],[24,9,"#342d3e"],[0,10,"#211d27"],[1,10,"#211d27"],[23,10,"#211d27"],[0,11,"#211d27"],[1,11,"#211d27"],[1,12,"#211d27"]];
  const c = document.createElement('canvas');
  c.width = 26;
  c.height = 13;
  const g = c.getContext('2d');
  for (let i = 0; i < pts.length; i++) {
    g.fillStyle = pts[i][2];
    g.fillRect(pts[i][0], pts[i][1], 1, 1);
  }
  _messyEspressoHairSprite = c;
  return c;
}

let _imperialCrownSprite = null;
function getImperialVelvetCrownSprite() {
  if (_imperialCrownSprite) return _imperialCrownSprite;
  const pal = {
    'O': '#451a03', 'Y': '#fef08a', 'A': '#facc15', 'a': '#ca8a04', 'd': '#854d0e',
    'W': '#ffffff', 'w': '#cbd5e1', 's': '#64748b',
    'P': '#fb7185', 'R': '#e11d48', 'r': '#9f1239', 'k': '#4c0519',
    'G': '#4ade80', 'g': '#15803d', 'C': '#38bdf8', 'c': '#0369a1',
    'M': '#ef4444', 'm': '#991b1b'
  };
  const grid = [
    '...........YY...........',
    '..........YWWY..........',
    '.........YAaaAY.........',
    '..........aCCa..........',
    '.........ACccCA.........',
    '.....www..dAAd..www.....',
    '...wwAYAYAWWWWAYAYAww...',
    '..wWPRRRrrAAwwAArrRRPWw.',
    '.wWPRRrrrrRWWWWWRrrrrRPw',
    '.wRrRRRrrrwssswrrrRRRrrw',
    '.sRrRRRrrkAsssAkrrRRRrrs',
    '.sAYkrrrrkAWWWAkrrrrkYAs',
    '.dAaRRkkkAdwWwdAkkkRRaAd',
    '..dGGaaCCaaMdMaaCCaaGGd.',
    '..OgGaaCcaaMmMaaCcaaGgO.',
    '..OdaaaaaaaaaaaaaaaaadO.',
    '..OOOOOOOOOOOOOOOOOOOOO.'
  ];
  const c = document.createElement('canvas');
  c.width = grid[0].length;
  c.height = grid.length;
  const g = c.getContext('2d');
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const ch = grid[y][x];
      if (ch !== '.' && pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  _imperialCrownSprite = c;
  return c;
}

const _punchArmCache = {};
const _gtExactSpriteCache = {};
function drawGtPivot(g, img, pivotX, pivotY, localX, localY, angle) {
  if (!img) return;
  g.save();
  g.translate(localX, localY);
  g.rotate(angle);
  g.drawImage(img, -pivotX, -pivotY);
  g.restore();
}
function getGtAnimImg(k) {
  const im = window._GT_ANIM_IMGS && window._GT_ANIM_IMGS[k];
  return (im && im.complete && im.naturalWidth > 0) ? im : null;
}
function drawOfficialZeusLightningGame(g, x1, y1, ang, dist, pNorm, now) {
  const beam = getGtAnimImg('zeus_beam');
  const spark = getGtAnimImg('zeus_spark');
  if (!beam || !spark) return;
  g.save();
  g.imageSmoothingEnabled = false;
  const x2 = x1 + Math.cos(ang) * dist;
  const y2 = y1 + Math.sin(ang) * dist;
  const tick = Math.floor(now * 0.022);
  const flipY = (tick % 2 === 0) ? 1 : -1;
  const jitterY = ((tick % 3) - 1) * 0.7;
  // Main 30x12 official cyan-white zigzag lightning beam
  g.save();
  g.translate(x1, y1 + jitterY);
  g.rotate(ang);
  g.globalAlpha = 0.28 * pNorm;
  g.fillStyle = '#38bdf8';
  g.beginPath(); g.ellipse(dist * 0.5, 0, dist * 0.52, 5.5, 0, 0, Math.PI * 2); g.fill();
  g.globalAlpha = Math.min(1, pNorm * 1.25);
  g.scale(1, flipY);
  g.drawImage(beam, 0, -6, Math.max(12, Math.round(dist)), 12);
  g.restore();
  // Muzzle spark
  g.save();
  g.globalAlpha = Math.min(1, pNorm);
  g.translate(x1 + Math.cos(ang) * 2, y1 + Math.sin(ang) * 2);
  g.rotate(now * 0.018);
  g.drawImage(spark, -5, -5, 10, 10);
  g.restore();
  // Impact scatter sparks (4 official 11x12 X-sparks)
  const sp = 1 - pNorm * 0.7;
  const defs = [{a:-0.95,s:10},{a:0.85,s:9},{a:-2.15,s:8},{a:2.25,s:9}];
  g.save(); g.globalAlpha = Math.min(1, pNorm * 1.2); g.translate(x2, y2); g.rotate(tick * 0.8);
  g.drawImage(spark, -6, -6, 12, 12); g.restore();
  for (const d of defs) {
    const sx2 = x2 + Math.cos(d.a + ang) * (6 + sp * 7);
    const sy2 = y2 + Math.sin(d.a + ang) * (6 + sp * 7);
    const sz = Math.max(4, Math.round(d.s * (0.45 + pNorm * 0.55)));
    g.save(); g.globalAlpha = Math.min(1, pNorm); g.translate(sx2, sy2); g.rotate(now * 0.015);
    g.drawImage(spark, -sz/2, -sz/2, sz, sz); g.restore();
  }
  g.restore();
}
function drawOfficialRaymanPunchGame(g, ox, oy, ang, maxDist, punchAnim, now, isGold) {
  const spin0 = getGtAnimImg(isGold ? 'gray_spin0' : 'ray_spin0');
  const spin1 = getGtAnimImg(isGold ? 'gray_spin1' : 'ray_spin1');
  const trail = getGtAnimImg(isGold ? 'gray_trail' : 'ray_trail');
  const fist  = getGtAnimImg(isGold ? 'gray_fist'  : 'ray_fist');
  if (!spin0 || !trail || !fist) return;
  // punchAnim counts down from 0.18 -> 0, so prog goes 0 -> 1
  const prog = Math.max(0, Math.min(1, 1 - (punchAnim / 0.18)));
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(ox, oy);
  g.rotate(ang);
  if (prog < 0.28) {
    // Circular wind-up spin!
    const sp = (Math.floor(now * 0.028) % 2 === 0) ? spin0 : (spin1 || spin0);
    g.save();
    g.rotate(prog * Math.PI * 5);
    g.drawImage(sp, -14, -14, 28, 28);
    g.restore();
  } else {
    // Giant 3-block Rayman Fist blast + tapered energy trail + official cartoon puffs!
    const p = (prog - 0.28) / 0.72;
    const reach = p < 0.60 ? (p / 0.60) : (1 - (p - 0.60) / 0.40 * 0.35);
    const dist = Math.max(14, reach * Math.max(76, maxDist));
    g.globalAlpha = p > 0.75 ? Math.max(0, 1 - (p - 0.75) / 0.25) : 0.96;
    g.drawImage(trail, 2, -7, Math.round(dist - 4), 14);
    g.drawImage(fist, Math.round(dist - 10), -11, 22, 22);
    const puffIdx = Math.min(3, Math.floor(p * 4));
    const puff = getGtAnimImg('puff' + (puffIdx + 1));
    if (puff && p > 0.18) {
      g.globalAlpha = Math.max(0, 1 - p * 1.05);
      for (let b = 0; b < 3; b++) {
      const bx = 22 + b * 24;
      if (dist >= bx - 6) g.drawImage(puff, bx - 10, -10 + (b % 2 ? 2 : -2), 20, 20);
      }
    }
  }
  g.restore();
}

function getExactSpriteCanvas(key) {
  if (_gtExactSpriteCache[key]) return _gtExactSpriteCache[key];
  const bank = window._GT_EXACT_BANK;
  if (!bank || !bank[key]) return null;
  const [w, h, pts] = bank[key];
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let i = 0; i < pts.length; i++) {
    g.fillStyle = pts[i][2];
    g.fillRect(pts[i][0], pts[i][1], 1, 1);
  }
  _gtExactSpriteCache[key] = c;
  return c;
}

let _obsidianWingSpriteCache = null;
function getObsidianPhoenixWingSprite() {
  if (_obsidianWingSpriteCache) return _obsidianWingSpriteCache;
  const pal = {
    B: '#f9191a', F: '#d61817', A: '#be161a', K: '#ab1517',
    C: '#891515', I: '#721819', D: '#531917', E: '#3b1112'
  };
  const grid = [
    '.........A......',
    '..........A.....',
    '..........BA....',
    '..........BCA...',
    '.........AACB...',
    '.........BCACB..',
    '........BCCBCB..',
    '......AACDCBCA..',
    'AAAAAACCDDCBDCB.',
    '.CCCCCDDEDCADCB.',
    '.DDDDDEEEDCBDCA.',
    '..EEEEEEEDCADCF.',
    '..EEEEEEEDCADCA.',
    '...EEEEEDCADDCA.',
    '....EEEEDCADDCA.',
    '.....EDCAIEDCA..',
    '......EDCADEDCA.',
    '......DKIEEDCA..',
    '.......DA.EDCK..',
    '.......A..EDCA..',
    '...........DCA..',
    '...........AA...',
    '............A...'
  ];
  const c = document.createElement('canvas');
  c.width = grid[0].length;
  c.height = grid.length;
  const g = c.getContext('2d');
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const ch = grid[y][x];
      if (ch !== '.' && pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  _obsidianWingSpriteCache = c;
  return c;
}

let _focusedEyesSpriteCache = null;
function getFocusedEyesSprite() {
  if (_focusedEyesSpriteCache) return _focusedEyesSpriteCache;
  const grid = [
    '...LLLLL.....LLLLL...',
    '..LWWWWWL...LWWWWWL..',
    '.LWWWWWWWL.LWWWWWWWL.',
    'LWWWWWWWWWCWWWWWWWWWL',
    'LWWWWWWWWWCWWWWWWWWWL',
    'LWWWWWWWWWCWWWWWWWWWL',
    '.LWWWWWWWL.LWWWWWWWL.',
    '..LWWWWWL...LWWWWWL..',
    '...LLLLL.....LLLLL...'
  ];
  const pal = { L: '#bae6fd', C: '#7dd3fc', W: '#ffffff' };
  const c = document.createElement('canvas');
  c.width = grid[0].length;
  c.height = grid.length;
  const g = c.getContext('2d');
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      const ch = grid[y][x];
      if (ch !== '.' && pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  _focusedEyesSpriteCache = c;
  return c;
}

function drawFocusedEyesLightningBolt(ctx, startX, startY, angle, lenPx, px, now, shootFrac, facingDir) {
  const bolt = getGtAnimImg('gt_fe_bolt');
  const spark = getGtAnimImg('gt_fe_spark');
  if (!bolt || !spark) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Clamp to strict Growtopia 2-block max range (64 px at 32px tile)
  const maxRange = (typeof TILE === 'number' ? TILE * 2.0 : 64);
  const dist = Math.max(12, Math.min(lenPx, maxRange));
  const tick = Math.floor(now / 45);
  const flipY = (tick % 2 === 0) ? 1 : -1;
  const boltH = 14;

  // ONE SINGLE unbroken particles.png (6,3) bolt cropped to exact bbox (1,10,30,12)
  // stretching continuously from the eyes all the way to the hit point!
  ctx.save();
  ctx.translate(startX, startY);
  ctx.rotate(angle);
  ctx.scale(1, flipY);
  ctx.globalAlpha = Math.min(1, 0.78 + 0.22 * shootFrac);
  ctx.drawImage(bolt, 1, 10, 30, 12, 0, -boltH / 2, dist, boltH);
  ctx.restore();

  // Crisp 4-point cyan-white electric X-sparks (particles.png 7,3) bursting at impact point
  const endX = startX + Math.cos(angle) * dist;
  const endY = startY + Math.sin(angle) * dist;
  const spSpots = [
    { ox: 0,  oy: 0,  sz: 16, ph: 0 },
    { ox: -5, oy: -4, sz: 12, ph: 1 },
    { ox: 4,  oy: 5,  sz: 11, ph: 2 }
  ];
  for (let i = 0; i < spSpots.length; i++) {
    const sp = spSpots[i];
    if (i > 0 && ((tick + sp.ph) % 2 === 0)) continue;
    ctx.save();
    ctx.translate(endX + sp.ox, endY + sp.oy);
    ctx.rotate(((tick + sp.ph) % 2) * (Math.PI / 4));
    ctx.globalAlpha = Math.min(1, 0.80 + 0.20 * shootFrac);
    ctx.drawImage(spark, -sp.sz / 2, -sp.sz / 2, sp.sz, sp.sz);
    ctx.restore();
  }
  ctx.restore();
}
function getMuscularPunchSprite(skin) {
  const key = skin.id;
  if (_punchArmCache[key]) return _punchArmCache[key];
  const pal = {
    'L': skin.light,
    'B': skin.base,
    'S': skin.shade,
    'D': skin.deep
  };
  // 20x10 muscular pixel arm + soft-shaded 4-finger clenched fist (Tasarım #2)
  const grid = [
    '...........DDDDD....',
    '..........DLLBBBDD..',
    '..DDDDDDD.DLBBSSSSD.',
    '.DLLLLLLBDLBBBLBBBD.',
    'DLLBBBBBBBSBBSSSSSD.',
    'DBBBBBBBBBSBBBLBBSD.',
    'DSSBBBBBBBSBBSSSSSD.',
    '.DDSSSSSSSDSSBBLBSD.',
    '..........DDSSDDDD..',
    '............DDDDD...'
  ];
  const w = grid[0].length, h = grid.length;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      if (ch !== '.' && pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  _punchArmCache[key] = c;
  return c;
}

// Exact 1:1 Frost Shoe (11x4) Sprite
function buildPixelSprite(w, h, rows, pal, flipX) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch !== '.' && pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(flipX ? (w - 1 - x) : x, y, 1, 1);
      }
    }
  }
  return c;
}
const FROST_SHOE_PAL = {"0": "#a1cdd6", "1": "#7fcfdf", "2": "#3b5f6c", "3": "#eceff7", "4": "#71cfe1", "5": "#a9e6f3", "6": "#a0dfef", "7": "#a6dbee", "8": "#355559", "9": "#6fc5dc", "A": "#dff3f7", "B": "#d5f1f7", "C": "#62bbcf", "D": "#9adcf4", "E": "#4ba7c0", "F": "#6fc9e1", "G": "#2a5b6d", "H": "#93daeb", "I": "#94d5e4", "J": "#92d6df", "K": "#7bc9da"};
const FROST_SHOE_ROWS = [".....01....", "23453678...", "29ABCDEDEFG", "G99F6HIJH6K"];
const FROST_SHOE_R = buildPixelSprite(11, 4, FROST_SHOE_ROWS, FROST_SHOE_PAL, false);
const FROST_SHOE_L = buildPixelSprite(11, 4, FROST_SHOE_ROWS, FROST_SHOE_PAL, true);
const FIERY_EYES_PAL = {"R": "#dc0a0a", "O": "#ff8c00", "Y": "#ffd000", "W": "#fefce8"};
const FIERY_EYE1_R = buildPixelSprite(10, 13, ["..R.......", "..........", "..R...R...", "..RR..R...", "..RRR.R...", ".ROOOROR..", "ROYYYOYOR.", "OYWWWYWYOR", "OYWWWWWWYO", "OYWWWWWWYO", "OYWWWWWWYO", ".OYYYYYYO.", "..OOOOOO.."], FIERY_EYES_PAL, false);
const FIERY_EYE2_R = buildPixelSprite(10, 13, ["..........", "......R...", "......R...", ".....RRR..", "...R.RRR..", "..ROROOR..", ".ROYOYYOYO", "ROYWYWWWYO", "OYWWWWWWYO", "OYWWWWWWYO", "OYWWWWWWYO", ".OYYYYYYO.", "..OOOOOO.."], FIERY_EYES_PAL, false);
const FIERY_EYE1_L = buildPixelSprite(10, 13, ["..........", "......R...", "......R...", ".....RRR..", "...R.RRR..", "..ROROOR..", ".ROYOYYOYO", "ROYWYWWWYO", "OYWWWWWWYO", "OYWWWWWWYO", "OYWWWWWWYO", ".OYYYYYYO.", "..OOOOOO.."], FIERY_EYES_PAL, true);
const FIERY_EYE2_L = buildPixelSprite(10, 13, ["..R.......", "..........", "..R...R...", "..RR..R...", "..RRR.R...", ".ROOOROR..", "ROYYYOYOR.", "OYWWWYWYOR", "OYWWWWWWYO", "OYWWWWWWYO", "OYWWWWWWYO", ".OYYYYYYO.", "..OOOOOO.."], FIERY_EYES_PAL, true);

function drawFieryEyesFlameJet(g, ox, oy, angle, len, now, punchT) {
  g.save();
  g.translate(ox, oy);
  g.rotate(angle);
  const tNow = now * 0.018;

  // Warm fiery glow aura
  g.shadowColor = 'rgba(249, 115, 22, 0.92)';
  g.shadowBlur = 14;

  // Billowing overlapping cloud puffs expanding from eyes to target block
  const puffs = Math.max(8, Math.floor(len / 4.2));
  for (let i = 0; i <= puffs; i++) {
    const t = i / puffs;
    const x = t * len;
    const swirlY = Math.sin(tNow * 1.9 - i * 0.85) * (1.8 + t * 3.8);
    const swirlX = Math.cos(tNow * 1.4 - i * 0.7) * 1.4;
    const rOuter = (2.8 + t * 6.8 + Math.sin(tNow * 2.3 + i) * 1.1) * (0.7 + 0.3 * punchT);

    // Outer smoky-crimson cloud layer
    g.fillStyle = (i % 2 === 0)
      ? `rgba(185, 28, 28, ${(0.48 + 0.22 * (1 - t * 0.4)) * punchT})`
      : `rgba(220, 38, 38, ${(0.56 + 0.22 * (1 - t * 0.4)) * punchT})`;
    g.beginPath();
    g.arc(x + swirlX, swirlY, rOuter, 0, Math.PI * 2);
    g.fill();

    // Secondary offset cloud lobe for organic puffy flame silhouette
    g.fillStyle = `rgba(239, 68, 68, ${0.52 * punchT})`;
    g.beginPath();
    g.arc(x - swirlX * 0.8, swirlY + (i % 2 === 0 ? -rOuter * 0.38 : rOuter * 0.38), rOuter * 0.72, 0, Math.PI * 2);
    g.fill();

    // Vibrant orange billowing fire cloud
    g.fillStyle = `rgba(249, 115, 22, ${0.78 * punchT})`;
    g.beginPath();
    g.arc(x + swirlX * 0.5, swirlY * 0.65, rOuter * 0.70, 0, Math.PI * 2);
    g.fill();

    // Golden-yellow hot inner flame cloud
    g.fillStyle = `rgba(250, 204, 21, ${0.88 * punchT})`;
    g.beginPath();
    g.arc(x, swirlY * 0.35, rOuter * 0.42, 0, Math.PI * 2);
    g.fill();

    // White-hot core near eye stream
    if (t < 0.72) {
      g.fillStyle = `rgba(254, 252, 232, ${0.9 * punchT})`;
      g.beginPath();
      g.arc(x, swirlY * 0.15, Math.max(1.1, rOuter * 0.20), 0, Math.PI * 2);
      g.fill();
    }
  }

  // Roaring cloudy fireball burst at impact point
  const bx = len;
  const pulseR = 8.5 + Math.sin(tNow * 2.7) * 1.8;
  const burstOffsets = [
    { dx: -2, dy: -3, r: pulseR * 0.85, c: `rgba(185, 28, 28, ${0.65 * punchT})` },
    { dx: 2,  dy: 3,  r: pulseR * 0.82, c: `rgba(220, 38, 38, ${0.7 * punchT})` },
    { dx: 0,  dy: 0,  r: pulseR,        c: `rgba(249, 115, 22, ${0.86 * punchT})` },
    { dx: -1, dy: 1,  r: pulseR * 0.62, c: `rgba(250, 204, 21, ${0.94 * punchT})` },
    { dx: 0,  dy: 0,  r: pulseR * 0.32, c: `rgba(254, 252, 232, ${0.98 * punchT})` }
  ];
  for (const b of burstOffsets) {
    g.fillStyle = b.c;
    g.beginPath();
    g.arc(bx + b.dx, b.dy, b.r, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();
}

function drawCharacterSprite(g, sx, sy, facing, walkPhase, punchAnim, isPreview, punchAngle, punchDist, actor) {
  const now = Date.now();
  const eq = (actor && actor.equipped) ? actor.equipped : state.equipped;
  const skinId = (actor && actor.skinTone) ? actor.skinTone : state.skinTone;
  const actorOnGround = actor ? !!actor.onGround : state.player.onGround;
  const actorVx = actor ? (actor.vx || 0) : state.player.vx;
  const pw = 22;
  const skin = SKIN_TONES.find((t) => t.id === skinId) || SKIN_TONES[0];
  const moving = !isPreview && Math.abs(actorVx) > 10 && actorOnGround;
  const bob = moving ? Math.abs(Math.sin(walkPhase)) * -1.5 : (isPreview ? Math.sin(now * 0.004) * 1 : 0);
  const legSwing = moving ? Math.sin(walkPhase) * 3.5 : 0;
  const actorSitting = !isPreview && (actor ? !!actor.sitting : !!(state.player && state.player.sitting));
  const cy = sy + bob + (actorSitting ? 4 : 0);

  // 0. SHADOW ON GROUND
  if (!isPreview && actorOnGround) {
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.beginPath();
    g.ellipse(sx + pw / 2, sy + 30, 10, 3, 0, 0, Math.PI * 2);
    g.fill();
  }

  // 1. WINGS & CAPES (Back)
  if (eq.back && CLOTHING[eq.back]) {
    const wObj = CLOTHING[eq.back];
    const flap = Math.sin(now * 0.014) * 4.5;
    if (wObj.themeSprite && window._TG_THEME_SPRITES && window._TG_THEME_SPRITES[wObj.themeSprite]) {
      const twSpr = window._TG_THEME_SPRITES[wObj.themeSprite];
      const isAirT = !isPreview && !actorOnGround;
      const flapScX = isAirT ? (1.06 + Math.sin(now * 0.018) * 0.14) : (0.94 + Math.sin(now * 0.005) * 0.04);
      const flapScY = isAirT ? (1.04 - Math.sin(now * 0.018) * 0.08) : 0.96;
      const wSize = 44;
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(Math.round(sx + pw / 2), Math.round(cy + 14));
      g.scale(facing * flapScX, flapScY);
      g.drawImage(twSpr, -wSize / 2, -wSize / 2, wSize, wSize);
      g.restore();
    } else if (window._GT_WINGS_DATA && window._GT_WINGS_DATA[eq.back]) {
      const isAirW = !isPreview && !actorOnGround;
      drawGtWingSprite(g, eq.back, Math.round(sx + pw / 2), Math.round(cy + 15), facing, isAirW, moving, isPreview, now);
    } else if (eq.back === 'cosmic_cape') {
      // Flowing starry cape
      g.fillStyle = '#3b0764';
      g.beginPath();
      g.moveTo(sx + 4, cy + 12);
      g.lineTo(sx - 6 - Math.sin(now * 0.008) * 2, cy + 29);
      g.lineTo(sx + pw + 6 + Math.sin(now * 0.008) * 2, cy + 29);
      g.lineTo(sx + pw - 4, cy + 12);
      g.closePath();
      g.fill();
      g.strokeStyle = '#c084fc'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#fef08a';
      g.fillRect(sx - 1, cy + 19, 2, 2); g.fillRect(sx + pw - 2, cy + 24, 2, 2); g.fillRect(sx + 2, cy + 25, 2, 2);
    } else if (eq.back === 'obsidian_phoenix') {
      // Pixel-exact Crimson-Maroon Wings: slightly larger + glides wide & flaps dynamically in mid-air!
      const isAir = !isPreview && !actorOnGround;
      const isGliding = isAir && state.keys.jump;
      // Calm & steady on the ground (no constant flapping); wide gliding spread when holding W in air!
      const openFactor = isGliding
        ? 1.28
        : isAir
          ? 1.04
          : 0.88;
      const bottomFlare = isGliding
        ? 0.20
        : isAir
          ? 0.08
          : 0;
      const glideTilt = isGliding
        ? -0.14
        : isAir
          ? -0.05
          : 0;
      const auraPulse = isGliding ? 0.48 : 0.26;
      const aura = g.createRadialGradient(sx + pw / 2, cy + 14, 3, sx + pw / 2, cy + 14, isAir ? 42 : 32);
      aura.addColorStop(0, `rgba(190, 22, 26, ${auraPulse})`);
      aura.addColorStop(0.55, `rgba(59, 17, 18, ${auraPulse * 0.65})`);
      aura.addColorStop(1, 'rgba(190, 22, 26, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(sx + pw / 2, cy + 14, isAir ? 42 : 32, 0, Math.PI * 2); g.fill();

      const wSpr = getObsidianPhoenixWingSprite();
      const sc = isPreview ? 0.78 : 1;
      const dw = Math.round(20 * sc);
      const dh = Math.round(28 * sc);
      g.save();
      g.imageSmoothingEnabled = false;
      // Right wing: shoulder anchored + bottom flares wide outward when jumping
      g.save();
      g.translate(Math.round(sx + pw / 2 + 4 * sc), Math.round(cy + 13));
      g.rotate(glideTilt);
      g.transform(openFactor, 0, bottomFlare, 1, 0, 0);
      g.drawImage(wSpr, 0, Math.round(-dh * 0.36), dw, dh);
      g.restore();
      // Left wing: shoulder anchored + bottom flares wide outward when jumping
      g.save();
      g.translate(Math.round(sx + pw / 2 - 4 * sc), Math.round(cy + 13));
      g.rotate(-glideTilt);
      g.transform(-openFactor, 0, -bottomFlare, 1, 0, 0);
      g.drawImage(wSpr, 0, Math.round(-dh * 0.36), dw, dh);
      g.restore();
      g.restore();
    } else if (eq.back === 'davinci_wings') {
      // Mechanical wooden/gold Da Vinci wings
      for (const dir of [-1, 1]) {
        const bx = dir < 0 ? sx + 2 : sx + pw - 2;
        g.save();
        g.translate(bx, cy + 14);
        g.rotate(dir * (0.25 + flap * 0.05));
        g.fillStyle = '#92400e'; g.fillRect(dir < 0 ? -16 : 0, -3, 16, 3);
        g.fillStyle = '#facc15'; g.fillRect(dir < 0 ? -15 : 1, -2, 4, 2);
        g.fillStyle = '#fef3c7';
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(dir * 16, -2); g.lineTo(dir * 14, 9); g.lineTo(dir * 4, 7);
        g.closePath(); g.fill();
        g.strokeStyle = '#78350f'; g.lineWidth = 1; g.stroke();
        g.restore();
      }
    } else if (eq.back === 'golden_wings' || eq.back === 'angel_wings' || eq.back === 'nightmare_devil_wings' || eq.back === 'ripper_wings') {
      // 100% Official 2-Frame Growtopia Wing Flap (+0 <-> +1) + Authentic Jump Particles!
      const isAir = !isPreview && !actorOnGround;
      const isGliding = isAir && state.keys.jump;
      const flapFrame = isAir ? (Math.floor(now * 0.011) % 2) : (Math.floor(now * 0.0052) % 2);
      const wImg = getGtAnimImg(eq.back + '_' + flapFrame) || getGtAnimImg(eq.back + '_0');
      const wingScale = 1.0;
      const yOff = isAir ? Math.sin(now * 0.014) * 1.4 : (flapFrame ? -0.9 : 0.4);
      const tSec = now * 0.001;

      g.save();
      g.imageSmoothingEnabled = false;
      // Official wing-specific particles when jumping / gliding
      if (isAir || isPreview) {
        if (eq.back === 'golden_wings') {
          const fg = getGtAnimImg('feather_gold');
          const sg = getGtAnimImg('star_gold');
          if (fg && sg) {
            for (let i = 0; i < 3; i++) {
              const ph = (tSec * 2.1 + i * 0.33) % 1;
              g.globalAlpha = (isAir ? 1 : 0.45) * (1 - ph);
              const fx = sx - 4 + i * 11 + Math.sin(tSec * 5 + i * 2) * 3;
              const fy = cy + 16 + ph * 16;
              g.drawImage(i === 1 ? sg : fg, Math.round(fx), Math.round(fy), 9, 9);
            }
          }
        } else if (eq.back === 'angel_wings') {
          const fw = getGtAnimImg('feather_wht');
          if (fw) {
            for (let i = 0; i < 3; i++) {
              const ph = (tSec * 1.9 + i * 0.33) % 1;
              g.globalAlpha = (isAir ? 1 : 0.4) * (1 - ph);
              const fx = sx - 4 + i * 11 + Math.sin(tSec * 5 + i * 2) * 3;
              const fy = cy + 16 + ph * 16;
              g.drawImage(fw, Math.round(fx), Math.round(fy), 9, 9);
            }
          }
        } else if (eq.back === 'nightmare_devil_wings') {
          const pa = getGtAnimImg(Math.floor(tSec * 10) % 2 === 0 ? 'purple_aura0' : 'purple_aura1');
          if (pa) {
            g.globalAlpha = isGliding ? 0.62 : 0.38;
            g.drawImage(pa, Math.round(sx - 5), Math.round(cy + 1), 32, 30);
          }
        } else if (eq.back === 'ripper_wings') {
          const ra = getGtAnimImg('red_aura');
          if (ra) {
            g.globalAlpha = isGliding ? 0.58 : 0.34;
            g.drawImage(ra, Math.round(sx - 5), Math.round(cy + 2), 32, 28);
          }
        }
      }
      g.globalAlpha = 1;
      if (wImg) {
        g.drawImage(wImg, Math.round(sx + pw / 2 - 16), Math.round(cy + yOff), 32, 32);
      }
      g.restore();
    } else {
      // Feathered / Dragon / Cyber / Rainbow Wings
      const col = wObj.color === 'rainbow' ? `hsl(${(now * 0.14) % 360}, 92%, 62%)` : wObj.color;
      const col2 = wObj.color === 'rainbow' ? `hsl(${(now * 0.14 + 55) % 360}, 92%, 74%)` : 'rgba(255,255,255,0.48)';
      for (const dir of [-1, 1]) {
        const wx = dir < 0 ? sx - 6 : sx + pw + 6;
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(wx, cy + 12 + flap, 11, 5.5, dir * 0.42, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.stroke();
        // Second feather layer
        g.fillStyle = col2;
        g.beginPath();
        g.ellipse(wx - dir * 1, cy + 15 + flap * 0.7, 7, 3.5, dir * 0.25, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  // 2-4. 100% OFFICIAL 1:1 GROWTOPIA CHARACTER (Legs, Torso, Arms, Head & Expressions)
  g.save();
  g.imageSmoothingEnabled = false;
  const px = Math.round(sx);
  const py = Math.round(sy);
  const pcy = Math.round(cy);
  const isAirChar = !isPreview && !actorOnGround;
  const isPunching = punchAnim > 0;
  const isFocusedPunch = (eq.face === 'focused_eyes' && eq.hand !== 'zeus_bolt' && isPunching);
  const isFieryPunch = (eq.face === 'fiery_eyes' && isPunching);
  const isRaymanHands = (eq.hand === 'rayman_fist');

  // Center of 32x32 official Growtopia character aligned to GrowVerse hitbox (pw=22, h=30)
  const charCx = Math.round(sx + pw / 2);
  const charCy = Math.round(cy + 15);
  const armSwing = moving ? Math.sin(walkPhase) * 0.42 : 0;

  g.save();
  g.translate(charCx, charCy);
  g.scale(facing, 1);

  // 2a. Back arm (in Jump, BOTH arms raise SAME direction: forward & up! Rayman uses floating glove!)
  if (isRaymanHands && !isFieryPunch && !isFocusedPunch) {
    const rm1 = getGtAnimImg('rayman_1');
    if (rm1) {
      const gBob = Math.sin(now * 0.007 + 1.5) * 1.2;
      const gx = isAirChar ? 10 : (moving ? 9 - Math.sin(walkPhase) * 2.5 : 9);
      const gy = isAirChar ? -4 : 3 + gBob;
      g.drawImage(rm1, Math.round(gx), Math.round(gy), 11, 10);
    }
  } else if (!isFieryPunch) {
    const backArmRot = isAirChar ? -2.55 : (isPunching && !isFocusedPunch) ? 0.42 : -armSwing;
    drawGtPivot(g, getGtAnimImg('gt_arm_r'), 23, 17, 7, 1, backArmRot);
  }

  // 2b. Flat Upright Growtopia Stride Legs (official leg_l & leg_r — no sideways tilting!)
  let legLx = 0, legLy = 0, legRx = 0, legRy = 0;
  if (isAirChar) {
    legLx =  0; legLy =  0;
    legRx =  0; legRy =  0;
  } else if (moving) {
    const s = Math.sin(walkPhase);
    legLx = -s * 2.2;
    legRx =  s * 2.2;
    legLy = -Math.max(0, -s) * 1.4;
    legRy = -Math.max(0,  s) * 1.4;
  }
  const legLImg = getGtAnimImg('gt_leg_l');
  const legRImg = getGtAnimImg('gt_leg_r');
  if (legLImg) g.drawImage(legLImg, Math.round(-16 + legLx), Math.round(-16 + legLy));
  if (legRImg) g.drawImage(legRImg, Math.round(-16 + legRx), Math.round(-16 + legRy));

  // Optional Growboard / Frost Pulse Boots / Shoes directly on official 1:1 legs!
  if (eq.feet && CLOTHING[eq.feet]) {
    const fObj = CLOTHING[eq.feet];
    if (fObj.isBoard) {
      const hover = Math.round(Math.sin(now * 0.012) * 1.5);
      g.fillStyle = '#0f172a'; g.fillRect(-13, 12 + hover, 26, 4);
      g.fillStyle = '#22d3ee'; g.fillRect(-12, 13 + hover, 24, 1);
      g.fillStyle = '#38bdf8'; g.fillRect(-8, 14 + hover, 16, 1);
    } else if (fObj.id === 'frost_pulse_boots' && typeof FROST_SHOE_R !== 'undefined') {
      const shoeW = 9, shoeH = 5;
      const s1x = Math.round(-8 + legLx);
      const sy1 = Math.round(11 + legLy);
      const s2x = Math.round(3 + legRx);
      const sy2 = Math.round(11 + legRy);
      g.save();
      g.imageSmoothingEnabled = false;
      g.shadowColor = 'rgba(56, 189, 248, 0.80)';
      g.shadowBlur = 5;
      g.drawImage(FROST_SHOE_R, s1x, sy1, shoeW, shoeH);
      g.drawImage(FROST_SHOE_R, s2x, sy2, shoeW, shoeH);
      g.restore();
      // Animated icy sparkle glint on boots
      const spPhase = Math.floor((now * 0.008) % 4);
      if (spPhase === 0 || spPhase === 2) {
        g.fillStyle = 'rgba(240, 254, 255, 0.95)';
        const gx = spPhase === 0 ? s1x + 2 : s2x + 6;
        const gy = spPhase === 0 ? sy1 + 1 : sy2 + 1;
        g.fillRect(gx, gy, 1, 1);
      }
    } else {
      const drawPixelShoe = (fx, fy) => {
        g.fillStyle = '#0f172a';
        g.fillRect(fx - 1, fy + 3, 9, 2);
        g.fillStyle = fObj.color || '#38bdf8';
        g.fillRect(fx, fy, 8, 3);
        g.fillStyle = fObj.accent || '#ffffff';
        g.fillRect(fx + 5, fy + 1, 3, 2);
        g.fillStyle = fObj.stripe || '#e2e8f0';
        g.fillRect(fx + 1, fy + 1, 3, 1);
      };
      drawPixelShoe(Math.round(-8 + legLx), Math.round(11 + legLy));
      drawPixelShoe(Math.round(3 + legRx), Math.round(11 + legRy));
    }
  }

  // 3. Official Bare Growtopia Torso + Removable Shirt & Pants layers!
  const bareImg = getGtAnimImg('gt_body_bare') || getGtAnimImg('gt_body');
  if (bareImg) g.drawImage(bareImg, -16, -16);

  // Removable Shirt layer (null = bare chest!)
  if (eq.shirt && CLOTHING[eq.shirt] && CLOTHING[eq.shirt].themeSprite && window._TG_THEME_SPRITES && window._TG_THEME_SPRITES[CLOTHING[eq.shirt].themeSprite]) {
    const clSpr = window._TG_THEME_SPRITES[CLOTHING[eq.shirt].themeSprite];
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(clSpr, -14, -2, 28, 22);
    g.restore();
  } else if (eq.shirt === 'gt_green_shirt') {
    const sg = getGtAnimImg('gt_shirt_green');
    if (sg) g.drawImage(sg, -16, -16);
  } else if (eq.shirt && CLOTHING[eq.shirt]) {
    const sc = CLOTHING[eq.shirt].color || '#38bdf8';
    g.fillStyle = sc;
    g.fillRect(-10, 0, 20, 8);
    // Crisp pixel shading & collar accent
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(-10, 0, 2, 8);
    g.fillRect(8, 0, 2, 8);
    g.fillRect(-10, 7, 20, 1);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(-6, 1, 12, 2);
    g.fillRect(-1, 1, 2, 6);
  }

  // Removable Pants layer (null = basic white/gray shorts!)
  if (eq.pants === 'gt_blue_jeans') {
    const pb = getGtAnimImg('gt_pants_blue');
    if (pb) g.drawImage(pb, -16, -16);
  } else if (eq.pants && CLOTHING[eq.pants]) {
    const pc = CLOTHING[eq.pants].color || '#1e3a8a';
    g.fillStyle = '#475569';
    g.fillRect(-10, 8, 20, 1); // belt
    g.fillStyle = '#facc15';
    g.fillRect(-1, 8, 2, 1);   // gold buckle
    g.fillStyle = pc;
    g.fillRect(-10, 9, 20, 4);
    g.fillRect(-10, 13, 8, 1);
    g.fillRect(2, 13, 8, 1);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.fillRect(-10, 9, 2, 5);
    g.fillRect(8, 9, 2, 5);
  }

  // 4. Official Growtopia Head & Expressions (idle / blink / jump1 / jump2 / punch)
  const tSecC = now * 0.001;
  const isBlink = (!isPunching && !isAirChar && (tSecC % 3.2) > 3.05);
  const headKey = isPunching ? 'gt_head_punch'
                : isAirChar  ? (Math.sin(tSecC * 9) > 0 ? 'gt_head_jump1' : 'gt_head_jump2')
                : isBlink    ? 'gt_head_blink'
                : 'gt_head_idle';
  const headImg = getGtAnimImg(headKey) || getGtAnimImg('gt_head_idle');
  if (headImg) g.drawImage(headImg, -16, -16);

  // 4a-ii. Official 3-frame Focused Eyes (#1204) drawn at EXACT (-16, -16) dy=0!
  if (eq.face === 'focused_eyes') {
    g.save();
    g.imageSmoothingEnabled = false;
    if (isFocusedPunch) {
      g.fillStyle = 'rgba(125, 211, 252, 0.34)';
      g.beginPath();
      g.arc(3.5, -10, 7.2, 0, Math.PI * 2);
      g.fill();
      const feImg = getGtAnimImg((Math.floor(now / 55) % 4 === 0) ? 'gt_fe_idle1' : 'gt_fe_punch');
      if (feImg) g.drawImage(feImg, -16, -16);
    } else {
      const feImg = getGtAnimImg((Math.floor(now / 280) % 2 === 0) ? 'gt_fe_idle1' : 'gt_fe_idle2');
      if (feImg) g.drawImage(feImg, -16, -16);
    }
    g.restore();
  }

  // 4b. Front Arm (Exact 1:1 Growtopia: Jump raises front arm ON TOP of cheek at -2.55 rad matching back arm!)
  if (isFocusedPunch) {
    drawGtPivot(g, getGtAnimImg('gt_arm_l'), 9, 17, -7, 1, -2.68);
  } else if (!isPunching && !isRaymanHands) {
    const frontArmRot = isAirChar ? -2.55 : armSwing;
    drawGtPivot(g, getGtAnimImg('gt_arm_l'), 9, 17, -7, 1, frontArmRot);
  }

  g.restore();
  const eyeX = facing > 0 ? px + 8 : px + 5;
  const pupilOff = facing > 0 ? 2 : 0;

  // FACE ACCESSORIES
  if (eq.face === 'sunglasses') {
    g.fillStyle = '#0f172a';
    g.fillRect(eyeX - 1, pcy + 5, 11, 3);
    g.fillStyle = '#38bdf8';
    g.fillRect(eyeX, pcy + 5, 3, 1); g.fillRect(eyeX + 5, pcy + 5, 3, 1);
  } else if (eq.face === 'cyclops_visor') {
    g.fillStyle = '#dc2626';
    g.fillRect(eyeX - 1, pcy + 5, 11, 3);
    g.fillStyle = '#fecaca';
    g.fillRect(eyeX + 1, pcy + 6, 7, 1);
  } else if (eq.face === 'focused_eyes') {
    // Drawn at exact 1:1 dy=0 inside 32x32 character transform above!
  } else if (eq.face === 'zeus_eyes') {
    g.fillStyle = `rgba(56, 189, 248, ${0.42 + 0.38 * Math.sin(now * 0.02)})`;
    g.fillRect(eyeX - 1, pcy + 4, 11, 5);
    g.fillStyle = '#e0f2fe';
    g.fillRect(eyeX + pupilOff, pcy + 5, 2, 2);
    g.fillRect(eyeX + 5 + pupilOff, pcy + 5, 2, 2);
  } else if (eq.face === 'fiery_eyes') {
    const e1 = facing > 0 ? FIERY_EYE1_R : FIERY_EYE1_L;
    const e2 = facing > 0 ? FIERY_EYE2_R : FIERY_EYE2_L;
    const fy = pcy + 0.5;
    const pulse = 8 + Math.sin(now * 0.015) * 2.5;
    g.save();
    g.imageSmoothingEnabled = false;
    g.shadowColor = 'rgba(249, 115, 22, 0.95)';
    g.shadowBlur = pulse;
    g.drawImage(e1, eyeX - 2.5, fy, 6.5, 9);
    g.drawImage(e2, eyeX + 5, fy, 6.5, 9);
    g.restore();
    // Animated flickering ember above flame tips
    const flk = Math.floor((now * 0.012) % 3);
    g.fillStyle = flk === 0 ? '#ef4444' : (flk === 1 ? '#f97316' : '#facc15');
    g.fillRect(eyeX + (facing > 0 ? 0 : 8), fy - 1 - (flk % 2), 1, 1);
  } else if (eq.face === 'kitsune_mask') {
    g.fillStyle = '#f8fafc';
    g.fillRect(px + 2, pcy + 1, 18, 11);
    g.fillStyle = '#dc2626';
    g.fillRect(px + 3, pcy + 2, 3, 3); g.fillRect(px + 16, pcy + 2, 3, 3);
    g.fillRect(px + 9, pcy + 9, 4, 2);
    g.fillStyle = '#111';
    g.fillRect(eyeX, pcy + 5, 3, 2); g.fillRect(eyeX + 5, pcy + 5, 3, 2);
  }

  // 5a. HAIR (wearable under hats/crowns!)
  if (eq.hair === 'messy_espresso_hair') {
    const spr = getMessyEspressoHairSprite();
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(charCx, 0);
    g.scale(facing, 1);
    g.drawImage(spr, -13, charCy - 19, 26, 13);
    g.restore();
  } else if (eq.hair === 'spiky_hair') {
    g.fillStyle = '#0284c7';
    g.fillRect(px + 2, pcy - 2, 18, 4);
    g.fillStyle = '#38bdf8';
    g.fillRect(px + 4, pcy - 6, 3, 4); g.fillRect(px + 9, pcy - 7, 4, 5); g.fillRect(px + 15, pcy - 5, 3, 3);
  } else if (eq.hair === 'anime_hair') {
    g.fillStyle = '#e2e8f0';
    g.fillRect(px + 1, pcy - 3, 20, 5);
    g.fillStyle = '#ffffff';
    g.fillRect(px + 3, pcy - 6, 4, 4); g.fillRect(px + 9, pcy - 7, 5, 5); g.fillRect(px + 15, pcy - 5, 4, 4);
    g.fillRect(facing > 0 ? px + 1 : px + 17, pcy + 2, 4, 8);
  }

  // 5b. HEAD / HATS / CROWNS (drawn over hair!)
  if (eq.head && CLOTHING[eq.head] && CLOTHING[eq.head].themeSprite && window._TG_THEME_SPRITES && window._TG_THEME_SPRITES[CLOTHING[eq.head].themeSprite]) {
    const hSpr = window._TG_THEME_SPRITES[CLOTHING[eq.head].themeSprite];
    const hw = 28, hh = 24;
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(Math.round(charCx), Math.round(charCy - 20));
    g.scale(facing, 1);
    g.drawImage(hSpr, -hw / 2, -hh / 2, hw, hh);
    g.restore();
  } else if (eq.head === 'golden_crown') {
    const gcx = Math.round(charCx - 11);
    const gcy = Math.round(charCy - 21);
    g.fillStyle = '#eab308';
    g.fillRect(gcx, gcy, 22, 5);
    g.fillStyle = '#fef08a';
    g.fillRect(gcx, gcy - 3, 4, 3); g.fillRect(gcx + 9, gcy - 4, 4, 4); g.fillRect(gcx + 18, gcy - 3, 4, 3);
    g.fillStyle = '#ef4444'; g.fillRect(gcx + 10, gcy + 1, 2, 2);
    g.fillStyle = '#38bdf8'; g.fillRect(gcx + 4, gcy + 1, 2, 2); g.fillRect(gcx + 16, gcy + 1, 2, 2);
  } else if (eq.head === 'imperial_velvet_crown') {
    const spr = getImperialVelvetCrownSprite();
    const crW = 28, crH = 18;
    const cx0 = Math.round(charCx - crW / 2);
    const cy0 = Math.round(charCy - 33);
    g.save();
    g.imageSmoothingEnabled = false;
    g.drawImage(spr, cx0, cy0, crW, crH);
    g.restore();
    const glints = [
      { x: 14.0, y: 1.5, p: 0.4 },
      { x: 14.0, y: 4.5, p: 2.2 },
      { x: 5.5,  y: 9.0, p: 3.8 },
      { x: 22.5, y: 12.0, p: 5.1 }
    ];
    for (let gi = 0; gi < glints.length; gi++) {
      const gl = glints[gi];
      const pulse = Math.pow(Math.max(0, Math.sin(now * 0.0042 + gl.p)), 3);
      if (pulse > 0.14) {
        const gx = Math.round(cx0 + gl.x);
        const gy = Math.round(cy0 + gl.y);
        g.save();
        g.globalAlpha = Math.min(1, pulse);
        if (pulse > 0.55) {
          g.fillStyle = '#fef08a';
          g.fillRect(gx - 2, gy, 1, 1); g.fillRect(gx + 2, gy, 1, 1);
          g.fillRect(gx, gy - 2, 1, 1); g.fillRect(gx, gy + 2, 1, 1);
        }
        g.fillStyle = '#ffffff';
        g.fillRect(gx - 1, gy, 3, 1);
        g.fillRect(gx, gy - 1, 1, 3);
        g.restore();
      }
    }
  } else if (eq.head === 'hellfire_horns') {
    g.fillStyle = '#7f1d1d'; g.fillRect(px + 2, pcy - 1, 18, 4);
    g.fillStyle = '#dc2626'; g.fillRect(px - 1, pcy - 7, 4, 7); g.fillRect(px + 19, pcy - 7, 4, 7);
    g.fillStyle = '#f97316'; g.fillRect(px, pcy - 10, 3, 4); g.fillRect(px + 19, pcy - 10, 3, 4);
    g.fillStyle = '#fde047'; g.fillRect(px + 1, pcy - 11, 2, 2); g.fillRect(px + 19, pcy - 11, 2, 2);
  } else if (eq.head === 'samurai_helm') {
    g.fillStyle = '#1e293b'; g.fillRect(px, pcy - 3, 22, 6); g.fillRect(px - 1, pcy + 2, 4, 6); g.fillRect(px + 19, pcy + 2, 4, 6);
    g.fillStyle = '#facc15'; g.fillRect(px + 5, pcy - 6, 3, 3); g.fillRect(px + 14, pcy - 6, 3, 3); g.fillRect(px + 8, pcy - 4, 6, 2);
  } else if (eq.head === 'cat_hat') {
    g.fillStyle = '#38bdf8'; g.fillRect(px + 3, pcy - 7, 16, 8);
    g.fillRect(px + 4, pcy - 10, 3, 3); g.fillRect(px + 15, pcy - 10, 3, 3);
    g.fillStyle = '#111'; g.fillRect(px + 7, pcy - 4, 2, 2); g.fillRect(px + 13, pcy - 4, 2, 2);
    g.fillStyle = '#f472b6'; g.fillRect(px + 10, pcy - 3, 2, 1);
  } else if (eq.head === 'wizard_hat') {
    g.fillStyle = '#6d28d9'; g.fillRect(px - 1, pcy, 24, 3);
    g.fillRect(px + 4, pcy - 4, 14, 4); g.fillRect(px + 7, pcy - 8, 8, 4); g.fillRect(px + 9, pcy - 11, 4, 3);
    g.fillStyle = '#fde047'; g.fillRect(px + 9, pcy - 6, 3, 3);
  } else if (eq.head === 'ninja_mask') {
    g.fillStyle = '#1e293b'; g.fillRect(px + 2, pcy, 18, 5); g.fillRect(px + 2, pcy + 9, 18, 5);
    g.fillStyle = '#dc2626'; g.fillRect(px + 2, pcy + 3, 18, 2);
  } else if (eq.head === 'top_hat') {
    g.fillStyle = '#111827'; g.fillRect(px, pcy, 22, 3); g.fillRect(px + 5, pcy - 10, 12, 10);
    g.fillStyle = '#dc2626'; g.fillRect(px + 5, pcy - 2, 12, 2);
  } else if (eq.head === 'cowboy_hat') {
    g.fillStyle = '#92400e'; g.fillRect(px - 2, pcy, 26, 3); g.fillRect(px + 4, pcy - 6, 14, 6);
    g.fillStyle = '#facc15'; g.fillRect(px + 4, pcy - 1, 14, 1);
  } else if (eq.head === 'headphones') {
    g.fillStyle = '#ec4899'; g.fillRect(px + 2, pcy - 2, 18, 2);
    g.fillRect(px - 1, pcy + 4, 3, 6); g.fillRect(px + 20, pcy + 4, 3, 6);
  } else if (eq.head === 'viking_helm') {
    g.fillStyle = '#94a3b8'; g.fillRect(px + 2, pcy - 2, 18, 6);
    g.fillStyle = '#f8fafc'; g.fillRect(px - 2, pcy - 7, 4, 6); g.fillRect(px + 20, pcy - 7, 4, 6);
  }
  g.restore();

  // 6. FRONT HAND / WEAPON & GROWTOPIA FAN-CONE PUNCH ANIMATION (Reference Style)
  const _pEl = punchAnim > 0 ? Math.max(0, Math.min(1, 1 - punchAnim / 0.18)) : 0;
  const punchT = punchAnim > 0 ? (_pEl < 0.28 ? (_pEl / 0.28) : _pEl < 0.56 ? 1.0 : Math.max(0, 1 - (_pEl - 0.56) / 0.44)) : 0;
  const pAng = (typeof punchAngle === 'number') ? punchAngle : (facing > 0 ? 0 : Math.PI);
  const pdx = Math.cos(pAng);
  const pdy = Math.sin(pAng);
  const ext = punchT * 10;
  const shX = sx + pw / 2 + facing * 4;
  const shY = cy + 16;
  const hx = (facing > 0 ? sx + pw - 2 : sx - 8) + pdx * ext;
  const hy = cy + pdy * ext;

  if (punchT > 0.01 && eq.hand === 'zeus_bolt') {
    // 100% Official Zeus' Lightning Bolt Punch with real official gt_arm_l!
    const zh = getGtAnimImg('zeus_held');
    const armImg = getGtAnimImg('gt_arm_l');
    const shOx = Math.round(sx + pw / 2 - facing * 7);
    const shOy = Math.round(cy + 16);
    // Real official front arm aiming along pAng from shoulder
    if (armImg) {
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(shOx, shOy);
      g.rotate(pAng - Math.PI / 2);
      if (facing < 0) g.scale(-1, 1);
      g.drawImage(armImg, -9, -17);
      g.restore();
    }
    // Zeus held right in the palm at the tip of gt_arm_l (+7px along pAng)
    const palmX = shOx + Math.cos(pAng) * 7;
    const palmY = shOy + Math.sin(pAng) * 7;
    if (zh) {
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(Math.round(palmX), Math.round(palmY));
      g.rotate(pAng);
      if (facing < 0) g.scale(1, -1);
      g.drawImage(zh, -13, -5, 26, 11);
      g.restore();
    }
    const tipX = palmX + Math.cos(pAng) * 13;
    const tipY = palmY + Math.sin(pAng) * 13;
    const zLen = Math.max(28, (typeof punchDist === 'number' ? punchDist : 54) * (0.55 + 0.45 * punchT));
    drawOfficialZeusLightningGame(g, tipX, tipY, pAng, zLen, punchT, now);
  } else if (punchT > 0.05 && eq.face === 'focused_eyes') {
    // Da Vinci 1:1 Focused Eyes: single continuous bolt from exact dy=0 eyes to target (max 2 blocks)
    const eyeOriginX = sx + pw / 2 + facing * 9;
    const eyeOriginY = cy + 5.2;
    const targetLen = (typeof punchDist === 'number' ? punchDist : 56);
    drawFocusedEyesLightningBolt(g, eyeOriginX, eyeOriginY, pAng, targetLen, 1, now, punchT, facing);
  } else if (punchT > 0.08 && eq.face === 'fiery_eyes') {
    // Fiery Eyes: BOTH hands point together toward the target while roaring flames shoot from eyes!
    g.save();
    g.translate(px + (facing > 0 ? 5 : 17), pcy + 15);
    g.rotate(pAng);
    g.fillStyle = skin.base; g.fillRect(0, -1.5, 7, 3);
    g.fillStyle = skin.light; g.fillRect(1, -1, 5, 1);
    g.fillStyle = skin.deep; g.fillRect(7, -1.5, 3, 3);
    g.fillStyle = '#facc15'; g.fillRect(9, -1, 1, 2);
    g.restore();
    const eyeOriginX = sx + pw / 2 + facing * 6;
    const eyeOriginY = cy + 6;
    const targetLen = (typeof punchDist === 'number' ? punchDist : 56) * (0.45 + 0.55 * punchT);
    drawFieryEyesFlameJet(g, eyeOriginX, eyeOriginY, pAng, targetLen, now, punchT);
  } else if (punchT > 0.08 && eq.hand === 'rayman_fist') {
    // 100% Official Rayman's Fist 3-Block Punch (Normal White OR Golden Charged on hold!)
    const shOx = Math.round(sx + pw / 2 + facing * 4);
    const shOy = Math.round(cy + 16);
    const isHolding = !!((state.keys && state.keys.punch) || (state.mouse && state.mouse.down));
    const isGoldCharge = isHolding && ((now % 1400) > 650);
    const rDist = Math.max(76, typeof punchDist === 'number' ? punchDist + 24 : 84);
    drawOfficialRaymanPunchGame(g, shOx, shOy, pAng, rDist, punchAnim, now, isGoldCharge);
  } else if (punchT > 0.05) {
    // 1:1 Official Growtopia Chunky Skin-Matched Punch Arm + Bright White Speed Streaks!
    const gtPa = getGtAnimImg('gt_punch_arm');
    const gtSt = getGtAnimImg('gt_streaks');
    const targetLen = (typeof punchDist === 'number' ? punchDist : 50) * (0.38 + 0.62 * punchT);
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(Math.round(sx + pw / 2 - facing * 6), Math.round(cy + 17));
    g.rotate(pAng - Math.PI / 2);
    const armW = 12;
    const armH = Math.max(20, Math.round(targetLen * 0.96 + 6));
    if (gtSt && punchT > 0.45) {
      g.globalAlpha = Math.min(0.95, (punchT - 0.45) * 1.9);
      g.drawImage(gtSt, -5, 4, 10, Math.round(armH * 0.62));
      g.globalAlpha = 1;
    }
    if (gtPa) {
      g.drawImage(gtPa, -armW / 2, -2, armW, armH);
    }
    g.restore();
  } else if (eq.hand && CLOTHING[eq.hand]) {
    const hObj = CLOTHING[eq.hand];
    if (hObj.themeSprite && window._TG_THEME_SPRITES && window._TG_THEME_SPRITES[hObj.themeSprite]) {
      const stSpr = window._TG_THEME_SPRITES[hObj.themeSprite];
      const isAirS = !isPreview && !actorOnGround;
      const swingRot = moving ? Math.sin(walkPhase) * 0.28 : 0;
      const punchRot = punchT * 0.65;
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(Math.round(facing > 0 ? sx + pw + 1 : sx - 1), Math.round(cy + 16));
      g.scale(facing, 1);
      g.rotate((isAirS ? -0.32 : 0.14) + swingRot + punchRot);
      g.drawImage(stSpr, -12, -20, 26, 26);
      g.restore();
    } else if (eq.hand === 'rayman_fist') {
      // Detached floating front white glove (player_handitem5.png 0,0)
      const rm0 = getGtAnimImg('rayman_0');
      const isAirR = !isPreview && !actorOnGround;
      const gBob = Math.sin(now * 0.007) * 1.2;
      const swingX = moving ? Math.sin(walkPhase) * 3 : 0;
      const fx = Math.round(facing > 0 ? (sx - 4 + swingX) : (sx + pw - 6 - swingX));
      const fy = Math.round(isAirR ? (cy + 10) : (cy + 17 + gBob));
      if (rm0) {
        g.save();
        g.imageSmoothingEnabled = false;
        g.drawImage(rm0, fx, fy, 10, 9);
        g.restore();
      }
    } else if (eq.hand === 'zeus_bolt') {
      // 100% Official Zeus' Lightning Bolt held in front palm by its gold center grip!
      const zh = getGtAnimImg('zeus_held');
      const isAirZ = !isPreview && !actorOnGround;
      const armSw = moving ? Math.sin(walkPhase) * 0.42 : 0;
      const fRot = isAirZ ? -2.55 : armSw;
      const localPalmX = -7 - Math.sin(fRot) * 7;
      const localPalmY =  1 + Math.cos(fRot) * 7;
      const palmX = Math.round(sx + pw / 2) + localPalmX * facing;
      const palmY = Math.round(cy + 15) + localPalmY;
      if (zh) {
        g.save();
        g.imageSmoothingEnabled = false;
        g.translate(Math.round(palmX), Math.round(palmY));
        g.scale(facing, 1);
        g.rotate(isAirZ ? -0.78 : -0.22 + armSw * 0.35);
        const pulse = 0.16 + 0.14 * Math.sin(now * 0.012);
        g.fillStyle = `rgba(56, 189, 248, ${pulse})`;
        g.beginPath(); g.ellipse(0, 0, 14, 4.5, 0, 0, Math.PI * 2); g.fill();
        g.drawImage(zh, -13, -5, 26, 11);
        if (Math.sin(now * 0.022) > 0.15) {
          g.fillStyle = '#ffffff';
          g.fillRect(9, 1, 2, 2);
          g.fillRect(-11, -3, 2, 2);
        }
        g.restore();
      }
    } else if (eq.hand === 'legendary_katana') {
      g.fillStyle = '#78350f'; g.fillRect(hx + 2, hy + 14, 3, 6);
      g.fillStyle = '#f43f5e'; g.fillRect(hx + 2, hy - 1, 3, 15);
      g.fillStyle = '#fff'; g.fillRect(hx + 3, hy, 1, 13);
      g.fillStyle = '#facc15'; g.fillRect(hx, hy + 13, 7, 2);
    } else if (eq.hand === 'growsaber_blue' || eq.hand === 'growsaber_red') {
      g.fillStyle = '#475569'; g.fillRect(hx + 2, hy + 14, 3, 6);
      g.fillStyle = hObj.color; g.fillRect(hx + 1, hy - 2, 5, 16);
      g.fillStyle = '#ffffff'; g.fillRect(hx + 2.5, hy - 1, 2, 14);
    } else if (eq.hand === 'flame_sword') {
      g.fillStyle = '#78350f'; g.fillRect(hx + 2, hy + 14, 3, 6);
      g.fillStyle = '#f97316'; g.fillRect(hx + 1, hy + 2, 5, 12);
      g.fillStyle = '#fde047'; g.fillRect(hx + 2, hy + 4, 3, 7);
    } else if (eq.hand === 'magic_staff') {
      g.fillStyle = '#78350f'; g.fillRect(hx + 3, hy + 10, 3, 12);
      g.fillStyle = '#a855f7'; g.beginPath(); g.arc(hx + 4.5, hy + 8, 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f3e8ff'; g.fillRect(hx + 3, hy + 6, 2, 2);
    } else {
      g.fillStyle = '#78350f'; g.fillRect(hx + 3, hy + 10, 3, 12);
      g.fillStyle = hObj.color; g.fillRect(hx - 1, hy + 8, 11, 4);
      g.fillStyle = '#ffffff'; g.fillRect(hx + 1, hy + 9, 4, 1.5);
    }
  }
}

// ============================================================
// ONLINE MULTIPLAYER CLIENT (Strictly Online WebSocket)
// ============================================================
