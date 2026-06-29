interface MatchRegion {
    provinceCode?: string;
    cityCode?: string;
    districtCode?: string;
}
interface ConditionMatchModalProps {
    visible: boolean;
    onClose: () => void;
    onSuccess: (gameId: string) => void;
    onJoined: () => void;
    matchRegion?: MatchRegion | null;
}
export default function ConditionMatchModal({ visible, onClose, onSuccess, onJoined, matchRegion }: ConditionMatchModalProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=index.d.ts.map