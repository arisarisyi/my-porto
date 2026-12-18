import * as THREE from 'three';
import { type PanelVisualKind, type PanoramicPanelConfig } from '../config/screens.config';
import {
  CERTIFICATIONS,
  EDUCATION,
  EXPERIENCES,
  MODE_METADATA,
  PERSONAL_INFO,
  PROJECTS,
  SKILL_CATEGORIES,
  type Lang,
  type PortfolioMode,
} from '../data/portfolio.data';

/**
 * Pixel sizes calibrated to exact physical world-space aspect ratios of each curved tile:
 *  - Side wing tiles (5.82m x 1.68m = 3.46:1)  -> 1408 x 408
 *  - Center hero (12.15m x 3.20m = 3.80:1)     -> 1920 x 506
 *  - Bottom-center 3 (3.90m x 1.95m = 2.00:1)  -> 1024 x 512
 */
function getDims(kind: PanelVisualKind): { w: number; h: number } {
  if (kind === 'overview') return { w: 1920, h: 506 };
  if (kind === 'projects' || kind === 'certs' || kind === 'contact') return { w: 1024, h: 512 };
  return { w: 1408, h: 408 };
}

// --- Badge photo for the identity panel --------------------------------
// The portrait streams in asynchronously; until it arrives the panel draws
// the "IA" monogram fallback, then repaints itself once loaded.
let badgePhotoImg: HTMLImageElement | null = null;
let badgePhotoLoad: Promise<HTMLImageElement | null> | null = null;

function loadBadgePhoto(): Promise<HTMLImageElement | null> {
  if (badgePhotoLoad) return badgePhotoLoad;
  badgePhotoLoad = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      badgePhotoImg = img;
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = '/badge-photo.jpg';
  });
  return badgePhotoLoad;
}

function configureSharpTexture(tex: THREE.CanvasTexture, maxAnisotropy: number): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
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

  // Identity panel: repaint with the real portrait once it has loaded.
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

