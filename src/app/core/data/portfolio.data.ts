export type PortfolioMode = 'SE' | 'PENTEST';
export type Lang = 'id' | 'en';
export type LocalizedText = Record<Lang, string>;

export interface CVDocument {
  title: LocalizedText;
  url: string;
  description: LocalizedText;
  modes: PortfolioMode[];
}

export interface ModeMetadata {
  mode: PortfolioMode;
  shortLabel: string;
  title: LocalizedText;
  tagline: LocalizedText;
  accentHex: string;
  accentThree: number;
  heroSummary: LocalizedText;
}

export interface PersonalInfo {
  name: string;
  title: LocalizedText;
  location: string;
  phone: string;
  email: string;
  github: string;
  linkedin: string;
  medium: string;
  photo: string;
  /** Square head-and-shoulders crop for the small HUD identity badge. */
  badgePhoto: string;
  logo: string;
  cvs: CVDocument[];
}

export interface SkillCategory {
  category: LocalizedText;
  skills: string[];
  modes: PortfolioMode[];
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  period: string;
  highlights: LocalizedText[];
  modes: PortfolioMode[];
}

export interface ProjectItem {
  id: string;
  title: string;
  description: LocalizedText;
  technologies: string[];
  category: 'Security' | 'Observability' | 'Backend' | 'Infrastructure';
  modes: PortfolioMode[];
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  link?: string;
  highlightModes?: PortfolioMode[];
}

export interface EducationItem {
  degree: LocalizedText;
  university: string;
  period: string;
}

export interface SocialLinkItem {
  name: 'GitHub' | 'LinkedIn' | 'Medium';
  url: string;
  handle: string;
}

export const MODE_METADATA: Record<PortfolioMode, ModeMetadata> = {
  SE: {
    mode: 'SE',
    shortLabel: 'SE // PLATFORM',
    title: {
      id: 'Backend & Platform Engineer',
      en: 'Backend & Platform Engineer',
    },
    tagline: {
      id: 'Membangun sistem terdistribusi yang skalabel dan aman',
      en: 'Building scalable, secure distributed systems',
    },
    accentHex: '#06b6d4',
    accentThree: 0x06b6d4,
    heroSummary: {
      id: 'Backend & Platform Engineer dengan hampir 4 tahun pengalaman dalam membangun microservices skalabel, autentikasi enterprise (OAuth2/JWKS), serta arsitektur cloud terdistribusi (NestJS, gRPC, Kafka, Prometheus/Grafana). Berorientasi pada reliabilitas, observabilitas, dan keamanan sistem, serta bersertifikasi eJPT.',
      en: 'Backend & Platform Engineer with nearly 4 years of experience specializing in scalable microservices, secure enterprise authentication (OAuth2/JWKS), and distributed cloud architectures (NestJS, gRPC, Kafka, Prometheus/Grafana). Security-conscious engineer holding an eJPT certification, continually expanding into Rust for performance-critical workloads.',
    },
  },
  PENTEST: {
    mode: 'PENTEST',
    shortLabel: 'OFFENSIVE // SEC',
    title: {
      id: 'Offensive Security Professional',
      en: 'Offensive Security Professional',
    },
    tagline: {
      id: 'Menguji & menembus sistem untuk menjadikannya lebih tangguh',
      en: 'Breaking systems to make them stronger',
    },
    accentHex: '#ef4444',
    accentThree: 0xef4444,
    heroSummary: {
      id: 'Offensive Security Professional & Backend Engineer dengan sertifikasi eJPT (skor 100% Web App Pentesting), CJWPT, dan Web-RTA. Menggabungkan pengalaman 3+ tahun pengembangan backend, identitas OAuth2/JWT, dan SIEM/IDS (Wazuh/Suricata) untuk menemukan celah arsitektur, melakukan pivoting jaringan, serta memperkuat pertahanan enterprise.',
      en: 'Offensive Security Professional and Backend Engineer with a proven track record of building and breaking distributed systems. Certified eJPT (100% Web Application Pentesting score), CJWPT, and Web-RTA with deep expertise in secure architecture, OAuth2/JWT identity, and Wazuh/Suricata monitoring to uncover backend vulnerabilities and execute network pivoting.',
    },
  },
};

