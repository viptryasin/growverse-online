'use strict';

// ============================================================
// 7. HIGH-DETAIL PROCEDURAL PIXEL-ART SPRITE CACHE
// ============================================================
const spriteCache = {};

const SPR = 64; // High-detail 2x internal sprite resolution

function makeSprite(key, drawFn) {
  if (spriteCache[key]) return spriteCache[key];
  const c = document.createElement('canvas');
  c.width = SPR; c.height = SPR;
  const g = c.getContext('2d');
  g.scale(2, 2); // Draw in 32x32 logical coordinates at 2x crispness!
  drawFn(g);
  spriteCache[key] = c;
  return c;
}

function drawBevelBlock(g, base, light, dark) {
  const gr = g.createLinearGradient(0, 0, 32, 32);
  gr.addColorStop(0, light);
  gr.addColorStop(0.22, base);
  gr.addColorStop(1, dark);
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.fillRect(1, 1, 30, 2); g.fillRect(1, 1, 2, 30);
  g.fillStyle = 'rgba(0,0,0,0.28)';
  g.fillRect(1, 29, 30, 2); g.fillRect(29, 1, 2, 30);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.8; g.strokeRect(0.4, 0.4, 31.2, 31.2);
}

function buildSprites() {
  // Dirt (organic layered soil + pebbles)
  makeSprite('tile_' + T.DIRT, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 32);
    gr.addColorStop(0, '#82512e'); gr.addColorStop(1, '#5e371b');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#4e2c14';
    for (let i = 0; i < 16; i++) g.fillRect((i * 7 + 2) % 27, (i * 11 + 3) % 27, 3.5, 2.5);
    g.fillStyle = '#9c663e';
    for (let i = 0; i < 10; i++) g.fillRect((i * 13 + 4) % 27, (i * 5 + 2) % 27, 2.5, 2);
    g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(0, 29, 32, 3);
  });

  // Grass (lush overhang + blades + soil)
  makeSprite('tile_' + T.GRASS, (g) => {
    g.drawImage(spriteCache['tile_' + T.DIRT], 0, 0, 32, 32);
    const gr = g.createLinearGradient(0, 0, 0, 11);
    gr.addColorStop(0, '#6ee777'); gr.addColorStop(0.5, '#34a84f'); gr.addColorStop(1, '#1e7835');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 9);
    g.fillStyle = '#86efac'; g.fillRect(0, 0, 32, 2.5);
    g.fillStyle = '#25853d';
    for (let x = 1; x < 31; x += 5) {
      g.beginPath(); g.moveTo(x, 9); g.lineTo(x + 2.5, 13 + (x % 3)); g.lineTo(x + 5, 9); g.fill();
    }
  });

  // Rock (chiseled stone facets)
  makeSprite('tile_' + T.ROCK, (g) => {
    drawBevelBlock(g, '#77818a', '#9aa5ae', '#515a61');
    g.fillStyle = '#586169';
    g.beginPath(); g.roundRect(3, 15, 13, 11, 2); g.fill();
    g.beginPath(); g.roundRect(17, 4, 11, 10, 2); g.fill();
    g.fillStyle = '#aeb9c2';
    g.beginPath(); g.roundRect(4, 4, 11, 8, 2); g.fill();
    g.beginPath(); g.roundRect(16, 17, 12, 9, 2); g.fill();
  });

  // Lava (molten glowing magma)
  makeSprite('tile_' + T.LAVA, (g) => {
    const gr = g.createRadialGradient(16, 16, 2, 16, 16, 22);
    gr.addColorStop(0, '#fef08a'); gr.addColorStop(0.45, '#f97316'); gr.addColorStop(1, '#991b1b');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#fef9c3';
    g.beginPath(); g.ellipse(9, 10, 5, 3, 0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(22, 21, 6, 3.5, -0.2, 0, Math.PI * 2); g.fill();
  });

  // Bedrock (obsidian plates)
  makeSprite('tile_' + T.BEDROCK, (g) => {
    drawBevelBlock(g, '#22272e', '#363e48', '#111418');
    g.fillStyle = '#14181d'; g.fillRect(3, 3, 11, 11); g.fillRect(17, 17, 12, 12);
    g.fillStyle = '#3f4854'; g.fillRect(17, 4, 10, 8); g.fillRect(4, 18, 9, 9);
  });

  // Entrance Door (distinct Growtopia-style White/Gold Portal Arch)
  makeSprite('tile_entrance_door', (g) => {
    // Outer dark-gold stone arch
    g.fillStyle = '#0f172a';
    g.beginPath(); g.roundRect(1, 0, 30, 32, [12, 12, 0, 0]); g.fill();
    // White marble pillars & arch frame
    g.fillStyle = '#f8fafc';
    g.beginPath(); g.roundRect(3, 2, 26, 30, [10, 10, 0, 0]); g.fill();
    g.fillStyle = '#cbd5e1';
    g.fillRect(3, 12, 3, 20); g.fillRect(26, 12, 3, 20);
    // Golden keystone & trim
    g.fillStyle = '#eab308';
    g.fillRect(13, 1, 6, 4);
    g.fillStyle = '#fde047';
    g.fillRect(14, 2, 4, 2);
    g.fillStyle = '#ca8a04';
    g.fillRect(2, 14, 5, 2); g.fillRect(25, 14, 5, 2);
    // Deep glowing portal interior
    const pg = g.createLinearGradient(8, 6, 24, 32);
    pg.addColorStop(0, '#0c4a6e');
    pg.addColorStop(0.5, '#0284c7');
    pg.addColorStop(1, '#1e1b4b');
    g.fillStyle = pg;
    g.beginPath(); g.roundRect(7, 6, 18, 26, [7, 7, 0, 0]); g.fill();
    // Inner cyan-white portal core
    g.fillStyle = 'rgba(125, 211, 252, 0.45)';
    g.beginPath(); g.roundRect(10, 9, 12, 21, [5, 5, 0, 0]); g.fill();
    g.fillStyle = 'rgba(224, 242, 254, 0.72)';
    g.fillRect(13, 12, 6, 14);
    // Bottom stone threshold
    g.fillStyle = '#64748b';
    g.fillRect(2, 29, 28, 3);
    g.fillStyle = '#94a3b8';
    g.fillRect(3, 29, 26, 1);
  });

  // Door (regular wooden/cream door)
  makeSprite('tile_' + T.DOOR, (g) => {
    g.fillStyle = '#5c3d24';
    g.beginPath(); g.roundRect(2, 1, 28, 31, [8, 8, 0, 0]); g.fill();
    const gr = g.createLinearGradient(0, 2, 0, 31);
    gr.addColorStop(0, '#fdf6ec'); gr.addColorStop(1, '#dec8a8');
    g.fillStyle = gr;
    g.beginPath(); g.roundRect(4, 3, 24, 29, [6, 6, 0, 0]); g.fill();
    const win = g.createLinearGradient(8, 6, 24, 16);
    win.addColorStop(0, '#7dd3fc'); win.addColorStop(1, '#bae6fd');
    g.fillStyle = win; g.beginPath(); g.roundRect(8, 6, 16, 10, 3); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.65)'; g.fillRect(10, 7, 5, 4);
    g.fillStyle = '#b08968'; g.beginPath(); g.roundRect(8, 19, 16, 9, 2); g.fill();
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(23, 18, 2.2, 0, Math.PI * 2); g.fill();
  });

  // Security Gate (8 sprites: public green & owner-only red x 4 open/close frames)
  (function buildGateSprites() {
    const drawGateSprite = (g, frame, ownerOnly) => {
      // Outer dark frame (full 32px height so it touches blocks above and below)
      g.fillStyle = '#1f140d';
      g.fillRect(2, 0, 28, 32);
      // Wood frame
      g.fillStyle = '#52331b';
      g.fillRect(3, 1, 26, 30);
      g.fillStyle = '#3e2412';
      g.fillRect(4, 5, 24, 26);
      // Frame highlight
      g.fillStyle = '#6b4426';
      g.fillRect(3, 1, 26, 1);
      g.fillRect(3, 1, 1, 30);

      // Status crystal at top center (green = open to all, red = owner+admins only)
      g.fillStyle = '#140c07';
      g.fillRect(13, 1, 6, 4);
      g.fillStyle = ownerOnly ? '#dc2626' : '#16a34a';
      g.fillRect(14, 1, 4, 3);
      g.fillStyle = ownerOnly ? '#f87171' : '#4ade80';
      g.fillRect(14, 1, 3, 2);
      g.fillStyle = ownerOnly ? '#fecaca' : '#bbf7d0';
      g.fillRect(14, 1, 1, 1);

      // Inner dark doorway cavity
      g.fillStyle = '#101824';
      g.fillRect(6, 5, 20, 25);
      g.fillStyle = '#1e293b';
      g.fillRect(6, 5, 20, 1);

      // Stone/slate sill at bottom
      g.fillStyle = '#475569';
      g.fillRect(4, 30, 24, 1);
      g.fillStyle = '#64748b';
      g.fillRect(5, 30, 22, 1);

      // Door leaf width by frame: 0=20, 1=14, 2=8, 3=3
      const widths = [20, 14, 8, 3];
      const dw = widths[frame] || 20;
      const dx = 6;
      const dy = 5;
      const dh = 25;

      // Door shadow inside cavity
      if (dx + dw < 26) {
        g.fillStyle = '#090e17';
        g.fillRect(dx + dw, dy, 1, dh);
      }

      // Door leaf body
      g.fillStyle = '#8f5932';
      g.fillRect(dx, dy, dw, dh);
      g.fillStyle = '#a66c41';
      g.fillRect(dx, dy, Math.min(2, dw), dh);
      g.fillStyle = '#734423';
      if (dw > 3) g.fillRect(dx + dw - 2, dy, 2, dh);

      // Plank grooves
      if (dw >= 6) {
        g.fillStyle = '#5e361a';
        const step = dw >= 16 ? 5 : (dw >= 10 ? 4 : 3);
        for (let px = dx + step; px < dx + dw - 1; px += step) {
          g.fillRect(px, dy + 1, 1, dh - 2);
        }
        // Horizontal brace
        g.fillStyle = '#6b3e1f';
        g.fillRect(dx + 1, dy + 9, Math.max(1, dw - 2), 1);
        g.fillRect(dx + 1, dy + 19, Math.max(1, dw - 2), 1);
      }

      // Iron hinges (top & bottom left)
      if (dw >= 5) {
        const hw = Math.min(8, Math.max(3, dw - 4));
        for (const hy of [dy + 3, dy + 18]) {
          g.fillStyle = '#475569';
          g.fillRect(dx, hy + 1, hw, 1);
          g.fillStyle = '#94a3b8';
          g.fillRect(dx, hy, hw, 1);
          g.fillStyle = '#e2e8f0';
          g.fillRect(dx, hy, Math.min(3, hw), 1);
        }
      }

      // Gold handle
      const hx = dx + dw - (dw >= 6 ? 3 : 1);
      if (hx >= dx) {
        g.fillStyle = '#1e1b18';
        g.fillRect(hx, dy + 11, dw >= 6 ? 2 : 1, 3);
        g.fillStyle = '#facc15';
        g.fillRect(hx, dy + 12, dw >= 6 ? 2 : 1, 1);
      }
    };

    for (let f = 0; f < 4; f++) {
      makeSprite('wood_gate_pub_' + f, (g) => drawGateSprite(g, f, false));
      makeSprite('wood_gate_lock_' + f, (g) => drawGateSprite(g, f, true));
    }
    spriteCache['tile_' + T.WOOD_GATE] = spriteCache['wood_gate_pub_0'];
  })();

  // Wood (warm oak planks)
  makeSprite('tile_' + T.WOOD, (g) => {
    drawBevelBlock(g, '#b07d4b', '#d19b66', '#7d522a');
    g.fillStyle = '#734a24';
    g.fillRect(0, 7.5, 32, 1.5); g.fillRect(0, 15.5, 32, 1.5); g.fillRect(0, 23.5, 32, 1.5);
    g.fillRect(14, 0, 1.5, 8); g.fillRect(22, 8, 1.5, 8); g.fillRect(8, 16, 1.5, 8); g.fillRect(18, 24, 1.5, 8);
  });

  // Glass (reflective crystal pane)
  makeSprite('tile_' + T.GLASS, (g) => {
    const gr = g.createLinearGradient(0, 0, 32, 32);
    gr.addColorStop(0, 'rgba(224, 247, 255, 0.55)');
    gr.addColorStop(1, 'rgba(125, 211, 252, 0.25)');
    g.fillStyle = gr; g.fillRect(1, 1, 30, 30);
    g.strokeStyle = '#e0f7ff'; g.lineWidth = 1.6; g.strokeRect(1, 1, 30, 30);
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath(); g.moveTo(4, 12); g.lineTo(12, 4); g.lineTo(16, 4); g.lineTo(4, 16); g.fill();
  });

  // Sign
  makeSprite('tile_' + T.SIGN, (g) => {
    g.fillStyle = '#2d190b'; g.fillRect(13, 18, 6, 14);
    g.fillStyle = '#6b3e1d'; g.fillRect(14, 18, 4, 14);
    g.fillStyle = '#8c542b'; g.fillRect(14, 18, 2, 14);
    g.fillStyle = '#2d190b'; g.fillRect(2, 4, 28, 16);
    g.fillStyle = '#c48f5a'; g.fillRect(3, 5, 26, 14);
    g.fillStyle = '#e4b785'; g.fillRect(3, 5, 26, 2);
    g.fillStyle = '#8d5b30'; g.fillRect(3, 17, 26, 2);
    g.fillStyle = '#9f6a3b'; g.fillRect(3, 11, 26, 1);
    g.fillStyle = '#475569'; g.fillRect(5, 7, 1, 1); g.fillRect(26, 7, 1, 1);
    g.fillStyle = '#4a2b13'; g.fillRect(7, 8, 18, 2); g.fillRect(7, 13, 13, 2);
  });

  // Lava Rock
  makeSprite('tile_' + T.LAVA_ROCK, (g) => {
    g.fillStyle = '#1f100e'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#3d221e'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#54302a'; g.fillRect(2, 2, 12, 10);
    g.fillStyle = '#4f2c27'; g.fillRect(18, 4, 11, 11);
    g.fillStyle = '#4a2924'; g.fillRect(3, 18, 13, 11);
    g.fillStyle = '#2e1815'; g.fillRect(19, 19, 10, 10);
    g.fillStyle = '#ea580c'; g.fillRect(4, 12, 8, 2); g.fillRect(22, 12, 5, 3); g.fillRect(9, 23, 7, 2);
    g.fillStyle = '#f97316'; g.fillRect(11, 13, 6, 2); g.fillRect(16, 15, 7, 2); g.fillRect(14, 17, 2, 7);
    g.fillStyle = '#fde047'; g.fillRect(6, 12, 4, 1); g.fillRect(18, 15, 3, 1);
    g.fillStyle = '#fef08a'; g.fillRect(13, 14, 3, 1); g.fillRect(14, 19, 1, 3);
  });

  // Platform
  makeSprite('tile_' + T.PLATFORM, (g) => {
    g.fillStyle = '#3b210e'; g.fillRect(0, 0, 32, 10);
    g.fillStyle = '#b57b45'; g.fillRect(0, 1, 32, 8);
    g.fillStyle = '#eab984'; g.fillRect(0, 1, 32, 2);
    g.fillStyle = '#6e401b'; g.fillRect(0, 7, 32, 2);
    g.fillStyle = '#542f12'; g.fillRect(10, 1, 1, 8); g.fillRect(21, 1, 1, 8);
    g.fillStyle = '#334155'; g.fillRect(4, 9, 4, 6); g.fillRect(24, 9, 4, 6);
    g.fillStyle = '#64748b'; g.fillRect(5, 9, 2, 5); g.fillRect(25, 9, 2, 5);
  });

  // Brick
  makeSprite('tile_' + T.BRICK, (g) => {
    g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, 32, 32);
    const bCol = '#b84a39';
    g.fillStyle = bCol;
    g.fillRect(1, 1, 14, 6.5); g.fillRect(17, 1, 14, 6.5);
    g.fillRect(1, 9.5, 6, 6.5); g.fillRect(9, 9.5, 14, 6.5); g.fillRect(25, 9.5, 6, 6.5);
    g.fillRect(1, 18, 14, 6.5); g.fillRect(17, 18, 14, 6.5);
    g.fillRect(1, 26.5, 30, 4.5);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(1, 1, 14, 1.5); g.fillRect(17, 1, 14, 1.5);
    g.fillRect(9, 9.5, 14, 1.5); g.fillRect(1, 18, 14, 1.5); g.fillRect(17, 18, 14, 1.5);
  });

  // Flowers / Mushroom / Torch / Crate / Amber Glass / Window
  makeSprite('tile_' + T.DAISY, (g) => {
    g.fillStyle = '#15803d'; g.fillRect(15, 15, 2, 17);
    g.fillStyle = '#22c55e'; g.fillRect(15, 16, 1, 16);
    g.fillStyle = '#16a34a'; g.fillRect(10, 23, 5, 3); g.fillRect(17, 20, 5, 3);
    g.fillStyle = '#4ade80'; g.fillRect(11, 23, 3, 1); g.fillRect(18, 20, 3, 1);
    g.fillStyle = '#f8fafc'; g.fillRect(14, 3, 4, 4); g.fillRect(8, 9, 4, 3);
    g.fillStyle = '#e2e8f0'; g.fillRect(14, 14, 4, 4); g.fillRect(20, 9, 4, 3); g.fillRect(10, 12, 4, 4);
    g.fillStyle = '#ffffff'; g.fillRect(10, 5, 4, 4);
    g.fillStyle = '#f1f5f9'; g.fillRect(18, 5, 4, 4);
    g.fillStyle = '#cbd5e1'; g.fillRect(18, 12, 4, 4);
    g.fillStyle = '#eab308'; g.fillRect(13, 8, 6, 5);
    g.fillStyle = '#fde047'; g.fillRect(14, 8, 4, 3);
    g.fillStyle = '#fef9c3'; g.fillRect(14, 8, 2, 1);
  });

  makeSprite('tile_' + T.ROSE, (g) => {
    g.fillStyle = '#14532d'; g.fillRect(15, 15, 2, 17);
    g.fillStyle = '#16a34a'; g.fillRect(15, 16, 1, 16); g.fillRect(10, 22, 5, 3);
    g.fillStyle = '#22c55e'; g.fillRect(13, 21, 2, 1); g.fillRect(17, 25, 2, 1);
    g.fillStyle = '#4ade80'; g.fillRect(11, 22, 3, 1);
    g.fillStyle = '#7f1d1d'; g.fillRect(10, 5, 12, 10);
    g.fillStyle = '#b91c1c'; g.fillRect(11, 4, 10, 10);
    g.fillStyle = '#dc2626'; g.fillRect(12, 6, 8, 7);
    g.fillStyle = '#ef4444'; g.fillRect(13, 5, 4, 4);
    g.fillStyle = '#fca5a5'; g.fillRect(15, 7, 3, 3);
    g.fillStyle = '#991b1b'; g.fillRect(14, 9, 3, 2);
    g.fillStyle = '#15803d'; g.fillRect(12, 14, 8, 2);
  });

  makeSprite('tile_' + T.POPPY, (g) => {
    g.fillStyle = '#15803d'; g.fillRect(15, 15, 2, 17);
    g.fillStyle = '#22c55e'; g.fillRect(15, 16, 1, 16);
    g.fillStyle = '#16a34a'; g.fillRect(17, 23, 5, 3);
    g.fillStyle = '#4ade80'; g.fillRect(18, 23, 3, 1);
    g.fillStyle = '#9f1239'; g.fillRect(9, 6, 14, 9);
    g.fillStyle = '#e11d48'; g.fillRect(10, 5, 12, 9);
    g.fillStyle = '#fb7185'; g.fillRect(11, 4, 4, 4);
    g.fillStyle = '#f43f5e'; g.fillRect(17, 4, 4, 4); g.fillRect(10, 10, 5, 4);
    g.fillStyle = '#be123c'; g.fillRect(17, 10, 5, 4);
    g.fillStyle = '#0f172a'; g.fillRect(14, 8, 4, 4);
    g.fillStyle = '#334155'; g.fillRect(15, 9, 2, 2);
  });

  makeSprite('tile_' + T.MUSHROOM, (g) => {
    g.fillStyle = '#47362b'; g.fillRect(11, 17, 10, 15);
    g.fillStyle = '#f5ebe0'; g.fillRect(12, 17, 8, 14);
    g.fillStyle = '#ffffff'; g.fillRect(12, 17, 3, 14);
    g.fillStyle = '#d6ccc2'; g.fillRect(12, 17, 8, 2);
    g.fillStyle = '#7f1d1d'; g.fillRect(6, 10, 20, 8);
    g.fillStyle = '#dc2626'; g.fillRect(7, 8, 18, 9); g.fillRect(11, 5, 10, 2);
    g.fillStyle = '#ef4444'; g.fillRect(9, 6, 14, 3);
    g.fillStyle = '#fef2f2'; g.fillRect(9, 10, 3, 3); g.fillRect(19, 9, 3, 3);
    g.fillStyle = '#ffffff'; g.fillRect(14, 7, 3, 2);
    g.fillStyle = '#fee2e2'; g.fillRect(15, 13, 2, 2);
  });

  makeSprite('tile_' + T.AMBER_GLASS, (g) => {
    g.fillStyle = 'rgba(245, 158, 11, 0.52)'; g.fillRect(1, 1, 30, 30);
    g.strokeStyle = '#fde68a'; g.lineWidth = 1.6; g.strokeRect(1, 1, 30, 30);
    g.fillStyle = 'rgba(255,255,255,0.65)';
    g.beginPath(); g.moveTo(4, 11); g.lineTo(11, 4); g.lineTo(15, 4); g.lineTo(4, 15); g.fill();
  });

  makeSprite('tile_' + T.TORCH, (g) => {
    g.fillStyle = '#2b1608'; g.fillRect(13, 13, 6, 19);
    g.fillStyle = '#7c3f18'; g.fillRect(14, 14, 4, 17);
    g.fillStyle = '#a15827'; g.fillRect(14, 14, 2, 17);
    g.fillStyle = '#1e293b'; g.fillRect(12, 12, 8, 4);
    g.fillStyle = '#64748b'; g.fillRect(13, 13, 6, 2);
    g.fillStyle = '#cbd5e1'; g.fillRect(13, 13, 3, 1);
    g.fillStyle = '#ea580c'; g.fillRect(15, 2, 2, 2); g.fillRect(12, 6, 8, 6);
    g.fillStyle = '#f97316'; g.fillRect(14, 4, 4, 2); g.fillRect(13, 5, 6, 7);
    g.fillStyle = '#facc15'; g.fillRect(14, 6, 4, 6);
    g.fillStyle = '#fef9c3'; g.fillRect(15, 8, 2, 4);
  });

  makeSprite('tile_' + T.CRATE, (g) => {
    g.fillStyle = '#3d220e'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#b57b45'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#dfb07c'; g.fillRect(1, 1, 30, 2); g.fillRect(1, 1, 2, 30);
    g.fillStyle = '#6b3e1b'; g.fillRect(1, 29, 30, 2); g.fillRect(29, 1, 2, 30); g.fillRect(5, 5, 22, 22);
    g.fillStyle = '#8f592c'; g.fillRect(6, 6, 20, 20);
    g.fillStyle = '#593214'; g.fillRect(6, 12, 20, 1); g.fillRect(6, 19, 20, 1);
    for (let i = 0; i < 18; i++) {
      g.fillStyle = '#c98e55'; g.fillRect(6 + i, 23 - i, 3, 3);
      g.fillStyle = '#593214'; g.fillRect(6 + i, 25 - i, 2, 1);
    }
    g.fillStyle = '#cbd5e1'; g.fillRect(2, 2, 2, 2); g.fillRect(28, 2, 2, 2);
    g.fillStyle = '#94a3b8'; g.fillRect(2, 28, 2, 2); g.fillRect(28, 28, 2, 2);
  });

  makeSprite('tile_' + T.WINDOW, (g) => {
    g.fillStyle = 'rgba(186, 230, 253, 0.55)'; g.fillRect(2, 2, 28, 28);
    g.strokeStyle = '#8d5f33'; g.lineWidth = 3; g.strokeRect(2, 2, 28, 28);
    g.fillStyle = '#8d5f33'; g.fillRect(15, 2, 2, 28); g.fillRect(2, 15, 28, 2);
  });

  // Colored Blocks
  const colorDefs = [
    [T.RED_BLOCK, '#dc2626', '#f87171', '#991b1b'],
    [T.GREEN_BLOCK, '#16a34a', '#4ade80', '#166534'],
    [T.AQUA_BLOCK, '#06b6d4', '#67e8f9', '#0e7490'],
    [T.YELLOW_BLOCK, '#eab308', '#fef08a', '#a16207'],
    [T.BLACK_BLOCK, '#1e293b', '#475569', '#0f172a'],
    [T.WHITE_BLOCK, '#e2e8f0', '#ffffff', '#94a3b8']
  ];
  colorDefs.forEach(([id, b, l, d]) => makeSprite('tile_' + id, (g) => drawBevelBlock(g, b, l, d)));

  // FARMABLES (Crisp high-detail sprites)
  makeSprite('tile_' + T.SUGAR_CANE, (g) => {
    g.fillStyle = '#14532d'; g.fillRect(0, 0, 32, 32);
    for (const x of [3, 13, 23]) {
      const gr = g.createLinearGradient(x, 0, x + 6, 0);
      gr.addColorStop(0, '#86efac'); gr.addColorStop(1, '#22c55e');
      g.fillStyle = gr; g.beginPath(); g.roundRect(x, 2, 6.5, 28, 2); g.fill();
    }
    g.fillStyle = '#dcfce7'; g.fillRect(3, 9, 26, 2); g.fillRect(3, 19, 26, 2);
  });

  makeSprite('tile_' + T.VENUS, (g) => {
    g.fillStyle = '#0b3b1e'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#166534'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#4ade80'; g.fillRect(2, 2, 28, 3);
    g.fillStyle = '#14532d'; g.fillRect(4, 7, 24, 18);
    g.fillStyle = '#22c55e'; g.fillRect(5, 8, 22, 16);
    g.fillStyle = '#991b1b'; g.fillRect(6, 10, 20, 12);
    g.fillStyle = '#dc2626'; g.fillRect(8, 13, 16, 6);
    g.fillStyle = '#f8fafc';
    for (const tx of [7, 12, 17, 22]) {
      g.fillRect(tx, 10, 2, 4);
      g.fillRect(tx + 1, 18, 2, 4);
    }
  });

  makeSprite('tile_' + T.FISH_TANK, (g) => {
    const gr = g.createLinearGradient(0, 2, 0, 28);
    gr.addColorStop(0, '#38bdf8'); gr.addColorStop(1, '#0284c7');
    g.fillStyle = gr; g.fillRect(2, 2, 28, 28);
    g.fillStyle = '#fde68a'; g.fillRect(2, 24, 28, 6);
    g.fillStyle = '#22c55e'; g.fillRect(6, 15, 2.5, 9); g.fillRect(23, 17, 2.5, 7);
    g.fillStyle = '#f97316'; g.beginPath(); g.ellipse(15, 14, 5, 3.2, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(19, 14); g.lineTo(23, 11); g.lineTo(23, 17); g.fill();
    g.fillStyle = '#111'; g.fillRect(12, 13, 1.5, 1.5);
    g.strokeStyle = '#e0f2fe'; g.lineWidth = 1.8; g.strokeRect(1, 1, 30, 30);
  });

  makeSprite('tile_' + T.PEPPER, (g) => {
    drawBevelBlock(g, '#c2410c', '#fb923c', '#7c2d12');
    g.fillStyle = '#22c55e'; g.fillRect(7, 4, 4, 3); g.fillRect(20, 5, 4, 3);
    g.fillStyle = '#ef4444'; g.beginPath(); g.roundRect(5, 7, 8, 13, 3); g.fill();
    g.beginPath(); g.roundRect(18, 8, 8, 13, 3); g.fill();
    g.fillStyle = '#facc15'; g.beginPath(); g.roundRect(12, 14, 8, 12, 3); g.fill();
    g.fillStyle = '#fef08a'; g.fillRect(7, 9, 2, 5); g.fillRect(14, 16, 2, 5);
  });

  makeSprite('tile_' + T.PINBALL, (g) => {
    g.fillStyle = '#500724'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#be185d'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#f472b6'; g.fillRect(1, 1, 30, 2);
    g.fillStyle = '#831843'; g.fillRect(7, 7, 18, 18);
    g.fillStyle = '#eab308'; g.fillRect(8, 8, 16, 16);
    g.fillStyle = '#facc15'; g.fillRect(10, 6, 12, 20); g.fillRect(6, 10, 20, 12);
    g.fillStyle = '#0284c7'; g.fillRect(11, 11, 10, 10);
    g.fillStyle = '#38bdf8'; g.fillRect(12, 12, 8, 8);
    g.fillStyle = '#ffffff'; g.fillRect(13, 13, 3, 3);
    g.fillStyle = '#fef08a'; g.fillRect(3, 3, 2, 2); g.fillRect(27, 3, 2, 2); g.fillRect(3, 27, 2, 2); g.fillRect(27, 27, 2, 2);
  });

  makeSprite('tile_' + T.GOLD_BLOCK, (g) => {
    g.fillStyle = '#713f12'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#eab308'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#fef08a'; g.fillRect(1, 1, 30, 2); g.fillRect(1, 1, 2, 30);
    g.fillStyle = '#a16207'; g.fillRect(1, 29, 30, 2); g.fillRect(29, 1, 2, 30);
    g.fillStyle = '#ca8a04'; g.fillRect(5, 5, 22, 22);
    g.fillStyle = '#facc15'; g.fillRect(6, 6, 20, 20);
    g.fillStyle = '#fef9c3'; g.fillRect(7, 7, 18, 2); g.fillRect(7, 7, 2, 18);
    g.fillStyle = '#ffffff'; g.fillRect(9, 11, 4, 2); g.fillRect(11, 9, 2, 6);
  });

  makeSprite('tile_' + T.LASER_GRID, (g) => {
    g.fillStyle = '#090d16'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#1e293b'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#050a14'; g.fillRect(4, 4, 24, 24);
    g.fillStyle = '#334155'; g.fillRect(0, 0, 6, 6); g.fillRect(26, 0, 6, 6); g.fillRect(0, 26, 6, 6); g.fillRect(26, 26, 6, 6);
    g.fillStyle = '#38bdf8'; g.fillRect(1, 1, 2, 2); g.fillRect(29, 1, 2, 2); g.fillRect(1, 29, 2, 2); g.fillRect(29, 29, 2, 2);
    g.fillStyle = 'rgba(16,185,129,0.45)'; g.fillRect(14, 2, 4, 28); g.fillRect(2, 14, 28, 4);
    g.fillStyle = '#34d399'; g.fillRect(15, 2, 2, 28); g.fillRect(2, 15, 28, 2);
    g.fillStyle = '#10b981'; g.fillRect(13, 13, 6, 6);
    g.fillStyle = '#a7f3d0'; g.fillRect(14, 14, 4, 4);
    g.fillStyle = '#ffffff'; g.fillRect(15, 15, 2, 2);
  });

  makeSprite('tile_' + T.CHANDELIER, (g) => {
    g.fillStyle = '#ca8a04'; g.fillRect(14.5, 0, 3, 13); g.fillRect(4, 13, 24, 3.5); g.fillRect(7, 16.5, 18, 2.5);
    g.fillStyle = '#fef08a'; g.fillRect(4.5, 8, 3.5, 5); g.fillRect(14.2, 7, 3.5, 6); g.fillRect(24, 8, 3.5, 5);
    g.fillStyle = '#f97316'; g.beginPath(); g.arc(6.2, 6, 2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(16, 5, 2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(25.8, 6, 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7dd3fc';
    g.beginPath(); g.moveTo(9, 19); g.lineTo(11, 26); g.lineTo(7, 26); g.fill();
    g.beginPath(); g.moveTo(16, 19); g.lineTo(18.5, 28); g.lineTo(13.5, 28); g.fill();
    g.beginPath(); g.moveTo(23, 19); g.lineTo(25, 26); g.lineTo(21, 26); g.fill();
  });

  makeSprite('tile_' + T.SORCERER, (g) => {
    g.fillStyle = '#1e1035'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#3b0764'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#4c1d95'; g.fillRect(2, 2, 28, 28);
    g.fillStyle = '#c084fc';
    g.fillRect(3, 3, 4, 2); g.fillRect(3, 3, 2, 4);
    g.fillRect(25, 3, 4, 2); g.fillRect(27, 3, 2, 4);
    g.fillRect(3, 27, 4, 2); g.fillRect(3, 25, 2, 4);
    g.fillRect(25, 27, 4, 2); g.fillRect(27, 25, 2, 4);
    g.fillStyle = '#7e22ce'; g.fillRect(11, 10, 10, 12);
    g.fillStyle = '#a855f7'; g.fillRect(10, 12, 12, 8);
    g.fillStyle = '#e879f9'; g.fillRect(12, 11, 8, 10);
    g.fillStyle = '#fdf4ff'; g.fillRect(13, 12, 4, 4);
    g.fillStyle = '#ffffff'; g.fillRect(13, 12, 2, 2);
  });

  makeSprite('tile_' + T.DIAMOND_BLOCK, (g) => {
    g.fillStyle = '#0f172a'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#1d4ed8'; g.fillRect(1, 1, 30, 30);
    g.fillStyle = '#93c5fd'; g.fillRect(1, 1, 30, 2); g.fillRect(1, 1, 2, 30);
    g.fillStyle = '#1e3a8a'; g.fillRect(1, 29, 30, 2); g.fillRect(29, 1, 2, 30);
    g.fillStyle = '#0ea5e9'; g.fillRect(4, 4, 24, 24);
    g.fillStyle = '#38bdf8'; g.fillRect(5, 5, 22, 22);
    g.fillStyle = '#e0f2fe'; g.fillRect(13, 6, 6, 20);
    g.fillStyle = '#bae6fd'; g.fillRect(10, 9, 12, 14);
    g.fillStyle = '#7dd3fc'; g.fillRect(7, 12, 18, 8);
    g.fillStyle = '#ffffff'; g.fillRect(12, 10, 8, 10);
    g.fillStyle = '#0284c7'; g.fillRect(16, 14, 6, 6);
  });

  // LOCKS
  const drawLock = (g, body, hi, border, shackle, keyhole) => {
    g.strokeStyle = shackle; g.lineWidth = 3;
    g.beginPath(); g.arc(16, 11, 7, Math.PI, 0); g.stroke();
    const gr = g.createLinearGradient(5, 12, 27, 30);
    gr.addColorStop(0, hi); gr.addColorStop(0.4, body); gr.addColorStop(1, border);
    g.fillStyle = gr; g.beginPath(); g.roundRect(5, 12, 22, 18, 3); g.fill();
    g.strokeStyle = border; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = keyhole; g.beginPath(); g.arc(16, 19, 2.5, 0, Math.PI * 2); g.fill();
    g.fillRect(14.5, 20, 3, 5);
  };
  makeSprite('tile_' + T.SMALL_LOCK, (g) => drawLock(g, '#3b82f6', '#93c5fd', '#1d4ed8', '#dbeafe', '#4ade80'));
  makeSprite('tile_' + T.BIG_LOCK, (g) => drawLock(g, '#16a34a', '#86efac', '#14532d', '#dcfce7', '#fde047'));
  makeSprite('tile_' + T.HUGE_LOCK, (g) => drawLock(g, '#9333ea', '#d8b4fe', '#581c87', '#f3e8ff', '#4ade80'));
  makeSprite('tile_' + T.WORLD_LOCK, (g) => drawLock(g, '#eab308', '#fef08a', '#854d0e', '#fef9c3', '#22c55e'));
  makeSprite('tile_' + T.DIAMOND_LOCK, (g) => {
    drawLock(g, '#0284c7', '#7dd3fc', '#0c4a6e', '#e0f2fe', '#4ade80');
    g.fillStyle = '#fff'; g.fillRect(8, 15, 2.5, 2.5); g.fillRect(21, 23, 2.5, 2.5);
  });

  // WEATHER MACHINES
  const drawWM = (g, screenColor, accent) => {
    drawBevelBlock(g, '#334155', '#64748b', '#0f172a');
    g.fillStyle = screenColor; g.beginPath(); g.roundRect(5, 5, 22, 14, 2); g.fill();
    g.fillStyle = accent; g.beginPath(); g.arc(16, 12, 4.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#22c55e'; g.fillRect(6, 23, 5, 4);
    g.fillStyle = '#ef4444'; g.fillRect(13.5, 23, 5, 4);
    g.fillStyle = '#38bdf8'; g.fillRect(21, 23, 5, 4);
  };
  makeSprite('tile_' + T.WM_FIREFLIES, (g) => drawWM(g, '#172554', '#fde047'));
  makeSprite('tile_' + T.WM_AUTUMN, (g) => drawWM(g, '#9a3412', '#fb923c'));
  makeSprite('tile_' + T.WM_WINTER_CRYSTAL, (g) => drawWM(g, '#0f294a', '#7dd3fc'));
  makeSprite('tile_' + T.WM_SAKURA, (g) => drawWM(g, '#9d174d', '#fbcfe8'));
  makeSprite('tile_' + T.WM_STORM_MOUNTAINS, (g) => drawWM(g, '#1e3a5f', '#7dd3fc'));
  makeSprite('tile_' + T.WM_STORM_TEMPLE, (g) => drawWM(g, '#064e3b', '#34d399'));
  makeSprite('tile_' + T.WM_DESERT_FLOATING, (g) => drawWM(g, '#1e293b', '#fbbf24'));
  makeSprite('tile_' + T.WM_DESERT_NIGHT, (g) => drawWM(g, '#172554', '#fcd34d'));
  makeSprite('tile_' + T.WM_MUSHROOM_TWI, (g) => drawWM(g, '#4c1d95', '#2dd4bf'));
  makeSprite('tile_' + T.WM_MUSHROOM_CAVE, (g) => drawWM(g, '#1e1b4b', '#22d3ee'));
  makeSprite('tile_' + T.WM_VOLCANO_CASTLE, (g) => drawWM(g, '#7f1d1d', '#fb923c'));
  makeSprite('tile_' + T.WM_GALAXY_TREES, (g) => drawWM(g, '#312e81', '#e879f9'));
  makeSprite('tile_' + T.WM_GALAXY_PLANETS, (g) => drawWM(g, '#1e1b4b', '#818cf8'));
  makeSprite('tile_' + T.WM_GALAXY_OCEAN, (g) => drawWM(g, '#0f172a', '#60a5fa'));
  makeSprite('tile_' + T.WM_TROPICAL_BIO, (g) => drawWM(g, '#0c4a6e', '#22d3ee'));

  // BACKGROUNDS
  makeSprite('tile_' + T.BG_CAVE, (g) => {
    g.fillStyle = '#472f20'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#382417'; g.beginPath(); g.roundRect(2, 2, 12, 12, 2); g.fill();
    g.beginPath(); g.roundRect(18, 16, 11, 12, 2); g.fill();
    g.fillStyle = '#573a27'; g.beginPath(); g.roundRect(16, 3, 10, 9, 2); g.fill();
  });
  makeSprite('tile_' + T.BG_WOOD, (g) => {
    g.fillStyle = '#6d4929'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#52341b'; g.fillRect(0, 10, 32, 2); g.fillRect(0, 22, 32, 2);
  });
  makeSprite('tile_' + T.BG_ROCK, (g) => {
    g.fillStyle = '#475569'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#334155'; g.beginPath(); g.roundRect(3, 3, 12, 10, 2); g.fill();
    g.beginPath(); g.roundRect(17, 17, 12, 10, 2); g.fill();
  });
  makeSprite('tile_' + T.BG_BRICK, (g) => {
    g.fillStyle = '#6b2c23'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#4e1f18';
    g.fillRect(0, 8, 32, 2); g.fillRect(0, 18, 32, 2); g.fillRect(0, 28, 32, 2);
    g.fillRect(15, 0, 2, 8); g.fillRect(7, 10, 2, 8); g.fillRect(23, 20, 2, 8);
  });
  makeSprite('tile_' + T.BG_SAFE, (g) => {
    g.fillStyle = 'rgba(56, 189, 248, 0.22)';
    g.fillRect(0, 0, 32, 32);
    g.strokeStyle = 'rgba(125, 211, 252, 0.78)';
    g.lineWidth = 2;
    g.strokeRect(1, 1, 30, 30);
    g.fillStyle = 'rgba(224, 242, 254, 0.28)';
    g.fillRect(4, 4, 10, 2);
    g.fillRect(4, 6, 2, 8);
    // Small gold lock emblem in corner
    g.fillStyle = '#fde047';
    g.fillRect(22, 4, 6, 5);
    g.fillRect(23, 2, 4, 2);
  });

  // Redesigned 16x16 Pixel-Art Blocks (overriding default tile sprites)
  const setPixelTile = (tileId, grid, pal) => {
    const res = grid.length || 16;
    const c = document.createElement('canvas');
    c.width = SPR; c.height = SPR;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const step = SPR / res;
    for (let y = 0; y < res; y++) {
      const row = grid[y] || '';
      for (let x = 0; x < res; x++) {
        const ch = row[x];
        if (!ch || ch === '.' || !pal[ch]) continue;
        g.fillStyle = pal[ch];
        g.fillRect(x * step, y * step, step, step);
      }
    }
    spriteCache['tile_' + tileId] = c;
  };

  setPixelTile(T.DIRT, [
    'LLLLLLLLLLLLLLLL','LBBBBBBBBMMBBBBL','LBBPBBMMBBBBPBBM','MBBBBDDDDMBBBBBM',
    'MBMDDPPPPDMBBMDD','MMBBBBMMBBBBBBBM','BBBBPBBBBMMBBPBM','BBMMBBBBDDDDMBBB',
    'BDDDDMBBBBBMMBBD','MMBBBBPBBBBBBMMM','BBMMBBBBMMBBBBBB','BBBBBDDDBBBPBBBB',
    'MBBDDDDMMBBBBMMD','MBBBBBBBBBMMBBBD','DDDDMBBBBBBBBDDD','OOOOOOOOOOOOOOOO'
  ], { L: '#9c663b', B: '#7c4d2b', M: '#633c20', D: '#4a2b15', P: '#b5835a', O: '#38200f' });

  setPixelTile(T.GRASS, [
    'TTTTTTTTTTTTTTTT','GGGGGGGGGGGGGGGG','GGGEGGGEEGGGGEGG','GGEGGGEGGGEGGGEG',
    'EESGGESSSGESGSEE','MBSSSSMMBSSSBSSM','MBBBBBBBBBPBBBBD','MMBBDDDBBBBMMBBD',
    'BBBPBBBBMMBBBBBB','BBMMBBBBDDDBBBPB','BDDDDMBBBBBMMBBB','MMBBBBPBBBBBBBMM',
    'BBBBBBBBMMBBDDDB','MBBMMBBBBBBBBBBB','DDDDMMBBBBBDDDDD','DDDDDDDDDDDDDDDD'
  ], { T: '#86efac', G: '#22c55e', E: '#15803d', S: '#14532d', B: '#7c4d2b', M: '#633c20', D: '#4a2b15', P: '#b5835a' });

  setPixelTile(T.ROCK, [
    'HHHHHHHHHHHHHHHL','HLLLLLLLLLLLLLBD','HLBBBBBBBBBBBBBD','HLBBODBBBBBBBBBD',
    'HLBODBBBBLLBBBBD','HLBBBBBBBLBBBBBD','HLBBBBBBBBBBODBD','HLBBBLLBBBBODDBD',
    'HLBBBLBBBBBBBBBD','HLBBBBBBBODBBBBD','HLBODBBDODBBBBBD','HLODBBBBBBBBBBBD',
    'HLBBBBBBLLLBBBBD','HLBBBBBBBBBBBBBD','LDDDDDDDDDDDDDDD','OOOOOOOOOOOOOOOO'
  ], { H: '#cbd5e1', L: '#94a3b8', B: '#64748b', D: '#475569', O: '#1e293b' });

  setPixelTile(T.BEDROCK, [
    'HHHHHHHHHHHHHHHB','HBBBBBBBBBBBBBDK','HBDDDDDDDDDDDODK','HBDKKKDDDDKKDODK',
    'HBDKODDDDDKODODK','HBDDDDHHHDDDDDDK','HBDDDHBBBDDDDDDK','HBDDDDDDDDKKKDDK',
    'HBDDKKDDDDKODDDK','HBDDKODDDDDDDDDK','HBDDDDDDHHHDDDDK','HBDDDDDDHBBDDDDK',
    'HBDDKKDDDDDDKKDK','HBDDKODDDDDDKODK','KDDDDDDDDDDDDDDK','OOOOOOOOOOOOOOOO'
  ], { H: '#52525b', B: '#3f3f46', D: '#27272a', K: '#18181b', O: '#09090b' });

  setPixelTile(T.WOOD, [
    'HHHHHHHHHHHHHHHH','HNBMMBBBBBBBBBND','HBBBBBBBMMBBBBBD','DDDDDDDDDDDDDDDD',
    'HHHHHHHHDHHHHHHH','HBBBBBBMDNBMMBBD','HBBMMBBMDMBBBBBD','DDDDDDDDDDDDDDDD',
    'HHHHHHHHHHHHHHHH','HNBMMBBBBBBBBBND','HBBBBBBBMMBBBBBD','DDDDDDDDDDDDDDDD',
    'HHHHHHHHHDHHHHHH','HBBMMBBBMDNBBBBD','HBBBBBBBMDMBMMBD','DDDDDDDDDDDDDDDD'
  ], { H: '#d69755', B: '#b47236', M: '#945824', D: '#5e3411', N: '#3b210b' });

  setPixelTile(T.WALNUT_WOOD, [
    'HHHHHHHHHHHHHHHH','HNBBMMBBBBBBBBND','HBBBBBBBMMBBBBBD','DDDDDDDDDDDDDDDD',
    'HHHHHHHDHHHHHHHH','HBBMMBMDNBBBBBBD','HBBBBBMDMBBMMBBD','DDDDDDDDDDDDDDDD',
    'HHHHHHHHHHHHHHHH','HNBBBBBBMMBBBBND','HBBMMBBBBBBBBBBD','DDDDDDDDDDDDDDDD',
    'HHHHHHHHHHDHHHHH','HBBBBMMBBMDNBBBD','HBBBBBBBBMDMBBBD','DDDDDDDDDDDDDDDD'
  ], { H: '#a86b3a', B: '#824c24', M: '#693a19', D: '#3f200c', N: '#261306' });

  setPixelTile(T.RUSTIC_WOOD, [
    'OOOOOOOOOOOOOOOO','OHHHHHHHHHHHHHHO','OHBBBBBBBBBBBBDO','OHBMMBBBBMMBBBDO',
    'OHDDDDDDDDDDDDDO','OHHHHHHDHHHHHHHO','OHBBBBMDMBBBBBDO','OHBBMMMDMBBMMBDO',
    'OHDDDDDDDDDDDDDO','OHHHHHHHHHHHHHHO','OHBBBBMMBBBBBBDO','OHBMMBBBBBBMMBDO',
    'OHDDDDDDDDDDDDDO','OHHHHHHHHHHHHHHO','ODDDDDDDDDDDDDDO','OOOOOOOOOOOOOOOO'
  ], { H: '#e0a96d', B: '#bc7f41', M: '#965e29', D: '#593310', O: '#381e08' });

  setPixelTile(T.BRICK, [
    'MMMMMMMSMMMMMMMS','HHHHHHBSHHHHHHBS','HBBBBBDSHBBBBBDS','DDDDDDDSDDDDDDDS',
    'MMMMMMMMMMMMMMMM','BBBSBBBBBBBBSBBB','BBDSBBHHBBBBSDDB','DDDSDDDDDDDDSDDD',
    'MMMMMMMSMMMMMMMS','HHHHHHBSHHHHHHBS','HBBBBBDSHBBBBBDS','DDDDDDDSDDDDDDDS',
    'MMMMMMMMMMMMMMMM','BBBSBBBBBBBBSBBB','DDDSDDDDDDDDSDDD','SSSSSSSSSSSSSSSS'
  ], { H: '#ea580c', B: '#c2410c', D: '#9a3412', M: '#78716c', S: '#44403c' });

  setPixelTile(T.CASTLE_BRICK, [
    'MMMMMMMSMMMMMMMS','HHHHHHBSHHHHHHBS','HBBBBBDSHBBBBBDS','DDDDDDDSDDDDDDDS',
    'MMMMMMMMMMMMMMMM','BBBSBBBBBBBBSBBB','BBDSBBHHBBBBSDDB','DDDSDDDDDDDDSDDD',
    'MMMMMMMSMMMMMMMS','HHHHHHBSHHHHHHBS','HBBBBBDSHBBBBBDS','DDDDDDDSDDDDDDDS',
    'MMMMMMMMMMMMMMMM','BBBSBBBBBBBBSBBB','DDDSDDDDDDDDSDDD','SSSSSSSSSSSSSSSS'
  ], { H: '#dc2626', B: '#991b1b', D: '#7f1d1d', M: '#52525b', S: '#27272a' });

  setPixelTile(T.SANDSTONE_BRICK, [
    'MMMMMMMSMMMMMMMS','HHHHHHBSHHHHHHBS','HBBBBBDSHBBBBBDS','DDDDDDDSDDDDDDDS',
    'MMMMMMMMMMMMMMMM','BBBSBBBBBBBBSBBB','BBDSBBHHBBBBSDDB','DDDSDDDDDDDDSDDD',
    'MMMMMMMSMMMMMMMS','HHHHHHBSHHHHHHBS','HBBBBBDSHBBBBBDS','DDDDDDDSDDDDDDDS',
    'MMMMMMMMMMMMMMMM','BBBSBBBBBBBBSBBB','DDDSDDDDDDDDSDDD','SSSSSSSSSSSSSSSS'
  ], { H: '#f59e0b', B: '#d97706', D: '#b45309', M: '#d6d3d1', S: '#78716c' });

  setPixelTile(T.SPIKES, [
    '................','................','................','................',
    '................','................','..W.....W...W...',
    '..WH...WH..WH...','.WSH..WSH..WSH..','.SSH..SSH..SSH..',
    '.SSDO.SSDO.SSDO.','OSSDOOSSDOOSSDOO','ODDDODDDDODDDDDO',
    'OOOOOOOOOOOOOOOO','DDDDDDDDDDDDDDDD','OOOOOOOOOOOOOOOO'
  ], { W: '#ffffff', H: '#cbd5e1', S: '#94a3b8', D: '#475569', O: '#0f172a' });

  setPixelTile(T.CRATE, [
    'OOOOOOOOOOOOOOOO','OIHHHHHHHHHHHHIO','OHBBBBBBBBBBBBHO','OHBDDDDDDDDDDBHO',
    'OHBDHBBBBBBHDBHO','OHBDBHBBBBHBDBHO','OHBDBBHBBHBBDBHO','OHBDBBBHHBBBDBHO',
    'OHBDBBBHHBBBDBHO','OHBDBBHBBHBBDBHO','OHBDBHBBBBHBDBHO','OHBDHBBBBBBHDBHO',
    'OHBDDDDDDDDDDBHO','OHBBBBBBBBBBBBHO','OIDDDDDDDDDDDDIO','OOOOOOOOOOOOOOOO'
  ], { O: '#451a03', H: '#e0a96d', B: '#b7793c', D: '#7c4a1d', I: '#94a3b8' });

  setPixelTile(T.LAVA, [
    'OORRRROOOYYWYYOO','RRDDDRROOYYYYOOO','RDDRRROOOORRROOR','ORROOYYWWYYOORRD',
    'OOOYWWWWWWYYOORD','OOROOYYYYYYOORRR','RRROOORRRROOYYYO','RDDDRROOOOYWWYYO',
    'RDDDROYWWYOYWWYO','ORRRROYYYYOORROO','OOYYYOORROORRDDR','OYWWWYYOORRRDDDR',
    'OYWWWWYOORRRRRRO','OOYYYYOYYWWYYOOO','OORRRROYYYYYYOOR','RRRRROOORRRROORR'
  ], { W: '#fef08a', Y: '#facc15', O: '#f97316', R: '#dc2626', D: '#7f1d1d' });

  setPixelTile(T.GLASS, [
    'FFFFFFFFFFFFFFFD','FCCCCCCCCCCCCCCB','FC..W.........CB','FC.WW.........CB',
    'FCWW..........CB','FCW......W....CB','FC......WW....CB','FC.....WW.....CB',
    'FC....WW......CB','FC............CB','FC..........W.CB','FC.........WW.CB',
    'FC........WW..CB','FC............CB','FCCCCCCCCCCCCCCB','DDDDDDDDDDDDDDDB'
  ], { F: '#7dd3fc', D: '#38bdf8', C: '#bae6fd', W: '#ffffff', B: '#0ea5e9' });

  setPixelTile(T.GOLD_BLOCK, [
    'OOOOOOOOOOOOOOOO','OWWHHHHHHHHHHHHO','OWWHHHHHHHHHBBDO','OHWWHHHHHHBBBBDO',
    'OHHWWBBBBBBBBBDO','OHHHBBBBBBBBBBDO','OHBBBBBBBBBBBBDO','OHBBBBWBBBBBBBDO',
    'OHBBBWWWBBBBBBDO','OHBBBBWBBBBBBBDO','OHBBBBBBBBBBBBDO','OHBBBBBBBBBBBBDO',
    'OHBBBBBBBBBBBBDO','OBBBBBBBBBBBBBDO','ODDDDDDDDDDDDDDO','OOOOOOOOOOOOOOOO'
  ], { O: '#713f12', W: '#fef9c3', H: '#fde047', B: '#eab308', D: '#ca8a04' });

  setPixelTile(T.DIAMOND_BLOCK, [
    'OOOOOOOOOOOOOOOO','OWWHHHHHHHHHHHHO','OWWHHHHHHHHHBBDO','OHWWHHHWWWHBBBDO',
    'OHHWWBBWWBBBBBDO','OHHBBBBBBBBBBBDO','OHBBBBWWBBBBBBDO','OHBBBWWWWBBBBBDO',
    'OHBBBWWWWBBBBBDO','OHBBBBWWBBBBBBDO','OHBBBBBBBBBBBBDO','OHBBBBBBBBBWBBDO',
    'OHBBBBBBBBWWWBDO','OBBBBBBBBBBWBBDO','ODDDDDDDDDDDDDDO','OOOOOOOOOOOOOOOO'
  ], { O: '#0c4a6e', W: '#ffffff', H: '#bae6fd', B: '#38bdf8', D: '#0284c7' });

  setPixelTile(T.LASER_GRID, [
    'OOOOOOOOOOOOOOOO','OLLLLLLLLLLLLLLO','OLFFFFFFFFFFFFFO','OFDDDDDDDDDDDDFO',
    'OFDCCCCCCCCCCDFO','OFDWWWWWWWWWWDFO','OFDDDDDDDDDDDDFO','OFDCCCCCCCCCCDFO',
    'OFDWWWWWWWWWWDFO','OFDDDDDDDDDDDDFO','OFDCCCCCCCCCCDFO','OFDWWWWWWWWWWDFO',
    'OFDDDDDDDDDDDDFO','OFFFFFFFFFFFFFFO','ODDDDDDDDDDDDDDO','OOOOOOOOOOOOOOOO'
  ], { O: '#0f172a', F: '#334155', L: '#64748b', C: '#22d3ee', W: '#cffafe', D: '#0891b2' });

  setPixelTile(T.CHANDELIER, [
    '.......OO.......','.......GG.......','.......GG.......','..W....WW....W..',
    '.WFW..WFFW..WFW.','..O....OO....O..','..G..GGGGGG..G..','.GGGGGGGGGGGGGG.',
    'OGDGGGGGGGGGGDGO','..ODDDDDDDDDDO..','...C..CCCC..C...','...C...CC...C...',
    '.......CC.......','................','................','................'
  ], { O: '#451a03', G: '#facc15', D: '#ca8a04', W: '#fef08a', F: '#f97316', C: '#bae6fd' });

  // Exact 1:1 Growtopia sprites for Unstable Tesseract (49) & MAGPLANT 5000 (56)
  const _gtExactBank = window.__TG_DATA._gtExactBank;
  window._GT_EXACT_BANK = _gtExactBank;
  // 1:1 Official Growtopia Multi-Frame & Effect Sprite Sheet Bank (8 Selected Items)
  const _gtAnimSrc = window.__TG_DATA._gtAnimSrc;
  const _gtAnimImgs = {};
  for (const [_k, _s] of Object.entries(_gtAnimSrc)) {
    const _im = new Image();
    _im.src = _s;
    _gtAnimImgs[_k] = _im;
  }
  window._GT_ANIM_IMGS = _gtAnimImgs;
  // 1:1 Official Growtopia Character Sprites (Head, Eyes, Blink, Body, Arms, Legs, Punch Arm)
  const _gtCharSrc = window.__TG_DATA._gtCharSrc;
  for (const [_ck, _cs] of Object.entries(_gtCharSrc)) {
    const _cim = new Image();
    _cim.src = _cs;
    _gtAnimImgs[_ck] = _cim;
  }

// ============================================================
// OFFICIAL GROWTOPIA WINGS ENGINE (PAKET 1-4: 41 VERIFIED WINGS)
// ============================================================
window._GT_PT_SRC = window.__TG_DATA._GT_PT_SRC;
window._GT_WINGS_DATA = window.__TG_DATA._GT_WINGS_DATA;
const GT_PT_IMGS = {};
Object.keys(window._GT_PT_SRC).forEach((k) => {
  const im = new Image();
  im.src = window._GT_PT_SRC[k];
  GT_PT_IMGS[k] = im;
});
const GT_WING_IMGS = {};
Object.keys(window._GT_WINGS_DATA).forEach((cid) => {
  const wd = window._GT_WINGS_DATA[cid];
  GT_WING_IMGS[cid] = wd.frames.map((src) => {
    const im = new Image();
    im.src = src;
    return im;
  });
});

// Aurora & Dark Aurora real-time offscreen tint caches
let _gtAuroraFrames = null;
let _gtDarkAuroraFrames = null;
function _buildAuroraCache(cid, palette, steps) {
  const arr = GT_WING_IMGS[cid];
  if (!arr || !arr[0] || !arr[0].complete || !arr[0].naturalWidth) return null;
  const srcImg = arr[0];
  const baseCv = document.createElement('canvas');
  baseCv.width = 32; baseCv.height = 32;
  const bctx = baseCv.getContext('2d');
  bctx.drawImage(srcImg, 0, 0);
  const bd = bctx.getImageData(0, 0, 32, 32).data;
  const out = [];
  for (let s = 0; s < steps; s++) {
    const pos = (s / steps) * palette.length;
    const i0 = Math.floor(pos) % palette.length;
    const i1 = (i0 + 1) % palette.length;
    const f = pos - Math.floor(pos);
    const tr = palette[i0][0] * (1 - f) + palette[i1][0] * f;
    const tg = palette[i0][1] * (1 - f) + palette[i1][1] * f;
    const tb = palette[i0][2] * (1 - f) + palette[i1][2] * f;
    const cv = document.createElement('canvas');
    cv.width = 32; cv.height = 32;
    const c = cv.getContext('2d');
    const id = c.createImageData(32, 32);
    for (let i = 0; i < bd.length; i += 4) {
      if (bd[i + 3] === 0) continue;
      const lum = (bd[i] * 0.299 + bd[i + 1] * 0.587 + bd[i + 2] * 0.114) / 255;
      const boost = 0.35 + lum * 1.15;
      id.data[i] = Math.min(255, Math.round(tr * boost));
      id.data[i + 1] = Math.min(255, Math.round(tg * boost));
      id.data[i + 2] = Math.min(255, Math.round(tb * boost));
      id.data[i + 3] = bd[i + 3];
    }
    c.putImageData(id, 0, 0);
    out.push(cv);
  }
  return out;
}

function getGtAuroraFrame(isDark, tSec) {
  if (!isDark) {
    if (!_gtAuroraFrames) {
      _gtAuroraFrames = _buildAuroraCache('gt_aurora_wings', [
        [80, 175, 255], [160, 105, 255], [225, 115, 245],
        [95, 225, 235], [115, 245, 165], [85, 200, 255]
      ], 24);
    }
    if (!_gtAuroraFrames) return null;
    return _gtAuroraFrames[Math.floor(tSec * 7.5) % _gtAuroraFrames.length];
  } else {
    if (!_gtDarkAuroraFrames) {
      _gtDarkAuroraFrames = _buildAuroraCache('gt_dark_aurora_wings', [
        [145, 35, 205], [215, 30, 85], [165, 15, 55],
        [95, 25, 165], [65, 40, 185]
      ], 20);
    }
    if (!_gtDarkAuroraFrames) return null;
    return _gtDarkAuroraFrames[Math.floor(tSec * 6.5) % _gtDarkAuroraFrames.length];
  }
}

window.drawGtWingSprite = function drawGtWingSprite(g, cid, charCx, charCy, facing, isAir, isMoving, isPreview, now) {
  const wd = window._GT_WINGS_DATA[cid];
  const imgs = GT_WING_IMGS[cid];
  if (!wd || !imgs || !imgs.length) return false;
  const tSec = now * 0.001;
  const mode = wd.mode;

  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(charCx, charCy);
  g.scale(facing, 1);

  if (wd.glow) {
    const grd = g.createRadialGradient(0, -2, 4, 0, -2, 34);
    grd.addColorStop(0, wd.glow);
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(0, -2, 34, 0, Math.PI * 2);
    g.fill();
  }

  if (mode === 'sheet64_4f') {
    // Exact Paket 1 official 64x64 4-frame mirrored wing (Legendary Wings #1784, Da Vinci Wings #3308)
    let fi = 3;
    if (isAir) {
      const seq = [0, 1, 2, 1];
      fi = seq[Math.floor(tSec * 7.5) % seq.length];
    } else if (isMoving) {
      fi = (Math.floor(tSec * 4.5) % 4 === 0) ? 2 : 3;
    } else {
      fi = (Math.floor(tSec * 2.4) % 4 === 0) ? 2 : 3;
    }
    const im = imgs[fi] || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const yo = Math.round((wd.yoff || -28) + (isAir ? Math.sin(tSec * 9) * 1.2 : 0));
      const ov = wd.xoverlap || 2;
      // Left half (hinge on right edge of 64x64 sprite -> -64 + ov)
      g.drawImage(im, -64 + ov, yo, 64, 64);
      // Right mirrored half
      g.save();
      g.scale(-1, 1);
      g.drawImage(im, -64 + ov, yo, 64, 64);
      g.restore();
    }
  } else if (mode === 'engine4_dk') {
    // Exact Paket 4 official 64x64 4-frame engine sheet (Legendary Dragon Knight's Wings #7734)
    const fi = isAir
      ? ([0, 1, 2, 1][Math.floor(tSec * 9) % 4])
      : (Math.floor(tSec * 4.2) % 2 === 0 ? 3 : 2);
    const im = imgs[fi] || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const yAnchor = Math.round(-26 + (isAir ? Math.sin(tSec * 10) * 1.2 : 0));
      g.drawImage(im, -64, yAnchor, 64, 64);
      g.save();
      g.scale(-1, 1);
      g.drawImage(im, -64, yAnchor, 64, 64);
      g.restore();
    }
  } else if (mode === 'static1') {
    const im = imgs[0];
    if (im && im.complete && im.naturalWidth) {
      g.drawImage(im, -16, -15, 32, 32);
    }
  } else if (mode === 'mirror_razor') {
    // Exact Paket 3 Golden Razor Wings (#4534): imgs[0] = folded (2,3), imgs[1] = open (0,3)
    const im = isAir ? (imgs[1] || imgs[0]) : imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const spreadX = isAir ? 4 : 1.5;
      const idleFlap = isAir ? Math.sin(tSec * 15) * 0.16 : Math.sin(tSec * 4.8) * 0.12;
      const wY = isAir ? (-15 + Math.sin(tSec * 14) * 1.2) : (-12 + Math.sin(tSec * 4.8) * 0.8);
      g.save(); g.translate(-spreadX, Math.round(wY)); g.rotate(idleFlap); g.drawImage(im, -25, 0, 32, 32); g.restore();
      g.save(); g.scale(-1, 1); g.translate(-spreadX, Math.round(wY)); g.rotate(idleFlap); g.drawImage(im, -25, 0, 32, 32); g.restore();
    }
  } else if (mode === 'mirror_aurora') {
    // Exact Paket 3 Aurora Wings (#6144)
    const im = getGtAuroraFrame(false, tSec) || imgs[0];
    if (im && (im.width || im.naturalWidth)) {
      const flapAng = isAir ? (Math.sin(tSec * 15) * 0.30 - 0.16) : (Math.sin(tSec * 4.8) * 0.16 + 0.14);
      const yAnchor = Math.round(-4 + (isAir ? -2 : 0));
      g.save(); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
      g.save(); g.scale(-1, 1); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
    }
  } else if (mode === 'mirror_dark_aurora') {
    // Exact Paket 4 Dark Aurora Wings (#7104)
    const im = getGtAuroraFrame(true, tSec) || imgs[0];
    if (im && (im.width || im.naturalWidth)) {
      const flapAng = isAir ? (Math.sin(tSec * 14) * 0.28 - 0.14) : (Math.sin(tSec * 4.8) * 0.16 + 0.12);
      const yAnchor = Math.round(-4 + (isAir ? -2 : 0));
      g.save(); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
      g.save(); g.scale(-1, 1); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
    }
  } else if (mode === 'mirror_rocket') {
    // Exact Paket 4 Grow X Rocket Wings (#10718)
    const im = imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const flapAng = isAir ? (Math.sin(tSec * 14) * 0.14 - 0.12) : (Math.sin(tSec * 4.5) * 0.08 + 0.06);
      const yAnchor = Math.round(-4 + (isAir ? -2 : 0));
      g.save(); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
      g.save(); g.scale(-1, 1); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
    }
  } else if (mode === 'mirror_single') {
    // Exact Paket 4 single-wing mirrored (Monarch Butterfly, Mothman, Robotic MK.IV, Stained Glass Heartwings)
    const im = imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const flapAng = isAir ? (Math.sin(tSec * 15) * 0.30 - 0.12) : (Math.sin(tSec * 5.0) * 0.16 + 0.08);
      const yAnchor = Math.round(-4 + (isAir ? -1.5 : 0));
      g.save(); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -26, -15, 32, 32); g.restore();
      g.save(); g.scale(-1, 1); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -26, -15, 32, 32); g.restore();
    }
  } else if (mode === 'pair128_4f') {
    // Asymmetric full-pair 128x64 4-frame wing (Total Eclipse Wings #15984)
    let fi = 3;
    if (isAir) {
      fi = [0, 1, 2, 1][Math.floor(tSec * 8.5) % 4];
    } else if (isMoving) {
      fi = [2, 1, 2, 3][Math.floor(tSec * 6.0) % 4];
    } else {
      fi = (Math.floor(tSec * 2.6) % 5 === 0) ? 2 : 3;
    }
    const im = imgs[fi] || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const yo = Math.round((wd.yoff || -27) + (isAir ? Math.sin(tSec * 9) * 1.2 : 0));
      g.drawImage(im, -64, yo, 128, 64);
    }
  } else if (mode === 'engine4_mercy') {
    // Official Angel of Mercy's Wings (#8552, su_mercwn.png)
    const fi = isAir ? ([0, 1, 2, 1][Math.floor(tSec * 8.5) % 4]) : (Math.floor(tSec * 3.6) % 2 === 0 ? 3 : 2);
    const im = imgs[fi] || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const yAnchor = Math.round(-40 + (isAir ? Math.sin(tSec * 9) * 1.2 : 0));
      g.drawImage(im, -60, yAnchor, 64, 64);
      g.save(); g.scale(-1, 1); g.drawImage(im, -60, yAnchor, 64, 64); g.restore();
    }
  } else if (mode === 'engine64' || mode === 'engine64_rev' || mode === 'engine64_loop') {
    // Official Paket 6 64x64 engine sheets (Pegasus, Zodiac, Bling, Aqua, Neon, Fried, Party Plume, Musical, Ghoulish)
    let fi = 3;
    if (mode === 'engine64_rev') {
      fi = isAir ? ([1, 2, 3, 2][Math.floor(tSec * 9) % 4]) : (Math.floor(tSec * 4.2) % 2 === 0 ? 0 : 1);
    } else if (mode === 'engine64_loop') {
      fi = Math.floor(tSec * (isAir ? 10 : 5.5)) % 4;
    } else {
      fi = isAir ? ([0, 1, 2, 1][Math.floor(tSec * 8.5) % 4]) : (Math.floor(tSec * 3.8) % 2 === 0 ? 3 : 2);
    }
    const im = imgs[fi] || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const yo = Math.round((wd.yoff || -32) + (isAir ? Math.sin(tSec * 9) * 1.2 : 0));
      const ov = wd.xoverlap || 3;
      g.drawImage(im, -64 + ov, yo, 64, 64);
      g.save(); g.scale(-1, 1); g.drawImage(im, -64 + ov, yo, 64, 64); g.restore();
    }
  } else if (mode === 'mirror_flap2') {
    // Official Paket 5 mirrored 2-frame wings (Steampunk, Reg4shi's Archangel, Muninn's, Valkyrie's, Frosty)
    const flapHz = isAir ? 11 : 5.0;
    const fi = Math.floor(tSec * flapHz) % imgs.length;
    const im = imgs[fi] || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const flapAng = isAir ? (Math.sin(tSec * 14) * 0.24 - 0.12) : (Math.sin(tSec * 4.8) * 0.12 + 0.06);
      const yAnchor = Math.round(-4 + (isAir ? -2 : 0));
      g.save(); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
      g.save(); g.scale(-1, 1); g.translate(-4, yAnchor); g.rotate(-flapAng); g.drawImage(im, -28, -14, 32, 32); g.restore();
    }
  } else if (mode === 'plane_tilt') {
    // Official Airplane Wings (#7916)
    const im = imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const tilt = isAir ? Math.sin(tSec * 6) * 0.10 - 0.06 : Math.sin(tSec * 14) * 0.025;
      const wY = isAir ? Math.sin(tSec * 10) * 1.2 : Math.sin(tSec * 22) * 0.3;
      g.save(); g.translate(0, Math.round(wY)); g.rotate(tilt); g.drawImage(im, -16, -15, 32, 32); g.restore();
    }
  } else if (mode === 'flap2_fast') {
    // Official Mosquito King's Wings (#8914) rapid buzz flap
    const flapHz = isAir ? 24 : 14;
    const useF1 = (Math.floor(tSec * flapHz) % 2 === 1);
    const im = (useF1 ? imgs[1] : imgs[0]) || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const wY = isAir ? Math.sin(tSec * 14) * 1.4 : (useF1 ? -0.9 : 0.4);
      g.drawImage(im, -16, Math.round(-15 + wY), 32, 32);
    }
  } else {
    // Standard official 2-frame wing flap (idle + walk + jump flapping!)
    const flapHz = isAir ? 11 : 5.2;
    const useF1 = (Math.floor(tSec * flapHz) % 2 === 1);
    const im = (useF1 ? imgs[1] : imgs[0]) || imgs[0];
    if (im && im.complete && im.naturalWidth) {
      const wY = isAir ? Math.sin(tSec * 14) * 1.4 : (useF1 ? -0.9 : 0.4);
      g.drawImage(im, -16, Math.round(-15 + wY), 32, 32);
    }
  }

  g.restore();
  return true;
}

