import * as THREE from 'three';
export class LightingRig {
  private ambientLight: THREE.AmbientLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private fillLight: THREE.DirectionalLight | null = null;
  private rimLight: THREE.PointLight | null = null;
  private wingLightLeft: THREE.PointLight | null = null;
  private wingLightRight: THREE.PointLight | null = null;
  private ceilingLight: THREE.PointLight | null = null;
  constructor(private readonly scene: THREE.Scene) {}
  build(): void {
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
  applyTheme(dark: boolean): void {
    if (
      !this.ambientLight ||
      !this.hemiLight ||
      !this.keyLight ||
      !this.fillLight ||
      !this.rimLight
    ) {
      return;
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
    } else {
      this.ambientLight.intensity = 1.1;
      this.hemiLight.intensity = 1.15;
      this.keyLight.intensity = 1.25;
      this.fillLight.intensity = 0.7;
      this.rimLight.intensity = 18;
      if (this.wingLightLeft) this.wingLightLeft.intensity = 8;
      if (this.wingLightRight) this.wingLightRight.intensity = 8;
      if (this.ceilingLight) this.ceilingLight.intensity = 10;
    }
  }
  recolorAccentLight(color: THREE.Color): void {
    this.rimLight?.color.copy(color);
  }
}
