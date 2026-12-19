import * as THREE from 'three';
import { type SceneBuildContext } from '../build-context';
export const DOOR_Z = 15;
export class EntryDoorBuilder {
  readonly doorPanels: THREE.Mesh[] = [];
  doorLampMat: THREE.MeshStandardMaterial | null = null;
  constructor(private readonly ctx: SceneBuildContext) {}
  build(): void {
    const scene = this.ctx.scene;
    const door = new THREE.Group();
    door.position.set(0, 0, DOOR_Z);
    scene.add(door);
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x1b2434,
      roughness: 0.55,
      metalness: 0.7,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x243149,
      roughness: 0.45,
      metalness: 0.75,
    });
    const stripMat = new THREE.MeshStandardMaterial({
      color: 0x062018,
      emissive: new THREE.Color(0x00ff9c),
      emissiveIntensity: 1.4,
      roughness: 0.4,
    });
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x2a3b52,
      roughness: 0.5,
      metalness: 0.65,
    });
    this.ctx.tracker.track(metalMat, frameMat, stripMat, panelMat);
    const pillarGeo = new THREE.BoxGeometry(0.5, 3.8, 0.7);
    const headerGeo = new THREE.BoxGeometry(4.4, 0.5, 0.7);
    const stripGeo = new THREE.BoxGeometry(0.07, 3.4, 0.16);
    this.ctx.tracker.track(pillarGeo, headerGeo, stripGeo);
    const pillarL = new THREE.Mesh(pillarGeo, frameMat);
    pillarL.position.set(-1.95, 1.9, 0);
    const pillarR = new THREE.Mesh(pillarGeo, frameMat);
    pillarR.position.set(1.95, 1.9, 0);
    const header = new THREE.Mesh(headerGeo, frameMat);
    header.position.set(0, 3.85, 0);
    door.add(pillarL, pillarR, header);
    const stripL = new THREE.Mesh(stripGeo, stripMat);
    stripL.position.set(-1.68, 1.8, 0);
    const stripR = new THREE.Mesh(stripGeo, stripMat);
    stripR.position.set(1.68, 1.8, 0);
    door.add(stripL, stripR);
    const thresholdGeo = new THREE.BoxGeometry(4.4, 0.06, 1.4);
    const threshold = new THREE.Mesh(thresholdGeo, metalMat);
    threshold.position.set(0, 0.03, -0.35);
    door.add(threshold);
    this.ctx.tracker.track(thresholdGeo);
    const panelGeo = new THREE.BoxGeometry(1.72, 3.6, 0.14);
    this.ctx.tracker.track(panelGeo);
    const closedX = 0.86;
    const openX = 2.7;
    [-1, 1].forEach((side) => {
      const panel = new THREE.Mesh(panelGeo, panelMat);
      panel.position.set(side * closedX, 1.8, 0);
      panel.userData['closedX'] = side * closedX;
      panel.userData['openX'] = side * openX;
      door.add(panel);
      this.doorPanels.push(panel);
      const windowGeo = new THREE.BoxGeometry(1.1, 0.5, 0.02);
      const windowMat = new THREE.MeshStandardMaterial({
        color: 0x0a1220,
        roughness: 0.3,
        metalness: 0.4,
      });
      const win = new THREE.Mesh(windowGeo, windowMat);
      win.position.set(0, 0.9, 0.08);
      panel.add(win);
      this.ctx.tracker.track(windowGeo, windowMat);
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0x140508,
      emissive: new THREE.Color(0xff3344),
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    const lampGeo = new THREE.BoxGeometry(0.7, 0.14, 0.2);
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(0, 3.62, 0.1);
    door.add(lamp);
    this.ctx.tracker.track(lampGeo, lampMat);
    this.doorLampMat = lampMat;
  }
}
