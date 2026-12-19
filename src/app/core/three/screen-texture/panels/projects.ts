import { PROJECTS, type PortfolioMode } from '../../../data/portfolio.data';
import { drawPanelHeader, roundRect, truncate } from '../shared';

export function drawProjectsPanel(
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
