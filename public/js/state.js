'use strict';

// ============================================================
// 8. STATE & PERSISTENCE
// ============================================================
// ============================================================
// 7B. THEME PACK 16-BIT PIXEL SPRITE ATLAS (112 ITEMS)
// ============================================================
window._TG_THEME_ATLAS_SRC = '/assets/state-1f57871f4a9a.webp';
window._TG_THEME_ATLAS_MAP = {"winter_b1": [0, 0], "winter_b2": [1, 0], "winter_b3": [2, 0], "winter_t1": [3, 0], "winter_t2": [4, 0], "winter_door": [5, 0], "winter_pillar": [6, 0], "winter_lantern": [7, 0], "winter_wings": [8, 0], "winter_staff": [9, 0], "sakura_b1": [10, 0], "sakura_b2": [11, 0], "sakura_b3": [12, 0], "sakura_t1": [13, 0], "sakura_t2": [14, 0], "sakura_door": [15, 0], "sakura_pillar": [0, 1], "sakura_lantern": [1, 1], "sakura_wings": [2, 1], "sakura_staff": [3, 1], "autumn_b1": [4, 1], "autumn_b2": [5, 1], "autumn_b3": [6, 1], "autumn_t1": [7, 1], "autumn_t2": [8, 1], "autumn_door": [9, 1], "autumn_pillar": [10, 1], "autumn_lantern": [11, 1], "autumn_wings": [12, 1], "autumn_staff": [13, 1], "fireflies_b1": [14, 1], "fireflies_b2": [15, 1], "fireflies_b3": [0, 2], "fireflies_t1": [1, 2], "fireflies_t2": [2, 2], "fireflies_door": [3, 2], "fireflies_pillar": [4, 2], "fireflies_lantern": [5, 2], "fireflies_wings": [6, 2], "fireflies_staff": [7, 2], "storm_b1": [8, 2], "storm_b2": [9, 2], "storm_b3": [10, 2], "storm_t1": [11, 2], "storm_t2": [12, 2], "storm_door": [13, 2], "storm_pillar": [14, 2], "storm_lantern": [15, 2], "storm_hat": [0, 3], "storm_cloak": [1, 3], "storm_wings": [2, 3], "storm_staff": [3, 3], "desert_b1": [4, 3], "desert_b2": [5, 3], "desert_b3": [6, 3], "desert_t1": [7, 3], "desert_t2": [8, 3], "desert_door": [9, 3], "desert_pillar": [10, 3], "desert_lantern": [11, 3], "desert_hat": [12, 3], "desert_cloak": [13, 3], "desert_wings": [14, 3], "desert_staff": [15, 3], "mushroom_b1": [0, 4], "mushroom_b2": [1, 4], "mushroom_b3": [2, 4], "mushroom_t1": [3, 4], "mushroom_t2": [4, 4], "mushroom_door": [5, 4], "mushroom_pillar": [6, 4], "mushroom_lantern": [7, 4], "mushroom_hat": [8, 4], "mushroom_cloak": [9, 4], "mushroom_wings": [10, 4], "mushroom_staff": [11, 4], "volcano_b1": [12, 4], "volcano_b2": [13, 4], "volcano_b3": [14, 4], "volcano_t1": [15, 4], "volcano_t2": [0, 5], "volcano_door": [1, 5], "volcano_pillar": [2, 5], "volcano_lantern": [3, 5], "volcano_hat": [4, 5], "volcano_cloak": [5, 5], "volcano_wings": [6, 5], "volcano_staff": [7, 5], "galaxy_b1": [8, 5], "galaxy_b2": [9, 5], "galaxy_b3": [10, 5], "galaxy_t1": [11, 5], "galaxy_t2": [12, 5], "galaxy_door": [13, 5], "galaxy_pillar": [14, 5], "galaxy_lantern": [15, 5], "galaxy_hat": [0, 6], "galaxy_cloak": [1, 6], "galaxy_wings": [2, 6], "galaxy_staff": [3, 6], "tropical_b1": [4, 6], "tropical_b2": [5, 6], "tropical_b3": [6, 6], "tropical_t1": [7, 6], "tropical_t2": [8, 6], "tropical_door": [9, 6], "tropical_pillar": [10, 6], "tropical_lantern": [11, 6], "tropical_hat": [12, 6], "tropical_cloak": [13, 6], "tropical_wings": [14, 6], "tropical_staff": [15, 6]};
window._TG_THEME_SPRITES = {};
window._TG_THEME_DATAURLS = {};
(function initThemeAtlas() {
  const bindings = [[T.TH_WINTER_B1,'winter_b1'],[T.TH_WINTER_B2,'winter_b2'],[T.TH_WINTER_B3,'winter_b3'],[T.TH_WINTER_T1,'winter_t1'],[T.TH_WINTER_T2,'winter_t2'],[T.TH_WINTER_DOOR,'winter_door'],[T.TH_WINTER_PILLAR,'winter_pillar'],[T.TH_WINTER_LANTERN,'winter_lantern'],[T.TH_SAKURA_B1,'sakura_b1'],[T.TH_SAKURA_B2,'sakura_b2'],[T.TH_SAKURA_B3,'sakura_b3'],[T.TH_SAKURA_T1,'sakura_t1'],[T.TH_SAKURA_T2,'sakura_t2'],[T.TH_SAKURA_DOOR,'sakura_door'],[T.TH_SAKURA_PILLAR,'sakura_pillar'],[T.TH_SAKURA_LANTERN,'sakura_lantern'],[T.TH_AUTUMN_B1,'autumn_b1'],[T.TH_AUTUMN_B2,'autumn_b2'],[T.TH_AUTUMN_B3,'autumn_b3'],[T.TH_AUTUMN_T1,'autumn_t1'],[T.TH_AUTUMN_T2,'autumn_t2'],[T.TH_AUTUMN_DOOR,'autumn_door'],[T.TH_AUTUMN_PILLAR,'autumn_pillar'],[T.TH_AUTUMN_LANTERN,'autumn_lantern'],[T.TH_FIREFLIES_B1,'fireflies_b1'],[T.TH_FIREFLIES_B2,'fireflies_b2'],[T.TH_FIREFLIES_B3,'fireflies_b3'],[T.TH_FIREFLIES_T1,'fireflies_t1'],[T.TH_FIREFLIES_T2,'fireflies_t2'],[T.TH_FIREFLIES_DOOR,'fireflies_door'],[T.TH_FIREFLIES_PILLAR,'fireflies_pillar'],[T.TH_FIREFLIES_LANTERN,'fireflies_lantern'],[T.TH_STORM_B1,'storm_b1'],[T.TH_STORM_B2,'storm_b2'],[T.TH_STORM_B3,'storm_b3'],[T.TH_STORM_T1,'storm_t1'],[T.TH_STORM_T2,'storm_t2'],[T.TH_STORM_DOOR,'storm_door'],[T.TH_STORM_PILLAR,'storm_pillar'],[T.TH_STORM_LANTERN,'storm_lantern'],[T.TH_DESERT_B1,'desert_b1'],[T.TH_DESERT_B2,'desert_b2'],[T.TH_DESERT_B3,'desert_b3'],[T.TH_DESERT_T1,'desert_t1'],[T.TH_DESERT_T2,'desert_t2'],[T.TH_DESERT_DOOR,'desert_door'],[T.TH_DESERT_PILLAR,'desert_pillar'],[T.TH_DESERT_LANTERN,'desert_lantern'],[T.TH_MUSHROOM_B1,'mushroom_b1'],[T.TH_MUSHROOM_B2,'mushroom_b2'],[T.TH_MUSHROOM_B3,'mushroom_b3'],[T.TH_MUSHROOM_T1,'mushroom_t1'],[T.TH_MUSHROOM_T2,'mushroom_t2'],[T.TH_MUSHROOM_DOOR,'mushroom_door'],[T.TH_MUSHROOM_PILLAR,'mushroom_pillar'],[T.TH_MUSHROOM_LANTERN,'mushroom_lantern'],[T.TH_VOLCANO_B1,'volcano_b1'],[T.TH_VOLCANO_B2,'volcano_b2'],[T.TH_VOLCANO_B3,'volcano_b3'],[T.TH_VOLCANO_T1,'volcano_t1'],[T.TH_VOLCANO_T2,'volcano_t2'],[T.TH_VOLCANO_DOOR,'volcano_door'],[T.TH_VOLCANO_PILLAR,'volcano_pillar'],[T.TH_VOLCANO_LANTERN,'volcano_lantern'],[T.TH_GALAXY_B1,'galaxy_b1'],[T.TH_GALAXY_B2,'galaxy_b2'],[T.TH_GALAXY_B3,'galaxy_b3'],[T.TH_GALAXY_T1,'galaxy_t1'],[T.TH_GALAXY_T2,'galaxy_t2'],[T.TH_GALAXY_DOOR,'galaxy_door'],[T.TH_GALAXY_PILLAR,'galaxy_pillar'],[T.TH_GALAXY_LANTERN,'galaxy_lantern'],[T.TH_TROPICAL_B1,'tropical_b1'],[T.TH_TROPICAL_B2,'tropical_b2'],[T.TH_TROPICAL_B3,'tropical_b3'],[T.TH_TROPICAL_T1,'tropical_t1'],[T.TH_TROPICAL_T2,'tropical_t2'],[T.TH_TROPICAL_DOOR,'tropical_door'],[T.TH_TROPICAL_PILLAR,'tropical_pillar'],[T.TH_TROPICAL_LANTERN,'tropical_lantern']];
  // Create 64x64 offscreen canvases immediately so spriteCache['tile_...'] is never undefined
  const keyCanvases = {};
  Object.keys(window._TG_THEME_ATLAS_MAP).forEach((k) => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    keyCanvases[k] = c;
    window._TG_THEME_SPRITES[k] = c;
  });
  bindings.forEach(([tid, key]) => {
    spriteCache['tile_' + tid] = keyCanvases[key];
  });
  const img = new Image();
  img.onload = () => {
    Object.entries(window._TG_THEME_ATLAS_MAP).forEach(([k, pos]) => {
      const c = keyCanvases[k];
      const g = c.getContext('2d');
      g.clearRect(0, 0, 64, 64);
      g.imageSmoothingEnabled = false;
      g.drawImage(img, pos[0] * 64, pos[1] * 64, 64, 64, 0, 0, 64, 64);
      try { window._TG_THEME_DATAURLS[k] = c.toDataURL('image/png'); } catch (_) {}
    });
    try { if (typeof renderHotbar === 'function') renderHotbar(); } catch (_) {}
    try { if (typeof renderBackpack === 'function' && state && state.backpackOpen) renderBackpack(); } catch (_) {}
  };
  img.src = window._TG_THEME_ATLAS_SRC;
})();

