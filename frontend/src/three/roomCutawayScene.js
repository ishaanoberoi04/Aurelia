import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import {
  createCityFacadeTexture,
  createGlowSpriteTexture,
  createGreyMatteTileTextures,
  createJacuzziWaterTexture,
  createLuxuryRugTexture,
  createMarbleTexture,
  createNightSkylinePanorama,
  createWalnutParquetTexture,
} from './textures.js';

// Shared helper to place a simple rounded/box cushion or element
function makeBox(w, h, d, mat, x = 0, y = 0, z = 0, cast = false) {
  const geometry = mat.userData.fabric
    ? new RoundedBoxGeometry(w, h, d, 3, Math.min(0.12, h * 0.47))
    : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = true;
  return mesh;
}

function makePlanter(x, z, scale = 1, bronzeMat, leafMat) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * scale, 0.24 * scale, 0.56 * scale, 16), bronzeMat);
  pot.position.y = 0.28 * scale;
  g.add(pot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.045 * scale, 0.65 * scale, 8), bronzeMat);
  stem.position.y = 0.72 * scale;
  g.add(stem);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.24 * scale, 10, 8), leafMat);
    leaf.scale.set(0.8, 0.45, 1.35);
    leaf.position.set(Math.cos(a) * 0.19 * scale, (1.02 + (i % 2) * 0.14) * scale, Math.sin(a) * 0.19 * scale);
    leaf.rotation.y = -a;
    g.add(leaf);
  }
  return g;
}

