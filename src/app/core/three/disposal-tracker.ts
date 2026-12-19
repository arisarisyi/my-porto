export class DisposalTracker {
  private items: {
    dispose(): void;
  }[] = [];
  track(
    ...items: {
      dispose(): void;
    }[]
  ): void {
    this.items.push(...items);
  }
  disposeAll(): void {
    for (const item of this.items) item.dispose();
    this.items.length = 0;
  }
}