window.spawnGtWingParticles = function spawnGtWingParticles(p, cid, isJumpBurst) {
  const wd = window._GT_WINGS_DATA[cid];
  if (!wd || !wd.particle || wd.particle === 'none') return;
  const ptType = wd.particle;
  const cx = p.x + p.w / 2;
  const cy = p.y + 14;
  const moving = Math.abs(p.vx) > 25;
  const inAir = !p.onGround;

  const pushPt = (imgKey, x, y, vx, vy, size, life, rot, noGrav) => {
    const spr = GT_PT_IMGS[imgKey];
    if (!spr || !spr.complete) return;
    state.particles.push({
      x: x - size / 2, y: y - size / 2, vx, vy, size, life, maxLife: life,
      sprite: spr, rot: rot || 0, noGravity: !!noGrav, color: '#ffffff'
    });
  };

  if (ptType === 'bubble_always') {
    const chance = isJumpBurst ? 1.0 : (inAir ? 0.35 : (moving ? 0.22 : 0.11));
    const count = isJumpBurst ? 5 : 1;
    if (Math.random() < chance) {
      for (let i = 0; i < count; i++) {
        pushPt('bubble', cx + (Math.random() - 0.5) * 26, cy + (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 18 - p.vx * 0.08, -28 - Math.random() * 24,
          7 + Math.random() * 3, 0.75 + Math.random() * 0.35, 0, true);
      }
    }
  } else if (ptType === 'autumn_always') {
    const chance = isJumpBurst ? 1.0 : (inAir ? 0.35 : (moving ? 0.22 : 0.10));
    const count = isJumpBurst ? 5 : 1;
    if (Math.random() < chance) {
      for (let i = 0; i < count; i++) {
        const lk = 'leaf' + (1 + Math.floor(Math.random() * 4));
        pushPt(lk, cx + (Math.random() - 0.5) * 26, cy + (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 28 - p.vx * 0.1, 22 + Math.random() * 22,
          8 + Math.random() * 2, 0.85 + Math.random() * 0.4, (Math.random() - 0.5) * 2.5, true);
      }
    }
  } else if (ptType === 'rainbow_jump') {
    if (isJumpBurst || inAir || moving) {
      const chance = isJumpBurst ? 1.0 : (inAir ? 0.48 : 0.18);
      const count = isJumpBurst ? 5 : 1;
      if (Math.random() < chance) {
        for (let i = 0; i < count; i++) {
          pushPt('rainbow', cx - p.facing * (6 + Math.random() * 6) + (Math.random() - 0.5) * 14,
            cy + 4 + (Math.random() - 0.5) * 8,
            -p.vx * 0.18 + (Math.random() - 0.5) * 16, 12 + Math.random() * 18,
            9 + Math.random() * 3, 0.45 + Math.random() * 0.2, 0, true);
        }
      }
    }
  } else if (ptType === 'phoenix_move_jump') {
    if (isJumpBurst || inAir || moving) {
      const chance = isJumpBurst ? 1.0 : (inAir ? 0.52 : 0.34);
      const count = isJumpBurst ? 6 : 1;
      if (Math.random() < chance) {
        for (let i = 0; i < count; i++) {
          pushPt('fire', cx - p.facing * (8 + Math.random() * 6) + (Math.random() - 0.5) * 14,
            cy + 3 + (Math.random() - 0.5) * 10,
            -p.vx * 0.22 + (Math.random() - 0.5) * 18, (inAir ? 26 : -10) + (Math.random() - 0.5) * 18,
            9 + Math.random() * 3, 0.38 + Math.random() * 0.22, 0, true);
        }
      }
    }
  } else if (ptType === 'electro_jump') {
    if (isJumpBurst || inAir || moving) {
      const chance = isJumpBurst ? 1.0 : (inAir ? 0.55 : 0.36);
      const count = isJumpBurst ? 6 : 1;
      if (Math.random() < chance) {
        for (let i = 0; i < count; i++) {
          const side = (i % 2 === 0 ? -1 : 1);
          const sx = inAir ? (cx + side * (10 + Math.random() * 5)) : (cx - p.facing * (9 + Math.random() * 6));
          const sy = cy + 2 + (Math.random() - 0.5) * 10;
          const vx = inAir ? (side * (35 + Math.random() * 35) - p.vx * 0.18) : (-p.facing * (45 + Math.random() * 35));
          const vy = inAir ? (40 + Math.random() * 35) : ((Math.random() - 0.5) * 24);
          const ang = Math.atan2(vy, vx);
          pushPt('electro_spark', sx, sy, vx, vy, 10 + Math.random() * 3, 0.28 + Math.random() * 0.14, ang, true);
        }
      }
    }
  } else if (ptType === 'diamond_blue_fire' || ptType === 'chimera_blue_fire') {
    if (isJumpBurst || inAir || moving) {
      const chance = isJumpBurst ? 1.0 : (inAir ? 0.52 : 0.34);
      const count = isJumpBurst ? 6 : 1;
      if (Math.random() < chance) {
        for (let i = 0; i < count; i++) {
          const sx = inAir ? (cx + (Math.random() - 0.5) * 22) : (cx - p.facing * (9 + Math.random() * 6));
          const sy = cy + 4 + (Math.random() - 0.5) * 8;
          pushPt('blue_fire', sx, sy,
            -p.vx * 0.18 + (Math.random() - 0.5) * 16, inAir ? (24 + Math.random() * 24) : (-6 + (Math.random() - 0.5) * 14),
            9 + Math.random() * 3, 0.42 + Math.random() * 0.22, 0, true);
        }
      }
    }
  } else if (ptType === 'snow_trail') {
    if (isJumpBurst || inAir || moving) {
      const chance = isJumpBurst ? 1.0 : (inAir ? 0.45 : 0.25);
      const count = isJumpBurst ? 5 : 1;
      if (Math.random() < chance) {
        for (let i = 0; i < count; i++) {
          pushPt('snow', cx + (Math.random() - 0.5) * 24, cy + 2 + (Math.random() - 0.5) * 8,
            -p.vx * 0.14 + (Math.random() - 0.5) * 22, 18 + Math.random() * 22,
            8 + Math.random() * 2, 0.65 + Math.random() * 0.3, (Math.random() - 0.5) * 2, true);
        }
      }
    }
  } else if (ptType === 'rocket_jet') {
    if (isJumpBurst || inAir || moving) {
      const chance = isJumpBurst ? 1.0 : (inAir ? 0.65 : 0.32);
      const count = isJumpBurst ? 4 : 1;
      if (Math.random() < chance) {
        for (let i = 0; i < count; i++) {
          for (const side of [-1, 1]) {
            pushPt('rocket_fire', cx + side * 8 - p.facing * 2, cy + 9,
              -p.vx * 0.15 + side * 6 + (Math.random() - 0.5) * 10, 55 + Math.random() * 35,
              8 + Math.random() * 2, 0.26 + Math.random() * 0.12, 0, true);
          }
          if (Math.random() < 0.65) {
            pushPt('smoke', cx - p.facing * 4 + (Math.random() - 0.5) * 14, cy + 12,
              -p.vx * 0.12 + (Math.random() - 0.5) * 18, 28 + Math.random() * 20,
              9 + Math.random() * 3, 0.48 + Math.random() * 0.2, 0, true);
          }
        }
      }
    }
  }
}

  function buildExactTile(tileId, key) {
    const entry = _gtExactBank[key];
    if (!entry) return;
    const [w, h, pts] = entry;
    makeSprite('tile_' + tileId, (g) => {
      for (let i = 0; i < pts.length; i++) {
        g.fillStyle = pts[i][2];
        g.fillRect(pts[i][0], pts[i][1], 1, 1);
      }
    });
  }
  buildExactTile(T.UNSTABLE_TESSERACT, 'tile_49');
  buildExactTile(T.MAGPLANT, 'tile_56');

  setPixelTile(T.PINE_TREE, ["...................0............", "..................12............", ".................345............", "................34541...........", "................252674..........", "...............55825874.........", "..............988211a87b........", ".............c33554d4aae........", ".............5552118755af.......", "............9gghi3jk6b1l........", "...........m3663igg5klgno.......", "..........pggg2qn66rk228s.......", "...........11332251d41aa8t......", "..........u8255551v2a411a.......", ".........362188114821a1141......", "..........w188iv4821v18874......", ".........c6882522184741a884e....", "........386335v215aa47741aa.....", "........555551112vaa88a81111....", ".........d8422548211a11a7411....", "......x288882528212n477v8877y...", ".......322335111188n88871aa8no..", ".......555111181287vaaa8111aaa..", "......z11qd184i5224d411aa44721..", "......a823i82351141d47111aaan4A.", ".....B23353355n251ddq4771d4da11C", ".....DEFFG5588i5H1nnkqqn1nn72IFF", "..........E55CoJ111a11CCooCK6o..", "..........cCC..JHHHHLL......C...", "..............MvvLLLNNO.........", "..............CPPPPPPPP.........", "................................"], {"0": "#507060", "1": "#204030", "2": "#108040", "3": "#107030", "4": "#00d050", "5": "#205030", "6": "#109040", "7": "#00b040", "8": "#00a040", "9": "#a0a080", "a": "#207040", "b": "#10b050", "c": "#c0c0b0", "d": "#105030", "e": "#10d050", "f": "#d0c0c0", "g": "#106030", "h": "#10b040", "i": "#108030", "j": "#403020", "k": "#206040", "l": "#107040", "m": "#b0b090", "n": "#00c050", "o": "#d0c0b0", "p": "#a0b0a0", "q": "#10a040", "r": "#304020", "s": "#50b060", "t": "#20d060", "u": "#60b080", "v": "#503010", "w": "#607060", "x": "#208040", "y": "#70c080", "z": "#305040", "A": "#b0b0a0", "B": "#509060", "C": "#c0b0a0", "D": "#809080", "E": "#507050", "F": "#406050", "G": "#306040", "H": "#403010", "I": "#406040", "J": "#503020", "K": "#c0b090", "L": "#603020", "M": "#c0b0b0", "N": "#704020", "O": "#604020", "P": "#705020"});

  setPixelTile(T.SMALL_LOCK, ["................................", "................................", "................................", ".........OOOOOOOOOOOOOO.........", "........OHHWWWHHHHHHHHHO........", ".......OHMMMMMMMMMMMMMMMO.......", ".......OMOOOOOOOOOOOOOOMO.......", ".......OOO............OMO.......", "......................OMO.......", "......................OMO.......", ".....OOOOOOOOOOOOOOOOOOOOOO.....", "....OHHHHHHHHHAWAAHHHHHHHHHO....", "....OHWWWWWWWWAAAAHHHHHHHHDO....", "....OHAHWMMMMMMMMMMMMMMMMADO....", "....OHHMHWMMMOOOOOOMMMMMMDDO....", "....OHHMMHWMMOHHMMOMMMMMMDDO....", "....OHHMMMHWMOMKKMOMMMMMMDDO....", "....OHHMHMMHWOMKKMOMMMMDMDDO....", "....OHHMHMMMHOOOOOOMMMMDMDDO....", "....OHHMHMMMMHWHDMMMMMMDMDDO....", "....OMHMHMMMMMHMDMMMMMMDMDDO....", "....OMHMHMMMMMMHMMOMMMMDMDDO....", "....OMHMMMMMMMMMMMOMMMMMMDDO....", "....OMHMMMMMMMMDOOMMMMMMMDDO....", "....OMHMMMMMMMMDMMOMMMMMMDDO....", "....OMHMMMMMMMMOMMOMMMMMMDDO....", "....OMAMMMMMMMMMOOMMMMMMMADO....", "....OMDDDDDDDDDDDDDDDDDDDDDO....", "....ODDDDDDDDDDDDDDDDDDDDDDO....", ".....OOOOOOOOOOOOOOOOOOOOOO.....", "................................", "................................"], {"O": "#0f2557", "D": "#1d4ed8", "M": "#3b82f6", "H": "#93c5fd", "W": "#eff6ff", "K": "#091636", "A": "#4ade80"});
  setPixelTile(T.BIG_LOCK, ["................................", "................................", "................................", ".........OOOOOOOOOOOOOO.........", "........OHHWWWHHHHHHHHHO........", ".......OHMMMMMMMMMMMMMMMO.......", ".......OMOOOOOOOOOOOOOOMO.......", ".......OOO............OMO.......", "......................OMO.......", "......................OMO.......", ".....OOOOOOOOOOOOOOOOOOOOOO.....", "....OHHHHHHHHHAWAAHHHHHHHHHO....", "....OHWWWWWWWWAAAAHHHHHHHHDO....", "....OHAHWMMMMMMMMMMMMMMMMADO....", "....OHHMHWMMMOOOOOOMMMMMMDDO....", "....OHHMMHWMMOHHMMOMMMMMMDDO....", "....OHHMMMHWMOMKKMOMMMMMMDDO....", "....OHHMHMMHWOMKKMOMMMMDMDDO....", "....OHHMHMMMHOOOOOOMMMMDMDDO....", "....OHHMHMMMMHWHDMMMMMMDMDDO....", "....OMHMHMMMMMHMDMMMMMMDMDDO....", "....OMHMHMMMMMMHMMOMMMMDMDDO....", "....OMHMMMMMMMMMMMOMMMMMMDDO....", "....OMHMMMMMMMMDOOMMMMMMMDDO....", "....OMHMMMMMMMMDMMOMMMMMMDDO....", "....OMHMMMMMMMMOMMOMMMMMMDDO....", "....OMAMMMMMMMMMOOMMMMMMMADO....", "....OMDDDDDDDDDDDDDDDDDDDDDO....", "....ODDDDDDDDDDDDDDDDDDDDDDO....", ".....OOOOOOOOOOOOOOOOOOOOOO.....", "................................", "................................"], {"O": "#072e19", "D": "#15803d", "M": "#16a34a", "H": "#86efac", "W": "#f0fdf4", "K": "#041c0f", "A": "#fde047"});
  setPixelTile(T.HUGE_LOCK, ["................................", "................................", "................................", ".........OOOOOOOOOOOOOO.........", "........OHHWWWHHHHHHHHHO........", ".......OHMMMMMMMMMMMMMMMO.......", "..W....OMOOOOOOOOOOOOOOMO.......", ".H.H...OOO............OMO....W..", "..W...................OMO...H.H.", "......................OMO....W..", ".....OOOOOOOOOOOOOOOOOOOOOO.....", "....OHHHHHHHHHAWAAHHHHHHHHHO....", "....OHWWWWWWWWAAAAHHHHHHHHDO....", "....OHAHWMMMMMMMMMMMMMMMMADO....", "....OHHMHWMMMOOOOOOMMMMMMDDO....", "....OHHMMHWMMOHHMMOMMMMMMDDO....", "....OHHMMMHWMOMKKMOMMMMMMDDO....", "....OHHMHMMHWOMKKMOMMMMDMDDO....", "....OHHMHMMMHOOOOOOMMMMDMDDO....", "....OHHMHMMMMHWHDMMMMMMDMDDO....", "....OMHMHMMMMMHMDMMMMMMDMDDO....", "....OMHMHMMMMMMHMMOMMMMDMDDO....", "....OMHMMMMMMMMMMMOMMMMMMDDO....", "....OMHMMMMMMMMDOOMMMMMMMDDO....", "....OMHMMMMMMMMDMMOMMMMMMDDO....", "....OMHMMMMMMMMOMMOMMMMMMDDO....", "....OMAMMMMMMMMMOOMMMMMMMADO....", "....OMDDDDDDDDDDDDDDDDDDDDDO....", "....ODDDDDDDDDDDDDDDDDDDDDDO....", ".....OOOOOOOOOOOOOOOOOOOOOO.....", "................................", "................................"], {"O": "#2e1065", "D": "#6b21a8", "M": "#9333ea", "H": "#d8b4fe", "W": "#faf5ff", "K": "#1b073d", "A": "#4ade80"});
  setPixelTile(T.WORLD_LOCK, [".......OOOOOOOOOOOOOOOOOO.......", "......OMMWWWMMMMMMMMMMMMMO......", ".....OHHWHHHHHHHHHHHHHHHHMO.....", "....OHMMMMMMMMMMMMMMMMMMMMDO....", "....OMDOOOOOOOOOOOOOOOOOOMDO....", "....OMDO...............OHMDO....", "....OMDO...............OHMDO....", "....OOOO...............OHMDO....", ".......................OHMDO....", ".......................OHMDO....", "...OOOOOOOOOOOOOOOOOOOOOOOOOO...", "..OHHHHHHHHHHHAWAAHHHHHHHHHHHO..", ".OHMWWWWWWWWWWAAAAHHHHHHHHHHMDO.", ".OHHAWMMMMMMMMMMMMMMMMMMMMMADDO.", ".OHHMHWMMMMMMOOOOOOMMMMMMMMMDDO.", ".OHHMMHWMMMMMOMHMMOMMMMMMMMMDDO.", ".OHHMMMHWMMMMOHKKMOMMMMMMMMMDDO.", ".OHHMMMMHWMMMOMKKMOMMMMMMMMMDDO.", ".OHHMMHMMHWMMOMMMMOMMMMMMDMMDDO.", ".OHHMMHMMMHWMOOOOOOMMMMMMDMMDDO.", ".OHHMMHMMMMHWMMHDMMMMMMMMDMMDDO.", ".OMHMMHMMMMMHWMMDMMMMMMMMDMMDDO.", ".OMHMMHMMMMMMHWHMMOMMMMMMDMMDDO.", ".OMHMMHMMMMMMMHMMMOMMMMMMDMMDDO.", ".OMHMMMMMMMMMMMDOOMMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDMMOMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDMMOMMMMMMMMMDDO.", ".OMHAMMMMMMMMMMOOMMMMMMMMMMADDO.", ".OMMDDDDDDDDDDDDOODDDDDDDDDDMDO.", ".ODDDDDDDDDDDDDDDDDDDDDDDDDDDDO.", "..ODDDDDDDDDDDDDDDDDDDDDDDDDDO..", "...OOOOOOOOOOOOOOOOOOOOOOOOOO..."], {"O": "#3b2004", "D": "#b45309", "M": "#facc15", "H": "#fef08a", "W": "#fffbeb", "K": "#1c1003", "A": "#38bdf8"});
  setPixelTile(T.DIAMOND_LOCK, [".......OOOOOOOOOOOOOOOOOO.......", "......OMMWWWMMMMMMMMMMMMMO......", ".....OHHWHHHHHHHHHHHHHHHHMO.....", "....OHMMMMMMMMMMMMMMMMMMMMDO....", "....OMDOOOOOOOOOOOOOOOOOOMDO....", "....OMDO...............OHMDO....", "....OMDO...............OHMDO....", "....OOOO...............OHMDO....", ".......................OHMDO....", ".......................OHMDO....", "...OOOOOOOOOOOOOOOOOOOOOOOOOO...", "..OHHHHHHHHHHHAWAAHHHHHHHHHHHO..", ".OHMWWWWWWWWWWAAAAHHHHHHHHHHMDO.", ".OHHAWMMMMMMMMMMMMMMMMMMMMMADDO.", ".OHHMHWMMMMMMOOOOOOMMMMMMMMMDDO.", ".OHHMMHWMMMMMOMHMMOMMMMMMMMMDDO.", ".OHHMMMHWMMMMOHKKMOMMMMMMMMMDDO.", ".OHHMMMMHWMMMOMKKMOMMMMMMMMMDDO.", ".OHHMMHMMHWMMOMMMMOMMMMMMDMMDDO.", ".OHHMMHMMMHWMOOOOOOMMMMMMDMMDDO.", ".OHHMMHMMMMHWMMHDMMMMMMMMDMMDDO.", ".OMHMMHMMMMMHWMMDMMMMMMMMDMMDDO.", ".OMHMMHMMMMMMHWHMMOMMMMMMDMMDDO.", ".OMHMMHMMMMMMMHMMMOMMMMMMDMMDDO.", ".OMHMMMMMMMMMMMDOOMMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDMMOMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDMMOMMMMMMMMMDDO.", ".OMHAMMMMMMMMMMOOMMMMMMMMMMADDO.", ".OMMDDDDDDDDDDDDOODDDDDDDDDDMDO.", ".ODDDDDDDDDDDDDDDDDDDDDDDDDDDDO.", "..ODDDDDDDDDDDDDDDDDDDDDDDDDDO..", "...OOOOOOOOOOOOOOOOOOOOOOOOOO..."], {"O": "#0c3b5e", "D": "#38bdf8", "M": "#bae6fd", "H": "#e0f2fe", "W": "#ffffff", "K": "#08263d", "A": "#0284c7"});
  setPixelTile(T.EMERALD_LOCK, [".......OOOOOOOOOOOOOOOOOO.......", "......OMMWWWMMMMMMMMMMMMMO......", ".....OHHWHHHHHHHHHHHHHHHHMO.....", "....OHMMMMMMMMMMMMMMMMMMMMDO....", "....OMDOOOOOOOOOOOOOOOOOOMDO....", "....OMDO...............OHMDO....", "....OMDO...............OHMDO....", "....OOOO...............OHMDO....", ".......................OHMDO....", ".......................OHMDO....", "...OOOOOOOOOOOOOOOOOOOOOOOOOO...", "..OHHHHHHHHHHHAWAAHHHHHHHHHHHO..", ".OHMWWWWWWWWWWAAAAHHHHHHHHHHMDO.", ".OHHAWMMMMMMMMMMMMMMMMMMMMMADDO.", ".OHHMHWMMMMMMOOOOOOMMMMMMMMMDDO.", ".OHHMMHWMMMMMOMHMMOMMMMMMMMMDDO.", ".OHHMMMHWMMMMOHKKMOMMMMMMMMMDDO.", ".OHHMMMMHWMMMOMKKMOMMMMMMMMMDDO.", ".OHHMMMOMHWMMOMMMMOMMMMMOMMMDDO.", ".OHHMMOAOMHWMOOOOOOMMMMOAOMMDDO.", ".OHHMOAWAOMHWMMHDMMMMMOAWAOMDDO.", ".OMHMMOAOMMMHWMMDMMMMMMOAOMMDDO.", ".OMHMMMOMMMMMHWHMMOMMMMMOMMMDDO.", ".OMHMMMMMMMMMMHMMMOMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDOOMMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDMMOMMMMMMMMMDDO.", ".OMHMMMMMMMMMMMDMMOMMMMMMMMMDDO.", ".OMHAMMMMMMMMMMOOMMMMMMMMMMADDO.", ".OMMDDDDDDDDDDDDOODDDDDDDDDDMDO.", ".ODDDDDDDDDDDDDDDDDDDDDDDDDDDDO.", "..ODDDDDDDDDDDDDDDDDDDDDDDDDDO..", "...OOOOOOOOOOOOOOOOOOOOOOOOOO..."], {"O": "#052e16", "D": "#15803d", "M": "#22c55e", "H": "#86efac", "W": "#ecfdf5", "K": "#031a0d", "A": "#facc15"});
  setPixelTile(T.GEM_LOCK, [".......OOOOOOOOOOOOOOOOOO.......", "......OMMWWWMMMMMMMMMMMMMO......", ".....OHHWHHHHHHHHHHHHHHHHMO.....", "....OHMMMMMMMMMMMMMMMMMMMMDO....", "....OMDOOOOOOOOOOOOOOOOOOMDO....", "....OMDO...............OHMDO....", "....OMDO...............OHMDO....", "....OOOO...............OHMDO....", ".......................OHMDO....", ".......................OHMDO....", "......OOOOOOOOOOOOOOOOOOOODO....", ".....OWWWWWHHHHHHHHHHHMMMMO.....", "....OWWWWWHHHHHHHHHHHHHMMMMO....", "...OWWWWWWHHHOOOOOOHHHMHMMMMO...", "..OHHHWWHHHHHOMHMMOHHHDDHDDDDO..", ".OWWWWWWWWWWWOHKKMOHHHHHHHHHHHO.", "OWHHHWHHHHHHHOMKKMOHHHMMMMHMMMHO", ".OWWWWWWWHWHHOMMMMOHHHMHHHHHHHO.", "..OWWWWWWHWHHOOOOOOHHHMHHHHHMO..", "...OWWWWWWHHHHHHDHHHHMHHHHHHO...", "....OHHHHHHHHHHMDHHHHMHHHHMO....", ".....OHHHHHHHHHHMMOHMHHWHHO.....", "......OHHHHHHHHMMMOHHHWHMO......", ".......OHHHHHHHDOOHHHHHHO.......", "........OMMHWHHDMMOHHDMO........", ".........OMHHWHDMMOHHHO.........", "..........OHHWHOOHHHMO..........", "...........OMMWMOOMHO...........", "............OMWMMHMO............", ".............OMWHMO.............", "..............OMMO..............", "...............OO..............."], {"O": "#0a1547", "D": "#1d4ed8", "M": "#0ea5e9", "H": "#67e8f9", "W": "#ffffff", "K": "#060c29"});

  // 16x16 Pixel-Art Snow-Globe Weather Machines

  // ============================================================
  // REDESIGNED 32x32 PIXEL-ART WEATHER MACHINES (ALL 15 BIOMES)
  // Each machine has a unique biome-crafted pedestal, crown finial,
  // glass terrarium dome with curved specular shine, glowing core gem,
  // and a distinct miniature 16-bit scene inside.
  // ============================================================
  const buildWeatherMachineSprite = (tileId, cfg) => {
    const c = document.createElement('canvas');
    c.width = SPR; c.height = SPR;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const S = SPR / 32; // 2px per logical pixel (crisp 32x32 pixel art)
    const px = (x, y, col, w = 1, h = 1) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x) * S, Math.round(y) * S, Math.round(w) * S, Math.round(h) * S);
    };
    const hline = (x, y, w, col) => px(x, y, col, w, 1);

    const cx = 16, cy = 12, r = 9.4;
    const outCol = cfg.outline || '#140c08';
    const frameDark = cfg.frameDark;
    const frameMid = cfg.frameMid;
    const frameHi = cfg.frameHi;
    const accent = cfg.accent;
    const core = cfg.core;
    const coreHi = cfg.coreHi || '#ffffff';

    // 1) Glass Dome Interior (pixel-perfect circle mask r=8.2)
    for (let y = 3; y <= 21; y++) {
      for (let x = 6; x <= 25; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= 8.4) {
          const t = (y - 4) / 16;
          const sky = t < 0.34 ? cfg.sky1 : (t < 0.68 ? cfg.sky2 : cfg.sky3);
          px(x, y, sky);
        }
      }
    }

    // 2) Unique Miniature Scene Inside the Dome
    if (cfg.drawScene) cfg.drawScene(px, hline);

    // 3) Dome Rim, Metallic Ring & Specular Glass Highlight
    for (let y = 2; y <= 22; y++) {
      for (let x = 5; x <= 26; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > 9.4 && dist <= 10.45) {
          px(x, y, outCol);
        } else if (dist > 8.3 && dist <= 9.4) {
          const rimCol = (dx + dy < -2) ? frameHi : (dx + dy > 3 ? frameDark : frameMid);
          px(x, y, rimCol);
        }
      }
    }
    // Subtle glass specular arc (top-left)
    px(10, 6, 'rgba(255,255,255,0.68)', 2, 1);
    px(9, 7, 'rgba(255,255,255,0.55)', 1, 2);
    px(8, 9, 'rgba(255,255,255,0.35)', 1, 1);
    px(21, 16, 'rgba(255,255,255,0.28)', 1, 2);

    // 4) Biome-Specific Crown Finial (top y=0..3)
    const finial = cfg.finial || 'orb';
    if (finial === 'orb') {
      px(14, 0, outCol, 4, 3);
      px(15, 0, frameHi, 2, 1);
      px(15, 1, core, 2, 2);
      px(15, 1, coreHi, 1, 1);
    } else if (finial === 'lightning') {
      // Twin storm coils + center spike
      px(9, 1, outCol, 2, 4); px(9, 1, accent, 1, 2); px(10, 2, frameHi, 1, 2);
      px(21, 1, outCol, 2, 4); px(22, 1, accent, 1, 2); px(21, 2, frameHi, 1, 2);
      px(15, 0, outCol, 2, 3); px(15, 0, core, 2, 2); px(15, 0, '#ffffff', 1, 1);
    } else if (finial === 'icicle') {
      // Frosted crystalline spire
      px(15, 0, coreHi, 2, 1);
      px(14, 1, core, 4, 1);
      px(13, 2, frameHi, 6, 1);
      px(11, 2, core, 1, 2); px(20, 2, core, 1, 2);
    } else if (finial === 'crescent') {
      // Golden desert crescent finial
      px(14, 0, outCol, 4, 3);
      px(14, 0, frameHi, 3, 1);
      px(14, 1, accent, 2, 1);
      px(14, 2, frameHi, 3, 1);
      px(16, 1, cfg.sky1, 1, 1);
    } else if (finial === 'spores') {
      // Glowing mini-mushroom cap finial
      px(13, 1, outCol, 6, 2);
      px(14, 0, core, 4, 2);
      px(13, 1, accent, 6, 1);
      px(15, 0, coreHi, 1, 1);
      px(15, 2, frameHi, 2, 1);
    } else if (finial === 'spikes') {
      // Volcanic obsidian crown spikes
      px(11, 1, outCol, 2, 3); px(11, 1, frameHi, 1, 2);
      px(15, 0, outCol, 2, 3); px(15, 0, core, 2, 2);
      px(19, 1, outCol, 2, 3); px(20, 1, frameHi, 1, 2);
    } else if (finial === 'astrolabe') {
      // Celestial gold star ring & diamond
      px(15, 0, coreHi, 2, 1);
      px(14, 1, frameHi, 4, 1);
      px(15, 2, accent, 2, 1);
      px(4, 11, frameHi, 2, 2); px(26, 11, frameHi, 2, 2);
      px(5, 10, outCol, 1, 1); px(26, 10, outCol, 1, 1);
    } else if (finial === 'shell') {
      // Pearl-coral wave crest
      px(13, 1, outCol, 6, 2);
      px(14, 0, frameHi, 4, 2);
      px(15, 1, core, 2, 1);
      px(13, 2, accent, 6, 1);
    } else if (finial === 'leaf') {
      // Nature leaf & blossom crown
      px(12, 1, accent, 3, 2); px(17, 1, accent, 3, 2);
      px(15, 0, frameHi, 2, 3); px(15, 1, core, 2, 1);
    }

    // 5) Ornate Biome-Crafted Pedestal Base (y=21..31)
    // Upper collar
    px(6, 21, outCol, 20, 2);
    px(7, 21, frameHi, 18, 1);
    px(7, 22, frameMid, 18, 1);
    // Main pedestal body
    px(4, 23, outCol, 24, 7);
    px(5, 23, frameMid, 22, 6);
    px(5, 23, frameHi, 22, 1);
    px(5, 24, frameHi, 2, 5);
    px(25, 24, frameDark, 2, 5);
    px(5, 28, frameDark, 22, 1);
    // Side decorative brackets / rivets
    px(7, 24, frameDark, 3, 4);
    px(8, 25, accent, 1, 2);
    px(22, 24, frameDark, 3, 4);
    px(23, 25, accent, 1, 2);
    // Recessed central glowing rune / gem chamber
    px(12, 23, outCol, 8, 6);
    px(13, 24, frameDark, 6, 4);
    px(14, 24, core, 4, 4);
    px(15, 25, coreHi, 2, 2);
    // Stepped wide foot plinth
    px(2, 29, outCol, 28, 3);
    px(3, 29, frameHi, 26, 1);
    px(3, 30, frameMid, 26, 1);
    px(3, 31, outCol, 26, 1);
    px(25, 30, frameDark, 4, 1);

    // Optional biome base ornaments (icicles, vines, lava vents, mushrooms)
    if (cfg.drawBaseDetail) cfg.drawBaseDetail(px, hline);

    spriteCache['tile_' + tileId] = c;
  };

  // 1. Gece Ateşböcekleri
  buildWeatherMachineSprite(T.WM_FIREFLIES, {
    outline: '#0d1321', frameDark: '#3b2412', frameMid: '#6e4220', frameHi: '#a66b38',
    accent: '#4ade80', core: '#fde047', coreHi: '#fef9c3', finial: 'leaf',
    sky1: '#0b1838', sky2: '#152e59', sky3: '#1f4e5f',
    drawScene: (px) => {
      // Crescent moon
      px(10, 6, '#e0f2fe', 3, 3); px(12, 6, '#0b1838', 2, 2);
      // Pine silhouettes
      px(9, 15, '#133a2c', 4, 5); px(10, 13, '#1a4d38', 2, 2);
      px(18, 14, '#133a2c', 5, 6); px(19, 12, '#1a4d38', 3, 2); px(20, 11, '#226348', 1, 1);
      // Water pool
      px(12, 18, '#38bdf8', 7, 2); px(14, 19, '#bae6fd', 3, 1);
      // Glowing fireflies
      px(14, 9, '#fde047', 1, 1); px(19, 8, '#fef08a', 1, 1);
      px(11, 13, '#fde047', 1, 1); px(16, 14, '#fef9c3', 2, 1);
      px(21, 13, '#fde047', 1, 1); px(13, 16, '#fef08a', 1, 1);
    },
    drawBaseDetail: (px) => {
      px(5, 22, '#22c55e', 3, 1); px(6, 23, '#16a34a', 2, 1);
      px(24, 22, '#22c55e', 3, 1); px(25, 23, '#16a34a', 1, 2);
    }
  });

  // 2. Sonbahar Esintisi
  buildWeatherMachineSprite(T.WM_AUTUMN, {
    outline: '#241208', frameDark: '#592c11', frameMid: '#8f4d20', frameHi: '#cc7a38',
    accent: '#f97316', core: '#fb923c', coreHi: '#fef3c7', finial: 'leaf',
    sky1: '#6d7ea8', sky2: '#df8c62', sky3: '#f6c373',
    drawScene: (px) => {
      // Warm sun
      px(17, 6, '#fef3c7', 4, 4); px(18, 7, '#ffffff', 2, 2);
      // Autumn maple tree
      px(11, 14, '#5e3214', 2, 6);
      px(9, 10, '#c2410c', 6, 4); px(10, 9, '#ea580c', 5, 3);
      px(11, 10, '#f59e0b', 3, 2); px(13, 11, '#fbbf24', 2, 1);
      // Ground hill + falling leaves
      px(8, 18, '#9a3412', 16, 2); px(10, 17, '#d97706', 12, 1);
      px(17, 13, '#ef4444', 1, 1); px(20, 12, '#f59e0b', 1, 1); px(19, 15, '#ea580c', 1, 1);
    },
    drawBaseDetail: (px) => {
      px(4, 23, '#ea580c', 2, 1); px(26, 23, '#f59e0b', 2, 1);
    }
  });

  // 3. Kış Kristali
  buildWeatherMachineSprite(T.WM_WINTER_CRYSTAL, {
    outline: '#0d1b2a', frameDark: '#334e68', frameMid: '#627d98', frameHi: '#bcccdc',
    accent: '#52f2b8', core: '#38bdf8', coreHi: '#e0f2fe', finial: 'icicle',
    sky1: '#0b1838', sky2: '#16315c', sky3: '#34699a',
    drawScene: (px) => {
      // Moon
      px(10, 6, '#e0f7ff', 3, 3);
      // Emerald aurora ribbon
      px(13, 6, '#34d399', 4, 1); px(16, 7, '#52f2b8', 5, 1); px(19, 8, '#38bdf8', 3, 1);
      // Snow pine & ice crystal
      px(10, 14, '#1b494e', 3, 4); px(11, 12, '#2d6a6e', 1, 2);
      px(19, 12, '#38bdf8', 3, 6); px(20, 11, '#bae6fd', 1, 6);
      // Frozen snow bank + snowflakes
      px(8, 18, '#e0f2fe', 16, 2); px(12, 19, '#7dd3fc', 8, 1);
      px(14, 11, '#ffffff', 1, 1); px(16, 14, '#e0f2fe', 1, 1); px(9, 11, '#ffffff', 1, 1);
    },
    drawBaseDetail: (px) => {
      // Hanging icicles on collar
      px(7, 23, '#bae6fd', 1, 2); px(10, 23, '#7dd3fc', 1, 3);
      px(21, 23, '#7dd3fc', 1, 3); px(24, 23, '#bae6fd', 1, 2);
    }
  });

  // 4. Altın Sakura
  buildWeatherMachineSprite(T.WM_SAKURA, {
    outline: '#2b121c', frameDark: '#6b263c', frameMid: '#a3435c', frameHi: '#e08ba0',
    accent: '#ffd166', core: '#f472b6', coreHi: '#fce7f3', finial: 'leaf',
    sky1: '#c77d99', sky2: '#eda48a', sky3: '#f7ca94',
    drawScene: (px) => {
      // Golden sun
      px(18, 6, '#fff3b0', 4, 4); px(19, 7, '#ffffff', 2, 2);
      // Sakura tree with pink canopy
      px(11, 14, '#5c2c24', 2, 5);
      px(8, 9, '#f472b6', 8, 4); px(9, 8, '#f9a8d4', 6, 3); px(11, 9, '#fce7f3', 3, 2);
      // Floating island + sunset waterfall
      px(9, 17, '#7c4d3a', 11, 2);
      px(18, 16, '#87a89a', 2, 4); px(19, 17, '#f7ca94', 1, 3);
      // Drifting petals
      px(17, 12, '#fbcfe8', 1, 1); px(21, 13, '#f9a8d4', 1, 1); px(15, 14, '#fce7f3', 1, 1);
    },
    drawBaseDetail: (px) => {
      px(5, 22, '#f9a8d4', 2, 1); px(25, 22, '#f9a8d4', 2, 1);
    }
  });

  // 5. Şimşekli Çam Dağları
  buildWeatherMachineSprite(T.WM_STORM_MOUNTAINS, {
    outline: '#0b1320', frameDark: '#1e293b', frameMid: '#475569', frameHi: '#94a3b8',
    accent: '#38bdf8', core: '#7dd3fc', coreHi: '#ffffff', finial: 'lightning',
    sky1: '#111c33', sky2: '#1f3354', sky3: '#182b47',
    drawScene: (px) => {
      // Storm clouds
      px(9, 6, '#334155', 14, 3); px(11, 5, '#475569', 9, 2);
      // Jagged lightning bolt
      px(16, 7, '#e0f7ff', 2, 2); px(15, 9, '#ffffff', 2, 2);
      px(16, 11, '#7dd3fc', 2, 2); px(15, 13, '#ffffff', 1, 3);
      // Mountain peaks & pines
      px(8, 15, '#0f2922', 6, 5); px(10, 13, '#163d33', 3, 2);
      px(18, 14, '#0f2922', 6, 6); px(20, 12, '#163d33', 3, 2);
      // Storm lake
      px(10, 18, '#0284c7', 12, 2); px(14, 18, '#7dd3fc', 4, 1);
    }
  });

  // 6. Yağmur Ormanı Tapınağı
  buildWeatherMachineSprite(T.WM_STORM_TEMPLE, {
    outline: '#091a17', frameDark: '#1b3b36', frameMid: '#315c53', frameHi: '#5c8f82',
    accent: '#fbbf24', core: '#10b981', coreHi: '#a7f3d0', finial: 'lightning',
    sky1: '#0f2926', sky2: '#184239', sky3: '#113038',
    drawScene: (px) => {
      // Stepped stone pyramid temple
      px(13, 8, '#64748b', 6, 2);
      px(11, 10, '#475569', 10, 3);
      px(9, 13, '#334155', 14, 5);
      // Mossy vines
      px(10, 10, '#10b981', 2, 4); px(20, 11, '#059669', 2, 4);
      // Center waterfall + temple torches
      px(15, 12, '#38bdf8', 2, 8); px(16, 13, '#bae6fd', 1, 7);
      px(12, 11, '#fbbf24', 1, 1); px(19, 11, '#fbbf24', 1, 1);
      px(11, 15, '#fde047', 1, 1); px(20, 15, '#fde047', 1, 1);
    },
    drawBaseDetail: (px) => {
      px(5, 23, '#10b981', 2, 2); px(25, 23, '#10b981', 2, 2);
    }
  });

  // 7. Yüzen Çöl Vahası
  buildWeatherMachineSprite(T.WM_DESERT_FLOATING, {
    outline: '#241709', frameDark: '#784c18', frameMid: '#b57b28', frameHi: '#ecc05a',
    accent: '#38bdf8', core: '#fbbf24', coreHi: '#fef9c3', finial: 'crescent',
    sky1: '#111a3d', sky2: '#233061', sky3: '#4a436e',
    drawScene: (px) => {
      // Stars & crescent
      px(10, 6, '#fef08a', 2, 2); px(21, 6, '#e0f2fe', 1, 1); px(18, 7, '#fef08a', 1, 1);
      // Floating desert island
      px(9, 13, '#d97706', 14, 3); px(11, 16, '#92400e', 10, 2); px(13, 18, '#78350f', 5, 1);
      // Palm tree
      px(12, 10, '#78350f', 1, 3); px(10, 9, '#16a34a', 5, 1); px(11, 8, '#22c55e', 3, 1);
      // Oasis pool & waterfall
      px(15, 13, '#38bdf8', 4, 2); px(16, 15, '#7dd3fc', 2, 5);
      // Lantern glow
      px(19, 12, '#fde047', 1, 1);
    }
  });

  // 8. Yıldızlı Çöl Gecesi
  buildWeatherMachineSprite(T.WM_DESERT_NIGHT, {
    outline: '#141326', frameDark: '#1e3a6e', frameMid: '#2b579a', frameHi: '#eab308',
    accent: '#fde047', core: '#f59e0b', coreHi: '#fef9c3', finial: 'crescent',
    sky1: '#0a1433', sky2: '#162757', sky3: '#26386b',
    drawScene: (px) => {
      // Crescent moon
      px(10, 6, '#fef08a', 3, 3); px(12, 6, '#0a1433', 2, 2);
      // Diagonal shooting star
      px(18, 6, '#ffffff', 2, 1); px(16, 7, '#fef08a', 2, 1); px(14, 8, '#f59e0b', 2, 1);
      // Desert dunes
      px(8, 15, '#b45309', 16, 5); px(9, 14, '#d97706', 7, 2); px(17, 15, '#d97706', 6, 1);
      // Oasis mirror pool + shore lanterns
      px(12, 17, '#38bdf8', 8, 3); px(15, 18, '#fef08a', 3, 1);
      px(11, 16, '#fbbf24', 1, 1); px(20, 16, '#fbbf24', 1, 1);
    }
  });

  // 9. Alacakaranlık Mantar Adaları
  buildWeatherMachineSprite(T.WM_MUSHROOM_TWI, {
    outline: '#1b0d29', frameDark: '#4a1d6b', frameMid: '#7c3aed', frameHi: '#c084fc',
    accent: '#2dd4bf', core: '#ec4899', coreHi: '#fbcfe8', finial: 'spores',
    sky1: '#1d103b', sky2: '#3b1d6b', sky3: '#1f4e5f',
    drawScene: (px) => {
      // Giant glowing magenta mushroom
      px(12, 13, '#e2e8f0', 2, 5);
      px(9, 10, '#db2777', 8, 3); px(10, 9, '#ec4899', 6, 2);
      px(11, 10, '#fbcfe8', 1, 1); px(14, 11, '#fbcfe8', 1, 1);
      // Secondary turquoise mushroom
      px(19, 15, '#cbd5e1', 2, 3);
      px(17, 13, '#0d9488', 6, 2); px(18, 12, '#2dd4bf', 4, 1);
      // Glowing island + spores
      px(8, 18, '#312e81', 16, 2);
      px(18, 7, '#5eead4', 1, 1); px(14, 6, '#f472b6', 1, 1); px(21, 9, '#e879f9', 1, 1);
    },
    drawBaseDetail: (px) => {
      px(5, 22, '#ec4899', 2, 1); px(25, 22, '#2dd4bf', 2, 1);
    }
  });

  // 10. Işıltılı Mantar Mağarası
  buildWeatherMachineSprite(T.WM_MUSHROOM_CAVE, {
    outline: '#090d1f', frameDark: '#1e1b4b', frameMid: '#3730a3', frameHi: '#818cf8',
    accent: '#22d3ee', core: '#22d3ee', coreHi: '#cffafe', finial: 'spores',
    sky1: '#0a0d21', sky2: '#13193b', sky3: '#162c4d',
    drawScene: (px) => {
      // Cave stalactites
      px(10, 5, '#334155', 2, 3); px(15, 4, '#334155', 2, 3); px(20, 5, '#334155', 2, 4);
      // Neon cyan mushroom + violet crystal
      px(11, 14, '#cbd5e1', 2, 4);
      px(9, 12, '#06b6d4', 6, 2); px(10, 11, '#67e8f9', 4, 1);
      px(19, 12, '#a855f7', 2, 6); px(20, 11, '#e879f9', 1, 5);
      // Luminous cave river
      px(8, 18, '#0891b2', 16, 2); px(12, 18, '#67e8f9', 8, 1);
      px(16, 9, '#67e8f9', 1, 1); px(14, 13, '#e879f9', 1, 1);
    }
  });

  // 11. Kızıl Volkan Kalesi
  buildWeatherMachineSprite(T.WM_VOLCANO_CASTLE, {
    outline: '#120707', frameDark: '#291717', frameMid: '#4c2c2c', frameHi: '#854d4d',
    accent: '#f97316', core: '#ef4444', coreHi: '#fef08a', finial: 'spikes',
    sky1: '#2b0909', sky2: '#5c1414', sky3: '#8c2214',
    drawScene: (px) => {
      // Giant crimson blood moon
      px(13, 5, '#ef4444', 6, 5); px(14, 6, '#fca5a5', 4, 3);
      // Dark obsidian castle towers
      px(9, 11, '#1c1917', 4, 7); px(9, 10, '#1c1917', 1, 1); px(12, 10, '#1c1917', 1, 1);
      px(19, 11, '#1c1917', 4, 7); px(19, 10, '#1c1917', 1, 1); px(22, 10, '#1c1917', 1, 1);
      px(13, 13, '#292524', 6, 5);
      // Glowing lava river & gate fire
      px(15, 15, '#f97316', 2, 5); px(15, 16, '#fde047', 1, 4);
      px(10, 14, '#fb923c', 1, 1); px(21, 14, '#fb923c', 1, 1);
      px(11, 8, '#fde047', 1, 1); px(21, 9, '#fb923c', 1, 1);
    },
    drawBaseDetail: (px) => {
      // Molten lava vents on base
      px(7, 26, '#f97316', 2, 1); px(23, 26, '#f97316', 2, 1);
    }
  });

  // 12. Kristal Galaksi Adaları
  buildWeatherMachineSprite(T.WM_GALAXY_TREES, {
    outline: '#120a26', frameDark: '#312e81', frameMid: '#6d28d9', frameHi: '#f0abfc',
    accent: '#38bdf8', core: '#e879f9', coreHi: '#ffffff', finial: 'astrolabe',
    sky1: '#150b38', sky2: '#3b1566', sky3: '#1e3a6e',
    drawScene: (px) => {
      // Cosmic diagonal nebula + stars
      px(10, 6, '#e879f9', 3, 1); px(13, 7, '#a855f7', 4, 1); px(17, 8, '#38bdf8', 4, 1);
      px(21, 6, '#ffffff', 1, 1); px(9, 9, '#fef08a', 1, 1);
      // Crystal tree
      px(12, 14, '#7c3aed', 2, 4);
      px(9, 10, '#e879f9', 7, 4); px(11, 9, '#f5d0fe', 4, 2); px(12, 11, '#38bdf8', 2, 1);
      // Rainbow starlight waterfall
      px(17, 13, '#38bdf8', 2, 7); px(18, 14, '#f0abfc', 1, 6);
      px(9, 17, '#312e81', 10, 2);
    }
  });

  // 13. Çift Gezegenli Adalar
  buildWeatherMachineSprite(T.WM_GALAXY_PLANETS, {
    outline: '#100e26', frameDark: '#3730a3', frameMid: '#6366f1', frameHi: '#fcd34d',
    accent: '#f472b6', core: '#818cf8', coreHi: '#ffffff', finial: 'astrolabe',
    sky1: '#111038', sky2: '#2e256b', sky3: '#6b4c8c',
    drawScene: (px) => {
      // Ringed planet
      px(11, 7, '#c084fc', 5, 5); px(12, 8, '#f0abfc', 2, 2);
      px(9, 10, '#fde047', 9, 1); px(10, 9, '#fbbf24', 2, 1); px(15, 11, '#fbbf24', 2, 1);
      // Second crescent moon
      px(19, 6, '#bae6fd', 3, 3); px(21, 6, '#111038', 1, 2);
      // Pastel cloud sea
      px(8, 16, '#fbcfe8', 16, 4); px(10, 15, '#ffffff', 6, 2); px(17, 15, '#e0e7ff', 5, 2);
    }
  });

  // 14. Yıldız Aynası Okyanusu
  buildWeatherMachineSprite(T.WM_GALAXY_OCEAN, {
    outline: '#080e21', frameDark: '#1e3a5f', frameMid: '#3b82f6', frameHi: '#93c5fd',
    accent: '#fde047', core: '#60a5fa', coreHi: '#ffffff', finial: 'astrolabe',
    sky1: '#09112b', sky2: '#172957', sky3: '#1e407a',
    drawScene: (px) => {
      // Giant gas planet + ring
      px(13, 6, '#60a5fa', 6, 5); px(14, 7, '#bae6fd', 3, 2);
      px(11, 9, '#e0f2fe', 10, 1);
      // Comet
      px(9, 7, '#ffffff', 2, 1); px(11, 8, '#fde047', 1, 1);
      // Horizon + mirror ocean reflection
      px(7, 14, '#93c5fd', 18, 1);
      px(8, 15, '#1d4ed8', 16, 5);
      px(13, 16, '#60a5fa', 6, 3); px(14, 17, '#bae6fd', 3, 1);
      px(10, 17, '#fde047', 1, 1); px(20, 16, '#ffffff', 1, 1);
    }
  });

  // 15. Parlayan Gece Sahili
  buildWeatherMachineSprite(T.WM_TROPICAL_BIO, {
    outline: '#071b24', frameDark: '#0e4f63', frameMid: '#14839c', frameHi: '#67e8f9',
    accent: '#fde68a', core: '#22d3ee', coreHi: '#ecfeff', finial: 'shell',
    sky1: '#071229', sky2: '#0d294a', sky3: '#0b4f6c',
    drawScene: (px) => {
      // Full moon + stars
      px(17, 6, '#fef9c3', 4, 4); px(18, 7, '#ffffff', 2, 2);
      px(10, 6, '#e0f2fe', 1, 1); px(13, 8, '#fef08a', 1, 1);
      // Tropical palm silhouette
      px(10, 11, '#0f2933', 1, 6); px(8, 10, '#134e4a', 5, 1); px(9, 9, '#0f766e', 3, 1);
      // Electric-cyan bioluminescent surf waves
      px(8, 16, '#0891b2', 16, 4);
      px(9, 16, '#22d3ee', 14, 1); px(11, 17, '#67e8f9', 10, 1);
      px(14, 18, '#cffafe', 6, 1);
      // Shore lantern
      px(11, 15, '#fbbf24', 1, 1);
    },
    drawBaseDetail: (px) => {
      px(6, 22, '#22d3ee', 2, 1); px(24, 22, '#22d3ee', 2, 1);
    }
  });

  // Tool Icons
  makeSprite('item_fist', (g) => {
    g.fillStyle = '#3b2112';
    g.fillRect(7, 8, 18, 15); g.fillRect(8, 7, 4, 4); g.fillRect(12, 6, 4, 4);
    g.fillRect(16, 6, 4, 4); g.fillRect(20, 8, 4, 4); g.fillRect(6, 13, 4, 8);
    g.fillRect(10, 23, 12, 3);
    g.fillStyle = '#f6ccb0'; g.fillRect(9, 8, 2, 5); g.fillRect(17, 7, 2, 6); g.fillRect(7, 14, 7, 5);
    g.fillStyle = '#fad7be'; g.fillRect(13, 7, 2, 6); g.fillRect(8, 12, 14, 3);
    g.fillStyle = '#e5ad87'; g.fillRect(21, 9, 2, 4);
    g.fillStyle = '#f2bc94'; g.fillRect(8, 14, 16, 8);
    g.fillStyle = '#8c5332'; g.fillRect(11, 9, 1, 5); g.fillRect(15, 9, 1, 5); g.fillRect(19, 9, 1, 5); g.fillRect(13, 14, 1, 5);
    g.fillStyle = '#c8875e'; g.fillRect(8, 19, 16, 3);
    g.fillStyle = '#b8764f'; g.fillRect(7, 18, 7, 1);
    g.fillStyle = '#d99b72'; g.fillRect(11, 23, 10, 2);
  });
  makeSprite('item_wrench', (g) => {
    const pts = [
      [5,24,4,4,'#1e293b'], [6,25,2,2,'#64748b'],
      [7,21,4,4,'#1e293b'], [8,22,2,2,'#94a3b8'],
      [9,19,4,4,'#1e293b'], [10,20,2,2,'#cbd5e1'],
      [11,17,4,4,'#1e293b'], [12,18,2,2,'#e2e8f0'],
      [13,15,4,4,'#1e293b'], [14,16,2,2,'#cbd5e1'],
      [15,13,4,4,'#1e293b'], [16,14,2,2,'#e2e8f0'],
      [17,11,4,4,'#1e293b'], [18,12,2,2,'#94a3b8']
    ];
    for (const [x, y, w, h, c] of pts) { g.fillStyle = c; g.fillRect(x, y, w, h); }
    g.fillStyle = '#1e293b'; g.fillRect(17, 5, 9, 9);
    g.fillStyle = '#94a3b8'; g.fillRect(18, 6, 7, 7);
    g.fillStyle = '#f1f5f9'; g.fillRect(18, 6, 5, 2);
    g.fillStyle = '#cbd5e1'; g.fillRect(18, 8, 2, 5);
    g.clearRect(22, 5, 5, 5);
    g.fillStyle = '#1e293b'; g.fillRect(21, 5, 1, 5); g.fillRect(21, 9, 5, 1);
    g.fillStyle = '#64748b'; g.fillRect(19, 10, 5, 2);
    g.fillStyle = '#f8fafc'; g.fillRect(8, 21, 2, 2); g.fillRect(12, 17, 2, 2);
  });
  makeSprite('item_spray', (g) => {
    g.fillStyle = '#0f291e'; g.fillRect(9, 11, 14, 18);
    g.fillStyle = '#15803d'; g.fillRect(10, 12, 12, 16);
    g.fillStyle = '#22c55e'; g.fillRect(11, 13, 10, 14);
    g.fillStyle = '#4ade80'; g.fillRect(11, 13, 4, 12);
    g.fillStyle = '#bbf7d0'; g.fillRect(12, 14, 2, 6);
    g.fillStyle = '#dcfce7'; g.fillRect(15, 18, 4, 4);
    g.fillStyle = '#166534'; g.fillRect(16, 17, 2, 6);
    g.fillStyle = '#1e293b'; g.fillRect(12, 7, 8, 4); g.fillRect(13, 5, 10, 4);
    g.fillStyle = '#cbd5e1'; g.fillRect(13, 8, 6, 3);
    g.fillStyle = '#f8fafc'; g.fillRect(14, 6, 8, 2);
    g.fillStyle = '#38bdf8'; g.fillRect(22, 6, 2, 2);
    g.fillStyle = '#94a3b8'; g.fillRect(10, 9, 3, 2);
  });
}

