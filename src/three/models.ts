import * as THREE from 'three';
import { createOrganicBumpTexture } from './utils';

export interface PortalRig {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRing: THREE.Mesh;
  runesGroup: THREE.Group;
  vortexMat: THREE.ShaderMaterial;
}

export function createCosmicPortal(): PortalRig {
  const group = new THREE.Group();

  // 1. Primary obsidian-violet astral ring
  const outerGeo = new THREE.TorusGeometry(3.2, 0.22, 24, 96);
  const outerMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a0e36,
    metalness: 0.72,
    roughness: 0.28,
    clearcoat: 0.9,
    clearcoatRoughness: 0.15,
    emissive: 0x2a124c,
    emissiveIntensity: 0.65,
  });
  const outerRing = new THREE.Mesh(outerGeo, outerMat);
  group.add(outerRing);

  // 2. Brushed gold inner filigree ring
  const innerGeo = new THREE.TorusGeometry(2.78, 0.085, 20, 96);
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5c97b,
    metalness: 0.94,
    roughness: 0.18,
    anisotropy: 0.8,
    emissive: 0x996515,
    emissiveIntensity: 0.45,
  });
  const innerRing = new THREE.Mesh(innerGeo, goldMat);
  group.add(innerRing);

  // 3. Delicate rose-gold outer orbit halo
  const haloGeo = new THREE.TorusGeometry(3.65, 0.035, 16, 96);
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xf497b6,
    metalness: 0.85,
    roughness: 0.2,
    emissive: 0xf497b6,
    emissiveIntensity: 0.7,
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  group.add(haloRing);

  // 4. Floating crystalline rune prisms around the gate
  const runesGroup = new THREE.Group();
  const runeGeo = new THREE.OctahedronGeometry(0.18, 0);
  const runeMat = new THREE.MeshPhysicalMaterial({
    color: 0xffe6f2,
    metalness: 0.15,
    roughness: 0.1,
    emissive: 0xf5c97b,
    emissiveIntensity: 1.1,
    clearcoat: 1,
  });

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const rune = new THREE.Mesh(runeGeo, runeMat);
    rune.position.set(Math.cos(angle) * 3.22, Math.sin(angle) * 3.22, 0.18);
    rune.rotation.z = angle;
    rune.scale.set(0.7, 1.45, 0.7);
    runesGroup.add(rune);
  }
  group.add(runesGroup);

  // 5. Swirling event-horizon shader portal interior
  const vortexGeo = new THREE.CircleGeometry(2.72, 64);
  const vortexMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uOpen: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uOpen;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;

        float angle = atan(p.y, p.x);
        float swirl = angle + 4.5 / (r + 0.35) - uTime * (1.2 + uOpen * 2.5);
        float n1 = noise(vec2(r * 5.0 - uTime * 0.7, swirl * 1.8));
        float n2 = noise(vec2(r * 9.0 - uTime * 1.3, swirl * 3.0));
        float band = smoothstep(0.15, 0.95, n1 * 0.65 + n2 * 0.35);

        vec3 deepViolet = vec3(0.16, 0.07, 0.32);
        vec3 softPink = vec3(0.96, 0.59, 0.71);
        vec3 goldLight = vec3(0.98, 0.82, 0.52);

        vec3 col = mix(deepViolet, softPink, band * 0.75);
        col = mix(col, goldLight, pow(band, 2.4) * (0.35 + 0.35 * uOpen));
        float rim = smoothstep(0.70, 0.98, r) * 0.45;
        float core = exp(-r * 3.5) * (0.32 + uOpen * 0.65);
        col += goldLight * (rim + core);

        float alpha = (1.0 - smoothstep(0.86, 1.0, r)) * (0.40 + 0.28 * band + uOpen * 0.30);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
  const vortex = new THREE.Mesh(vortexGeo, vortexMat);
  vortex.position.z = -0.02;
  group.add(vortex);

  return { group, outerRing, innerRing, runesGroup, vortexMat };
}

