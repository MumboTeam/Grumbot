"use client";

import XpSettings from "../../components/XPSettings";

export default function ManageXpPage() {
  return (
    <div className="flex flex-col items-center gap-3 p-4 md:gap-8 md:p-16">
      <h1 className="text-5xl font-bold tracking-wide text-white uppercase text-shadow-black text-shadow-header md:text-7xl">
        Manage XP
      </h1>
      <XpSettings />
    </div>
  );
}
