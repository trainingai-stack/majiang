import { Region } from '../../data/regions';
interface RegionPickerProps {
    visible: boolean;
    onClose: () => void;
    onConfirm: (province: Region, city: Region, district: Region) => void;
    defaultProvinceCode?: string;
    defaultCityCode?: string;
    defaultDistrictCode?: string;
}
export default function RegionPicker({ visible, onClose, onConfirm, defaultProvinceCode, defaultCityCode, defaultDistrictCode }: RegionPickerProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=index.d.ts.map