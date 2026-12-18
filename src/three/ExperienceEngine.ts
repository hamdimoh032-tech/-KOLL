import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import gsap from 'gsap';
import {
  BridgeRig,
  createAnatomicalHeart,
  createCosmicPortal,
  createCrystalFeeling,
  createFloatingIsland,
  createGlowingFlower,
  createHeartFeeling,
  createLightBridge,
  createMagicalTree,
  createMoonFeeling,
  createOrbFeeling,
  createRoseFeeling,
  createStarFeeling,
  HeartRig,
  PortalRig,
} from './models';
import {
  createContactShadowTexture,
  createMoonSurfaceTexture,
  createSoftGlowTexture,
  detectSoftwareWebGL,
  disposeObject3D,
  isMobileDevice,
  sampleArabicNameParticles,
} from './utils';
import { FeelingItem, SceneId } from '../types/experience';

// Pre-allocated scratch objects to eliminate GC inside animation loop
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

export interface EngineCallbacks {
  onLoadProgress: (progress: number) => void;
  onReady: () => void;
  onSceneChanged: (scene: SceneId) => void;
  onFlowerClicked: (flowerIndex: number) => void;
  onFeelingSelected: (feelingId: FeelingItem['id'] | null) => void;
  onBridgeCrossed: () => void;
  onHeartTransformed: () => void;
  onContextLost: () => void;
}

interface InteractiveFlower {
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  baseScale: number;
  phase: number;
  bloomBoost: number;
  index: number;
}

interface InteractiveFeeling {
  id: FeelingItem['id'];
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  hoverScale: number;
}

