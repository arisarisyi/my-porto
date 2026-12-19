import * as THREE from 'three';
import {
  PANORAMIC_PANELS,
  WALL_RADIUS,
  type PanoramicPanelConfig,
} from '../../config/screens.config';
import { type Lang, type PortfolioMode } from '../../data/portfolio.data';
import { type SceneBuildContext } from '../build-context';
import { createCurvedArcGeometry } from '../curved-geometry';
import {
  createHeaderBannerTexture,
  createLiveClockTexture,
  createPanoramicTexture,
  createTickerTexture,
  updateHeaderBannerTexture,
  updateLiveClockTexture,
  updatePanoramicTexture,
  updateTickerTexture,
} from '../screen-texture';
export interface PanelBundle {
  config: PanoramicPanelConfig;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  texture: THREE.CanvasTexture;
}
export class VideoWallBuilder {
  readonly panelBundles: PanelBundle[] = [];
  readonly screenMeshes = new Map<string, THREE.Mesh>();
  headerTexture: THREE.CanvasTexture | null = null;
  tickerTexture: THREE.CanvasTexture | null = null;
  clockTexture: THREE.CanvasTexture | null = null;
  constructor(private readonly ctx: SceneBuildContext) {}
  build(): void {
    const scene = this.ctx.scene;
    const tracker = this.ctx.tracker;
    const maxAnisotropy = this.ctx.maxAnisotropy;
    const backingGeo = createCurvedArcGeometry(14.66, 1.56, 7.04, 229.5, 130.5, 64);
    const backingMat = new THREE.MeshStandardMaterial({
      color: 0x070c16,
      roughness: 0.45,
      metalness: 0.65,
    });
    const backing = new THREE.Mesh(backingGeo, backingMat);
    scene.add(backing);
    tracker.track(backingGeo, backingMat);
    this.headerTexture = createHeaderBannerTexture(this.ctx.mode, maxAnisotropy);
    const headerGeo = createCurvedArcGeometry(14.56, 7.08, 7.95, 229, 131, 64);
    const headerMat = new THREE.MeshStandardMaterial({
      map: this.headerTexture,
      roughness: 0.35,
      metalness: 0.08,
    });
    const header = new THREE.Mesh(headerGeo, headerMat);
    scene.add(header);
    tracker.track(this.headerTexture, headerGeo, headerMat);
    this.tickerTexture = createTickerTexture(this.ctx.mode, maxAnisotropy);
    const tickerGeo = createCurvedArcGeometry(14.52, 1.24, 1.56, 229, 131, 64);
    const tickerMat = new THREE.MeshStandardMaterial({
      map: this.tickerTexture,
      emissiveMap: this.tickerTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    const ticker = new THREE.Mesh(tickerGeo, tickerMat);
    scene.add(ticker);
    tracker.track(this.tickerTexture, tickerGeo, tickerMat);
    PANORAMIC_PANELS.forEach((panel) => {
      const geo = createCurvedArcGeometry(
        WALL_RADIUS,
        panel.yMin,
        panel.yMax,
        panel.angleStartDeg,
        panel.angleEndDeg,
        panel.visualKind === 'overview' ? 36 : 18,
      );
      const texture = createPanoramicTexture(panel, this.ctx.mode, this.ctx.lang, maxAnisotropy);
      const mat = new THREE.MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.88,
        roughness: 0.2,
        metalness: 0.08,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = panel.meshName;
      scene.add(mesh);
      this.screenMeshes.set(panel.meshName, mesh);
      this.panelBundles.push({ config: panel, mesh, mat, texture });
      tracker.track(geo, mat, texture);
    });
    this.clockTexture = createLiveClockTexture(this.ctx.mode, maxAnisotropy);
    const clockGeo = createCurvedArcGeometry(14.46, 5.75, 6.26, 168.2, 157.4, 8);
    const clockMat = new THREE.MeshStandardMaterial({
      map: this.clockTexture,
      emissiveMap: this.clockTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.9,
      transparent: true,
    });
    const clockMesh = new THREE.Mesh(clockGeo, clockMat);
    scene.add(clockMesh);
    tracker.track(this.clockTexture, clockGeo, clockMat);
  }
  updateModeTextures(mode: PortfolioMode): void {
    if (this.headerTexture) updateHeaderBannerTexture(this.headerTexture, mode);
    if (this.tickerTexture) updateTickerTexture(this.tickerTexture, mode);
    if (this.clockTexture) updateLiveClockTexture(this.clockTexture, mode);
  }
  updatePanelTextures(mode: PortfolioMode, lang: Lang): void {
    this.panelBundles.forEach((bundle) => {
      updatePanoramicTexture(bundle.texture, bundle.config, mode, lang);
    });
  }
}
