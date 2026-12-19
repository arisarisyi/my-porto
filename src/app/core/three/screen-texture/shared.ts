import * as THREE from 'three';

export function configureSharpTexture(
  tex: THREE.CanvasTexture,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function drawPanelHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  title: string,
  subtitle: string,
  accent: string,
  liveLabel = 'LIVE',
): void {
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 30px Inter, system-ui, sans-serif';
  ctx.fillText(title, 30, 52);
  ctx.fillStyle = accent;
  ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(subtitle, 30, 76);
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(w - 92, 46, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 14px ui-monospace, monospace';
  ctx.fillText(liveLabel, w - 80, 51);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.fillRect(30, 88, w - 60, 1.5);
}