export class ExperienceEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private isMobile: boolean;
  private maxAnisotropy = 4;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  // Lighting
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.PointLight;
  private accentLight!: THREE.PointLight;

  // Shared textures
  private glowTex!: THREE.CanvasTexture;
  private shadowTex!: THREE.CanvasTexture;

  // Scene roots
  private activeScene: SceneId = 'cosmic';
  private transitioning = false;
  private roots: Record<SceneId, THREE.Group> = {
    cosmic: new THREE.Group(),
    garden: new THREE.Group(),
    feelings: new THREE.Group(),
    dream: new THREE.Group(),
    heart: new THREE.Group(),
  };

  // Camera choreography
  private camPosTarget = new THREE.Vector3(0, 0.4, 11.5);
  private camLookCurrent = new THREE.Vector3(0, 0.2, -4);
  private camLookTarget = new THREE.Vector3(0, 0.2, -4);
  private pointerNDC = new THREE.Vector2(0, 0);
  private pointerSmooth = new THREE.Vector2(0, 0);
  private raycaster = new THREE.Raycaster();
  private lastHoverCheck = 0;
  private hoveredHitMesh: THREE.Mesh | null = null;

  // Scene 1: Cosmic Gate
  private portalRig!: PortalRig;
  private cosmicStars!: THREE.Points;
  private nebulaPoints!: THREE.Points;
  private nameParticles!: THREE.Points;
  private nameStartPositions!: Float32Array;
  private nameTargetPositions!: Float32Array;
  private nameMorphProgress = { value: 0 };
  private portalOpening = { value: 0 };

  // Scene 2: Magical Garden
  private gardenFlowers: InteractiveFlower[] = [];
  private gardenSkyStars!: THREE.Points;
  private waterShaderMat!: THREE.ShaderMaterial;
  private fireflies!: THREE.Points;
  private gardenBurstPoints!: THREE.Points;
  private gardenBurstVelocities: Float32Array = new Float32Array(0);
  private gardenBurstLife = 0;

  // Scene 3: Journey of Feelings
  private feelingsList: InteractiveFeeling[] = [];
  private selectedFeelingId: FeelingItem['id'] | null = null;
  private feelingsStardust!: THREE.Points;

  // Scene 4: Dream World
  private dreamIslands: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  private bridgeRig!: BridgeRig;
  private bridgeHitMesh!: THREE.Mesh;
  private waterfallPoints!: THREE.Points;
  private dreamPetals!: THREE.Points;
  private dreamClouds: THREE.Mesh[] = [];
  private dreamAuroraMat!: THREE.ShaderMaterial;
  private bridgeCrossing = false;
  private bridgeGlowProgress = { value: 0 };

  // Scene 5: Anatomical Heart
  private heartRig!: HeartRig;
  private heartHitMesh!: THREE.Mesh;
  private heartPulseLight!: THREE.PointLight;
  private heartDust!: THREE.Points;
  private heartDissolvePoints!: THREE.Points;
  private heartDissolveVelocities: Float32Array = new Float32Array(0);
  private heartConstellationTargets: Float32Array = new Float32Array(0);
  private heartTransformed = false;
  private heartDissolveProgress = { value: 0 };
  private heartApproachProgress = { value: 0 };

  // Touch drag detection
  private pointerDownPos = new THREE.Vector2();

  // Bound event listeners
  private onResizeBound = () => this.handleResize();
  private onPointerMoveBound = (e: PointerEvent) => this.handlePointerMove(e);
  private onPointerDownBound = (e: PointerEvent) => this.handlePointerDown(e);
  private onPointerUpBound = (e: PointerEvent) => this.handlePointerUp(e);
  private onContextLostBound = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.isMobile = isMobileDevice();
    this.init();
  }

  private init(): void {
    this.callbacks.onLoadProgress(12);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2),
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.84;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.maxAnisotropy = Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x04040a);
    this.scene.fog = new THREE.FogExp2(0x04040a, 0.018);

    this.camera = new THREE.PerspectiveCamera(this.isMobile ? 62 : 52, width / height, 0.1, 180);
    this.camera.position.copy(this.camPosTarget);
    this.camera.lookAt(this.camLookCurrent);

    // Mandatory Studio Environment Reflection via RoomEnvironment
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    this.callbacks.onLoadProgress(28);

    // Shared procedural textures
    this.glowTex = createSoftGlowTexture(128);
    this.shadowTex = createContactShadowTexture(128);

    // Balanced Moody Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x6c5ce7, 0x0e081a, 0.44);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe1c4, 0.88);
    this.keyLight.position.set(10, 16, 12);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(this.isMobile ? 512 : 1024, this.isMobile ? 512 : 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 45;
      const d = 16;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0xf497b6, 1.45, 42, 1.6);
    this.rimLight.position.set(-6, 5, -10);
    this.scene.add(this.rimLight);

    this.accentLight = new THREE.PointLight(0xf5c97b, 1.15, 36, 1.6);
    this.accentLight.position.set(5, 3, 4);
    this.scene.add(this.accentLight);

    // Build all 5 worlds progressively
    this.buildCosmicScene();
    this.callbacks.onLoadProgress(46);

    this.buildGardenScene();
    this.callbacks.onLoadProgress(64);

    this.buildFeelingsScene();
    this.callbacks.onLoadProgress(78);

    this.buildDreamScene();
    this.callbacks.onLoadProgress(90);

    this.buildHeartScene();
    this.callbacks.onLoadProgress(96);

    // Attach roots (only cosmic visible at start)
    (Object.keys(this.roots) as SceneId[]).forEach((id) => {
      this.roots[id].visible = id === 'cosmic';
      this.scene.add(this.roots[id]);
    });

    // Subtle post-processing bloom on GPU only (high threshold so text & highlights stay crisp)
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        this.isMobile ? 0.18 : 0.25,
        0.35,
        0.88,
      );
      this.composer.addPass(this.bloomPass);
    }

    // Pre-warm shaders on GPU
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event listeners
    window.addEventListener('resize', this.onResizeBound);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);

    this.callbacks.onLoadProgress(100);
    this.callbacks.onReady();

    // Begin cosmic name particle coalescence
    this.animateCosmicEntrance();

    // Start loop
    this.clock.start();
    this.tick();
  }

  /* ---------------- SCENE 1: THE COSMIC GATE ---------------- */
  private buildCosmicScene(): void {
    const root = this.roots.cosmic;

    // 1. Deep twinkling starfield
    const starCount = this.isMobile ? 900 : 1800;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 68;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi) - 10;

      const palette = i % 3 === 0 ? 0xf5c97b : i % 3 === 1 ? 0xf497b6 : 0xfff7f9;
      _colorA.setHex(palette);
      starCol[i * 3] = _colorA.r;
      starCol[i * 3 + 1] = _colorA.g;
      starCol[i * 3 + 2] = _colorA.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
    this.cosmicStars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.28,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.cosmicStars);

    // 2. Spiral nebula galaxy clouds
    const nebCount = this.isMobile ? 1100 : 2200;
    const nebPos = new Float32Array(nebCount * 3);
    const nebCol = new Float32Array(nebCount * 3);
    for (let i = 0; i < nebCount; i++) {
      const arm = i % 3;
      const radius = 1.5 + Math.pow(Math.random(), 0.75) * 24;
      const spin = radius * 0.36 + (arm * Math.PI * 2) / 3;
      const scatter = (Math.random() - 0.5) * (1.2 + radius * 0.14);
      nebPos[i * 3] = Math.cos(spin) * radius + scatter;
      nebPos[i * 3 + 1] = (Math.random() - 0.5) * 2.8 + Math.sin(radius * 0.3) * 0.8;
      nebPos[i * 3 + 2] = Math.sin(spin) * radius - 18 + scatter * 0.5;

      _colorA.setHex(0x2a124c);
      _colorB.setHex(i % 4 === 0 ? 0xf5c97b : 0xf497b6);
      _colorA.lerp(_colorB, Math.min(1, radius / 18) * 0.75 + Math.random() * 0.25);
      nebCol[i * 3] = _colorA.r;
      nebCol[i * 3 + 1] = _colorA.g;
      nebCol[i * 3 + 2] = _colorA.b;
    }
    const nebGeo = new THREE.BufferGeometry();
    nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
    nebGeo.setAttribute('color', new THREE.BufferAttribute(nebCol, 3));
    this.nebulaPoints = new THREE.Points(
      nebGeo,
      new THREE.PointsMaterial({
        size: 0.42,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.nebulaPoints);

    // 3. Composite Cosmic Portal
    this.portalRig = createCosmicPortal();
    this.portalRig.group.position.set(0, 0.2, -13.5);
    root.add(this.portalRig.group);

    // 4. Crisp glowing particle formation for the Arabic name "چني"
    const nameCount = this.isMobile ? 1200 : 2400;
    this.nameTargetPositions = sampleArabicNameParticles('چني', nameCount, 5.2);
    this.nameStartPositions = new Float32Array(nameCount * 3);
    const curPositions = new Float32Array(nameCount * 3);
    const nameColors = new Float32Array(nameCount * 3);

    for (let i = 0; i < nameCount; i++) {
      const sx = (Math.random() - 0.5) * 24;
      const sy = (Math.random() - 0.5) * 14;
      const sz = (Math.random() - 0.5) * 18 - 4;
      this.nameStartPositions[i * 3] = sx;
      this.nameStartPositions[i * 3 + 1] = sy;
      this.nameStartPositions[i * 3 + 2] = sz;
      curPositions[i * 3] = sx;
      curPositions[i * 3 + 1] = sy;
      curPositions[i * 3 + 2] = sz;

      // Float cleanly above portal center so bottom typography never overlaps
      this.nameTargetPositions[i * 3 + 1] += 1.35;
      this.nameTargetPositions[i * 3 + 2] -= 4.2;

      _colorA.setHex(i % 3 === 0 ? 0xf5c97b : i % 3 === 1 ? 0xfff7f9 : 0xf497b6);
      nameColors[i * 3] = _colorA.r;
      nameColors[i * 3 + 1] = _colorA.g;
      nameColors[i * 3 + 2] = _colorA.b;
    }

    const nameGeo = new THREE.BufferGeometry();
    nameGeo.setAttribute('position', new THREE.BufferAttribute(curPositions, 3));
    nameGeo.setAttribute('color', new THREE.BufferAttribute(nameColors, 3));
    this.nameParticles = new THREE.Points(
      nameGeo,
      new THREE.PointsMaterial({
        size: 0.11,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.nameParticles);

    // Resample once Google Fonts (Amiri) finishes loading so calligraphy is razor-sharp
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (this.disposed) return;
        const fresh = sampleArabicNameParticles('چني', nameCount, 5.2);
        for (let i = 0; i < nameCount; i++) {
          fresh[i * 3 + 1] += 1.35;
          fresh[i * 3 + 2] -= 4.2;
        }
        this.nameTargetPositions = fresh;
      }).catch(() => {});
    }
  }

  private animateCosmicEntrance(): void {
    this.nameMorphProgress.value = 0;
    this.portalOpening.value = 0;
    gsap.killTweensOf(this.nameMorphProgress);
    gsap.to(this.nameMorphProgress, {
      value: 1,
      duration: 3.4,
      delay: 1.2,
      ease: 'power3.inOut',
    });
  }

  /* ---------------- SCENE 2: THE MAGICAL GARDEN ---------------- */
  private buildGardenScene(): void {
    const root = this.roots.garden;

    // 0. Cinematic twilight starry sky dome
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        void main() {
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 horizon = vec3(0.11, 0.09, 0.24);
          vec3 mid = vec3(0.05, 0.07, 0.18);
          vec3 zenith = vec3(0.02, 0.02, 0.07);
          vec3 col = mix(horizon, mid, smoothstep(0.42, 0.65, h));
          col = mix(col, zenith, smoothstep(0.65, 0.95, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    root.add(new THREE.Mesh(new THREE.SphereGeometry(85, 24, 18), skyMat));

    const gStarCount = this.isMobile ? 420 : 900;
    const gStarPos = new Float32Array(gStarCount * 3);
    for (let i = 0; i < gStarCount; i++) {
      const r = 64 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.48;
      gStarPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      gStarPos[i * 3 + 1] = r * Math.cos(phi) + 4;
      gStarPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 10;
    }
    const gStarGeo = new THREE.BufferGeometry();
    gStarGeo.setAttribute('position', new THREE.BufferAttribute(gStarPos, 3));
    this.gardenSkyStars = new THREE.Points(
      gStarGeo,
      new THREE.PointsMaterial({
        size: 0.45,
        map: this.glowTex,
        color: 0xfff3fb,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.gardenSkyStars);

    // 1. Expansive terrain extending past horizon fog (no boxed walls!)
    const terrainGeo = new THREE.PlaneGeometry(140, 140, 72, 72);
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const x = tPos.getX(i);
      const z = tPos.getZ(i);
      // Winding river channel centered near x = sin(z * 0.12) * 2.2
      const riverCenter = Math.sin(z * 0.12) * 2.2;
      const distFromRiver = Math.abs(x - riverCenter);
      let y = 0;
      if (distFromRiver < 2.6) {
        y = -0.65 * Math.cos((distFromRiver / 2.6) * (Math.PI / 2));
      } else {
        const bankRise = Math.min(2.4, (distFromRiver - 2.6) * 0.12);
        y = bankRise + Math.sin(x * 0.18) * Math.cos(z * 0.18) * 0.45;
      }
      tPos.setY(i, y);
    }
    terrainGeo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0x0e1a2e,
      emissive: 0x090f20,
      emissiveIntensity: 0.4,
      roughness: 0.92,
      metalness: 0.05,
    });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.receiveShadow = true;
    root.add(terrain);

    // 2. Reflective animated river
    const riverGeo = new THREE.PlaneGeometry(130, 130, 40, 40);
    riverGeo.rotateX(-Math.PI / 2);
    this.waterShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y += sin(p.x * 1.4 + uTime * 1.6) * 0.025 + cos(p.z * 1.1 - uTime * 1.2) * 0.025;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        uniform float uTime;
        void main() {
          float ripple = sin(vWorldPos.x * 3.5 + uTime * 1.8) * cos(vWorldPos.z * 2.8 - uTime * 1.4);
          vec3 baseWater = vec3(0.05, 0.10, 0.24);
          vec3 moonSpec = vec3(0.95, 0.78, 0.88) * smoothstep(0.55, 0.98, ripple) * 0.55;
          float moonPath = exp(-abs(vWorldPos.x - sin(vWorldPos.z * 0.12) * 2.2) * 0.75);
          vec3 goldShimmer = vec3(0.96, 0.80, 0.50) * moonPath * (0.28 + 0.22 * ripple);
          float distFade = exp(-length(vWorldPos.xz) * 0.015);
          gl_FragColor = vec4((baseWater + moonSpec + goldShimmer) * distFade, 0.90);
        }
      `,
    });
    const river = new THREE.Mesh(riverGeo, this.waterShaderMat);
    river.position.y = -0.18;
    root.add(river);

    // 3. Luminous Full Moon with lunar craters & soft glow halo
    const { map: moonMap, bumpMap: moonBump } = createMoonSurfaceTexture(this.maxAnisotropy);
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(3.4, 36, 36),
      new THREE.MeshStandardMaterial({
        map: moonMap,
        bumpMap: moonBump,
        bumpScale: 0.04,
        emissive: 0xdccdff,
        emissiveIntensity: 0.72,
        roughness: 0.8,
      }),
    );
    moon.position.set(-4, 14, -44);
    root.add(moon);

    const moonHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xe7dcff,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    moonHalo.scale.set(16, 16, 1);
    moonHalo.position.copy(moon.position);
    root.add(moonHalo);

    // 4. Composite Magical Trees along the banks
    const treePlacements = [
      { x: -5.8, z: -4, s: 1.05, col: 0xf497b6 },
      { x: 6.2, z: -7, s: 1.15, col: 0xd8a8ff },
      { x: -7.5, z: -13, s: 1.25, col: 0xf5c97b },
      { x: 7.2, z: -16, s: 1.0, col: 0xf497b6 },
      { x: -5.4, z: -22, s: 1.1, col: 0xd8a8ff },
      { x: 5.8, z: -25, s: 1.22, col: 0xf497b6 },
      { x: -10.5, z: -9, s: 1.3, col: 0x9b82ff },
      { x: 10.5, z: -11, s: 1.28, col: 0xf497b6 },
    ];
    treePlacements.forEach((tp, idx) => {
      const tree = createMagicalTree(this.maxAnisotropy, idx + 1, tp.col);
      const y = this.gardenHeightAt(tp.x, tp.z);
      tree.position.set(tp.x, y - 0.05, tp.z);
      tree.scale.setScalar(tp.s);
      tree.rotation.y = idx * 1.3;
      root.add(tree);

      // Soft contact shadow grounded under each tree
      const shadowPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2 * tp.s, 3.2 * tp.s),
        new THREE.MeshBasicMaterial({
          map: this.shadowTex,
          transparent: true,
          opacity: 0.48,
          depthWrite: false,
        }),
      );
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.set(tp.x, y + 0.03, tp.z);
      root.add(shadowPlane);
    });

    // 5. Instanced swaying grass/reeds along riverbanks
    const grassCount = this.isMobile ? 220 : 480;
    const grassGeo = new THREE.ConeGeometry(0.05, 0.55, 4);
    grassGeo.translate(0, 0.275, 0);
    const grassMat = new THREE.MeshStandardMaterial({
      color: 0x1b3f4f,
      emissive: 0x0e2a38,
      emissiveIntensity: 0.35,
      roughness: 0.85,
    });
    const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grassCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const gz = 6 - Math.random() * 38;
      const riverCenter = Math.sin(gz * 0.12) * 2.2;
      const gx = riverCenter + side * (2.6 + Math.random() * 9.5);
      const gy = this.gardenHeightAt(gx, gz);
      dummy.position.set(gx, gy - 0.02, gz);
      dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
      const sc = 0.75 + Math.random() * 0.8;
      dummy.scale.set(sc, sc * (0.8 + Math.random() * 0.6), sc);
      dummy.updateMatrix();
      grassInst.setMatrixAt(i, dummy.matrix);

      _colorA.setHex(i % 5 === 0 ? 0x3b6878 : 0x1d4759);
      grassInst.setColorAt(i, _colorA);
    }
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
    grassInst.computeBoundingSphere();
    root.add(grassInst);

    // 6. Interactive Glowing Flowers (Raycasting Layer 1)
    const flowerPositions = [
      { x: -3.2, z: 2.0, col: 0xf497b6 },
      { x: 3.1, z: 1.2, col: 0xf5c97b },
      { x: -3.6, z: -1.8, col: 0xd9a7ff },
      { x: 3.4, z: -2.9, col: 0xf497b6 },
      { x: -2.9, z: -5.4, col: 0xf5c97b },
      { x: 3.9, z: -6.2, col: 0xf497b6 },
      { x: -4.2, z: -8.8, col: 0xd9a7ff },
      { x: 3.5, z: -9.8, col: 0xf5c97b },
      { x: -3.4, z: -12.6, col: 0xf497b6 },
      { x: 4.1, z: -13.4, col: 0xd9a7ff },
    ];

    const hitGeo = new THREE.SphereGeometry(0.75, 10, 10);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    flowerPositions.forEach((fp, idx) => {
      const flower = createGlowingFlower(fp.col, 0xf5c97b);
      const gy = this.gardenHeightAt(fp.x, fp.z);
      flower.position.set(fp.x, gy - 0.02, fp.z);
      const baseScale = 1.15 + (idx % 3) * 0.14;
      flower.scale.setScalar(baseScale);
      root.add(flower);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.set(fp.x, gy + 0.65, fp.z);
      hitMesh.layers.enable(1);
      hitMesh.userData.flowerIndex = idx;
      root.add(hitMesh);

      this.gardenFlowers.push({
        group: flower,
        hitMesh,
        baseScale,
        phase: idx * 0.9,
        bloomBoost: 0,
        index: idx,
      });
    });

    // 7. Floating fireflies over the garden
    const fireflyCount = this.isMobile ? 90 : 180;
    const ffPos = new Float32Array(fireflyCount * 3);
    const ffCol = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      ffPos[i * 3] = (Math.random() - 0.5) * 24;
      ffPos[i * 3 + 1] = 0.4 + Math.random() * 4.5;
      ffPos[i * 3 + 2] = 6 - Math.random() * 34;
      _colorA.setHex(i % 2 === 0 ? 0xf5c97b : 0xf497b6);
      ffCol[i * 3] = _colorA.r;
      ffCol[i * 3 + 1] = _colorA.g;
      ffCol[i * 3 + 2] = _colorA.b;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    ffGeo.setAttribute('color', new THREE.BufferAttribute(ffCol, 3));
    this.fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({
        size: 0.28,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.fireflies);

    // 8. Soft drifting mist planes above the river
    const mistMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: 0x9988d6,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mistMat);
      mist.rotation.x = -Math.PI / 2;
      mist.position.set(Math.sin(i) * 2.5, 0.25 + (i % 2) * 0.2, -3 - i * 5);
      root.add(mist);
    }

    // 9. Interactive particle burst pool for clicked flowers
    const burstCount = 60;
    const bPos = new Float32Array(burstCount * 3);
    this.gardenBurstVelocities = new Float32Array(burstCount * 3);
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.gardenBurstPoints = new THREE.Points(
      bGeo,
      new THREE.PointsMaterial({
        size: 0.25,
        map: this.glowTex,
        color: 0xf5c97b,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.gardenBurstPoints);
  }

  private gardenHeightAt(x: number, z: number): number {
    const riverCenter = Math.sin(z * 0.12) * 2.2;
    const distFromRiver = Math.abs(x - riverCenter);
    if (distFromRiver < 2.6) {
      return -0.65 * Math.cos((distFromRiver / 2.6) * (Math.PI / 2));
    }
    const bankRise = Math.min(2.4, (distFromRiver - 2.6) * 0.12);
    return bankRise + Math.sin(x * 0.18) * Math.cos(z * 0.18) * 0.45;
  }

  /* ---------------- SCENE 3: THE JOURNEY OF FEELINGS ---------------- */
  private buildFeelingsScene(): void {
    const root = this.roots.feelings;

    // 1. Sanctuary reflective astral floor disk with subtle golden rings
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 64),
      new THREE.MeshStandardMaterial({
        color: 0x0c061d,
        roughness: 0.24,
        metalness: 0.65,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.2;
    root.add(floor);

    [4.2, 7.6, 11.2].forEach((radius, idx) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.02, 10, 96),
        new THREE.MeshBasicMaterial({
          color: idx === 1 ? 0xf5c97b : 0x7c4dff,
          transparent: true,
          opacity: 0.32,
        }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = -2.18;
      root.add(ring);
    });

    // 2. Ambient stardust around the feelings sanctuary
    const dustCount = this.isMobile ? 450 : 900;
    const dustPos = new Float32Array(dustCount * 3);
    const dustCol = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 3 + Math.random() * 18;
      const a = Math.random() * Math.PI * 2;
      dustPos[i * 3] = Math.cos(a) * r;
      dustPos[i * 3 + 1] = -1.5 + Math.random() * 8;
      dustPos[i * 3 + 2] = Math.sin(a) * r - 2;
      _colorA.setHex(i % 2 === 0 ? 0xf497b6 : 0xf5c97b);
      dustCol[i * 3] = _colorA.r;
      dustCol[i * 3 + 1] = _colorA.g;
      dustCol[i * 3 + 2] = _colorA.b;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustCol, 3));
    this.feelingsStardust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 0.18,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.feelingsStardust);

    // 3. The 6 Composite Floating Feeling Sculptures
    const configs: Array<{
      id: FeelingItem['id'];
      builder: () => THREE.Group;
      pos: THREE.Vector3;
    }> = [
      { id: 'rose', builder: createRoseFeeling, pos: new THREE.Vector3(-4.8, 0.75, -2.5) },
      { id: 'star', builder: createStarFeeling, pos: new THREE.Vector3(-2.6, 1.55, -5.0) },
      { id: 'crystal', builder: () => createCrystalFeeling(this.isSoftwareGl), pos: new THREE.Vector3(0.0, 0.6, -5.8) },
      { id: 'heart', builder: createHeartFeeling, pos: new THREE.Vector3(2.6, 1.5, -5.0) },
      { id: 'moon', builder: createMoonFeeling, pos: new THREE.Vector3(4.8, 0.75, -2.5) },
      { id: 'orb', builder: createOrbFeeling, pos: new THREE.Vector3(0.0, -0.45, -1.8) },
    ];

    const hitGeo = new THREE.SphereGeometry(1.15, 12, 12);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    configs.forEach((cfg, idx) => {
      const group = cfg.builder();
      group.position.copy(cfg.pos);
      root.add(group);

      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.copy(cfg.pos);
      hitMesh.layers.enable(1);
      hitMesh.userData.feelingId = cfg.id;
      root.add(hitMesh);

      this.feelingsList.push({
        id: cfg.id,
        group,
        hitMesh,
        basePos: cfg.pos.clone(),
        phase: idx * 1.1,
        hoverScale: 1,
      });
    });
  }

  /* ---------------- SCENE 4: THE DREAM WORLD ---------------- */
  private buildDreamScene(): void {
    const root = this.roots.dream;

    // 1. Aurora twilight sky dome
    this.dreamAuroraMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBrighten: { value: 0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;
        uniform float uBrighten;
        void main() {
          float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 horizon = mix(vec3(0.14, 0.07, 0.25), vec3(0.45, 0.22, 0.38), uBrighten);
          vec3 zenith = mix(vec3(0.03, 0.04, 0.13), vec3(0.16, 0.11, 0.28), uBrighten);
          vec3 col = mix(horizon, zenith, smoothstep(0.35, 0.92, h));

          float aurora = sin(vDir.x * 6.0 + uTime * 0.35) * cos(vDir.z * 5.0 - uTime * 0.25);
          float band = smoothstep(0.15, 0.85, aurora) * smoothstep(0.35, 0.72, h) * (1.0 - smoothstep(0.75, 0.95, h));
          col += vec3(0.95, 0.58, 0.75) * band * (0.28 + 0.35 * uBrighten);
          col += vec3(0.96, 0.80, 0.50) * uBrighten * 0.18 * (1.0 - h);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(85, 32, 24), this.dreamAuroraMat);
    root.add(skyDome);

    // 2. Floating Islands with Magical Trees & Glowing Blossoms
    const islandSpecs = [
      { pos: new THREE.Vector3(0, -1.2, 4.5), r: 3.4, treeCount: 1 }, // Foreground departure island
      { pos: new THREE.Vector3(-8.5, 1.4, -7), r: 3.8, treeCount: 2 }, // Upper waterfall source island
      { pos: new THREE.Vector3(8.8, 0.6, -9.5), r: 3.2, treeCount: 2 }, // Right floating grove
      { pos: new THREE.Vector3(0, -0.3, -17.5), r: 4.1, treeCount: 2 }, // Destination sanctuary island
    ];

    islandSpecs.forEach((spec, idx) => {
      const island = createFloatingIsland(spec.r, this.maxAnisotropy);
      island.position.copy(spec.pos);
      for (let t = 0; t < spec.treeCount; t++) {
        const tree = createMagicalTree(this.maxAnisotropy, idx + t + 3, idx % 2 === 0 ? 0xf497b6 : 0xf5c97b);
        const angle = t * 2.2 + 0.5;
        tree.position.set(
          Math.cos(angle) * (spec.r * 0.42),
          0,
          Math.sin(angle) * (spec.r * 0.42) - (idx === 0 ? 0.8 : 0),
        );
        tree.scale.setScalar(0.65);
        island.add(tree);
      }

      // Floating blossoms on each island
      for (let f = 0; f < 4; f++) {
        const fl = createGlowingFlower(f % 2 === 0 ? 0xf497b6 : 0xf5c97b, 0xfff7f9);
        const fa = (f / 4) * Math.PI * 2 + idx;
        fl.position.set(Math.cos(fa) * (spec.r * 0.58), 0, Math.sin(fa) * (spec.r * 0.58));
        fl.scale.setScalar(0.95);
        island.add(fl);
      }

      root.add(island);
      this.dreamIslands.push({ group: island, baseY: spec.pos.y, phase: idx * 1.4 });
    });

    // 3. Glowing Sky River meandering beneath the bridge
    const skyRiverCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-22, -4.2, 6),
      new THREE.Vector3(-8, -3.6, -4),
      new THREE.Vector3(2, -3.8, -11),
      new THREE.Vector3(14, -3.5, -19),
      new THREE.Vector3(26, -3.2, -28),
    ]);
    const skyRiverGeo = new THREE.TubeGeometry(skyRiverCurve, 48, 1.45, 10, false);
    skyRiverGeo.scale(1, 0.14, 1);
    const skyRiverMat = new THREE.MeshStandardMaterial({
      color: 0xb99aff,
      emissive: 0x7b5cff,
      emissiveIntensity: 0.95,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.86,
    });
    root.add(new THREE.Mesh(skyRiverGeo, skyRiverMat));

    // 4. Cascading Luminous Waterfall pouring from upper-left island into sky river
    const wfCount = this.isMobile ? 220 : 480;
    const wfPos = new Float32Array(wfCount * 3);
    for (let i = 0; i < wfCount; i++) {
      const t = Math.random();
      wfPos[i * 3] = -6.2 + (Math.random() - 0.5) * 1.1;
      wfPos[i * 3 + 1] = 1.4 - t * 5.2;
      wfPos[i * 3 + 2] = -6.4 + (Math.random() - 0.5) * 0.8;
    }
    const wfGeo = new THREE.BufferGeometry();
    wfGeo.setAttribute('position', new THREE.BufferAttribute(wfPos, 3));
    this.waterfallPoints = new THREE.Points(
      wfGeo,
      new THREE.PointsMaterial({
        size: 0.34,
        map: this.glowTex,
        color: 0xd9ecff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.waterfallPoints);

    // 5. Slow drifting dreamy clouds
    const cloudMat = new THREE.MeshBasicMaterial({
      map: this.glowTex,
      color: 0xe6d4ff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    for (let i = 0; i < 14; i++) {
      const cloud = new THREE.Mesh(new THREE.PlaneGeometry(11 + (i % 3) * 4, 6), cloudMat);
      cloud.position.set(
        (Math.random() - 0.5) * 34,
        -2.5 + Math.random() * 9,
        -4 - Math.random() * 28,
      );
      root.add(cloud);
      this.dreamClouds.push(cloud);
    }

    // 6. The Bridge of Light connecting foreground island to destination sanctuary
    this.bridgeRig = createLightBridge(15.2);
    this.bridgeRig.group.position.set(0, -1.15, 1.1);
    root.add(this.bridgeRig.group);

    this.bridgeHitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.2, 15.5),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.bridgeHitMesh.position.set(0, -0.3, -6.5);
    this.bridgeHitMesh.layers.enable(1);
    this.bridgeHitMesh.userData.isBridge = true;
    root.add(this.bridgeHitMesh);

    // Destination Golden Archway at end of bridge
    const archGate = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.12, 16, 64, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0xf5c97b,
        emissive: 0xf5c97b,
        emissiveIntensity: 1.1,
        metalness: 0.9,
        roughness: 0.15,
      }),
    );
    archGate.position.set(0, -0.3, -14.2);
    root.add(archGate);

    // 7. Floating luminous petals drifting across the dream sky
    const petalCount = this.isMobile ? 120 : 260;
    const pPos = new Float32Array(petalCount * 3);
    const pCol = new Float32Array(petalCount * 3);
    for (let i = 0; i < petalCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 26;
      pPos[i * 3 + 1] = -2 + Math.random() * 10;
      pPos[i * 3 + 2] = 6 - Math.random() * 26;
      _colorA.setHex(i % 2 === 0 ? 0xf497b6 : 0xf5c97b);
      pCol[i * 3] = _colorA.r;
      pCol[i * 3 + 1] = _colorA.g;
      pCol[i * 3 + 2] = _colorA.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    this.dreamPetals = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.24,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.dreamPetals);

    // 8. Waterfall splash mist ring where water meets the sky river
    const splashRing = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.8, 32),
      new THREE.MeshBasicMaterial({
        map: this.glowTex,
        color: 0xd9ecff,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(-6.2, -3.72, -6.4);
    root.add(splashRing);
  }

  /* ---------------- SCENE 5: THE FINAL CINEMATIC HEART ---------------- */
  private buildHeartScene(): void {
    const root = this.roots.heart;

    this.heartRig = createAnatomicalHeart(this.maxAnisotropy);
    this.heartRig.group.position.set(0, 0.55, 0);
    root.add(this.heartRig.group);

    this.heartPulseLight = new THREE.PointLight(0xf46693, 3.4, 14, 1.4);
    this.heartPulseLight.position.set(0, 0.55, 1.8);
    root.add(this.heartPulseLight);

    this.heartHitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.1, 14, 14),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    this.heartHitMesh.position.copy(this.heartRig.group.position);
    this.heartHitMesh.layers.enable(1);
    this.heartHitMesh.userData.isHeart = true;
    root.add(this.heartHitMesh);

    // Ambient floating luminous particles around the heart
    const dustCount = this.isMobile ? 550 : 1200;
    const dPos = new Float32Array(dustCount * 3);
    const dCol = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 2.4 + Math.random() * 14;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      dPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) + 0.4;
      dPos[i * 3 + 2] = r * Math.cos(phi);
      _colorA.setHex(i % 2 === 0 ? 0xf497b6 : 0xf5c97b);
      dCol[i * 3] = _colorA.r;
      dCol[i * 3 + 1] = _colorA.g;
      dCol[i * 3 + 2] = _colorA.b;
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    this.heartDust = new THREE.Points(
      dGeo,
      new THREE.PointsMaterial({
        size: 0.16,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.heartDust);

    // Particle burst & constellation cloud for the heart-to-light transformation
    const dissCount = this.isMobile ? 1600 : 3400;
    const disPos = new Float32Array(dissCount * 3);
    const disCol = new Float32Array(dissCount * 3);
    this.heartDissolveVelocities = new Float32Array(dissCount * 3);
    this.heartConstellationTargets = new Float32Array(dissCount * 3);

    for (let i = 0; i < dissCount; i++) {
      const t = Math.random() * Math.PI * 2;
      const u = (Math.random() - 0.5) * 2;
      const scale = 0.085 * (0.65 + Math.random() * 0.45);
      const hx = 16 * Math.pow(Math.sin(t), 3) * scale;
      const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale + 0.55;
      const hz = u * 0.7 * (1 - (Math.abs(t - Math.PI) / Math.PI) * 0.3);

      disPos[i * 3] = hx;
      disPos[i * 3 + 1] = hy;
      disPos[i * 3 + 2] = hz;

      // Constellation target: larger radiant heart outline behind final text
      const cScale = 0.16 * (0.85 + Math.random() * 0.3);
      this.heartConstellationTargets[i * 3] = 16 * Math.pow(Math.sin(t), 3) * cScale;
      this.heartConstellationTargets[i * 3 + 1] =
        (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * cScale + 0.85;
      this.heartConstellationTargets[i * 3 + 2] = u * 0.55 - 0.8;

      const len = Math.sqrt(hx * hx + (hy - 0.55) * (hy - 0.55) + hz * hz) || 1;
      const speed = 1.6 + Math.random() * 3.4;
      this.heartDissolveVelocities[i * 3] = (hx / len) * speed + (Math.random() - 0.5) * 1.1;
      this.heartDissolveVelocities[i * 3 + 1] = ((hy - 0.55) / len) * speed + (Math.random() - 0.5) * 1.1;
      this.heartDissolveVelocities[i * 3 + 2] = (hz / len) * speed + (Math.random() - 0.5) * 1.1;

      _colorA.setHex(i % 3 === 0 ? 0xf5c97b : i % 3 === 1 ? 0xf497b6 : 0xfff7f9);
      disCol[i * 3] = _colorA.r;
      disCol[i * 3 + 1] = _colorA.g;
      disCol[i * 3 + 2] = _colorA.b;
    }

    const disGeo = new THREE.BufferGeometry();
    disGeo.setAttribute('position', new THREE.BufferAttribute(disPos, 3));
    disGeo.setAttribute('color', new THREE.BufferAttribute(disCol, 3));
    this.heartDissolvePoints = new THREE.Points(
      disGeo,
      new THREE.PointsMaterial({
        size: 0.19,
        map: this.glowTex,
        vertexColors: true,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    root.add(this.heartDissolvePoints);
  }

  /* ---------------- SCENE TRANSITIONS & PUBLIC CONTROLS ---------------- */

  public openPortalAndAdvance(): void {
    if (this.transitioning || this.activeScene !== 'cosmic') return;
    this.transitioning = true;

    gsap.to(this.portalOpening, {
      value: 1,
      duration: 1.6,
      ease: 'power2.inOut',
    });

    gsap.to(this.camPosTarget, {
      x: 0,
      y: 0.2,
      z: -14.5,
      duration: 1.85,
      ease: 'power3.in',
      onComplete: () => {
        this.transitioning = false;
        this.goToScene('garden');
      },
    });
  }

  public goToScene(target: SceneId): void {
    if (this.disposed) return;

    (Object.keys(this.roots) as SceneId[]).forEach((id) => {
      this.roots[id].visible = id === target;
    });
    this.activeScene = target;
    this.selectedFeelingId = null;
    this.bridgeCrossing = false;
    this.hoveredHitMesh = null;
    document.body.style.cursor = 'default';

    if (target === 'cosmic') {
      this.scene.background = new THREE.Color(0x04040a);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x04040a);
      (this.scene.fog as THREE.FogExp2).density = 0.018;
      this.camPosTarget.set(0, 0.4, 11.5);
      this.camLookTarget.set(0, 0.2, -4);
      this.keyLight.color.setHex(0xffe1c4);
      this.keyLight.intensity = 0.88;
      this.animateCosmicEntrance();
    } else if (target === 'garden') {
      this.scene.background = new THREE.Color(0x060817);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x060817);
      (this.scene.fog as THREE.FogExp2).density = 0.022;
      this.camPosTarget.set(0, 2.35, 8.2);
      this.camLookTarget.set(0, 1.35, -10);
      this.keyLight.color.setHex(0xd9dcff);
      this.keyLight.intensity = 0.78;
      this.rimLight.color.setHex(0xf497b6);
    } else if (target === 'feelings') {
      this.scene.background = new THREE.Color(0x090517);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x090517);
      (this.scene.fog as THREE.FogExp2).density = 0.024;
      this.camPosTarget.set(0, 1.25, 6.4);
      this.camLookTarget.set(0, 0.55, -3.5);
      this.keyLight.color.setHex(0xffe9d4);
      this.keyLight.intensity = 1.02;
      this.callbacks.onFeelingSelected(null);
    } else if (target === 'dream') {
      this.scene.background = new THREE.Color(0x0d0822);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x0d0822);
      (this.scene.fog as THREE.FogExp2).density = 0.012;
      this.camPosTarget.set(0, 2.4, 9.2);
      this.camLookTarget.set(0, 0.3, -9.5);
      this.keyLight.intensity = 0.85;
      this.bridgeGlowProgress.value = 0;
      this.dreamAuroraMat.uniforms.uBrighten.value = 0;
    } else if (target === 'heart') {
      this.scene.background = new THREE.Color(0x050209);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x050209);
      (this.scene.fog as THREE.FogExp2).density = 0.028;
      this.resetHeartState();
      this.camPosTarget.set(0, 0.35, 8.2);
      this.camLookTarget.set(0, 0.2, 0);
      this.keyLight.color.setHex(0xffd2dc);
      this.keyLight.intensity = 1.05;

      // Smoothly approach the beating heart
      gsap.to(this.camPosTarget, {
        z: 4.5,
        duration: 4.2,
        ease: 'power2.out',
      });
    }

    this.callbacks.onSceneChanged(target);
  }

  public selectFeeling(feelingId: FeelingItem['id'] | null): void {
    if (this.activeScene !== 'feelings') return;
    this.selectedFeelingId = feelingId;
    this.callbacks.onFeelingSelected(feelingId);

    if (!feelingId) {
      this.camPosTarget.set(0, 1.25, 6.4);
      this.camLookTarget.set(0, 0.55, -3.5);
      return;
    }

    const found = this.feelingsList.find((f) => f.id === feelingId);
    if (found) {
      const dir = found.basePos.clone().sub(new THREE.Vector3(0, 0.8, 3.5)).normalize();
      this.camPosTarget.copy(found.basePos).sub(dir.multiplyScalar(3.15));
      this.camPosTarget.y = found.basePos.y + 0.12;
      // Aim slightly below object center so sculpture rests clearly in the upper viewport above Arabic text
      this.camLookTarget.set(found.basePos.x, found.basePos.y - 0.34, found.basePos.z);
    }
  }

  public crossLightBridge(): void {
    if (this.activeScene !== 'dream' || this.bridgeCrossing) return;
    this.bridgeCrossing = true;
    this.callbacks.onBridgeCrossed();

    gsap.to(this.bridgeGlowProgress, {
      value: 1,
      duration: 2.2,
      ease: 'power2.out',
    });

    gsap.to(this.dreamAuroraMat.uniforms.uBrighten, {
      value: 1,
      duration: 3.8,
      ease: 'power1.inOut',
    });

    gsap.to(this.camPosTarget, {
      x: 0,
      y: 1.65,
      z: -12.8,
      duration: 4.1,
      ease: 'power2.inOut',
      onComplete: () => {
        if (this.activeScene === 'dream') {
          this.goToScene('heart');
        }
      },
    });
    gsap.to(this.camLookTarget, {
      x: 0,
      y: 0.7,
      z: -20,
      duration: 4.1,
      ease: 'power2.inOut',
    });
  }

  public resetHeartState(): void {
    this.heartTransformed = false;
    this.heartDissolveProgress.value = 0;
    this.heartApproachProgress.value = 0;
    this.heartRig.group.visible = true;
    this.heartRig.group.scale.setScalar(1);
    (this.heartDissolvePoints.material as THREE.PointsMaterial).opacity = 0;
    // Reset dissolve particle positions back inside the heart
    const pos = this.heartDissolvePoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const t = (i / pos.count) * Math.PI * 2;
      const scale = 0.085;
      pos.setXYZ(
        i,
        16 * Math.pow(Math.sin(t), 3) * scale,
        (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale + 0.55,
        0,
      );
    }
    pos.needsUpdate = true;
  }

  public triggerHeartTransformation(): void {
    if (this.activeScene !== 'heart' || this.heartTransformed) return;
    this.heartTransformed = true;
    this.callbacks.onHeartTransformed();

    const pos = this.heartDissolvePoints.geometry.attributes.position as THREE.BufferAttribute;
    const mat = this.heartDissolvePoints.material as THREE.PointsMaterial;
    mat.opacity = 1;

    gsap.to(this.heartRig.group.scale, {
      x: 0.01,
      y: 0.01,
      z: 0.01,
      duration: 1.35,
      ease: 'power3.in',
      onComplete: () => {
        this.heartRig.group.visible = false;
      },
    });

    gsap.to(this.heartDissolveProgress, {
      value: 1,
      duration: 5.0,
      ease: 'power2.inOut',
      onUpdate: () => {
        const p = this.heartDissolveProgress.value;
        for (let i = 0; i < pos.count; i++) {
          if (p < 0.42) {
            const vx = this.heartDissolveVelocities[i * 3];
            const vy = this.heartDissolveVelocities[i * 3 + 1];
            const vz = this.heartDissolveVelocities[i * 3 + 2];
            pos.setXYZ(
              i,
              pos.getX(i) + vx * 0.022 * (1 - p),
              pos.getY(i) + vy * 0.022 * (1 - p),
              pos.getZ(i) + vz * 0.022 * (1 - p),
            );
          } else {
            // Converge gracefully into a luminous 3D heart constellation behind the confession
            const tx = this.heartConstellationTargets[i * 3];
            const ty = this.heartConstellationTargets[i * 3 + 1];
            const tz = this.heartConstellationTargets[i * 3 + 2];
            pos.setXYZ(
              i,
              THREE.MathUtils.lerp(pos.getX(i), tx, 0.055),
              THREE.MathUtils.lerp(pos.getY(i), ty, 0.055),
              THREE.MathUtils.lerp(pos.getZ(i), tz, 0.055),
            );
          }
        }
        pos.needsUpdate = true;
      },
    });
  }

  /* ---------------- INTERACTION & RAYCASTING ---------------- */

  private updatePointer(e: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private handlePointerMove(e: PointerEvent): void {
    this.updatePointer(e);
    const now = performance.now();
    if (now - this.lastHoverCheck < 45) return;
    this.lastHoverCheck = now;

    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.roots[this.activeScene].children, false);

    if (hits.length > 0) {
      this.hoveredHitMesh = hits[0].object as THREE.Mesh;
      document.body.style.cursor = 'pointer';
    } else {
      this.hoveredHitMesh = null;
      document.body.style.cursor = 'default';
    }
  }

  private handlePointerDown(e: PointerEvent): void {
    this.pointerDownPos.set(e.clientX, e.clientY);
    this.updatePointer(e);
  }

  private handlePointerUp(e: PointerEvent): void {
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 14) return; // Ignore drags

    this.updatePointer(e);
    this.raycaster.layers.set(1);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.roots[this.activeScene].children, false);

    if (hits.length === 0) {
      if (this.activeScene === 'feelings' && this.selectedFeelingId) {
        this.selectFeeling(null);
      }
      return;
    }

    const hitObj = hits[0].object;

    if (this.activeScene === 'garden' && typeof hitObj.userData.flowerIndex === 'number') {
      const idx = hitObj.userData.flowerIndex as number;
      const flower = this.gardenFlowers[idx];
      if (flower) {
        flower.bloomBoost = 1;
        this.triggerFlowerBurst(flower.group.position);
        this.callbacks.onFlowerClicked(idx);
      }
    } else if (this.activeScene === 'feelings' && hitObj.userData.feelingId) {
      this.selectFeeling(hitObj.userData.feelingId as FeelingItem['id']);
    } else if (this.activeScene === 'dream' && hitObj.userData.isBridge) {
      this.crossLightBridge();
    } else if (this.activeScene === 'heart' && hitObj.userData.isHeart) {
      this.triggerHeartTransformation();
    }
  }

  private triggerFlowerBurst(origin: THREE.Vector3): void {
    const pos = this.gardenBurstPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, origin.x, origin.y + 0.7, origin.z);
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.6 + Math.random() * 1.8;
      this.gardenBurstVelocities[i * 3] = Math.cos(angle) * speed;
      this.gardenBurstVelocities[i * 3 + 1] = 1.2 + Math.random() * 2.2;
      this.gardenBurstVelocities[i * 3 + 2] = Math.sin(angle) * speed;
    }
    pos.needsUpdate = true;
    this.gardenBurstLife = 1.0;
    (this.gardenBurstPoints.material as THREE.PointsMaterial).opacity = 1;
  }

  /* ---------------- FRAME LOOP ---------------- */

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.08);
    const elapsed = this.clock.elapsedTime;

    // Smooth pointer parallax
    this.pointerSmooth.x = THREE.MathUtils.damp(this.pointerSmooth.x, this.pointerNDC.x, 4.5, dt);
    this.pointerSmooth.y = THREE.MathUtils.damp(this.pointerSmooth.y, this.pointerNDC.y, 4.5, dt);

    const parallaxX = this.pointerSmooth.x * (this.activeScene === 'feelings' ? 0.45 : 0.65);
    const parallaxY = this.pointerSmooth.y * 0.35;

    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camPosTarget.x + parallaxX, 4.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camPosTarget.y + parallaxY, 4.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camPosTarget.z, 4.2, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, this.camLookTarget.x, 4.2, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, this.camLookTarget.y, 4.2, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, this.camLookTarget.z, 4.2, dt);
    this.camera.lookAt(this.camLookCurrent);

    // Update active scene dynamics
    if (this.activeScene === 'cosmic') {
      this.updateCosmic(dt, elapsed);
    } else if (this.activeScene === 'garden') {
      this.updateGarden(dt, elapsed);
    } else if (this.activeScene === 'feelings') {
      this.updateFeelings(dt, elapsed);
    } else if (this.activeScene === 'dream') {
      this.updateDream(dt, elapsed);
    } else if (this.activeScene === 'heart') {
      this.updateHeart(dt, elapsed);
    }

    if (this.isSoftwareGl || !this.composer) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private updateCosmic(_dt: number, elapsed: number): void {
    this.cosmicStars.rotation.y = elapsed * 0.015;
    this.nebulaPoints.rotation.y = -elapsed * 0.024;
    this.portalRig.outerRing.rotation.z = elapsed * 0.14;
    this.portalRig.innerRing.rotation.z = -elapsed * 0.22;
    this.portalRig.runesGroup.rotation.z = elapsed * 0.18;
    this.portalRig.vortexMat.uniforms.uTime.value = elapsed;
    this.portalRig.vortexMat.uniforms.uOpen.value = this.portalOpening.value;

    const pScale = 1 + this.portalOpening.value * 0.45;
    this.portalRig.group.scale.setScalar(pScale);

    // Subtle slow drift forward in space
    if (!this.transitioning) {
      this.camPosTarget.z = 11.5 - Math.min(2.6, elapsed * 0.18);
    }

    // Update Arabic particle name "چني"
    const pos = this.nameParticles.geometry.attributes.position as THREE.BufferAttribute;
    const m = this.nameMorphProgress.value;
    for (let i = 0; i < pos.count; i++) {
      const sx = this.nameStartPositions[i * 3];
      const sy = this.nameStartPositions[i * 3 + 1];
      const sz = this.nameStartPositions[i * 3 + 2];

      const tx = this.nameTargetPositions[i * 3];
      const ty = this.nameTargetPositions[i * 3 + 1];
      const tz = this.nameTargetPositions[i * 3 + 2];

      const drift = Math.sin(elapsed * 1.4 + i * 0.05) * 0.03 * m;
      pos.setXYZ(
        i,
        THREE.MathUtils.lerp(sx, tx, m) + drift,
        THREE.MathUtils.lerp(sy, ty, m) + Math.cos(elapsed * 1.2 + i * 0.03) * 0.025 * m,
        THREE.MathUtils.lerp(sz, tz, m),
      );
    }
    pos.needsUpdate = true;
  }

  private updateGarden(dt: number, elapsed: number): void {
    this.waterShaderMat.uniforms.uTime.value = elapsed;
    this.gardenSkyStars.rotation.y = elapsed * 0.006;

    // Gentle wind sway & hover highlight on glowing flowers
    this.gardenFlowers.forEach((f) => {
      const isHovered = this.hoveredHitMesh === f.hitMesh;
      f.bloomBoost = THREE.MathUtils.damp(f.bloomBoost, isHovered ? 0.28 : 0, 5, dt);
      const targetS = f.baseScale * (1 + f.bloomBoost);
      f.group.scale.setScalar(THREE.MathUtils.damp(f.group.scale.x, targetS, 7, dt));
      f.group.rotation.z = Math.sin(elapsed * 1.3 + f.phase) * 0.06;
      f.group.rotation.x = Math.cos(elapsed * 1.1 + f.phase) * 0.04;
    });

    // Drift fireflies gracefully
    const ffPos = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < ffPos.count; i++) {
      const y = ffPos.getY(i) + Math.sin(elapsed * 1.5 + i) * 0.004;
      const x = ffPos.getX(i) + Math.cos(elapsed * 0.8 + i * 0.5) * 0.004;
      ffPos.setXY(i, x, y);
    }
    ffPos.needsUpdate = true;

    // Update flower click burst
    if (this.gardenBurstLife > 0.01) {
      this.gardenBurstLife = Math.max(0, this.gardenBurstLife - dt * 0.85);
      const pos = this.gardenBurstPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(
          i,
          pos.getX(i) + this.gardenBurstVelocities[i * 3] * dt,
          pos.getY(i) + this.gardenBurstVelocities[i * 3 + 1] * dt,
          pos.getZ(i) + this.gardenBurstVelocities[i * 3 + 2] * dt,
        );
        this.gardenBurstVelocities[i * 3 + 1] -= dt * 1.4;
      }
      pos.needsUpdate = true;
      (this.gardenBurstPoints.material as THREE.PointsMaterial).opacity = this.gardenBurstLife;
    }
  }

  private updateFeelings(dt: number, elapsed: number): void {
    this.feelingsStardust.rotation.y = elapsed * 0.02;

    this.feelingsList.forEach((f) => {
      const isSelected = this.selectedFeelingId === f.id;
      const isHovered = this.hoveredHitMesh === f.hitMesh;

      const bobY = Math.sin(elapsed * 1.35 + f.phase) * 0.16;
      _vec3A.set(f.basePos.x, f.basePos.y + bobY, f.basePos.z);

      if (isSelected) {
        _vec3B.set(0, 0.75, 1.4);
        _vec3A.lerp(_vec3B, 0.28);
      }

      f.group.position.x = THREE.MathUtils.damp(f.group.position.x, _vec3A.x, 5, dt);
      f.group.position.y = THREE.MathUtils.damp(f.group.position.y, _vec3A.y, 5, dt);
      f.group.position.z = THREE.MathUtils.damp(f.group.position.z, _vec3A.z, 5, dt);
      f.hitMesh.position.copy(f.group.position);

      const targetScale = isSelected ? 1.24 : isHovered ? 1.16 : 1.0;
      f.hoverScale = THREE.MathUtils.damp(f.hoverScale, targetScale, 7, dt);
      f.group.scale.setScalar(f.hoverScale);
      f.group.rotation.y = elapsed * (isSelected ? 0.55 : 0.28) + f.phase;
    });
  }

  private updateDream(_dt: number, elapsed: number): void {
    this.dreamAuroraMat.uniforms.uTime.value = elapsed;

    this.dreamIslands.forEach((isl) => {
      isl.group.position.y = isl.baseY + Math.sin(elapsed * 0.8 + isl.phase) * 0.18;
    });

    // Waterfall cascading particles
    const wfPos = this.waterfallPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wfPos.count; i++) {
      let y = wfPos.getY(i) - 0.065;
      if (y < -3.8) y = 1.4;
      wfPos.setY(i, y);
    }
    wfPos.needsUpdate = true;

    // Rising & drifting luminous petals
    const dpPos = this.dreamPetals.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < dpPos.count; i++) {
      let y = dpPos.getY(i) + 0.012;
      if (y > 8) y = -2;
      const x = dpPos.getX(i) + Math.sin(elapsed + i) * 0.006;
      dpPos.setXY(i, x, y);
    }
    dpPos.needsUpdate = true;

    // Slow clouds drift
    this.dreamClouds.forEach((c, idx) => {
      c.position.x += (idx % 2 === 0 ? 1 : -1) * 0.008;
      if (c.position.x > 20) c.position.x = -20;
      if (c.position.x < -20) c.position.x = 20;
    });

    // Bridge illumination wave
    const glow = this.bridgeGlowProgress.value;
    this.bridgeRig.plankMaterials.forEach((mat, i) => {
      const wave = Math.sin(elapsed * 2.2 - i * 0.45) * 0.18 + 0.55;
      mat.emissiveIntensity = wave + glow * 1.15;
    });
  }

  private updateHeart(_dt: number, elapsed: number): void {
    this.heartDust.rotation.y = elapsed * 0.04;

    if (!this.heartTransformed) {
      const cycle = (elapsed % 1.15) / 1.15;
      const lub = Math.exp(-Math.pow((cycle - 0.14) / 0.055, 2));
      const dub = 0.65 * Math.exp(-Math.pow((cycle - 0.34) / 0.055, 2));
      const beat = lub + dub;

      const s = 1 + beat * 0.085;
      this.heartRig.group.scale.setScalar(s);
      this.heartRig.group.rotation.y = Math.sin(elapsed * 0.45) * 0.38;
      this.heartRig.coronaryMaterial.emissiveIntensity = 0.55 + beat * 0.75;
      this.heartRig.muscleMaterial.emissiveIntensity = 0.28 + beat * 0.35;
      this.heartPulseLight.intensity = 1.3 + beat * 1.8;

      this.heartRig.pulseRings.forEach((ring) => {
        const p = (elapsed * 0.87 + (ring.userData.phaseOffset as number)) % 1;
        ring.scale.setScalar(0.85 + p * 2.8);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.28;
      });
    } else {
      // Gentle breathing pulse & rotation on the luminous heart constellation
      const breathe = 1 + Math.sin(elapsed * 1.8) * 0.035;
      this.heartDissolvePoints.scale.setScalar(breathe);
      this.heartDissolvePoints.rotation.y = Math.sin(elapsed * 0.35) * 0.25;
      this.heartPulseLight.intensity = 1.1 + Math.sin(elapsed * 1.8) * 0.35;
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.isMobile = isMobileDevice();

    this.camera.aspect = width / height;
    this.camera.fov = this.isMobile ? 62 : 52;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    gsap.killTweensOf(this.camPosTarget);
    gsap.killTweensOf(this.camLookTarget);
    gsap.killTweensOf(this.nameMorphProgress);
    gsap.killTweensOf(this.portalOpening);
    gsap.killTweensOf(this.bridgeGlowProgress);
    gsap.killTweensOf(this.heartDissolveProgress);

    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMoveBound);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);

    disposeObject3D(this.scene);
    this.glowTex.dispose();
    this.shadowTex.dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
    if (this.composer) {
      this.composer.dispose();
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
