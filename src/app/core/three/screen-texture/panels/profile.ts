import {
  MODE_METADATA,
  PERSONAL_INFO,
  type Lang,
  type PortfolioMode,
} from '../../../data/portfolio.data';
import { getBadgePhotoImg } from '../badge-photo';
import { drawPanelHeader, roundRect } from '../shared';

export function drawProfilePanel(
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
  ctx.save();
  roundRect(ctx, 30, 108, 128, 128, 16);
  ctx.clip();
  const badgePhotoImg = getBadgePhotoImg();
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
