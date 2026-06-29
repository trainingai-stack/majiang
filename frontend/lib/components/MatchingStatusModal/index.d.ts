interface MatchingStatus {
    id: string;
    type: 'random' | 'condition';
    gameType?: string;
    provinceCode?: string;
    cityCode?: string;
    districtCode?: string;
    gender?: string;
    skillLevel?: string;
    personalityTags?: string[];
    createdAt: string;
}
interface MatchingStatusModalProps {
    visible: boolean;
    matchingStatus: MatchingStatus | null;
    onClose: () => void;
    onCancelled: () => void;
}
export default function MatchingStatusModal({ visible, matchingStatus, onClose, onCancelled }: MatchingStatusModalProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=index.d.ts.map