export function createMagicalTree(
  maxAnisotropy: number,
  seed = 1,
  blossomColor = 0xf497b6,
): THREE.Group {
  const tree = new THREE.Group();
  const { map: barkMap, bumpMap: barkBump } = createOrganicBumpTexture('#2d1f36', '#4a325c', maxAnisotropy, 128);

  const barkMat = new THREE.MeshStandardMaterial({
    map: barkMap,
    bumpMap: barkBump,
    bumpScale: 0.08,
    roughness: 0.88,
    metalness: 0.05,
  });

  // Ground-pivoted twisted trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.15 * Math.sin(seed), 1.4, 0.12 * Math.cos(seed)),
    new THREE.Vector3(-0.18 * Math.cos(seed), 2.9, 0.15 * Math.sin(seed)),
    new THREE.Vector3(0.05, 4.1, -0.08),
  ]);
  const trunkGeo = new THREE.TubeGeometry(trunkCurve, 18, 0.24, 10, false);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Tapered buttress roots anchored at y = 0
  for (let r = 0; r < 4; r++) {
    const a = (r / 4) * Math.PI * 2 + seed;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.14, 0.55, Math.sin(a) * 0.14),
      new THREE.Vector3(Math.cos(a) * 0.48, 0.14, Math.sin(a) * 0.48),
      new THREE.Vector3(Math.cos(a) * 0.78, 0.0, Math.sin(a) * 0.78),
    ]);
    const rootGeo = new THREE.TubeGeometry(rootCurve, 8, 0.09, 7, false);
    const root = new THREE.Mesh(rootGeo, barkMat);
    tree.add(root);
  }

  // Secondary branches + blossom canopy clusters
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: blossomColor,
    emissive: blossomColor,
    emissiveIntensity: 0.36,
    roughness: 0.55,
    metalness: 0.05,
    sheen: 0.7,
    sheenColor: new THREE.Color(0xfff0f7),
  });

  const branchAngles = [0.2, 1.85, 3.4, 4.95];
  branchAngles.forEach((ba, idx) => {
    const angle = ba + seed * 0.7;
    const reach = 1.15 + (idx % 2) * 0.35;
    const height = 3.5 + (idx % 3) * 0.45;
    const bCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.7 + idx * 0.25, 0),
      new THREE.Vector3(Math.cos(angle) * reach * 0.55, height - 0.3, Math.sin(angle) * reach * 0.55),
      new THREE.Vector3(Math.cos(angle) * reach, height, Math.sin(angle) * reach),
    ]);
    const bGeo = new THREE.TubeGeometry(bCurve, 10, 0.09, 7, false);
    const bMesh = new THREE.Mesh(bGeo, barkMat);
    bMesh.castShadow = true;
    tree.add(bMesh);

    const clusterGeo = new THREE.IcosahedronGeometry(0.92 + (idx % 2) * 0.22, 1);
    const cluster = new THREE.Mesh(clusterGeo, canopyMat);
    cluster.position.set(Math.cos(angle) * reach, height + 0.25, Math.sin(angle) * reach);
    cluster.scale.set(1.25, 0.78, 1.15);
    cluster.castShadow = true;
    tree.add(cluster);
  });

  // Crown canopy cluster
  const crownGeo = new THREE.IcosahedronGeometry(1.15, 1);
  const crown = new THREE.Mesh(crownGeo, canopyMat);
  crown.position.set(0.05, 4.45, -0.05);
  crown.scale.set(1.3, 0.85, 1.25);
  tree.add(crown);

  return tree;
}

