import { SKILL_CATEGORIES, type Lang, type PortfolioMode } from '../../../data/portfolio.data';
import { drawPanelHeader, roundRect } from '../shared';

export function drawSkillsPanel(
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
