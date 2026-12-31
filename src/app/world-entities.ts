/** Derives fog and layered render entities from the read-only snapshot (Issue #162). */
import { BUILDINGS, UNITS } from '../content/index.ts';
import type { ContentId } from '../contracts/ids.ts';
import type { SnapshotBuilding, SnapshotUnit, WorldSnapshot } from '../contracts/snapshot.ts';
import {
  BUILDING_ATLAS_ID,
  GROUND_ATLAS_ID,
  createFogFromVisibility,
  type FogState,
  type RenderEntity,
} from '../render/index.ts';

export const ROAD_ENTITY_LAYERS = ['road', 'building', 'unit', 'overlay'] as const;

export type WorldEntityKind = 'road' | 'building' | 'overlay' | 'resource' | 'unit' | 'carried';

export interface WorldRenderEntity extends RenderEntity {
  readonly kind: WorldEntityKind;
  readonly contentId?: ContentId;
  readonly state?: string;
  readonly action?: string;
  readonly direction?: string;
  readonly mask?: number;
  readonly squadId?: number | null;
}

const BUILDING_ROLE_BY_ID = new Map(BUILDINGS.map((building) => [building.id, building.role]));
const UNIT_ROLE_BY_ID = new Map(UNITS.map((unit) => [unit.id, unit.role]));

const TERRAIN_VARIATION_COUNT: Readonly<Record<string, number>> = {
  grass: 4,
  rock: 2,
  forest: 2,
};
const TERRAIN_VARIATION_LETTERS = ['a', 'b', 'c', 'd'] as const;

/** Building roles with indoor work overlay rows (building-<slug>-work). */
const WORK_OVERLAY_ROLES = new Set<string>([
  'sawmill',
  'mill',
  'bakery',
  'mint',
  'quarry',
  'gold_mine',
  'school',
  'smelter',
  'barracks',
  'iron_smithy',
  'weapon_smithy',
  'coal_mine',
  'iron_mine',
  'armor_smithy',
  'stables',
  'metallurgist_shop',
  'swine_farm',
  'watchtower',
  'weapons_workshop',
  'armory_workshop',
  'butchery',
  'tannery',
  'vineyard',
]);

/** Nine roles with chimney/fire smoke overlay rows (building-<slug>-fx haSmoke). */
const SMOKE_OVERLAY_ROLES = new Set<string>([
  'bakery',
  'mint',
  'smelter',
  'canteen',
  'iron_smithy',
  'weapon_smithy',
  'armor_smithy',
  'metallurgist_shop',
  'butchery',
]);

/** Goods carried with walk_booty2 (others use walk_booty per asset plan). */
const HEAVY_CARRY_GOODS = new Set<string>([
  'base:stone',
  'base:wheat',
  'base:flour',
  'base:gold_ore',
  'base:iron_ore',
  'base:iron',
  'base:coal',
  'base:pig',
  'base:horse',
]);

export function contentSlug(id: ContentId): string {
  return id.replace(/^[^:]+:/, '').replace(/_/g, '-');
}

export function buildingAssetSlug(buildingId: ContentId): string {
  if (buildingId === 'base:woodcutter_hut') return 'woodcutter';
  return contentSlug(buildingId);
}

export function createWorldFog(snapshot: WorldSnapshot): FogState {
  const world = snapshot.world;
  if (world === null) return { width: 0, height: 0, cells: [] };
  return createFogFromVisibility(world.width, world.height, world.visibility);
}

function roadStatusSlug(status: string): string {
  if (status === 'under_construction') return 'constructing';
  return status;
}

/** Carry walk pose aligned with plan actionSetsByRole and carryPoseByGood. */
function carryActionForRole(role: string | undefined, goodId: ContentId | null): string {
  if (role === 'stonemason' || role === 'fisherman') return 'walk_tool';
  if (role === 'miner') return 'walk_booty2';
  return goodId !== null && HEAVY_CARRY_GOODS.has(goodId) ? 'walk_booty2' : 'walk_booty';
}

