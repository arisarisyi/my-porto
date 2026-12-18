import { type LocalizedText } from '../data/portfolio.data';

export type ScreenId = 'profile' | 'experience' | 'projects' | 'skills' | 'certs' | 'contact';

export type PanelVisualKind =
  | 'profile'
  | 'experience'
  | 'skills'
  | 'overview'
  | 'projects'
  | 'certs'
  | 'contact'
  | 'telemetry'
  | 'security'
  | 'architecture';

export interface PanoramicPanelConfig {
  meshName: string;
  stationId: ScreenId;
  visualKind: PanelVisualKind;
  angleStartDeg: number;
  angleEndDeg: number;
  yMin: number;
  yMax: number;
  hoverTitle: LocalizedText;
  cameraPosition: [number, number, number];
  targetPosition: [number, number, number];
}

export interface ScreenConfig {
  id: ScreenId;
  meshName: string;
  code: string;
  shortLabel: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  cameraPosition: [number, number, number];
  targetPosition: [number, number, number];
}

export const WALL_RADIUS = 14.5;

function panelCameraPose(
  angleStartDeg: number,
  angleEndDeg: number,
  yMin: number,
  yMax: number,
  zoomDist = 5.6,
): {
  cameraPosition: [number, number, number];
  targetPosition: [number, number, number];
} {
  const midDeg = (angleStartDeg + angleEndDeg) / 2;
  const midRad = (midDeg * Math.PI) / 180;
  const yMid = (yMin + yMax) / 2;
  const camR = WALL_RADIUS - zoomDist;

  return {
    targetPosition: [
      Number((WALL_RADIUS * Math.sin(midRad)).toFixed(2)),
      Number(yMid.toFixed(2)),
      Number((WALL_RADIUS * Math.cos(midRad)).toFixed(2)),
    ],
    cameraPosition: [
      Number((camR * Math.sin(midRad)).toFixed(2)),
      Number(yMid.toFixed(2)),
      Number((camR * Math.cos(midRad)).toFixed(2)),
    ],
  };
}

/**
 * 10-tile curved panoramic video wall spanning 228° -> 132° (96° arc)
 * with height y = 1.65 -> 6.95 (5.3m tall), matching native canvas aspect ratios
 * so all typography and graphics render sharp without horizontal stretching.
 */
