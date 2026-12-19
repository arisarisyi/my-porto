import * as THREE from 'three';
import { type Lang, type PortfolioMode } from '../data/portfolio.data';
import { DisposalTracker } from './disposal-tracker';
export interface AccentMaterialSets {
  standard: THREE.MeshStandardMaterial[];
  basic: THREE.MeshBasicMaterial[];
  pulsing: THREE.MeshStandardMaterial[];
}
export interface SceneBuildContext {
  readonly scene: THREE.Scene;
  readonly mode: PortfolioMode;
  readonly lang: Lang;
  readonly maxAnisotropy: number;
  readonly tracker: DisposalTracker;
  readonly accents: AccentMaterialSets;
}
