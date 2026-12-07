export type NinjaTower = {
  destroy(): void;
  debug(): Record<string, unknown>;
  tap(side?: 0 | 1): void;
  near(): { y: number; side: number; st: string; spikes: [number, number, number][] };
  warp(m: number): void;
  god(on: boolean): void;
};
export function mountNinjaTower(root: HTMLElement, opts?: { autostart?: boolean }): NinjaTower;
