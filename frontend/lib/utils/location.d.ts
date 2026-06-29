import { Region } from '../data/regions';
export interface LocationInfo {
    province: Region;
    city: Region;
    district: Region;
    latitude: number;
    longitude: number;
}
export declare const getCurrentLocation: () => Promise<LocationInfo | null>;
export declare const getStoredLocation: () => LocationInfo | null;
export declare const storeLocation: (location: LocationInfo) => void;
//# sourceMappingURL=location.d.ts.map