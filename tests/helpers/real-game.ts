/** M7 测试夹具：用真实内容包组装 map、GameData、GameSlotRegistry 与可选模式。 */
import type { ContentId } from '../../src/contracts/ids.ts';
import type { MissionDefinition } from '../../src/contracts/mission.ts';
import type { HandId } from '../../src/contracts/world.ts';
import { AI_HAND_ID, createDefaultHands, LOCAL_PLAYER_HAND_ID } from '../../src/contracts/world.ts';
import {
  createRegistryFromEntries,
  findMap,
  getContentPack,
  listByFamily,
  tutorial01Mission,
  type MapDef,
} from '../../src/content/index.ts';
import {
  createGameData,
  createGameSlotRegistry,
  createInitialDomain,
  initialNextEntityId,
} from '../../src/app/game.ts';
import {
  createModeState,
  createMissionModeState,
  createSimulation,
  createUnit,
  formSquad,
  SYSTEM_SLOTS,
  type DomainState,
  type GameModeKind,
  type Simulation,
  type StockEntry,
  type UnitState,
} from '../../src/core/index.ts';

export interface RealGameSetup {
  readonly pack: ReturnType<typeof getContentPack>;
  readonly map: MapDef;
  readonly data: ReturnType<typeof createGameData>;
  readonly hands: ReturnType<typeof createDefaultHands>;
  readonly knownGoods: readonly string[];
  readonly initialStock: readonly {
    readonly handId: HandId;
    readonly goodId: string;
    readonly quantity: number;
    readonly locked: boolean;
  }[];
  readonly baseDomain: DomainState;
}

export function loadRealGameSetup(): RealGameSetup {
  const pack = getContentPack();
  const map = findMap(pack, 'versus-01');
  if (map === undefined) throw new Error('missing versus-01 map');
  const data = createGameData(pack);
  const hands = createDefaultHands();
  const registry = createRegistryFromEntries(pack.entries);
  const knownGoods = listByFamily(registry, 'goods').map((good) => good.id);
  const initialStock = map.startingStock.map((entry) => ({ ...entry, locked: false }));
  const baseDomain = createInitialDomain(
    map,
    data,
    hands.map((hand) => hand.id),
  );
  return { pack, map, data, hands, knownGoods, initialStock, baseDomain };
}

export function addSoldier(
  domain: DomainState,
  id: number,
  handId: HandId,
  x: number,
  y: number,
  unitId: 'base:soldier' | 'base:archer' | 'base:knight' = 'base:soldier',
  health = 20,
): DomainState {
  const unit: UnitState = {
    ...createUnit(id, unitId, handId, x, y),
    health,
    equipmentId: 'base:weapon',
  };
  return { ...domain, units: [...domain.units, unit] };
}

export interface RealSimulationOptions {
  readonly mode?: GameModeKind | 'none';
  readonly mission?: MissionDefinition;
  readonly domain?: DomainState;
  readonly seed?: number;
  readonly nextEntityId?: number;
  readonly formSquads?: readonly {
    readonly handId: HandId;
    readonly unitIds: readonly number[];
    readonly formation: 'line' | 'wedge';
  }[];
}

export function createRealSimulation(options: RealSimulationOptions = {}): Simulation {
  const setup = loadRealGameSetup();
  const domain = options.domain ?? setup.baseDomain;
  let nextEntityId = options.nextEntityId ?? initialNextEntityId(domain);
  let preparedDomain = domain;
  if (options.formSquads !== undefined) {
    for (const spec of options.formSquads) {
      const tempWorld = createSimulation({ domain: preparedDomain, nextEntityId }).world;
      const formed = formSquad(tempWorld, spec.handId, spec.unitIds, spec.formation, setup.data);
      preparedDomain = formed.world.domain!;
      nextEntityId = formed.world.nextEntityId;
    }
  }
  const mode = options.mode ?? 'versus';
  const modeState =
    mode === 'none'
      ? undefined
      : mode === 'mission'
        ? createMissionModeState(options.mission ?? tutorial01Mission, setup.map.mapId)
        : createModeState('versus', 'versus-01', setup.map.mapId);
  return createSimulation({
    seed: options.seed ?? 20261229,
    mapId: setup.map.mapId,
    contentVersion: setup.pack.contentVersion,
    hands: setup.hands,
    enabledSlots: [...SYSTEM_SLOTS],
    initialStock: setup.initialStock as readonly StockEntry[],
    knownGoods: setup.knownGoods as readonly ContentId[],
    domain: preparedDomain,
    nextEntityId,
    slotRegistry: createGameSlotRegistry(setup.data),
    ...(modeState !== undefined ? { mode: modeState } : {}),
  });
}

export { AI_HAND_ID, LOCAL_PLAYER_HAND_ID };
