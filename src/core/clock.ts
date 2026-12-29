export const SIMULATION_HZ = 20;
export const TICK_MS = 1000 / SIMULATION_HZ;

export type SimulationSpeed = 0 | 1 | 2 | 4;

export interface ClockState {
  readonly speed: SimulationSpeed;
  readonly accumulatorMs: number;
}

export function ticksToMilliseconds(ticks: number): number {
  if (!Number.isInteger(ticks) || ticks < 0) {
    throw new RangeError('ticks 必须是非负整数');
  }

  return ticks * TICK_MS;
}

export function createClock(speed: SimulationSpeed = 1): ClockState {
  assertSpeed(speed);
  return { speed, accumulatorMs: 0 };
}

export function setClockSpeed(clock: ClockState, speed: SimulationSpeed): ClockState {
  assertSpeed(speed);
  return { ...clock, speed };
}

function assertSpeed(speed: SimulationSpeed): void {
  if (speed !== 0 && speed !== 1 && speed !== 2 && speed !== 4) {
    throw new RangeError('速度档必须是 0（暂停）、1、2 或 4');
  }
}

/** 按调用方给出的真实经过毫秒数推进固定步长时钟；暂停时不改变累加器。 */
export function advanceTicks(
  clock: ClockState,
  elapsedMs: number,
): { readonly clock: ClockState; readonly ticks: number } {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0 || !Number.isInteger(elapsedMs)) {
    throw new RangeError('elapsedMs 必须是非负有限整数');
  }
  if (clock.speed === 0) {
    return { clock, ticks: 0 };
  }
  const totalMs = clock.accumulatorMs + elapsedMs * clock.speed;
  const ticks = Math.floor(totalMs / TICK_MS);
  return {
    clock: { speed: clock.speed, accumulatorMs: totalMs - ticks * TICK_MS },
    ticks,
  };
}