// 1:1 High-Res Hole-Free Seamless Vertical Auto-Tile Atlas for ALL 10 Themed Pillars (192x128 x 5 cols)
window._TG_ALL10_PILLARS_1TO1_SRC = '/assets/state-d906802316d1.webp';
(function initAll10Pillars1to1() {
  const pillarTids = [T.TH_WINTER_PILLAR, T.TH_SAKURA_PILLAR, T.TH_AUTUMN_PILLAR, T.TH_FIREFLIES_PILLAR, T.TH_STORM_PILLAR, T.TH_MUSHROOM_PILLAR, T.TH_VOLCANO_PILLAR, T.TH_GALAXY_PILLAR, T.TH_TROPICAL_PILLAR, T.TH_DESERT_PILLAR];
  const suffixes = ['_single', '_bottom', '_mid', '_mid_flip', '_top'];
  const worldGrid = pillarTids.map((tid) => suffixes.map((sf) => {
    const c = document.createElement('canvas');
    c.width = 192; c.height = 128;
    spriteCache['tile_' + tid + sf] = c;
    return c;
  }));
  const iconCanvases = pillarTids.map((tid) => {
    const ic = document.createElement('canvas');
    ic.width = 128; ic.height = 128;
    spriteCache['tile_' + tid] = ic;
    return ic;
  });
  const aImg = new Image();
  aImg.onload = () => {
    worldGrid.forEach((rowCanvases, rowIdx) => {
      rowCanvases.forEach((c, colIdx) => {
        const g = c.getContext('2d');
        g.clearRect(0, 0, 192, 128);
        g.imageSmoothingEnabled = false;
        g.drawImage(aImg, colIdx * 192, rowIdx * 128, 192, 128, 0, 0, 192, 128);
      });
      const ic = iconCanvases[rowIdx];
      const ig = ic.getContext('2d');
      ig.clearRect(0, 0, 128, 128);
      ig.imageSmoothingEnabled = false;
      ig.drawImage(rowCanvases[0], 32, 0, 128, 128, 0, 0, 128, 128);
    });
    try { if (typeof renderHotbar === 'function') renderHotbar(); } catch (_) {}
    try { if (typeof renderBackpack === 'function' && state && state.backpackOpen) renderBackpack(); } catch (_) {}
  };
  aImg.src = window._TG_ALL10_PILLARS_1TO1_SRC;
})();

