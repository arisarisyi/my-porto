import {
  MODE_METADATA,
  PERSONAL_INFO,
  type Lang,
  type PortfolioMode,
} from '../../../data/portfolio.data';
import { drawPanelHeader, roundRect } from '../shared';

export function drawOverviewPanel(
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
    [180, 175, 115, 34, 0.45],
    [350, 265, 110, 22, 0.05],
    [455, 145, 95, 62, -0.1],
    [655, 160, 48, 52, 0.25],
    [875, 200, 115, 40, 0.2],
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
