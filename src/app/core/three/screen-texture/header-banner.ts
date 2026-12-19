import * as THREE from 'three';
import { type PortfolioMode } from '../../data/portfolio.data';
import { configureSharpTexture } from './shared';

export function createHeaderBannerTexture(
  mode: PortfolioMode,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 3456;
  const h = 120;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) drawHeaderBanner(ctx, w, h, mode);
  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

export function updateHeaderBannerTexture(tex: THREE.CanvasTexture, mode: PortfolioMode): void {
  const canvas = tex.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  drawHeaderBanner(ctx, canvas.width, canvas.height, mode);
  tex.needsUpdate = true;
}

function drawHeaderBanner(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
): void {
  const isPentest = mode === 'PENTEST';
  const accent = isPentest ? '#ef4444' : '#06b6d4';
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#cfd8e3');
  grad.addColorStop(0.5, '#edf2f7');
  grad.addColorStop(1, '#cfd8e3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillStyle = accent;
  ctx.fillRect(0, h - 6, w, 6);
  const centerX = w / 2;
  ctx.save();
  ctx.translate(centerX - 490, h / 2);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(26, -13);
  ctx.lineTo(26, 13);
  ctx.lineTo(0, 28);
  ctx.lineTo(-26, 13);
  ctx.lineTo(-26, -13);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('IA', 0, 2);
  ctx.restore();
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 44px Inter, system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('IMAM AL ARISYI', centerX - 440, h / 2 + 2);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(centerX - 24, h / 2 - 26, 3, 52);
  ctx.fillStyle = '#1e293b';
  ctx.font = '700 32px Inter, system-ui, sans-serif';
  const tagline = isPentest
    ? 'OFFENSIVE SECURITY & PLATFORM COMMAND'
    : 'SCALABLE BACKEND & SECURITY COMMAND';
  ctx.fillText(tagline, centerX + 12, h / 2 + 2);
}