// 120 New Ultra-Detailed 1x1 Buildset Atlas (96x96 per tile: 10 themes x 12 items)
window._TG_BUILDSET_120_SRC = '/assets/state-35e9e11d9fc1.webp';
(function initBuildset120Atlas() {
  const defs = [[T.BS_WINTER_ARCH,0,0],[T.BS_WINTER_ORE,1,0],[T.BS_WINTER_ROOF,2,0],[T.BS_WINTER_TREAS,3,0],[T.BS_WINTER_PLAT,4,0],[T.BS_WINTER_BG1,5,0],[T.BS_WINTER_BG2,6,0],[T.BS_WINTER_BGWIN,7,0],[T.BS_WINTER_DOOR1,8,0],[T.BS_WINTER_FENCE,9,0],[T.BS_WINTER_LAMP,10,0],[T.BS_WINTER_CHEST,11,0],[T.BS_SAKURA_ARCH,0,1],[T.BS_SAKURA_ORE,1,1],[T.BS_SAKURA_ROOF,2,1],[T.BS_SAKURA_TREAS,3,1],[T.BS_SAKURA_PLAT,4,1],[T.BS_SAKURA_BG1,5,1],[T.BS_SAKURA_BG2,6,1],[T.BS_SAKURA_BGWIN,7,1],[T.BS_SAKURA_DOOR1,8,1],[T.BS_SAKURA_FENCE,9,1],[T.BS_SAKURA_LAMP,10,1],[T.BS_SAKURA_CHEST,11,1],[T.BS_AUTUMN_ARCH,0,2],[T.BS_AUTUMN_ORE,1,2],[T.BS_AUTUMN_ROOF,2,2],[T.BS_AUTUMN_TREAS,3,2],[T.BS_AUTUMN_PLAT,4,2],[T.BS_AUTUMN_BG1,5,2],[T.BS_AUTUMN_BG2,6,2],[T.BS_AUTUMN_BGWIN,7,2],[T.BS_AUTUMN_DOOR1,8,2],[T.BS_AUTUMN_FENCE,9,2],[T.BS_AUTUMN_LAMP,10,2],[T.BS_AUTUMN_CHEST,11,2],[T.BS_FIREFLIES_ARCH,0,3],[T.BS_FIREFLIES_ORE,1,3],[T.BS_FIREFLIES_ROOF,2,3],[T.BS_FIREFLIES_TREAS,3,3],[T.BS_FIREFLIES_PLAT,4,3],[T.BS_FIREFLIES_BG1,5,3],[T.BS_FIREFLIES_BG2,6,3],[T.BS_FIREFLIES_BGWIN,7,3],[T.BS_FIREFLIES_DOOR1,8,3],[T.BS_FIREFLIES_FENCE,9,3],[T.BS_FIREFLIES_LAMP,10,3],[T.BS_FIREFLIES_CHEST,11,3],[T.BS_STORM_ARCH,0,4],[T.BS_STORM_ORE,1,4],[T.BS_STORM_ROOF,2,4],[T.BS_STORM_TREAS,3,4],[T.BS_STORM_PLAT,4,4],[T.BS_STORM_BG1,5,4],[T.BS_STORM_BG2,6,4],[T.BS_STORM_BGWIN,7,4],[T.BS_STORM_DOOR1,8,4],[T.BS_STORM_FENCE,9,4],[T.BS_STORM_LAMP,10,4],[T.BS_STORM_CHEST,11,4],[T.BS_DESERT_ARCH,0,5],[T.BS_DESERT_ORE,1,5],[T.BS_DESERT_ROOF,2,5],[T.BS_DESERT_TREAS,3,5],[T.BS_DESERT_PLAT,4,5],[T.BS_DESERT_BG1,5,5],[T.BS_DESERT_BG2,6,5],[T.BS_DESERT_BGWIN,7,5],[T.BS_DESERT_DOOR1,8,5],[T.BS_DESERT_FENCE,9,5],[T.BS_DESERT_LAMP,10,5],[T.BS_DESERT_CHEST,11,5],[T.BS_MUSHROOM_ARCH,0,6],[T.BS_MUSHROOM_ORE,1,6],[T.BS_MUSHROOM_ROOF,2,6],[T.BS_MUSHROOM_TREAS,3,6],[T.BS_MUSHROOM_PLAT,4,6],[T.BS_MUSHROOM_BG1,5,6],[T.BS_MUSHROOM_BG2,6,6],[T.BS_MUSHROOM_BGWIN,7,6],[T.BS_MUSHROOM_DOOR1,8,6],[T.BS_MUSHROOM_FENCE,9,6],[T.BS_MUSHROOM_LAMP,10,6],[T.BS_MUSHROOM_CHEST,11,6],[T.BS_VOLCANO_ARCH,0,7],[T.BS_VOLCANO_ORE,1,7],[T.BS_VOLCANO_ROOF,2,7],[T.BS_VOLCANO_TREAS,3,7],[T.BS_VOLCANO_PLAT,4,7],[T.BS_VOLCANO_BG1,5,7],[T.BS_VOLCANO_BG2,6,7],[T.BS_VOLCANO_BGWIN,7,7],[T.BS_VOLCANO_DOOR1,8,7],[T.BS_VOLCANO_FENCE,9,7],[T.BS_VOLCANO_LAMP,10,7],[T.BS_VOLCANO_CHEST,11,7],[T.BS_GALAXY_ARCH,0,8],[T.BS_GALAXY_ORE,1,8],[T.BS_GALAXY_ROOF,2,8],[T.BS_GALAXY_TREAS,3,8],[T.BS_GALAXY_PLAT,4,8],[T.BS_GALAXY_BG1,5,8],[T.BS_GALAXY_BG2,6,8],[T.BS_GALAXY_BGWIN,7,8],[T.BS_GALAXY_DOOR1,8,8],[T.BS_GALAXY_FENCE,9,8],[T.BS_GALAXY_LAMP,10,8],[T.BS_GALAXY_CHEST,11,8],[T.BS_TROPICAL_ARCH,0,9],[T.BS_TROPICAL_ORE,1,9],[T.BS_TROPICAL_ROOF,2,9],[T.BS_TROPICAL_TREAS,3,9],[T.BS_TROPICAL_PLAT,4,9],[T.BS_TROPICAL_BG1,5,9],[T.BS_TROPICAL_BG2,6,9],[T.BS_TROPICAL_BGWIN,7,9],[T.BS_TROPICAL_DOOR1,8,9],[T.BS_TROPICAL_FENCE,9,9],[T.BS_TROPICAL_LAMP,10,9],[T.BS_TROPICAL_CHEST,11,9]];
  const canvases = defs.map(([tid]) => {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    spriteCache['tile_' + tid] = c;
    return c;
  });
  const bImg = new Image();
  bImg.onload = () => {
    defs.forEach(([tid, col, row], idx) => {
      const g = canvases[idx].getContext('2d');
      g.clearRect(0, 0, 96, 96);
      g.imageSmoothingEnabled = false;
      g.drawImage(bImg, col * 96, row * 96, 96, 96, 0, 0, 96, 96);
    });
    try { if (typeof renderHotbar === 'function') renderHotbar(); } catch (_) {}
    try { if (typeof renderBackpack === 'function' && state && state.backpackOpen) renderBackpack(); } catch (_) {}
  };
  bImg.src = window._TG_BUILDSET_120_SRC;
})();