/** Per-role action sets aligned with plan actionSetsByRole (reconciliation tests guard drift). */
const ROLE_ACTIONS: Readonly<Record<string, readonly string[]>> = {
  carrier: ['walk', 'walk_booty', 'walk_booty2', 'load', 'unload', 'eat', 'die'],
  builder: ['walk', 'work', 'work1', 'work2', 'eat', 'die'],
  woodcutter: ['walk', 'walk_tool', 'walk_booty', 'walk_tool2', 'work', 'eat', 'die'],
  farmer: [
    'walk',
    'walk_tool',
    'walk_booty',
    'walk_tool2',
    'walk_booty2',
    'work',
    'work1',
    'work2',
    'eat',
    'die',
  ],
  miner: ['walk', 'walk_tool', 'walk_booty', 'walk_booty2', 'work', 'eat', 'die'],
  stonemason: ['walk', 'walk_tool', 'work', 'eat', 'die'],
  fisherman: ['walk', 'walk_tool', 'work', 'work1', 'work2', 'work_end', 'eat', 'die'],
  carpenter: ['walk', 'eat', 'die'],
  baker: ['walk', 'eat', 'die'],
  animal_breeder: ['walk', 'eat', 'die'],
  butcher: ['walk', 'eat', 'die'],
  metallurgist: ['walk', 'eat', 'die'],
  blacksmith: ['walk', 'eat', 'die'],
  recruit: ['walk', 'eat', 'die'],
  soldier: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  archer: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  knight: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  militia: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  axe_fighter: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  sword_fighter: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  bowman: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  crossbowman: ['walk', 'walk_arm', 'work', 'spec', 'hit', 'rout', 'eat', 'die'],
  lance_carrier: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  pikeman: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
  scout: ['walk', 'walk_arm', 'work', 'hit', 'rout', 'eat', 'die'],
};

const ACTION_FALLBACKS: Readonly<Record<string, readonly string[]>> = {
  walk_booty: ['walk_booty', 'walk_tool', 'walk'],
  walk_booty2: ['walk_booty2', 'walk_booty', 'walk_tool', 'walk'],
  walk_tool: ['walk_tool', 'walk'],
  walk_tool2: ['walk_tool2', 'walk_tool', 'walk'],
  walk_arm: ['walk_arm', 'walk'],
  spec: ['spec', 'work', 'walk'],
  work: ['work', 'walk'],
  work1: ['work1', 'work', 'walk'],
  work2: ['work2', 'work1', 'work', 'walk'],
  work_end: ['work_end', 'work', 'walk'],
  hit: ['hit', 'work', 'walk'],
  rout: ['rout', 'walk'],
  attack: ['work', 'spec', 'walk'],
};

function allowedActionsForRole(role: string | undefined): readonly string[] {
  return role === undefined
    ? ['walk', 'eat', 'die']
    : (ROLE_ACTIONS[role] ?? ['walk', 'eat', 'die']);
}

function ensureRoleAction(role: string | undefined, desired: string): string {
  const allowed = allowedActionsForRole(role);
  if (allowed.includes(desired)) return desired;
  for (const candidate of ACTION_FALLBACKS[desired] ?? []) {
    if (allowed.includes(candidate)) return candidate;
  }
  return 'walk';
}

function desiredUnitAssetAction(unit: SnapshotUnit): string {
  const role = UNIT_ROLE_BY_ID.get(unit.unitId);
  const carrying = unit.carriedQuantity > 0;
  switch (unit.action) {
    case 'die':
      return 'die';
    case 'hit':
      return 'hit';
    case 'rout':
      return 'rout';
    case 'attack':
      return role === 'crossbowman' ? 'spec' : 'work';
    case 'eat':
      return 'eat';
    case 'sow':
      return 'work1';
    case 'gather':
      if (role === 'farmer' && unit.taskGoodId === 'base:grapes') return 'work2';
      return 'work';
    case 'build':
      return unit.taskKind === 'road' ? 'work1' : 'work';
    case 'haul':
      return carryActionForRole(role, unit.carriedGood ?? unit.taskGoodId);
    case 'walk':
      if (carrying) return carryActionForRole(role, unit.carriedGood ?? unit.taskGoodId);
      if (
        role === 'builder' ||
        role === 'woodcutter' ||
        role === 'farmer' ||
        role === 'stonemason' ||
        role === 'fisherman' ||
        role === 'miner'
      ) {
        if (unit.taskKind === 'gather' || unit.taskKind === 'build' || unit.taskKind === 'road') {
          // Builder has no walk_tool (walk to site); woodcutter empty return uses walk_tool2.
          if (role === 'builder') return 'walk';
          if (role === 'woodcutter' && unit.taskPhase === 'to_warehouse') return 'walk_tool2';
          return 'walk_tool';
        }
      }
      if (
        role !== undefined &&
        [
          'soldier',
          'archer',
          'knight',
          'militia',
          'axe_fighter',
          'sword_fighter',
          'bowman',
          'crossbowman',
          'lance_carrier',
          'pikeman',
          'scout',
        ].includes(role)
      ) {
        return 'walk_arm';
      }
      return 'walk';
    case 'idle':
      return 'walk';
    default:
      return 'walk';
  }
}

function unitAssetAction(unit: SnapshotUnit): string {
  return ensureRoleAction(UNIT_ROLE_BY_ID.get(unit.unitId), desiredUnitAssetAction(unit));
}

export interface WorldGroundEntity extends RenderEntity {
  readonly kind: 'ground';
  readonly contentId: ContentId;
}