export function createLiveClockTexture(mode: PortfolioMode, maxAnisotropy = 8): THREE.CanvasTexture {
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

export function createHeaderBannerTexture(
  mode: PortfolioMode,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  // 25.3m x 0.88m = 28.75:1 -> 3456 x 120 (exact 28.8:1 aspect ratio)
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

  // Centered emblem + title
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

function drawTicker(ctx: CanvasRenderingContext2D, w: number, h: number, mode: PortfolioMode): void {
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

export function createMapTableTexture(mode: PortfolioMode, maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) drawMapTable(ctx, size, mode);
  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

export function updateMapTableTexture(tex: THREE.CanvasTexture, mode: PortfolioMode): void {
  const canvas = tex.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  drawMapTable(ctx, canvas.width, mode);
  tex.needsUpdate = true;
}

function drawMapTable(ctx: CanvasRenderingContext2D, size: number, mode: PortfolioMode): void {
  const accent = mode === 'PENTEST' ? '#ef4444' : '#06b6d4';
  const accentSoft = mode === 'PENTEST' ? 'rgba(239,68,68,0.22)' : 'rgba(6,182,212,0.22)';

  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#eef6ff');
  grad.addColorStop(0.75, '#dbe7f4');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  [140, 250, 360, 455].forEach((r) => {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.fillStyle = '#8fa8c2';
  const islands: [number, number, number, number, number][] = [
    [250, 470, 95, 38, 0.55],
    [420, 595, 85, 22, 0.08],
    [490, 440, 82, 74, -0.2],
    [630, 470, 45, 55, 0.3],
    [800, 520, 92, 44, 0.25],
  ];
  islands.forEach(([x, y, rx, ry, rot]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  });

  const bontang: [number, number] = [535, 425];
  const peers: [number, number, string][] = [
    [390, 590, 'JKT'],
    [480, 600, 'SBY'],
    [625, 460, 'MKS'],
    [300, 340, 'SGP'],
  ];

  peers.forEach(([px, py, code]) => {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bontang[0], bontang[1]);
    ctx.quadraticCurveTo((bontang[0] + px) / 2, Math.min(bontang[1], py) - 55, px, py);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillText(code, px + 14, py + 6);
  });

  ctx.fillStyle = accentSoft;
  ctx.beginPath();
  ctx.arc(bontang[0], bontang[1], 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(bontang[0], bontang[1], 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px ui-monospace, monospace';
  ctx.fillText('BONTANG // HQ', bontang[0] - 90, bontang[1] - 48);
}

export function createDeskMonitorTexture(
  index: number,
  mode: PortfolioMode,
  maxAnisotropy = 8,
): THREE.CanvasTexture {
  const w = 512;
  const h = 300;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) drawDeskMonitor(ctx, w, h, index, mode);
  return configureSharpTexture(new THREE.CanvasTexture(canvas), maxAnisotropy);
}

export function updateDeskMonitorTexture(
  tex: THREE.CanvasTexture,
  index: number,
  mode: PortfolioMode,
): void {
  const canvas = tex.image as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext('2d');
  if (!ctx || !canvas) return;
  drawDeskMonitor(ctx, canvas.width, canvas.height, index, mode);
  tex.needsUpdate = true;
}

function drawDeskMonitor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  index: number,
  mode: PortfolioMode,
): void {
  const accent = mode === 'PENTEST' ? '#ef4444' : '#06b6d4';
  const secondary = mode === 'PENTEST' ? '#f59e0b' : '#38bdf8';

  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  const titles = ['CLUSTER HEALTH', 'KAFKA STREAM', 'WAZUH ALERTS', 'OAUTH2 / JWKS', 'PROMETHEUS'];
  ctx.fillStyle = accent;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(titles[index % titles.length], 22, 38);

  if (index % 2 === 0) {
    for (let i = 0; i < 8; i++) {
      const barH = 40 + ((i * 37 + index * 29) % 130);
      ctx.fillStyle = i % 2 === 0 ? accent : secondary;
      ctx.fillRect(28 + i * 58, h - 32 - barH, 34, barH);
    }
  } else {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let x = 24; x < w - 24; x += 18) {
      const y = h * 0.62 + Math.sin(x * 0.04 + index) * 44 + Math.cos(x * 0.09) * 16;
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '15px ui-monospace, monospace';
    ctx.fillText('> status: 200 OK | latency: 11ms', 24, 78);
    ctx.fillText('> active_nodes: 42 | tls: strict', 24, 102);
  }
}

// -------------------------------------------------------------------------
// Main Panoramic Panels (Native Proportional Aspect Ratios!)
// -------------------------------------------------------------------------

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

  // Subtle grid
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

  // Side accent bars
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

function drawPanelHeader(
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

// 1920 x 506
function drawOverviewPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
  lang: Lang,
  accent: string,
  accent2: string,
  accentSoft: string,
  accentBorder: string,
): void {
  const meta = MODE_METADATA[mode];
  drawPanelHeader(
    ctx,
    w,
    `IMAM AL ARISYI // ${meta.shortLabel}`,
    `${PERSONAL_INFO.location.toUpperCase()} • ${meta.title[lang].toUpperCase()}`,
    accent,
    'ONLINE',
  );

  // Left: Nusantara Map (cleanly proportional)
  const mapX = 34;
  const mapY = 106;
  const mapW = 1050;
  const mapH = 310;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
  roundRect(ctx, mapX, mapY, mapW, mapH, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.24)';
  const blobs: [number, number, number, number, number][] = [
    [180, 175, 115, 34, 0.45], // Sumatra
    [350, 265, 110, 22, 0.05], // Java
    [455, 145, 95, 62, -0.1], // Kalimantan
    [655, 160, 48, 52, 0.25], // Sulawesi
    [875, 200, 115, 40, 0.2], // Papua
  ];
  blobs.forEach(([bx, by, rx, ry, rot]) => {
    ctx.beginPath();
    ctx.ellipse(mapX + bx, mapY + by, rx, ry, rot, 0, Math.PI * 2);
    ctx.fill();
  });

  const hq: [number, number] = [mapX + 495, mapY + 135];
  const spokes: [number, number, string][] = [
    [mapX + 295, mapY + 258, 'JAKARTA // CLOUD'],
    [mapX + 415, mapY + 266, 'SURABAYA // API'],
    [mapX + 195, mapY + 82, 'SINGAPORE // GCP'],
    [mapX + 665, mapY + 150, 'SULAWESI // NODE'],
  ];

  spokes.forEach(([sx, sy, label]) => {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(hq[0], hq[1]);
    ctx.quadraticCurveTo((hq[0] + sx) / 2, Math.min(hq[1], sy) - 36, sx, sy);
    ctx.stroke();

    ctx.fillStyle = accent2;
    ctx.beginPath();
    ctx.arc(sx, sy, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(label, sx + 12, sy + 5);
  });

  [42, 24].forEach((r, idx) => {
    ctx.strokeStyle = accent;
    ctx.lineWidth = idx === 0 ? 1.5 : 2.5;
    ctx.beginPath();
    ctx.arc(hq[0], hq[1], r, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(hq[0], hq[1], 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px ui-monospace, monospace';
  ctx.fillText('BONTANG — BASE HQ', hq[0] - 85, hq[1] - 50);

  // Right: Live KPIs (leave top-right corner clear for separate live clock overlay)
  const rx = 1118;
  const rw = w - rx - 34;
  const kpis = [
    { name: 'OAUTH2 / JWKS SSO', metric: '10+ APPS', pct: 0.94 },
    { name: 'WAZUH SIEM + SURICATA', metric: '40+ SERVERS', pct: 0.88 },
    { name: 'NESTJS + KAFKA + gRPC', metric: '10+ SERVICES', pct: 0.92 },
    { name: 'OFFENSIVE LAB (eJPT)', metric: '100% WEB', pct: 1.0 },
  ];

  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.fillText('DEPLOYED SYSTEMS', rx, 198);

  kpis.forEach((s, idx) => {
    const sy = 232 + idx * 48;
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px Inter, system-ui, sans-serif';
    ctx.fillText(s.name, rx, sy);

    ctx.fillStyle = accent;
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(s.metric, rx + rw, sy);
    ctx.textAlign = 'left';

    ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
    roundRect(ctx, rx, sy + 10, rw, 8, 4);
    ctx.fill();

    ctx.fillStyle = idx % 2 === 0 ? accent : accent2;
    roundRect(ctx, rx, sy + 10, rw * s.pct, 8, 4);
    ctx.fill();
  });

  // Bottom bar
  ctx.fillStyle = accentSoft;
  roundRect(ctx, 34, h - 72, w - 68, 46, 10);
  ctx.fill();
  ctx.strokeStyle = accentBorder;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px Inter, system-ui, sans-serif';
  ctx.fillText(`"${meta.tagline[lang]}"`, 54, h - 43);

  ctx.fillStyle = accent;
  ctx.font = 'bold 17px ui-monospace, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(
    lang === 'id' ? '[ KLIK UNTUK DETAIL PROFIL ]' : '[ CLICK FOR PROFILE DETAILS ]',
    w - 54,
    h - 43,
  );
  ctx.textAlign = 'left';
}

// 1408 x 408
function drawProfilePanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
  lang: Lang,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  const meta = MODE_METADATA[mode];
  drawPanelHeader(ctx, w, '01 // IDENTITY', 'IMAM AL ARISYI — PROFILE', accent);

  // Left card: real portrait (badge photo) in a rounded frame — falls back
  // to the "IA" monogram only until the image has streamed in.
  ctx.save();
  roundRect(ctx, 30, 108, 128, 128, 16);
  ctx.clip();
  if (badgePhotoImg) {
    const scale = Math.max(128 / badgePhotoImg.width, 128 / badgePhotoImg.height);
    const dw = badgePhotoImg.width * scale;
    const dh = badgePhotoImg.height * scale;
    ctx.drawImage(badgePhotoImg, 30 + (128 - dw) / 2, 108 + (128 - dh) / 2, dw, dh);
  } else {
    ctx.fillStyle = accentSoft;
    ctx.fillRect(30, 108, 128, 128);
    ctx.fillStyle = accent;
    ctx.font = '800 56px ui-monospace, monospace';
    ctx.fillText('IA', 60, 190);
  }
  ctx.restore();
  ctx.strokeStyle = accentBorder;
  ctx.lineWidth = 2;
  roundRect(ctx, 30, 108, 128, 128, 16);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px Inter, system-ui, sans-serif';
  ctx.fillText(PERSONAL_INFO.name.toUpperCase(), 180, 148);

  ctx.fillStyle = accent;
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  ctx.fillText(meta.title[lang], 180, 184);

  // Tag chips row beneath the role line
  const chips = [
    PERSONAL_INFO.location.toUpperCase(),
    '~4 YRS EXP',
    'eJPT / CJWPT / WEB-RTA',
    meta.shortLabel.toUpperCase(),
  ];
  let chipX = 180;
  chips.forEach((chip) => {
    ctx.font = '700 15px ui-monospace, monospace';
    const chipW = ctx.measureText(chip).width + 28;
    ctx.fillStyle = accentSoft;
    roundRect(ctx, chipX, 206, chipW, 32, 8);
    ctx.fill();
    ctx.strokeStyle = accentBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(chip, chipX + 14, 227);
    chipX += chipW + 12;
  });

  // Right: 3 clean stat tiles
  const stats = [
    { k: 'EXPERIENCE', v: '~4 Years' },
    { k: 'SIEM / IDS', v: '40+ Servers' },
    { k: 'CREDENTIALS', v: '6 Badges' },
  ];
  stats.forEach((st, i) => {
    const bx = 30 + i * 452;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, bx, 260, 434, 114, 12);
    ctx.fill();
    ctx.strokeStyle = accentBorder;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText(st.k, bx + 22, 298);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Inter, system-ui, sans-serif';
    ctx.fillText(st.v, bx + 22, 346);
  });
}

// 1408 x 408
function drawExperiencePanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, '02 // EXPERIENCE', 'CAREER TIMELINE & IMPACT', accent);
  const items = EXPERIENCES.filter((e) => e.modes.includes(mode)).slice(0, 3);
  items.forEach((exp, i) => {
    const y = 108 + i * 94;
    ctx.fillStyle = i === 0 ? accentSoft : 'rgba(15, 23, 42, 0.82)';
    roundRect(ctx, 30, y, w - 60, 82, 10);
    ctx.fill();
    ctx.strokeStyle = i === 0 ? accentBorder : 'rgba(148, 163, 184, 0.22)';
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Inter, system-ui, sans-serif';
    ctx.fillText(exp.role, 50, y + 34);

    ctx.fillStyle = accent;
    ctx.font = '600 19px ui-monospace, monospace';
    ctx.fillText(exp.company, 50, y + 64);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.fillText(exp.period, w - 50, y + 48);
    ctx.textAlign = 'left';
  });
}

// 1408 x 408
function drawSkillsPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  _h: number,
  mode: PortfolioMode,
  lang: Lang,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, '04 // SKILLS & ARSENAL', 'CORE STACK & SECURITY TOOLS', accent);
  const cats = SKILL_CATEGORIES.filter((c) => c.modes.includes(mode)).slice(0, 4);
  cats.forEach((cat, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 30 + col * 684;
    const y = 108 + row * 140;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    roundRect(ctx, x, y, 664, 124, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.fillText(cat.category[lang].toUpperCase(), x + 20, y + 34);

    let px = x + 20;
    let py = y + 54;
    ctx.font = '600 18px Inter, system-ui, sans-serif';
    cat.skills.slice(0, 5).forEach((skill) => {
      const pw = ctx.measureText(skill).width + 24;
      if (px + pw > x + 644) {
        px = x + 20;
        py += 40;
      }
      ctx.fillStyle = accentSoft;
      roundRect(ctx, px, py, pw, 32, 7);
      ctx.fill();
      ctx.strokeStyle = accentBorder;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(skill, px + 12, py + 22);
      px += pw + 10;
    });
  });
}

// 1024 x 512
function drawProjectsPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  _h: number,
  mode: PortfolioMode,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, '03 // PROJECTS', 'PRODUCTION SYSTEMS', accent);
  const items = PROJECTS.filter((p) => p.modes.includes(mode)).slice(0, 3);
  items.forEach((proj, idx) => {
    const y = 108 + idx * 126;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, 30, y, w - 60, 110, 12);
    ctx.fill();
    ctx.strokeStyle = accentBorder;
    ctx.stroke();

    ctx.fillStyle = accentSoft;
    roundRect(ctx, 48, y + 14, 148, 28, 6);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillText(proj.category.toUpperCase(), 60, y + 33);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px Inter, system-ui, sans-serif';
    ctx.fillText(truncate(proj.title, 44), 48, y + 70);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px ui-monospace, monospace';
    ctx.fillText(proj.technologies.slice(0, 4).join(' • '), 48, y + 96);
  });
}