export function createGlowingFlower(
  petalHex = 0xf497b6,
  coreHex = 0xf5c97b,
): THREE.Group {
  const flower = new THREE.Group();

  // 1. Curved organic stem pivoted at y = 0
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, 0.38, 0.02),
    new THREE.Vector3(-0.02, 0.78, 0.03),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 10, 0.025, 7, false);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x2c6e58,
    roughness: 0.72,
    metalness: 0.05,
  });
  const stem = new THREE.Mesh(stemGeo, stemMat);
  flower.add(stem);

  // 2. Two curved leaves
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.11, 0.12, 0, 0.28);
  leafShape.quadraticCurveTo(-0.11, 0.12, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.01, bevelEnabled: false });

  const leafL = new THREE.Mesh(leafGeo, stemMat);
  leafL.position.set(0.02, 0.26, 0.02);
  leafL.rotation.set(0.45, 0.3, -0.75);
  flower.add(leafL);

  const leafR = new THREE.Mesh(leafGeo, stemMat);
  leafR.position.set(0.01, 0.38, 0.02);
  leafR.rotation.set(-0.35, -0.4, 0.8);
  flower.add(leafR);

  // 3. Blossom head group
  const head = new THREE.Group();
  head.position.set(-0.02, 0.8, 0.03);
  head.rotation.x = 0.22;

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.14, 0.09, 0.16, 0.29, 0, 0.36);
  petalShape.bezierCurveTo(-0.16, 0.29, -0.14, 0.09, 0, 0);

  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });

  const petalMat = new THREE.MeshPhysicalMaterial({
    color: petalHex,
    emissive: petalHex,
    emissiveIntensity: 0.72,
    roughness: 0.35,
    metalness: 0.05,
    clearcoat: 0.65,
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petalPivot = new THREE.Group();
    petalPivot.rotation.y = a;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.rotation.x = -Math.PI * 0.32;
    petalPivot.add(petal);
    head.add(petalPivot);
  }

  // 4. Glowing golden stamen core
  const coreGeo = new THREE.SphereGeometry(0.075, 16, 16);
  const coreMat = new THREE.MeshStandardMaterial({
    color: coreHex,
    emissive: coreHex,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 0.04;
  head.add(core);

  flower.add(head);
  flower.userData.head = head;
  flower.userData.petalMat = petalMat;
  return flower;
}

/* ---------------- SCENE 3: 6 COMPOSITE FEELING SCULPTURES ---------------- */

export function createRoseFeeling(): THREE.Group {
  const group = new THREE.Group();

  // Stem & calyx
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -1.25, 0),
    new THREE.Vector3(0.08, -0.6, 0.05),
    new THREE.Vector3(0, 0.02, 0),
  ]);
  const stemGeo = new THREE.TubeGeometry(stemCurve, 14, 0.045, 8, false);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x264e3f,
    roughness: 0.65,
    metalness: 0.1,
  });
  group.add(new THREE.Mesh(stemGeo, stemMat));

  // Two thorns / leaves
  const leafGeo = new THREE.ConeGeometry(0.16, 0.42, 4);
  const leaf1 = new THREE.Mesh(leafGeo, stemMat);
  leaf1.position.set(0.22, -0.52, 0.05);
  leaf1.rotation.z = -1.05;
  leaf1.scale.set(1, 1, 0.25);
  group.add(leaf1);

  const leaf2 = new THREE.Mesh(leafGeo, stemMat);
  leaf2.position.set(-0.2, -0.78, -0.04);
  leaf2.rotation.z = 1.1;
  leaf2.scale.set(1, 1, 0.25);
  group.add(leaf2);

  // Sculpted spiral rose petals
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.28, 0.08, 0.34, 0.46, 0, 0.56);
  petalShape.bezierCurveTo(-0.34, 0.46, -0.28, 0.08, 0, 0);
  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });

  const petalMat = new THREE.MeshPhysicalMaterial({
    color: 0xf47ca4,
    emissive: 0x991f4e,
    emissiveIntensity: 0.78,
    roughness: 0.28,
    metalness: 0.08,
    clearcoat: 0.8,
    sheen: 1.0,
    sheenColor: new THREE.Color(0xffd6e6),
  });

  const rings = [
    { count: 4, radius: 0.09, tilt: 0.25, scale: 0.65, y: 0.14 },
    { count: 6, radius: 0.19, tilt: 0.52, scale: 0.88, y: 0.08 },
    { count: 7, radius: 0.3, tilt: 0.82, scale: 1.08, y: 0.0 },
  ];

  rings.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.45;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.set(0, ring.y, ring.radius);
      p.rotation.x = ring.tilt;
      p.scale.setScalar(ring.scale);
      pivot.add(p);
      group.add(pivot);
    }
  });

  // Glowing golden center
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xf5c97b, emissive: 0xf5c97b, emissiveIntensity: 1.6 }),
  );
  core.position.y = 0.25;
  group.add(core);

  return group;
}