// 80 New 1x1 Decor, Interactive Thrones & Bounce Pads Atlas (96x96 per tile: 10 themes x 8 cols)
window._TG_DECOR_80_SRC = '/assets/state-0b04d8f5f636.webp';
(function initDecor80Atlas() {
  const defs = [[T.DC_WINTER_THRONE,0,0],[T.DC_WINTER_BANNER,1,0],[T.DC_WINTER_STATUE,2,0],[T.DC_WINTER_BED,3,0],[T.DC_WINTER_BOOKSHELF,4,0],[T.DC_WINTER_HEARTH,5,0],[T.DC_WINTER_PLANT,6,0],[T.DC_WINTER_BOUNCE,7,0],[T.DC_SAKURA_THRONE,0,1],[T.DC_SAKURA_BANNER,1,1],[T.DC_SAKURA_STATUE,2,1],[T.DC_SAKURA_BED,3,1],[T.DC_SAKURA_BOOKSHELF,4,1],[T.DC_SAKURA_HEARTH,5,1],[T.DC_SAKURA_PLANT,6,1],[T.DC_SAKURA_BOUNCE,7,1],[T.DC_AUTUMN_THRONE,0,2],[T.DC_AUTUMN_BANNER,1,2],[T.DC_AUTUMN_STATUE,2,2],[T.DC_AUTUMN_BED,3,2],[T.DC_AUTUMN_BOOKSHELF,4,2],[T.DC_AUTUMN_HEARTH,5,2],[T.DC_AUTUMN_PLANT,6,2],[T.DC_AUTUMN_BOUNCE,7,2],[T.DC_FIREFLIES_THRONE,0,3],[T.DC_FIREFLIES_BANNER,1,3],[T.DC_FIREFLIES_STATUE,2,3],[T.DC_FIREFLIES_BED,3,3],[T.DC_FIREFLIES_BOOKSHELF,4,3],[T.DC_FIREFLIES_HEARTH,5,3],[T.DC_FIREFLIES_PLANT,6,3],[T.DC_FIREFLIES_BOUNCE,7,3],[T.DC_STORM_THRONE,0,4],[T.DC_STORM_BANNER,1,4],[T.DC_STORM_STATUE,2,4],[T.DC_STORM_BED,3,4],[T.DC_STORM_BOOKSHELF,4,4],[T.DC_STORM_HEARTH,5,4],[T.DC_STORM_PLANT,6,4],[T.DC_STORM_BOUNCE,7,4],[T.DC_DESERT_THRONE,0,5],[T.DC_DESERT_BANNER,1,5],[T.DC_DESERT_STATUE,2,5],[T.DC_DESERT_BED,3,5],[T.DC_DESERT_BOOKSHELF,4,5],[T.DC_DESERT_HEARTH,5,5],[T.DC_DESERT_PLANT,6,5],[T.DC_DESERT_BOUNCE,7,5],[T.DC_MUSHROOM_THRONE,0,6],[T.DC_MUSHROOM_BANNER,1,6],[T.DC_MUSHROOM_STATUE,2,6],[T.DC_MUSHROOM_BED,3,6],[T.DC_MUSHROOM_BOOKSHELF,4,6],[T.DC_MUSHROOM_HEARTH,5,6],[T.DC_MUSHROOM_PLANT,6,6],[T.DC_MUSHROOM_BOUNCE,7,6],[T.DC_VOLCANO_THRONE,0,7],[T.DC_VOLCANO_BANNER,1,7],[T.DC_VOLCANO_STATUE,2,7],[T.DC_VOLCANO_BED,3,7],[T.DC_VOLCANO_BOOKSHELF,4,7],[T.DC_VOLCANO_HEARTH,5,7],[T.DC_VOLCANO_PLANT,6,7],[T.DC_VOLCANO_BOUNCE,7,7],[T.DC_GALAXY_THRONE,0,8],[T.DC_GALAXY_BANNER,1,8],[T.DC_GALAXY_STATUE,2,8],[T.DC_GALAXY_BED,3,8],[T.DC_GALAXY_BOOKSHELF,4,8],[T.DC_GALAXY_HEARTH,5,8],[T.DC_GALAXY_PLANT,6,8],[T.DC_GALAXY_BOUNCE,7,8],[T.DC_TROPICAL_THRONE,0,9],[T.DC_TROPICAL_BANNER,1,9],[T.DC_TROPICAL_STATUE,2,9],[T.DC_TROPICAL_BED,3,9],[T.DC_TROPICAL_BOOKSHELF,4,9],[T.DC_TROPICAL_HEARTH,5,9],[T.DC_TROPICAL_PLANT,6,9],[T.DC_TROPICAL_BOUNCE,7,9]];
  const canvases = defs.map(([tid]) => {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    spriteCache['tile_' + tid] = c;
    return c;
  });
  const dImg = new Image();
  dImg.onload = () => {
    defs.forEach(([tid, col, row], idx) => {
      const g = canvases[idx].getContext('2d');
      g.clearRect(0, 0, 96, 96);
      g.imageSmoothingEnabled = false;
      g.drawImage(dImg, col * 96, row * 96, 96, 96, 0, 0, 96, 96);
    });
    try { if (typeof renderHotbar === 'function') renderHotbar(); } catch (_) {}
    try { if (typeof renderBackpack === 'function' && state && state.backpackOpen) renderBackpack(); } catch (_) {}
  };
  dImg.src = window._TG_DECOR_80_SRC;
})();

