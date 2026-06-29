export interface Region {
    code: string;
    name: string;
    children?: Region[];
}
export declare const regions: Region[];
export declare const findRegionByCode: (code: string) => Region | null;
export declare const findRegionPathByCode: (code: string) => {
    province: Region;
    city: Region;
    district: Region;
} | null;
//# sourceMappingURL=regions.d.ts.map