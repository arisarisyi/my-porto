import { EXPERIENCES, type PortfolioMode } from '../../../data/portfolio.data';
import { drawPanelHeader, roundRect } from '../shared';

export function drawExperiencePanel(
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