/** Build ground entities from snapshot tiles using plan terrain-<slug>(-<variation>) asset IDs. */
export function createWorldGround(snapshot: WorldSnapshot): readonly WorldGroundEntity[] {
  const world = snapshot.world;
  if (world === null) return [];
  const entities: WorldGroundEntity[] = [];
  for (let y = 0; y < world.height; y += 1) {
    for (let x = 0; x < world.width; x += 1) {
      const contentId = world.tiles[y * world.width + x];
      if (contentId === undefined) continue;
      const slug = contentSlug(contentId);
      const variationCount = TERRAIN_VARIATION_COUNT[slug] ?? 0;
      const variation =
        variationCount > 0
          ? `${slug}-${TERRAIN_VARIATION_LETTERS[(x * 7 + y * 13) % variationCount]}`
          : null;
      entities.push({
        id: `ground:${x},${y}`,
        tile: { x, y },
        layerOrder: 0,
        atlasId: GROUND_ATLAS_ID,
        assetId: variation === null ? `terrain-${slug}` : `terrain-${slug}-${variation}`,
        kind: 'ground',
        contentId,
      });
    }
  }
  return entities;
}

function buildingEntities(building: SnapshotBuilding): WorldRenderEntity[] {
  const slug = buildingAssetSlug(building.buildingId);
  const tile = { x: building.x, y: building.y };
  const entities: WorldRenderEntity[] = [
    {
      id: `building:${building.id}`,
      tile,
      layer: 'building',
      layerOrder: 1,
      atlasId: BUILDING_ATLAS_ID,
      assetId: `building-${slug}-${building.visualState}`,
      kind: 'building',
      contentId: building.buildingId,
      state: building.visualState,
    },
  ];
  const role = BUILDING_ROLE_BY_ID.get(building.buildingId);
  if (building.visualState === 'complete') {
    if (role !== undefined && WORK_OVERLAY_ROLES.has(role)) {
      entities.push({
        id: `building:${building.id}:work`,
        tile,
        layer: 'overlay',
        layerOrder: 2,
        atlasId: BUILDING_ATLAS_ID,
        assetId: `building-${slug}-work`,
        kind: 'overlay',
        contentId: building.buildingId,
        state: 'work',
      });
    }
    entities.push({
      id: `building:${building.id}:fx`,
      tile,
      layer: 'overlay',
      layerOrder: 3,
      atlasId: BUILDING_ATLAS_ID,
      assetId: `building-${slug}-fx`,
      kind: 'overlay',
      contentId: building.buildingId,
      state: role !== undefined && SMOKE_OVERLAY_ROLES.has(role) ? 'flag+smoke' : 'flag',
    });
  }
  return entities;
}

export function createWorldEntities(snapshot: WorldSnapshot): readonly WorldRenderEntity[] {
  const world = snapshot.world;
  if (world === null) return [];
  const entities: WorldRenderEntity[] = [];

  for (const road of world.roads) {
    const status = roadStatusSlug(road.status);
    entities.push({
      id: `road:${road.x},${road.y}`,
      tile: { x: road.x, y: road.y },
      layer: 'road',
      layerOrder: 0,
      atlasId: GROUND_ATLAS_ID,
      assetId: `road-${status}-${road.mask}`,
      kind: 'road',
      state: road.status,
      mask: road.mask,
    });
  }

  for (const building of world.buildings) {
    entities.push(...buildingEntities(building));
  }

  for (const node of world.resourceNodes) {
    entities.push({
      id: `resource:${node.id}`,
      tile: { x: node.x, y: node.y },
      layer: 'building',
      layerOrder: 1,
      atlasId: BUILDING_ATLAS_ID,
      assetId: `resource-${contentSlug(node.goodId)}-${node.stage}`,
      kind: 'resource',
      contentId: node.goodId,
      state: node.stage,
    });
  }

  for (const unit of world.units) {
    const slug = contentSlug(unit.unitId);
    const action = unitAssetAction(unit);
    entities.push({
      id: `unit:${unit.id}`,
      tile: { x: unit.x, y: unit.y },
      layer: 'unit',
      layerOrder: 2,
      atlasId: BUILDING_ATLAS_ID,
      assetId: `unit-${slug}-${action}-${unit.direction}`,
      kind: 'unit',
      contentId: unit.unitId,
      action,
      direction: unit.direction,
      squadId: unit.squadId,
    });
    if (unit.carriedQuantity > 0 && unit.carriedGood !== null) {
      entities.push({
        id: `unit:${unit.id}:carry`,
        tile: { x: unit.x, y: unit.y },
        layer: 'overlay',
        layerOrder: 4,
        atlasId: BUILDING_ATLAS_ID,
        assetId: `good-${contentSlug(unit.carriedGood)}`,
        kind: 'carried',
        contentId: unit.carriedGood,
        state: 'carried',
        squadId: unit.squadId,
      });
    }
  }

  return entities;
}
