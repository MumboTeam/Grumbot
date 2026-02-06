import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Map",
};

export default function Map() {
  return (
    <div className="w-dvw h-dvh md:-ml-56 max-md:-mt-16">
        <iframe className="size-full bg-background/80" src="/liveatlas/survival" />
    </div>
  );
}
