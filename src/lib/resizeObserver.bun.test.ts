import { describe, expect, test } from 'bun:test';
import { installFrameResizeObserver } from './resizeObserver';

function fixture() {
  let deliver: ResizeObserverCallback = () => {};
  const frames = new Map<number, FrameRequestCallback>();
  let id = 0;
  class NativeObserver {
    constructor(callback: ResizeObserverCallback) { deliver = callback; }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  const target = {
    ResizeObserver: NativeObserver,
    requestAnimationFrame(callback: FrameRequestCallback) { frames.set(++id, callback); return id; },
    cancelAnimationFrame(key: number) { frames.delete(key); },
  } as unknown as Window & typeof globalThis;
  installFrameResizeObserver(target);
  const calls: ResizeObserverEntry[][] = [];
  const observer = new target.ResizeObserver(entries => calls.push(entries));
  const element = {} as Element;
  const entry = (width: number) => ({ target: element, contentRect: { width } }) as ResizeObserverEntry;
  return { calls, observer, element, frames,
    emit(width: number) { deliver([entry(width)], observer); },
    flush() { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(cb => cb(0)); },
  };
}

describe('frame-scheduled resize delivery', () => {
  test('defers and coalesces to the latest measured size', () => {
    const f = fixture();
    f.emit(100); f.emit(200);
    expect(f.calls.length).toBe(0);
    expect(f.frames.size).toBe(1);
    f.flush();
    expect(f.calls.length).toBe(1);
    expect(f.calls[0][0].contentRect.width).toBe(200);
  });
  test('disconnect cancels pending callbacks and allows reuse', () => {
    const f = fixture();
    f.emit(100); f.observer.disconnect(); f.flush();
    expect(f.calls.length).toBe(0);
    expect(f.frames.size).toBe(0);
    f.emit(300); f.flush();
    expect(f.calls[0][0].contentRect.width).toBe(300);
  });
  test('unobserve removes entries queued before unmount', () => {
    const f = fixture();
    f.emit(100); f.observer.unobserve(f.element); f.flush();
    expect(f.calls.length).toBe(0);
  });
});