// ===========================================================================
// 1. ULTRA-LUXURIOUS SUITE CUTAWAY (Floors 1 → 50)
// ===========================================================================
function buildSuiteInterior(floorNum) {
  const root = new THREE.Group();
  const isMid = floorNum >= 11;
  const isHigh = floorNum >= 21;
  const isSovereign = floorNum >= 31;
  const isPenthouse = floorNum >= 46;

  // Materials
  const parquetTex = createWalnutParquetTexture(3.6, 3.2);
  const woodFloorMat = new THREE.MeshStandardMaterial({
    map: parquetTex, bumpMap: parquetTex, bumpScale: 0.009,
    roughness: 0.42,
    metalness: 0.08,
  });

  const greyTile = createGreyMatteTileTextures(4.2, 5.2);
  const greyMatteFloorMat = new THREE.MeshStandardMaterial({
    map: greyTile.map,
    bumpMap: greyTile.bumpMap,
    bumpScale: 0.03,
    roughness: 0.84, // Genuine matte finish!
    metalness: 0.04,
  });

  const greyTileWall = createGreyMatteTileTextures(3.4, 2.2);
  const greyMatteWallMat = new THREE.MeshStandardMaterial({
    map: greyTileWall.map,
    bumpMap: greyTileWall.bumpMap,
    bumpScale: 0.025,
    roughness: 0.82,
    metalness: 0.04,
  });

  const darkMarbleTex = createMarbleTexture({ dark: true, repeatX: 2.2, repeatY: 2.2 });
  const neroMarbleMat = new THREE.MeshStandardMaterial({
    map: darkMarbleTex,
    roughness: 0.16,
    metalness: 0.25,
  });

  const whiteMarbleTex = createMarbleTexture({ dark: false, repeatX: 1.5, repeatY: 1.5 });
  const ceramicMat = new THREE.MeshStandardMaterial({
    map: whiteMarbleTex,
    color: '#ebe6dc',
    roughness: 0.22,
    metalness: 0.05,
  });

  const plasterWallMat = new THREE.MeshStandardMaterial({
    color: isPenthouse ? '#1b1816' : '#18171a',
    roughness: 0.86,
    metalness: 0.05,
  });

  const wallCapGoldMat = new THREE.MeshStandardMaterial({
    color: '#d4af37',
    metalness: 0.88,
    roughness: 0.26,
    emissive: '#382707',
    emissiveIntensity: 0.22,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    color: '#342318',
    roughness: 0.5,
    metalness: 0.1,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: '#e0bc56',
    metalness: 0.94,
    roughness: 0.2,
  });

  const darkBronzeMat = new THREE.MeshStandardMaterial({
    color: '#221c15',
    metalness: 0.82,
    roughness: 0.35,
  });

  const velvetMat = new THREE.MeshStandardMaterial({
    color: isPenthouse ? '#4a3d2b' : isHigh ? '#2f2924' : '#3a332d',
    roughness: 0.9,
    metalness: 0.02,
  });

  const boucleMat = new THREE.MeshStandardMaterial({
    color: '#dfd8ca',
    roughness: 0.94,
    metalness: 0.01,
  });

  const linenMat = new THREE.MeshStandardMaterial({
    color: '#efeae0',
    roughness: 0.88,
  });

  const throwMat = new THREE.MeshStandardMaterial({
    color: isPenthouse ? '#9c7d34' : '#2a2623',
    roughness: 0.92,
  });

  for (const fabric of [velvetMat, boucleMat, linenMat, throwMat]) {
    fabric.userData.fabric = true;
  }

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#bcd4e6',
    transparent: true,
    opacity: 0.24,
    roughness: 0.06,
    metalness: 0.12,
    depthWrite: false,
  });

  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d2',
    emissive: '#ffcf73',
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  const leafMat = new THREE.MeshStandardMaterial({ color: '#2b402c', roughness: 0.85 });

  // Outer architectural base plinth (cutaway slab)
  const slabBase = makeBox(12.0, 0.45, 13.4, darkBronzeMat, 0, -0.32, -1.0);
  root.add(slabBase);
  const slabEdge = makeBox(12.16, 0.06, 13.56, darkBronzeMat, 0, -0.09, -1.0);
  root.add(slabEdge);

  // -------------------------------------------------------------------------
  // Floor Zones: Bedroom/Lounge (Walnut) | Foyer (Nero Marble) | Bath (Grey Matte Tile) | Balcony
  // -------------------------------------------------------------------------
  const bedFloor = makeBox(6.8, 0.1, 9.0, woodFloorMat, -2.0, -0.05, 0.3);
  root.add(bedFloor);

  // Marble entry foyer pad
  const foyerFloor = makeBox(2.9, 0.11, 2.3, neroMarbleMat, -2.15, -0.045, 3.65);
  root.add(foyerFloor);

  // Right-side Bathroom: Grey matte porcelain tiles!
  const bathFloor = makeBox(4.0, 0.11, 9.0, greyMatteFloorMat, 3.4, -0.045, 0.3);
  root.add(bathFloor);

  // Subtle brass floor threshold strip between bedroom & grey-tile bathroom
  root.add(makeBox(0.08, 0.03, 9.0, brassMat, 1.4, 0.015, 0.3));

  // Balcony exterior floor slab extending toward skyline (-Z)
  const balconyMat = new THREE.MeshStandardMaterial({
    color: '#1b1d22',
    roughness: 0.72,
    metalness: 0.18,
  });
  const balconyFloor = makeBox(11.0, 0.14, 3.3, balconyMat, -0.0, -0.07, -5.85);
  root.add(balconyFloor);

  // Warm recessed balcony edge strip
  root.add(makeBox(10.8, 0.04, 0.06, warmGlowMat, 0, 0.02, -7.42));

  // -------------------------------------------------------------------------
  // Cutaway Low Architectural Walls (open top view with champagne brass caps)
  // -------------------------------------------------------------------------
  const wallH = 2.05;
  function addWall(w, d, x, z, mat = plasterWallMat, h = wallH) {
    const wall = makeBox(w, h, d, mat, x, h / 2, z);
    root.add(wall);
    const cap = makeBox(w + 0.03, 0.045, d + 0.03, wallCapGoldMat, x, h + 0.02, z);
    root.add(cap);
    return wall;
  }

  // Left outer wall (slightly lower so cutaway angle sees couch & TV clearly)
  addWall(0.24, 9.2, -5.4, 0.3, plasterWallMat, 1.85);
  // Right outer bathroom wall (grey matte tile interior feel)
  addWall(0.26, 9.2, 5.4, 0.3, greyMatteWallMat, 2.05);

  // Entrance South Wall (+Z = +4.8) with doorway gap at x = -2.9 .. -1.4
  addWall(2.4, 0.24, -4.2, 4.8, plasterWallMat, 1.9);
  addWall(6.8, 0.24, 2.0, 4.8, greyMatteWallMat, 1.9);

  // Bathroom Partition Wall (x = +1.4) with glass doorway opening at z = +1.5 .. +2.9
  addWall(0.22, 5.7, 1.4, -1.35, greyMatteWallMat, 2.0);
  addWall(0.22, 1.9, 1.4, 3.85, greyMatteWallMat, 2.0);
  // Frosted brass-framed bathroom pocket door track
  root.add(makeBox(0.06, 1.98, 1.38, glassMat, 1.4, 0.99, 2.2));
  root.add(makeBox(0.09, 0.06, 1.48, brassMat, 1.4, 1.99, 2.2));

  // Front Balcony Glass Wall (Z = -4.2) — sliding glass doors with open center passage!
  root.add(makeBox(3.4, 2.1, 0.12, glassMat, -3.7, 1.05, -4.2));
  root.add(makeBox(3.5, 2.1, 0.12, glassMat, 3.65, 1.05, -4.2));
  // Partially slid-open center glass panel
  root.add(makeBox(1.85, 2.1, 0.08, glassMat, -1.1, 1.05, -4.08));
  // Bronze mullions framing balcony glazing
  [-5.35, -2.05, 1.9, 5.35].forEach((mx) => {
    root.add(makeBox(0.12, 2.16, 0.16, darkBronzeMat, mx, 1.08, -4.2));
  });
  root.add(makeBox(10.8, 0.1, 0.18, brassMat, 0, 2.14, -4.2));

  // -------------------------------------------------------------------------
  // Animated Swinging Entrance Door (opens inward smoothly!)
  // -------------------------------------------------------------------------
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-2.95, 0, 4.76);
  // Heavy walnut door leaf
  const doorLeaf = makeBox(1.42, 1.98, 0.1, walnutMat, 0.71, 0.99, 0);
  doorPivot.add(doorLeaf);
  // Decorative vertical brass inlays on door
  doorPivot.add(makeBox(0.05, 1.72, 0.12, brassMat, 1.08, 0.99, 0));
  doorPivot.add(makeBox(0.18, 0.05, 0.18, brassMat, 1.24, 0.95, -0.05)); // lever handle
  root.add(doorPivot);

  // Brass door frame
  root.add(makeBox(0.1, 2.04, 0.28, brassMat, -2.98, 1.02, 4.8));
  root.add(makeBox(0.1, 2.04, 0.28, brassMat, -1.42, 1.02, 4.8));

  // -------------------------------------------------------------------------
  // MASTER BEDROOM (straight ahead from the open entrance door!)
  // -------------------------------------------------------------------------
  // Woven charcoal-gold Art Deco rug
  const rugTex = createLuxuryRugTexture();
  const rugMat = new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.96 });
  root.add(makeBox(4.35, 0.03, 3.85, rugMat, -2.05, 0.015, -0.65));

  // King Platform Bed Group (centered straight ahead of the entrance door)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.1, 0, -0.85);

  // Floating walnut base with warm underglow LED strip
  bedGroup.add(makeBox(2.85, 0.24, 3.05, walnutMat, 0, 0.16, 0));
  bedGroup.add(makeBox(2.55, 0.05, 2.75, warmGlowMat, 0, 0.03, 0));

  // Sculpted fluted champagne headboard (positioned on +Z? No! Facing balcony -Z so headboard sits at Z=+1.42 OR facing doorway!
  // Let's keep headboard against a low privacy screen/panel facing the balcony view so when walking in you see the inviting crisp bed straight ahead!)
  // Actually having headboard at left/right or at balcony side blocks view — best top-down composition: headboard on the far-left? No, headboard at z = +0.55 faces the skyline, OR headboard on z = -1.65 (no, blocks view of bed from door).
  // Put headboard at the entry-side low fluted plinth (height 0.92) — you walk in past the foyer and see the entire bed + skyline straight ahead!
  bedGroup.add(makeBox(3.15, 1.05, 0.24, velvetMat, 0, 0.525, 1.56));
  for (let i = -5; i <= 5; i++) {
    bedGroup.add(makeBox(0.03, 0.96, 0.26, brassMat, i * 0.26, 0.52, 1.56));
  }

  // Mattress & layered crisp ivory duvet
  bedGroup.add(makeBox(2.58, 0.34, 2.68, linenMat, 0, 0.42, 0.08));
  // Soft puffed duvet blanket covering bottom 2/3
  bedGroup.add(makeBox(2.64, 0.14, 1.85, linenMat, 0, 0.62, -0.3));
  // Folded gold/charcoal cashmere throw across foot of bed
  bedGroup.add(makeBox(2.68, 0.16, 0.62, throwMat, 0, 0.65, -0.92));

  // 4 layered plush pillows + 2 champagne accent cushions
  [-0.64, 0.64].forEach((px) => {
    const pBack = makeBox(0.95, 0.2, 0.52, linenMat, px, 0.68, 1.12);
    pBack.rotation.x = 0.25;
    bedGroup.add(pBack);
    const pFront = makeBox(0.76, 0.16, 0.4, velvetMat, px, 0.72, 0.76);
    pFront.rotation.x = 0.22;
    bedGroup.add(pFront);
  });

  // Twin floating walnut nightstands + warm glowing brass lamps
  [-1.95, 1.95].forEach((nx) => {
    bedGroup.add(makeBox(0.72, 0.32, 0.56, walnutMat, nx, 0.34, 1.24));
    bedGroup.add(makeBox(0.72, 0.025, 0.56, neroMarbleMat, nx, 0.51, 1.24));
    // Sculptural brass table lamp
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.24, 16), brassMat);
    base.position.set(nx, 0.64, 1.22);
    bedGroup.add(base);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 14), warmGlowMat);
    globe.position.set(nx, 0.84, 1.22);
    bedGroup.add(globe);
  });

  // Upholstered bench at foot of bed (facing skyline)
  bedGroup.add(makeBox(2.15, 0.26, 0.54, boucleMat, 0, 0.36, -1.78));
  [-0.9, 0.9].forEach((lx) => {
    bedGroup.add(makeBox(0.06, 0.24, 0.44, brassMat, lx, 0.12, -1.78));
  });

  root.add(bedGroup);

  // -------------------------------------------------------------------------
  // SMALL PLUSH COUCH ALONGSIDE THE BED + COFFEE TABLE
  // -------------------------------------------------------------------------
  const couchGroup = new THREE.Group();
  couchGroup.position.set(-4.58, 0, -0.85);
  // Base plinth
  couchGroup.add(makeBox(0.95, 0.14, 2.35, walnutMat, 0, 0.09, 0));
  // Bouclé seat cushion
  couchGroup.add(makeBox(0.88, 0.26, 2.15, boucleMat, 0.06, 0.29, 0));
  // Curved plush backrest along outer left wall
  couchGroup.add(makeBox(0.24, 0.56, 2.28, boucleMat, -0.32, 0.52, 0));
  // Armrests
  couchGroup.add(makeBox(0.82, 0.4, 0.2, boucleMat, 0.04, 0.42, -1.04));
  couchGroup.add(makeBox(0.82, 0.4, 0.2, boucleMat, 0.04, 0.42, 1.04));
  // Gold accent throw pillows
  const cp1 = makeBox(0.2, 0.28, 0.42, throwMat, -0.1, 0.52, -0.68);
  cp1.rotation.z = -0.25;
  couchGroup.add(cp1);
  const cp2 = makeBox(0.2, 0.28, 0.42, throwMat, -0.1, 0.52, 0.68);
  cp2.rotation.z = -0.25;
  couchGroup.add(cp2);
  root.add(couchGroup);

  // Round dark marble & brass coffee table beside the couch
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 24), neroMarbleMat);
  tableTop.position.set(-3.65, 0.4, -2.55);
  root.add(tableTop);
  const tableRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 10, 32), brassMat);
  tableRing.rotation.x = Math.PI / 2;
  tableRing.position.set(-3.65, 0.4, -2.55);
  root.add(tableRing);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.38, 16), brassMat);
  tableLeg.position.set(-3.65, 0.19, -2.55);
  root.add(tableLeg);

  // Penthouse champagne bucket on table!
  if (isHigh) {
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.19, 14), brassMat);
    bucket.position.set(-3.65, 0.52, -2.55);
    root.add(bucket);
    const bottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.04, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: '#1b3822', metalness: 0.4, roughness: 0.15 })
    );
    bottle.position.set(-3.65, 0.63, -2.55);
    root.add(bottle);
  }

  // -------------------------------------------------------------------------
  // SLEEK OLED TV & FLUTED MEDIA CONSOLE (along bedroom-bathroom wall facing bed & couch)
  // -------------------------------------------------------------------------
  const mediaGroup = new THREE.Group();
  mediaGroup.position.set(1.06, 0, -0.85);
  // Floating fluted walnut credenza
  mediaGroup.add(makeBox(0.44, 0.42, 2.35, walnutMat, 0, 0.34, 0));
  mediaGroup.add(makeBox(0.46, 0.03, 2.37, neroMarbleMat, 0, 0.56, 0));
  // Subtle linear fireplace strip on Horizon+ suites (Floors 11+)
  if (isMid) {
    const flameMat = new THREE.MeshStandardMaterial({
      color: '#ff9d3b',
      emissive: '#ff7b1a',
      emissiveIntensity: 2.2,
    });
    mediaGroup.add(makeBox(0.06, 0.16, 1.35, flameMat, -0.22, 0.35, 0));
  }
  // Wall-mounted frameless OLED TV screen facing left (-X)
  mediaGroup.add(makeBox(0.07, 1.02, 1.96, new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.08, metalness: 0.8 }), 0.16, 1.24, 0));
  const tvScreenGlow = new THREE.MeshStandardMaterial({
    color: '#1b263b',
    emissive: '#c29242',
    emissiveIntensity: 0.28,
    roughness: 0.12,
  });
  mediaGroup.add(makeBox(0.02, 0.94, 1.88, tvScreenGlow, 0.12, 1.24, 0));
  root.add(mediaGroup);

  // Entry Foyer accent console & wardrobe closet
  root.add(makeBox(0.62, 1.85, 2.3, walnutMat, -4.95, 0.925, 3.35));
  root.add(makeBox(0.03, 1.72, 2.15, brassMat, -4.63, 0.925, 3.35));
  if (isHigh) {
    // Wine credenza accent light
    root.add(makeBox(0.06, 1.4, 0.06, warmGlowMat, -4.6, 0.95, 2.5));
  }
  root.add(makePlanter(-0.4, 3.85, 1.0, darkBronzeMat, leafMat));

  // Optional floating sculptural gold ceiling halo on Sovereign / Penthouse tiers
  if (isSovereign) {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 10, 48), warmGlowMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(-2.1, 2.35, -0.85);
    root.add(halo);
  }

  // -------------------------------------------------------------------------
  // RIGHT SIDE — ULTRA-LUXURIOUS SPA BATHROOM (Grey Matte Tile, Tub, Jacuzzi, Rain Shower!)
  // -------------------------------------------------------------------------

  // 1) Freestanding Sculpted Oval Soaking Tub (near skyline glass corner)
  const tubGroup = new THREE.Group();
  tubGroup.position.set(3.85, 0, -2.55);
  const tubOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.62, 0.64, 32), ceramicMat);
  tubOuter.scale.set(1.05, 1, 1.45);
  tubOuter.position.y = 0.32;
  tubGroup.add(tubOuter);
  // Warm water inside soaking tub
  const tubWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.64, 28),
    new THREE.MeshStandardMaterial({ color: '#4cb6bd', emissive: '#176670', emissiveIntensity: 0.45, roughness: 0.08, metalness: 0.5 })
  );
  tubWater.rotation.x = -Math.PI / 2;
  tubWater.scale.set(1.0, 1.42, 1);
  tubWater.position.y = 0.58;
  tubGroup.add(tubWater);
  // Wooden bath caddy across soaking tub
  tubGroup.add(makeBox(1.36, 0.04, 0.28, walnutMat, 0, 0.65, 0));
  // Floor-mounted brushed brass tub filler faucet
  const fillerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.92, 10), brassMat);
  fillerStem.position.set(0.78, 0.46, -0.4);
  tubGroup.add(fillerStem);
  tubGroup.add(makeBox(0.28, 0.035, 0.04, brassMat, 0.64, 0.9, -0.4));
  root.add(tubGroup);

  // 2) Illuminated Recessed HYDRO-JACUZZI (center-right hero feature!)
  const jacuzziGroup = new THREE.Group();
  jacuzziGroup.position.set(3.95, 0, 0.35);
  // Raised grey matte tile surround deck
  jacuzziGroup.add(makeBox(2.35, 0.54, 2.55, greyMatteWallMat, 0, 0.27, 0));
  // Brass perimeter trim
  jacuzziGroup.add(makeBox(2.42, 0.04, 2.62, brassMat, 0, 0.54, 0));
  // Glowing aqua underwater LED rim
  const jacGlowMat = new THREE.MeshStandardMaterial({
    color: '#9afdf5',
    emissive: '#22d9d0',
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  jacuzziGroup.add(makeBox(1.88, 0.05, 2.08, jacGlowMat, 0, 0.51, 0));
  // Animated ripple water surface
  const jacWaterTex = createJacuzziWaterTexture();
  const jacWaterMat = new THREE.MeshStandardMaterial({
    map: jacWaterTex,
    emissive: '#1faeb8',
    emissiveIntensity: 0.85,
    roughness: 0.06,
    metalness: 0.4,
    transparent: true,
    opacity: 0.94,
  });
  const jacWater = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.98), jacWaterMat);
  jacWater.rotation.x = -Math.PI / 2;
  jacWater.position.y = 0.56;
  jacuzziGroup.add(jacWater);
  // Brass hydro-jets & pillow headrests
  [-0.55, 0.55].forEach((jz) => {
    const jet = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), brassMat);
    jet.position.set(0.86, 0.52, jz);
    jacuzziGroup.add(jet);
  });
  jacuzziGroup.add(makeBox(0.32, 0.14, 0.58, boucleMat, 0.98, 0.61, 0));
  // Underwater point light casting authentic luxury spa glow onto matte grey tiles!
  const jacLight = new THREE.PointLight('#38e8df', 2.8, 5.2, 1.5);
  jacLight.position.set(0, 1.05, 0);
  jacuzziGroup.add(jacLight);
  root.add(jacuzziGroup);

  // 3) Frameless Glass Walk-In Rain Shower (lower-right corner)
  const showerGroup = new THREE.Group();
  showerGroup.position.set(3.95, 0, 3.35);
  // Slightly recessed dark slate shower pan + brass linear drain
  showerGroup.add(makeBox(2.25, 0.06, 2.15, new THREE.MeshStandardMaterial({ color: '#272a2f', roughness: 0.88 }), 0, 0.03, 0));
  showerGroup.add(makeBox(0.08, 0.03, 1.75, brassMat, 0.9, 0.065, 0));
  // Built-in Nero Marquina shower bench
  showerGroup.add(makeBox(0.56, 0.44, 1.45, neroMarbleMat, 0.84, 0.25, 0));
  // Frameless glass divider panel
  showerGroup.add(makeBox(2.25, 1.98, 0.06, glassMat, 0, 0.99, -1.06));
  showerGroup.add(makeBox(2.28, 0.05, 0.09, brassMat, 0, 1.99, -1.06));
  // Overhead brushed brass rain showerhead
  const rainHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.48), brassMat);
  rainHead.position.set(0.05, 2.02, 0.1);
  showerGroup.add(rainHead);
  const rainArm = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.05, 10), brassMat);
  rainArm.rotation.z = Math.PI / 2;
  rainArm.position.set(0.58, 2.02, 0.1);
  showerGroup.add(rainArm);
  // Mixer dial + handheld wand on wall
  showerGroup.add(makeBox(0.08, 0.28, 0.14, brassMat, 1.08, 1.15, 0.1));
  root.add(showerGroup);

  // 4) Double Floating Nero Marquina Marble Vanity + Backlit Oval Brass Mirrors
  const vanityGroup = new THREE.Group();
  vanityGroup.position.set(1.88, 0, -1.45);
  vanityGroup.add(makeBox(0.68, 0.56, 3.05, walnutMat, 0, 0.58, 0));
  vanityGroup.add(makeBox(0.74, 0.07, 3.12, neroMarbleMat, 0, 0.89, 0));
  // Twin sculpted vessel sinks & brass gooseneck faucets
  [-0.78, 0.78].forEach((sz) => {
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.14, 24), ceramicMat);
    basin.position.set(0.02, 0.99, sz);
    vanityGroup.add(basin);
    const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.26, 10), brassMat);
    faucet.position.set(-0.22, 1.08, sz);
    vanityGroup.add(faucet);
    // Backlit oval mirror mounted along partition wall
    const mirrorGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 28), warmGlowMat);
    mirrorGlow.rotation.z = Math.PI / 2;
    mirrorGlow.scale.set(1.22, 1, 0.78);
    mirrorGlow.position.set(-0.34, 1.56, sz);
    vanityGroup.add(mirrorGlow);
    const mirrorGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.41, 0.05, 28),
      new THREE.MeshStandardMaterial({ color: '#1b2029', metalness: 0.96, roughness: 0.05 })
    );
    mirrorGlass.rotation.z = Math.PI / 2;
    mirrorGlass.scale.set(1.22, 1, 0.78);
    mirrorGlass.position.set(-0.32, 1.56, sz);
    vanityGroup.add(mirrorGlass);
  });
  // Rolled spa towels stack
  [-0.08, 0.08].forEach((tz) => {
    const towel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 12), linenMat);
    towel.rotation.z = Math.PI / 2;
    towel.position.set(0.08, 0.98, tz);
    vanityGroup.add(towel);
  });
  root.add(vanityGroup);

  // 5) Sculpted WC Alcove (discreet lower-left corner of bath)
  const wcGroup = new THREE.Group();
  wcGroup.position.set(2.02, 0, 3.85);
  wcGroup.add(makeBox(0.55, 0.76, 0.22, ceramicMat, -0.1, 0.46, 0.56));
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 18), ceramicMat);
  bowl.scale.set(1, 1, 1.32);
  bowl.position.set(-0.1, 0.24, 0.2);
  wcGroup.add(bowl);
  root.add(wcGroup);

  // Warm ambient brass towel rail
  root.add(makeBox(0.04, 0.9, 0.75, brassMat, 1.58, 1.15, 0.85));

  // -------------------------------------------------------------------------
  // PANORAMIC BALCONY (Lounge chairs, glowing lantern, glass balustrade, greenery)
  // -------------------------------------------------------------------------
  [-2.6, -0.8].forEach((cx, i) => {
    const chair = new THREE.Group();
    chair.position.set(cx, 0, -5.85);
    chair.rotation.y = i === 0 ? 0.35 : -0.35;
    chair.add(makeBox(0.86, 0.28, 0.82, darkBronzeMat, 0, 0.24, 0));
    chair.add(makeBox(0.8, 0.18, 0.76, boucleMat, 0, 0.4, 0));
    chair.add(makeBox(0.8, 0.46, 0.16, boucleMat, 0, 0.58, 0.34));
    root.add(chair);
  });
  // Small glowing lantern table between balcony chairs
  const bTable = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.38, 18), brassMat);
  bTable.position.set(-1.7, 0.19, -5.85);
  root.add(bTable);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 12), warmGlowMat);
  lantern.position.set(-1.7, 0.5, -5.85);
  root.add(lantern);

  // Balcony second lounge spot outside the soaking tub!
  root.add(makeBox(1.55, 0.24, 0.74, boucleMat, 3.2, 0.24, -5.9));
  root.add(makePlanter(-4.85, -6.55, 1.15, darkBronzeMat, leafMat));
  root.add(makePlanter(4.85, -6.55, 1.15, darkBronzeMat, leafMat));

  // Frameless glass balcony railing with brushed gold handrail
  root.add(makeBox(10.8, 1.04, 0.06, glassMat, 0, 0.52, -7.42));
  root.add(makeBox(10.9, 0.065, 0.1, brassMat, 0, 1.06, -7.42));
  root.add(makeBox(0.06, 1.04, 3.2, glassMat, -5.4, 0.52, -5.82));
  root.add(makeBox(0.06, 1.04, 3.2, glassMat, 5.4, 0.52, -5.82));
  root.add(makeBox(0.1, 0.065, 3.3, brassMat, -5.4, 1.06, -5.82));
  root.add(makeBox(0.1, 0.065, 3.3, brassMat, 5.4, 1.06, -5.82));

  // Warm interior lights giving rich gold vs cool spa contrast!
  const bedLight = new THREE.PointLight('#ffd38b', 5.2, 11, 1.3);
  bedLight.position.set(-2.1, 3.6, -0.5);
  root.add(bedLight);

  const foyerLight = new THREE.PointLight('#ffc86b', 3.0, 7, 1.5);
  foyerLight.position.set(-2.2, 3.0, 3.4);
  root.add(foyerLight);

  const bathWarmLight = new THREE.PointLight('#ffe2ad', 3.6, 8, 1.4);
  bathWarmLight.position.set(2.8, 3.4, -1.6);
  root.add(bathWarmLight);

  // Return animatable hooks
  return {
    root,
    animate(elapsed, openProgress) {
      // Swing entrance door smoothly inward as cutaway opens!
      const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, openProgress)), 3);
      doorPivot.rotation.y = eased * 1.18;
      // Subtle jacuzzzi underwater LED breathe + texture ripple shift
      jacWaterTex.offset.x = Math.sin(elapsed * 0.6) * 0.03;
      jacWaterTex.offset.y = elapsed * 0.025;
      jacLight.intensity = 2.6 + Math.sin(elapsed * 2.1) * 0.38;
      jacGlowMat.emissiveIntensity = 1.4 + Math.sin(elapsed * 2.1) * 0.25;
    },
    legend: [
      { label: 'Entrance Door (Open)' },
      { label: 'King Bedroom' },
      { label: 'Bouclé Couch & OLED TV' },
      { label: 'Matte Grey Spa Bath' },
      { label: 'Soaking Tub & Jacuzzi' },
      { label: 'Glass Rain Shower' },
      { label: 'City-View Balcony' },
    ],
  };
}