export function createStarFeeling(): THREE.Group {
  const group = new THREE.Group();

  const starShape = new THREE.Shape();
  const spikes = 5;
  const outerR = 0.75;
  const innerR = 0.32;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(x, y);
    else starShape.lineTo(x, y);
  }
  starShape.closePath();

  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.09,
    bevelSegments: 3,
  });
  starGeo.center();

  const starMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5c97b,
    metalness: 0.85,
    roughness: 0.15,
    emissive: 0xd99b26,
    emissiveIntensity: 0.75,
    clearcoat: 1,
  });
  group.add(new THREE.Mesh(starGeo, starMat));

  // Orbiting dual halos
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfff0d1,
    emissive: 0xf5c97b,
    emissiveIntensity: 0.9,
    metalness: 0.9,
    roughness: 0.15,
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.024, 12, 64), ringMat);
  ring1.rotation.set(0.55, 0.35, 0);
  group.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.018, 12, 64), ringMat);
  ring2.rotation.set(-0.6, 0.8, 0.2);
  group.add(ring2);

  return group;
}

export function createCrystalFeeling(isSoftwareGl: boolean): THREE.Group {
  const group = new THREE.Group();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xc8b2ff,
    emissive: 0x5c36b8,
    emissiveIntensity: 0.55,
    metalness: 0.08,
    roughness: 0.08,
    ior: 1.75,
    clearcoat: 1,
    iridescence: 0.9,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.78 : 1,
    thickness: 1.2,
  });

  const shards = [
    { pos: [0, 0.15, 0], rot: [0, 0, 0], h: 1.45, r: 0.28 },
    { pos: [0.28, -0.08, 0.14], rot: [0.2, 0.3, -0.38], h: 1.0, r: 0.19 },
    { pos: [-0.26, -0.1, 0.1], rot: [0.15, -0.2, 0.42], h: 0.95, r: 0.18 },
    { pos: [0.06, -0.15, -0.26], rot: [-0.36, 0.1, -0.12], h: 0.85, r: 0.16 },
    { pos: [-0.14, -0.18, -0.22], rot: [-0.3, -0.2, 0.28], h: 0.78, r: 0.15 },
  ];

  shards.forEach((s) => {
    const bodyGeo = new THREE.CylinderGeometry(s.r * 0.4, s.r, s.h, 6);
    const tipGeo = new THREE.ConeGeometry(s.r * 0.4, s.r * 1.1, 6);
    const shard = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, crystalMat);
    const tip = new THREE.Mesh(tipGeo, crystalMat);
    tip.position.y = s.h * 0.5 + s.r * 0.55;
    shard.add(body, tip);
    shard.position.set(s.pos[0], s.pos[1], s.pos[2]);
    shard.rotation.set(s.rot[0], s.rot[1], s.rot[2]);
    group.add(shard);
  });

  // Metallic filigree cradle base
  const baseGeo = new THREE.CylinderGeometry(0.45, 0.25, 0.22, 6);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x2a184a,
    metalness: 0.85,
    roughness: 0.25,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = -0.62;
  group.add(base);

  // Inner light core
  const innerCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: 0xf4d6ff }),
  );
  innerCore.position.y = 0.08;
  group.add(innerCore);

  return group;
}

