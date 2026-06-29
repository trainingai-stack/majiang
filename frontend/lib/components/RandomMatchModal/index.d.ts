interface MatchRegion {
    provinceCode?: string;
    cityCode?: string;
    districtCode?: string;
}
interface RandomMatchModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: (gameId: string) => void;
    onJoined: () => void;
    matchRegion?: MatchRegion | null;
}
export default function RandomMatchModal({ visible, onClose, onSuccess, onJoined, matchRegion }: RandomMatchModalProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=index.d.ts.map