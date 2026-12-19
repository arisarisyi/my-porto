import { drawPanelHeader, roundRect } from '../shared';

export function drawTelemetryPanel(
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