const STORAGE_KEY = 'growverse_save_v6_obsidian';

function buildMaxInventory() {
  const inv = { fist: 1, wrench: 1 };
  Object.keys(ITEMS).forEach((id) => {
    const it = ITEMS[id];
    if (it.type === 'tool') return;
    if (id === 'diamond_lock') inv[id] = 50;
    else if (id === 'gem_lock') inv[id] = 5;
    else if (id === 'emerald_lock') inv[id] = 10;
    else if (id === 'world_lock') inv[id] = 200;
    else inv[id] = 200;
  });
  return inv;
}

const state = {
  playerUid: (() => {
    try {
      let u = localStorage.getItem('growverse_uid');
      if (!u) {
        u = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem('growverse_uid', u);
      }
      return u;
    } catch (_) {
      return 'u_' + Math.random().toString(36).slice(2, 10);
    }
  })(),
  worldName: 'START',
  worlds: {}, // worldName -> { fg, bg, trees, signs, locks, lockOwner, lockType, weather, spawnX, spawnY }
  gems: 999999,
  ownedClothes: Object.keys(CLOTHING),
  skinTone: 'classic',
  equipped: {
    back: 'obsidian_phoenix',
    head: 'imperial_velvet_crown',
    hair: 'messy_espresso_hair',
    face: 'focused_eyes',
    shirt: null,
    pants: null,
    feet: 'frost_pulse_boots',
    hand: null
  },
  inventory: buildMaxInventory(),
  selectedItem: 'fist',
  recentItems: [],
  backpackOpen: false,
  backpackFilter: 'all',
  shopTab: 'locks',
  wardrobeTab: 'back',
  recipeTab: 'all',
  editingSignKey: null,
  drops: [],
  particles: [],
  puffAnims: [],
  trailBeams: [],
  floatingTexts: [],
  damageMap: {},
  tileSwayMap: {},
  gateAnimMap: {},
  activeGateModal: null,
  chatBubbles: [],
  weatherParticles: Array.from({ length: 85 }, () => ({
    x: Math.random() * 1400,
    y: Math.random() * 900,
    speed: 0.5 + Math.random() * 1.2,
    size: 1.5 + Math.random() * 2.5
  })),
  clouds: Array.from({ length: 8 }, (_, i) => ({
    x: i * 260 + Math.random() * 120,
    y: 35 + Math.random() * 145,
    w: 75 + Math.random() * 65,
    speed: 7 + Math.random() * 11
  })),
  player: {
    x: 0, y: 0, vx: 0, vy: 0,
    w: 22, h: 30,
    hp: 5, maxHp: 5, lastDamageAt: 0, regenTimer: 0, invulnUntil: 0,
    facing: 1,
    onGround: false,
    jumpsLeft: 1,
    punchAnim: 0,
    punchCooldown: 0,
    punchAngle: 0,
    punchDist: 56,
    walkPhase: 0,
    name: 'Oyuncu'
  },
  camera: { x: 0, y: 0, zoom: 2.50 },
  mouse: { x: 0, y: 0, down: false, rightDown: false, worldTileX: 0, worldTileY: 0 },
  keys: { left: false, right: false, jump: false }
};

function getPlayerStats() {
  const back = state.equipped.back ? CLOTHING[state.equipped.back] : null;
  const feet = state.equipped.feet ? CLOTHING[state.equipped.feet] : null;
  const hand = state.equipped.hand ? CLOTHING[state.equipped.hand] : null;
  return {
    doubleJump: !!(back && back.doubleJump),
    slowFall: !!(back && back.slowFall),
    highJump: !!(back && back.highJump),
    speedMult: (feet && feet.speedBonus) || 1,
    jumpMult: ((feet && feet.jumpBonus) || 1) * (back && back.highJump ? 1.24 : 1),
    breakDmg: (hand && hand.breakDmg) || 1,
    gemMult: (hand && hand.gemMult) || 1,
    reach: 2
  };
}

const MAX_PUNCH_REACH = 2;
function isTileInReach(tx, ty) {
  const p = state.player;
  const ptx = Math.floor((p.x + p.w / 2) / TILE);
  const pty = Math.floor((p.y + p.h / 2) / TILE);
  return Math.abs(tx - ptx) <= MAX_PUNCH_REACH && Math.abs(ty - pty) <= MAX_PUNCH_REACH;
}

