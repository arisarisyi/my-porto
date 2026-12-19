import { drawPanelHeader, roundRect } from '../shared';

export function drawSecurityPanel(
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
  const blips: [number, number][] = [
    [rx + 48, ry - 32],
    [rx - 54, ry + 42],
    [rx + 22, ry + 58],
  ];
  blips.forEach(([bx, by]) => {
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  const lx = 390;
  const lw = w - lx - 34;
  const logs: [string, string][] = [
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
