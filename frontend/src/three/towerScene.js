import * as THREE from 'three';
import {
  createCityFacadeTexture,
  createGlowSpriteTexture,
  createMarbleTexture,
  createTowerGlassTexture,
} from './textures.js';

export const FLOOR_HEIGHT = 0.64;
export const PODIUM_HEIGHT = 2.55;

export function getFloorY(floor) {
  if (floor <= 0) return PODIUM_HEIGHT * 0.52;
  return PODIUM_HEIGHT + (floor - 0.5) * FLOOR_HEIGHT;
}

export function getTowerTopY() {
  return PODIUM_HEIGHT + 50 * FLOOR_HEIGHT;
}

export function getFloorFootprint(floor) {
  if (floor === 0) return { w: 8.6, d: 8.6 };
  if (floor <= 12) return { w: 6.2, d: 6.2 };
  if (floor <= 24) return { w: 5.55, d: 5.55 };
  if (floor <= 36) return { w: 4.95, d: 4.95 };
  if (floor <= 45) return { w: 4.35, d: 4.35 };
  return { w: 3.75, d: 3.75 };
}

export function buildTowerScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040406');
  scene.fog = new THREE.FogExp2('#040406', 0.011);

  const group = new THREE.Group();
  scene.add(group);

  // Materials
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: '#090a0e',
    metalness: 0.72,
    roughness: 0.24,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: '#2c2317',
    metalness: 0.88,
    roughness: 0.3,
  });

  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: '#d9b54d',
    metalness: 0.94,
    roughness: 0.2,
    emissive: '#3d2c08',
    emissiveIntensity: 0.25,
  });

  const warmEmissiveGold = new THREE.MeshStandardMaterial({
    color: '#ffefc2',
    emissive: '#e5b84b',
    emissiveIntensity: 1.9,
    roughness: 0.15,
    metalness: 0.2,
  });

  const brightBeaconMat = new THREE.MeshStandardMaterial({
    color: '#fff7d6',
    emissive: '#ffd573',
    emissiveIntensity: 3.2,
    roughness: 0.1,
  });

  const marbleDarkTex = createMarbleTexture({ dark: true, repeatX: 4, repeatY: 4 });
  const plazaMat = new THREE.MeshStandardMaterial({
    map: marbleDarkTex,
    color: '#101014',
    metalness: 0.55,
    roughness: 0.18,
  });

  // 3 slight glass texture variations so floors look organically lit
  const glassVariations = [
    createTowerGlassTexture(1.3),
    createTowerGlassTexture(4.7),
    createTowerGlassTexture(9.1),
  ];

  // -------------------------------------------------------------------------
  // Lighting — Moody Obsidian Studio + Warm Champagne Rim
  // -------------------------------------------------------------------------
  const ambient = new THREE.AmbientLight('#8a8274', 0.45);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight('#ffebc2', 1.85);
  keyLight.position.set(22, 46, 26);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#d4af37', 1.35);
  rimLight.position.set(-24, 30, -18);
  scene.add(rimLight);

  const coolFill = new THREE.DirectionalLight('#5c73a8', 0.55);
  coolFill.position.set(-18, 12, 22);
  scene.add(coolFill);

  const restaurantGlow = new THREE.PointLight('#ffbf5e', 4.5, 18, 1.4);
  restaurantGlow.position.set(0, 1.8, 4.8);
  group.add(restaurantGlow);

  const crownGlow = new THREE.PointLight('#ffd87a', 5.5, 22, 1.4);
  crownGlow.position.set(0, getTowerTopY() + 2.8, 0);
  group.add(crownGlow);

  // -------------------------------------------------------------------------
  // Ground Plaza & Reflecting Pool
  // -------------------------------------------------------------------------
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(52, 54, 0.4, 64), plazaMat);
  plaza.position.y = -0.2;
  scene.add(plaza);

  // Concentric brushed gold plaza inlay rings
  [7.2, 9.8, 13.4].forEach((radius, idx) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius, radius + (idx === 1 ? 0.14 : 0.08), 64),
      warmEmissiveGold
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.018;
    group.add(ring);
  });

  // Grand entrance reflecting pool in front of podium
  const poolMat = new THREE.MeshStandardMaterial({
    color: '#071018',
    metalness: 0.92,
    roughness: 0.06,
    emissive: '#0c1a22',
    emissiveIntensity: 0.4,
  });
  const pool = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.08, 3.4), poolMat);
  pool.position.set(0, 0.04, 7.6);
  group.add(pool);

  const poolRim = new THREE.Mesh(new THREE.BoxGeometry(7.55, 0.12, 3.72), darkBronzeMat);
  poolRim.position.set(0, 0.02, 7.6);
  group.add(poolRim);

  // -------------------------------------------------------------------------
  // Ground Floor Podium — "NOIR ATELIER" Grand Restaurant (Floor 0)
  // -------------------------------------------------------------------------
  const pickableMeshes = [];
  const floorHighlightMaterials = new Map();

  const podiumGroup = new THREE.Group();
  podiumGroup.userData.floor = 0;

  // Base plinth step
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.34, 10.2), obsidianMat);
  plinth.position.y = 0.17;
  podiumGroup.add(plinth);

  // Double-height glowing glass dining hall core
  const restGlassMat = new THREE.MeshStandardMaterial({
    color: '#1b140d',
    emissive: '#ffb84d',
    emissiveIntensity: 0.55,
    metalness: 0.5,
    roughness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const restCore = new THREE.Mesh(new THREE.BoxGeometry(8.2, PODIUM_HEIGHT - 0.5, 8.2), restGlassMat);
  restCore.position.y = 0.34 + (PODIUM_HEIGHT - 0.5) / 2;
  restCore.userData.floor = 0;
  podiumGroup.add(restCore);
  pickableMeshes.push(restCore);
  floorHighlightMaterials.set(0, restGlassMat);

  // Interior golden chandelier glow cylinders visible behind glass
  for (let cx = -2.2; cx <= 2.2; cx += 2.2) {
    const chand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.25, 0.26, 16), brightBeaconMat);
    chand.position.set(cx, 2.0, 2.4);
    podiumGroup.add(chand);
  }

  // Grand classical-modern brass colonnades wrapping the restaurant
  const colGeo = new THREE.BoxGeometry(0.24, PODIUM_HEIGHT - 0.2, 0.24);
  for (let side = 0; side < 4; side++) {
    const sideGroup = new THREE.Group();
    sideGroup.rotation.y = (side * Math.PI) / 2;
    for (let x = -4.2; x <= 4.2; x += 1.4) {
      const col = new THREE.Mesh(colGeo, brushedGoldMat);
      col.position.set(x, PODIUM_HEIGHT / 2 + 0.08, 4.35);
      sideGroup.add(col);
    }
    podiumGroup.add(sideGroup);
  }

  // Restaurant overhanging cornice canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.28, 9.4), obsidianMat);
  canopy.position.y = PODIUM_HEIGHT;
  podiumGroup.add(canopy);

  const canopyGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(9.58, 0.09, 9.58), warmEmissiveGold);
  canopyGoldTrim.position.y = PODIUM_HEIGHT + 0.06;
  podiumGroup.add(canopyGoldTrim);

  // Entrance marquee portico
  const marquee = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 2.1), obsidianMat);
  marquee.position.set(0, 1.85, 5.15);
  podiumGroup.add(marquee);
  const marqueeTrim = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.06, 2.2), warmEmissiveGold);
  marqueeTrim.position.set(0, 1.96, 5.15);
  podiumGroup.add(marqueeTrim);

  // Warm uplight bollards framing the plaza entrance
  [-3.8, -1.9, 1.9, 3.8].forEach((bx) => {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.65, 10), darkBronzeMat);
    bollard.position.set(bx, 0.32, 5.9);
    podiumGroup.add(bollard);
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), brightBeaconMat);
    bulb.position.set(bx, 0.62, 5.9);
    podiumGroup.add(bulb);
  });

  group.add(podiumGroup);

  // -------------------------------------------------------------------------
  // 50 Individually Interactive Luxury Floors (Floors 1 → 50)
  // -------------------------------------------------------------------------
  const floorMeshes = [];

  for (let f = 1; f <= 50; f++) {
    const { w, d } = getFloorFootprint(f);
    const yCenter = getFloorY(f);
    const texVar = glassVariations[f % glassVariations.length];

    const floorMat = new THREE.MeshStandardMaterial({
      map: texVar.map,
      emissive: new THREE.Color('#ffda8f'),
      emissiveMap: texVar.emissiveMap,
      emissiveIntensity: 0.72,
      metalness: 0.78,
      roughness: 0.16,
    });

    const coreMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, FLOOR_HEIGHT - 0.11, d),
      floorMat
    );
    coreMesh.position.y = yCenter;
    coreMesh.userData.floor = f;
    group.add(coreMesh);
    pickableMeshes.push(coreMesh);
    floorMeshes.push(coreMesh);
    floorHighlightMaterials.set(f, floorMat);

    // Architectural slab spandrel ring
    const isBandFloor = f % 5 === 0 || f === 1;
    const isSetback = f === 12 || f === 24 || f === 36 || f === 45;
    const slabH = isSetback ? 0.18 : 0.11;
    const overhang = isSetback ? 0.42 : isBandFloor ? 0.2 : 0.1;

    const slabMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w + overhang, slabH, d + overhang),
      isBandFloor || isSetback ? brushedGoldMat : obsidianMat
    );
    slabMesh.position.y = yCenter + FLOOR_HEIGHT * 0.5 - slabH * 0.5;
    slabMesh.userData.floor = f;
    group.add(slabMesh);

    // Subtle illuminated champagne hairline on every 5th floor & setbacks
    if (isBandFloor || isSetback) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(w + overhang + 0.04, 0.032, d + overhang + 0.04),
        warmEmissiveGold
      );
      strip.position.y = yCenter + FLOOR_HEIGHT * 0.5;
      group.add(strip);
    }

    // Exterior corner chamfer gold blades rising up each tier
    const cornerOffsetX = w * 0.5 + 0.04;
    const cornerOffsetZ = d * 0.5 + 0.04;
    if (f % 2 === 1) {
      [
        [-cornerOffsetX, -cornerOffsetZ],
        [cornerOffsetX, -cornerOffsetZ],
        [-cornerOffsetX, cornerOffsetZ],
        [cornerOffsetX, cornerOffsetZ],
      ].forEach(([cx, cz]) => {
        const rib = new THREE.Mesh(
          new THREE.BoxGeometry(0.16, FLOOR_HEIGHT * 2, 0.16),
          brushedGoldMat
        );
        rib.position.set(cx, yCenter + FLOOR_HEIGHT * 0.5, cz);
        group.add(rib);
      });
    }
  }

  // Vertical slender architectural center fins on all 4 facades for Art Deco drama
  const tierSpans = [
    { min: 1, max: 12, w: 6.2 },
    { min: 13, max: 24, w: 5.55 },
    { min: 25, max: 36, w: 4.95 },
    { min: 37, max: 45, w: 4.35 },
    { min: 46, max: 50, w: 3.75 },
  ];

  tierSpans.forEach((tier) => {
    const yBottom = PODIUM_HEIGHT + (tier.min - 1) * FLOOR_HEIGHT;
    const yTop = PODIUM_HEIGHT + tier.max * FLOOR_HEIGHT;
    const h = yTop - yBottom;
    const midY = (yBottom + yTop) / 2;

    for (let side = 0; side < 4; side++) {
      const finHolder = new THREE.Group();
      finHolder.rotation.y = (side * Math.PI) / 2;
      [-tier.w * 0.28, 0, tier.w * 0.28].forEach((fx) => {
        const fin = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, h, 0.18),
          darkBronzeMat
        );
        fin.position.set(fx, midY, tier.w * 0.5 + 0.08);
        finHolder.add(fin);
      });
      group.add(finHolder);
    }
  });

  // -------------------------------------------------------------------------
  // Art Deco Crown & Illuminated Gold Spire (Above Floor 50)
  // -------------------------------------------------------------------------
  const topY = getTowerTopY();
  const crownBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.0, 3.2), obsidianMat);
  crownBase.position.y = topY + 0.5;
  group.add(crownBase);

  const crownLantern = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.65, 2.3), brushedGoldMat);
  crownLantern.position.y = topY + 1.8;
  group.add(crownLantern);

  const lanternGlow = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.0, 2.42), warmEmissiveGold);
  lanternGlow.position.y = topY + 1.85;
  group.add(lanternGlow);

  const crownCap = new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.8, 4), obsidianMat);
  crownCap.rotation.y = Math.PI / 4;
  crownCap.position.y = topY + 4.0;
  group.add(crownCap);

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.16, 6.2, 12), brushedGoldMat);
  spire.position.y = topY + 7.2;
  group.add(spire);

  const spireTip = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), brightBeaconMat);
  spireTip.position.y = topY + 10.35;
  group.add(spireTip);

  // -------------------------------------------------------------------------
  // Active Floor Floating Golden Scanner Ring
  // -------------------------------------------------------------------------
  const scannerRingGroup = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ffe89c',
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const scannerSquare = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1, 0, -1),
      new THREE.Vector3(1, 0, -1),
      new THREE.Vector3(1, 0, 1),
      new THREE.Vector3(-1, 0, 1),
    ]),
    new THREE.LineBasicMaterial({ color: '#ffdf78', transparent: true, opacity: 0.95 })
  );
  scannerRingGroup.add(scannerSquare);

  // Subtle translucent halo plate on active floor
  const scannerHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 2.25),
    new THREE.MeshBasicMaterial({
      color: '#d4af37',
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  scannerHalo.rotation.x = -Math.PI / 2;
  scannerRingGroup.add(scannerHalo);

  // Corner brackets
  const bracketGeo = new THREE.BoxGeometry(0.28, 0.08, 0.28);
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([bx, bz]) => {
    const corner = new THREE.Mesh(bracketGeo, ringMat);
    corner.position.set(bx, 0, bz);
    scannerRingGroup.add(corner);
  });

  scannerRingGroup.position.y = getFloorY(0);
  scannerRingGroup.visible = false;
  group.add(scannerRingGroup);

  // -------------------------------------------------------------------------
  // Surrounding Nocturnal Skyline (Instanced dark city towers)
  // -------------------------------------------------------------------------
  const cityTex = createCityFacadeTexture();
  const cityMat = new THREE.MeshStandardMaterial({
    map: cityTex,
    emissive: '#ffd58a',
    emissiveMap: cityTex,
    emissiveIntensity: 0.35,
    color: '#080b12',
    metalness: 0.65,
    roughness: 0.45,
  });

  const cityCount = 86;
  const cityInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, cityCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < cityCount; i++) {
    const angle = (i / cityCount) * Math.PI * 2 + (Math.sin(i * 11.3) * 0.16);
    const ringDist = 20 + ((i * 17) % 34);
    const bw = 2.6 + (i % 5) * 0.9;
    const bd = 2.6 + ((i * 3) % 5) * 0.85;
    const bh = 6 + ((i * 23) % 24);
    dummy.position.set(Math.cos(angle) * ringDist, bh / 2 - 0.1, Math.sin(angle) * ringDist - 4);
    dummy.scale.set(bw, bh, bd);
    dummy.rotation.y = (i % 4) * (Math.PI / 8);
    dummy.updateMatrix();
    cityInst.setMatrixAt(i, dummy.matrix);
  }
  cityInst.instanceMatrix.needsUpdate = true;
  scene.add(cityInst);

  // -------------------------------------------------------------------------
  // Floating Golden Dust Motes (Atmospheric Luxury Depth)
  // -------------------------------------------------------------------------
  const moteCount = 160;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const r = 5.5 + Math.random() * 14;
    const a = Math.random() * Math.PI * 2;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = Math.random() * (topY + 12);
    motePos[i * 3 + 2] = Math.sin(a) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteTex = createGlowSpriteTexture();
  const moteMat = new THREE.PointsMaterial({
    size: 0.36,
    map: moteTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  scene.add(motes);

  // State updaters
  let lastHighlighted = -1;
  let lastHovered = -1;

  function setActiveFloorHighlight(activeFloor, hoveredFloor = -1, showRing = false) {
    scannerRingGroup.visible = showRing;
    if (showRing) {
      const fp = getFloorFootprint(activeFloor);
      const targetY = getFloorY(activeFloor);
      scannerRingGroup.position.y += (targetY - scannerRingGroup.position.y) * 0.22;
      const sx = fp.w * 0.56;
      const sz = fp.d * 0.56;
      scannerRingGroup.scale.x += (sx - scannerRingGroup.scale.x) * 0.22;
      scannerRingGroup.scale.z += (sz - scannerRingGroup.scale.z) * 0.22;
    }

    if (lastHighlighted !== activeFloor || lastHovered !== hoveredFloor) {
      // Reset previous
      [lastHighlighted, lastHovered].forEach((f) => {
        if (f >= 0 && floorHighlightMaterials.has(f)) {
          floorHighlightMaterials.get(f).emissiveIntensity = f === 0 ? 0.55 : 0.72;
        }
      });
      if (activeFloor >= 0 && floorHighlightMaterials.has(activeFloor)) {
        floorHighlightMaterials.get(activeFloor).emissiveIntensity = activeFloor === 0 ? 1.15 : 1.55;
      }
      if (hoveredFloor >= 0 && floorHighlightMaterials.has(hoveredFloor)) {
        floorHighlightMaterials.get(hoveredFloor).emissiveIntensity = hoveredFloor === 0 ? 1.4 : 2.1;
      }
      lastHighlighted = activeFloor;
      lastHovered = hoveredFloor;
    }
  }

  function update(elapsed) {
    // Pulse crown beacon gently
    spireTip.scale.setScalar(1 + Math.sin(elapsed * 2.4) * 0.16);
    brightBeaconMat.emissiveIntensity = 2.6 + Math.sin(elapsed * 2.4) * 0.7;

    // Float motes softly upward
    const arr = moteGeo.attributes.position.array;
    for (let i = 1; i < arr.length; i += 3) {
      arr[i] += 0.008;
      if (arr[i] > topY + 12) arr[i] = 0.5;
    }
    moteGeo.attributes.position.needsUpdate = true;
  }

  function dispose() {
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m.dispose());
      }
    });
  }

  return {
    scene,
    group,
    pickableMeshes,
    setActiveFloorHighlight,
    update,
    dispose,
  };
}
