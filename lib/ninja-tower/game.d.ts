export type NinjaTower = {
  destroy(): void;
  debug(): Record<string, unknown>;
  tap(): void;
  warp(m: number): void;
  god(on: boolean): void;
};
export function mountNinjaTower(root: HTMLElement, opts?: { autostart?: boolean }): NinjaTower;