function generateWorld(name) {
  let seed = 0;
  for (let i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const fg = Array.from({ length: WORLD_H }, () => new Array(WORLD_W).fill(T.AIR));
  const bg = Array.from({ length: WORLD_H }, () => new Array(WORLD_W).fill(T.BG_NONE));

  // Offline-only Weather Test World: completely cleared sky, door at the very bottom,
  // and all 15 redesigned Weather Machines lined up right above the bottom floor.

  // Offline-only ITEMTEST Showcase World: all 120 new 1x1 items + 10 pillars arranged in 4-tile blocks per item!
  if (name === 'ITEMTEST' && !NET.connected) {
    const spawnX = Math.floor(WORLD_W / 2);
    const spawnY = WORLD_H - 2;
    for (let x = 0; x < WORLD_W; x++) {
      fg[WORLD_H - 1][x] = T.BEDROCK;
    }
    fg[spawnY][spawnX] = T.DOOR;

    const themes = ['WINTER','SAKURA','AUTUMN','FIREFLIES','STORM','DESERT','MUSHROOM','VOLCANO','GALAXY','TROPICAL'];
    const signs = {};
    fg[spawnY][spawnX - 2] = T.SIGN;
    signs[`${spawnX - 2},${spawnY}`] = '🏛️ ITEMTEST: Yukarıdaki 6 katta tüm 120 yeni blok, wallpaper, kapı, çit, fener, sandık, platform ve sütun 4\'er karelik bloklar halinde dizildi!';

    // Helper: horizontal platform floor + easy jump steps at x=3, x=55, x=106
    function buildFloor(fy, label) {
      for (let x = 2; x < WORLD_W - 2; x++) {
        fg[fy][x] = T.PLATFORM;
      }
      fg[fy - 1][2] = T.SIGN;
      signs[`2,${fy - 1}`] = label;
      // Mid-step platforms to reach this floor effortlessly even without wings
      if (fy + 3 < WORLD_H - 1) {
        [3, 4, 54, 55, 56, 105, 106].forEach((sx) => {
          if (fg[fy + 3][sx] === T.AIR) fg[fy + 3][sx] = T.PLATFORM;
        });
      }
    }

    // Floor 1 (y=58): 20 Solid Blocks (10 Arch + 10 Ore) in 2x2 (4-tile) blocks, 1-tile gap
    buildFloor(58, '🧱 KAT 1: Katı Bloklar (Oyma Ana Bloklar + Cevher Blokları — her biri 2×2 = 4 kare)');
    const solidG1 = [
      ...themes.map((t) => T['BS_' + t + '_ARCH']),
      ...themes.map((t) => T['BS_' + t + '_ORE'])
    ];
    solidG1.forEach((tid, idx) => {
      const bx = 6 + idx * 5; // 2x2 solid block + 3 gap? Wait: 20*5=100 fits x=6..105! Even cleaner: 2x2 block + 1 gap = 3, centered!
    });
    // Use exact 2x2 (4 tiles) with 1-tile spacing (20 * 3 = 60 tiles, centered at x=25)
    solidG1.forEach((tid, idx) => {
      const bx = 25 + idx * 3;
      fg[57][bx] = tid; fg[57][bx + 1] = tid;
      fg[56][bx] = tid; fg[56][bx + 1] = tid;
    });

    // Floor 2 (y=52): 20 Solid Blocks (10 Roof/Floor + 10 Treasure) in 2x2 (4-tile) blocks
    buildFloor(52, '🧱 KAT 2: Katı Bloklar (Çatı/Karo + Hazine Blokları — her biri 2×2 = 4 kare)');
    const solidG2 = [
      ...themes.map((t) => T['BS_' + t + '_ROOF']),
      ...themes.map((t) => T['BS_' + t + '_TREAS'])
    ];
    solidG2.forEach((tid, idx) => {
      const bx = 25 + idx * 3;
      fg[51][bx] = tid; fg[51][bx + 1] = tid;
      fg[50][bx] = tid; fg[50][bx + 1] = tid;
    });

    // Floor 3 (y=46): 30 Wallpapers (10 BG1 + 10 BG2 + 10 Glowing Windows) in 2x2 (4-tile) BG blocks!
    buildFloor(46, '🖼️ KAT 3: Arka Plan Duvar Kağıtları & Vitray Pencereler (30 çeşit — her biri 2×2 = 4 kare)');
    const bgsAll = [
      ...themes.map((t) => T['BS_' + t + '_BG1']),
      ...themes.map((t) => T['BS_' + t + '_BG2']),
      ...themes.map((t) => T['BS_' + t + '_BGWIN'])
    ];
    bgsAll.forEach((tid, idx) => {
      const bx = 10 + idx * 3; // 30 * 3 = 90 tiles -> x=10..99!
      bg[45][bx] = tid; bg[45][bx + 1] = tid;
      bg[44][bx] = tid; bg[44][bx + 1] = tid;
    });

    // Floor 4 (y=40): 10 Doors (4 tiles wide each) + 10 Fences (4 tiles wide each)
    buildFloor(40, '🚪 KAT 4: 10 Kapı (sol) + 10 Çit & Korkuluk (sağ) — her biri 4 kare yan yana');
    const doorsAndFences = [
      ...themes.map((t) => T['BS_' + t + '_DOOR1']),
      ...themes.map((t) => T['BS_' + t + '_FENCE'])
    ];
    doorsAndFences.forEach((tid, idx) => {
      const bx = 5 + idx * 5; // 20 * 5 = 100 tiles -> x=5..104!
      for (let k = 0; k < 4; k++) fg[39][bx + k] = tid;
    });

    // Floor 5 (y=34): 10 Lamps/Lanterns (4 tiles wide each) + 10 Treasure Chests (4 tiles wide each)
    buildFloor(34, '🏮 KAT 5: 10 Fener & Aydınlatma (sol) + 10 Hazine Sandığı (sağ) — her biri 4 kare yan yana');
    const lampsAndChests = [
      ...themes.map((t) => T['BS_' + t + '_LAMP']),
      ...themes.map((t) => T['BS_' + t + '_CHEST'])
    ];
    lampsAndChests.forEach((tid, idx) => {
      const bx = 5 + idx * 5;
      for (let k = 0; k < 4; k++) fg[33][bx + k] = tid;
    });

    // Floor 6 (y=28): 10 One-Way Platforms (4 tiles wide each) + 10 Themed Pillars (4-high stack + 1x1 single)
    buildFloor(28, '🌉 KAT 6: 10 Tek Yönlü Platform (sol, 4 kare) + 10 Tema Sütunu (sağ, 4\'lü + tekli)');
    themes.forEach((t, idx) => {
      const ptid = T['BS_' + t + '_PLAT'];
      const bx = 6 + idx * 5; // x=6..55
      for (let k = 0; k < 4; k++) fg[26][bx + k] = ptid;
    });
    themes.forEach((t, idx) => {
      const colTid = T['TH_' + t + '_PILLAR'];
      const bx = 60 + idx * 4; // x=60..99 (4-high stack + 1 single next to it)
      fg[27][bx] = colTid; fg[26][bx] = colTid; fg[25][bx] = colTid; fg[24][bx] = colTid;
      fg[27][bx + 2] = colTid;
    });

    // Floor 7 (y=22): 10 Royal Thrones (left, sit test!) + 10 Bounce Pads (right, jump test with open sky!)
    buildFloor(22, '👑 KAT 7: 10 Kraliyet Tahtı (sol, üstünde 0.5 sn dur -> otur!) + ⚡ 10 Zıplama Pedi (sağ, üstüne gel -> zıpla!)');
    const thronesAndBounces = [
      ...themes.map((t) => T['DC_' + t + '_THRONE']),
      ...themes.map((t) => T['DC_' + t + '_BOUNCE'])
    ];
    thronesAndBounces.forEach((tid, idx) => {
      const bx = 5 + idx * 5;
      for (let k = 0; k < 4; k++) fg[21][bx + k] = tid;
    });

    // Floor 8 (y=16): 10 Wall Banners (left) + 10 Statues & Shrines (right)
    buildFloor(16, '🚩 KAT 8: 10 Duvar Sancağı (sol) + 🏛️ 10 Heykel & Anıt (sağ) — her biri 4 kare');
    const bannersAndStatues = [
      ...themes.map((t) => T['DC_' + t + '_BANNER']),
      ...themes.map((t) => T['DC_' + t + '_STATUE'])
    ];
    bannersAndStatues.forEach((tid, idx) => {
      const bx = 5 + idx * 5;
      for (let k = 0; k < 4; k++) fg[15][bx + k] = tid;
    });

    // Floor 9 (y=10): 10 Beds (left) + 10 Bookshelves & Potion Racks (right)
    buildFloor(10, '🛏️ KAT 9: 10 Temalı Yatak (sol) + 📚 10 Kitaplık & İksir Rafı (sağ) — her biri 4 kare');
    const bedsAndShelves = [
      ...themes.map((t) => T['DC_' + t + '_BED']),
      ...themes.map((t) => T['DC_' + t + '_BOOKSHELF'])
    ];
    bedsAndShelves.forEach((tid, idx) => {
      const bx = 5 + idx * 5;
      for (let k = 0; k < 4; k++) fg[9][bx + k] = tid;
    });

    // Floor 10 (y=4): 10 Fireplaces & Altars (left) + 10 Potted Plants & Bonsais (right)
    buildFloor(4, '🔥 KAT 10: 10 Şömine & Sunak (sol) + 🌺 10 Saksı Bitkisi & Bonsai (sağ) — her biri 4 kare');
    const hearthsAndPlants = [
      ...themes.map((t) => T['DC_' + t + '_HEARTH']),
      ...themes.map((t) => T['DC_' + t + '_PLANT'])
    ];
    hearthsAndPlants.forEach((tid, idx) => {
      const bx = 5 + idx * 5;
      for (let k = 0; k < 4; k++) fg[3][bx + k] = tid;
    });

    return {
      fg, bg, trees: {}, signs,
      locks: [],
      lockOwner: null,
      lockType: null,
      weather: 'sunny',
      spawnX, spawnY,
      isItemTestV2: true
    };
  }

  if (name === 'WEATHERTEST' && !NET.connected) {
    const spawnX = Math.floor(WORLD_W / 2);
    const spawnY = WORLD_H - 2; // Standing directly on the very bottom bedrock row
    for (let x = 0; x < WORLD_W; x++) {
      fg[WORLD_H - 1][x] = T.BEDROCK;
    }
    fg[spawnY][spawnX] = T.DOOR;

    const allWMs = [
      T.WM_FIREFLIES, T.WM_AUTUMN, T.WM_WINTER_CRYSTAL, T.WM_SAKURA,
      T.WM_STORM_MOUNTAINS, T.WM_STORM_TEMPLE, T.WM_DESERT_FLOATING, T.WM_DESERT_NIGHT,
      T.WM_MUSHROOM_TWI, T.WM_MUSHROOM_CAVE, T.WM_VOLCANO_CASTLE,
      T.WM_GALAXY_TREES, T.WM_GALAXY_PLANETS, T.WM_GALAXY_OCEAN, T.WM_TROPICAL_BIO
    ];
    const wmRowY = WORLD_H - 4; // 2 tiles of clear walking space underneath
    const startX = spawnX - Math.floor((allWMs.length - 1)) ; // 15 machines spaced every 2 tiles (centered)
    allWMs.forEach((tileId, idx) => {
      const wx = startX + idx * 2;
      if (wx >= 1 && wx < WORLD_W - 1) fg[wmRowY][wx] = tileId;
    });

    const signs = {};
    fg[spawnY][spawnX - 2] = T.SIGN;
    signs[`${spawnX - 2},${spawnY}`] = '🌦️ WEATHER TEST: Yukarıdaki 15 Hava Makinesine vurarak tüm hava durumlarını test et!';

    return {
      fg, bg, trees: {}, signs,
      locks: [],
      lockOwner: null,
      lockType: null,
      weather: 'sunny',
      spawnX, spawnY,
      isWeatherTestV1: true
    };
  }

  const spawnX = Math.floor(WORLD_W / 2);
  const spawnY = SURFACE_Y - 1;

  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      if (y >= WORLD_H - 4) {
        fg[y][x] = T.BEDROCK;
        bg[y][x] = T.BG_CAVE;
      } else if (y >= SURFACE_Y) {
        bg[y][x] = T.BG_CAVE;
        if (y === SURFACE_Y) {
          fg[y][x] = rand() < 0.42 ? T.GRASS : T.DIRT;
        } else if (y >= WORLD_H - 12 && y <= WORLD_H - 6 && rand() < 0.30) {
          fg[y][x] = T.LAVA;
        } else if (y > SURFACE_Y + 3 && rand() < 0.18) {
          fg[y][x] = T.ROCK;
        } else {
          fg[y][x] = T.DIRT;
        }
      }
    }
  }

  fg[spawnY][spawnX] = T.DOOR;
  fg[SURFACE_Y][spawnX] = T.BEDROCK;

  const trees = {};
  const signs = {};
  if (name === 'START') {
    trees[`${spawnX - 3},${SURFACE_Y - 1}`] = { grows: 'pepper', seedId: 'pepper_seed', plantedAt: Date.now() - 20000, duration: 17000 };
    trees[`${spawnX + 3},${SURFACE_Y - 1}`] = { grows: 'sugar_cane', seedId: 'sugar_cane_seed', plantedAt: Date.now() - 15000, duration: 12000 };
    fg[SURFACE_Y - 1][spawnX + 2] = T.SIGN;
    signs[`${spawnX + 2},${SURFACE_Y - 1}`] = 'TerraGrow\'a Hoş Geldin! World Lock koy ve dünyayı sahiplen!';
  } else if (name === 'FARM') {
    // Pre-built starter farm platforms!
    for (let x = spawnX - 10; x <= spawnX + 10; x++) {
      fg[SURFACE_Y - 3][x] = T.PLATFORM;
      fg[SURFACE_Y - 6][x] = T.PLATFORM;
    }
    trees[`${spawnX - 4},${SURFACE_Y - 4}`] = { grows: 'laser_grid', seedId: 'laser_grid_seed', plantedAt: Date.now() - 25000, duration: 21000 };
    trees[`${spawnX + 4},${SURFACE_Y - 4}`] = { grows: 'chandelier', seedId: 'chandelier_seed', plantedAt: Date.now() - 26000, duration: 24000 };
  }

  return {
    fg, bg, trees, signs,
    locks: [], // { x, y, type, radius, owner }
    lockOwner: null,
    lockType: null,
    weather: 'sunny',
    spawnX, spawnY
  };
}

