import { Icon } from "@iconify/react";

export default function SelectMenu({
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative flex items-center">
      <select
        className="w-full cursor-pointer appearance-none rounded-xl bg-foreground/20 px-5 py-3 pr-12 font-medium shadow transition-colors *:bg-background *:text-foreground hover:bg-foreground/15 active:bg-foreground/10"
        {...props}
      >
        {children}
      </select>
      <div className="pointer-events-none absolute right-4">
        <Icon icon="ph:caret-down-bold" />
      </div>
    </div>
  );
}
