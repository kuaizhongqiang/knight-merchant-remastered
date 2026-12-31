/** 等距网格坐标转换：逻辑坐标不进入渲染层规则，仅做投影。 */

export interface IsoDimensions {
  readonly halfWidth: number;
  readonly halfHeight: number;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export interface TileCoordinate {
  readonly x: number;
  readonly y: number;
}

export const DEFAULT_ISO: IsoDimensions = { halfWidth: 32, halfHeight: 16 };

export function tileToScreen(
  tileX: number,
  tileY: number,
  iso: IsoDimensions = DEFAULT_ISO,
): ScreenPoint {
  return {
    x: (tileX - tileY) * iso.halfWidth,
    y: (tileX + tileY) * iso.halfHeight,
  };
}

/** 屏幕坐标（相对等距世界原点）反解为最近的地块整数坐标。 */
export function screenToTile(
  screenX: number,
  screenY: number,
  iso: IsoDimensions = DEFAULT_ISO,
): TileCoordinate {
  const a = screenX / iso.halfWidth;
  const b = screenY / iso.halfHeight;
  return {
    x: Math.round((b + a) / 2) + 0,
    y: Math.round((b - a) / 2) + 0,
  };
}
/** 地图边界内的地块才允许选中（N5）。 */
export function isTileWithinMap(tile: TileCoordinate, width: number, height: number): boolean {
  return tile.x >= 0 && tile.x < width && tile.y >= 0 && tile.y < height;
}