export function createHeartFeeling(): THREE.Group {
  const group = new THREE.Group();

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.58);
  heartShape.bezierCurveTo(0.05, -0.58, 0.72, -0.18, 0.72, 0.28);
  heartShape.bezierCurveTo(0.72, 0.62, 0.34, 0.76, 0, 0.42);
  heartShape.bezierCurveTo(-0.34, 0.76, -0.72, 0.62, -0.72, 0.28);
  heartShape.bezierCurveTo(-0.72, -0.18, -0.05, -0.58, 0, -0.58);

  const geo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.14,
    bevelSegments: 5,
    curveSegments: 24,
  });
  geo.center();

  const heartMat = new THREE.MeshPhysicalMaterial({
    color: 0xff5c8d,
    emissive: 0xa81645,
    emissiveIntensity: 0.82,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  group.add(new THREE.Mesh(geo, heartMat));

  // Delicate golden filigree ribbon wrapping the heart
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xf5c97b,
    metalness: 0.92,
    roughness: 0.18,
    emissive: 0x9c6b1c,
    emissiveIntensity: 0.4,
  });
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.022, 12, 64), ribbonMat);
  r1.rotation.set(0.7, 0.35, 0);
  group.add(r1);

  const r2 = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.016, 12, 64), ribbonMat);
  r2.rotation.set(-0.65, -0.45, 0.3);
  group.add(r2);

  return group;
}

export function createMoonFeeling(): THREE.Group {
  const group = new THREE.Group();

  // Crescent shape
  const moonShape = new THREE.Shape();
  moonShape.absarc(0, 0, 0.72, -Math.PI * 0.46, Math.PI * 0.46, false);
  moonShape.absarc(0.32, 0, 0.58, Math.PI * 0.42, -Math.PI * 0.42, true);

  const moonGeo = new THREE.ExtrudeGeometry(moonShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 4,
    curveSegments: 32,
  });
  moonGeo.center();

  const moonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0ebff,
    emissive: 0x8979d1,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.25,
    clearcoat: 0.85,
  });
  const crescent = new THREE.Mesh(moonGeo, moonMat);
  crescent.rotation.z = 0.25;
  group.add(crescent);

  // Tiny hanging star inside the crescent arc
  const tinyStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf5c97b,
      emissive: 0xf5c97b,
      emissiveIntensity: 1.5,
      metalness: 0.8,
      roughness: 0.15,
    }),
  );
  tinyStar.position.set(0.18, 0.04, 0.02);
  group.add(tinyStar);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.018, 12, 64),
    new THREE.MeshStandardMaterial({
      color: 0xd6ccff,
      emissive: 0x9980fa,
      emissiveIntensity: 0.6,
      metalness: 0.7,
      roughness: 0.2,
    }),
  );
  halo.rotation.x = Math.PI * 0.38;
  group.add(halo);

  return group;
}

export function createOrbFeeling(): THREE.Group {
  const group = new THREE.Group();

  // Luminous pearl-pink core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 32, 32),
    new THREE.MeshPhysicalMaterial({
      color: 0xffe4ef,
      emissive: 0xf5b87b,
      emissiveIntensity: 1.15,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1,
    }),
  );
  group.add(core);

  // 3 concentric golden armillary rings
  const ringMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5c97b,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x8f6214,
    emissiveIntensity: 0.45,
  });

  const radii = [0.64, 0.78, 0.94];
  const tilts: Array<[number, number, number]> = [
    [0.45, 0.2, 0],
    [-0.55, 0.7, 0.3],
    [1.1, -0.4, 0.2],
  ];

  radii.forEach((rad, i) => {
    const r = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.025, 14, 64), ringMat);
    r.rotation.set(tilts[i][0], tilts[i][1], tilts[i][2]);
    group.add(r);
  });

  return group;
}

