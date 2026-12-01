import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const ENV_ALLOW: Record<string, true> = {
	HOME: true,
	USER: true,
	LOGNAME: true,
	PATH: true,
	SHELL: true,
	TMPDIR: true,
	LANG: true,
	TZ: true,
	TERM: true,
	HTTP_PROXY: true,
	HTTPS_PROXY: true,
	NO_PROXY: true,
	ALL_PROXY: true,
	http_proxy: true,
	https_proxy: true,
	no_proxy: true,
	all_proxy: true,
	SSL_CERT_FILE: true,
	SSL_CERT_DIR: true,
	NODE_EXTRA_CA_CERTS: true,
	__CF_USER_TEXT_ENCODING: true,
};

/** Resolve official `agy` binary from AGY_BIN, PATH, or default installer path. */
export function resolveAgy(env: NodeJS.ProcessEnv = process.env): string {
	if (env.AGY_BIN) {
		if (!existsSync(env.AGY_BIN)) throw new Error(`AGY_BIN does not exist: ${env.AGY_BIN}`);
		return env.AGY_BIN;
	}
	const onPath = Bun.which("agy");
	if (onPath) return onPath;
	const fallback = join(homedir(), ".local", "bin", "agy");
	if (existsSync(fallback)) return fallback;
	throw new Error("Antigravity CLI (`agy`) not found on PATH or at ~/.local/bin/agy");
}

/**
 * Allowlisted environment for `agy` child processes.
 * Drops GEMINI_API_KEY, GOOGLE_*, and AGY_ADC_AUTH so `agy` always uses its own OS keyring sign-in.
 */
export function childEnv(env: NodeJS.ProcessEnv = process.env): Record<string, string> {
	const out: Record<string, string> = {};
	for (const [k, v] of Object.entries(env)) {
		if (v === undefined) continue;
		if (ENV_ALLOW[k] || k.startsWith("LC_") || k.startsWith("XDG_")) out[k] = v;
	}
	return out;
}

export function skipPermissionsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
	const raw = env.OMP_AGY_SKIP_PERMISSIONS?.trim().toLowerCase();
	return raw === "1" || raw === "true" || raw === "on";
}
