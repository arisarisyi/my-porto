import { DestroyRef, Injectable, NgZone, inject } from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import {
  CHARACTER_MESH_NAME,
  HOME_TARGET_POSITION,
  PANORAMIC_PANELS,
  WALL_RADIUS,
  getResponsiveHomeCameraPosition,
  type PanoramicPanelConfig,
} from '../config/screens.config';
import { MODE_METADATA, type Lang, type PortfolioMode } from '../data/portfolio.data';
import {
  createHeaderBannerTexture,
  createLiveClockTexture,
  createPanoramicTexture,
  createTickerTexture,
  updateHeaderBannerTexture,
  updateLiveClockTexture,
  updatePanoramicTexture,
  updateTickerTexture,
} from '../three/screen-texture.builder';

export const SCREEN_MESH_PREFIX = 'screen_';

interface PanelBundle {
  config: PanoramicPanelConfig;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  texture: THREE.CanvasTexture;
}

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

  // --- Cursor parallax (idle sway toward the cursor) --------------------
  private readonly parallaxPointer = { x: 0, y: 0 }; // raw cursor target, -1..1
  private readonly parallaxSmooth = { x: 0, y: 0 }; // frame-rate independent eased value
  private readonly parallaxRight = new THREE.Vector3();
  private readonly parallaxUp = new THREE.Vector3();
  private readonly parallaxLook = new THREE.Vector3();
  private parallaxDragging = false;
  /** Disabled entirely under prefers-reduced-motion. */
  private parallaxAllowed = true;

  private readonly screenMeshes = new Map<string, THREE.Mesh>();
  private readonly panelBundles: PanelBundle[] = [];
  private characterMeshes: THREE.Mesh[] = [];
  private hoveredMesh: THREE.Mesh | null = null;

  private tickerTexture: THREE.CanvasTexture | null = null;
  private headerTexture: THREE.CanvasTexture | null = null;
  private clockTexture: THREE.CanvasTexture | null = null;
  private characterRoot: THREE.Group | null = null;
  private characterRingMat: THREE.MeshStandardMaterial | null = null;
  private characterSpotLight: THREE.SpotLight | null = null;

  private architecturalMaterials: {
    wall: THREE.MeshStandardMaterial | null;
    panel: THREE.MeshStandardMaterial | null;
    trim: THREE.MeshStandardMaterial | null;
    floor: THREE.MeshStandardMaterial | null;
    ceiling: THREE.MeshStandardMaterial | null;
    stage: THREE.MeshStandardMaterial | null;
  } = {
    wall: null,
    panel: null,
    trim: null,
    floor: null,
    ceiling: null,
    stage: null,
  };

  private accentMaterials: THREE.MeshStandardMaterial[] = [];
  private accentBasicMaterials: THREE.MeshBasicMaterial[] = [];
  private ledMaterials: THREE.MeshStandardMaterial[] = [];

  /** Entry door (built by buildEntryDoor; animated by CameraTourService). */
  readonly doorPanels: THREE.Mesh[] = [];
  doorLampMat: THREE.MeshStandardMaterial | null = null;
  /** Z position of the entry doorway — shared with the intro choreography. */
  readonly doorZ = 15;

  private ambientLight: THREE.AmbientLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private fillLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.PointLight | null = null;
  private wingLightLeft: THREE.PointLight | null = null;
  private wingLightRight: THREE.PointLight | null = null;
  private ceilingLight: THREE.PointLight | null = null;

  private disposables: { dispose(): void }[] = [];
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

    this.camera = new THREE.PerspectiveCamera(
      this.computeResponsiveFov(aspect),
      aspect,
      0.1,
      150,
    );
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

    // While the user drags, hand the view fully to OrbitControls — the
    // parallax sway steps aside and eases back in on release.
    this.controls.addEventListener('start', () => {
      this.parallaxDragging = true;
    });
    this.controls.addEventListener('end', () => {
      this.parallaxDragging = false;
    });

    // Respect users who opted out of non-essential motion.
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.parallaxAllowed = false;
    }

    // Build the room in small scheduled steps (each well under 50 ms) so no
    // single long task blocks the main thread during page load.
    const buildSteps: (() => void)[] = [
      () => this.buildLights(),
      () => this.buildEntryDoor(),
      () => this.buildArchitecturalShell(),
      () => this.buildSlattedDomeCeiling(),
      () => this.buildPanoramicVideoWall(),
      () => this.buildCenterCharacterPlatform(),
      () => this.buildSideHardwareBays(),
      () => {
        this.setTheme(this.currentDark);
        this.applyModeColors(this.currentMode);
      },
    ];

    this.zone.runOutsideAngular(() => {
      this.startRenderLoop();

      const runNextStep = (index: number): void => {
        if (index >= buildSteps.length || !this.scene) return;
        buildSteps[index]();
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
    if (!this.scene || !this.ambientLight || !this.hemiLight || !this.keyLight || !this.fillLight || !this.rimLight) {
      return;
    }

    const bg = dark ? 0x0c1424 : 0xd3dde8;
    this.scene.background = new THREE.Color(bg);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(bg);
      this.scene.fog.density = dark ? 0.0085 : 0.01;
    }

    if (dark) {
      this.ambientLight.intensity = 1.15;
      this.hemiLight.intensity = 0.95;
      this.keyLight.intensity = 1.15;
      this.fillLight.intensity = 0.75;
      this.rimLight.intensity = 45;
      if (this.wingLightLeft) this.wingLightLeft.intensity = 32;
      if (this.wingLightRight) this.wingLightRight.intensity = 32;
      if (this.ceilingLight) this.ceilingLight.intensity = 38;

      this.architecturalMaterials.wall?.color.setHex(0x1f2d45);
      this.architecturalMaterials.panel?.color.setHex(0x2c3e5c);
      this.architecturalMaterials.trim?.color.setHex(0x52698d);
      this.architecturalMaterials.floor?.color.setHex(0x334461);
      this.architecturalMaterials.ceiling?.color.setHex(0x263752);
      this.architecturalMaterials.stage?.color.setHex(0x263752);
    } else {
      this.ambientLight.intensity = 1.1;
      this.hemiLight.intensity = 1.15;
      this.keyLight.intensity = 1.25;
      this.fillLight.intensity = 0.7;
      this.rimLight.intensity = 18;
      if (this.wingLightLeft) this.wingLightLeft.intensity = 8;
      if (this.wingLightRight) this.wingLightRight.intensity = 8;
      if (this.ceilingLight) this.ceilingLight.intensity = 10;

      this.architecturalMaterials.wall?.color.setHex(0xd6dfe8);
      this.architecturalMaterials.panel?.color.setHex(0xe4ebf2);
      this.architecturalMaterials.trim?.color.setHex(0x9fb0c2);
      this.architecturalMaterials.floor?.color.setHex(0xc8d3df);
      this.architecturalMaterials.ceiling?.color.setHex(0xcfd9e4);
      this.architecturalMaterials.stage?.color.setHex(0xdbe4ee);
    }
  }

  setPortfolioState(mode: PortfolioMode, lang: Lang): void {
    const modeChanged = this.currentMode !== mode;
    const langChanged = this.currentLang !== lang;
    this.currentMode = mode;
    this.currentLang = lang;

    if (!this.scene) return;
    if (modeChanged) {
      this.applyModeColors(mode);
      if (this.headerTexture) updateHeaderBannerTexture(this.headerTexture, mode);
      if (this.tickerTexture) updateTickerTexture(this.tickerTexture, mode);
      if (this.clockTexture) updateLiveClockTexture(this.clockTexture, mode);
    }
    if (modeChanged || langChanged) {
      this.panelBundles.forEach((bundle) => {
        updatePanoramicTexture(bundle.texture, bundle.config, mode, lang);
      });
    }
  }

  pickScreen(clientX: number, clientY: number): THREE.Mesh | null {
    if (!this.camera || !this.renderer) return null;
    const targets: THREE.Object3D[] = [
      ...this.screenMeshes.values(),
      ...this.characterMeshes,
    ];
    if (targets.length === 0) return null;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length > 0 ? (hits[0].object as THREE.Mesh) : null;
  }

  setHovered(mesh: THREE.Mesh | null): void {
    if (this.hoveredMesh === mesh) return;

    if (this.hoveredMesh) {
      if (this.hoveredMesh.name === CHARACTER_MESH_NAME && this.characterRingMat) {
        this.characterRingMat.emissiveIntensity = 1.25;
      } else {
        const prev = this.panelBundles.find((b) => b.mesh === this.hoveredMesh);
        if (prev) prev.mat.emissiveIntensity = 0.88;
      }
    }

    this.hoveredMesh = mesh;

    if (mesh) {
      if (mesh.name === CHARACTER_MESH_NAME && this.characterRingMat) {
        this.characterRingMat.emissiveIntensity = 2.8;
      } else {
        const next = this.panelBundles.find((b) => b.mesh === mesh);
        if (next) next.mat.emissiveIntensity = 1.25;
      }
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.frameHandle);

    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler);
      this.resizeHandler = null;
    }

    this.controls?.dispose();
    this.controls = null;

    this.disposables.forEach((d) => d.dispose());
    this.disposables = [];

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

    this.screenMeshes.clear();
    this.doorPanels.length = 0;
    this.doorLampMat = null;
    this.panelBundles.length = 0;
    this.characterMeshes = [];
    this.characterRoot = null;
    this.characterRingMat = null;
    this.characterSpotLight = null;
    this.accentMaterials = [];
    this.accentBasicMaterials = [];
    this.ledMaterials = [];
    this.hoveredMesh = null;
  }

  // ---------------------------------------------------------------------
  // Geometry & Responsive Helpers
  // ---------------------------------------------------------------------

  private computeResponsiveFov(aspect: number): number {
    // Keep horizontal coverage comfortable on narrow/mobile screens without exaggerating widescreen
    const baseHalfTanV = Math.tan(THREE.MathUtils.degToRad(48 / 2));
    const minHalfTanH = 0.72;
    const neededHalfTanV = Math.max(baseHalfTanV, minHalfTanH / Math.max(0.45, aspect));
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(neededHalfTanV));
    return THREE.MathUtils.clamp(fov, 48, 78);
  }

  private createCurvedArcGeometry(
    radius: number,
    yMin: number,
    yMax: number,
    angleStartDeg: number,
    angleEndDeg: number,
    widthSegments = 24,
  ): THREE.BufferGeometry {
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    const startRad = THREE.MathUtils.degToRad(angleStartDeg);
    const endRad = THREE.MathUtils.degToRad(angleEndDeg);

    for (let i = 0; i <= widthSegments; i++) {
      const u = i / widthSegments;
      const theta = THREE.MathUtils.lerp(startRad, endRad, u);
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      const x = radius * sin;
      const z = radius * cos;

      positions.push(x, yMin, z);
      normals.push(-sin, 0, -cos);
      uvs.push(u, 0);

      positions.push(x, yMax, z);
      normals.push(-sin, 0, -cos);
      uvs.push(u, 1);
    }

    for (let i = 0; i < widthSegments; i++) {
      const bl = i * 2;
      const tl = i * 2 + 1;
      const br = (i + 1) * 2;
      const tr = (i + 1) * 2 + 1;
      indices.push(bl, br, tr, bl, tr, tl);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    return geo;
  }

  // ---------------------------------------------------------------------
  // Scene Construction
  // ---------------------------------------------------------------------

  private buildLights(): void {
    if (!this.scene) return;

    this.ambientLight = new THREE.AmbientLight(0xdbeafe, 1.1);
    this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x475569, 1.15);
    this.keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    this.keyLight.position.set(6, 12, 10);

    this.fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.7);
    this.fillLight.position.set(-8, 8, 6);

    this.rimLight = new THREE.PointLight(0x06b6d4, 18, 45);
    this.rimLight.position.set(0, 6.2, -7.5);

    this.wingLightLeft = new THREE.PointLight(0x93c5fd, 8, 28);
    this.wingLightLeft.position.set(-10.5, 5.2, -1.5);

    this.wingLightRight = new THREE.PointLight(0x93c5fd, 8, 28);
    this.wingLightRight.position.set(10.5, 5.2, -1.5);

    this.ceilingLight = new THREE.PointLight(0xcbd5e1, 10, 32);
    this.ceilingLight.position.set(0, 8.8, -3.5);

    this.scene.add(
      this.ambientLight,
      this.hemiLight,
      this.keyLight,
      this.fillLight,
      this.rimLight,
      this.wingLightLeft,
      this.wingLightRight,
      this.ceilingLight,
    );
  }

  private buildArchitecturalShell(): void {
    if (!this.scene) return;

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
    this.scene.add(floor);
    this.architecturalMaterials.floor = floorMat;
    this.track(floorTex, floorGeo, floorMat);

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
      this.scene!.add(ring);
      this.accentBasicMaterials.push(ringMat);
      this.track(ringGeo, ringMat);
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
    this.architecturalMaterials.wall = wallMat;
    this.architecturalMaterials.panel = panelMat;
    this.architecturalMaterials.trim = trimMat;
    this.track(wallMat, panelMat, trimMat);

    // Outer curved enclosure wall (from 70° to 290°)
    const outerWallGeo = this.createCurvedArcGeometry(16.0, 0, 10.6, 290, 70, 72);
    const outerWall = new THREE.Mesh(outerWallGeo, wallMat);
    this.scene.add(outerWall);
    this.track(outerWallGeo);

    // Curved lower dado wall underneath video wall & side wings
    const plinthGeo = this.createCurvedArcGeometry(14.8, 0, 1.2, 285, 75, 72);
    const plinth = new THREE.Mesh(plinthGeo, panelMat);
    this.scene.add(plinth);
    this.track(plinthGeo);

    const ledgeGeo = new THREE.TorusGeometry(14.78, 0.08, 8, 96, Math.PI * 1.18);
    const ledge = new THREE.Mesh(ledgeGeo, trimMat);
    ledge.rotation.x = Math.PI / 2;
    ledge.rotation.z = -Math.PI * 0.09;
    ledge.position.y = 1.2;
    this.scene.add(ledge);
    this.track(ledgeGeo);

    // Louvered acoustic side-wing bays clearly visible beside the 96° video wall
    this.buildAcousticWing(232, 282, panelMat, trimMat);
    this.buildAcousticWing(78, 128, panelMat, trimMat);

    // Main structural vertical steel columns flanking the panoramic video wall
    const colGeo = new THREE.BoxGeometry(0.46, 9.6, 0.6);
    const colTrimGeo = new THREE.BoxGeometry(0.08, 8.8, 0.64);
    this.track(colGeo, colTrimGeo);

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
      this.accentMaterials.push(accentStripMat);
      this.track(accentStripMat);

      this.scene!.add(colGroup);
    });
  }

  private buildAcousticWing(
    startDeg: number,
    endDeg: number,
    panelMat: THREE.MeshStandardMaterial,
    trimMat: THREE.MeshStandardMaterial,
  ): void {
    if (!this.scene) return;

    const bayCount = 4;
    const step = (endDeg - startDeg) / bayCount;
    const louverGeo = new THREE.BoxGeometry(0.06, 2.35, 0.12);
    const frameGeo = new THREE.BoxGeometry(2.7, 2.6, 0.18);
    this.track(louverGeo, frameGeo);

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
        this.track(inner.geometry);

        if ((b + tier) % 2 === 0) {
          for (let lx = -0.98; lx <= 0.98; lx += 0.18) {
            const slat = new THREE.Mesh(louverGeo, trimMat);
            slat.position.set(lx, 0, 0.1);
            bay.add(slat);
          }
        }

        this.scene!.add(bay);
      });
    }
  }

  private buildSlattedDomeCeiling(): void {
    if (!this.scene) return;

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xcfd9e4,
      roughness: 0.72,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });
    this.architecturalMaterials.ceiling = ceilingMat;
    this.track(ceilingMat);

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
    this.scene.add(ringCanopy);
    this.track(ringCanopyGeo);

    [9.2, 11.6, 13.8, 15.2].forEach((r, idx) => {
      const y = 10.6 - idx * 0.52;
      const torusGeo = new THREE.TorusGeometry(r, 0.07, 8, 96, Math.PI * 1.12);
      const torus = new THREE.Mesh(torusGeo, ceilingMat);
      torus.rotation.x = Math.PI / 2;
      torus.rotation.z = -Math.PI * 0.06;
      torus.position.y = y;
      this.scene!.add(torus);
      this.track(torusGeo);
    });

    const beamGeo = new THREE.BoxGeometry(0.14, 0.22, 8.2);
    this.track(beamGeo);
    for (let deg = 85; deg <= 275; deg += 12) {
      const rad = THREE.MathUtils.degToRad(deg);
      const rMid = 12.2;
      const beam = new THREE.Mesh(beamGeo, ceilingMat);
      beam.position.set(rMid * Math.sin(rad), 9.35, rMid * Math.cos(rad));
      beam.lookAt(0, 10.8, 0);
      this.scene.add(beam);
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
    this.scene.add(halo);
    this.accentMaterials.push(haloMat);
    this.track(haloGeo, haloMat);
  }

  private buildPanoramicVideoWall(): void {
    if (!this.scene || !this.renderer) return;

    const maxAnisotropy = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());

    // Dark backing frame behind the 96° panoramic video wall (229.5° -> 130.5°)
    const backingGeo = this.createCurvedArcGeometry(14.66, 1.56, 7.04, 229.5, 130.5, 64);
    const backingMat = new THREE.MeshStandardMaterial({
      color: 0x070c16,
      roughness: 0.45,
      metalness: 0.65,
    });
    const backing = new THREE.Mesh(backingGeo, backingMat);
    this.scene.add(backing);
    this.track(backingGeo, backingMat);

    // Upper header arch banner (229° -> 131°, y = 7.08..7.95)
    this.headerTexture = createHeaderBannerTexture(this.currentMode, maxAnisotropy);
    const headerGeo = this.createCurvedArcGeometry(14.56, 7.08, 7.95, 229, 131, 64);
    const headerMat = new THREE.MeshStandardMaterial({
      map: this.headerTexture,
      roughness: 0.35,
      metalness: 0.08,
    });
    const header = new THREE.Mesh(headerGeo, headerMat);
    this.scene.add(header);
    this.track(this.headerTexture, headerGeo, headerMat);

    // Lower scrolling LED ticker ribbon (229° -> 131°, y = 1.24..1.56)
    this.tickerTexture = createTickerTexture(this.currentMode, maxAnisotropy);
    const tickerGeo = this.createCurvedArcGeometry(14.52, 1.24, 1.56, 229, 131, 64);
    const tickerMat = new THREE.MeshStandardMaterial({
      map: this.tickerTexture,
      emissiveMap: this.tickerTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.85,
      roughness: 0.3,
    });
    const ticker = new THREE.Mesh(tickerGeo, tickerMat);
    this.scene.add(ticker);
    this.track(this.tickerTexture, tickerGeo, tickerMat);

    // All 10 curved panoramic display tiles
    PANORAMIC_PANELS.forEach((panel) => {
      const geo = this.createCurvedArcGeometry(
        WALL_RADIUS,
        panel.yMin,
        panel.yMax,
        panel.angleStartDeg,
        panel.angleEndDeg,
        panel.visualKind === 'overview' ? 36 : 18,
      );

      const texture = createPanoramicTexture(panel, this.currentMode, this.currentLang, maxAnisotropy);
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
      this.scene!.add(mesh);

      this.screenMeshes.set(panel.meshName, mesh);
      this.panelBundles.push({ config: panel, mesh, mat, texture });
      this.track(geo, mat, texture);
    });

    // Dedicated lightweight live clock plaque mounted in the top-right corner of screen_overview
    this.clockTexture = createLiveClockTexture(this.currentMode, maxAnisotropy);
    const clockGeo = this.createCurvedArcGeometry(14.46, 5.75, 6.26, 168.2, 157.4, 8);
    const clockMat = new THREE.MeshStandardMaterial({
      map: this.clockTexture,
      emissiveMap: this.clockTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.9,
      transparent: true,
    });
    const clockMesh = new THREE.Mesh(clockGeo, clockMat);
    this.scene.add(clockMesh);
    this.track(this.clockTexture, clockGeo, clockMat);
  }

  private buildCenterCharacterPlatform(): void {
    if (!this.scene || !this.renderer) return;

    const maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, 0, 0);

    // Low circular platform ("bundaran") at the center of the floor
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      roughness: 0.45,
      metalness: 0.25,
    });
    this.architecturalMaterials.stage = stageMat;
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

    // Glowing accent ring around the character's bundaran
    const ringGeo = new THREE.TorusGeometry(1.82, 0.032, 12, 72);
    this.characterRingMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: new THREE.Color(0x06b6d4),
      emissiveIntensity: 1.25,
    });
    const ring = new THREE.Mesh(ringGeo, this.characterRingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.15;
    stageGroup.add(ring);
    this.accentMaterials.push(this.characterRingMat);

    // Dedicated front-top key spotlight so the 3D character PBR textures read crisply
    this.characterSpotLight = new THREE.SpotLight(0xffffff, 28, 16, Math.PI * 0.32, 0.6, 1.2);
    this.characterSpotLight.position.set(0, 4.4, 4.6);
    this.characterSpotLight.target.position.set(0, 1.35, 0);
    stageGroup.add(this.characterSpotLight, this.characterSpotLight.target);

    // Soft contact shadow directly under sneakers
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

    // Load real 3D character model (/me.glb) centered on the bundaran facing +Z (toward user).
    // Deferred until after the first frames render so the room paints instantly and the
    // model download never competes with app bootstrap on slow connections.
    this.characterRoot = new THREE.Group();
    stageGroup.add(this.characterRoot);

    const gltfLoader = new GLTFLoader();
    // me.glb is Draco-compressed + WebP-textured — register the Draco decoder.
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    gltfLoader.setDRACOLoader(dracoLoader);

    const loadCharacter = (): void => {
      if (!this.scene) return; // engine disposed before the deferred load ran
      gltfLoader.load(
        '/me.glb',
      (gltf) => {
        if (!this.scene || !this.characterRoot) return;
        const model = gltf.scene;

        // Tripo model's front faces +X -> rotate -90° around Y so it faces +Z (toward the user)
        model.rotation.y = -Math.PI / 2;
        model.updateMatrixWorld(true);

        // Normalize scale to ~2.45m tall and place feet cleanly on top of the bundaran (y = 0.17)
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const targetHeight = 2.45;
        const scale = size.y > 0 ? targetHeight / size.y : 1;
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

          // Ensure PBR textures look crisp and non-muddy
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if (std?.map) {
              std.map.anisotropy = maxAnisotropy;
              std.map.needsUpdate = true;
            }
          });
        });

        this.characterRoot.add(model);
        dracoLoader.dispose();
      },
      undefined,
      (err) => {
        console.error('ThreeEngineService: failed to load /me.glb', err);
        dracoLoader.dispose();
      },
      );
    };

    // Run once the browser is idle (and at worst ~4s later), so the first
    // paint and the room scene are never blocked by the model download.
    const idle = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    // Grace period keeps the 1.6 MB model download out of the initial
    // bandwidth window (FCP/LCP race) on slow connections.
    if (typeof idle.requestIdleCallback === 'function') {
      idle.requestIdleCallback(() => loadCharacter(), { timeout: 9000 });
    } else {
      setTimeout(loadCharacter, 6000);
    }

    this.scene.add(stageGroup);
    this.track(
      stageMat,
      baseGeo,
      innerPadGeo,
      innerPadMat,
      ringGeo,
      this.characterRingMat,
      shadowTex,
      shadowGeo,
      shadowMat,
    );
  }

  /**
   * Entry doorway on the +Z side, styled after the hacker boot screen:
   * dark metal portal, green emissive edge strips, two sliding panels and a
   * status lamp (red = locked, green = granting access). The intro camera
   * starts outside it; CameraTourService.slides the panels open.
   */
  private buildEntryDoor(): void {
    if (!this.scene) return;

    const doorZ = this.doorZ;
    const door = new THREE.Group();
    door.position.set(0, 0, doorZ);
    this.scene.add(door);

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
    this.track(metalMat, frameMat, stripMat, panelMat);

    // Portal frame: two pillars + header, opening ~3.4 wide x 3.6 high.
    const pillarGeo = new THREE.BoxGeometry(0.5, 3.8, 0.7);
    const headerGeo = new THREE.BoxGeometry(4.4, 0.5, 0.7);
    const stripGeo = new THREE.BoxGeometry(0.07, 3.4, 0.16);
    this.track(pillarGeo, headerGeo, stripGeo);

    const pillarL = new THREE.Mesh(pillarGeo, frameMat);
    pillarL.position.set(-1.95, 1.9, 0);
    const pillarR = new THREE.Mesh(pillarGeo, frameMat);
    pillarR.position.set(1.95, 1.9, 0);
    const header = new THREE.Mesh(headerGeo, frameMat);
    header.position.set(0, 3.85, 0);
    door.add(pillarL, pillarR, header);

    // Green edge strips on the inner faces of both pillars.
    const stripL = new THREE.Mesh(stripGeo, stripMat);
    stripL.position.set(-1.68, 1.8, 0);
    const stripR = new THREE.Mesh(stripGeo, stripMat);
    stripR.position.set(1.68, 1.8, 0);
    door.add(stripL, stripR);

    // Threshold plate connecting the door to the room floor.
    const thresholdGeo = new THREE.BoxGeometry(4.4, 0.06, 1.4);
    const threshold = new THREE.Mesh(thresholdGeo, metalMat);
    threshold.position.set(0, 0.03, -0.35);
    door.add(threshold);
    this.track(thresholdGeo);

    // Two sliding panels. userData stores the closed/open X stops for GSAP.
    const panelGeo = new THREE.BoxGeometry(1.72, 3.6, 0.14);
    this.track(panelGeo);
    const closedX = 0.86;
    const openX = 2.7;

    [-1, 1].forEach((side) => {
      const panel = new THREE.Mesh(panelGeo, panelMat);
      panel.position.set(side * closedX, 1.8, 0);
      panel.userData['closedX'] = side * closedX;
      panel.userData['openX'] = side * openX;
      door.add(panel);
      this.doorPanels.push(panel);

      // Dark inset window with a thin green scan strip on each panel.
      const windowGeo = new THREE.BoxGeometry(1.1, 0.5, 0.02);
      const windowMat = new THREE.MeshStandardMaterial({
        color: 0x0a1220,
        roughness: 0.3,
        metalness: 0.4,
      });
      const win = new THREE.Mesh(windowGeo, windowMat);
      win.position.set(0, 0.9, 0.08);
      panel.add(win);
      this.track(windowGeo, windowMat);
    });

    // Status lamp above the doorway: red while locked, green on access.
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
    this.track(lampGeo, lampMat);
    this.doorLampMat = lampMat;
  }

  private buildSideHardwareBays(): void {
    if (!this.scene) return;

    const rackGeo = new THREE.BoxGeometry(1.3, 3.4, 0.9);
    const rackMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.65,
    });
    const ledGeo = new THREE.BoxGeometry(0.85, 0.06, 0.04);
    this.track(rackGeo, rackMat, ledGeo);

    [
      [-12.8, 1.7, -3.5, 1.15],
      [12.8, 1.7, -3.5, -1.15],
    ].forEach(([x, y, z, rotY], idx) => {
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
        this.ledMaterials.push(ledMat);
        this.accentMaterials.push(ledMat);
        this.track(ledMat);
      }
      this.scene!.add(rack);
    });
  }

  private applyModeColors(mode: PortfolioMode): void {
    const colorHex = MODE_METADATA[mode].accentThree;
    const color = new THREE.Color(colorHex);

    this.accentMaterials.forEach((mat) => {
      mat.color.copy(color);
      mat.emissive.copy(color);
    });
    this.accentBasicMaterials.forEach((mat) => {
      mat.color.copy(color);
    });
    this.rimLight?.color.copy(color);
  }

  // ---------------------------------------------------------------------
  // Render Loop & Resize
  // ---------------------------------------------------------------------

  /**
   * Feeds the normalized cursor position (-1..1) that drives the idle
   * parallax sway. Called from the canvas pointermove handler; the actual
   * easing happens in the render loop.
   */
  setPointerParallax(clientX: number, clientY: number): void {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    this.parallaxPointer.x = (clientX / w) * 2 - 1;
    this.parallaxPointer.y = (clientY / h) * 2 - 1;
  }

  /**
   * Idle cursor parallax: the camera eases its look direction a few degrees
   * toward the cursor while orbit is at rest. It never touches
   * `camera.position` (that stays owned by OrbitControls), so a drag for a
   * deeper rotation never fights the sway. Skipped while dragging, while a
   * camera animation is playing (controls disabled), and under reduced motion.
   */
  private updateParallax(delta: number): void {
    const camera = this.camera;
    const controls = this.controls;
    if (!camera || !controls || !this.parallaxAllowed) return;
    if (!controls.enabled || this.parallaxDragging) return;

    // Frame-rate independent smoothing toward the raw cursor target.
    const k = 1 - Math.exp(-delta * 3.2);
    this.parallaxSmooth.x += (this.parallaxPointer.x - this.parallaxSmooth.x) * k;
    this.parallaxSmooth.y += (this.parallaxPointer.y - this.parallaxSmooth.y) * k;

    // Amplitude scales with distance so the sway stays gentle when the
    // camera is zoomed close to a screen during a focused view.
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

      if (this.tickerTexture) {
        this.tickerTexture.offset.x = (t * 0.04) % 1;
      }

      this.ledMaterials.forEach((mat, i) => {
        mat.emissiveIntensity = 0.55 + Math.max(0, Math.sin(t * 2.5 + i * 0.8)) * 0.95;
      });

      // Only re-upload tiny 420x110 clock texture once per second (zero stutter)
      const sec = Math.floor(nowMs / 1000);
      if (sec !== this.lastClockSecond) {
        this.lastClockSecond = sec;
        if (this.clockTexture) {
          updateLiveClockTexture(this.clockTexture, this.currentMode);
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

  private track(...items: { dispose(): void }[]): void {
    this.disposables.push(...items);
  }
}
