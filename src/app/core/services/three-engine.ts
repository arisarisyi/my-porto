import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CHARACTER_MESH_NAME,
  HOME_TARGET_POSITION,
  getResponsiveHomeCameraPosition,
} from '../config/screens.config';
import { MODE_METADATA, type Lang, type PortfolioMode } from '../data/portfolio.data';
import { updateLiveClockTexture } from '../three/screen-texture';
import { type AccentMaterialSets, type SceneBuildContext } from '../three/build-context';
import { DisposalTracker } from '../three/disposal-tracker';
import { CharacterStageBuilder } from '../three/builders/character-stage';
import { EntryDoorBuilder, DOOR_Z } from '../three/builders/entry-door';
import { LightingRig } from '../three/builders/lighting-rig';
import { RoomBuilder } from '../three/builders/room-builder';
import { VideoWallBuilder } from '../three/builders/video-wall-builder';
export const SCREEN_MESH_PREFIX = 'screen_';
@Injectable({ providedIn: 'root' })
export class ThreeEngineService {
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private controls: OrbitControls | null = null;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly parallaxPointer = { x: 0, y: 0 };
  private readonly parallaxSmooth = { x: 0, y: 0 };
  private readonly parallaxRight = new THREE.Vector3();
  private readonly parallaxUp = new THREE.Vector3();
  private readonly parallaxLook = new THREE.Vector3();
  private parallaxDragging = false;
  private parallaxAllowed = true;
  private hoveredMesh: THREE.Mesh | null = null;
  private readonly tracker = new DisposalTracker();
  private readonly accents: AccentMaterialSets = { standard: [], basic: [], pulsing: [] };
  private lighting: LightingRig | null = null;
  private door: EntryDoorBuilder | null = null;
  private room: RoomBuilder | null = null;
  private wall: VideoWallBuilder | null = null;
  private character: CharacterStageBuilder | null = null;
  private disposed = false;
  readonly doorZ = DOOR_Z;
  private resizeHandler: (() => void) | null = null;
  private frameHandle = 0;
  private startTimeMs = 0;
  private lastTimeMs = 0;
  private lastClockSecond = -1;
  private currentMode: PortfolioMode = 'SE';
  private currentLang: Lang = 'id';
  private currentDark = false;
  get isReady(): boolean {
    return this.renderer !== null && this.camera !== null && this.controls !== null;
  }
  get cameraInstance(): THREE.PerspectiveCamera {
    if (!this.camera) throw new Error('ThreeEngineService: init() has not been called yet.');
    return this.camera;
  }
  get controlsInstance(): OrbitControls {
    if (!this.controls) throw new Error('ThreeEngineService: init() has not been called yet.');
    return this.controls;
  }
  get doorPanels(): THREE.Mesh[] {
    return this.door?.doorPanels ?? [];
  }
  get doorLampMat(): THREE.MeshStandardMaterial | null {
    return this.door?.doorLampMat ?? null;
  }
  init(
    canvas: HTMLCanvasElement,
    initialMode: PortfolioMode,
    initialLang: Lang,
    initialDark = false,
  ): void {
    if (this.isReady) return;
    this.currentMode = initialMode;
    this.currentLang = initialLang;
    this.currentDark = initialDark;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd3dde8);
    this.scene.fog = new THREE.FogExp2(0xd3dde8, 0.01);
    this.camera = new THREE.PerspectiveCamera(this.computeResponsiveFov(aspect), aspect, 0.1, 150);
    this.camera.position.set(...getResponsiveHomeCameraPosition(aspect));
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(width, height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(...HOME_TARGET_POSITION);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.enablePan = false;
    this.controls.rotateSpeed = 0.5;
    this.controls.zoomSpeed = 0.75;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 22;
    this.controls.minPolarAngle = Math.PI * 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.minAzimuthAngle = -Math.PI * 0.36;
    this.controls.maxAzimuthAngle = Math.PI * 0.36;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.addEventListener('start', () => {
      this.parallaxDragging = true;
    });
    this.controls.addEventListener('end', () => {
      this.parallaxDragging = false;
    });
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      this.parallaxAllowed = false;
    }
    const context: SceneBuildContext = {
      scene: this.scene,
      mode: this.currentMode,
      lang: this.currentLang,
      maxAnisotropy: Math.min(16, this.renderer.capabilities.getMaxAnisotropy()),
      tracker: this.tracker,
      accents: this.accents,
    };
    this.lighting = new LightingRig(context.scene);
    this.door = new EntryDoorBuilder(context);
    this.room = new RoomBuilder(context);
    this.wall = new VideoWallBuilder(context);
    this.character = new CharacterStageBuilder(context, () => !this.disposed);
    const buildSteps: (() => void)[] = [
      () => this.lighting?.build(),
      () => this.door?.build(),
      () => this.room?.buildShell(),
      () => this.room?.buildDomeCeiling(),
      () => this.wall?.build(),
      () => this.character?.build(),
      () => this.room?.buildHardwareBays(),
      () => {
        this.setTheme(this.currentDark);
        this.applyModeColors(this.currentMode);
      },
    ];
    this.zone.runOutsideAngular(() => {
      this.startRenderLoop();
      const runNextStep = (index: number): void => {
        const step = buildSteps[index];
        if (!step || !this.scene) return;
        step();
        setTimeout(() => runNextStep(index + 1), 0);
      };
      setTimeout(() => runNextStep(0), 0);
      this.resizeHandler = () => this.handleResize();
      window.addEventListener('resize', this.resizeHandler);
    });
    this.destroyRef.onDestroy(() => this.dispose());
  }
  setTheme(dark: boolean): void {
    this.currentDark = dark;
    if (!this.scene) return;
    const bg = dark ? 0x0c1424 : 0xd3dde8;
    this.scene.background = new THREE.Color(bg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(bg);
      this.scene.fog.density = dark ? 0.0085 : 0.01;
    }
    this.lighting?.applyTheme(dark);
    this.room?.applyTheme(dark);
  }
  setPortfolioState(mode: PortfolioMode, lang: Lang): void {
    const modeChanged = this.currentMode !== mode;
    const langChanged = this.currentLang !== lang;
    this.currentMode = mode;
    this.currentLang = lang;
    if (!this.scene) return;
    if (modeChanged) {
      this.applyModeColors(mode);
      this.wall?.updateModeTextures(mode);
    }
    if (modeChanged || langChanged) {
      this.wall?.updatePanelTextures(mode, lang);
    }
  }
  pickScreen(clientX: number, clientY: number): THREE.Mesh | null {
    if (!this.camera || !this.renderer) return null;
    const targets: THREE.Object3D[] = [
      ...(this.wall?.screenMeshes.values() ?? []),
      ...(this.character?.characterMeshes ?? []),
    ];
    if (targets.length === 0) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    const hit = hits[0];
    return hit ? (hit.object as THREE.Mesh) : null;
  }
  setHovered(mesh: THREE.Mesh | null): void {
    if (this.hoveredMesh === mesh) return;
    if (this.hoveredMesh) {
      if (this.hoveredMesh.name === CHARACTER_MESH_NAME && this.character?.ringMat) {
        this.character.ringMat.emissiveIntensity = 1.25;
      } else {
        const prev = this.wall?.panelBundles.find((b) => b.mesh === this.hoveredMesh);
        if (prev) prev.mat.emissiveIntensity = 0.88;
      }
    }
    this.hoveredMesh = mesh;
    if (mesh) {
      if (mesh.name === CHARACTER_MESH_NAME && this.character?.ringMat) {
        this.character.ringMat.emissiveIntensity = 2.8;
      } else {
        const next = this.wall?.panelBundles.find((b) => b.mesh === mesh);
        if (next) next.mat.emissiveIntensity = 1.25;
      }
    }
  }
  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameHandle);
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }
    this.controls?.dispose();
    this.controls = null;
    this.tracker.disposeAll();
    this.scene?.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat?.dispose();
    });
    this.scene?.clear();
    this.scene = null;
    this.renderer?.dispose();
    this.renderer = null;
    this.camera = null;
    this.lighting = null;
    this.door = null;
    this.room = null;
    this.wall = null;
    this.character = null;
    this.accents.standard.length = 0;
    this.accents.basic.length = 0;
    this.accents.pulsing.length = 0;
    this.hoveredMesh = null;
  }
  private applyModeColors(mode: PortfolioMode): void {
    const color = new THREE.Color(MODE_METADATA[mode].accentThree);
    this.accents.standard.forEach((mat) => {
      mat.color.copy(color);
      mat.emissive.copy(color);
    });
    this.accents.basic.forEach((mat) => {
      mat.color.copy(color);
    });
    this.lighting?.recolorAccentLight(color);
  }
  private computeResponsiveFov(aspect: number): number {
    const baseHalfTanV = Math.tan(THREE.MathUtils.degToRad(48 / 2));
    const minHalfTanH = 0.72;
    const neededHalfTanV = Math.max(baseHalfTanV, minHalfTanH / Math.max(0.45, aspect));
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(neededHalfTanV));
    return THREE.MathUtils.clamp(fov, 48, 78);
  }
  setPointerParallax(clientX: number, clientY: number): void {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.parallaxPointer.x = (clientX / w) * 2 - 1;
    this.parallaxPointer.y = (clientY / h) * 2 - 1;
  }
  setDeviceParallax(tiltX: number, tiltY: number): void {
    this.parallaxPointer.x = THREE.MathUtils.clamp(tiltX, -1, 1);
    this.parallaxPointer.y = THREE.MathUtils.clamp(tiltY, -1, 1);
  }
  private updateParallax(delta: number): void {
    const camera = this.camera;
    const controls = this.controls;
    if (!camera || !controls || !this.parallaxAllowed) return;
    if (!controls.enabled || this.parallaxDragging) return;
    const k = 1 - Math.exp(-delta * 3.2);
    this.parallaxSmooth.x += (this.parallaxPointer.x - this.parallaxSmooth.x) * k;
    this.parallaxSmooth.y += (this.parallaxPointer.y - this.parallaxSmooth.y) * k;
    const distance = camera.position.distanceTo(controls.target);
    const amp = Math.min(1, distance / 10);
    this.parallaxRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
    this.parallaxUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    this.parallaxLook
      .copy(controls.target)
      .addScaledVector(this.parallaxRight, this.parallaxSmooth.x * 0.75 * amp)
      .addScaledVector(this.parallaxUp, -this.parallaxSmooth.y * 0.45 * amp);
    camera.lookAt(this.parallaxLook);
  }
  private startRenderLoop(): void {
    this.startTimeMs = performance.now();
    this.lastTimeMs = this.startTimeMs;
    const tick = (nowMs: number) => {
      this.frameHandle = requestAnimationFrame(tick);
      const delta = Math.min((nowMs - this.lastTimeMs) / 1000, 0.1);
      this.lastTimeMs = nowMs;
      const t = (nowMs - this.startTimeMs) / 1000;
      this.controls?.update(delta > 0 ? delta : 1 / 60);
      this.updateParallax(delta);
      const ticker = this.wall?.tickerTexture;
      if (ticker) {
        ticker.offset.x = (t * 0.04) % 1;
      }
      this.accents.pulsing.forEach((mat, i) => {
        mat.emissiveIntensity = 0.55 + Math.max(0, Math.sin(t * 2.5 + i * 0.8)) * 0.95;
      });
      const sec = Math.floor(nowMs / 1000);
      if (sec !== this.lastClockSecond) {
        this.lastClockSecond = sec;
        if (this.wall?.clockTexture) {
          updateLiveClockTexture(this.wall.clockTexture, this.currentMode);
        }
      }
      this.renderer?.render(this.scene!, this.camera!);
    };
    this.frameHandle = requestAnimationFrame(tick);
  }
  private handleResize(): void {
    if (!this.camera || !this.renderer) return;
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.fov = this.computeResponsiveFov(aspect);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  }
}
