import { Metadata } from "next";
import BuildInfo from "../components/BuildInfo";
import ThemeSwitch from "../components/ThemeSwitch";

export const metadata: Metadata = {
  title: "Settings",
};

export default function Settings() {
  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Settings
      </h1>
      <div className="w-full overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-3xl font-bold">Theme</span>
            <span className="font-medium">
              Choose between light and dark theme, or use your system
              preference.
            </span>
          </div>
          <ThemeSwitch />
        </div>
      </div>
      <BuildInfo />
    </div>
  );
}