const SEED_STYLE_MAP = {
  dirt_seed: { base: '#8c5832', hi: '#b87b4d', dark: '#54321a', shape: 'acorn' },
  rock_seed: { base: '#7c858c', hi: '#cbd5e1', dark: '#475569', shape: 'crystal' },
  lava_seed: { base: '#ea580c', hi: '#fde047', dark: '#9a3412', shape: 'crystal', accent: '#fef08a' },
  bg_cave_seed: { base: '#69462f', hi: '#966848', dark: '#3f2819', shape: 'acorn' },
  door_seed: { base: '#e5d4b7', hi: '#fef3c7', dark: '#b08968', shape: 'acorn', accent: '#38bdf8' },
  grass_seed: { base: '#4caf50', hi: '#86efac', dark: '#15803d', shape: 'berry', accent: '#bbf7d0' },
  wood_seed: { base: '#b07d4b', hi: '#dfb07c', dark: '#734a24', shape: 'acorn' },
  glass_seed: { base: '#7dd3fc', hi: '#e0f2fe', dark: '#0284c7', shape: 'crystal' },
  sign_seed: { base: '#c49a6c', hi: '#e4b785', dark: '#7c5329', shape: 'acorn' },
  lava_rock_seed: { base: '#54302a', hi: '#f97316', dark: '#291512', shape: 'crystal', accent: '#fde047' },
  bg_wood_seed: { base: '#825a34', hi: '#b58353', dark: '#4e331b', shape: 'acorn' },
  bg_rock_seed: { base: '#64748b', hi: '#94a3b8', dark: '#334155', shape: 'crystal' },
  platform_seed: { base: '#c9935b', hi: '#ecc08a', dark: '#784e26', shape: 'acorn' },
  brick_seed: { base: '#b84a39', hi: '#e07a68', dark: '#7a2b20', shape: 'acorn', accent: '#cbd5e1' },
  daisy_seed: { base: '#f8fafc', hi: '#ffffff', dark: '#cbd5e1', shape: 'berry', accent: '#facc15' },
  rose_seed: { base: '#dc2626', hi: '#f87171', dark: '#7f1d1d', shape: 'berry', accent: '#fecaca' },
  mushroom_seed: { base: '#dc2626', hi: '#fca5a5', dark: '#7f1d1d', shape: 'mushroom' },
  amber_glass_seed: { base: '#f59e0b', hi: '#fde68a', dark: '#b45309', shape: 'crystal' },
  torch_seed: { base: '#f97316', hi: '#fde047', dark: '#9a3412', shape: 'berry', accent: '#fef9c3' },
  crate_seed: { base: '#a87442', hi: '#d4a373', dark: '#6b4220', shape: 'acorn' },
  red_block_seed: { base: '#dc2626', hi: '#f87171', dark: '#991b1b', shape: 'pod' },
  green_block_seed: { base: '#16a34a', hi: '#4ade80', dark: '#166534', shape: 'pod' },
  aqua_block_seed: { base: '#06b6d4', hi: '#67e8f9', dark: '#0e7490', shape: 'pod' },
  yellow_block_seed: { base: '#eab308', hi: '#fef08a', dark: '#a16207', shape: 'pod' },
  black_block_seed: { base: '#334155', hi: '#64748b', dark: '#0f172a', shape: 'pod' },
  white_block_seed: { base: '#e2e8f0', hi: '#ffffff', dark: '#94a3b8', shape: 'pod' },
  window_seed: { base: '#7dd3fc', hi: '#f0f9ff', dark: '#0369a1', shape: 'crystal' },
  poppy_seed: { base: '#e11d48', hi: '#fb7185', dark: '#881337', shape: 'berry', accent: '#0f172a' },
  bg_brick_seed: { base: '#7a342a', hi: '#a85346', dark: '#4a1d17', shape: 'acorn' },
  bg_safe_seed: { base: '#38bdf8', hi: '#bae6fd', dark: '#0369a1', shape: 'crystal', accent: '#fde047' },
  pine_tree_seed: { base: '#783f18', hi: '#b56e3a', dark: '#4a250b', shape: 'pine' },
  sugar_cane_seed: { base: '#22c55e', hi: '#86efac', dark: '#15803d', shape: 'cane' },
  venus_seed: { base: '#16a34a', hi: '#4ade80', dark: '#14532d', shape: 'berry', accent: '#ef4444' },
  fish_tank_seed: { base: '#0ea5e9', hi: '#bae6fd', dark: '#0369a1', shape: 'crystal', accent: '#f97316' },
  pepper_seed: { base: '#ef4444', hi: '#fb923c', dark: '#991b1b', shape: 'pepper' },
  pinball_seed: { base: '#db2777', hi: '#f9a8d4', dark: '#831843', shape: 'berry', accent: '#fde047' },
  gold_block_seed: { base: '#eab308', hi: '#fef08a', dark: '#a16207', shape: 'crystal' },
  laser_grid_seed: { base: '#10b981', hi: '#a7f3d0', dark: '#065f46', shape: 'crystal', accent: '#38bdf8' },
  chandelier_seed: { base: '#ca8a04', hi: '#fef9c3', dark: '#854d0e', shape: 'crystal', accent: '#7dd3fc' },
  sorcerer_seed: { base: '#9333ea', hi: '#e879f9', dark: '#581c87', shape: 'crystal', accent: '#ffffff' },
  diamond_block_seed: { base: '#2563eb', hi: '#bae6fd', dark: '#1e3a8a', shape: 'crystal', accent: '#ffffff' }
};