// 1024 x 512
function drawCertsPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: PortfolioMode,
  lang: Lang,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, '05 // CERTS & EDU', 'VERIFIED CREDENTIALS', accent);
  const sorted = [...CERTIFICATIONS].sort((a, b) => {
    const am = a.highlightModes?.includes(mode) ? 0 : 1;
    const bm = b.highlightModes?.includes(mode) ? 0 : 1;
    return am - bm;
  });

  sorted.slice(0, 4).forEach((cert, idx) => {
    const y = 108 + idx * 72;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, 30, y, w - 60, 62, 10);
    ctx.fill();
    ctx.strokeStyle = accentBorder;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillText(cert.issuer.toUpperCase(), 48, y + 23);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Inter, system-ui, sans-serif';
    ctx.fillText(truncate(cert.title, 52), 48, y + 48);
  });

  ctx.fillStyle = accentSoft;
  roundRect(ctx, 30, h - 98, w - 60, 68, 10);
  ctx.fill();
  ctx.strokeStyle = accentBorder;
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.fillText(`EDUCATION // ${EDUCATION.period}`, 48, h - 70);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px Inter, system-ui, sans-serif';
  ctx.fillText(`${EDUCATION.degree[lang]} — ${EDUCATION.university}`, 48, h - 42);
}

