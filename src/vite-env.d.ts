/// <reference types="vite/client" />

declare module 'virtual:kmr-runtime-assets' {
  export interface RuntimeAssetEntry {
    readonly id: string;
    readonly kind: string;
    readonly status: string;
    readonly stage: string | null;
    readonly paths: readonly string[];
  }
  export const runtimeAssets: readonly RuntimeAssetEntry[];
  export const excludedRuntimeAssets: readonly RuntimeAssetEntry[];
}

declare const __KMR_RUNTIME_ASSET_MODE__: 'production' | 'development';
