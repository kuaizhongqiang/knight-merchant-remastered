export interface RuntimeAssetSelectionEntry {
  readonly id: string;
  readonly status: string;
  readonly stage: string | null;
  readonly paths: readonly string[];
}

export interface RuntimeAssetSelection {
  readonly mode: 'production' | 'development';
  readonly entries: readonly RuntimeAssetSelectionEntry[];
  readonly excluded: readonly RuntimeAssetSelectionEntry[];
}

export function normalizePath(value: string): string;
export function isRuntimeAssetAllowed(
  entry: { status?: string; stage?: string; runtime_paths?: readonly string[] },
  mode: 'production' | 'development',
): boolean;
export function selectRuntimeAssets(
  manifest: unknown | string,
  options?: { mode?: 'production' | 'development' },
): RuntimeAssetSelection;
export function selectRuntimeAssetsFile(
  root?: string,
  options?: { mode?: 'production' | 'development' },
): RuntimeAssetSelection;
export function renderRuntimeAssetsModule(selection: RuntimeAssetSelection): string;
export function emitSelectedAssets(
  selection: RuntimeAssetSelection,
  assetRoot: string,
  emitFile: (asset: { type: 'asset'; fileName: string; source: Buffer }) => void,
): string[];
export function runtimeAssetsPlugin(options?: {
  root?: string;
  mode?: 'production' | 'development';
}): import('vite').Plugin;