export const PERSONAL_INFO: PersonalInfo = {
  name: 'Imam Al Arisyi',
  title: {
    id: 'Backend & Platform Engineer / Penetration Tester',
    en: 'Backend & Platform Engineer / Penetration Tester',
  },
  location: 'Bontang, Indonesia',
  phone: '+62 857 0679 1704',
  email: 'alarisyi@gmail.com',
  github: 'https://github.com/arisarisyi',
  linkedin: 'https://linkedin.com/in/imam-al-arisyi',
  medium: 'https://medium.com/@arisarisyi',
  photo: '/me.jpeg',
  badgePhoto: '/badge-photo.jpg',
  logo: '/logo1.png',
  cvs: [
    {
      title: {
        id: 'CV Software Engineer',
        en: 'Software Engineer CV',
      },
      url: '/cv-se.pdf',
      description: {
        id: 'Fokus pada Backend & Platform Engineering, microservices, autentikasi, dan sistem terdistribusi',
        en: 'Backend & Platform Engineer focused on microservices, authentication, and distributed systems',
      },
      modes: ['SE'],
    },
    {
      title: {
        id: 'CV Penetration Tester',
        en: 'Penetration Tester CV',
      },
      url: '/Imam-al-arisyi-security.pdf',
      description: {
        id: 'Fokus pada Offensive Security, Web & Network Penetration Testing, serta Red Teaming',
        en: 'Offensive Security Professional specializing in web & network penetration testing',
      },
      modes: ['PENTEST'],
    },
    {
      title: {
        id: 'CV Lengkap (Umum)',
        en: 'General CV',
      },
      url: '/cv.pdf',
      description: {
        id: 'Ringkasan gabungan pengalaman engineering dan keamanan siber',
        en: 'Combined overview of software engineering and cybersecurity experience',
      },
      modes: ['SE', 'PENTEST'],
    },
  ],
};

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    category: { id: 'Bahasa Pemrograman', en: 'Languages' },
    skills: ['TypeScript', 'Go', 'Java', 'Rust (Learning)'],
    modes: ['SE', 'PENTEST'],
  },
  {
    category: { id: 'Backend & Arsitektur', en: 'Backend & Architecture' },
    skills: ['NestJS', 'Express', 'Microservices', 'gRPC', 'Kafka', 'MQTT', 'WebSockets'],
    modes: ['SE', 'PENTEST'],
  },
  {
    category: { id: 'Keamanan Ofensif', en: 'Offensive Security' },
    skills: [
      'Web Exploitation',
      'Network Pivoting',
      'Privilege Escalation',
      'Penetration Testing Methodology',
    ],
    modes: ['PENTEST'],
  },
  {
    category: { id: 'Perangkat Keamanan', en: 'Security Tools' },
    skills: ['Burp Suite', 'Metasploit', 'SQLMap', 'Nmap', 'Gobuster', 'Amass'],
    modes: ['PENTEST'],
  },
  {
    category: { id: 'Identitas & Akses', en: 'Identity & Access' },
    skills: ['OAuth2', 'JWT / JWKS', 'RBAC', 'Active Directory'],
    modes: ['SE', 'PENTEST'],
  },
  {
    category: { id: 'Defensif & Cloud', en: 'Defensive & Cloud' },
    skills: ['Wazuh SIEM', 'Suricata IDS', 'GCP', 'Docker', 'Ansible'],
    modes: ['SE', 'PENTEST'],
  },
  {
    category: { id: 'Observabilitas', en: 'Observability' },
    skills: ['Prometheus', 'Grafana', 'Structured Logging', 'PM2 Exporters'],
    modes: ['SE'],
  },
  {
    category: { id: 'Basis Data', en: 'Databases' },
    skills: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis'],
    modes: ['SE'],
  },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: '1',
    role: 'Backend & System Developer Engineer',
    company: 'PT Putra Perkasa Abadi (PPA)',
    period: 'Apr 2024 – Present',
    modes: ['SE', 'PENTEST'],
    highlights: [
      {
        id: 'Merancang dan menskalakan microservices Node.js (NestJS, gRPC, Kafka) untuk meningkatkan reliabilitas dan fault tolerance di 10+ workload internal.',
        en: 'Designed and scaled Node.js-based microservices utilizing NestJS, gRPC, and Kafka, improving reliability and fault tolerance across 10+ internal workloads.',
      },
      {
        id: 'Membangun platform autentikasi terpusat OAuth2/JWT/JWKS yang terintegrasi dengan 10+ aplikasi korporat untuk standardisasi IAM.',
        en: 'Architected a centralized OAuth2/JWT/JWKS authentication platform integrated with 10+ corporate applications, standardizing identity access management.',
      },
      {
        id: 'Mengimplementasikan stack observabilitas (Prometheus + Grafana) untuk workload Node.js (PM2) serta database MySQL/PostgreSQL guna mempercepat respons insiden.',
        en: 'Implemented observability stacks (Prometheus + Grafana) for Node.js workloads (PM2) and MySQL/PostgreSQL layers, accelerating diagnostics and incident response.',
      },
      {
        id: 'Menerapkan Wazuh SIEM dengan Suricata IDS pada 40+ server produksi untuk pengawasan keamanan infrastruktur dan kepatuhan audit.',
        en: 'Architected and deployed Wazuh SIEM with Suricata IDS across 40+ production servers, fortifying infrastructure security and continuous audit compliance.',
      },
    ],
  },
  {
    id: '2',
    role: 'Software Developer',
    company: 'PT Kaltim Adhiguna Dermaga',
    period: 'Sep 2023 – Apr 2024',
    modes: ['SE', 'PENTEST'],
    highlights: [
      {
        id: 'Membangun API backend yang aman dengan Node.js (NestJS) dilengkapi autentikasi lanjutan dan Role-Based Access Control (RBAC).',
        en: 'Engineered secure backend APIs using Node.js (NestJS) featuring advanced authentication and Role-Based Access Control (RBAC).',
      },
      {
        id: 'Mengoptimalkan alur kerja operasional dengan memodernisasi sistem internal lama dan mengurangi proses manual.',
        en: 'Optimized operational workflows by modernizing legacy internal tools, streamlining data processing, and reducing manual overhead.',
      },
    ],
  },
  {
    id: '3',
    role: 'Software Developer',
    company: 'PT Intersolusi Teknologi Asia (BTS.id)',
    period: 'Oct 2022 – Jun 2023',
    modes: ['SE', 'PENTEST'],
    highlights: [
      {
        id: 'Mengembangkan platform enterprise full-stack menggunakan Node.js (NestJS/Express.js) di backend dan Angular di frontend.',
        en: 'Built maintainable full-stack enterprise platforms utilizing Node.js (NestJS/Express.js) for backend services and Angular for frontend delivery.',
      },
      {
        id: 'Menjalankan migrasi storage kritikal ke AWS S3 tanpa downtime, meningkatkan durabilitas objek dan menghilangkan gangguan kapasitas on-premise.',
        en: 'Executed zero-downtime migration of critical storage systems to AWS S3, increasing object durability and eliminating legacy on-premise outages.',
      },
    ],
  },
  {
    id: '4',
    role: 'Frontend Developer (Outsourced to Tech Mahindra)',
    company: 'Tech Mahindra (Outsourced)',
    period: 'Nov 2022 – Dec 2022',
    modes: ['SE'],
    highlights: [
      {
        id: 'Mengembangkan antarmuka Angular yang responsif dan berkinerja tinggi di lingkungan produksi serta berkolaborasi erat dengan tim QA pada fase SIT & UAT.',
        en: 'Delivered responsive, high-performance Angular interfaces in production, coordinating closely with QA teams through SIT & UAT cycles.',
      },
    ],
  },
];

