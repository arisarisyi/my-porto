import { drawPanelHeader, roundRect } from '../shared';

export function drawArchitecturePanel(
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
    const current = nodes[i];
    const next = nodes[i + 1];
    if (!current || !next) continue;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(current[0] + 95, current[1]);
    ctx.lineTo(next[0] - 95, next[1]);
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
