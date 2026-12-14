'use strict';

// ============================================================
// 12. RENDERING (WEATHER SKIES, PARALLAX, LOCK AURAS, CLOTHED PLAYER)
// ============================================================
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const wrap = document.getElementById('game-wrap');
  const vv = window.visualViewport;
  const candidatesW = [window.innerWidth, document.documentElement.clientWidth, vv ? vv.width : 0].filter(v => v && v > 0);
  const candidatesH = [window.innerHeight, document.documentElement.clientHeight, vv ? vv.height : 0].filter(v => v && v > 0);
  const visW = Math.max(320, Math.floor(Math.min(...candidatesW)));
  const visH = Math.max(200, Math.floor(Math.min(...candidatesH)));
  if (wrap) {
    wrap.style.width = visW + 'px';
    wrap.style.height = visH + 'px';
  }
  canvas.width = visW;
  canvas.height = visH;
  ctx.imageSmoothingEnabled = false;
}


// ============================================================
// 12B. TERRAGROW 1:1 FLOWING WEATHER ENGINE (DOĞA / GECE ATEŞBÖCEKLERİ / SONBAHAR)
// ============================================================
const TG_WEATHER = (() => {
  const RAW = window.__TG_DATA.RAW;
  const THEMES = {
    nature: {
      wfColors: ['#529fbe', '#69b8d4', '#86d2e1', '#b5eaf0', '#dff9fc', '#ffffff'],
      mistCore: 'rgba(244, 254, 255, ',
      mistEdge: 'rgba(208, 248, 252, ',
      beamTop: 'rgba(255, 252, 212, ',
      beamMid: 'rgba(255, 248, 192, ',
      ribbon: 'rgba(235, 255, 228, ',
      moteGlow: 'rgba(255, 242, 145, ',
      moteCore: 'rgba(255, 252, 205, ',
      valleyMist: 'rgba(205, 252, 232, ',
      bgFallback: ['#1472c8', '#5cd6c8', '#9cf0b8'],
      hasStars: false,
    },
    night: {
      wfColors: ['#2c6b8e', '#4592b5', '#6bc0d8', '#a5e5f2', '#d9f8ff', '#ffffff'],
      mistCore: 'rgba(180, 240, 255, ',
      mistEdge: 'rgba(110, 200, 235, ',
      beamTop: 'rgba(205, 232, 255, ',
      beamMid: 'rgba(175, 218, 255, ',
      ribbon: 'rgba(220, 248, 205, ',
      moteGlow: 'rgba(255, 224, 96, ',
      moteCore: 'rgba(255, 250, 178, ',
      valleyMist: 'rgba(95, 190, 210, ',
      bgFallback: ['#0b1630', '#18375e', '#266573'],
      hasStars: true,
    },
    autumn: {
      wfColors: ['#4d96b0', '#69b1c6', '#8cd0dc', '#c2ebf0', '#eefbfc', '#ffffff'],
      mistCore: 'rgba(255, 248, 228, ',
      mistEdge: 'rgba(248, 225, 185, ',
      beamTop: 'rgba(255, 236, 175, ',
      beamMid: 'rgba(255, 212, 140, ',
      ribbon: 'rgba(255, 238, 198, ',
      moteGlow: 'rgba(255, 214, 110, ',
      moteCore: 'rgba(255, 248, 202, ',
      valleyMist: 'rgba(255, 226, 175, ',
      bgFallback: ['#7486b0', '#e39a6d', '#f7cb7c'],
      hasStars: false,
    },
  };

  const LOADED = {};
  for (const k of Object.keys(RAW)) {
    LOADED[k] = {
      bg: Object.assign(new Image(), { src: RAW[k].bg }),
      clouds: RAW[k].clouds.map((src) => Object.assign(new Image(), { src })),
      leaves: RAW[k].leaves.map((src) => Object.assign(new Image(), { src })),
    };
  }

  const WINTER_RAW = {"bg": "/assets/weather-643e8cbf0b40.jpg", "flakes": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACYAAAAmCAYAAACoPemuAAABM0lEQVR42u2YwQrCMAyG/8lAwYEn7x71sifQZ/EhBoJPIAx8Kn0CL3r07kmYoGMQLwZGWF3rKqyluWVJO/Lva8gKWLJDQdmhoMzWfgP01OKuG+TX6gQAyzHmH38NAJtZnHqpmDWmiKgkotIWc+4wxlWukmj/jalVEqUAcH7SrR5nfzGKpvV8FXOq97nHWH6tTlxtk52fdKurJRmTcdP9e6tY1JbQxgzH50NMAODywl0nn+P+dH6ulCtTKcc+86WrVNtpdYcx3T72K2PO97G4raPrnkY29nXXq+L9ZYy/8XKMXVMCMyOVUT3vuu74wNaNU2nKgIoxqYx/jIU+9q95TM5XMi7nMdP1YR7zdh4LM7/N/8rUZLI1/a9k358+Fu4ubN+PMRPyZMlJONyP6TLX1Xqr2Bvh8rRZQwrW7gAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAiCAYAAAA6RwvCAAABGElEQVR42u1YMQ7CMAy8QAUMSEzMMJaFH/AEXlOVRxTxqv6gCx3LzITUAVBRWDCKDCEpZXBRvblWXPlydi4BGlpa6igtddQ0Tw9CTH27cH/WRwAIh5gAQH7BCQAWIzVtNSJB3QVJUWVm5Vrrq+lTfDMPlv/FEeqE1VjtfsERVz65iPBKt4dbbu455wBxRCk1eBcnP571w0/Iye0aG/sJKYqTz5Hk8Wfljm6SyxHXHOAc4ubqHlt+eYjwPbVxhCNBCNi++3JOTtfQxKOKaC5QRfHDr2u++ej/HUfEcqSbI956xPessekRF+fao1lfOMA0qq9m5T7pkTU/lTvNKl2z1rakqDLad+KINs4PHu/uvq2/+za2v3sfuQPM6imgvfEdAAAAAABJRU5ErkJggg==", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeCAYAAAA7MK6iAAAA4UlEQVR42u2WMQ7CMAxFf6ASDEhMzDCWhRtwKgSHKOJU3KBLO5a5ExJDWxWZyYsVE+hSI+LNsR3p5zlxgIGWVX2eVX0+tH4C61Y0VBcN1ewTUUdEnRY3q9jJheuDDgCwX7iLphwA0hmWAFC2uAPAdu5WvnxtP3uMZddKXzIO5dtlrDFlhiHGMt+c4kRTxnw0pWzsa/WnTbLzxe0wDjFlY7baeoj5eIqZxXE9Tb9RJLv60xM5355lZPwb9zikVKu3d4//5632zeN3zHgWa3H5Vsc/V/xXj9/V0iRDnjJa3KziF+nXDbkIp2PNAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABoAAAAaCAYAAACpSkzOAAAA1klEQVR42u2WMQ6CQBBF3wpROyprLLHxdnoIPI43oYESK02o7JRAxmoSMhEC0QAFvxuWIfP2zw4LA5W+pEhfUgzNWzEXxXmVxHmVaCwipYiUbeuTE7lvBADnvX+03gBEGwKA7M0T4LB1uz75oxH59oFWogRa8fVR3wGi0AuasSW2hNN51Ncbq75eTdd1dq+bZ6ZJYAmdc+sur8brujYP7DyzJDa239Gd0PcWj36fDNr3thJLYEl0XaX58zlHbV5phafQiwAutzrrmo3L/2i5M/xPs7/XfQC1OsnyVvMyQgAAAABJRU5ErkJggg=="]};
  const WINTER_BG = Object.assign(new Image(), { src: WINTER_RAW.bg });
  const WINTER_FLAKES = WINTER_RAW.flakes.map((src) => Object.assign(new Image(), { src }));
  const WINTER_CRYSTALS = [
    { x: 0.240, y: 0.645, r: 0.052, phase: 0.2 },
    { x: 0.692, y: 0.668, r: 0.048, phase: 1.6 },
    { x: 0.088, y: 0.790, r: 0.038, phase: 2.9 },
    { x: 0.925, y: 0.790, r: 0.040, phase: 4.1 },
    { x: 0.336, y: 0.960, r: 0.036, phase: 5.2 },
    { x: 0.880, y: 0.962, r: 0.036, phase: 0.9 },
  ];
  const winterSnowflakes = Array.from({ length: 46 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: 0.010 + Math.random() * 0.019,
    vy: 0.022 + Math.random() * 0.030,
    amp: 0.009 + Math.random() * 0.017,
    freq: 0.85 + Math.random() * 1.35,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    rotSpd: (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.68),
    scale: 0.48 + Math.random() * 0.36,
    alpha: 0.52 + Math.random() * 0.36,
    twinkleSpd: 1.4 + Math.random() * 2.0,
    spriteIdx: i % 4,
  }));
  const winterFrostMotes = Array.from({ length: 38 }, () => ({
    x: Math.random(),
    y: 0.14 + Math.random() * 0.82,
    vx: 0.006 + Math.random() * 0.012,
    vy: -0.007 - Math.random() * 0.009,
    phase: Math.random() * Math.PI * 2,
    twinkle: 1.9 + Math.random() * 2.8,
    size: Math.random() > 0.65 ? 3 : 2,
  }));
  const winterPondGlints = Array.from({ length: 30 }, () => ({
    nx: 0.13 + Math.random() * 0.74,
    ny: 0.742 + Math.random() * 0.135,
    len: 0.014 + Math.random() * 0.032,
    phase: Math.random() * Math.PI * 2,
    spd: 1.2 + Math.random() * 2.1,
    kind: Math.random() > 0.52 ? 'aurora' : (Math.random() > 0.4 ? 'moon' : 'violet'),
  }));

  const SAKURA_RAW = {"bg": "/assets/weather-a84b9abcf1b7.jpg", "clouds": ["/assets/weather-d7e0d9b62727.png", "/assets/weather-a412359826b1.png"], "petals": ["data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAcCAYAAAAJKR1YAAABBElEQVR42mNkIBL8v/niEzZxRnUJPnLU4QJMDIMMMBIdInJMbFgVPvr3C6s8TBwGzj/5xcDAwMAYYSIytEMIHjKEfEwsgIYMHBjKsOFLU4MuhFhwhgyuEIH5GOpTgiECBZ8v3IOIQ2mYfeghNXhDiOS0QEicADhVNuvF0EpDsLjEKH9wpYn5h74g83kNlNio4aAhlIYI5RYouH79xhcGBgYGTQYGHmwhhUu9+cY6taEZQvC0tOLMG2paRChkhl4agtXK5IYULO0QGzJDt6QmNaTIDZmh12LE2ZKEhhR6+UJqbhq+IQQDnypWPaNmyAzaEKIYnPRvunXSv+kWtcwbfiE07AEAo9uWLv3Et9oAAAAASUVORK5CYII=", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACQAAAAYCAYAAACSuF9OAAAAyUlEQVR42mNkoBL4//3VD6wSj/79QuYyqkvw4TOHiWGQAUaSQ+Lmi08oAnJMbPhCBAOcf/KLgYGBgTHCRGR4hBDOECEyJNDB5wv3UMT5OsKkBnUIsZAcIjAaRwjgCgl0cP36jS9DIg2xkJxWiEwbsBDQ1NTgIcVBgzeXYYQQiWmEUIigpxnzjXVqQ7Mc+r/izBt6hsjQLalhIUVsyJAbIkO/LvtUseoZNdPI8Ash9JCiVcgM2hAiGZz0b7p10r/pFq3MH/ohNOIAACDYi1cdNDFMAAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACIAAAAiCAYAAAA6RwvCAAABcUlEQVR42mNkIBH8v/niEzKfUV2CD584sYCJYZAARpJDQo6JDUXi0b9f+MSJDZmhEyIYIQELAVzg/BNUeUMZNmJCZvCFCKFUD5dH9zEa+HzhHoo8X0eYFDG5bvCECKHcgBEyK868wRcC16/f+MLAwMBgvrFOjZRcN2hChAVDBC1XwEMALfWjhwx6SGCkKXjakmHAFjKDONfgyBXoaYHXQAniI4ttPAwMDAyn8hkeMTAwMGhqavCgyOMwhzfRjmdw5hqMkpTIXGE2kUEOm4HoIYOhL9JLiIGBgYExwkRkUKYRjFwDcyl6yBAC5IbE4K990esCXLno1PJt75DTCixEYD7HANByCFddNojLEVwtMBwhhLN8wRUiaO2aQVeOsOCUIRASpILP8w99wVaiDt5yBKN/giME0MuBk/5Nt7C2P3CUQ7jaroO4ZEVrb6DnCnSAHhLouQlXi23ohAh6WvhUseoZss+IBcSGxKALkVEwCggBAKUH6Ibrlhq8AAAAAElFTkSuQmCC", "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAWCAYAAAChWZ5EAAAA1ElEQVR42mNkIBH8//7qB4rAo3+/kLmM6hJ8pJjHxDDAgJGgj2+++MTAwMDAIMfEhs/ncHD+yS8GBgYGxggTkaEZAnAfwwDM5wR8jA4+X7j3i4GBgYGvI0xqaIQARlyj+5iAT3GB69dvfGFgYGAw31inNkRCgEQfw3yoqanBgy8EYAA9JAY8BFjQS7D/K868oYbBhHw++EtC9JAgNu6J9fngSwMYQQMty4lNE4Ty+9ALAfSQ+FSx6hk2eUJl/aAPAZLBSf+mWyf9m25Ry7yhFwLDDgAAbxlvaZvZBHQAAAAASUVORK5CYII="]};
  const SAKURA_BG = Object.assign(new Image(), { src: SAKURA_RAW.bg });
  const SAKURA_CLOUDS = SAKURA_RAW.clouds.map((src) => Object.assign(new Image(), { src }));
  const SAKURA_PETALS_IMG = SAKURA_RAW.petals.map((src) => Object.assign(new Image(), { src }));
  const SAKURA_WF_GRID_W = 600;
  const SAKURA_WF_GRID_H = 338;
  const SAKURA_WATERFALLS = window.__TG_DATA.SAKURA_WATERFALLS;
  const SAKURA_LANTERNS = [
    { x: 0.218, y: 0.352, r: 0.032, phase: 0.5 },
    { x: 0.880, y: 0.562, r: 0.036, phase: 2.4 },
  ];
  const sakuraRiverRipples = Array.from({ length: 18 }, () => ({
    x: 0.135 + Math.random() * 0.215,
    y: 0.618 + Math.random() * 0.088,
    len: 0.012 + Math.random() * 0.022,
    phase: Math.random() * Math.PI * 2,
    spd: 1.5 + Math.random() * 2.0,
  }));
  const sakuraPetals = Array.from({ length: 42 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: 0.022 + Math.random() * 0.030,
    vy: 0.010 + Math.random() * 0.016,
    amp: 0.014 + Math.random() * 0.022,
    freq: 1.0 + Math.random() * 1.4,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    rotSpd: (Math.random() > 0.5 ? 1 : -1) * (0.7 + Math.random() * 1.4),
    flipSpd: 1.5 + Math.random() * 2.0,
    scale: 0.34 + Math.random() * 0.22,
    alpha: 0.58 + Math.random() * 0.30,
    spriteIdx: i % 4,
  }));
  const sakuraMotes = Array.from({ length: 44 }, () => ({
    x: Math.random(),
    y: 0.10 + Math.random() * 0.84,
    vx: 0.010 + Math.random() * 0.016,
    vy: -0.006 + Math.random() * 0.012,
    phase: Math.random() * Math.PI * 2,
    twinkle: 1.8 + Math.random() * 2.8,
    size: Math.random() > 0.65 ? 3 : 2,
    isPink: Math.random() > 0.55,
  }));
  const sakuraWindStreams = Array.from({ length: 6 }, (_, i) => ({
    x: Math.random(),
    y: 0.28 + (i % 3) * 0.20 + Math.random() * 0.06,
    len: 0.13 + Math.random() * 0.11,
    speed: 0.052 + Math.random() * 0.034,
    phase: Math.random() * Math.PI * 2,
  }));
  const sakuraCloudWisps = Array.from({ length: 6 }, (_, i) => ({
    x: (i / 6) + Math.random() * 0.08,
    y: 0.04 + (i % 3) * 0.065 + Math.random() * 0.02,
    scale: 0.30 + (i % 3) * 0.10 + Math.random() * 0.06,
    speed: 0.010 + Math.random() * 0.010,
    alpha: 0.34 + Math.random() * 0.20,
    spriteIdx: i % 2,
  }));

  const WIND_SPEED = 0.55; // Exact "Hafif" continuous flow
  const WATERFALLS = [
    { x: 0.1655, y: 0.468, w: 0.0085, h: 0.118, mistY: 0.598, speed: 0.52, phase: 0.2 },
    { x: 0.3525, y: 0.318, w: 0.0078, h: 0.105, mistY: 0.435, speed: 0.46, phase: 1.5 },
    { x: 0.3185, y: 0.642, w: 0.0145, h: 0.138, mistY: 0.792, speed: 0.62, phase: 2.4 },
    { x: 0.5890, y: 0.348, w: 0.0102, h: 0.108, mistY: 0.468, speed: 0.48, phase: 3.3 },
    { x: 0.6515, y: 0.594, w: 0.0155, h: 0.160, mistY: 0.768, speed: 0.66, phase: 4.1 },
    { x: 0.8955, y: 0.434, w: 0.0095, h: 0.114, mistY: 0.562, speed: 0.54, phase: 5.2 },
  ];

  const floatingLeaves = Array.from({ length: 18 }, (_, i) => ({
    x: Math.random(),
    y: 0.14 + Math.random() * 0.68,
    vx: 0.024 + Math.random() * 0.032,
    vy: 0.004 + Math.random() * 0.010,
    amp: 0.016 + Math.random() * 0.024,
    freq: 1.1 + Math.random() * 1.5,
    phase: Math.random() * Math.PI * 2,
    rot: Math.random() * Math.PI * 2,
    rotSpd: (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random() * 1.6),
    flipSpd: 1.6 + Math.random() * 2.0,
    scale: 0.55 + Math.random() * 0.45,
    alpha: 0.44 + Math.random() * 0.28,
    spriteIdx: i % 3,
  }));

  const motes = Array.from({ length: 64 }, () => ({
    x: Math.random(),
    y: 0.08 + Math.random() * 0.86,
    vx: 0.010 + Math.random() * 0.020,
    vy: -0.009 + Math.random() * 0.016,
    phase: Math.random() * Math.PI * 2,
    twinkle: 1.8 + Math.random() * 3.0,
    size: Math.random() > 0.60 ? 4 : 3,
  }));

  const stars = Array.from({ length: 55 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.34,
    phase: Math.random() * Math.PI * 2,
    spd: 1.6 + Math.random() * 2.8,
    size: Math.random() > 0.78 ? 3 : 2,
  }));

  const windStreams = Array.from({ length: 6 }, (_, i) => ({
    x: Math.random(),
    y: 0.34 + (i % 3) * 0.14 + Math.random() * 0.06,
    len: 0.12 + Math.random() * 0.10,
    speed: 0.055 + Math.random() * 0.035,
    phase: Math.random() * Math.PI * 2,
  }));

  const cloudWisps = Array.from({ length: 8 }, (_, i) => ({
    x: (i / 8) + Math.random() * 0.08,
    y: 0.06 + (i % 4) * 0.075 + Math.random() * 0.03,
    scale: 0.34 + (i % 3) * 0.12 + Math.random() * 0.08,
    speed: 0.011 + Math.random() * 0.012,
    alpha: 0.36 + Math.random() * 0.22,
    spriteIdx: i % 2,
  }));

  let lastNow = 0;
  let simTime = 0;
  let scrollX = 0;

  function drawWaterfallOverlay(tileX, tileW, tileH, mirrored, t, cfg) {
    const apx = Math.max(2, Math.round(tileW / 470));
    const [C_EDGE_DARK, C_EDGE_MID, C_BODY_AQUA, C_BODY_CYAN, C_FOAM_LIGHT, C_FOAM_WHITE] = cfg.wfColors;

    for (const wf of WATERFALLS) {
      const normX = mirrored ? (1 - wf.x - wf.w) : wf.x;
      const dx = Math.round(tileX + normX * tileW);
      const dy = Math.round(wf.y * tileH);
      const dw = Math.max(apx * 4, Math.round(wf.w * tileW));
      const dh = Math.round(wf.h * tileH);

      const cols = Math.max(4, Math.round(dw / apx));
      const rows = Math.max(10, Math.round(dh / apx));
      const speedBase = wf.speed * (0.85 + 0.35 * WIND_SPEED);

      for (let c = 0; c < cols; c++) {
        const isLeftEdge = (c === 0);
        const isRightEdge = (c === cols - 1);
        const isInnerEdge = (c === 1 || c === cols - 2);
        const distCenter = Math.abs((c + 0.5) / cols - 0.5) * 2;
        const colSpeed = (18 + (1 - distCenter) * 11) * speedBase;
        const colFlow = t * colSpeed + wf.phase * 7.3 + c * 3.17;
        const pxX = dx + c * apx;

        for (let r = 0; r < rows; r++) {
          const fracY = r / rows;
          let rowAlpha = 1.0;
          if (fracY > 0.80) rowAlpha = Math.max(0.08, 1.0 - (fracY - 0.80) / 0.22);
          const py = dy + r * apx;
          const wavePos = r - colFlow;
          const v = Math.sin(wavePos * 0.72 + c * 1.9) * 0.48
                  + Math.sin(wavePos * 1.45 - c * 2.7 + wf.phase) * 0.32
                  + Math.cos(wavePos * 0.38 + c * 0.8) * 0.20;

          let color;
          if (r === 0) {
            color = (isLeftEdge || isRightEdge) ? C_EDGE_MID : (v > -0.15 ? C_FOAM_WHITE : C_FOAM_LIGHT);
          } else if (r === 1 && !isLeftEdge && !isRightEdge) {
            color = v > 0.05 ? C_FOAM_LIGHT : C_BODY_CYAN;
          } else if (isLeftEdge || isRightEdge) {
            color = v > 0.42 ? C_EDGE_MID : C_EDGE_DARK;
          } else if (isInnerEdge) {
            if (v > 0.56) color = C_FOAM_WHITE;
            else if (v > 0.22) color = C_FOAM_LIGHT;
            else if (v > -0.25) color = C_BODY_CYAN;
            else color = C_BODY_AQUA;
          } else {
            if (v > 0.44) color = C_FOAM_WHITE;
            else if (v > 0.14) color = C_FOAM_LIGHT;
            else if (v > -0.28) color = C_BODY_CYAN;
            else color = C_BODY_AQUA;
          }
          ctx.globalAlpha = rowAlpha;
          ctx.fillStyle = color;
          ctx.fillRect(pxX, py, apx, apx);
        }
      }
      ctx.globalAlpha = 1.0;

      const mx = dx + (cols * apx) * 0.5;
      const my = Math.round(wf.mistY * tileH);
      const mistR = dw * 2.25;
      const mistPulse = 0.78 + 0.22 * Math.sin(t * 3.4 + wf.phase);
      const rad = ctx.createRadialGradient(mx, my, apx, mx, my, mistR);
      rad.addColorStop(0, cfg.mistCore + (0.48 * mistPulse).toFixed(3) + ')');
      rad.addColorStop(0.50, cfg.mistEdge + (0.24 * mistPulse).toFixed(3) + ')');
      rad.addColorStop(1, cfg.mistEdge + '0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(mx, my, mistR, 0, Math.PI * 2);
      ctx.fill();

      const dropCount = 9;
      for (let k = 0; k < dropCount; k++) {
        const life = ((t * (1.15 + (k % 3) * 0.26) + wf.phase + k * 0.31) % 1);
        const side = (k % 2 === 0 ? -1 : 1) * (0.55 + (k % 4) * 0.36);
        const px = Math.round(mx + side * dw * (0.38 + life * 1.45));
        const py = Math.round(my - Math.sin(life * Math.PI) * apx * 6.0 + life * apx * 3.2);
        const alpha = Math.sin(life * Math.PI) * 0.94;
        ctx.fillStyle = (k % 3 === 0)
          ? `rgba(255, 255, 255, ${alpha.toFixed(3)})`
          : cfg.mistCore + (alpha * 0.88).toFixed(3) + ')';
        ctx.fillRect(px, py, apx, apx);
      }
    }
  }

  function drawBeams(tileX, tileW, tileH, mirrored, t, cfg) {
    ctx.save();
    const beams = [
      { x0: 0.15, x1: 0.21, x2: 0.39, x3: 0.31, phase: 0.0, alpha: 0.12 },
      { x0: 0.23, x1: 0.30, x2: 0.49, x3: 0.41, phase: 1.5, alpha: 0.14 },
      { x0: 0.31, x1: 0.37, x2: 0.58, x3: 0.51, phase: 2.9, alpha: 0.10 },
    ];
    for (const b of beams) {
      const pulse = 0.55 + 0.45 * Math.sin(t * 1.15 + b.phase);
      const mapX = (nx) => tileX + (mirrored ? (1 - nx) : nx) * tileW;
      const ax = mapX(b.x0), bx = mapX(b.x1), cx = mapX(b.x2), dx = mapX(b.x3);
      const grad = ctx.createLinearGradient(ax, 0, cx, tileH * 0.68);
      grad.addColorStop(0, cfg.beamTop + (b.alpha * pulse).toFixed(3) + ')');
      grad.addColorStop(0.6, cfg.beamMid + (b.alpha * 0.48 * pulse).toFixed(3) + ')');
      grad.addColorStop(1, cfg.beamMid + '0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ax, 0); ctx.lineTo(bx, 0); ctx.lineTo(cx, tileH * 0.68); ctx.lineTo(dx, tileH * 0.68);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWinterCrystal(W, H, dt, t) {
    const fg = ctx.createLinearGradient(0, 0, 0, H);
    fg.addColorStop(0, '#0a1228');
    fg.addColorStop(0.55, '#192a54');
    fg.addColorStop(1, '#26446e');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);

    const imgAspect = 16 / 9;
    const viewAspect = W / Math.max(1, H);
    let tileW, tileH, offsetX, offsetY;
    if (viewAspect >= imgAspect) {
      tileW = W;
      tileH = Math.round(W / imgAspect);
      offsetX = 0;
      offsetY = Math.round((H - tileH) * 0.5);
    } else {
      tileH = H;
      tileW = Math.round(H * imgAspect);
      offsetX = Math.round((W - tileW) * 0.5);
      offsetY = 0;
    }

    // Sürekli akış kapalı: sabit, ortalanmış ay ışıklı donmuş çam ormanı
    if (WINTER_BG.complete && WINTER_BG.naturalWidth > 0) {
      ctx.drawImage(WINTER_BG, offsetX, offsetY, tileW, tileH);
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);

    // Ayın etrafındaki kuzey ışığı perdeleri & yumuşak hüzmeler
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const curtains = [
      {
        x0: 0.00, x1: 0.245, cols: 26, phase: 0.3, speed: 1.05,
        baseY: (f) => 0.17 + Math.sin(f * Math.PI * 1.15) * 0.075 + f * 0.055,
        height: (f) => 0.16 + Math.sin(f * Math.PI) * 0.08,
        intensity: 0.28,
      },
      {
        x0: 0.415, x1: 0.87, cols: 38, phase: 2.1, speed: 0.92,
        baseY: (f) => 0.31 - f * 0.15 + Math.sin(f * Math.PI * 2.1) * 0.045,
        height: (f) => 0.19 + Math.sin(f * Math.PI) * 0.10,
        intensity: 0.32,
      },
      {
        x0: 0.48, x1: 0.94, cols: 24, phase: 4.0, speed: 0.75,
        baseY: (f) => 0.25 - f * 0.08 + Math.cos(f * Math.PI * 1.8) * 0.035,
        height: (f) => 0.15 + Math.sin(f * Math.PI) * 0.07,
        intensity: 0.20,
      },
    ];
    for (const c of curtains) {
      const spanW = (c.x1 - c.x0) * tileW;
      const colW = Math.max(5, Math.ceil((spanW / c.cols) * 1.55));
      for (let i = 0; i < c.cols; i++) {
        const f = i / (c.cols - 1);
        const edgeFade = Math.sin(f * Math.PI);
        const wave1 = Math.sin(t * c.speed * 1.35 - f * 7.2 + c.phase);
        const wave2 = Math.sin(t * c.speed * 2.15 + f * 12.5 - c.phase * 1.4);
        const shimmer = Math.max(0, 0.42 + 0.38 * wave1 + 0.20 * wave2);
        const alpha = c.intensity * edgeFade * shimmer;
        if (alpha < 0.012) continue;

        const swayX = Math.sin(t * 0.7 + f * 4.5 + c.phase) * 0.008;
        const nx = c.x0 + f * (c.x1 - c.x0) + swayX;
        const px = Math.round(nx * tileW);
        const botY = Math.round((c.baseY(f) + Math.sin(t * 0.95 + f * 6.0 + c.phase) * 0.016) * tileH);
        const hPx = Math.round((c.height(f) * (0.85 + 0.25 * wave1)) * tileH);
        const topY = Math.max(0, botY - hPx);

        const grad = ctx.createLinearGradient(px, topY, px, botY);
        grad.addColorStop(0.00, 'rgba(165, 92, 255, 0)');
        grad.addColorStop(0.28, `rgba(178, 102, 255, ${(alpha * 0.62).toFixed(3)})`);
        grad.addColorStop(0.68, `rgba(72, 245, 190, ${(alpha * 0.92).toFixed(3)})`);
        grad.addColorStop(0.90, `rgba(145, 255, 230, ${(alpha * 0.72).toFixed(3)})`);
        grad.addColorStop(1.00, 'rgba(90, 245, 200, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(px - Math.floor(colW * 0.5), topY, colW, Math.max(2, botY - topY));
      }
    }

    const moonX = 0.337 * tileW;
    const moonY = 0.228 * tileH;
    const moonPulse = 0.74 + 0.26 * Math.sin(t * 1.25);
    const haloR = tileW * 0.165;
    const mGrad = ctx.createRadialGradient(moonX, moonY, haloR * 0.36, moonX, moonY, haloR);
    mGrad.addColorStop(0.0, `rgba(215, 252, 255, ${(0.22 * moonPulse).toFixed(3)})`);
    mGrad.addColorStop(0.45, `rgba(105, 238, 222, ${(0.13 * moonPulse).toFixed(3)})`);
    mGrad.addColorStop(0.75, `rgba(150, 118, 255, ${(0.07 * moonPulse).toFixed(3)})`);
    mGrad.addColorStop(1.0, 'rgba(100, 180, 245, 0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(moonX, moonY, haloR, 0, Math.PI * 2);
    ctx.fill();

    const rayCount = 7;
    for (let r = 0; r < rayCount; r++) {
      const baseAngle = -Math.PI * 0.85 + (r / (rayCount - 1)) * Math.PI * 1.15;
      const angle = baseAngle + Math.sin(t * 0.55 + r * 1.3) * 0.07;
      const rayLen = tileW * (0.14 + 0.04 * Math.sin(t * 1.1 + r * 2.1));
      const rayPulse = 0.45 + 0.55 * Math.sin(t * 1.35 + r * 1.7);
      const x1 = moonX + Math.cos(angle) * (tileW * 0.068);
      const y1 = moonY + Math.sin(angle) * (tileW * 0.068);
      const x2 = moonX + Math.cos(angle) * rayLen;
      const y2 = moonY + Math.sin(angle) * rayLen;
      const perpX = -Math.sin(angle) * (tileW * 0.018);
      const perpY = Math.cos(angle) * (tileW * 0.018);
      const rGrad = ctx.createLinearGradient(x1, y1, x2, y2);
      const isTeal = (r % 2 === 0);
      rGrad.addColorStop(0, isTeal
        ? `rgba(115, 252, 225, ${(0.12 * rayPulse).toFixed(3)})`
        : `rgba(175, 130, 255, ${(0.10 * rayPulse).toFixed(3)})`);
      rGrad.addColorStop(1, 'rgba(115, 252, 225, 0)');
      ctx.fillStyle = rGrad;
      ctx.beginPath();
      ctx.moveTo(x1 - perpX * 0.45, y1 - perpY * 0.45);
      ctx.lineTo(x1 + perpX * 0.45, y1 + perpY * 0.45);
      ctx.lineTo(x2 + perpX * 1.6, y2 + perpY * 1.6);
      ctx.lineTo(x2 - perpX * 1.6, y2 - perpY * 1.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Donmuş gölet buz & aurora parıltı yansımaları
    const apx = Math.max(2, Math.round(tileW / 470));
    for (const g of winterPondGlints) {
      const gx = Math.round(g.nx * tileW);
      const gy = Math.round(g.ny * tileH);
      const gw = Math.max(apx * 3, Math.round(g.len * tileW));
      const wave = Math.sin(t * g.spd + g.phase);
      if (wave <= 0.08) continue;
      const a = (wave - 0.08) * 0.44;
      if (g.kind === 'aurora') ctx.fillStyle = `rgba(105, 255, 215, ${(a * 0.72).toFixed(3)})`;
      else if (g.kind === 'violet') ctx.fillStyle = `rgba(182, 138, 255, ${(a * 0.55).toFixed(3)})`;
      else ctx.fillStyle = `rgba(225, 250, 255, ${a.toFixed(3)})`;
      ctx.fillRect(gx, gy, gw, apx);
    }

    // Parlayan 6 buz kristali kümesi
    for (const cr of WINTER_CRYSTALS) {
      const cx = cr.x * tileW;
      const cy = cr.y * tileH;
      const r = cr.r * tileW;
      const pulse = 0.55 + 0.45 * Math.sin(t * 2.1 + cr.phase);
      const grad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
      grad.addColorStop(0, `rgba(190, 252, 255, ${(0.34 * pulse).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(75, 220, 255, ${(0.18 * pulse).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(50, 185, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Parıldayan gece yıldızları
    for (const st of stars) {
      const tw = 0.22 + 0.78 * Math.abs(Math.sin(t * st.spd + st.phase));
      ctx.fillStyle = `rgba(220, 245, 255, ${(tw * 0.85).toFixed(3)})`;
      ctx.fillRect(Math.round(st.x * W), Math.round(st.y * H), st.size, st.size);
    }

    // Yükselen ince buz kristali parıltıları
    for (const m of winterFrostMotes) {
      m.x += m.vx * WIND_SPEED * dt;
      m.y += (m.vy * 0.7 + Math.sin(t * 1.4 + m.phase) * 0.004) * dt;
      if (m.x > 1.04) m.x = -0.04;
      if (m.y < 0.06) m.y = 0.94;
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * m.twinkle + m.phase));
      const mx = Math.round(m.x * W);
      const my = Math.round(m.y * H);
      ctx.fillStyle = `rgba(125, 232, 255, ${(tw * 0.34).toFixed(3)})`;
      ctx.fillRect(mx - 1, my - 1, m.size + 2, m.size + 2);
      ctx.fillStyle = `rgba(242, 253, 255, ${(tw * 0.92).toFixed(3)})`;
      ctx.fillRect(mx, my, m.size, m.size);
    }

    // Hafif (0.55) hızda detaylı, kristal 16-bit kar taneleri
    for (const sf of winterSnowflakes) {
      sf.x += sf.vx * WIND_SPEED * dt;
      sf.y += sf.vy * (0.72 + 0.35 * WIND_SPEED) * dt;
      sf.rot += sf.rotSpd * (0.65 + 0.35 * WIND_SPEED) * dt;
      if (sf.x > 1.06) sf.x = -0.06;
      if (sf.y > 1.06) { sf.y = -0.06; sf.x = Math.random(); }

      const img = WINTER_FLAKES[sf.spriteIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        const sx = (sf.x + Math.sin(t * sf.freq + sf.phase) * sf.amp) * W;
        const sy = sf.y * H;
        const drawW = Math.max(12, Math.round(img.naturalWidth * sf.scale));
        const drawH = Math.max(12, Math.round(img.naturalHeight * sf.scale));
        const shimmer = 0.80 + 0.20 * Math.sin(t * sf.twinkleSpd + sf.phase);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(sx), Math.round(sy));
        ctx.rotate(sf.rot);
        ctx.globalAlpha = sf.alpha * shimmer;
        ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }
    }

    const mistGrad = ctx.createLinearGradient(0, H * 0.76, 0, H);
    mistGrad.addColorStop(0, 'rgba(130, 210, 242, 0)');
    mistGrad.addColorStop(1, 'rgba(130, 210, 242, 0.14)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, H * 0.76, W, H * 0.24);
  }

  function drawSakura(W, H, dt, t) {
    const fg = ctx.createLinearGradient(0, 0, 0, H);
    fg.addColorStop(0, '#c8809a');
    fg.addColorStop(0.55, '#eda58c');
    fg.addColorStop(1, '#f4c59e');
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);

    const imgAspect = 16 / 9;
    const viewAspect = W / Math.max(1, H);
    let tileW, tileH, offsetX, offsetY;
    if (viewAspect >= imgAspect) {
      tileW = W;
      tileH = Math.round(W / imgAspect);
      offsetX = 0;
      offsetY = Math.round((H - tileH) * 0.5);
    } else {
      tileH = H;
      tileW = Math.round(H * imgAspect);
      offsetX = Math.round((W - tileW) * 0.5);
      offsetY = 0;
    }

    // Sürekli akış kapalı: sabit, ortalanmış gün batımı altın sakura sahnesi
    if (SAKURA_BG.complete && SAKURA_BG.naturalWidth > 0) {
      ctx.drawImage(SAKURA_BG, offsetX, offsetY, tileW, tileH);
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);

    // Altın güneş korona & radyal gün batımı ışınları
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sunX = 0.735 * tileW;
    const sunY = 0.382 * tileH;
    const sunPulse = 0.75 + 0.25 * Math.sin(t * 1.15);
    const coronaR = tileW * 0.16;
    const cGrad = ctx.createRadialGradient(sunX, sunY, coronaR * 0.15, sunX, sunY, coronaR);
    cGrad.addColorStop(0.0, `rgba(255, 250, 215, ${(0.26 * sunPulse).toFixed(3)})`);
    cGrad.addColorStop(0.45, `rgba(255, 212, 148, ${(0.14 * sunPulse).toFixed(3)})`);
    cGrad.addColorStop(1.0, 'rgba(255, 175, 130, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, coronaR, 0, Math.PI * 2);
    ctx.fill();

    const angles = [-2.35, -1.95, -1.55, -1.15, -0.70, 2.45, 2.75];
    for (let i = 0; i < angles.length; i++) {
      const ang = angles[i] + Math.sin(t * 0.45 + i * 1.4) * 0.025;
      const pulse = 0.45 + 0.55 * Math.sin(t * 1.05 + i * 1.6);
      const len = tileW * (0.42 + (i % 2) * 0.12);
      const x1 = sunX + Math.cos(ang) * (tileW * 0.03);
      const y1 = sunY + Math.sin(ang) * (tileW * 0.03);
      const x2 = sunX + Math.cos(ang) * len;
      const y2 = sunY + Math.sin(ang) * len;
      const px = -Math.sin(ang) * (tileW * 0.022);
      const py = Math.cos(ang) * (tileW * 0.022);
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0.0, `rgba(255, 238, 178, ${(0.13 * pulse).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(255, 200, 155, ${(0.06 * pulse).toFixed(3)})`);
      grad.addColorStop(1.0, 'rgba(255, 180, 150, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x1 - px * 0.4, y1 - py * 0.4);
      ctx.lineTo(x1 + px * 0.4, y1 + py * 0.4);
      ctx.lineTo(x2 + px * 2.1, y2 + py * 2.1);
      ctx.lineTo(x2 - px * 2.1, y2 - py * 2.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Görselin gerçek su maskesine ve 7 tonluk gün batımı paletine göre şelale & nehir akışı
    const cellW = tileW / SAKURA_WF_GRID_W;
    const cellH = tileH / SAKURA_WF_GRID_H;
    const drawCellW = Math.ceil(cellW);
    const drawCellH = Math.ceil(cellH);

    for (const rp of sakuraRiverRipples) {
      const wave = Math.sin(t * rp.spd + rp.phase);
      if (wave <= 0.15) continue;
      const rx = rp.x * tileW;
      const ry = rp.y * tileH;
      const rw = rp.len * tileW;
      const drift = Math.sin(t * 0.9 + rp.phase) * cellW * 2.5;
      ctx.fillStyle = `rgba(246, 232, 192, ${((wave - 0.15) * 0.34).toFixed(3)})`;
      ctx.fillRect(Math.round(rx + drift), Math.round(ry), Math.max(4, Math.round(rw)), Math.max(2, Math.round(cellH)));
    }

    for (const wf of SAKURA_WATERFALLS) {
      const pal = wf.palette;
      const cols = wf.gw;
      const rows = wf.gh;
      const mask = wf.mask;
      const speedBase = wf.speed * (0.80 + 0.35 * WIND_SPEED);
      const baseAlpha = wf.isBg ? 0.72 : 0.88;

      for (let c = 0; c < cols; c++) {
        const normCol = (c + 0.5) / cols;
        const distCenter = Math.abs(normCol - 0.5) * 2;
        const colSpeed = (15.5 + (1 - distCenter * distCenter) * 10.5) * speedBase;
        const colPhase = wf.phase * 6.7 + c * 2.41;
        const colFlow = t * colSpeed + colPhase;
        const ribbonLane = Math.sin(c * 1.45 + wf.phase) * 0.5 + 0.5;
        const pxX = Math.round((wf.gx + c) * cellW);

        for (let r = 0; r < rows; r++) {
          const ch = mask[r][c];
          if (ch === '.') continue;
          const isEdge = (ch === 'E');
          const fracY = r / Math.max(1, rows - 1);
          let rowAlpha = baseAlpha;
          if (fracY < 0.08) rowAlpha *= (0.45 + (fracY / 0.08) * 0.55);
          else if (fracY > 0.78) rowAlpha *= Math.max(0.10, 1.0 - (fracY - 0.78) / 0.24);
          if (isEdge) rowAlpha *= 0.72;

          const accelR = r - fracY * fracY * 2.2;
          const flowPos = accelR - colFlow;
          const strand = Math.sin(flowPos * 0.42 + c * 1.65) * 0.42
                       + Math.sin(flowPos * 0.92 - c * 2.15 + wf.phase) * 0.30
                       + Math.cos(flowPos * 1.68 + c * 0.95) * 0.16
                       + Math.sin((r * 0.28 - t * 5.2 * speedBase) + wf.phase) * 0.12;
          const foamBurst = Math.sin(flowPos * 0.24 + ribbonLane * 4.0) * Math.sin(flowPos * 0.78 + c * 3.1);

          let idx;
          if (fracY < 0.07 && !isEdge) idx = strand > -0.1 ? 6 : 5;
          else if (isEdge) idx = strand > 0.35 ? 2 : (strand > -0.15 ? 1 : 0);
          else if (foamBurst > 0.56 && strand > 0.18) idx = 6;
          else if (strand > 0.48) idx = 5;
          else if (strand > 0.22) idx = 4;
          else if (strand > -0.04) idx = 3;
          else if (strand > -0.30) idx = 2;
          else if (strand > -0.52) idx = 1;
          else idx = 0;

          const py = Math.round((wf.gy + r) * cellH);
          ctx.globalAlpha = rowAlpha;
          ctx.fillStyle = pal[idx];
          ctx.fillRect(pxX, py, drawCellW, drawCellH);
        }
      }
      ctx.globalAlpha = 1.0;

      const mx = (wf.x + wf.w * 0.5) * tileW;
      const my = Math.round(wf.mistY * tileH);
      const mistR = Math.max(18, wf.w * tileW * 1.55);
      const mistPulse = 0.76 + 0.24 * Math.sin(t * 2.8 + wf.phase);
      const mistStrength = wf.isBg ? 0.24 : 0.38;
      const rad = ctx.createRadialGradient(mx, my, cellW, mx, my, mistR);
      rad.addColorStop(0, `rgba(248, 232, 206, ${(mistStrength * mistPulse).toFixed(3)})`);
      rad.addColorStop(0.55, `rgba(236, 198, 178, ${(mistStrength * 0.45 * mistPulse).toFixed(3)})`);
      rad.addColorStop(1, 'rgba(230, 185, 170, 0)');
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(mx, my, mistR, 0, Math.PI * 2);
      ctx.fill();

      const dropCount = wf.isBg ? 5 : 9;
      for (let k = 0; k < dropCount; k++) {
        const life = ((t * (1.05 + (k % 3) * 0.22) + wf.phase + k * 0.31) % 1);
        const side = (k % 2 === 0 ? -1 : 1) * (0.40 + (k % 4) * 0.28);
        const px = Math.round(mx + side * (wf.w * tileW) * (0.30 + life * 1.05));
        const py = Math.round(my - Math.sin(life * Math.PI) * cellH * 5.2 + life * cellH * 2.4);
        const alpha = Math.sin(life * Math.PI) * (wf.isBg ? 0.58 : 0.82);
        ctx.fillStyle = (k % 2 === 0)
          ? `rgba(248, 238, 205, ${alpha.toFixed(3)})`
          : `rgba(182, 206, 192, ${(alpha * 0.85).toFixed(3)})`;
        ctx.fillRect(px, py, drawCellW, drawCellH);
      }
    }

    // İki taş fenerin sıcak titrek ışığı
    for (const lt of SAKURA_LANTERNS) {
      const lx = lt.x * tileW;
      const ly = lt.y * tileH;
      const r = lt.r * tileW;
      const flick = 0.72 + 0.28 * Math.sin(t * 4.2 + lt.phase) * Math.cos(t * 1.9 + lt.phase);
      const grad = ctx.createRadialGradient(lx, ly, r * 0.08, lx, ly, r);
      grad.addColorStop(0, `rgba(255, 240, 175, ${(0.42 * flick).toFixed(3)})`);
      grad.addColorStop(0.48, `rgba(255, 185, 105, ${(0.18 * flick).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 150, 80, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Saydam gün batımı kabarcıklı bulutları
    for (const cw of sakuraCloudWisps) {
      cw.x += cw.speed * WIND_SPEED * dt;
      if (cw.x > 1.18) cw.x = -0.22;
      const img = SAKURA_CLOUDS[cw.spriteIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        const drawW = Math.round(W * 0.13 * cw.scale * (cw.spriteIdx === 1 ? 1.15 : 1.0));
        const drawH = Math.round(drawW * (img.naturalHeight / img.naturalWidth));
        ctx.save();
        ctx.globalAlpha = cw.alpha;
        ctx.drawImage(img, Math.round(cw.x * W), Math.round(cw.y * H), drawW, drawH);
        ctx.restore();
      }
    }

    // Pembe-altın esinti şeritleri
    for (const ws of sakuraWindStreams) {
      ws.x += ws.speed * WIND_SPEED * dt;
      if (ws.x > 1.15) ws.x = -ws.len - 0.1;
      const steps = 28;
      for (let i = 0; i < steps; i++) {
        const frac = i / steps;
        const alpha = Math.sin(frac * Math.PI) * 0.28;
        const px = Math.round((ws.x + frac * ws.len) * W);
        const py = Math.round((ws.y + Math.sin(frac * Math.PI * 2 + t * 2.3 + ws.phase) * 0.020) * H);
        ctx.fillStyle = `rgba(255, 224, 232, ${alpha.toFixed(3)})`;
        ctx.fillRect(px, py, 5, 2);
      }
    }

    // Hafif (0.55) esintide zarif 6 tonlu piksel sakura yaprakları
    for (const pt of sakuraPetals) {
      pt.x += pt.vx * WIND_SPEED * dt;
      pt.y += pt.vy * (0.75 + 0.35 * WIND_SPEED) * dt;
      pt.rot += pt.rotSpd * (0.65 + 0.35 * WIND_SPEED) * dt;
      if (pt.x > 1.06) { pt.x = -0.06; pt.y = Math.random() * 0.85; }
      if (pt.y > 1.05) { pt.y = -0.05; pt.x = Math.random(); }
      const img = SAKURA_PETALS_IMG[pt.spriteIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        const sx = pt.x * W;
        const sy = (pt.y + Math.sin(t * pt.freq + pt.phase) * pt.amp) * H;
        const drawW = Math.max(10, Math.round(img.naturalWidth * pt.scale));
        const drawH = Math.max(8, Math.round(img.naturalHeight * pt.scale));
        const flutterY = 0.52 + 0.48 * Math.abs(Math.cos(t * pt.flipSpd + pt.phase));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(sx), Math.round(sy));
        ctx.rotate(pt.rot);
        ctx.scale(1, flutterY);
        ctx.globalAlpha = pt.alpha;
        ctx.drawImage(img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }
    }

    // Altın-pembe gün batımı parıltıları
    for (const m of sakuraMotes) {
      m.x += m.vx * WIND_SPEED * dt;
      m.y += (m.vy + Math.sin(t * 1.4 + m.phase) * 0.004) * dt;
      if (m.x > 1.04) m.x = -0.04;
      if (m.y < 0.06) m.y = 0.94;
      if (m.y > 0.96) m.y = 0.08;
      const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * m.twinkle + m.phase));
      const mx = Math.round(m.x * W);
      const my = Math.round(m.y * H);
      ctx.fillStyle = m.isPink
        ? `rgba(255, 175, 215, ${(tw * 0.35).toFixed(3)})`
        : `rgba(255, 224, 130, ${(tw * 0.35).toFixed(3)})`;
      ctx.fillRect(mx - 1, my - 1, m.size + 2, m.size + 2);
      ctx.fillStyle = m.isPink
        ? `rgba(255, 232, 244, ${(tw * 0.90).toFixed(3)})`
        : `rgba(255, 250, 212, ${(tw * 0.92).toFixed(3)})`;
      ctx.fillRect(mx, my, m.size, m.size);
    }

    const mistGrad = ctx.createLinearGradient(0, H * 0.78, 0, H);
    mistGrad.addColorStop(0, 'rgba(255, 204, 180, 0)');
    mistGrad.addColorStop(1, 'rgba(255, 204, 180, 0.16)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, H * 0.78, W, H * 0.22);
  }


  // ============================================================
  // 11 NEW FAVORITE WEATHER MACHINES (Fixed Cover + Light 0.55 Speed)
  // ============================================================
  const CUSTOM_11_WF_W = 520;
  const CUSTOM_11_WF_H = 292;
  const CUSTOM_11_WIND = 0.55;
  const CUSTOM_11_THEMES = window.__TG_DATA.CUSTOM_11_THEMES;
  const CUSTOM_11_IMGS = {};
  function getCustom11Img(id) {
    if (!CUSTOM_11_IMGS[id]) {
      const img = new Image();
      img.src = CUSTOM_11_THEMES[id].bg;
      CUSTOM_11_IMGS[id] = img;
    }
    return CUSTOM_11_IMGS[id];
  }

  const c11Stars = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random() * 0.44,
    phase: Math.random() * Math.PI * 2, spd: 1.4 + Math.random() * 2.8,
    size: Math.random() > 0.78 ? 3 : 2
  }));
  const c11RainDrops = Array.from({ length: 150 }, () => ({
    x: Math.random(), y: Math.random(),
    len: 10 + Math.random() * 14, spd: 0.75 + Math.random() * 0.55,
    alpha: 0.24 + Math.random() * 0.34
  }));
  const c11Motes = Array.from({ length: 65 }, (_, i) => ({
    x: Math.random(), y: Math.random(),
    vx: -0.008 + Math.random() * 0.022, vy: -0.010 - Math.random() * 0.016,
    phase: Math.random() * Math.PI * 2, twinkle: 1.8 + Math.random() * 3.0,
    size: Math.random() > 0.65 ? 3 : 2, alt: (i % 2 === 1)
  }));
  const c11Ripples = Array.from({ length: 40 }, () => ({
    fx: Math.random(), fy: Math.random(),
    len: 0.012 + Math.random() * 0.032, phase: Math.random() * Math.PI * 2,
    spd: 1.3 + Math.random() * 2.2
  }));
  const c11RainRings = Array.from({ length: 18 }, () => ({
    fx: Math.random(), fy: Math.random(),
    phase: Math.random(), spd: 0.55 + Math.random() * 0.55
  }));
  const c11Comets = Array.from({ length: 6 }, (_, i) => ({
    x: 0.15 + Math.random() * 0.85, y: 0.04 + Math.random() * 0.24,
    vx: -0.30 - Math.random() * 0.22, vy: 0.13 + Math.random() * 0.10,
    life: i * 1.7 + Math.random() * 2.0, period: 4.5 + Math.random() * 4.5,
    dur: 0.85 + Math.random() * 0.45
  }));

  function drawCustom11Waterfalls(tileX, tileW, tileH, t, wfs) {
    if (!wfs || !wfs.length) return;
    const cellW = tileW / CUSTOM_11_WF_W;
    const cellH = tileH / CUSTOM_11_WF_H;
    const drawCellW = Math.ceil(cellW);
    const drawCellH = Math.ceil(cellH);
    for (const wf of wfs) {
      const pal = wf.palette;
      const cols = wf.gw;
      const rows = wf.gh;
      const mask = wf.mask;
      const speedBase = wf.speed * (0.80 + 0.35 * CUSTOM_11_WIND);
      const baseAlpha = wf.isBg ? 0.72 : 0.88;
      for (let c = 0; c < cols; c++) {
        const distCenter = Math.abs((c + 0.5) / cols - 0.5) * 2;
        const colSpeed = (wf.isLava ? 7.5 : 15.0 + (1 - distCenter * distCenter) * 9.5) * speedBase;
        const colFlow = t * colSpeed + wf.phase * 6.7 + c * 2.41;
        const ribbonLane = Math.sin(c * 1.45 + wf.phase) * 0.5 + 0.5;
        const pxX = Math.round(tileX + (wf.gx + c) * cellW);
        for (let r = 0; r < rows; r++) {
          const ch = mask[r][c];
          if (ch === '.') continue;
          const isEdge = (ch === 'E');
          const fracY = r / Math.max(1, rows - 1);
          let rowAlpha = baseAlpha;
          if (fracY < 0.08) rowAlpha *= (0.45 + (fracY / 0.08) * 0.55);
          else if (fracY > 0.78) rowAlpha *= Math.max(0.10, 1.0 - (fracY - 0.78) / 0.24);
          if (isEdge) rowAlpha *= 0.72;
          const accelR = r - fracY * fracY * (wf.isLava ? 0.9 : 2.1);
          const flowPos = accelR - colFlow;
          const strand = Math.sin(flowPos * 0.42 + c * 1.65) * 0.42
                       + Math.sin(flowPos * 0.92 - c * 2.15 + wf.phase) * 0.30
                       + Math.cos(flowPos * 1.68 + c * 0.95) * 0.16
                       + Math.sin((r * 0.28 - t * 4.8 * speedBase) + wf.phase) * 0.12;
          const foamBurst = Math.sin(flowPos * 0.24 + ribbonLane * 4.0) * Math.sin(flowPos * 0.78 + c * 3.1);
          let idx;
          if (fracY < 0.07 && !isEdge) idx = strand > -0.1 ? 6 : 5;
          else if (isEdge) idx = strand > 0.35 ? 2 : (strand > -0.15 ? 1 : 0);
          else if (foamBurst > 0.56 && strand > 0.18) idx = 6;
          else if (strand > 0.48) idx = 5;
          else if (strand > 0.22) idx = 4;
          else if (strand > -0.04) idx = 3;
          else if (strand > -0.30) idx = 2;
          else if (strand > -0.52) idx = 1;
          else idx = 0;
          const py = Math.round((wf.gy + r) * cellH);
          ctx.globalAlpha = rowAlpha;
          ctx.fillStyle = pal[idx];
          ctx.fillRect(pxX, py, drawCellW, drawCellH);
        }
      }
      ctx.globalAlpha = 1.0;
      const normCx = wf.x + wf.w * 0.5;
      const mx = tileX + normCx * tileW;
      const my = Math.round(wf.mistY * tileH);
      const mistR = Math.max(16, wf.w * tileW * 1.55);
      const mistPulse = 0.76 + 0.24 * Math.sin(t * 2.8 + wf.phase);
      const str = wf.isBg ? 0.24 : 0.36;
      const rad = ctx.createRadialGradient(mx, my, cellW, mx, my, mistR);
      if (wf.isLava) {
        rad.addColorStop(0, `rgba(255, 200, 85, ${(str * mistPulse).toFixed(3)})`);
        rad.addColorStop(0.55, `rgba(255, 105, 30, ${(str * 0.5 * mistPulse).toFixed(3)})`);
        rad.addColorStop(1, 'rgba(255, 80, 20, 0)');
      } else {
        rad.addColorStop(0, `rgba(215, 248, 255, ${(str * mistPulse).toFixed(3)})`);
        rad.addColorStop(0.55, `rgba(155, 222, 240, ${(str * 0.45 * mistPulse).toFixed(3)})`);
        rad.addColorStop(1, 'rgba(130, 200, 230, 0)');
      }
      ctx.fillStyle = rad;
      ctx.beginPath();
      ctx.arc(mx, my, mistR, 0, Math.PI * 2);
      ctx.fill();
      const dropCount = wf.isBg ? 4 : 8;
      for (let k = 0; k < dropCount; k++) {
        const life = ((t * (wf.isLava ? 0.65 : 1.05 + (k % 3) * 0.22) + wf.phase + k * 0.31) % 1);
        const side = (k % 2 === 0 ? -1 : 1) * (0.40 + (k % 4) * 0.28);
        const px = Math.round(mx + side * (wf.w * tileW) * (0.30 + life * 1.0));
        const py = Math.round(my - Math.sin(life * Math.PI) * cellH * 5.0 + life * cellH * 2.2);
        const alpha = Math.sin(life * Math.PI) * (wf.isBg ? 0.55 : 0.82);
        ctx.fillStyle = wf.isLava
          ? `rgba(255, 215, 95, ${alpha.toFixed(3)})`
          : `rgba(225, 252, 255, ${alpha.toFixed(3)})`;
        ctx.fillRect(px, py, drawCellW, drawCellH);
      }
    }
  }

  function drawCustom11(id, W, H, dt, t) {
    const th = CUSTOM_11_THEMES[id];
    const bgImg = getCustom11Img(id);
    const imgAspect = 16 / 9;
    const viewAspect = W / Math.max(1, H);
    let tileW, tileH, offsetX, offsetY;
    if (viewAspect >= imgAspect) {
      tileW = W; tileH = Math.round(W / imgAspect);
      offsetX = 0; offsetY = Math.round((H - tileH) * 0.5);
    } else {
      tileH = H; tileW = Math.round(H * imgAspect);
      offsetX = Math.round((W - tileW) * 0.5); offsetY = 0;
    }
    ctx.fillStyle = th.bgCol || '#0b1224';
    ctx.fillRect(0, 0, W, H);
    if (bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.drawImage(bgImg, offsetX, offsetY, tileW, tileH);
      ctx.save();
      ctx.translate(0, offsetY);
      drawCustom11Waterfalls(offsetX, tileW, tileH, t, th.waterfalls);
      // Glows
      if (th.glows) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (const g of th.glows) {
          const gx = offsetX + g.x * tileW;
          const gy = g.y * tileH;
          const r = g.r * tileW;
          const pulse = g.flicker
            ? (0.68 + 0.32 * Math.sin(t * 4.5 + g.phase) * Math.cos(t * 2.1 + g.phase))
            : (0.65 + 0.35 * Math.sin(t * 1.6 + g.phase));
          const grad = ctx.createRadialGradient(gx, gy, r * 0.08, gx, gy, r);
          grad.addColorStop(0.0, `rgba(${g.col}, ${(0.34 * pulse).toFixed(3)})`);
          grad.addColorStop(0.5, `rgba(${g.col}, ${(0.15 * pulse).toFixed(3)})`);
          grad.addColorStop(1.0, `rgba(${g.col}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(gx, gy, r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      // Lightning
      if (th.lightning) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (const lt of th.lightning) {
          const cycle = (t * 0.42 + lt.phase) % 5.2;
          let flash = 0;
          if (cycle < 0.14) flash = Math.sin((cycle / 0.14) * Math.PI);
          else if (cycle > 0.22 && cycle < 0.34) flash = Math.sin(((cycle - 0.22) / 0.12) * Math.PI) * 0.72;
          if (flash > 0.02) {
            const lx = offsetX + lt.x * tileW;
            const ly = lt.y * tileH;
            const r = lt.r * tileW;
            const grad = ctx.createRadialGradient(lx, ly, r * 0.05, lx, ly, r);
            grad.addColorStop(0, `rgba(220, 248, 255, ${(0.58 * flash).toFixed(3)})`);
            grad.addColorStop(0.5, `rgba(115, 205, 255, ${(0.26 * flash).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(85, 165, 240, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(lx, ly, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(175, 228, 255, ${(0.09 * flash).toFixed(3)})`;
            ctx.fillRect(offsetX, 0, tileW, tileH);
          }
        }
        ctx.restore();
      }
      // Lake / ocean ripples & rain rings
      if (th.lakeRipples) {
        const lr = th.lakeRipples;
        const apx = Math.max(2, Math.round(tileW / 480));
        for (let i = 0; i < lr.count; i++) {
          const rp = c11Ripples[i];
          const wave = Math.sin(t * rp.spd + rp.phase);
          if (wave <= 0.12) continue;
          const nx = lr.x0 + rp.fx * (lr.x1 - lr.x0);
          const ny = lr.y0 + rp.fy * (lr.y1 - lr.y0);
          const rx = Math.round(offsetX + nx * tileW);
          const ry = Math.round(ny * tileH);
          const rw = Math.max(apx * 3, Math.round(rp.len * tileW));
          const a = (wave - 0.12) * (lr.bioCyan ? 0.56 : 0.40);
          ctx.fillStyle = lr.bioCyan
            ? (i % 3 === 0 ? `rgba(105, 252, 255, ${a.toFixed(3)})` : `rgba(215, 250, 255, ${(a * 0.75).toFixed(3)})`)
            : `rgba(215, 242, 255, ${a.toFixed(3)})`;
          ctx.fillRect(rx, ry, rw, apx);
        }
        if (lr.rainRings) {
          for (const rr of c11RainRings) {
            const life = (t * rr.spd * (0.7 + 0.4 * CUSTOM_11_WIND) + rr.phase) % 1;
            const nx = lr.x0 + rr.fx * (lr.x1 - lr.x0);
            const ny = lr.y0 + rr.fy * (lr.y1 - lr.y0);
            const rx = offsetX + nx * tileW;
            const ry = ny * tileH;
            const radX = (3 + life * 18) * (tileW / 1280);
            const radY = radX * 0.34;
            const a = (1 - life) * 0.48;
            ctx.strokeStyle = `rgba(195, 232, 252, ${a.toFixed(3)})`;
            ctx.lineWidth = Math.max(1, Math.round(apx * 0.6));
            ctx.beginPath();
            ctx.ellipse(rx, ry, radX, radY, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
    // Stars
    if (th.stars) {
      const cnt = Math.min(c11Stars.length, th.stars);
      for (let i = 0; i < cnt; i++) {
        const st = c11Stars[i];
        const tw = 0.20 + 0.80 * Math.abs(Math.sin(t * st.spd + st.phase));
        ctx.fillStyle = `rgba(225, 245, 255, ${(tw * 0.84).toFixed(3)})`;
        ctx.fillRect(Math.round(st.x * W), Math.round(st.y * H), st.size, st.size);
      }
    }
    // Comets
    if (th.comets) {
      const cmCfg = th.comets;
      for (let i = 0; i < cmCfg.count; i++) {
        const c = c11Comets[i];
        const localT = (t + c.life) % c.period;
        if (localT < c.dur) {
          const prog = localT / c.dur;
          const fade = Math.sin(prog * Math.PI);
          const hx = (c.x + c.vx * prog) * W;
          const hy = (c.y + c.vy * prog) * H;
          const tx = hx - c.vx * W * 0.14;
          const ty = hy - c.vy * H * 0.14;
          const grad = ctx.createLinearGradient(hx, hy, tx, ty);
          grad.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`);
          grad.addColorStop(0.35, `rgba(${cmCfg.col}, ${(0.68 * fade).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${cmCfg.col}, 0)`);
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = `rgba(255, 255, 255, ${fade.toFixed(3)})`;
          ctx.fillRect(Math.round(hx - 2), Math.round(hy - 2), 4, 4);
          if (cmCfg.mirrorY) {
            const myH = cmCfg.mirrorY * H;
            const mHy = myH + (myH - hy) * 0.72;
            const mTy = myH + (myH - ty) * 0.72;
            ctx.strokeStyle = `rgba(${cmCfg.col}, ${(0.28 * fade).toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(hx, mHy);
            ctx.lineTo(tx, mTy);
            ctx.stroke();
          }
        }
      }
    }
    // Rain
    if (th.rain) {
      const rCfg = th.rain;
      const cnt = Math.min(c11RainDrops.length, rCfg.count);
      const spdMul = 0.65 + 0.55 * CUSTOM_11_WIND;
      for (let i = 0; i < cnt; i++) {
        const rd = c11RainDrops[i];
        rd.x += rCfg.angle * rd.spd * spdMul * dt;
        rd.y += rd.spd * spdMul * dt;
        if (rd.y > 1.05) { rd.y = -0.05; rd.x = Math.random(); }
        if (rd.x < -0.05) rd.x = 1.05;
        const rx = rd.x * W;
        const ry = rd.y * H;
        ctx.strokeStyle = rCfg.color + rd.alpha.toFixed(3) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + rCfg.angle * rd.len * 1.4, ry + rd.len);
        ctx.stroke();
      }
    }
    // Motes
    if (th.motes) {
      const mCfg = th.motes;
      const cnt = Math.min(c11Motes.length, mCfg.count);
      for (let i = 0; i < cnt; i++) {
        const m = c11Motes[i];
        const spd = mCfg.ember ? (0.85 + 0.5 * CUSTOM_11_WIND) : (0.65 + 0.45 * CUSTOM_11_WIND);
        m.x += (m.vx + Math.sin(t * 1.1 + m.phase) * 0.005) * spd * dt;
        m.y += (mCfg.rise ? m.vy : -m.vy) * spd * dt;
        if (m.x > 1.04) m.x = -0.04;
        if (m.x < -0.04) m.x = 1.04;
        if (m.y < -0.04) m.y = 1.02;
        if (m.y > 1.04) m.y = -0.02;
        const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * m.twinkle + m.phase));
        const mx = Math.round(m.x * W);
        const my = Math.round(m.y * H);
        const col = (m.alt && mCfg.col2) ? mCfg.col2 : mCfg.col;
        ctx.fillStyle = `rgba(${col}, ${(tw * 0.36).toFixed(3)})`;
        ctx.fillRect(mx - 1, my - 1, m.size + 2, m.size + 2);
        ctx.fillStyle = `rgba(255, 252, 245, ${(tw * 0.90).toFixed(3)})`;
        ctx.fillRect(mx, my, m.size, m.size);
      }
    }
    // Atmospheric mist
    if (th.fog) {
      const mistGrad = ctx.createLinearGradient(0, H * 0.76, 0, H);
      mistGrad.addColorStop(0, th.fog + '0)');
      mistGrad.addColorStop(1, th.fog + '0.16)');
      ctx.fillStyle = mistGrad;
      ctx.fillRect(0, H * 0.76, W, H * 0.24);
    }
  }

  function draw(now, themeKey) {
    if (themeKey === 'winter_crystal' || themeKey === 'sakura' || CUSTOM_11_THEMES[themeKey]) {
      const W = canvas.width;
      const H = canvas.height;
      if (!lastNow) lastNow = now;
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      simTime += dt;
      if (themeKey === 'sakura') drawSakura(W, H, dt, simTime);
      else if (themeKey === 'winter_crystal') drawWinterCrystal(W, H, dt, simTime);
      else drawCustom11(themeKey, W, H, dt, simTime);
      return;
    }
    const key = THEMES[themeKey] ? themeKey : 'nature';
    const cfg = THEMES[key];
    const pack = LOADED[key];
    const W = canvas.width;
    const H = canvas.height;
    if (!lastNow) lastNow = now;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    simTime += dt;
    scrollX += 26 * WIND_SPEED * dt;

    const imgAspect = 16 / 9;
    const viewAspect = W / Math.max(1, H);
    let tileW, tileH, offsetY;
    if (viewAspect >= imgAspect) {
      tileW = W;
      tileH = Math.round(W / imgAspect);
      offsetY = Math.round((H - tileH) * 0.5);
    } else {
      tileH = H;
      tileW = Math.round(H * imgAspect);
      offsetY = 0;
    }

    const fg = ctx.createLinearGradient(0, 0, 0, H);
    fg.addColorStop(0, cfg.bgFallback[0]);
    fg.addColorStop(0.65, cfg.bgFallback[1]);
    fg.addColorStop(1, cfg.bgFallback[2]);
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, W, H);

    const loopSpan = tileW * 2;
    const normScroll = ((scrollX % loopSpan) + loopSpan) % loopSpan;

    if (pack.bg.complete && pack.bg.naturalWidth > 0) {
      const startTile = Math.floor(normScroll / tileW);
      for (let i = -1; i <= 2; i++) {
        const tileIdx = startTile + i;
        const tileX = Math.round(tileIdx * tileW - normScroll);
        if (tileX > W || tileX + tileW < 0) continue;
        const mirrored = (((tileIdx % 2) + 2) % 2) === 1;

        ctx.save();
        if (mirrored) {
          ctx.translate(tileX + tileW, offsetY);
          ctx.scale(-1, 1);
          ctx.drawImage(pack.bg, 0, 0, tileW, tileH);
        } else {
          ctx.drawImage(pack.bg, tileX, offsetY, tileW, tileH);
        }
        ctx.restore();

        ctx.save();
        ctx.translate(0, offsetY);
        drawBeams(tileX, tileW, tileH, mirrored, simTime, cfg);
        drawWaterfallOverlay(tileX, tileW, tileH, mirrored, simTime, cfg);
        ctx.restore();
      }
    }

    if (cfg.hasStars) {
      for (const st of stars) {
        const tw = 0.25 + 0.75 * Math.abs(Math.sin(simTime * st.spd + st.phase));
        ctx.fillStyle = `rgba(230, 245, 255, ${(tw * 0.85).toFixed(3)})`;
        ctx.fillRect(Math.round(st.x * W), Math.round(st.y * H), st.size, st.size);
      }
    }

    for (const cw of cloudWisps) {
      cw.x += cw.speed * WIND_SPEED * dt;
      if (cw.x > 1.18) cw.x = -0.22;
      const img = pack.clouds[cw.spriteIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        const drawW = Math.round(W * 0.14 * cw.scale * (cw.spriteIdx === 1 ? 1.25 : 1.0));
        const drawH = Math.round(drawW * (img.naturalHeight / img.naturalWidth));
        ctx.save();
        ctx.globalAlpha = cw.alpha;
        ctx.drawImage(img, Math.round(cw.x * W), Math.round(cw.y * H), drawW, drawH);
        ctx.restore();
      }
    }

    for (const ws of windStreams) {
      ws.x += ws.speed * WIND_SPEED * dt;
      if (ws.x > 1.15) ws.x = -ws.len - 0.1;
      const steps = 26;
      for (let i = 0; i < steps; i++) {
        const frac = i / steps;
        const alpha = Math.sin(frac * Math.PI) * 0.26;
        const px = Math.round((ws.x + frac * ws.len) * W);
        const py = Math.round((ws.y + Math.sin(frac * Math.PI * 2 + simTime * 2.5 + ws.phase) * 0.018) * H);
        ctx.fillStyle = cfg.ribbon + alpha.toFixed(3) + ')';
        ctx.fillRect(px, py, 5, 2);
      }
    }

    for (const lf of floatingLeaves) {
      lf.x += lf.vx * WIND_SPEED * dt;
      lf.y += lf.vy * dt;
      lf.rot += lf.rotSpd * WIND_SPEED * dt;
      if (lf.x > 1.06) { lf.x = -0.06; lf.y = 0.14 + Math.random() * 0.68; }
      if (lf.y > 0.94) { lf.y = 0.10; lf.x = Math.random() * 0.85; }
      const img = pack.leaves[lf.spriteIdx];
      if (img && img.complete && img.naturalWidth > 0) {
        const lx = Math.round(lf.x * W);
        const ly = Math.round((lf.y + Math.sin(simTime * lf.freq + lf.phase) * lf.amp) * H);
        const baseW = Math.max(12, Math.round(W * 0.022 * lf.scale));
        const baseH = Math.round(baseW * (img.naturalHeight / img.naturalWidth));
        const flutterY = 0.55 + 0.45 * Math.abs(Math.cos(simTime * lf.flipSpd + lf.phase));
        ctx.save();
        ctx.globalAlpha = lf.alpha;
        ctx.translate(lx, ly);
        ctx.rotate(lf.rot);
        ctx.scale(1, flutterY);
        ctx.drawImage(img, -Math.round(baseW / 2), -Math.round(baseH / 2), baseW, baseH);
        ctx.restore();
      }
    }

    const activeMoteCount = cfg.hasStars ? 42 : 64;
    for (let mi = 0; mi < activeMoteCount; mi++) {
      const m = motes[mi];
      m.x += m.vx * WIND_SPEED * dt;
      m.y += m.vy * dt + Math.sin(simTime * 1.4 + m.phase) * 0.0007;
      if (m.x > 1.04) { m.x = -0.03; m.y = 0.10 + Math.random() * 0.84; }
      if (m.y < -0.04) m.y = 0.92;
      if (m.y > 0.96) m.y = 0.06;
      const glow = Math.min(1, 0.35 + 0.65 * Math.abs(Math.sin(simTime * m.twinkle + m.phase)));
      const mx = Math.round(m.x * W);
      const my = Math.round(m.y * H);
      const coreSize = cfg.hasStars ? Math.max(2, m.size - 1) : m.size;
      const halo = 2;
      ctx.fillStyle = cfg.moteGlow + (glow * 0.32).toFixed(3) + ')';
      ctx.fillRect(mx - halo, my - halo, coreSize + halo * 2, coreSize + halo * 2);
      ctx.fillStyle = cfg.moteCore + glow.toFixed(3) + ')';
      ctx.fillRect(mx, my, coreSize, coreSize);
    }

    const mistShift = Math.sin(simTime * 0.7) * 28;
    const mistGrad = ctx.createLinearGradient(0, H * 0.80, 0, H);
    mistGrad.addColorStop(0, cfg.valleyMist + '0)');
    mistGrad.addColorStop(0.55, cfg.valleyMist + '0.16)');
    mistGrad.addColorStop(1, cfg.valleyMist + '0.04)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, Math.round(H * 0.80 + mistShift * 0.15), W, Math.round(H * 0.22));
  }

  return { draw };
})();

function drawSkyAndWeather(now) {
  const w = getWorld();
  const wth = w.weather || 'sunny';
  if (wth === 'sunny' || wth === 'terragrow') {
    TG_WEATHER.draw(now, 'nature');
    return;
  }
  if (wth === 'fireflies') {
    TG_WEATHER.draw(now, 'night');
    return;
  }
  if (wth === 'autumn') {
    TG_WEATHER.draw(now, 'autumn');
    return;
  }
  if (wth === 'winter_crystal') {
    TG_WEATHER.draw(now, 'winter_crystal');
    return;
  }
  if (wth === 'sakura') {
    TG_WEATHER.draw(now, 'sakura');
    return;
  }
  if (WEATHERS[wth]) {
    TG_WEATHER.draw(now, wth);
    return;
  }
  // Fallback: any removed legacy weather defaults cleanly to main TerraGrow Doğa
  TG_WEATHER.draw(now, 'nature');
  return;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);

  if (wth === 'night') {
    grad.addColorStop(0, '#05081a'); grad.addColorStop(0.55, '#11193f'); grad.addColorStop(1, '#202b5e');
  } else if (wth === 'rain') {
    grad.addColorStop(0, '#1e2f42'); grad.addColorStop(0.55, '#3b5670'); grad.addColorStop(1, '#63829e');
  } else if (wth === 'snow') {
    grad.addColorStop(0, '#3a6c96'); grad.addColorStop(0.55, '#8bc1e8'); grad.addColorStop(1, '#e0f2fe');
  } else if (wth === 'spooky') {
    grad.addColorStop(0, '#14040f'); grad.addColorStop(0.5, '#420a20'); grad.addColorStop(1, '#6e172a');
  } else if (wth === 'warp') {
    grad.addColorStop(0, '#03010e'); grad.addColorStop(0.5, '#19083a'); grad.addColorStop(1, '#0b1e48');
  } else if (wth === 'sunset') {
    grad.addColorStop(0, '#311452'); grad.addColorStop(0.45, '#be3b0a'); grad.addColorStop(0.78, '#f59e0b'); grad.addColorStop(1, '#fde68a');
  } else {
    grad.addColorStop(0, '#227ed4'); grad.addColorStop(0.48, '#62b9f5'); grad.addColorStop(0.85, '#b6e4ff'); grad.addColorStop(1, '#dff4ff');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Celestial Body + Atmospheric Rays
  const cx = canvas.width - 115, cy = 96;
  if (wth === 'night') {
    state.weatherParticles.forEach((s, idx) => {
      ctx.fillStyle = `rgba(255,255,230,${0.35 + 0.65 * Math.abs(Math.sin(now * 0.002 + idx))})`;
      ctx.fillRect((s.x * 1.1) % canvas.width, (s.y * 0.65) % (canvas.height * 0.7), 2, 2);
    });
    // Soft Aurora Ribbon
    const aur = ctx.createLinearGradient(0, 40, canvas.width, 160);
    aur.addColorStop(0, 'rgba(52, 211, 153, 0)');
    aur.addColorStop(0.5, 'rgba(52, 211, 153, 0.14)');
    aur.addColorStop(1, 'rgba(167, 139, 250, 0)');
    ctx.fillStyle = aur;
    ctx.fillRect(0, 40, canvas.width, 90);

    ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
    ctx.beginPath(); ctx.arc(cx, cy, 42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0e1435';
    ctx.beginPath(); ctx.arc(cx + 8, cy - 5, 20, 0, Math.PI * 2); ctx.fill();
  } else if (wth === 'spooky') {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
    ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(cx, cy, 32, 0, Math.PI * 2); ctx.fill();
  } else if (wth === 'warp') {
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.75)';
    ctx.lineWidth = 2;
    state.weatherParticles.forEach((s) => {
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + 28 * s.speed, s.y); ctx.stroke();
    });
  } else if (wth === 'sunset') {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.30)';
    ctx.beginPath(); ctx.arc(canvas.width * 0.5, canvas.height * 0.52, 85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(canvas.width * 0.5, canvas.height * 0.52, 46, 0, Math.PI * 2); ctx.fill();
  } else if (wth === 'sunny') {
    const sunGlow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 95);
    sunGlow.addColorStop(0, 'rgba(255, 250, 190, 0.95)');
    sunGlow.addColorStop(0.35, 'rgba(255, 240, 140, 0.35)');
    sunGlow.addColorStop(1, 'rgba(255, 240, 140, 0)');
    ctx.fillStyle = sunGlow;
    ctx.beginPath(); ctx.arc(cx, cy, 95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff9c4';
    ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill();
  }

  const horizonY = (SURFACE_Y * TILE - state.camera.y) * (state.camera.zoom || 1);

  // Parallax Layer 1: Distant Mountain Peaks
  if (horizonY > -150 && horizonY < canvas.height + 160) {
    ctx.fillStyle = wth === 'night' ? '#131d40' :
                    wth === 'spooky' ? '#2c0818' :
                    wth === 'snow' ? '#a5cbe8' :
                    wth === 'sunset' ? '#6b2235' :
                    wth === 'warp' ? '#140933' : 'rgba(62, 132, 178, 0.42)';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 180);
    for (let x = 0; x <= canvas.width + 60; x += 55) {
      const h = Math.sin((x + state.camera.x * 0.12) * 0.006) * 58 + Math.cos((x + state.camera.x * 0.08) * 0.013) * 28;
      ctx.lineTo(x, horizonY - 58 + h);
    }
    ctx.lineTo(canvas.width + 60, horizonY + 180);
    ctx.closePath();
    ctx.fill();

    // Parallax Layer 2: Floating Fantasy Islands + Closer Rolling Hills
    ctx.fillStyle = wth === 'night' ? '#18264f' :
                    wth === 'spooky' ? '#3d0e22' :
                    wth === 'snow' ? '#cce4f6' :
                    wth === 'sunset' ? '#8c2d38' :
                    wth === 'warp' ? '#1e0f4a' : 'rgba(65, 165, 118, 0.48)';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 180);
    for (let x = 0; x <= canvas.width + 60; x += 50) {
      const h = Math.sin((x + state.camera.x * 0.25) * 0.009 + 1.4) * 26 + Math.cos((x + state.camera.x * 0.18) * 0.018) * 14;
      ctx.lineTo(x, horizonY - 22 + h);
    }
    ctx.lineTo(canvas.width + 60, horizonY + 180);
    ctx.closePath();
    ctx.fill();
  }

  // Parallax Layer 3: Layered Soft Clouds
  if (wth !== 'warp') {
    ctx.fillStyle = wth === 'rain' ? 'rgba(54, 74, 96, 0.85)' :
                    wth === 'night' ? 'rgba(36, 48, 92, 0.55)' :
                    wth === 'spooky' ? 'rgba(90, 20, 42, 0.65)' :
                    wth === 'sunset' ? 'rgba(253, 186, 116, 0.78)' : 'rgba(255, 255, 255, 0.86)';
    state.clouds.forEach((c) => {
      const sx = c.x - state.camera.x * 0.30;
      const sy = c.y - state.camera.y * 0.12;
      ctx.beginPath();
      ctx.roundRect(sx, sy, c.w, 22, 11);
      ctx.roundRect(sx + 14, sy - 11, c.w * 0.56, 18, 9);
      ctx.roundRect(sx + c.w * 0.45, sy - 7, c.w * 0.4, 15, 8);
      ctx.fill();
    });
  }
}

function drawForegroundWeather() {
  const wth = (getWorld() && getWorld().weather) || 'sunny';
  if (wth === 'rain') {
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.6)';
    ctx.lineWidth = 1.5;
    state.weatherParticles.forEach((wp) => {
      ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x - 4, wp.y + 13); ctx.stroke();
    });
  } else if (wth === 'snow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    state.weatherParticles.forEach((wp) => {
      ctx.beginPath(); ctx.arc(wp.x, wp.y, wp.size, 0, Math.PI * 2); ctx.fill();
    });
  } else if (wth === 'spooky') {
    ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
    state.weatherParticles.forEach((wp) => { ctx.fillRect(wp.x, wp.y, 3, 3); });
  }
}

let _frostMiniBlockSprite = null;
function getFrostMiniBlockSprite() {
  if (_frostMiniBlockSprite) return _frostMiniBlockSprite;
  const pal = {
    C: '#22d3ee', L: '#67e8f9', W: '#ecfeff', I: '#cffafe', M: '#a5f3fc',
    T: '#38899f', D: '#155e75'
  };
  const grid = [
    '.CWWWWWWL.',
    'CLWWWWWILC',
    'CWWWWWIIIT',
    'CWWWWIIIMT',
    'CWWWIIIMMT',
    'CWWIIIMMMT',
    'CLIIIMMMMT',
    'CCMMMMMMTT',
    'CTTTTTTTTD',
    '.CDDDDDDD.'
  ];
  const c = document.createElement('canvas');
  c.width = 10; c.height = 10;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 10; x++) {
      const ch = grid[y][x];
      if (ch !== '.' && pal[ch]) {
        g.fillStyle = pal[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  _frostMiniBlockSprite = c;
  return c;
}
