"use client";

import { useEffect } from "react";
import ErrorState from "./components/ErrorState";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-dvh flex-col items-center justify-center p-4">
      <div className="rounded-2xl bg-background text-foreground shadow-lg/30">
        <ErrorState
          message="Something went wrong loading this page."
          onRetry={reset}
        />
      </div>
    </div>
  );
}
