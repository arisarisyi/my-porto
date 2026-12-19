import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { CHARACTER_MESH_NAME } from '../../config/screens.config';
import { type SceneBuildContext } from '../build-context';
const CHARACTER_HEIGHT = 2.45;
export class CharacterStageBuilder {
  readonly characterMeshes: THREE.Mesh[] = [];
  ringMat: THREE.MeshStandardMaterial | null = null;
  private characterRoot: THREE.Group | null = null;
  constructor(
    private readonly ctx: SceneBuildContext,
    private readonly isAlive: () => boolean,
  ) {}
  build(): void {
    const scene = this.ctx.scene;
    const tracker = this.ctx.tracker;
    const maxAnisotropy = Math.min(8, this.ctx.maxAnisotropy);
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, 0, 0);
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.45,
      metalness: 0.25,
    });
    const baseGeo = new THREE.CylinderGeometry(2.55, 2.75, 0.12, 64);
    const base = new THREE.Mesh(baseGeo, stageMat);
    base.position.y = 0.06;
    stageGroup.add(base);
    const innerPadGeo = new THREE.CylinderGeometry(1.75, 1.85, 0.05, 64);
    const innerPadMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.35,
      metalness: 0.45,
    });
    const innerPad = new THREE.Mesh(innerPadGeo, innerPadMat);
    innerPad.position.y = 0.145;
    stageGroup.add(innerPad);
    const ringGeo = new THREE.TorusGeometry(1.82, 0.032, 12, 72);
    this.ringMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.25,
    });
    const ring = new THREE.Mesh(ringGeo, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    stageGroup.add(ring);
    this.ctx.accents.standard.push(this.ringMat);
    const spotLight = new THREE.SpotLight(0xffffff, 28, 16, Math.PI * 0.32, 0.6, 1.2);
    spotLight.position.set(0, 4.4, 4.6);
    spotLight.target.position.set(0, 1.35, 0);
    stageGroup.add(spotLight, spotLight.target);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sctx = shadowCanvas.getContext('2d');
    if (sctx) {
      const grad = sctx.createRadialGradient(128, 128, 12, 128, 128, 120);
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
      grad.addColorStop(0.6, 'rgba(2, 6, 23, 0.18)');
      grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 256, 256);
    }
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadowGeo = new THREE.PlaneGeometry(1.75, 1.25);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.172;
    stageGroup.add(shadow);
    this.characterRoot = new THREE.Group();
    stageGroup.add(this.characterRoot);
    const gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    gltfLoader.setDRACOLoader(dracoLoader);
    const loadCharacter = (): void => {
      if (!this.isAlive()) return;
      gltfLoader.load(
        '/me.glb',
        (gltf) => {
          if (!this.isAlive() || !this.characterRoot) return;
          this.attachModel(gltf.scene, maxAnisotropy);
          dracoLoader.dispose();
        },
        undefined,
        (err) => {
          console.error('CharacterStageBuilder: failed to load /me.glb', err);
          dracoLoader.dispose();
        },
      );
    };
    const idle = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        opts?: {
          timeout: number;
        },
      ) => number;
    };
    if (typeof idle.requestIdleCallback === 'function') {
      idle.requestIdleCallback(() => loadCharacter(), { timeout: 9000 });
    } else {
      setTimeout(loadCharacter, 6000);
    }
    scene.add(stageGroup);
    tracker.track(
      stageMat,
      baseGeo,
      innerPadGeo,
      innerPadMat,
      ringGeo,
      this.ringMat,
      shadowTex,
      shadowGeo,
      shadowMat,
    );
  }
  private attachModel(model: THREE.Group, maxAnisotropy: number): void {
    model.rotation.y = -Math.PI / 2;
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const scale = size.y > 0 ? CHARACTER_HEIGHT / size.y : 1;
    model.scale.setScalar(scale);
    model.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(model);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    model.position.x -= scaledCenter.x;
    model.position.z -= scaledCenter.z;
    model.position.y += 0.17 - scaledBox.min.y;
    model.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.name = CHARACTER_MESH_NAME;
      this.characterMeshes.push(mesh);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std?.map) {
          std.map.anisotropy = maxAnisotropy;
          std.map.needsUpdate = true;
        }
      });
    });
    this.characterRoot!.add(model);
  }
}
