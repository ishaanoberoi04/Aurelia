import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { buildTowerScene, getFloorY, getTowerTopY } from './towerScene.js';
import { buildCutawaySceneManager } from './roomCutawayScene.js';

const CAMERA_PRESETS = {
  top: { pos: new THREE.Vector3(1.1, 16.5, 5.2), target: new THREE.Vector3(1.0, 0.2, -0.3) },
  angle: { pos: new THREE.Vector3(-8.4, 10.6, 12.6), target: new THREE.Vector3(1.2, 0.5, -0.5) },
  spa: { pos: new THREE.Vector3(2.8, 7.6, 6.2), target: new THREE.Vector3(3.5, 0.45, 0.4) },
  balcony: { pos: new THREE.Vector3(-2.1, 3.3, 5.6), target: new THREE.Vector3(-1.4, 0.9, -7.2) },
};

const RESTAURANT_PRESETS = {
  top: { pos: new THREE.Vector3(0.4, 16.4, 5.8), target: new THREE.Vector3(0.4, 0.2, 0.0) },
  angle: { pos: new THREE.Vector3(-9.6, 9.8, 12.8), target: new THREE.Vector3(0.4, 0.5, -0.4) },
  spa: { pos: new THREE.Vector3(3.8, 7.2, 4.2), target: new THREE.Vector3(0, 0.7, 0) },
  balcony: { pos: new THREE.Vector3(0, 4.2, 7.8), target: new THREE.Vector3(0, 0.9, -5.0) },
};

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export default function HotelStage({
  scrollProgressRef,
  selectedFloor,
  cameraPreset,
  onSelectFloor,
  onHoverFloor,
  onCutawayLegend,
}) {
  const containerRef = useRef(null);
  const callbacksRef = useRef({
    scrollProgressRef,
    onSelectFloor,
    onHoverFloor,
    onCutawayLegend,
  });
  const stateRef = useRef({
    selectedFloor,
    cameraPreset,
    hoveredFloor: -1,
    presetTransitionActive: false,
  });

  useEffect(() => {
    callbacksRef.current = {
      scrollProgressRef,
      onSelectFloor,
      onHoverFloor,
      onCutawayLegend,
    };
  }, [scrollProgressRef, onSelectFloor, onHoverFloor, onCutawayLegend]);

  // Sync reactive props into mutable animation ref without restarting WebGL
  useEffect(() => {
    const prev = stateRef.current.selectedFloor;
    stateRef.current.selectedFloor = selectedFloor;
    if (selectedFloor !== null && selectedFloor !== prev) {
      stateRef.current.presetTransitionActive = true;
    }
  }, [selectedFloor]);

  useEffect(() => {
    stateRef.current.cameraPreset = cameraPreset;
    stateRef.current.presetTransitionActive = true;
  }, [cameraPreset]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    // Environment Map for rich brushed gold & architectural glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    // Build both scenes sharing the single GPU context
    const tower = buildTowerScene();
    tower.scene.environment = envTex;

    const cutaway = buildCutawaySceneManager();
    cutaway.scene.environment = envTex;

    // Cameras
    const towerCam = new THREE.PerspectiveCamera(42, width / height, 0.1, 220);
    const towerTopY = getTowerTopY();
    towerCam.position.set(16, 17, 50);
    const towerTarget = new THREE.Vector3(-8.5, 19.5, 0);

    const cutawayCam = new THREE.PerspectiveCamera(44, width / height, 0.1, 140);
    cutawayCam.position.copy(CAMERA_PRESETS.top.pos);

    const controls = new OrbitControls(cutawayCam, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 5.5;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.copy(CAMERA_PRESETS.top.target);
    controls.enabled = false;
    controls.addEventListener('start', () => {
      stateRef.current.presetTransitionActive = false;
    });

    // Post-processing Composer with subtle champagne-gold Bloom
    const composer = new EffectComposer(renderer);
    const towerRenderPass = new RenderPass(tower.scene, towerCam);
    const cutawayRenderPass = new RenderPass(cutaway.scene, cutawayCam);
    cutawayRenderPass.enabled = false;

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.38, // restrained luxury bloom
      0.36,
      0.86
    );
    composer.addPass(towerRenderPass);
    composer.addPass(cutawayRenderPass);
    composer.addPass(bloomPass);

    // Raycaster for direct 3D building hover & click-to-cutaway
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-9, -9);
    const pointerScreen = { x: 0, y: 0 };

    function handlePointerMove(e) {
      if (stateRef.current.selectedFloor !== null) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerScreen.x = e.clientX;
      pointerScreen.y = e.clientY;

      raycaster.setFromCamera(pointer, towerCam);
      const hits = raycaster.intersectObjects(tower.pickableMeshes, false);
      if (hits.length > 0 && typeof hits[0].object.userData.floor === 'number') {
        const f = hits[0].object.userData.floor;
        stateRef.current.hoveredFloor = f;
        container.classList.add('is-hovering-floor');
        callbacksRef.current.onHoverFloor?.({ floor: f, x: pointerScreen.x, y: pointerScreen.y });
      } else if (stateRef.current.hoveredFloor !== -1) {
        stateRef.current.hoveredFloor = -1;
        container.classList.remove('is-hovering-floor');
        callbacksRef.current.onHoverFloor?.(null);
      }
    }

    function handleClick(e) {
      if (stateRef.current.selectedFloor !== null) return;
      // Ignore clicks on overlay buttons
      if (e.target !== renderer.domElement) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, towerCam);
      const hits = raycaster.intersectObjects(tower.pickableMeshes, false);
      if (hits.length > 0 && typeof hits[0].object.userData.floor === 'number') {
        callbacksRef.current.onSelectFloor?.(hits[0].object.userData.floor);
      }
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    renderer.domElement.addEventListener('click', handleClick);

    function handleResize() {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      towerCam.aspect = w / h;
      towerCam.updateProjectionMatrix();
      cutawayCam.aspect = w / h;
      cutawayCam.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    }
    window.addEventListener('resize', handleResize);

    // Animation loop
    const clock = new THREE.Clock();
    const desiredCamPos = new THREE.Vector3();
    const desiredTarget = new THREE.Vector3();
    const tmpPresetPos = new THREE.Vector3();
    const tmpPresetTarget = new THREE.Vector3();
    let rafId = 0;
    let lastCutawayFloor = null;
    let smoothScroll = 0;

    function animate() {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const activeCutaway = stateRef.current.selectedFloor;

      if (activeCutaway !== null) {
        // ---- CUTAWAY INTERIOR MODE ----
        towerRenderPass.enabled = false;
        cutawayRenderPass.enabled = true;
        controls.enabled = true;

        if (lastCutawayFloor !== activeCutaway) {
          const legend = cutaway.loadFloor(activeCutaway, elapsed);
          lastCutawayFloor = activeCutaway;
          callbacksRef.current.onCutawayLegend?.(legend);
          // Snap initial camera preset closer slightly so transition feels crisp
          const presets = activeCutaway === 0 ? RESTAURANT_PRESETS : CAMERA_PRESETS;
          const p = presets[stateRef.current.cameraPreset] || presets.top;
          cutawayCam.position.copy(p.pos).multiplyScalar(1.22);
          controls.target.copy(p.target);
          stateRef.current.presetTransitionActive = true;
        }

        if (stateRef.current.presetTransitionActive) {
          const presets = activeCutaway === 0 ? RESTAURANT_PRESETS : CAMERA_PRESETS;
          const p = presets[stateRef.current.cameraPreset] || presets.top;
          tmpPresetPos.copy(p.pos);
          tmpPresetTarget.copy(p.target);
          cutawayCam.position.lerp(tmpPresetPos, 0.085);
          controls.target.lerp(tmpPresetTarget, 0.085);
          if (cutawayCam.position.distanceTo(tmpPresetPos) < 0.06) {
            stateRef.current.presetTransitionActive = false;
          }
        }

        cutaway.update(elapsed);
        controls.update();
        bloomPass.strength = 0.28;
      } else {
        // ---- EXTERIOR 50-FLOOR TOWER MODE ----
        if (lastCutawayFloor !== null) {
          lastCutawayFloor = null;
          callbacksRef.current.onHoverFloor?.(null);
        }
        towerRenderPass.enabled = true;
        cutawayRenderPass.enabled = false;
        controls.enabled = false;
        bloomPass.strength = 0.42;

        // Smooth scroll interpolation
        const targetScroll = callbacksRef.current.scrollProgressRef.current || 0;
        smoothScroll += (targetScroll - smoothScroll) * 0.09;

        const isMobile = (container.clientWidth || window.innerWidth) < 980;
        const heroShiftX = isMobile ? 0 : -8.8; // shifts tower cleanly to RIGHT half of viewport

        // 0.00 -> 0.14 : Hero (building on right, full 50-floor elegance)
        // 0.14 -> 0.22 : Building glides to center & enlarges down at Ground Floor Restaurant
        // 0.22 -> 0.80 : Ascent smoothly from Floor 0 → Floor 50
        // 0.80 -> 1.00 : Tower pulls back & glides right for Booking + Restaurant finale
        const enterCenter = smoothstep(0.06, 0.2, smoothScroll);
        const exitToRight = smoothstep(0.79, 0.91, smoothScroll);
        const ascentT = clamp01((smoothScroll - 0.2) / 0.6);
        const currentFloorFloat = ascentT * 50;
        const currentFloorInt = Math.round(currentFloorFloat);

        // Compute target X framing: right -> center -> right
        const targetX = heroShiftX * (1 - enterCenter) + heroShiftX * 0.95 * exitToRight;

        // Compute target Y: mid-tower overview in hero -> Ground Floor -> Floor 50 -> mid-upper finale
        const ascentY = getFloorY(currentFloorFloat);
        const heroY = towerTopY * 0.56;
        const finaleY = towerTopY * 0.48;
        let targetY = heroY * (1 - enterCenter) + ascentY * enterCenter;
        targetY = targetY * (1 - exitToRight) + finaleY * exitToRight;

        // Camera distance & height: majestic full view -> close architectural zoom -> pull back
        const heroDist = isMobile ? 64 : 52;
        const closeDist = isMobile ? 25 : 21.5;
        const finaleDist = isMobile ? 62 : 48;
        let camDist = heroDist * (1 - enterCenter) + closeDist * enterCenter;
        camDist = camDist * (1 - exitToRight) + finaleDist * exitToRight;

        const camHeightOffset = 2.8 * (1 - enterCenter) + 1.8 * enterCenter - 0.5 * exitToRight;

        // Graceful orbital rotation as you scroll up the tower
        const angle =
          0.42 * (1 - enterCenter) +
          (0.32 + ascentT * Math.PI * 0.72) * enterCenter +
          Math.sin(elapsed * 0.14) * 0.08;

        desiredTarget.set(targetX, targetY, 0);
        desiredCamPos.set(
          Math.sin(angle) * camDist + targetX * 0.42,
          targetY + camHeightOffset,
          Math.cos(angle) * camDist
        );

        towerCam.position.lerp(desiredCamPos, 0.12);
        towerTarget.lerp(desiredTarget, 0.12);
        towerCam.lookAt(towerTarget);

        // Subtle living idle sway on the tower group
        tower.group.rotation.y = Math.sin(elapsed * 0.18) * 0.02;

        // Highlight active floor & show golden scanner ring during ascent chapter
        const showRing = smoothScroll >= 0.17 && smoothScroll <= 0.84;
        tower.setActiveFloorHighlight(currentFloorInt, stateRef.current.hoveredFloor, showRing);
        tower.update(elapsed);
      }

      composer.render();
    }

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('click', handleClick);
      controls.dispose();
      tower.dispose();
      cutaway.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`webgl-stage ${selectedFloor !== null ? 'is-cutaway' : ''}`}
      aria-label="Interactive 3D view of The Aurelia fifty-floor luxury hotel tower"
    />
  );
}
