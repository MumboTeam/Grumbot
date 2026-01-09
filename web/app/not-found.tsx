import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found",
};

export default function NotFound() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center font-sans text-foreground">
      <div className="flex items-center bg-background rounded-2xl shadow-lg/30 p-8">
        <h1 className="border-r border-foreground/30 px-6 py-3 text-3xl font-bold">
          404
        </h1>
        <div className="flex flex-col">
          <h2 className="px-6 text-base font-normal">
            This page could not be found.
          </h2>
        </div>
      </div>
    </div>
  );
}
