import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Map",
};

export default function Map() {
  return (
    <div className="h-dvh w-dvw max-md:-mt-16 md:-ml-56">
      <iframe
        className="size-full bg-background/80"
        src="/liveatlas/survival"
      />
    </div>
  );
}
