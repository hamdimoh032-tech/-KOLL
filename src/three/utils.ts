import * as THREE from 'three';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    window.innerWidth < 768;
}

export function createSoftGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(255, 238, 246, 0.82)');
  grad.addColorStop(0.5, 'rgba(244, 151, 182, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(4, 4, 12, 0.85)');
  grad.addColorStop(0.55, 'rgba(4, 4, 12, 0.35)');
  grad.addColorStop(1, 'rgba(4, 4, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMoonSurfaceTexture(maxAnisotropy: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;

  cctx.fillStyle = '#f5effa';
  cctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle lunar maria & craters
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 8 + Math.random() * 44;
    const grad = cctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    grad.addColorStop(0, 'rgba(195, 185, 218, 0.24)');
    grad.addColorStop(0.75, 'rgba(218, 208, 240, 0.1)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    cctx.fillStyle = grad;
    cctx.beginPath();
    cctx.arc(x, y, r, 0, Math.PI * 2);
    cctx.fill();

    const bgrad = bctx.createRadialGradient(x, y, 0, x, y, r);
    bgrad.addColorStop(0, 'rgba(60, 60, 60, 0.32)');
    bgrad.addColorStop(0.85, 'rgba(165, 165, 165, 0.2)');
    bgrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = bgrad;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createOrganicBumpTexture(
  baseHex: string,
  streakHex: string,
  maxAnisotropy: number,
  size = 256,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cctx = cCanvas.getContext('2d')!;
  cctx.fillStyle = baseHex;
  cctx.fillRect(0, 0, size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 160; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 18 + Math.random() * 64;
    const angle = (Math.random() - 0.5) * 0.45;
    cctx.strokeStyle = streakHex;
    cctx.globalAlpha = 0.08 + Math.random() * 0.16;
    cctx.lineWidth = 1 + Math.random() * 2.5;
    cctx.beginPath();
    cctx.moveTo(x, y);
    cctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len + 12);
    cctx.stroke();

    bctx.strokeStyle = i % 2 === 0 ? '#a8a8a8' : '#585858';
    bctx.globalAlpha = 0.18 + Math.random() * 0.25;
    bctx.lineWidth = 1 + Math.random() * 2;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len + 12);
    bctx.stroke();
  }
  cctx.globalAlpha = 1;
  bctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(cCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

/**
 * Samples the Arabic name "چني" from a high-resolution 2D canvas into 3D particle coordinates
 * so glowing cosmic particles coalesce into her exact Arabic name.
 */
export function sampleArabicNameParticles(
  text: string,
  targetCount: number,
  worldWidth = 6.8,
): Float32Array {
  const canvas = document.createElement('canvas');
  const w = 720;
  const h = 280;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 156px "Amiri", "Noto Naskh Arabic", "Cairo", serif';
  ctx.direction = 'rtl';
  ctx.fillText(text, w / 2, h / 2 + 10);

  const img = ctx.getImageData(0, 0, w, h).data;
  const candidates: Array<[number, number]> = [];
  const step = 2;

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const alpha = img[(y * w + x) * 4 + 3];
      if (alpha > 100) {
        candidates.push([x, y]);
      }
    }
  }

  const positions = new Float32Array(targetCount * 3);
  if (candidates.length === 0) {
    return positions;
  }

  const scale = worldWidth / w;
  for (let i = 0; i < targetCount; i++) {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    const px = (pick[0] - w / 2) * scale + (Math.random() - 0.5) * 0.012;
    const py = (h / 2 - pick[1]) * scale + (Math.random() - 0.5) * 0.012;
    const pz = (Math.random() - 0.5) * 0.08;
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
  }

  return positions;
}

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Line).isLine) {
      const renderable = obj as THREE.Mesh;
      if (renderable.geometry) {
        renderable.geometry.dispose();
      }
      const mat = renderable.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => disposeSingleMaterial(m));
      } else if (mat) {
        disposeSingleMaterial(mat);
      }
    }
  });
}

function disposeSingleMaterial(material: THREE.Material): void {
  const matRecord = material as unknown as Record<string, unknown>;
  const mapKeys = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'emissiveMap', 'alphaMap'];
  for (const key of mapKeys) {
    const val = matRecord[key];
    if (val && val instanceof THREE.Texture) {
      val.dispose();
    }
  }
  material.dispose();
}