function getWorld() { return state.worlds[state.worldName]; }

const DEV_MAX_MODE = false;

function resetClientProfileState() {
  state.gems = 0;
  state.inventory = { fist: 1, wrench: 1 };
  state.ownedClothes = [];
  state.equipped = { head: null, hair: null, face: null, shirt: null, pants: null, back: null, hand: null, feet: null };
  state.skinTone = 'classic';
  state.selectedItem = 'fist';
  state.recentItems = [];
}

function saveGame() {
  // Strictly online: profile & worlds are persisted authoritatively on the server.
}

function loadGame() {
  // Strictly online: do not load stale local inventory/clothes/gems cache on startup.
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  resetClientProfileState();
  return false;
}

function enterWorld(name) {
  const clean = (name || 'START').toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 14) || 'START';
  if (!state.worlds[clean] || (clean === 'WEATHERTEST' && !NET.connected && !state.worlds[clean].isWeatherTestV1) || (clean === 'ITEMTEST' && !NET.connected && !state.worlds[clean].isItemTestV2)) {
    state.worlds[clean] = generateWorld(clean);
    addChat(clean === 'ITEMTEST' ? '🏛️ Offline Item Test dünyası hazır! 6 katta tüm 120 yeni eşya 4\'er karelik bloklar halinde dizildi.' : (clean === 'WEATHERTEST' ? '🌦️ Offline Weather Test dünyası hazır!' : `Yeni dünya oluşturuldu: ${clean}`), 'good');
  } else {
    addChat(`${clean} dünyasına giriş yaptın.`, 'sys');
  }
  state.worldName = clean;
  const w = getWorld();
  if (!w.weather) w.weather = 'sunny';
  if (!w.locks) w.locks = [];
  if (!w.signs) w.signs = {};
  if (!w.gates || typeof w.gates !== 'object') w.gates = {};
  if (state.pickingAdminFor) stopAdminPickMode(false);
  state.gateAnimMap = {};
  state.tileSwayMap = {};
  state.trailBeams = [];
  state.puffAnims = [];
  state.floatingTexts = [];
  state.drops = [];
  state.particles = [];
  state.damageMap = {};
  respawnPlayer(false);
  updateTopHud();
  saveGame();
  if (NET.connected) {
    state.worldLoading = true;
    NET.send({ type: 'join_world', worldName: clean, name: state.player.name, uid: state.playerUid, equipped: state.equipped, skinTone: state.skinTone });
  }
}

