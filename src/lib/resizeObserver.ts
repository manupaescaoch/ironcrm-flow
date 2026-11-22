/** Deliver layout callbacks next frame, outside the browser's resize delivery loop. */
export function installFrameResizeObserver(target: Window & typeof globalThis) {
  const NativeObserver = target.ResizeObserver;
  if (!NativeObserver) return;

  target.ResizeObserver = class extends NativeObserver {
    private frame: number | null = null;
    private pending = new Map<Element, ResizeObserverEntry>();

    constructor(callback: ResizeObserverCallback) {
      super((entries) => {
        for (const entry of entries) this.pending.set(entry.target, entry);
        if (this.frame !== null) return;
        this.frame = target.requestAnimationFrame(() => {
          this.frame = null;
          const latest = [...this.pending.values()];
          this.pending.clear();
          if (latest.length) callback(latest, this);
        });
      });
    }

    override unobserve(element: Element) {
      this.pending.delete(element);
      super.unobserve(element);
    }

    override disconnect() {
      if (this.frame !== null) target.cancelAnimationFrame(this.frame);
      this.frame = null;
      this.pending.clear();
      super.disconnect();
    }
  };
}