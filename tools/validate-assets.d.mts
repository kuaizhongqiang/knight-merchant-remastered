export declare const REQUIRED_FIELDS: string[];
export declare const VALID_KINDS: Set<string>;
export declare const VALID_STATUS: Set<string>;
export declare const VALID_STAGES: Set<string>;
export declare function validateAssetsManifest(
  content: unknown,
  options?: { root?: string; fileExists?: (path: string) => boolean },
): string[];
export declare function validateAssetsFile(root?: string): string[];