// 1024 x 512
function drawContactPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lang: Lang,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, '06 // CONTACT', 'DIRECT CHANNELS & CVs', accent);
  const rows = [
    ['EMAIL', PERSONAL_INFO.email],
    ['PHONE', PERSONAL_INFO.phone],
    ['GITHUB', 'github.com/arisarisyi'],
    ['LINKEDIN', 'linkedin.com/in/imam-al-arisyi'],
  ];

  rows.forEach(([k, v], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 30 + col * 490;
    const y = 116 + row * 124;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, x, y, 474, 106, 12);
    ctx.fill();
    ctx.strokeStyle = accentBorder;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText(k, x + 22, y + 36);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Inter, system-ui, sans-serif';
    ctx.fillText(v, x + 22, y + 76);
  });

  ctx.fillStyle = accentSoft;
  roundRect(ctx, 30, h - 102, w - 60, 72, 12);
  ctx.fill();
  ctx.strokeStyle = accentBorder;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px Inter, system-ui, sans-serif';
  ctx.fillText(
    lang === 'id'
      ? '3 DOKUMEN CV SIAP UNDUH (SE / PENTESTER / UMUM)'
      : '3 DOWNLOADABLE RESUMES READY (SE / PENTESTER / GENERAL)',
    52,
    h - 59,
  );
}

