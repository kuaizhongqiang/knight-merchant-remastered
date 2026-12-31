/** 相机：平移、以光标为锚点缩放与可见地块范围（Q-09=A 初值 0.75×–2×）。 */

import { DEFAULT_ISO, screenToTile, type IsoDimensions } from './iso.ts';

export const MIN_ZOOM = 0.75;
export const MAX_ZOOM = 2;
export const DEFAULT_ZOOM = 1;

export interface CameraState {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}

export interface VisibleBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export function createCamera(): CameraState {
  return { x: 0, y: 0, zoom: DEFAULT_ZOOM };
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return DEFAULT_ZOOM;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function pan(camera: CameraState, dx: number, dy: number): CameraState {
  return { ...camera, x: camera.x + dx, y: camera.y + dy };
}

/** 以屏幕锚点为中心缩放，保证锚点下的世界坐标保持不变。 */
export function zoomAt(
  camera: CameraState,
  factor: number,
  anchorX: number,
  anchorY: number,
): CameraState {
  const nextZoom = clampZoom(camera.zoom * factor);
  if (nextZoom === camera.zoom) return camera;
  const ratio = nextZoom / camera.zoom;
  return {
    zoom: nextZoom,
    x: anchorX - (anchorX - camera.x) * ratio,
    y: anchorY - (anchorY - camera.y) * ratio,
  };
}

export function resetZoom(camera: CameraState): CameraState {
  return { ...camera, zoom: DEFAULT_ZOOM };
}

/** 视口尺寸变化时按中心位移平移相机，保留用户已有的平移与缩放（N5）。 */
export function resizeCamera(
  camera: CameraState,
  previousWidth: number,
  previousHeight: number,
  width: number,
  height: number,
): CameraState {
  return {
    ...camera,
    x: camera.x + (width - previousWidth) / 2,
    y: camera.y + (height - previousHeight) / 2,
  };
}

/** 屏幕坐标 → 世界坐标：screen = camera + world * zoom。 */
export function screenToWorld(
  camera: CameraState,
  screenX: number,
  screenY: number,
): { readonly x: number; readonly y: number } {
  return {
    x: (screenX - camera.x) / camera.zoom,
    y: (screenY - camera.y) / camera.zoom,
  };
}

export function visibleBounds(
  camera: CameraState,
  viewportWidth: number,
  viewportHeight: number,
  iso: IsoDimensions = DEFAULT_ISO,
): VisibleBounds {
  const corners = [
    screenToWorld(camera, 0, 0),
    screenToWorld(camera, viewportWidth, 0),
    screenToWorld(camera, 0, viewportHeight),
    screenToWorld(camera, viewportWidth, viewportHeight),
  ].map((point) => screenToTile(point.x, point.y, iso));
  return {
    minX: Math.min(...corners.map((corner) => corner.x)),
    maxX: Math.max(...corners.map((corner) => corner.x)),
    minY: Math.min(...corners.map((corner) => corner.y)),
    maxY: Math.max(...corners.map((corner) => corner.y)),
  };
}
