import * as THREE from './vendor/three.module.js';

(() => {
  const canvas = document.getElementById('hero3d');
  if (!canvas) return;

  // --- 1. RENDERER & SCENE ---
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch {
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 0.15, 7.6);

  // --- 2. PROCEDURAL STUDIO ENVIRONMENT MAP (PBR REFLECTIONS) ---
  function buildStudioEnv() {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x070605);

    const softboxMatGold = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
    const softboxMatCool = new THREE.MeshBasicMaterial({ color: 0xdbeafe });
    const softboxMatWarm = new THREE.MeshBasicMaterial({ color: 0xd4a441 });

    const strip1 = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), softboxMatGold);
    strip1.position.set(5, 4, 4);
    strip1.lookAt(0, 0, 0);
    envScene.add(strip1);

    const strip2 = new THREE.Mesh(new THREE.PlaneGeometry(8, 12), softboxMatCool);
    strip2.position.set(-6, 2, 3);
    strip2.lookAt(0, 0, 0);
    envScene.add(strip2);

    const strip3 = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.5), softboxMatWarm);
    strip3.position.set(0, -5, -4);
    strip3.lookAt(0, 0, 0);
    envScene.add(strip3);

    const rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  scene.environment = buildStudioEnv();

  // Studio Lights
  const ambient = new THREE.AmbientLight(0xfff4dc, 0.45);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfff5e0, 2.4);
  keyLight.position.set(4.5, 5.5, 5.0);
  scene.add(keyLight);

  const rimGold = new THREE.SpotLight(0xf3c969, 18, 20, Math.PI / 4, 0.5, 1.2);
  rimGold.position.set(-4.5, 3.2, -3.5);
  scene.add(rimGold);

  const rimCool = new THREE.PointLight(0x93c5fd, 4.5, 14);
  rimCool.position.set(3.8, -2.5, -3.0);
  scene.add(rimCool);

  // --- 3. HELPER: SQUIRCLE ROUNDED SHAPE ---
  function createRoundedRectShape(w, h, r) {
    const shape = new THREE.Shape();
    const x = -w / 2;
    const y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    return shape;
  }

  // --- 4. PROCEDURAL TEXTURES (OLED SCREEN & LOGIC BOARD PCB) ---
  function createOledScreenTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext('2d');

    // Deep OLED obsidian-gold luxury wallpaper
    const grad = ctx.createRadialGradient(256, 280, 30, 256, 520, 620);
    grad.addColorStop(0, '#473313');
    grad.addColorStop(0.38, '#1e1509');
    grad.addColorStop(0.75, '#090807');
    grad.addColorStop(1, '#040303');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 1024);

    // Subtle golden orbital waves
    ctx.strokeStyle = 'rgba(229, 193, 123, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      ctx.ellipse(256, 520 + i * 16, 170 + i * 18, 280 + i * 22, (i * 0.12), 0, Math.PI * 2);
      ctx.stroke();
    }

    // Glowing gold core ring
    const ringGrad = ctx.createLinearGradient(96, 360, 416, 680);
    ringGrad.addColorStop(0, '#f7df9c');
    ringGrad.addColorStop(0.5, '#b8892c');
    ringGrad.addColorStop(1, '#f3d285');
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(256, 510, 124, 0, Math.PI * 2);
    ctx.stroke();

    // Dynamic Island
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.roundRect(176, 36, 160, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.arc(306, 56, 8, 0, Math.PI * 2);
    ctx.fill();

    // Lockscreen Time & Date
    ctx.fillStyle = 'rgba(247, 241, 229, 0.72)';
    ctx.font = '600 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SELASA · MG STORE FLAGSHIP', 256, 146);

    ctx.fillStyle = '#f7f1e5';
    ctx.font = '800 132px sans-serif';
    ctx.fillText('09:41', 256, 266);

    // Center Emblem text inside gold ring
    ctx.fillStyle = '#f5da94';
    ctx.font = '700 28px sans-serif';
    ctx.fillText('MG STORE', 256, 505);
    ctx.fillStyle = 'rgba(247, 241, 229, 0.7)';
    ctx.font = '500 18px monospace';
    ctx.fillText('20/20 QC PASSED', 256, 538);

    // Glass QC Widget at bottom
    ctx.fillStyle = 'rgba(20, 16, 12, 0.78)';
    ctx.strokeStyle = 'rgba(229, 193, 123, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(48, 760, 416, 132, 28);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.font = '700 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('● HARDWARE DIAGNOSTIC: OK', 78, 808);
    ctx.fillStyle = '#d6cbb8';
    ctx.font = '500 18px sans-serif';
    ctx.fillText('True Tone · Face ID · All Operator', 78, 842);
    ctx.fillStyle = '#e5c17b';
    ctx.fillText('BUY · SELL · TRADE · SERVICE', 78, 872);

    // Home bar
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.roundRect(176, 980, 160, 8, 4);
    ctx.fill();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function createPcbTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#0b0e0c';
    ctx.fillRect(0, 0, 512, 1024);

    // Gold circuit traces
    ctx.strokeStyle = 'rgba(212, 164, 65, 0.42)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 38; i += 1) {
      const x1 = 40 + ((i * 47) % 430);
      const y1 = 40 + ((i * 83) % 920);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + 50, y1);
      ctx.lineTo(x1 + 80, y1 + 30);
      ctx.lineTo(x1 + 80, y1 + 95);
      ctx.stroke();
      ctx.fillStyle = '#e5c17b';
      ctx.beginPath();
      ctx.arc(x1, y1, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // EMI Shield blocks
    const blocks = [
      [60, 90, 190, 210, 'A17 / SNAPDRAGON SOC'],
      [270, 120, 180, 150, '5G BASEBAND RF'],
      [60, 330, 390, 130, 'NAND 256GB · LPDDR5X'],
      [80, 520, 350, 180, 'PMIC POWER & CHARGING IC']
    ];
    for (const [bx, by, bw, bh, label] of blocks) {
      ctx.fillStyle = '#1b1d1e';
      ctx.strokeStyle = '#6b7280';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e5c17b';
      ctx.font = '700 16px monospace';
      ctx.fillText(label, bx + 16, by + bh / 2 + 6);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // --- 5. BUILD 4-LAYER SMARTPHONE ASSEMBLY ---
  const phoneRoot = new THREE.Group();
  scene.add(phoneRoot);

  const W = 2.05;
  const H = 4.25;
  const R = 0.34;

  // Shared Finish Materials (morphable!)
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x22201e,
    metalness: 0.92,
    roughness: 0.24
  });

  const backGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x141312,
    metalness: 0.25,
    roughness: 0.38,
    clearcoat: 0.45,
    clearcoatRoughness: 0.25
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe5c17b,
    metalness: 0.95,
    roughness: 0.18
  });

  // LAYER A: CHASSIS & PRO CAMERA MODULE (Back)
  const chassisGroup = new THREE.Group();
  phoneRoot.add(chassisGroup);

  const bodyShape = createRoundedRectShape(W, H, R);
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 5,
    curveSegments: 24
  });
  bodyGeo.center();
  const chassisMesh = new THREE.Mesh(bodyGeo, titaniumMat);
  chassisGroup.add(chassisMesh);

  // Back frosted glass plate
  const backPlateGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(W - 0.08, H - 0.08, R - 0.03), {
    depth: 0.02,
    bevelEnabled: false,
    curveSegments: 20
  });
  backPlateGeo.center();
  const backPlate = new THREE.Mesh(backPlateGeo, backGlassMat);
  backPlate.position.z = -0.115;
  chassisGroup.add(backPlate);

  // Side tactile buttons
  const btnGeo = new THREE.BoxGeometry(0.05, 0.38, 0.07);
  const powerBtn = new THREE.Mesh(btnGeo, goldAccentMat);
  powerBtn.position.set(W / 2 + 0.035, 0.55, 0);
  chassisGroup.add(powerBtn);

  const volUp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.3, 0.07), goldAccentMat);
  volUp.position.set(-W / 2 - 0.035, 0.75, 0);
  const volDn = volUp.clone();
  volDn.position.y = 0.32;
  chassisGroup.add(volUp, volDn);

  // Pro Camera Island (Back top-right in world when looking at back -> x > 0, y > 0)
  const camIslandGroup = new THREE.Group();
  camIslandGroup.position.set(0.42, 1.32, -0.14);
  chassisGroup.add(camIslandGroup);

  const islandGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.96, 1.12, 0.22), {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 3
  });
  islandGeo.center();
  const islandMesh = new THREE.Mesh(islandGeo, backGlassMat);
  camIslandGroup.add(islandMesh);

  const sapphireMat = new THREE.MeshPhysicalMaterial({
    color: 0x050814,
    metalness: 0.1,
    roughness: 0.05,
    transmission: 0.35,
    ior: 1.77,
    clearcoat: 1.0
  });

  const lensCoords = [
    [0.22, 0.28],
    [0.22, -0.28],
    [-0.22, 0.0]
  ];
  for (const [lx, ly] of lensCoords) {
    const barrel = new THREE.Group();
    barrel.position.set(lx, ly, -0.045);

    const outerRing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.07, 32),
      goldAccentMat
    );
    outerRing.rotation.x = Math.PI / 2;
    barrel.add(outerRing);

    const innerWell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.175, 0.075, 32),
      new THREE.MeshStandardMaterial({ color: 0x050507, roughness: 0.6 })
    );
    innerWell.rotation.x = Math.PI / 2;
    barrel.add(innerWell);

    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.082, 32),
      sapphireMat
    );
    glass.rotation.x = Math.PI / 2;
    barrel.add(glass);

    const glint = new THREE.Mesh(
      new THREE.RingGeometry(0.04, 0.075, 24),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.DoubleSide })
    );
    glint.position.z = -0.044;
    barrel.add(glint);

    camIslandGroup.add(barrel);
  }

  // Flash + LiDAR
  const flashMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.05, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 })
  );
  flashMesh.rotation.x = Math.PI / 2;
  flashMesh.position.set(-0.22, 0.34, -0.03);
  camIslandGroup.add(flashMesh);

  const lidarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.2 })
  );
  lidarMesh.rotation.x = Math.PI / 2;
  lidarMesh.position.set(-0.22, -0.34, -0.03);
  camIslandGroup.add(lidarMesh);

  // LAYER B: BATTERY & MAGSAFE WIRELESS COIL (Internal)
  const batteryGroup = new THREE.Group();
  phoneRoot.add(batteryGroup);

  const battMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 2.55, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x161618, metalness: 0.45, roughness: 0.45 })
  );
  battMesh.position.set(-0.08, -0.32, 0);
  batteryGroup.add(battMesh);

  const magCoil = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.045, 16, 48),
    goldAccentMat
  );
  magCoil.position.set(0, -0.1, 0.045);
  batteryGroup.add(magCoil);

  const magTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.34, 0.04),
    goldAccentMat
  );
  magTail.position.set(0, -0.92, 0.045);
  batteryGroup.add(magTail);

  // LAYER C: LOGIC BOARD & IC ARRAY (Internal)
  const pcbGroup = new THREE.Group();
  phoneRoot.add(pcbGroup);

  const pcbMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 3.65, 0.045),
    new THREE.MeshStandardMaterial({
      map: createPcbTexture(),
      metalness: 0.65,
      roughness: 0.32
    })
  );
  pcbGroup.add(pcbMesh);

  // Diagnostic holographic wireframe frame (visible when exploded)
  const holoMat = new THREE.MeshBasicMaterial({
    color: 0xe5c17b,
    wireframe: true,
    transparent: true,
    opacity: 0
  });
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.008, 8, 64), holoMat);
  pcbGroup.add(holoRing);

  // LAYER D: FRONT SUPER RETINA OLED DISPLAY
  const screenGroup = new THREE.Group();
  phoneRoot.add(screenGroup);

  const bezelGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(W - 0.06, H - 0.06, R - 0.02), {
    depth: 0.025,
    bevelEnabled: false,
    curveSegments: 24
  });
  bezelGeo.center();
  const bezelMesh = new THREE.Mesh(
    bezelGeo,
    new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.15, metalness: 0.2 })
  );
  screenGroup.add(bezelMesh);

  const oledGeo = new THREE.PlaneGeometry(W - 0.18, H - 0.18);
  const oledMat = new THREE.MeshPhysicalMaterial({
    map: createOledScreenTexture(),
    emissive: new THREE.Color(0xffffff),
    emissiveMap: null,
    roughness: 0.07,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05
  });
  oledMat.emissiveMap = oledMat.map;
  oledMat.emissiveIntensity = 0.52;
  const oledMesh = new THREE.Mesh(oledGeo, oledMat);
  oledMesh.position.z = 0.016;
  screenGroup.add(oledMesh);

  // --- 6. AMBIENT GOLDEN PARTICLES & PEDESTAL RING ---
  const particleCount = 70;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i += 1) {
    pPos[i * 3] = (Math.random() - 0.5) * 7.5;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xf3d78e,
    size: 0.038,
    transparent: true,
    opacity: 0.65
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  const pedestalRing = new THREE.Mesh(
    new THREE.RingGeometry(1.45, 1.49, 64),
    new THREE.MeshBasicMaterial({ color: 0xd4a441, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
  );
  pedestalRing.rotation.x = Math.PI / 2;
  pedestalRing.position.y = -2.45;
  scene.add(pedestalRing);

  // --- 7. INTERACTIVE PRESETS (CAMERA FLY-TO + EXPLODE + FINISHES) ---
  const PRESETS = {
    studio: {
      rotX: -0.1,
      rotY: -0.52,
      camZ: 7.4,
      camX: 0,
      camY: 0.1,
      explode: 0,
      caption: 'MODE 360° STUDIO · Geser untuk memutar unit 360° secara real-time'
    },
    exploded: {
      rotX: 0.18,
      rotY: -1.04,
      camZ: 9.1,
      camX: 0.1,
      camY: 0.15,
      explode: 1,
      caption: 'MODE X-RAY EXPLODED · 4 Lapisan Hardware: OLED · Logic IC · Baterai · Titanium Chassis'
    },
    camera: {
      rotX: 0.14,
      rotY: Math.PI - 0.38,
      camZ: 5.5,
      camX: -0.25,
      camY: 0.85,
      explode: 0,
      caption: 'INSPEKSI OPTIK · Lensa Utama, Ultrawide, OIS & Sensor LiDAR Lulus Uji 100%'
    },
    display: {
      rotX: -0.04,
      rotY: 0.18,
      camZ: 6.2,
      camX: 0,
      camY: 0.12,
      explode: 0,
      caption: 'INSPEKSI LAYAR & BIOMETRIK · True Tone, Multi-Touch & Face ID Responsif'
    }
  };

  const FINISHES = {
    obsidian: { frame: 0x22201e, glass: 0x141312, accent: 0xe5c17b },
    gold: { frame: 0xc5a267, glass: 0x2b2215, accent: 0xf7df9c },
    titanium: { frame: 0x8e8b84, glass: 0x2b2b2d, accent: 0xe5e0d5 },
    pacific: { frame: 0x223447, glass: 0x131d29, accent: 0x93c5fd }
  };

  let targetRotX = PRESETS.studio.rotX;
  let targetRotY = PRESETS.studio.rotY;
  let currRotX = targetRotX;
  let currRotY = targetRotY;
  let targetCam = new THREE.Vector3(0, 0.1, 7.4);
  let targetExplode = 0;
  let currExplode = 0;
  let autoSpin = true;

  const hudCaption = document.getElementById('hudCaption');

  function applyPreset(key) {
    const p = PRESETS[key] || PRESETS.studio;
    targetRotX = p.rotX;
    targetRotY = p.rotY;
    targetCam.set(p.camX, p.camY, p.camZ);
    targetExplode = p.explode;
    autoSpin = key === 'studio';
    if (hudCaption) hudCaption.textContent = p.caption;

    document.querySelectorAll('[data-3d-mode]').forEach((btn) => {
      btn.classList.toggle('on', btn.getAttribute('data-3d-mode') === key);
    });
  }

  function applyFinish(key) {
    const f = FINISHES[key] || FINISHES.obsidian;
    titaniumMat.color.setHex(f.frame);
    backGlassMat.color.setHex(f.glass);
    goldAccentMat.color.setHex(f.accent);
    document.querySelectorAll('[data-3d-finish]').forEach((btn) => {
      btn.classList.toggle('on', btn.getAttribute('data-3d-finish') === key);
    });
  }

  // Expose global hook so Service HP / QC cards can also trigger 3D X-Ray!
  window.mgStoreSet3DMode = applyPreset;

  document.addEventListener('click', (e) => {
    const modeBtn = e.target.closest('[data-3d-mode]');
    if (modeBtn) {
      applyPreset(modeBtn.getAttribute('data-3d-mode'));
      return;
    }
    const finBtn = e.target.closest('[data-3d-finish]');
    if (finBtn) {
      applyFinish(finBtn.getAttribute('data-3d-finish'));
    }
  });

  // --- 8. POINTER DRAG 360° ORBIT ---
  let isDragging = false;
  let prevX = 0;
  let prevY = 0;

  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    autoSpin = false;
    prevX = e.clientX;
    prevY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;
    targetRotY += dx * 0.011;
    targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + dy * 0.008));
  });

  const endDrag = () => { isDragging = false; };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  // --- 9. RESIZE & VISIBILITY-GATED 60FPS RENDER LOOP ---
  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(280, rect.width);
    const h = Math.max(320, rect.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  let isVisible = true;
  if ('IntersectionObserver' in window) {
    const visObs = new IntersectionObserver((entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.02 });
    visObs.observe(canvas);
  }

  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible) return;

    const t = clock.getElapsedTime();

    if (autoSpin && !isDragging) {
      targetRotY = PRESETS.studio.rotY + Math.sin(t * 0.55) * 0.34;
    }

    currRotX += (targetRotX - currRotX) * 0.08;
    currRotY += (targetRotY - currRotY) * 0.08;
    currExplode += (targetExplode - currExplode) * 0.075;
    camera.position.lerp(targetCam, 0.075);
    camera.lookAt(0, currExplode * 0.05, 0);

    phoneRoot.rotation.x = currRotX;
    phoneRoot.rotation.y = currRotY;
    phoneRoot.position.y = Math.sin(t * 1.4) * 0.08;

    // Explode the 4 hardware layers smoothly along local Z!
    chassisGroup.position.z = -currExplode * 1.25;
    batteryGroup.position.z = -currExplode * 0.42;
    pcbGroup.position.z = currExplode * 0.42;
    screenGroup.position.z = currExplode * 1.25;

    holoMat.opacity = currExplode * 0.35;
    holoRing.rotation.z = t * 0.4;
    particles.rotation.y = t * 0.05;
    pedestalRing.scale.setScalar(1 + Math.sin(t * 1.8) * 0.04);

    renderer.render(scene, camera);
  }

  animate();
})();