// ===========================================================================
// 2. GROUND FLOOR RESTAURANT CUTAWAY ("NOIR ATELIER" — Floor 0)
// ===========================================================================
function buildRestaurantInterior() {
  const root = new THREE.Group();

  const marbleDarkTex = createMarbleTexture({ dark: true, repeatX: 3.5, repeatY: 3.0 });
  const floorMat = new THREE.MeshStandardMaterial({ map: marbleDarkTex, roughness: 0.16, metalness: 0.35 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e2be58', metalness: 0.94, roughness: 0.2 });
  const bronzeMat = new THREE.MeshStandardMaterial({ color: '#221b14', metalness: 0.85, roughness: 0.32 });
  const walnutMat = new THREE.MeshStandardMaterial({ color: '#332217', roughness: 0.48 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: '#421d23', roughness: 0.88 }); // Deep oxblood velvet booths
  const creamVelvetMat = new THREE.MeshStandardMaterial({ color: '#dcd2be', roughness: 0.9 });
  const onyxGlowMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a8',
    emissive: '#e8a838',
    emissiveIntensity: 1.55,
    roughness: 0.25,
  });
  const warmLampMat = new THREE.MeshStandardMaterial({
    color: '#fff6da',
    emissive: '#ffcf6e',
    emissiveIntensity: 2.3,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#c8dce8',
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    depthWrite: false,
  });

  // Grand dining hall marble slab
  root.add(makeBox(13.8, 0.45, 11.4, bronzeMat, 0, -0.32, 0));
  root.add(makeBox(13.4, 0.1, 10.6, floorMat, 0, -0.05, 0));
  root.add(makeBox(13.5, 0.05, 10.7, brassMat, 0, -0.08, 0));

  // Cutaway colonnade perimeter low walls
  const addLow = (w, d, x, z) => {
    root.add(makeBox(w, 1.75, d, bronzeMat, x, 0.875, z));
    root.add(makeBox(w + 0.04, 0.05, d + 0.04, brassMat, x, 1.77, z));
  };
  addLow(0.24, 10.6, -6.7, 0);
  addLow(0.24, 10.6, 6.7, 0);
  addLow(5.0, 0.24, -4.2, 5.25);
  addLow(5.0, 0.24, 4.2, 5.25);

  // Double Entrance Doors swinging open at bottom
  const dLeft = new THREE.Group();
  dLeft.position.set(-1.65, 0, 5.25);
  dLeft.add(makeBox(1.5, 1.8, 0.1, walnutMat, 0.75, 0.9, 0));
  dLeft.add(makeBox(0.06, 1.4, 0.12, brassMat, 1.25, 0.9, 0));
  root.add(dLeft);

  const dRight = new THREE.Group();
  dRight.position.set(1.65, 0, 5.25);
  dRight.add(makeBox(1.5, 1.8, 0.1, walnutMat, -0.75, 0.9, 0));
  dRight.add(makeBox(0.06, 1.4, 0.12, brassMat, -1.25, 0.9, 0));
  root.add(dRight);

  // Host marble podium near entry
  root.add(makeBox(1.1, 0.98, 0.55, walnutMat, 0, 0.49, 3.65));
  root.add(makeBox(1.18, 0.05, 0.62, brassMat, 0, 1.0, 3.65));

  // Centerpiece Illuminated Circular Golden Bar!
  const barRing = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.34, 18, 48), onyxGlowMat);
  barRing.rotation.x = Math.PI / 2;
  barRing.position.set(0, 0.92, 0.05);
  root.add(barRing);
  const barBase = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.98, 0.88, 42, 1, true), bronzeMat);
  barBase.position.set(0, 0.44, 0.05);
  root.add(barBase);
  // Central glowing liquor sculpture tower
  const bottleTower = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.72, 1.95, 24), brassMat);
  bottleTower.position.set(0, 0.98, 0.05);
  root.add(bottleTower);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.035, 10, 48), warmLampMat);
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, 2.3, 0.05);
  root.add(halo);

  // Velvet barstools around golden bar
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const sx = Math.cos(a) * 2.48;
    const sz = 0.05 + Math.sin(a) * 2.48;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.62, 10), brassMat);
    leg.position.set(sx, 0.31, sz);
    root.add(leg);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.14, 14), velvetMat);
    seat.position.set(sx, 0.66, sz);
    root.add(seat);
  }

  // Candlelit Round Fine-Dining Tables
  const tablePositions = [
    [-4.6, 2.6],
    [-4.6, 0.2],
    [-4.6, -2.1],
    [4.6, 2.6],
    [4.6, 0.2],
    [4.6, -2.1],
    [-2.4, -3.5],
    [2.4, -3.5],
  ];

  tablePositions.forEach(([tx, tz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.2, 0.72, 12), brassMat);
    leg.position.set(tx, 0.36, tz);
    root.add(leg);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.05, 24), creamVelvetMat);
    top.position.set(tx, 0.74, tz);
    root.add(top);
    // Warm brass table candle lamp
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.22, 12), warmLampMat);
    lamp.position.set(tx, 0.88, tz);
    root.add(lamp);
    // 4 surrounding velvet chairs
    for (let c = 0; c < 4; c++) {
      const ca = (c / 4) * Math.PI * 2 + Math.PI / 4;
      const ch = makeBox(0.38, 0.44, 0.38, velvetMat, tx + Math.cos(ca) * 0.92, 0.24, tz + Math.sin(ca) * 0.92);
      root.add(ch);
    }
  });

  // Curved Back Glass Wine Vault (upper left)
  root.add(makeBox(3.4, 1.9, 1.25, walnutMat, -4.4, 0.95, -4.55));
  root.add(makeBox(3.42, 1.9, 0.08, glassMat, -4.4, 0.95, -3.9));
  for (let wx = -5.6; wx <= -3.2; wx += 0.6) {
    root.add(makeBox(0.06, 1.72, 0.08, onyxGlowMat, wx, 0.95, -4.3));
  }

  // Open Chef's Tasting Counter (upper right)
  root.add(makeBox(3.8, 0.96, 1.0, marbleDarkTex ? bronzeMat : walnutMat, 4.1, 0.48, -4.4));
  root.add(makeBox(3.9, 0.06, 1.1, brassMat, 4.1, 0.98, -4.4));
  root.add(makeBox(3.4, 0.08, 0.16, warmLampMat, 4.1, 1.85, -4.55));

  // Front Panoramic Glass Terrace over reflecting pool
  root.add(makeBox(13.2, 1.05, 0.08, glassMat, 0, 0.525, -5.25));
  root.add(makeBox(13.3, 0.06, 0.12, brassMat, 0, 1.06, -5.25));

  // Warm Restaurant Lighting
  const barLight = new THREE.PointLight('#ffcc6b', 6.5, 16, 1.3);
  barLight.position.set(0, 3.8, 0.2);
  root.add(barLight);
  const leftLight = new THREE.PointLight('#ffb75e', 3.4, 10, 1.4);
  leftLight.position.set(-4.6, 3.1, 0.6);
  root.add(leftLight);
  const rightLight = new THREE.PointLight('#ffb75e', 3.4, 10, 1.4);
  rightLight.position.set(4.6, 3.1, 0.6);
  root.add(rightLight);

  return {
    root,
    animate(elapsed, openProgress) {
      const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, openProgress)), 3);
      dLeft.rotation.y = -eased * 1.15;
      dRight.rotation.y = eased * 1.15;
      barLight.intensity = 6.2 + Math.sin(elapsed * 1.8) * 0.45;
    },
    legend: [
      { label: 'Grand Marble Entry' },
      { label: 'Illuminated Gold Bar' },
      { label: 'Velvet Banquettes' },
      { label: 'Glass Wine Vault' },
      { label: "Chef's Tasting Pass" },
    ],
  };
}

