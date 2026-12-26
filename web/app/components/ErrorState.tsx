import { Icon } from "@iconify/react";

type Props = {
  message: string;
  onRetry: () => void;
  className?: string;
};

export default function ErrorState({
  message,
  onRetry,
  className = "p-8",
}: Props) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-3 text-center ${className}`}
    >
      <span className="font-medium opacity-70">{message}</span>
      <button
        type="button"
        onClick={onRetry}
        className="flex cursor-pointer items-center gap-2 rounded-lg bg-foreground/10 px-3 py-1.5 text-sm font-bold transition-colors hover:bg-foreground/20"
      >
        <Icon icon="ph:arrow-clockwise-bold" />
        <span className="label-align">Try again</span>
      </button>
    </div>
  );
}
