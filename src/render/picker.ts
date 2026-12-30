/** 地块与实体拾取：只消费相机投影与只读实体视图，不修改世界状态。 */

import type { CameraState } from './camera.ts';
import { depthOf } from './depth.ts';
import {
  DEFAULT_ISO,
  screenToTile,
  tileToScreen,
  type IsoDimensions,
  type TileCoordinate,
} from './iso.ts';

export interface PickableEntity {
  readonly id: string;
  readonly tileX: number;
  readonly tileY: number;
  readonly width: number;
  readonly height: number;
}

export function pickTile(
  screenX: number,
  screenY: number,
  camera: CameraState,
  iso: IsoDimensions = DEFAULT_ISO,
): TileCoordinate {
  const worldX = (screenX - camera.x) / camera.zoom;
  const worldY = (screenY - camera.y) / camera.zoom;
  return screenToTile(worldX, worldY, iso);
}

/** 按画面最上层（等距深度最大）优先、同深度按稳定 ID 返回命中实体。 */
export function pickEntity(
  screenX: number,
  screenY: number,
  entities: readonly PickableEntity[],
  camera: CameraState,
  iso: IsoDimensions = DEFAULT_ISO,
): PickableEntity | undefined {
  const sorted = [...entities].sort((left, right) => {
    const depthDelta =
      depthOf({ x: right.tileX, y: right.tileY }) - depthOf({ x: left.tileX, y: left.tileY });
    if (depthDelta !== 0) return depthDelta;
    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });
  for (const entity of sorted) {
    const center = tileToScreen(entity.tileX, entity.tileY, iso);
    const x = camera.x + center.x * camera.zoom;
    const y = camera.y + center.y * camera.zoom;
    const halfW = (entity.width * camera.zoom) / 2;
    const halfH = (entity.height * camera.zoom) / 2;
    if (
      screenX >= x - halfW &&
      screenX <= x + halfW &&
      screenY >= y - halfH &&
      screenY <= y + halfH
    ) {
      return entity;
    }
  }
  return undefined;
}
