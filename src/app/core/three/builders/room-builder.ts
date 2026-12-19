import * as THREE from 'three';
import { type SceneBuildContext } from '../build-context';
import { createCurvedArcGeometry } from '../curved-geometry';
export interface ArchitecturalMaterials {
  wall: THREE.MeshStandardMaterial | null;
  panel: THREE.MeshStandardMaterial | null;
  trim: THREE.MeshStandardMaterial | null;
  floor: THREE.MeshStandardMaterial | null;
  ceiling: THREE.MeshStandardMaterial | null;
  stage: THREE.MeshStandardMaterial | null;
}
const ARCHITECTURAL_THEME = {
  dark: {
    wall: 0x1f2d45,
    panel: 0x2c3e5c,
    trim: 0x52698d,
    floor: 0x334461,
    ceiling: 0x263752,
    stage: 0x263752,
  },
  light: {
    wall: 0xd6dfe8,
    panel: 0xe4ebf2,
    trim: 0x9fb0c2,
    floor: 0xc8d3df,
    ceiling: 0xcfd9e4,
    stage: 0xdbe4ee,
  },
} as const;
export class RoomBuilder {
  readonly arch: ArchitecturalMaterials = {
    wall: null,
    panel: null,
    trim: null,
    floor: null,
    ceiling: null,
    stage: null,
  };
  constructor(private readonly ctx: SceneBuildContext) {}
  buildShell(): void {
    const scene = this.ctx.scene;
    const tracker = this.ctx.tracker;
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 1024;
    floorCanvas.height = 1024;
    const fctx = floorCanvas.getContext('2d');
    if (fctx) {
      fctx.fillStyle = '#dce4ee';
      fctx.fillRect(0, 0, 1024, 1024);
      fctx.strokeStyle = 'rgba(71, 85, 105, 0.15)';
      fctx.lineWidth = 2;
      for (let i = 0; i <= 1024; i += 64) {
        fctx.beginPath();
        fctx.moveTo(i, 0);
        fctx.lineTo(i, 1024);
        fctx.stroke();
        fctx.beginPath();
        fctx.moveTo(0, i);
        fctx.lineTo(1024, i);
        fctx.stroke();
      }
      [140, 260, 385, 480].forEach((r) => {
        fctx.strokeStyle = 'rgba(100, 116, 139, 0.25)';
        fctx.lineWidth = 3;
        fctx.beginPath();
        fctx.arc(512, 512, r, 0, Math.PI * 2);
        fctx.stroke();
      });
    }
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    floorTex.colorSpace = THREE.SRGBColorSpace;
    const floorGeo = new THREE.CircleGeometry(22, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: 0xc8d3df,
      roughness: 0.72,
      metalness: 0.12,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    this.arch.floor = floorMat;
    tracker.track(floorTex, floorGeo, floorMat);
    [3.1, 11.8].forEach((r) => {
      const ringGeo = new THREE.RingGeometry(r - 0.03, r + 0.03, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      scene.add(ring);
      this.ctx.accents.basic.push(ringMat);
      tracker.track(ringGeo, ringMat);
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xd6dfe8,
      roughness: 0.8,
      metalness: 0.1,
    });
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0xe4ebf2,
      roughness: 0.65,
      metalness: 0.15,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x9fb0c2,
      roughness: 0.45,
      metalness: 0.45,
    });
    this.arch.wall = wallMat;
    this.arch.panel = panelMat;
    this.arch.trim = trimMat;
    tracker.track(wallMat, panelMat, trimMat);
    const outerWallGeo = createCurvedArcGeometry(16.0, 0, 10.6, 290, 70, 72);
    const outerWall = new THREE.Mesh(outerWallGeo, wallMat);
    scene.add(outerWall);
    tracker.track(outerWallGeo);
    const plinthGeo = createCurvedArcGeometry(14.8, 0, 1.2, 285, 75, 72);
    const plinth = new THREE.Mesh(plinthGeo, panelMat);
    scene.add(plinth);
    tracker.track(plinthGeo);
    const ledgeGeo = new THREE.TorusGeometry(14.78, 0.08, 8, 96, Math.PI * 1.18);
    const ledge = new THREE.Mesh(ledgeGeo, trimMat);
    ledge.rotation.x = Math.PI / 2;
    ledge.rotation.z = -Math.PI * 0.09;
    ledge.position.y = 1.2;
    scene.add(ledge);
    tracker.track(ledgeGeo);
    this.buildAcousticWing(232, 282, panelMat, trimMat);
    this.buildAcousticWing(78, 128, panelMat, trimMat);
    const colGeo = new THREE.BoxGeometry(0.46, 9.6, 0.6);
    const colTrimGeo = new THREE.BoxGeometry(0.08, 8.8, 0.64);
    tracker.track(colGeo, colTrimGeo);
    [230.5, 129.5].forEach((deg) => {
      const rad = THREE.MathUtils.degToRad(deg);
      const colGroup = new THREE.Group();
      colGroup.position.set(14.48 * Math.sin(rad), 4.8, 14.48 * Math.cos(rad));
      colGroup.lookAt(0, 4.8, 0);
      colGroup.add(new THREE.Mesh(colGeo, trimMat));
      const accentStripMat = new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: new THREE.Color(0x06b6d4),
        emissiveIntensity: 0.9,
      });
      const strip = new THREE.Mesh(colTrimGeo, accentStripMat);
      strip.position.z = 0.02;
      colGroup.add(strip);
      this.ctx.accents.standard.push(accentStripMat);
      tracker.track(accentStripMat);
      scene.add(colGroup);
    });
  }
  private buildAcousticWing(
    startDeg: number,
    endDeg: number,
    panelMat: THREE.MeshStandardMaterial,
    trimMat: THREE.MeshStandardMaterial,
  ): void {
    const scene = this.ctx.scene;
    const tracker = this.ctx.tracker;
    const bayCount = 4;
    const step = (endDeg - startDeg) / bayCount;
    const louverGeo = new THREE.BoxGeometry(0.06, 2.35, 0.12);
    const frameGeo = new THREE.BoxGeometry(2.7, 2.6, 0.18);
    tracker.track(louverGeo, frameGeo);
    for (let b = 0; b < bayCount; b++) {
      const midDeg = startDeg + (b + 0.5) * step;
      const rad = THREE.MathUtils.degToRad(midDeg);
      const x = 15.25 * Math.sin(rad);
      const z = 15.25 * Math.cos(rad);
      [2.85, 5.75].forEach((yPos, tier) => {
        const bay = new THREE.Group();
        bay.position.set(x, yPos, z);
        bay.lookAt(0, yPos, 0);
        bay.add(new THREE.Mesh(frameGeo, trimMat));
        const inner = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.38, 0.14), panelMat);
        inner.position.z = 0.04;
        bay.add(inner);
        tracker.track(inner.geometry);
        if ((b + tier) % 2 === 0) {
          for (let lx = -0.98; lx <= 0.98; lx += 0.18) {
            const slat = new THREE.Mesh(louverGeo, trimMat);
            slat.position.set(lx, 0, 0.1);
            bay.add(slat);
          }
        }
        scene.add(bay);
      });
    }
  }
  buildDomeCeiling(): void {
    const scene = this.ctx.scene;
    const tracker = this.ctx.tracker;
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xcfd9e4,
      roughness: 0.72,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    this.arch.ceiling = ceilingMat;
    tracker.track(ceilingMat);
    const ringCanopyGeo = new THREE.CylinderGeometry(
      8.5,
      16.2,
      2.6,
      64,
      1,
      true,
      Math.PI * 0.45,
      Math.PI * 1.1,
    );
    const ringCanopy = new THREE.Mesh(ringCanopyGeo, ceilingMat);
    ringCanopy.position.y = 9.5;
    scene.add(ringCanopy);
    tracker.track(ringCanopyGeo);
    [9.2, 11.6, 13.8, 15.2].forEach((r, idx) => {
      const y = 10.6 - idx * 0.52;
      const torusGeo = new THREE.TorusGeometry(r, 0.07, 8, 96, Math.PI * 1.12);
      const torus = new THREE.Mesh(torusGeo, ceilingMat);
      torus.rotation.x = Math.PI / 2;
      torus.rotation.z = -Math.PI * 0.06;
      torus.position.y = y;
      scene.add(torus);
      tracker.track(torusGeo);
    });
    const beamGeo = new THREE.BoxGeometry(0.14, 0.22, 8.2);
    tracker.track(beamGeo);
    for (let deg = 85; deg <= 275; deg += 12) {
      const rad = THREE.MathUtils.degToRad(deg);
      const rMid = 12.2;
      const beam = new THREE.Mesh(beamGeo, ceilingMat);
      beam.position.set(rMid * Math.sin(rad), 9.35, rMid * Math.cos(rad));
      beam.lookAt(0, 10.8, 0);
      scene.add(beam);
    }
    const haloGeo = new THREE.TorusGeometry(8.3, 0.06, 10, 96);
    const haloMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.1,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 10.75;
    scene.add(halo);
    this.ctx.accents.standard.push(haloMat);
    tracker.track(haloGeo, haloMat);
  }
  buildHardwareBays(): void {
    const scene = this.ctx.scene;
    const tracker = this.ctx.tracker;
    const rackGeo = new THREE.BoxGeometry(1.3, 3.4, 0.9);
    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });
    const ledGeo = new THREE.BoxGeometry(0.85, 0.06, 0.04);
    tracker.track(rackGeo, rackMat, ledGeo);
    const rackSpots: [number, number, number, number][] = [
      [-12.8, 1.7, -3.5, 1.15],
      [12.8, 1.7, -3.5, -1.15],
    ];
    rackSpots.forEach(([x, y, z, rotY], idx) => {
      const rack = new THREE.Group();
      rack.position.set(x, y, z);
      rack.rotation.y = rotY;
      rack.add(new THREE.Mesh(rackGeo, rackMat));
      for (let row = 0; row < 5; row++) {
        const ledMat = new THREE.MeshStandardMaterial({
          color: 0x06b6d4,
          emissive: new THREE.Color(0x06b6d4),
          emissiveIntensity: 0.9,
        });
        const led = new THREE.Mesh(ledGeo, ledMat);
        led.position.set(0, -1.0 + row * 0.5, 0.47);
        led.userData['idx'] = idx * 5 + row;
        rack.add(led);
        this.ctx.accents.pulsing.push(ledMat);
        this.ctx.accents.standard.push(ledMat);
        tracker.track(ledMat);
      }
      scene.add(rack);
    });
  }
  applyTheme(dark: boolean): void {
    const palette = dark ? ARCHITECTURAL_THEME.dark : ARCHITECTURAL_THEME.light;
    const { arch } = this;
    arch.wall?.color.setHex(palette.wall);
    arch.panel?.color.setHex(palette.panel);
    arch.trim?.color.setHex(palette.trim);
    arch.floor?.color.setHex(palette.floor);
    arch.ceiling?.color.setHex(palette.ceiling);
    arch.stage?.color.setHex(palette.stage);
  }
}
