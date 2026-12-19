import * as THREE from 'three';
import { type PortfolioMode } from '../../data/portfolio.data';
import { configureSharpTexture, roundRect } from './shared';

export function createLiveClockTexture(
  mode: PortfolioMode,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 420;
  canvas.height = 110;
  const ctx = canvas.getContext('2d');
  if (ctx) drawLiveClock(ctx, canvas.width, canvas.height, mode);
  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

export function updateLiveClockTexture(tex: THREE.CanvasTexture, mode: PortfolioMode): void {
  const canvas = tex.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  drawLiveClock(ctx, canvas.width, canvas.height, mode);
  tex.needsUpdate = true;
}

function drawLiveClock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
): void {
  const accent = mode === 'PENTEST' ? '#ef4444' : '#06b6d4';
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(7, 17, 32, 0.92)';
  roundRect(ctx, 2, 2, w - 4, h - 4, 12);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-GB', { hour12: false });
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 50px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(timeStr, w - 22, 60);
  ctx.fillStyle = accent;
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.fillText('LOCAL COMMAND TIME (UTC+7/+8)', w - 22, 90);
  ctx.textAlign = 'left';
}
