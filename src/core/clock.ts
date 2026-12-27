export const SIMULATION_HZ = 20;
export const TICK_MS = 1000 / SIMULATION_HZ;

export function ticksToMilliseconds(ticks: number): number {
  if (!Number.isInteger(ticks) || ticks < 0) {
    throw new RangeError('ticks 必须是非负整数');
  }

  return ticks * TICK_MS;
}
