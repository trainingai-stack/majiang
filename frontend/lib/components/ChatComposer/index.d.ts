type ImageSource = 'album' | 'camera';
interface ChatComposerProps {
    value: string;
    disabled?: boolean;
    sending?: boolean;
    placeholder?: string;
    onChange: (value: string) => void;
    onSendText: () => void;
    onSendImage: (filePath: string, source: ImageSource) => Promise<void> | void;
    onSendVoice?: (filePath: string, duration: number) => Promise<void> | void;
}
export default function ChatComposer({ value, disabled, sending, placeholder, onChange, onSendText, onSendImage, onSendVoice }: ChatComposerProps): import("react/jsx-runtime").JSX.Element;
export {};
//# sourceMappingURL=index.d.ts.map