function getItemIconCanvas(itemId) {
  const it = ITEMS[itemId];
  if (!it) return spriteCache['item_fist'];
  if (it.type === 'tool' || it.type === 'consumable') return spriteCache['item_' + itemId] || spriteCache['item_fist'];
  if (it.tile && spriteCache['tile_' + it.tile]) return spriteCache['tile_' + it.tile];
  // Organic Pixel-Art Seed icon
  return makeSprite('seed_' + itemId, (g) => {
    const sp = SEED_STYLE_MAP[itemId] || { base: it.color || '#6ef2a0', hi: '#ffffff', dark: '#1e293b', shape: 'pod' };
    const { base, hi, dark, shape, accent } = sp;
    const outline = '#1b130e';
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };

    if (shape !== 'mushroom') {
      px(15, 5, 2, 7, '#14532d');
      px(15, 6, 1, 6, '#22c55e');
      px(10, 5, 5, 3, '#15803d');
      px(11, 5, 3, 2, '#4ade80');
      px(17, 4, 5, 3, '#15803d');
      px(18, 4, 3, 2, '#86efac');
    }

    if (shape === 'crystal') {
      px(13, 10, 6, 19, outline); px(10, 13, 12, 13, outline); px(8, 16, 16, 7, outline);
      px(14, 11, 4, 17, base); px(11, 14, 10, 11, base); px(9, 17, 14, 5, base);
      px(12, 13, 4, 8, hi); px(14, 11, 2, 4, '#ffffff'); px(16, 19, 5, 5, dark);
      if (accent) px(14, 17, 4, 4, accent);
    } else if (shape === 'acorn') {
      px(9, 11, 14, 6, outline); px(10, 12, 12, 4, dark); px(11, 12, 10, 2, hi);
      px(9, 16, 14, 10, outline); px(11, 25, 10, 4, outline);
      px(10, 16, 12, 9, base); px(12, 24, 8, 4, base);
      px(11, 17, 3, 6, hi); px(18, 17, 3, 8, dark);
      if (accent) px(14, 19, 4, 3, accent);
    } else if (shape === 'berry') {
      px(13, 10, 6, 3, outline); px(10, 12, 12, 5, outline); px(8, 16, 16, 9, outline);
      px(10, 24, 12, 4, outline); px(13, 27, 6, 2, outline);
      px(14, 11, 4, 3, base); px(11, 13, 10, 4, base); px(9, 17, 14, 7, base); px(11, 24, 10, 3, base);
      px(11, 15, 3, 6, hi); px(12, 14, 2, 2, '#ffffff'); px(18, 18, 4, 6, dark);
      if (accent) { px(15, 20, 2, 2, accent); px(18, 16, 2, 2, accent); }
    } else if (shape === 'cane') {
      px(11, 10, 10, 19, outline); px(12, 11, 8, 17, base);
      px(12, 11, 3, 17, hi); px(17, 11, 3, 17, dark);
      px(12, 16, 8, 2, '#dcfce7'); px(12, 22, 8, 2, '#dcfce7');
    } else if (shape === 'pepper') {
      px(12, 10, 8, 4, '#15803d');
      px(10, 13, 12, 9, outline); px(12, 21, 9, 5, outline); px(14, 25, 5, 4, outline);
      px(11, 14, 10, 7, base); px(13, 21, 7, 4, base); px(15, 25, 3, 3, dark);
      px(12, 15, 3, 5, hi); px(13, 15, 1, 3, '#fef08a');
    } else if (shape === 'mushroom') {
      px(9, 9, 14, 8, outline); px(10, 10, 12, 6, '#dc2626');
      px(12, 11, 3, 2, '#ffffff'); px(18, 12, 2, 2, '#ffffff');
      px(11, 16, 10, 12, outline); px(12, 17, 8, 10, '#f5ebe0');
      px(12, 17, 3, 10, '#ffffff'); px(17, 17, 3, 10, '#d6ccc2');
    } else if (shape === 'pine') {
      px(13, 10, 6, 3, outline); px(10, 13, 12, 13, outline); px(12, 25, 8, 4, outline);
      px(11, 14, 10, 11, base); px(13, 25, 6, 3, dark);
      px(12, 15, 3, 2, hi); px(17, 15, 3, 2, dark);
      px(11, 19, 4, 2, hi); px(16, 19, 4, 2, dark);
      px(13, 23, 3, 2, hi);
    } else {
      px(12, 11, 8, 3, outline); px(9, 13, 14, 13, outline); px(11, 25, 10, 4, outline);
      px(13, 12, 6, 2, base); px(10, 14, 12, 11, base); px(12, 25, 8, 3, dark);
      px(11, 15, 3, 7, hi); px(12, 14, 2, 2, '#ffffff');
      if (accent) px(14, 18, 4, 4, accent);
    }

    if (it.farmable) {
      px(7, 14, 2, 2, '#fde047'); px(23, 14, 2, 2, '#fde047');
      px(9, 25, 2, 2, '#facc15'); px(21, 25, 2, 2, '#facc15');
    }
  });
}