// ===========================================================================
// MAIN CUTAWAY SCENE MANAGER
// ===========================================================================
export function buildCutawaySceneManager() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#040508');
  scene.fog = new THREE.Fog('#090e17', 23, 49);

  // Studio + twilight lighting
  const hemi = new THREE.HemisphereLight('#c6b89e', '#0c0d14', 0.65);
  scene.add(hemi);

  const keyDir = new THREE.DirectionalLight('#ffecd2', 2.3);
  keyDir.position.set(9, 16, 11);
  scene.add(keyDir);

  const rimDir = new THREE.DirectionalLight('#ffd8a6', 0.48);
  rimDir.position.set(-10, 10, -8);
  scene.add(rimDir);

  const skylineBackLight = new THREE.DirectionalLight('#5c7bb8', 0.75);
  skylineBackLight.position.set(0, 7, -14);
  scene.add(skylineBackLight);

  // Curved Nighttime City Skyline Panorama behind Balcony (-Z)!
  const skyTex = createNightSkylinePanorama();
  const backdrop = new THREE.Mesh(
    new THREE.CylinderGeometry(28, 28, 18, 48, 1, true, Math.PI * 0.62, Math.PI * 0.76),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })
  );
  backdrop.position.set(0, 3.2, 2);
  scene.add(backdrop);

  // 3D distant glowing skyline towers flanking outside the balcony for parallax!
  const cityTex = createCityFacadeTexture();
  const cityMat = new THREE.MeshStandardMaterial({
    map: cityTex,
    emissive: '#ffcf7a',
    emissiveMap: cityTex,
    emissiveIntensity: 0.12,
    envMapIntensity: 0.04,
    color: '#070a12',
    roughness: 0.5,
  });
  const outerCity = new THREE.Group();
  const towerSpecs = [
    [-12, -16, 3.2, 16, 3.2],
    [-7.5, -18, 2.8, 21, 2.8],
    [-2.5, -19.5, 3.4, 15, 3.2],
    [3.0, -18.5, 2.9, 23, 2.9],
    [8.2, -17, 3.6, 18, 3.2],
    [13, -15, 3.0, 14, 3.0],
  ];
  towerSpecs.forEach(([x, z, w, h, d]) => {
    const t = makeBox(w, h, d, cityMat, x, -4 + h / 2 - 6, z);
    outerCity.add(t);
  });
  scene.add(outerCity);

  // Subtle ambient golden bokeh dust motes above the suite
  const moteGeo = new THREE.BufferGeometry();
  const moteCount = 60;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 20;
    motePos[i * 3 + 1] = 0.5 + Math.random() * 6;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteTex = createGlowSpriteTexture();
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({
      size: 0.28,
      map: moteTex,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  scene.add(motes);

  let activeContent = null;
  let activeFloor = null;
  let openStartTime = 0;

  function loadFloor(floorNum, elapsed) {
    if (activeFloor === floorNum && activeContent) return activeContent.legend;
    if (activeContent) {
      scene.remove(activeContent.root);
      activeContent.root.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
      });
    }
    activeFloor = floorNum;
    openStartTime = elapsed;
    activeContent = floorNum === 0 ? buildRestaurantInterior() : buildSuiteInterior(floorNum);
    activeContent.root.traverse(obj => {
      if (obj.isMesh && !obj.material.transparent) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    scene.add(activeContent.root);
    // Subtle city horizon shift as floor elevation rises (higher floors look down over the city!)
    backdrop.position.y = 4.2 - (floorNum / 50) * 3.4;
    outerCity.position.y = -(floorNum / 50) * 4.5;
    return activeContent.legend;
  }

  function update(elapsed) {
    if (activeContent) {
      const openProgress = Math.min(1, Math.max(0, (elapsed - openStartTime) / 1.15));
      activeContent.animate(elapsed, openProgress);
    }
  }

  function dispose() {
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach(m => {
          for (const value of Object.values(m)) if (value?.isTexture) value.dispose();
          m.dispose();
        });
      }
    });
  }

  return { scene, keyDir, loadFloor, update, dispose };
}