export const PANORAMIC_PANELS: PanoramicPanelConfig[] = [
  // --- LEFT WING (228° -> 205°, 23° = 5.82m wide x 1.68m tall per tile -> 3.46:1) ---
  {
    meshName: 'screen_profile',
    stationId: 'profile',
    visualKind: 'profile',
    angleStartDeg: 228,
    angleEndDeg: 205,
    yMin: 5.27,
    yMax: 6.95,
    hoverTitle: { id: '01 • Identitas & Profil', en: '01 • Identity & Profile' },
    ...panelCameraPose(228, 205, 5.27, 6.95, 5.8),
  },
  {
    meshName: 'screen_experience',
    stationId: 'experience',
    visualKind: 'experience',
    angleStartDeg: 228,
    angleEndDeg: 205,
    yMin: 3.46,
    yMax: 5.14,
    hoverTitle: { id: '02 • Pengalaman Kerja', en: '02 • Work Experience' },
    ...panelCameraPose(228, 205, 3.46, 5.14, 5.8),
  },
  {
    meshName: 'screen_skills',
    stationId: 'skills',
    visualKind: 'skills',
    angleStartDeg: 228,
    angleEndDeg: 205,
    yMin: 1.65,
    yMax: 3.33,
    hoverTitle: { id: '04 • Keahlian & Tools', en: '04 • Skills & Arsenal' },
    ...panelCameraPose(228, 205, 1.65, 3.33, 5.8),
  },

  // --- CENTER BAY (204° -> 156°, 48° = 12.15m wide) ---
  // Top Hero: 12.15m x 3.20m -> 3.80:1
  {
    meshName: 'screen_overview',
    stationId: 'profile',
    visualKind: 'overview',
    angleStartDeg: 204,
    angleEndDeg: 156,
    yMin: 3.75,
    yMax: 6.95,
    hoverTitle: {
      id: 'Command Overview • Profil Imam Al Arisyi',
      en: 'Command Overview • Imam Al Arisyi Profile',
    },
    ...panelCameraPose(204, 156, 3.75, 6.95, 8.6),
  },
  // Bottom 3 Center Tiles: 3.90m x 1.95m -> 2.00:1
  {
    meshName: 'screen_projects',
    stationId: 'projects',
    visualKind: 'projects',
    angleStartDeg: 204,
    angleEndDeg: 188.6,
    yMin: 1.65,
    yMax: 3.6,
    hoverTitle: { id: '03 • Proyek & Arsitektur', en: '03 • Systems & Projects' },
    ...panelCameraPose(204, 188.6, 1.65, 3.6, 5.0),
  },
  {
    meshName: 'screen_certs',
    stationId: 'certs',
    visualKind: 'certs',
    angleStartDeg: 187.7,
    angleEndDeg: 172.3,
    yMin: 1.65,
    yMax: 3.6,
    hoverTitle: { id: '05 • Sertifikasi & Edukasi', en: '05 • Certifications & Edu' },
    ...panelCameraPose(187.7, 172.3, 1.65, 3.6, 5.0),
  },
  {
    meshName: 'screen_contact',
    stationId: 'contact',
    visualKind: 'contact',
    angleStartDeg: 171.4,
    angleEndDeg: 156,
    yMin: 1.65,
    yMax: 3.6,
    hoverTitle: { id: '06 • Kontak & Unduh CV', en: '06 • Contact & CVs' },
    ...panelCameraPose(171.4, 156, 1.65, 3.6, 5.0),
  },

  // --- RIGHT WING (155° -> 132°, 23° = 5.82m wide x 1.68m tall per tile -> 3.46:1) ---
  {
    meshName: 'screen_telemetry',
    stationId: 'projects',
    visualKind: 'telemetry',
    angleStartDeg: 155,
    angleEndDeg: 132,
    yMin: 5.27,
    yMax: 6.95,
    hoverTitle: {
      id: 'Telemetry • Prometheus & Fleet MQTT',
      en: 'Telemetry • Prometheus & Fleet MQTT',
    },
    ...panelCameraPose(155, 132, 5.27, 6.95, 5.8),
  },
  {
    meshName: 'screen_security',
    stationId: 'projects',
    visualKind: 'security',
    angleStartDeg: 155,
    angleEndDeg: 132,
    yMin: 3.46,
    yMax: 5.14,
    hoverTitle: {
      id: 'SOC / Red Team • Wazuh + Suricata',
      en: 'SOC / Red Team • Wazuh + Suricata',
    },
    ...panelCameraPose(155, 132, 3.46, 5.14, 5.8),
  },
  {
    meshName: 'screen_architecture',
    stationId: 'skills',
    visualKind: 'architecture',
    angleStartDeg: 155,
    angleEndDeg: 132,
    yMin: 1.65,
    yMax: 3.33,
    hoverTitle: {
      id: 'Arsitektur • OAuth2/JWKS, gRPC & Kafka',
      en: 'Architecture • OAuth2/JWKS, gRPC & Kafka',
    },
    ...panelCameraPose(155, 132, 1.65, 3.33, 5.8),
  },
];

function findPanelPose(meshName: string): {
  cameraPosition: [number, number, number];
  targetPosition: [number, number, number];
} {
  const panel = PANORAMIC_PANELS.find((p) => p.meshName === meshName);
  return panel
    ? { cameraPosition: panel.cameraPosition, targetPosition: panel.targetPosition }
    : { cameraPosition: [0, 3.85, 10.4], targetPosition: [0, 3.55, -5.0] };
}

