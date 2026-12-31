/** 确定性重开（M7-01）：用同一初始工厂重建未推进任何命令的初始状态。 */

import type { Simulation } from '../simulation.ts';

export type InitialSimulationFactory = () => Simulation;

/**
 * 重开不携带旧对局的命令队列、事件、胜负与作弊开关：
 * 通过组合根持有的初始工厂重新构造，结果与相同地图、相同种子的全新开局一致。
 */
export function restartSimulation(createInitial: InitialSimulationFactory): Simulation {
  return createInitial();
}