/* ---------------- SCENE 4: FLOATING ISLAND & LIGHT BRIDGE ---------------- */

export function createFloatingIsland(radius = 3.2, maxAnisotropy = 4): THREE.Group {
  const island = new THREE.Group();
  const { map: rockMap, bumpMap: rockBump } = createOrganicBumpTexture('#272042', '#43356e', maxAnisotropy, 128);

  // 1. Lush grassy upper plateau
  const topGeo = new THREE.CylinderGeometry(radius, radius * 0.94, 0.55, 18);
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x203b4d,
    emissive: 0x102233,
    emissiveIntensity: 0.35,
    roughness: 0.78,
    metalness: 0.05,
  });
  const top = new THREE.Mesh(topGeo, topMat);
  top.position.y = -0.275;
  top.receiveShadow = true;
  island.add(top);

  // 2. Sculpted rocky underside cone
  const rockGeo = new THREE.ConeGeometry(radius * 0.95, radius * 1.35, 14, 3);
  const posAttr = rockGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const n = Math.sin(vx * 2.1 + vy * 1.7) * 0.16 + Math.cos(vz * 2.4 - vy) * 0.14;
    posAttr.setXYZ(i, vx * (1 + n), vy, vz * (1 + n));
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    map: rockMap,
    bumpMap: rockBump,
    bumpScale: 0.12,
    roughness: 0.9,
    metalness: 0.08,
  });
  const rock = new THREE.Mesh(rockGeo, rockMat);
  rock.rotation.x = Math.PI;
  rock.position.y = -0.55 - radius * 0.65;
  island.add(rock);

  // 3. Hanging crystalline stalactites
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xb199ff,
    emissive: 0x6b4ce6,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.2,
  });
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + 0.4;
    const stal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 5), crystalMat);
    stal.rotation.x = Math.PI;
    stal.position.set(Math.cos(angle) * radius * 0.48, -1.25 - (i % 2) * 0.35, Math.sin(angle) * radius * 0.48);
    island.add(stal);
  }

  return island;
}

export interface BridgeRig {
  group: THREE.Group;
  plankMaterials: THREE.MeshStandardMaterial[];
  archMaterials: THREE.MeshStandardMaterial[];
}

export function createLightBridge(length = 16): BridgeRig {
  const group = new THREE.Group();
  const plankMaterials: THREE.MeshStandardMaterial[] = [];
  const archMaterials: THREE.MeshStandardMaterial[] = [];

  const steps = 16;
  const plankGeo = new THREE.BoxGeometry(2.3, 0.09, length / steps - 0.14);

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const z = -t * length;
    const archY = Math.sin(t * Math.PI) * 1.1;

    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffeef6,
      emissive: 0xf497b6,
      emissiveIntensity: 0.48,
      roughness: 0.2,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    });
    plankMaterials.push(pMat);

    const plank = new THREE.Mesh(plankGeo, pMat);
    plank.position.set(0, archY, z);
    plank.rotation.x = Math.cos(t * Math.PI) * 0.18;
    group.add(plank);

    // Side light pillars every 3 steps
    if (i % 3 === 0 || i === steps - 1) {
      [-1.25, 1.25].forEach((sideX) => {
        const pillarMat = new THREE.MeshStandardMaterial({
          color: 0xf5c97b,
          emissive: 0xf5c97b,
          emissiveIntensity: 0.6,
          metalness: 0.85,
          roughness: 0.2,
        });
        archMaterials.push(pillarMat);

        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 1.1, 8), pillarMat);
        pillar.position.set(sideX, archY + 0.55, z);
        group.add(pillar);

        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), pillarMat);
        orb.position.set(sideX, archY + 1.18, z);
        group.add(orb);
      });
    }
  }

  // Sweeping side energy rails
  [-1.25, 1.25].forEach((sideX) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      pts.push(new THREE.Vector3(sideX, Math.sin(t * Math.PI) * 1.1 + 0.9, -t * length));
    }
    const railCurve = new THREE.CatmullRomCurve3(pts);
    const railGeo = new THREE.TubeGeometry(railCurve, 28, 0.032, 8, false);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0xf5c97b,
      emissive: 0xf5c97b,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.8,
    });
    group.add(new THREE.Mesh(railGeo, railMat));
  });

  return { group, plankMaterials, archMaterials };
}