function damagePlayer(amount, deathMsg) {
  const p = state.player;
  const now = Date.now();
  if (p.deadUntil && now < p.deadUntil) return false;
  if (amount < p.maxHp && now < (p.invulnUntil || 0)) return false;
  p.hp = Math.max(0, (p.hp ?? p.maxHp) - amount);
  p.lastDamageAt = now;
  p.regenTimer = 0;
  p.invulnUntil = now + 650;
  spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 10);
  if (p.hp <= 0) {
    p.hp = 0;
    if (typeof window._stopTouchPunch === 'function') window._stopTouchPunch();
    p.deathStart = now;
    p.deadUntil = now + 750;
    p.vx = 0; p.vy = 0;
    SFX.death();
    spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#ef4444', 16);
    spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#ffffff', 8);
    spawnFloatingText(p.x + p.w / 2, p.y - 6, '💀 ÖLDÜN!', '#f87171', 11);
    if (deathMsg) {
      showToast(deathMsg);
      addChat(deathMsg, 'sys');
    }
  } else {
    SFX.hurt();
  }
  return true;
}

function respawnPlayer(playSound = true) {
  const w = getWorld();
  if (!w) return;
  state.player.x = w.spawnX * TILE + (TILE - state.player.w) / 2;
  state.player.y = w.spawnY * TILE + (TILE - state.player.h);
  state.player.vx = 0; state.player.vy = 0;
  state.player.hp = state.player.maxHp;
  state.player.deadUntil = 0;
  if (playSound) SFX.place();
}
