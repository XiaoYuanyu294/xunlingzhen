/* 纯代码生成的等距像素风场景：不依赖任何外部图片 */
(function () {
  const PALETTES = {
    emerald: {
      bgGlow: "#2a2013", bg0: "#14100a", bg1: "#080706",
      grassTop: "#7bae61", grassLeft: "#3d6738", grassRight: "#537d45",
      dirtLeft: "#5c422c", dirtRight: "#805a39",
      stoneLeft: "#383531", stoneRight: "#544d45",
      leafTop: "#86ba6c", leafLeft: "#2f6a3d", leafRight: "#4a8c53",
      trunkLeft: "#463122", trunkRight: "#66472c",
      waterTop: "#9fd8f5", waterLeft: "#2a6ba2", waterRight: "#3e8cc2",
      gold: "#ffd27a", goldDark: "#b9843f", star: "#ffe8ba", teal: "#4edbc6"
    },
    autumn: {
      bgGlow: "#2f1f0e", bg0: "#161009", bg1: "#0a0806",
      grassTop: "#c39a54", grassLeft: "#7d5a2e", grassRight: "#9b7440",
      dirtLeft: "#5e412a", dirtRight: "#825a35",
      stoneLeft: "#3a352f", stoneRight: "#574e42",
      leafTop: "#e5a845", leafLeft: "#9e4f22", leafRight: "#c4742f",
      trunkLeft: "#452f21", trunkRight: "#65442c",
      waterTop: "#8fcfee", waterLeft: "#2b6a9a", waterRight: "#3d89ba",
      gold: "#ffd98b", goldDark: "#c08a45", star: "#ffe6b5", teal: "#5ad9c6"
    },
    snow: {
      bgGlow: "#1e2734", bg0: "#0e1218", bg1: "#080a0d",
      grassTop: "#eef5fb", grassLeft: "#b7c8d8", grassRight: "#d4e0eb",
      dirtLeft: "#697a8c", dirtRight: "#8a9aac",
      stoneLeft: "#343b44", stoneRight: "#4e5864",
      leafTop: "#e4eef5", leafLeft: "#3c5e62", leafRight: "#547a7c",
      trunkLeft: "#40312a", trunkRight: "#5d4738",
      waterTop: "#c7e9f7", waterLeft: "#4a7fa6", waterRight: "#6aa3c8",
      gold: "#ffe0a0", goldDark: "#c0904e", star: "#f2f7ff", teal: "#63d6df"
    },
    cherry: {
      bgGlow: "#2c1a21", bg0: "#140d11", bg1: "#080608",
      grassTop: "#83ad6b", grassLeft: "#45673a", grassRight: "#5f8149",
      dirtLeft: "#5e412c", dirtRight: "#805a39",
      stoneLeft: "#383230", stoneRight: "#554c47",
      leafTop: "#ffc4d8", leafLeft: "#c56a8e", leafRight: "#e58daa",
      trunkLeft: "#443024", trunkRight: "#64452f",
      waterTop: "#9fd8f5", waterLeft: "#2a6ba2", waterRight: "#3e8cc2",
      gold: "#ffd7a3", goldDark: "#b98447", star: "#ffe8cf", teal: "#57dccb"
    }
  };

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function create(opts) {
    opts = opts || {};
    const pal = Object.assign({}, PALETTES[opts.palette] || PALETTES.emerald, opts.override || {});
    const ariaTitle = String(opts.title || "像素风浮空岛").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    }[ch]));
    const seed = (opts.seed || 1) >>> 0;
    const rand = mulberry32(seed * 7919 + 101);
    const uid = "vox" + seed + "_" + Math.floor(rand() * 100000);
    const W = 50, H = 25, V = 35.5, cx = 360, cy = 345;
    const vbW = 720, vbH = 580;

    const iso = (x, y, z) => [
      cx + (x - y) * W / 2,
      cy + (x + y) * H / 2 - z * V
    ];
    const r1 = (n) => Math.round(n * 10) / 10;

    function poly(points, fill, opacity) {
      const p = points.map((q) => r1(q[0]) + "," + r1(q[1])).join(" ");
      return '<polygon points="' + p + '" fill="' + fill + '"' +
        (opacity !== undefined && opacity !== null ? ' fill-opacity="' + opacity + '"' : '') + '/>';
    }

    function cubeSVG(sx, sy, scale, top, left, right, opacity) {
      const w = W * scale, h = H * scale, v = V * scale;
      return poly([[sx, sy - h / 2], [sx + w / 2, sy], [sx, sy + h / 2], [sx - w / 2, sy]], top, opacity) +
        poly([[sx - w / 2, sy], [sx, sy + h / 2], [sx, sy + h / 2 + v], [sx - w / 2, sy + v]], left, opacity) +
        poly([[sx, sy + h / 2], [sx + w / 2, sy], [sx + w / 2, sy + v], [sx, sy + h / 2 + v]], right, opacity);
    }

    // ---------- 地形 ----------
    const cells = [];
    for (let x = -6; x <= 6; x++) {
      for (let y = -6; y <= 6; y++) {
        const d = Math.hypot(x, y);
        if (d > 4.45 + (rand() - 0.5) * 0.45) continue;
        let h = 3 + Math.round(
          Math.sin(x * 0.72 + seed * 1.3) * 0.85 +
          Math.cos(y * 0.78 - seed * 0.7) * 0.75 +
          (rand() - 0.5) * 0.5
        );
        h = Math.max(2, Math.min(4, h));
        cells.push({ x, y, h });
      }
    }

    // 信标位置：中心附近
    let beacon = cells[0], bestD = 99;
    cells.forEach((c) => {
      const d = Math.hypot(c.x - 0.2, c.y - 0.4);
      if (d < bestD) { bestD = d; beacon = c; }
    });

    // 树：远离信标，树与树之间保持距离（避免树冠遮住信标）
    const treeCandidates = cells.filter((c) => {
      const cheb = Math.max(Math.abs(c.x - beacon.x), Math.abs(c.y - beacon.y));
      return Math.hypot(c.x, c.y) > 1.6 && Math.hypot(c.x, c.y) < 3.95 &&
        cheb >= 2 && !(c.x === beacon.x && c.y === beacon.y);
    });
    for (let i = treeCandidates.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = treeCandidates[i]; treeCandidates[i] = treeCandidates[j]; treeCandidates[j] = t;
    }
    const trees = [];
    treeCandidates.forEach((c) => {
      if (trees.length >= 4) return;
      const ok = trees.every((t) => Math.hypot(t.x - c.x, t.y - c.y) >= 2.15);
      if (ok) trees.push(c);
    });

    // 瀑布：选择最靠前的空格子
    let fall = null, maxSum = -99;
    cells.forEach((c) => {
      const usedByTree = trees.some((t) => t.x === c.x && t.y === c.y);
      const isBeacon = c.x === beacon.x && c.y === beacon.y;
      const s = c.x + c.y;
      if (!usedByTree && !isBeacon && s > maxSum) { maxSum = s; fall = c; }
    });

    const cubes = [];
    cells.forEach((c) => {
      cubes.push({ x: c.x, y: c.y, z: c.h, kind: "grass" });
      cubes.push({ x: c.x, y: c.y, z: c.h - 1, kind: "dirt" });
      cubes.push({ x: c.x, y: c.y, z: c.h - 2, kind: "stone" });
    });

    trees.forEach((c) => {
      cubes.push({ x: c.x, y: c.y, z: c.h + 1, kind: "trunk" });
      cubes.push({ x: c.x, y: c.y, z: c.h + 2, kind: "trunk" });
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          cubes.push({ x: c.x + dx, y: c.y + dy, z: c.h + 3, kind: "leaf" });
        }
      }
      [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach((d) => {
        cubes.push({ x: c.x + d[0], y: c.y + d[1], z: c.h + 4, kind: "leaf" });
      });
    });

    for (let z = beacon.h + 1; z <= beacon.h + 4; z++) {
      cubes.push({ x: beacon.x, y: beacon.y, z, kind: "beacon" });
    }

    if (fall) {
      for (let z = fall.h; z >= -2; z--) {
        cubes.push({ x: fall.x, y: fall.y, z, kind: "water", water: true });
      }
    }

    cubes.sort((a, b) => {
      const ka = (a.x + a.y) * 1000 + a.z * 10 + (a.water ? 5 : 0) + (a.kind === "water" ? 2 : 0);
      const kb = (b.x + b.y) * 1000 + b.z * 10 + (b.water ? 5 : 0) + (b.kind === "water" ? 2 : 0);
      return ka - kb;
    });

    const colorOf = (kind) => {
      switch (kind) {
        case "grass": return [pal.grassTop, pal.grassLeft, pal.grassRight];
        case "dirt": return [pal.dirtRight, pal.dirtLeft, pal.dirtRight];
        case "stone": return [pal.stoneRight, pal.stoneLeft, pal.stoneRight];
        case "trunk": return [pal.trunkRight, pal.trunkLeft, pal.trunkRight];
        case "leaf": return [pal.leafTop, pal.leafLeft, pal.leafRight];
        case "beacon": return [pal.gold, pal.goldDark, pal.gold];
        case "water": return [pal.waterTop, pal.waterLeft, pal.waterRight];
        default: return [pal.grassTop, pal.grassLeft, pal.grassRight];
      }
    };

    let island = "";
    cubes.forEach((c) => {
      const [sx, sy] = iso(c.x, c.y, c.z);
      const co = colorOf(c.kind);
      // 顶面颜色对石/土稍微统一；避免每个 cube 都太花
      const top = c.kind === "dirt" ? pal.dirtRight : co[0];
      island += cubeSVG(sx, sy, 1, top, co[1], co[2], c.kind === "water" ? 0.82 : null);
    });

    // ---------- 星空 ----------
    let stars = "";
    for (let i = 0; i < 90; i++) {
      const x = rand() * vbW, y = rand() * vbH * 0.72;
      const r = 0.5 + rand() * 1.2;
      const col = rand() < 0.14 ? pal.teal : pal.star;
      const op = 0.18 + rand() * 0.55;
      const delay = (rand() * 5).toFixed(2);
      stars += '<circle class="vox-star" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) +
        '" r="' + r.toFixed(2) + '" fill="' + col + '" fill-opacity="' + op.toFixed(2) +
        '" style="animation-delay:-' + delay + 's"/>';
    }

    // ---------- 光柱 ----------
    const [bx, by] = iso(beacon.x, beacon.y, beacon.h + 4);
    const beamTopY = Math.max(0, by - H / 2 - 235);
    const beam = '<rect x="' + (bx - 30).toFixed(1) + '" y="' + beamTopY.toFixed(1) +
      '" width="60" height="' + (by - H / 2 - beamTopY + 8).toFixed(1) +
      '" fill="url(#' + uid + '-beam)" filter="url(#' + uid + '-blur)" opacity="0.9"/>' +
      '<circle cx="' + bx.toFixed(1) + '" cy="' + (by - 18).toFixed(1) +
      '" r="120" fill="url(#' + uid + '-glow)"/>' +
      '<circle cx="' + bx.toFixed(1) + '" cy="' + (by - 18).toFixed(1) +
      '" r="9" fill="' + pal.gold + '" opacity="0.95"/>';

    // 悬浮小方块
    function mini(sx, sy, s, top, left, right) {
      return cubeSVG(sx, sy, s, top, left, right, null);
    }
    const floats = '<g class="vox-float">' +
      mini(96, 128, 0.42, pal.gold, pal.goldDark, pal.gold) +
      mini(628, 104, 0.34, pal.teal, "#2a8e86", pal.teal) +
      mini(650, 268, 0.28, pal.gold, pal.goldDark, pal.gold) +
      mini(72, 300, 0.26, pal.teal, "#2a8e86", pal.teal) +
      '</g>';

    const rings = '<g fill="none" stroke="' + pal.gold + '" stroke-opacity="0.14">' +
      '<ellipse cx="360" cy="305" rx="322" ry="92" transform="rotate(-16 360 305)"/>' +
      '<ellipse cx="360" cy="305" rx="262" ry="132" transform="rotate(14 360 305)" stroke-opacity="0.09"/>' +
      '<ellipse cx="360" cy="305" rx="210" ry="72" transform="rotate(-32 360 305)" stroke-opacity="0.1"/>' +
      '</g>';

    const shadow = '<ellipse cx="360" cy="505" rx="190" ry="30" fill="#000" opacity="0.5" filter="url(#' + uid + '-blur)"/>';

    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + vbW + ' ' + vbH +
      '" role="img" aria-label="' + ariaTitle + '" preserveAspectRatio="xMidYMid slice">' +
      '<defs>' +
      '<radialGradient id="' + uid + '-bg" cx="50%" cy="40%" r="78%">' +
      '<stop offset="0" stop-color="' + pal.bgGlow + '"/>' +
      '<stop offset="0.5" stop-color="' + pal.bg0 + '"/>' +
      '<stop offset="1" stop-color="' + pal.bg1 + '"/>' +
      '</radialGradient>' +
      '<radialGradient id="' + uid + '-glow">' +
      '<stop offset="0" stop-color="' + pal.gold + '" stop-opacity="0.55"/>' +
      '<stop offset="0.45" stop-color="' + pal.gold + '" stop-opacity="0.14"/>' +
      '<stop offset="1" stop-color="' + pal.gold + '" stop-opacity="0"/>' +
      '</radialGradient>' +
      '<linearGradient id="' + uid + '-beam" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + pal.gold + '" stop-opacity="0"/>' +
      '<stop offset="0.65" stop-color="' + pal.gold + '" stop-opacity="0.25"/>' +
      '<stop offset="1" stop-color="' + pal.gold + '" stop-opacity="0.7"/>' +
      '</linearGradient>' +
      '<filter id="' + uid + '-blur" x="-40%" y="-40%" width="180%" height="180%">' +
      '<feGaussianBlur stdDeviation="12"/>' +
      '</filter>' +
      '</defs>' +
      '<rect width="' + vbW + '" height="' + vbH + '" fill="url(#' + uid + '-bg)"/>' +
      stars + rings + shadow + beam +
      '<circle cx="' + bx.toFixed(1) + '" cy="' + (by - 18).toFixed(1) +
      '" r="78" fill="url(#' + uid + '-glow)" opacity="0.55"/>' +
      island + floats +
      '</svg>';

    return svg;
  }

  window.VoxelScene = {
    create: create,
    mount: function (el, opts) {
      if (!el) return;
      el.innerHTML = create(opts || {});
    }
  };
})();
