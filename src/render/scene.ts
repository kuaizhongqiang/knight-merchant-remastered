/** 占位场景图层：仅表达图层顺序与挂载状态，PixiJS 管线由 M2-04 接入。 */

export const SCENE_LAYERS = ['ground', 'road', 'building', 'unit', 'fog', 'overlay'] as const;
export type SceneLayer = (typeof SCENE_LAYERS)[number];

export interface SceneState {
  readonly attached: readonly SceneLayer[];
}

export function createScene(): SceneState {
  return { attached: [] };
}

export function attachLayer(scene: SceneState, layer: SceneLayer): SceneState {
  if (scene.attached.includes(layer)) return scene;
  return {
    attached: SCENE_LAYERS.filter(
      (candidate) => candidate === layer || scene.attached.includes(candidate),
    ),
  };
}

export function detachLayer(scene: SceneState, layer: SceneLayer): SceneState {
  return { attached: scene.attached.filter((attached) => attached !== layer) };
}
