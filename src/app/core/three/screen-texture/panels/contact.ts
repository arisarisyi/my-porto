import { PERSONAL_INFO, type Lang } from '../../../data/portfolio.data';
import { drawPanelHeader, roundRect } from '../shared';

export function drawContactPanel(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lang: Lang,
  accent: string,
  accentSoft: string,
  accentBorder: string,
): void {
  drawPanelHeader(ctx, w, '06 // CONTACT', 'DIRECT CHANNELS & CVs', accent);
  const rows: [string, string][] = [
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
