import * as THREE from 'three';
import { type PortfolioMode } from '../../data/portfolio.data';
import { configureSharpTexture } from './shared';

export function createTickerTexture(mode: PortfolioMode, maxAnisotropy = 8): THREE.CanvasTexture {
  const w = 2048;
  const h = 80;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) drawTicker(ctx, w, h, mode);
  const tex = configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function updateTickerTexture(tex: THREE.CanvasTexture, mode: PortfolioMode): void {
  const canvas = tex.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  drawTicker(ctx, canvas.width, canvas.height, mode);
  tex.needsUpdate = true;
}

function drawTicker(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
): void {
  const accent = mode === 'PENTEST' ? '#ef4444' : '#06b6d4';
  ctx.fillStyle = '#030712';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 4);
  ctx.fillRect(0, h - 4, w, 4);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';
  const text =
    '★  IMAM AL ARISYI  •  BACKEND & PLATFORM ENGINEER  •  eJPT CERTIFIED  •  OAUTH2 / JWKS  •  KAFKA & gRPC  •  WAZUH SIEM + SURICATA IDS  •  ';
  ctx.fillText(text, 24, h / 2);
}
