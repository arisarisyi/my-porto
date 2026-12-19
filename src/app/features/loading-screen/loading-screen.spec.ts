import { TestBed } from '@angular/core/testing';
import { UiStateService } from '../../core/services/ui-state';
import { LoadingScreenComponent } from './loading-screen';
interface BootInternals {
  progress: () => number;
  bootLines: () => string[];
  displayName: () => string;
  displayRole: () => string;
  accessGranted: () => boolean;
  fading: () => boolean;
  visible: () => boolean;
  skip: () => void;
}
const TARGET_NAME = 'IMAM AL ARISYI';
const TARGET_ROLE = 'BACKEND & PLATFORM ENGINEER // PENTESTER';
const BOOT_LINE_COUNT = 7;
describe('LoadingScreenComponent boot sequence', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [LoadingScreenComponent],
    }).compileComponents();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it('streams boot lines, completes the progress bar and reveals identity', () => {
    const fixture = TestBed.createComponent(LoadingScreenComponent);
    const boot = fixture.componentInstance as unknown as BootInternals;
    vi.advanceTimersByTime(180 + BOOT_LINE_COUNT * 240);
    expect(boot.bootLines().length).toBe(BOOT_LINE_COUNT);
    vi.advanceTimersByTime(10000);
    expect(boot.progress()).toBe(100);
    expect(boot.displayName()).toBe(TARGET_NAME);
    expect(boot.displayRole()).toBe(TARGET_ROLE);
    expect(boot.accessGranted()).toBe(true);
    expect(boot.visible()).toBe(false);
  });
  it('skip() jumps straight to the reveal and hands off to the 3D room', () => {
    const fixture = TestBed.createComponent(LoadingScreenComponent);
    const boot = fixture.componentInstance as unknown as BootInternals;
    const ui = TestBed.inject(UiStateService);
    boot.skip();
    expect(boot.progress()).toBe(100);
    expect(boot.accessGranted()).toBe(true);
    expect(ui.isMuted()).toBe(false);
    vi.advanceTimersByTime(500);
    expect(ui.sceneRevealed()).toBe(true);
    expect(boot.fading()).toBe(true);
    vi.advanceTimersByTime(700);
    expect(boot.visible()).toBe(false);
  });
});