export const PROJECTS: ProjectItem[] = [
  {
    id: '1',
    title: 'Centralized SSO Platform (OAuth2/JWKS)',
    description: {
      id: 'Membangun enterprise identity provider dari nol berbasis OAuth2/JWKS sebagai single source of truth autentikasi untuk seluruh ekosistem aplikasi korporat.',
      en: 'Built an enterprise identity provider from the ground up using OAuth2/JWKS, acting as the single source of truth for authentication across the corporate ecosystem.',
    },
    technologies: ['OAuth2', 'JWT', 'JWKS', 'NestJS', 'TypeScript'],
    category: 'Security',
    modes: ['SE', 'PENTEST'],
  },
  {
    id: '2',
    title: 'Enterprise Security Monitoring (Wazuh + Suricata)',
    description: {
      id: 'Deploy infrastruktur SIEM/IDS lengkap di 40+ server. Pemahaman mendalam terhadap rule defensif juga memperkuat strategi evaluasi red team & deteksi anomali.',
      en: 'Deployed a complete SIEM/IDS infrastructure across 40+ servers. Deep understanding of defensive rulesets also strengthens red team evasion analysis and anomaly detection.',
    },
    technologies: ['Wazuh', 'Suricata', 'Linux', 'Security Monitoring'],
    category: 'Security',
    modes: ['SE', 'PENTEST'],
  },
  {
    id: '3',
    title: 'Prometheus + Grafana Observability Stack',
    description: {
      id: 'Implementasi pemantauan performa infrastruktur dan database untuk workload PM2, MySQL, serta PostgreSQL guna mempercepat troubleshooting.',
      en: 'Implemented infrastructure and database performance monitoring for PM2 workloads, MySQL, and PostgreSQL, improving troubleshooting efficiency.',
    },
    technologies: [
      'Prometheus',
      'Grafana',
      'Node Exporter',
      'MySQL Exporter',
      'PostgreSQL Exporter',
    ],
    category: 'Observability',
    modes: ['SE'],
  },
  {
    id: '4',
    title: 'Fleet Telemetry Platform',
    description: {
      id: 'Platform ingesti data real-time untuk operasional pertambangan menggunakan Node.js, MQTT, Redis, dan WebSockets untuk dashboard operasional langsung.',
      en: 'Developed a real-time data ingestion platform for mining operations using Node.js, MQTT, Redis, and WebSockets to power live operational dashboards.',
    },
    technologies: ['MQTT', 'Redis', 'WebSockets', 'Node.js', 'Real-time Processing'],
    category: 'Backend',
    modes: ['SE'],
  },
  {
    id: '5',
    title: 'Distributed HRIS Microservices',
    description: {
      id: 'Merancang microservices inti HR menggunakan NestJS, Redis caching, dan Kafka message broker untuk memproses data karyawan berthroughput tinggi.',
      en: 'Engineered core HR microservices leveraging NestJS, Redis caching, and Kafka message brokers to handle high-throughput employee data processing.',
    },
    technologies: ['NestJS', 'Microservices', 'Redis', 'Kafka', 'PostgreSQL'],
    category: 'Backend',
    modes: ['SE', 'PENTEST'],
  },
];

