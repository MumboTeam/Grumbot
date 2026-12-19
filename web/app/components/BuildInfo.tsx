import { execFileSync } from "child_process";

const REPO = "MumboTeam/Grumbot";
const REPO_URL = `https://github.com/${REPO}`;

/** Returns null if Git isn't available, so it can't break the build. */
function git(...args: string[]): string | null {
  try {
    return execFileSync("git", args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return null;
  }
}

export default function BuildInfo() {
  const branch = process.env.GIT_BRANCH || git("branch", "--show-current");
  const hash = process.env.GIT_COMMIT || git("rev-parse", "HEAD");
  const branchPath = branch?.split("/").map(encodeURIComponent).join("/");

  return (
    <span className="inline-flex items-center gap-2 rounded-md bg-background/70 px-4 py-1 text-sm font-medium text-foreground">
      <a
        target="_blank"
        rel="noreferrer"
        href={REPO_URL}
        className="font-medium text-foreground transition-opacity hover:opacity-80 active:opacity-70"
      >
        {REPO}
      </a>

      {branch && (
        <>
          <span className="opacity-50">·</span>

          <a
            target="_blank"
            rel="noreferrer"
            href={`${REPO_URL}/tree/${branchPath}`}
            className="font-mono underline underline-offset-2 transition-opacity hover:opacity-80 active:opacity-70"
          >
            {branch}
          </a>
        </>
      )}

      {hash && (
        <>
          <span className="opacity-50">@</span>

          <a
            target="_blank"
            rel="noreferrer"
            href={`${REPO_URL}/commit/${hash}`}
            className="font-mono underline underline-offset-2 transition-opacity hover:opacity-80 active:opacity-70"
          >
            {hash.slice(0, 7)}
          </a>
        </>
      )}
    </span>
  );
}
