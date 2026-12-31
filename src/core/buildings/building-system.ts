/** 建筑放置系统：占地、解锁与入口路网校验，成功后建立地基进入施工状态机。 */

import type { ContentId } from '../../contracts/ids.ts';
import type { HandId } from '../../contracts/world.ts';
import type { GameData } from '../data.ts';
import type { BuildingState } from '../domain.ts';
import type { SystemContext, WorldState } from '../systems/slots.ts';
import { isEntranceConnected } from './entrance.ts';
import { validatePlacement } from './placement.ts';
import { isBuildingUnlocked } from './unlock.ts';

export type PlaceBuildingRejection = 'unknown_building' | 'locked' | 'no_road' | string;

export function placeBuilding(
  world: WorldState,
  buildingId: ContentId,
  x: number,
  y: number,
  handId: HandId,
  data: GameData,
): {
  readonly world: WorldState;
  readonly reason: PlaceBuildingRejection | null;
  readonly buildingId: number | null;
} {
  const info = data.buildings.get(buildingId);
  if (info === undefined) return { world, reason: 'unknown_building', buildingId: null };
  const placementError = validatePlacement(world, buildingId, x, y, data);
  if (placementError !== null) return { world, reason: placementError, buildingId: null };
  if (!isBuildingUnlocked(world, buildingId, handId, data)) {
    return { world, reason: 'locked', buildingId: null };
  }
  const domain = world.domain;
  if (domain === undefined) return { world, reason: 'out_of_bounds', buildingId: null };
  const entrance = { x: x + info.entranceOffset.x, y: y + info.entranceOffset.y };
  const candidate = { entrance, handId };
  if (!isEntranceConnected(world, candidate, data)) {
    return { world, reason: 'no_road', buildingId: null };
  }
  const entityId = world.nextEntityId;
  const building: BuildingState = {
    id: entityId,
    buildingId,
    handId,
    x,
    y,
    width: info.width,
    height: info.height,
    entrance,
    status: 'foundation',
    requiredTicks: info.buildTicks,
    progress: 0,
    delivered: [],
    stallReason: null,
    productionProgress: 0,
    inputStock: [],
    outputStock: [],
    foodStock: 0,
    foodCapacity: info.foodCapacity ?? 0,
  };
  return {
    world: {
      ...world,
      nextEntityId: entityId + 1,
      domain: { ...domain, buildings: [...domain.buildings, building] },
    },
    reason: null,
    buildingId: entityId,
  };
}

export function createBuildingSystem(data: GameData) {
  return {
    handleCommands(world: WorldState, context: SystemContext): WorldState {
      let next = world;
      for (const command of context.acceptedCommands) {
        if (command.type !== 'PLACE_BUILDING') continue;
        const result = placeBuilding(
          next,
          command.payload.buildingId,
          command.payload.x,
          command.payload.y,
          command.handId,
          data,
        );
        if (result.reason !== null) {
          context.events.push({
            tick: context.tick,
            type: 'world_notice',
            code: result.reason,
            messageKey: `alert.${result.reason}`,
            handId: command.handId,
          });
        }
        next = result.world;
      }
      return next;
    },
  };
}