export const CERTIFICATIONS: CertificationItem[] = [
  {
    id: '1',
    title: 'eJPT — eLearnSecurity Junior Penetration Tester',
    issuer: 'INE Security',
    link: 'https://certs.ine.com/c3c1cb45-704d-4f29-bb60-942d496c8b66#acc.aTqsUeCW',
    highlightModes: ['PENTEST', 'SE'],
  },
  {
    id: '2',
    title: 'Certified Junior Web Penetration Tester (CJWPT)',
    issuer: 'Hack & Fix',
    link: 'https://academy.hackandfix.com/certificate-page/?user=23224&course=54294',
    highlightModes: ['PENTEST'],
  },
  {
    id: '6',
    title: 'Certified Web Red Team Analyst (Web-RTA)',
    issuer: 'Cyberwarfare',
    link: 'https://labs.cyberwarfare.live/credential/achievement/6995cd3cba8390c68e9d4fc5',
    highlightModes: ['PENTEST'],
  },
  {
    id: '3',
    title: 'ICCA — INE Certified Cloud Associate',
    issuer: 'INE',
    link: 'https://certs.ine.com/f0feff03-8c42-473e-812b-78b98a4d86ad?record_view=true',
    highlightModes: ['SE'],
  },
  {
    id: '4',
    title: 'ACE Multicloud Network Associate',
    issuer: 'Aviatrix',
    link: 'https://www.credly.com/badges/a38ede93-52f6-4f79-ac6b-6e70a4a7ed2c/public_url',
    highlightModes: ['SE'],
  },
  {
    id: '5',
    title: 'ISO/IEC 27001:2022 Information Security Associate™',
    issuer: 'Skillfront',
    link: 'https://www.skillfront.com/Badges/05417632696799',
    highlightModes: ['SE', 'PENTEST'],
  },
];

export const EDUCATION: EducationItem = {
  degree: {
    id: 'Sarjana Teknik Informatika (S.T.)',
    en: 'Bachelor of Engineering in Informatics',
  },
  university: "Hasyim Asy'ari University Tebuireng",
  period: '2015 – 2019',
};

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    name: 'GitHub',
    url: 'https://github.com/arisarisyi',
    handle: '@arisarisyi',
  },
  {
    name: 'LinkedIn',
    url: 'https://linkedin.com/in/imam-al-arisyi',
    handle: 'in/imam-al-arisyi',
  },
  {
    name: 'Medium',
    url: 'https://medium.com/@arisarisyi',
    handle: '@arisarisyi',
  },
];
