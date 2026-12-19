import * as THREE from 'three';
import { type PanelVisualKind, type PanoramicPanelConfig } from '../../config/screens.config';
import { type Lang, type PortfolioMode } from '../../data/portfolio.data';
import { loadBadgePhoto } from './badge-photo';
import { configureSharpTexture } from './shared';
import { drawArchitecturePanel } from './panels/architecture';
import { drawCertsPanel } from './panels/certs';
import { drawContactPanel } from './panels/contact';
import { drawExperiencePanel } from './panels/experience';
import { drawOverviewPanel } from './panels/overview';
import { drawProfilePanel } from './panels/profile';
import { drawProjectsPanel } from './panels/projects';
import { drawSecurityPanel } from './panels/security';
import { drawSkillsPanel } from './panels/skills';
import { drawTelemetryPanel } from './panels/telemetry';

function getDims(kind: PanelVisualKind): { w: number; h: number } {
  if (kind === 'overview') return { w: 1920, h: 506 };
  if (kind === 'projects' || kind === 'certs' || kind === 'contact') return { w: 1024, h: 512 };
  return { w: 1408, h: 408 };
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  kind: PanelVisualKind,
  mode: PortfolioMode,
  lang: Lang,
): void {
  const isPentest = mode === 'PENTEST';
  const accent = isPentest ? '#ef4444' : '#06b6d4';
  const accent2 = isPentest ? '#f59e0b' : '#38bdf8';
  const accentSoft = isPentest ? 'rgba(239, 68, 68, 0.16)' : 'rgba(6, 182, 212, 0.16)';
  const accentBorder = isPentest ? 'rgba(239, 68, 68, 0.55)' : 'rgba(6, 182, 212, 0.55)';
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#071223');
  bg.addColorStop(1, '#040a14');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y <= h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = accent;
  ctx.fillRect(0, 20, 6, h - 40);
  ctx.fillStyle = accent2;
  ctx.fillRect(w - 6, 20, 6, h - 40);
  ctx.strokeStyle = accentBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  switch (kind) {
    case 'overview':
      drawOverviewPanel(ctx, w, h, mode, lang, accent, accent2, accentSoft, accentBorder);
      break;
    case 'profile':
      drawProfilePanel(ctx, w, h, mode, lang, accent, accentSoft, accentBorder);
      break;
    case 'experience':
      drawExperiencePanel(ctx, w, h, mode, accent, accentSoft, accentBorder);
      break;
    case 'skills':
      drawSkillsPanel(ctx, w, h, mode, lang, accent, accentSoft, accentBorder);
      break;
    case 'projects':
      drawProjectsPanel(ctx, w, h, mode, accent, accentSoft, accentBorder);
      break;
    case 'certs':
      drawCertsPanel(ctx, w, h, mode, lang, accent, accentSoft, accentBorder);
      break;
    case 'contact':
      drawContactPanel(ctx, w, h, lang, accent, accentSoft, accentBorder);
      break;
    case 'telemetry':
      drawTelemetryPanel(ctx, w, h, accent, accent2, accentSoft, accentBorder);
      break;
    case 'security':
      drawSecurityPanel(ctx, w, h, accent, accent2, accentSoft, accentBorder);
      break;
    case 'architecture':
      drawArchitecturePanel(ctx, w, h, accent, accent2, accentSoft, accentBorder);
      break;
  }
}

export function createPanoramicTexture(
  panel: PanoramicPanelConfig,
  mode: PortfolioMode,
  lang: Lang,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const { w, h } = getDims(panel.visualKind);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawPanel(ctx, w, h, panel.visualKind, mode, lang);
  }
  const texture = configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
  if (panel.visualKind === 'profile') {
    void loadBadgePhoto().then((img) => {
      if (!img) return;
      const cctx = (texture.image as HTMLCanvasElement).getContext('2d');
      if (!cctx) return;
      drawPanel(cctx, w, h, panel.visualKind, mode, lang);
      texture.needsUpdate = true;
    });
  }
  return texture;
}

export function updatePanoramicTexture(
  texture: THREE.CanvasTexture,
  panel: PanoramicPanelConfig,
  mode: PortfolioMode,
  lang: Lang,
): void {
  const canvas = texture.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  drawPanel(ctx, canvas.width, canvas.height, panel.visualKind, mode, lang);
  texture.needsUpdate = true;
}
