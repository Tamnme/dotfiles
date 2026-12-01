// Lists commits in EstebanForge/pi-extensions touching relevant pi-antigravity-bridge paths
// since the pinned `upstream.sha` in package.json.
import pkg from "../package.json" with { type: "json" };

interface GhCommit {
	sha: string;
	commit: {
		author?: { date?: string };
		message: string;
	};
}

const { repo, path: basePath, sha: baseSha, version } = pkg.upstream;
const watched = [`${basePath}/src/acp`, `${basePath}/src/ask-tool.ts`, `${basePath}/src/agy-version.ts`];
function apiHeaders(): Record<string, string> {
	const headers: Record<string, string> = {
		Accept: "application/vnd.github+json",
		"User-Agent": "omp-antigravity-bridge",
	};
	if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
	return headers;
}

async function fetchJson<T>(url: string): Promise<T> {
	const res = await fetch(url, { headers: apiHeaders() });
	if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}: ${await res.text()}`);
	return (await res.json()) as T;
}

const baseCommit = await fetchJson<GhCommit>(`https://api.github.com/repos/${repo}/commits/${baseSha}`);
const baseDate = baseCommit.commit.author?.date;
if (!baseDate) throw new Error(`Could not resolve commit date for ${baseSha}`);

console.log(`Pinned upstream: ${repo} @ ${baseSha.slice(0, 8)} (v${version}, ${baseDate.slice(0, 10)})`);

let totalNew = 0;
for (const filePath of watched) {
	const url = `https://api.github.com/repos/${repo}/commits?path=${encodeURIComponent(filePath)}&since=${encodeURIComponent(baseDate)}&per_page=30`;
	const commits = await fetchJson<GhCommit[]>(url);
	const newer = commits.filter(c => c.sha !== baseSha && (c.commit.author?.date ?? "") > baseDate);
	console.log(`\n${filePath}: ${newer.length} new commit(s)`);
	for (const c of newer) {
		const date = c.commit.author?.date?.slice(0, 10) ?? "unknown";
		const subject = c.commit.message.split("\n")[0];
		console.log(`  ${c.sha.slice(0, 8)}  ${date}  ${subject}`);
	}
	totalNew += newer.length;
}

if (totalNew === 0) {
	console.log("\nUp to date with pinned upstream baseline.");
}