// 1408 x 408
function drawTelemetryPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  accent2: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, 'TELEMETRY // GRAFANA', 'PROMETHEUS + FLEET MQTT', accent);

  const cx = 210;
  const cy = 248;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 102, Math.PI * 0.82, Math.PI * 2.18);
  ctx.stroke();

  ctx.strokeStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(cx, cy, 102, Math.PI * 0.82, Math.PI * 1.98);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('99.9%', cx, cy + 8);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.fillText('UPTIME SLA', cx, cy + 38);
  ctx.textAlign = 'left';

  const gx = 410;
  const gy = 112;
  const gw = w - gx - 34;
  const gh = 200;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  roundRect(ctx, gx, gy, gw, gh, 12);
  ctx.fill();
  ctx.strokeStyle = accentBorder;
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i <= 18; i++) {
    const px = gx + 24 + (i / 18) * (gw - 48);
    const py = gy + 135 - Math.sin(i * 0.65) * 42 - (i % 3) * 14;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  ctx.fillStyle = accent2;
  ctx.font = 'bold 19px ui-monospace, monospace';
  ctx.fillText('MQTT REAL-TIME INGESTION: 14.2K MSG/SEC', gx + 24, gy + 38);

  ctx.fillStyle = accentSoft;
  roundRect(ctx, 410, h - 76, gw, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px Inter, system-ui, sans-serif';
  ctx.fillText('Node Exporter • MySQL Exporter • PostgreSQL Exporter • Redis', 430, h - 46);
}

// 1408 x 408
function drawSecurityPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  _h: number,
  accent: string,
  accent2: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, 'SIEM // OFFENSIVE LAB', 'WAZUH + SURICATA + PENTEST', accent);

  const rx = 205;
  const ry = 246;
  [105, 70, 35].forEach((rad) => {
    ctx.strokeStyle = accentBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.moveTo(rx - 105, ry);
  ctx.lineTo(rx + 105, ry);
  ctx.moveTo(rx, ry - 105);
  ctx.lineTo(rx, ry + 105);
  ctx.stroke();

  ctx.fillStyle = accentSoft;
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.arc(rx, ry, 105, -0.7, 0.35);
  ctx.closePath();
  ctx.fill();

  [
    [rx + 48, ry - 32],
    [rx - 54, ry + 42],
    [rx + 22, ry + 58],
  ].forEach(([bx, by]) => {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  const lx = 390;
  const lw = w - lx - 34;
  const logs = [
    ['[WAZUH SIEM]', '40+ Production Agents Monitored'],
    ['[SURICATA IDS]', 'Deep Packet Inspection & Alert Rules'],
    ['[eJPT // 100%]', 'Web Application & Network Pentesting'],
    ['[RED TEAM]', 'Burp Suite • Metasploit • SQLMap • Nmap'],
  ];

  logs.forEach(([tag, desc], i) => {
    const y = 108 + i * 70;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, lx, y, lw, 56, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.stroke();

    ctx.fillStyle = i % 2 === 0 ? accent : accent2;
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.fillText(tag, lx + 18, y + 34);

    ctx.fillStyle = '#f1f5f9';
    ctx.font = '600 20px Inter, system-ui, sans-serif';
    ctx.fillText(desc, lx + 210, y + 34);
  });
}

// 1408 x 408
function drawArchitecturePanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  accent: string,
  accent2: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, 'SYSTEM ARCHITECTURE', 'SSO OAUTH2 / KAFKA / gRPC', accent);

  const nodes: [number, number, string, string][] = [
    [165, 222, 'OAUTH2 / JWKS', 'Identity Provider'],
    [475, 222, 'API GATEWAY', 'NestJS + RBAC'],
    [785, 222, 'KAFKA BROKER', 'Event Bus'],
    [1095, 222, 'gRPC SERVICES', 'HRIS & Core'],
    [1255, 222, 'DATA', 'PG / Redis'],
  ];

  for (let i = 0; i < nodes.length - 1; i++) {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(nodes[i][0] + 95, nodes[i][1]);
    ctx.lineTo(nodes[i + 1][0] - 95, nodes[i + 1][1]);
    ctx.stroke();
  }

  nodes.forEach(([nx, ny, title, sub], idx) => {
    const bw = idx === 4 ? 170 : 220;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    roundRect(ctx, nx - bw / 2, ny - 54, bw, 108, 12);
    ctx.fill();
    ctx.strokeStyle = idx === 0 ? accent : accentBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = idx % 2 === 0 ? accent : accent2;
    ctx.font = 'bold 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(title, nx, ny - 8);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '16px Inter, system-ui, sans-serif';
    ctx.fillText(sub, nx, ny + 24);
  });
  ctx.textAlign = 'left';

  ctx.fillStyle = accentSoft;
  roundRect(ctx, 30, h - 78, w - 60, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px ui-monospace, monospace';
  ctx.fillText('HIGH AVAILABILITY • ZERO-DOWNTIME AWS S3 MIGRATION • GCP & DOCKER', 50, h - 48);
}

function roundRect(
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

function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}
