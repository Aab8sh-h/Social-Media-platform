import { FileText } from "lucide-react";

interface CaptionInputProps {
  caption: string;
  setCaption: (caption: string) => void;
  disabled: boolean;
}

export default function CaptionInput({
  caption,
  setCaption,
  disabled,
}: CaptionInputProps) {
  return (
    <div>
      <label className="flex items-center gap-2 text-lg font-semibold text-gray-900 mb-4">
        <FileText className="w-5 h-5" />
        Caption
      </label>
      <textarea
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        rows={4}
        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 text-gray-900 resize-none"
        placeholder="Write a caption for your post..."
        maxLength={500}
        disabled={disabled}
      />
      <div className="flex justify-between items-center mt-2">
        <p className="text-xs text-gray-500">{caption.length}/500 characters</p>
        <p className="text-xs text-gray-500">Caption is optional</p>
      </div>
    </div>
  );
}
