import * as THREE from 'three';

// Procedural PBR Canvas Texture generators — zero external image dependencies,
// ultra-sharp architectural surfaces that render instantly with crisp mipmaps.

function makeCanvas(w = 512, h = 512) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext('2d') };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// 1. Grey Matte Porcelain Bathroom Tile (with fine grout lines & subtle stone grain)
export function createGreyMatteTileTextures(repeatX = 4, repeatY = 4) {
  const size = 512;
  const { canvas: cMap, ctx } = makeCanvas(size, size);
  const { canvas: cBump, ctx: bCtx } = makeCanvas(size, size);

  // Grout base
  ctx.fillStyle = '#25272b';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 4;
  const tw = size / cols;
  const th = size / rows;
  const grout = 4;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = 74 + Math.floor(Math.sin(r * 12.7 + c * 41.3) * 8);
      const x = c * tw + grout / 2;
      const y = r * th + grout / 2;
      const w = tw - grout;
      const h = th - grout;

      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, `rgb(${shade + 6}, ${shade + 7}, ${shade + 10})`);
      grad.addColorStop(0.5, `rgb(${shade}, ${shade + 1}, ${shade + 3})`);
      grad.addColorStop(1, `rgb(${shade - 5}, ${shade - 4}, ${shade - 2})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Subtle mineral speckles for authentic matte stone feel
      for (let i = 0; i < 65; i++) {
        const px = x + ((Math.sin(i * 19.3 + r * 7 + c * 3) * 0.5 + 0.5) * w);
        const py = y + ((Math.cos(i * 23.7 + r * 11 + c * 5) * 0.5 + 0.5) * h);
        const rad = 0.8 + (i % 3) * 0.6;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(15,17,20,0.06)';
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      bCtx.fillStyle = '#cfcfcf';
      bCtx.fillRect(x, y, w, h);
    }
  }

  return {
    map: finalizeTexture(cMap, { repeatX, repeatY, srgb: true }),
    bumpMap: finalizeTexture(cBump, { repeatX, repeatY, srgb: false }),
  };
}

// 2. Dark Smoked Walnut Herringbone Parquet Floor
export function createWalnutParquetTexture(repeatX = 4, repeatY = 4) {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#1b1410';
  ctx.fillRect(0, 0, size, size);

  const plankW = 64;
  const plankH = 16;
  for (let y = 0; y < size; y += plankH) {
    const offset = ((y / plankH) % 2) * (plankW / 2);
    for (let x = -plankW; x < size + plankW; x += plankW) {
      const seed = Math.sin(x * 0.13 + y * 0.41) * 1000;
      const frac = seed - Math.floor(seed);
      const r = 46 + Math.floor(frac * 24);
      const g = 33 + Math.floor(frac * 15);
      const b = 23 + Math.floor(frac * 10);

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x + offset + 1, y + 1, plankW - 2, plankH - 2);

      // Fine wood grain lines
      ctx.strokeStyle = `rgba(18,12,8,0.28)`;
      ctx.lineWidth = 1;
      for (let gLine = 3; gLine < plankH - 2; gLine += 4) {
        ctx.beginPath();
        ctx.moveTo(x + offset + 1, y + gLine);
        ctx.lineTo(x + offset + plankW - 2, y + gLine + (frac - 0.5) * 2);
        ctx.stroke();
      }
    }
  }
  return finalizeTexture(canvas, { repeatX, repeatY, srgb: true });
}

// 3. Nero Marquina Black & Gold-Veined Marble
export function createMarbleTexture({ dark = true, repeatX = 2, repeatY = 2 } = {}) {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);

  ctx.fillStyle = dark ? '#0d0e11' : '#e6e1d7';
  ctx.fillRect(0, 0, size, size);

  // Soft cloudy patches
  for (let i = 0; i < 20; i++) {
    const cx = ((Math.sin(i * 41.3) * 0.5 + 0.5) * size);
    const cy = ((Math.cos(i * 29.7) * 0.5 + 0.5) * size);
    const rad = 60 + (i % 5) * 35;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    grad.addColorStop(0, dark ? 'rgba(255,245,215,0.035)' : 'rgba(130,120,105,0.08)');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Diagonal marble veins
  for (let v = 0; v < 14; v++) {
    ctx.beginPath();
    let vx = (v * 57) % size;
    let vy = 0;
    ctx.moveTo(vx, vy);
    for (let step = 0; step < 26; step++) {
      vx += Math.sin(step * 0.7 + v * 1.9) * 18 + 12;
      vy += size / 24;
      ctx.lineTo(vx % size, vy);
    }
    ctx.strokeStyle = dark
      ? v % 3 === 0
        ? 'rgba(218,185,95,0.34)'
        : 'rgba(220,220,225,0.12)'
      : v % 3 === 0
        ? 'rgba(180,155,105,0.28)'
        : 'rgba(90,88,84,0.16)';
    ctx.lineWidth = v % 3 === 0 ? 1.6 : 0.9;
    ctx.stroke();
  }

  return finalizeTexture(canvas, { repeatX, repeatY, srgb: true });
}

// 4. Woven Luxury Area Rug Texture (Charcoal + Gold Border)
export function createLuxuryRugTexture() {
  const size = 512;
  const { canvas, ctx } = makeCanvas(size, size);
  ctx.fillStyle = '#262320';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven noise
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,250,240,0.03)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, 1.5);
  }
  for (let x = 0; x < size; x += 4) {
    ctx.fillStyle = 'rgba(212,175,55,0.025)';
    ctx.fillRect(x, 0, 1, size);
  }

  // Concentric champagne-gold Art Deco framing lines
  ctx.strokeStyle = 'rgba(212,175,55,0.52)';
  ctx.lineWidth = 6;
  ctx.strokeRect(22, 22, size - 44, size - 44);
  ctx.strokeStyle = 'rgba(212,175,55,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, size - 84, size - 84);

  return finalizeTexture(canvas, { srgb: true });
}

// 5. Skyscraper Lit Window Strip Texture (Exterior Tower Glass)
export function createTowerGlassTexture(seedOffset = 0) {
  const w = 512;
  const h = 128;
  const { canvas, ctx } = makeCanvas(w, h);
  const { canvas: eCanvas, ctx: eCtx } = makeCanvas(w, h);

  ctx.fillStyle = '#090c12';
  ctx.fillRect(0, 0, w, h);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const panes = 16;
  const pw = w / panes;

  for (let i = 0; i < panes; i++) {
    const hash = Math.sin((i + 1) * 29.7 + seedOffset * 71.3) * 10000;
    const r = hash - Math.floor(hash);
    const isLit = r > 0.42;

    // Glass pane base
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (isLit) {
      const warm = r > 0.72;
      grad.addColorStop(0, warm ? '#3b2b18' : '#1b2230');
      grad.addColorStop(0.55, warm ? '#c7974a' : '#7b6844');
      grad.addColorStop(1, warm ? '#6e4e20' : '#26231d');
      ctx.fillStyle = grad;
      ctx.fillRect(i * pw + 3, 12, pw - 6, h - 22);

      // Emissive interior glow
      const eGrad = eCtx.createLinearGradient(0, 12, 0, h - 10);
      eGrad.addColorStop(0, warm ? 'rgba(255,214,132,0.16)' : 'rgba(255,232,185,0.1)');
      eGrad.addColorStop(0.65, warm ? 'rgba(255,198,100,0.75)' : 'rgba(232,202,140,0.42)');
      eGrad.addColorStop(1, warm ? 'rgba(255,175,78,0.4)' : 'rgba(180,150,95,0.2)');
      eCtx.fillStyle = eGrad;
      eCtx.fillRect(i * pw + 4, 14, pw - 8, h - 26);

      // Curtain drapery silhouette
      eCtx.fillStyle = 'rgba(0,0,0,0.28)';
      eCtx.fillRect(i * pw + 4, 14, (pw - 8) * 0.16, h - 26);
      eCtx.fillRect(i * pw + pw - 4 - (pw - 8) * 0.16, 14, (pw - 8) * 0.16, h - 26);
    } else {
      grad.addColorStop(0, '#0a0f18');
      grad.addColorStop(0.5, '#121824');
      grad.addColorStop(1, '#080a0f');
      ctx.fillStyle = grad;
      ctx.fillRect(i * pw + 3, 12, pw - 6, h - 22);
    }

    // Thin dark bronze vertical mullion
    ctx.fillStyle = '#18140f';
    ctx.fillRect(i * pw, 0, 3, h);
  }

  return {
    map: finalizeTexture(canvas, { srgb: true }),
    emissiveMap: finalizeTexture(eCanvas, { srgb: true }),
  };
}

// 6. Distant City Building Glowing Facade Texture
export function createCityFacadeTexture() {
  const w = 128;
  const h = 256;
  const { canvas, ctx } = makeCanvas(w, h);
  ctx.fillStyle = '#040508';
  ctx.fillRect(0, 0, w, h);

  const cols = 8;
  const rows = 28;
  const cw = w / cols;
  const ch = h / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const hVal = Math.sin(r * 19.1 + c * 47.3) * 10000;
      const f = hVal - Math.floor(hVal);
      if (f > 0.62) {
        const hue = f > 0.86 ? '255,220,145' : f > 0.75 ? '205,218,245' : '255,190,115';
        const alpha = 0.35 + (f - 0.62) * 1.4;
        ctx.fillStyle = `rgba(${hue},${alpha.toFixed(2)})`;
        ctx.fillRect(c * cw + 3, r * ch + 3, cw - 6, ch - 5);
      }
    }
  }
  return finalizeTexture(canvas, { srgb: true });
}

// 7. Curved Balcony City Skyline Panorama Backdrop (visible beyond suite balcony!)
export function createNightSkylinePanorama() {
  const w = 1536;
  const h = 640;
  const { canvas, ctx } = makeCanvas(w, h);

  // Midnight sky to warm horizon haze
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#04050a');
  sky.addColorStop(0.38, '#080c17');
  sky.addColorStop(0.7, '#191418');
  sky.addColorStop(0.86, '#3a2718');
  sky.addColorStop(1, '#120d0c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Stars
  for (let s = 0; s < 140; s++) {
    const sx = ((Math.sin(s * 73.1) * 0.5 + 0.5) * w);
    const sy = ((Math.cos(s * 39.7) * 0.5 + 0.5) * (h * 0.45));
    const r = s % 9 === 0 ? 1.8 : 0.9;
    ctx.fillStyle = `rgba(255,248,225,${0.25 + (s % 5) * 0.14})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizon golden bloom glow
  const glow = ctx.createRadialGradient(w * 0.5, h * 0.85, 20, w * 0.5, h * 0.85, w * 0.52);
  glow.addColorStop(0, 'rgba(245, 194, 96, 0.34)');
  glow.addColorStop(0.5, 'rgba(180, 120, 48, 0.12)');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Layered silhouette skyscrapers with warm golden window grids
  const layers = [
    { count: 32, minH: 130, maxH: 300, color: '#0b0e16', winAlpha: 0.35 },
    { count: 24, minH: 160, maxH: 360, color: '#07090f', winAlpha: 0.65 },
  ];

  layers.forEach((layer, lIdx) => {
    for (let i = 0; i < layer.count; i++) {
      const seed = Math.sin(i * 41.9 + lIdx * 100) * 10000;
      const frac = seed - Math.floor(seed);
      const bw = 28 + Math.floor(frac * 58);
      const bh = layer.minH + Math.floor(((i * 37) % 100) / 100 * (layer.maxH - layer.minH));
      const bx = (i / layer.count) * w + (frac - 0.5) * 28;
      const by = h - bh;

      ctx.fillStyle = layer.color;
      ctx.fillRect(bx, by, bw, bh);

      // Spire on selected towers
      if (frac > 0.78) {
        ctx.fillStyle = layer.color;
        ctx.fillRect(bx + bw * 0.45, by - 46, 3, 46);
        ctx.fillStyle = 'rgba(255, 190, 95, 0.85)';
        ctx.beginPath();
        ctx.arc(bx + bw * 0.45 + 1.5, by - 46, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Roof gold strip
      if (frac > 0.62) {
        ctx.fillStyle = `rgba(232,190,95,${layer.winAlpha * 0.7})`;
        ctx.fillRect(bx + 2, by + 2, bw - 4, 2);
      }

      // Windows
      const cols = Math.max(3, Math.floor(bw / 9));
      const rows = Math.max(6, Math.floor(bh / 12));
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 0; c < cols; c++) {
          const wh = Math.sin(r * 13.7 + c * 29.1 + i * 7.3) * 1000;
          const wf = wh - Math.floor(wh);
          if (wf > 0.62) {
            ctx.fillStyle =
              wf > 0.84
                ? `rgba(255, 224, 152, ${layer.winAlpha})`
                : wf > 0.72
                  ? `rgba(218, 228, 250, ${layer.winAlpha * 0.65})`
                  : `rgba(255, 178, 92, ${layer.winAlpha * 0.85})`;
            ctx.fillRect(bx + 4 + c * ((bw - 8) / cols), by + 8 + r * 11, 3.5, 5);
          }
        }
      }
    }
  });

  // Soft golden river / avenue reflections at bottom
  for (let i = 0; i < 65; i++) {
    const lx = ((Math.sin(i * 19.3) * 0.5 + 0.5) * w);
    const ly = h - 18 + (i % 5) * 3;
    const lw = 12 + (i % 4) * 14;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,212,120,0.45)' : 'rgba(255,140,80,0.22)';
    ctx.fillRect(lx, ly, lw, 2);
  }

  return finalizeTexture(canvas, { srgb: true });
}

// 8. Soft Radial Glow Sprite Texture (for dust motes, candles, city bokeh)
export function createGlowSpriteTexture(innerColor = 'rgba(255,220,135,1)', outerColor = 'rgba(212,175,55,0)') {
  const size = 128;
  const { canvas, ctx } = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, 'rgba(235, 198, 102, 0.45)');
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 9. Jacuzzi Illuminated Ripple Water Texture
export function createJacuzziWaterTexture() {
  const size = 256;
  const { canvas, ctx } = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size * 0.65);
  grad.addColorStop(0, '#5ef2ea');
  grad.addColorStop(0.45, '#1b9aa6');
  grad.addColorStop(1, '#0c3b4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  for (let r = 24; r < size * 0.48; r += 24) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeTexture(canvas, { srgb: true });
}