/* ---------------- SCENE 5: ANATOMICALLY-INSPIRED 3D HUMAN HEART ---------------- */

export interface HeartRig {
  group: THREE.Group;
  muscleMaterial: THREE.MeshPhysicalMaterial;
  vesselMaterial: THREE.MeshPhysicalMaterial;
  coronaryMaterial: THREE.MeshStandardMaterial;
  pulseRings: THREE.Mesh[];
}

export function createAnatomicalHeart(maxAnisotropy: number): HeartRig {
  const group = new THREE.Group();
  const { map: muscleMap, bumpMap: muscleBump } = createOrganicBumpTexture('#6b0f2b', '#a82246', maxAnisotropy, 256);

  const muscleMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x8f1538,
    map: muscleMap,
    bumpMap: muscleBump,
    bumpScale: 0.06,
    emissive: 0x5c0820,
    emissiveIntensity: 0.55,
    roughness: 0.34,
    metalness: 0.06,
    clearcoat: 0.82,
    clearcoatRoughness: 0.22,
    sheen: 0.85,
    sheenColor: new THREE.Color(0xff9bb8),
  });

  const vesselMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x731438,
    emissive: 0x3b081b,
    emissiveIntensity: 0.35,
    roughness: 0.42,
    metalness: 0.05,
    clearcoat: 0.6,
  });

  const coronaryMaterial = new THREE.MeshStandardMaterial({
    color: 0xf5c97b,
    emissive: 0xf47ca4,
    emissiveIntensity: 1.05,
    roughness: 0.25,
    metalness: 0.4,
  });

  // 1. Primary sculpted ventricular mass (asymmetric tapered cardiac apex)
  const ventGeo = new THREE.SphereGeometry(1.15, 48, 40);
  const pos = ventGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Taper smoothly downward into the anatomical cardiac apex angled to viewer's right (anatomical left)
    const normalizedY = (y + 1.15) / 2.3; // 0 at bottom, 1 at top
    const taper = 0.28 + 0.78 * Math.pow(normalizedY, 0.58);
    x *= taper * 0.94;
    z *= taper * 0.82;

    // Tilt apex slightly rightward & forward
    if (y < 0.1) {
      const apexPull = Math.pow(Math.max(0, 0.1 - y) / 1.25, 1.3);
      x += apexPull * 0.38;
      z += apexPull * 0.18;
      y -= apexPull * 0.25;
    }

    // Subtle anterior interventricular sulcus groove
    const groove = Math.exp(-Math.pow((x - 0.12) * 3.8, 2)) * (z > 0 ? 0.075 : 0.03);
    z -= Math.sign(z) * groove;

    // Subtle organic muscular contour
    x += Math.sin(y * 3.2 + z * 2.5) * 0.025;
    pos.setXYZ(i, x, y, z);
  }
  ventGeo.computeVertexNormals();
  const ventricles = new THREE.Mesh(ventGeo, muscleMaterial);
  ventricles.position.y = -0.15;
  group.add(ventricles);

  // 2. Right Atrium & Auricle (upper left from viewer's perspective)
  const rightAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 24), muscleMaterial);
  rightAtrium.scale.set(0.95, 1.05, 0.88);
  rightAtrium.position.set(-0.62, 0.58, 0.1);
  group.add(rightAtrium);

  // 3. Left Atrium & Auricle (upper right/back)
  const leftAtrium = new THREE.Mesh(new THREE.SphereGeometry(0.52, 28, 24), muscleMaterial);
  leftAtrium.scale.set(1.05, 0.9, 0.92);
  leftAtrium.position.set(0.5, 0.65, -0.18);
  group.add(leftAtrium);

  // 4. Ascending Aorta & Aortic Arch
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.08, 0.55, 0.08),
    new THREE.Vector3(-0.18, 1.15, 0.05),
    new THREE.Vector3(0.12, 1.56, -0.08),
    new THREE.Vector3(0.45, 1.38, -0.35),
    new THREE.Vector3(0.42, 0.35, -0.58),
  ]);
  const aorta = new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 32, 0.23, 16, false), vesselMaterial);
  group.add(aorta);

  // 5. Three Superior Aortic Arch Branches (brachiocephalic, carotid, subclavian)
  const branchConfigs = [
    [new THREE.Vector3(-0.06, 1.44, -0.01), new THREE.Vector3(-0.18, 1.98, 0.02)],
    [new THREE.Vector3(0.12, 1.56, -0.08), new THREE.Vector3(0.14, 2.08, -0.06)],
    [new THREE.Vector3(0.3, 1.5, -0.2), new THREE.Vector3(0.44, 1.96, -0.22)],
  ];
  branchConfigs.forEach(([start, end]) => {
    const mid = start.clone().lerp(end, 0.5);
    mid.x += 0.03;
    const bCurve = new THREE.CatmullRomCurve3([start, mid, end]);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(bCurve, 10, 0.075, 10, false), vesselMaterial);
    group.add(branch);
  });

  // 6. Pulmonary Trunk bifurcating left/right
  const pulmCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 0.52, 0.34),
    new THREE.Vector3(0.24, 0.98, 0.24),
    new THREE.Vector3(0.38, 1.15, 0.02),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(pulmCurve, 16, 0.18, 14, false), vesselMaterial));

  const pulmRight = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, 1.12, 0.02),
    new THREE.Vector3(-0.45, 1.05, -0.14),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(pulmRight, 10, 0.12, 12, false), vesselMaterial));

  // 7. Superior Vena Cava
  const svcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.66, 0.72, -0.02),
    new THREE.Vector3(-0.68, 1.35, -0.05),
    new THREE.Vector3(-0.64, 1.88, -0.08),
  ]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(svcCurve, 14, 0.17, 12, false), vesselMaterial));

  // 8. Luminous Coronary Arteries hugging the anterior & lateral myocardium
  const coronaryPaths = [
    [
      new THREE.Vector3(0.05, 0.62, 0.58),
      new THREE.Vector3(0.12, 0.15, 0.85),
      new THREE.Vector3(0.2, -0.45, 0.72),
      new THREE.Vector3(0.34, -0.95, 0.42),
    ],
    [
      new THREE.Vector3(0.14, 0.12, 0.84),
      new THREE.Vector3(0.55, -0.15, 0.68),
      new THREE.Vector3(0.75, -0.52, 0.35),
    ],
    [
      new THREE.Vector3(-0.18, 0.55, 0.68),
      new THREE.Vector3(-0.56, 0.18, 0.65),
      new THREE.Vector3(-0.64, -0.35, 0.46),
    ],
  ];

  coronaryPaths.forEach((pts) => {
    const cCurve = new THREE.CatmullRomCurve3(pts);
    const cMesh = new THREE.Mesh(new THREE.TubeGeometry(cCurve, 22, 0.024, 8, false), coronaryMaterial);
    group.add(cMesh);
  });

  // 9. Expanding Heartbeat Pulse Rings
  const pulseRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rGeo = new THREE.TorusGeometry(1.4, 0.018, 10, 72);
    const rMat = new THREE.MeshBasicMaterial({
      color: i === 1 ? 0xf5c97b : 0xf497b6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(rGeo, rMat);
    ring.userData.phaseOffset = i / 3;
    group.add(ring);
    pulseRings.push(ring);
  }

  return { group, muscleMaterial, vesselMaterial, coronaryMaterial, pulseRings };
}
