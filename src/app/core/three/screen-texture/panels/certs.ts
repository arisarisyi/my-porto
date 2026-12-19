import {
  CERTIFICATIONS,
  EDUCATION,
  type Lang,
  type PortfolioMode,
} from '../../../data/portfolio.data';
import { drawPanelHeader, roundRect, truncate } from '../shared';

export function drawCertsPanel(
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
