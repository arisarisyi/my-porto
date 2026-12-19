import { ComponentFixture, TestBed } from '@angular/core/testing';
import { INTERACTIVE_SCREENS, type ScreenConfig } from '../../core/config/screens.config';
import { AudioService } from '../../core/services/audio';
import { CameraTourService } from '../../core/services/camera-tour';
import { ThreeEngineService } from '../../core/services/three-engine';
import { UiStateService } from '../../core/services/ui-state';
import { CommandCenterComponent } from './command-center';
import { HudOverlayComponent } from '../hud-overlay/hud-overlay';

const SCREENS = INTERACTIVE_SCREENS;

function makeMocks() {
  const engine = {
    isReady: true,
    init: vi.fn(),
    setTheme: vi.fn(),
    setPortfolioState: vi.fn(),
    setPointerParallax: vi.fn(),
    setHovered: vi.fn(),
    pickScreen: vi.fn((): { name: string } | null => null),
  };
  const tour = {
    flyToScreen: vi.fn((screen: ScreenConfig, onArrived?: (s: ScreenConfig) => void) => {
      onArrived?.(screen);
    }),
    startTour: vi.fn(
      (
        _screens: ScreenConfig[],
        callbacks?: {
          onScreenArrive?: (screen: ScreenConfig, index: number) => void;
          onTourEnd?: () => void;
        },
      ) => {
        const first = _screens[0];
        if (first) callbacks?.onScreenArrive?.(first, 0);
      },
    ),
    stopAll: vi.fn(),
    resetView: vi.fn(),
    playIntro: vi.fn((onDone?: () => void) => {
      onDone?.();
      return true;
    }),
  };
  const audio = {
    playClick: vi.fn(),
    playHover: vi.fn(),
    playTransition: vi.fn(),
    playModeSwitch: vi.fn(),
    setMuted: vi.fn(),
    requestAutostart: vi.fn(),
  };
  return { engine, tour, audio };
}

describe('HUD -> 3D command channel (end-to-end through effects)', () => {
  let ui: UiStateService;
  let engine: ReturnType<typeof makeMocks>['engine'];
  let tour: ReturnType<typeof makeMocks>['tour'];
  let audio: ReturnType<typeof makeMocks>['audio'];
  let hudFixture: ComponentFixture<HudOverlayComponent>;
  let commandFixture: ComponentFixture<CommandCenterComponent>;

  const flush = async (): Promise<void> => {
    hudFixture.detectChanges();
    commandFixture.detectChanges();
    await hudFixture.whenStable();
    for (let i = 0; i < 3; i++) await Promise.resolve();
    hudFixture.detectChanges();
    commandFixture.detectChanges();
  };

  beforeEach(async () => {
    const mocks = makeMocks();
    engine = mocks.engine;
    tour = mocks.tour;
    audio = mocks.audio;

    await TestBed.configureTestingModule({
      imports: [HudOverlayComponent, CommandCenterComponent],
      providers: [
        { provide: ThreeEngineService, useValue: mocks.engine },
        { provide: CameraTourService, useValue: mocks.tour },
        { provide: AudioService, useValue: mocks.audio },
      ],
    }).compileComponents();

    hudFixture = TestBed.createComponent(HudOverlayComponent);
    commandFixture = TestBed.createComponent(CommandCenterComponent);
    ui = TestBed.inject(UiStateService);
    await flush();
  });

  it('runs the whole focus path: HUD click -> nonce command -> single flyToScreen -> station opens', async () => {
    hudFixture.componentInstance.jumpToScreen(SCREENS[0]);
    await flush();

    expect(tour.flyToScreen).toHaveBeenCalledTimes(1);
    expect(tour.flyToScreen).toHaveBeenCalledWith(SCREENS[0], expect.any(Function));
    expect(ui.activeScreen()).toBe(SCREENS[0]);
    expect(ui.isCameraMoving()).toBe(false);

    ui.isTouring.set(true);
    await flush();
    expect(tour.flyToScreen).toHaveBeenCalledTimes(1);
  });

  it('runs the whole tour path: start dwells per screen, stop returns to home', async () => {
    hudFixture.componentInstance.startTour();
    await flush();

    expect(tour.startTour).toHaveBeenCalledWith(SCREENS, expect.anything());
    expect(ui.isTouring()).toBe(true);
    expect(ui.activeScreen()).toBe(SCREENS[0]);
    expect(audio.playTransition).toHaveBeenCalled();

    hudFixture.componentInstance.endTour();
    await flush();

    expect(tour.stopAll).toHaveBeenCalled();
    expect(tour.resetView).toHaveBeenCalled();
    expect(ui.isTouring()).toBe(false);
    expect(ui.activeScreen()).toBeNull();
  });

  it('routes the HUD reset command to the camera home pose', async () => {
    ui.activeScreen.set(SCREENS[1]!);
    await flush();

    hudFixture.componentInstance.closeDetail();
    await flush();

    expect(tour.resetView).toHaveBeenCalledTimes(1);
    expect(ui.activeScreen()).toBeNull();
  });

  it('Escape cancels whatever overlay is up exactly like the tour-stop command', async () => {
    ui.isTouring.set(true);
    ui.activeScreen.set(SCREENS[2]!);
    await flush();

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await flush();

    expect(tour.stopAll).toHaveBeenCalled();
    expect(tour.resetView).toHaveBeenCalled();
    expect(ui.isTouring()).toBe(false);
    expect(ui.activeScreen()).toBeNull();
    expect(audio.playTransition).toHaveBeenCalled();
  });

  it('number keys fly straight to the matching station', async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '3' }));
    await flush();

    expect(tour.flyToScreen).toHaveBeenCalledWith(SCREENS[2], expect.any(Function));
    expect(ui.activeScreen()).toBe(SCREENS[2]);
  });

  it('clicking a screen mesh flies to the panel pose and opens the station', async () => {
    const canvas = commandFixture.nativeElement.querySelector('canvas') as HTMLCanvasElement;
    engine.pickScreen = vi.fn(() => ({ name: 'screen_contact' }) as never);

    canvas.dispatchEvent(new PointerEvent('pointerdown', { clientX: 100, clientY: 100 }));
    canvas.dispatchEvent(new MouseEvent('click', { clientX: 101, clientY: 101 }));
    await flush();

    expect(tour.flyToScreen).toHaveBeenCalledTimes(1);
    const pose = tour.flyToScreen.mock.calls[0]![0] as ScreenConfig;
    expect(pose.id).toBe('contact');
    expect(ui.activeScreen()?.id).toBe('contact');
    expect(ui.isCameraMoving()).toBe(false);
  });

  it('plays the intro exactly once when the boot screen reveals the scene', async () => {
    ui.sceneRevealed.set(true);
    await flush();

    expect(tour.playIntro).toHaveBeenCalledTimes(1);
    expect(ui.isCameraMoving()).toBe(false);

    ui.sceneRevealed.set(false);
    ui.sceneRevealed.set(true);
    await flush();
    expect(tour.playIntro).toHaveBeenCalledTimes(1);
  });
});
