export function contentSlug(id: string): string;
export function resourceIconId(goodId: string): string;
export function deriveContentSummary(): {
  counts: {
    terrain: number;
    buildings: number;
    goods: number;
    units: number;
    resourceNodes: number;
    recipes: number;
    maps: number;
    missions: number;
  };
  resourceGoodIds: string[];
};
export function validateAssetPlan(input: {
  plan: unknown;
  iconsSvg?: string;
  derived?: ReturnType<typeof deriveContentSummary>;
}): string[];
export function validateAssetPlanFile(root?: string): string[];