export const INTERACTIVE_SCREENS: ScreenConfig[] = [
  {
    id: 'profile',
    meshName: 'screen_profile',
    code: '01',
    shortLabel: { id: 'Profil', en: 'Profile' },
    title: { id: 'Identitas & Ringkasan', en: 'Identity & Bio' },
    subtitle: { id: 'IMAM AL ARISYI // BONTANG, ID', en: 'IMAM AL ARISYI // BONTANG, ID' },
    description: {
      id: 'Backend & Platform Engineer dengan keahlian sistem terdistribusi, autentikasi OAuth2/JWKS, serta Offensive Security (eJPT).',
      en: 'Backend & Platform Engineer specializing in distributed systems, OAuth2/JWKS identity, and Offensive Security (eJPT).',
    },
    ...findPanelPose('screen_profile'),
  },
  {
    id: 'experience',
    meshName: 'screen_experience',
    code: '02',
    shortLabel: { id: 'Karier', en: 'Experience' },
    title: { id: 'Pengalaman Profesional', en: 'Professional Experience' },
    subtitle: {
      id: 'REKAM JEJAK ENGINEERING & SECURITY',
      en: 'ENGINEERING & SECURITY TRACK RECORD',
    },
    description: {
      id: 'Perjalanan karier membangun microservices, platform SSO, observabilitas, dan SIEM/IDS di lingkungan enterprise.',
      en: 'Career journey building microservices, SSO platforms, observability stacks, and enterprise SIEM/IDS.',
    },
    ...findPanelPose('screen_experience'),
  },
  {
    id: 'projects',
    meshName: 'screen_projects',
    code: '03',
    shortLabel: { id: 'Proyek', en: 'Projects' },
    title: { id: 'Proyek & Arsitektur Sistem', en: 'Systems & Security Projects' },
    subtitle: {
      id: 'PRODUKSI // INFRASTRUKTUR // RED & BLUE',
      en: 'PRODUCTION // INFRASTRUCTURE // RED & BLUE',
    },
    description: {
      id: 'Implementasi nyata mulai dari SSO OAuth2/JWKS, Wazuh + Suricata, Grafana Observability, hingga Fleet Telemetry MQTT.',
      en: 'Production systems spanning OAuth2/JWKS SSO, Wazuh + Suricata, Grafana Observability, and MQTT Fleet Telemetry.',
    },
    ...findPanelPose('screen_projects'),
  },
  {
    id: 'skills',
    meshName: 'screen_skills',
    code: '04',
    shortLabel: { id: 'Keahlian', en: 'Skills' },
    title: { id: 'Tech Stack & Security Arsenal', en: 'Tech Stack & Security Arsenal' },
    subtitle: { id: 'BACKEND // CLOUD // OFFENSIVE TOOLS', en: 'BACKEND // CLOUD // OFFENSIVE TOOLS' },
    description: {
      id: 'Ekosistem bahasa pemrograman, arsitektur backend, observabilitas, serta perangkat penetrasi & pertahanan siber.',
      en: 'Programming languages, backend architecture, observability, and offensive/defensive security tooling.',
    },
    ...findPanelPose('screen_skills'),
  },
  {
    id: 'certs',
    meshName: 'screen_certs',
    code: '05',
    shortLabel: { id: 'Sertifikasi', en: 'Certs' },
    title: { id: 'Sertifikasi & Pendidikan', en: 'Certifications & Education' },
    subtitle: {
      id: 'KREDENSIAL TERVERIFIKASI & AKADEMIK',
      en: 'VERIFIED CREDENTIALS & ACADEMICS',
    },
    description: {
      id: 'Sertifikasi profesional (eJPT, CJWPT, Web-RTA, ICCA, Aviatrix ACE, ISO 27001) serta latar belakang Teknik Informatika.',
      en: 'Professional certifications (eJPT, CJWPT, Web-RTA, ICCA, Aviatrix ACE, ISO 27001) and Informatics Engineering degree.',
    },
    ...findPanelPose('screen_certs'),
  },
  {
    id: 'contact',
    meshName: 'screen_contact',
    code: '06',
    shortLabel: { id: 'Kontak', en: 'Contact' },
    title: { id: 'Kontak & Unduh CV', en: 'Contact & CV Downloads' },
    subtitle: { id: 'TERHUBUNG LANGSUNG // KALTIM & REMOTE', en: 'DIRECT CHANNEL // REMOTE & ON-SITE' },
    description: {
      id: 'Hubungi via email, telepon, GitHub, LinkedIn, Medium, atau unduh CV Software Engineer & Penetration Tester.',
      en: 'Reach out via email, phone, GitHub, LinkedIn, Medium, or download Software Engineer & Pentester CVs.',
    },
    ...findPanelPose('screen_contact'),
  },
];

export const HOME_CAMERA_POSITION: [number, number, number] = [0, 3.35, 9.8];
export const HOME_TARGET_POSITION: [number, number, number] = [0, 2.85, -4.5];

export const CHARACTER_MESH_NAME = 'character_profile';
export const CHARACTER_CAMERA_POSE = {
  cameraPosition: [0, 1.95, 4.1] as [number, number, number],
  targetPosition: [0, 1.45, 0] as [number, number, number],
};

/**
 * Pulls the home camera slightly back on narrower viewports so the entire
 * curved command center remains framed across tablets and phones.
 */
export function getResponsiveHomeCameraPosition(aspect: number): [number, number, number] {
  if (aspect >= 1.45) return HOME_CAMERA_POSITION;
  const extraZ = Math.min(4.2, (1.45 - aspect) * 4.5);
  return [0, 3.55, Number((9.8 + extraZ).toFixed(2))];
}
