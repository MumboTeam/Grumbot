import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <div className="w-full overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
        <div className="prose">{children}</div>
      </div>
    </div>
  );
}
