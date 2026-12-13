export interface UpdateCheckResult {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
}

export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export async function checkForAppUpdate(currentVersion: string): Promise<UpdateCheckResult> {
  const fallback: UpdateCheckResult = {
    hasUpdate: false,
    currentVersion,
    latestVersion: currentVersion,
    releaseUrl: "https://github.com/0003-team/filoo/releases/latest",
  };
  try {
    const res = await fetch("https://api.github.com/repos/0003-team/filoo/releases/latest", {
      headers: { "User-Agent": `Filoo/${currentVersion}` },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return fallback;
    const data = (await res.json()) as { tag_name?: string; html_url?: string };
    const latest = (data.tag_name || "").replace(/^v/i, "");
    if (!latest) return fallback;
    return {
      hasUpdate: compareSemver(latest, currentVersion) > 0,
      currentVersion,
      latestVersion: latest,
      releaseUrl: data.html_url || fallback.releaseUrl,
    };
  } catch {
    return fallback;
  }
}
