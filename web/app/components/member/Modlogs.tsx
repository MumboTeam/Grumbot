"use client";

import { useState } from "react";
import Link from "next/link";
import type { CaseInstance } from "../../../../src/models/case";
import { fromMillis, infractionColor } from "./utils";

export default function Modlogs({
  infractions,
  allowedContexts,
}: {
  infractions: CaseInstance[];
  allowedContexts: CaseInstance["context"][];
}) {
  const [tab, setTab] = useState<CaseInstance["context"]>(allowedContexts[0]);

  const filteredInfractions = infractions.filter((i) => i.context === tab);

  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden rounded-3xl bg-background p-8 text-foreground shadow-xl/30">
      <h1 className="text-2xl font-bold">Modlogs</h1>
      {allowedContexts.length > 0 && (
        <div className="flex w-full items-center gap-4 border-b border-foreground/5">
          {allowedContexts.map((value, index) => (
            <button
              key={index}
              onClick={() => setTab(value)}
              className={`flex-1 rounded-xl py-4 text-center font-bold transition-colors ${
                tab === value
                  ? "bg-foreground/15"
                  : "cursor-pointer opacity-50 hover:bg-foreground/5 hover:opacity-100"
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      )}
      <div className="flex max-h-[400px] flex-col overflow-y-auto">
        {filteredInfractions.length === 0 ? (
          <div className="py-8 text-center opacity-50">
            No infractions found
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredInfractions.map((infraction, index) => (
              <div
                key={index}
                className="flex flex-col gap-1 rounded-xl p-3"
                style={{ backgroundColor: infractionColor(infraction) + "28" }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold uppercase opacity-70">
                    {infraction.action}
                  </span>
                  <span className="text-xs opacity-50">
                    {new Date(infraction.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
                  <span>
                    {infraction.length && (
                      <span className="text-sm font-bold capitalize opacity-70">
                        {fromMillis(infraction.length) + " - "}
                      </span>
                    )}
                    <span className="text-sm">
                      {infraction.reason
                        ? infraction.reason
                        : "No reason given."}
                    </span>
                  </span>
                  {infraction.moderator && (
                    <Link
                      href={`/discord/members/${infraction.moderator.id}`}
                      className="flex items-center gap-2 transition-opacity hover:opacity-80 active:opacity-50"
                    >
                      <div className="size-5 overflow-hidden rounded-full">
                        <img
                          src={
                            infraction.moderator.avatar ||
                            "https://cdn.discordapp.com/embed/avatars/0.png"
                          }
                          alt=""
                        />
                      </div>
                      <span className="pt-1 opacity-80">{`@${infraction.moderator.username}`}</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
