import MemberList from "@/app/components/MemberList";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Players",
};

export default function Players() {
  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Players
      </h1>

      <div className="w-full overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
        <MemberList type="spooncraft" />
      </div>
    </div>
  );
}
