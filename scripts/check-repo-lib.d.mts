export declare const BASELINE_DOCS: string[];
export declare const ROOT_INDEX_DOCS: string[];
export declare const DESIGN_INDEX_DOCS: string[];
export declare const PLAN_INDEX_DOCS: string[];
export declare function validateBaselineDoc(content: string): string[];
export declare function validateManifestJson(content: string): string[];
export declare function validateIndexLinks(indexContent: string, paths: string[], indexName: string): string[];
