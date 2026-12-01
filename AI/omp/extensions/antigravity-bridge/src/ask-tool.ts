// Headless `agy -p` delegation tool (`AskAntigravity`) usable from any OMP model.
import { Type, type Static } from "@sinclair/typebox";
import type { ExtensionAPI } from "@oh-my-pi/pi-coding-agent";
import { childEnv, resolveAgy, skipPermissionsEnabled } from "./env.ts";

const AskAntigravityParams = Type.Object({
	prompt: Type.String({ description: "Task or question to delegate to the official Antigravity CLI (`agy -p`)." }),
	model: Type.Optional(Type.String({ description: "Optional Antigravity model ID (e.g. gemini-4-neon-medium)." })),
	effort: Type.Optional(
		Type.Union([Type.Literal("low"), Type.Literal("medium"), Type.Literal("high"), Type.Literal("xhigh")], {
			description: "Optional reasoning effort tier.",
		}),
	),
	conversationId: Type.Optional(Type.String({ description: "Optional existing agy conversation ID to resume." })),
	timeoutSec: Type.Optional(Type.Number({ description: "Timeout in seconds (default 300).", minimum: 10, maximum: 1800 })),
});

type AskParams = Static<typeof AskAntigravityParams>;

export function registerAskAntigravityTool(pi: ExtensionAPI): void {
	pi.registerTool({
		name: "AskAntigravity",
		label: "AskAntigravity",
		description:
			"Delegate a self-contained task or question to Google's official Antigravity CLI (`agy -p`) in headless mode. Antigravity runs its own agent loop and native tools.",
		parameters: AskAntigravityParams,
		async execute(_toolCallId, params: AskParams, signal, _onUpdate, ctx) {
			const agyPath = resolveAgy();
			const args = [agyPath, "-p", params.prompt, "--output-format", "text", "--disable-slash-commands"];
			if (params.model) args.push("--model", params.model);
			if (params.effort) args.push("--effort", params.effort);
			if (params.conversationId) args.push("--conversation", params.conversationId);
			if (skipPermissionsEnabled()) args.push("--dangerously-skip-permissions");

			const proc = Bun.spawn(args, {
				cwd: ctx.cwd,
				env: childEnv(),
				stdin: "ignore",
				stdout: "pipe",
				stderr: "pipe",
				detached: true,
			});

			const kill = () => {
				try {
					process.kill(-proc.pid, "SIGKILL");
				} catch {}
			};

			const timeoutMs = (params.timeoutSec ?? 300) * 1000;
			const timer = setTimeout(kill, timeoutMs);
			signal?.addEventListener("abort", kill, { once: true });

			try {
				const [stdout, stderr, code] = await Promise.all([
					new Response(proc.stdout).text(),
					new Response(proc.stderr).text(),
					proc.exited,
				]);
				if (signal?.aborted) {
					return { content: [{ type: "text", text: "AskAntigravity aborted." }], details: { aborted: true } };
				}
				if (code !== 0) {
					const detail = stderr.trim() || stdout.trim() || `exit code ${code}`;
					throw new Error(`agy -p failed (${code}): ${detail.slice(-1500)}`);
				}
				return {
					content: [{ type: "text", text: stdout.trim() || "(no output)" }],
					details: { exitCode: code },
				};
			} finally {
				clearTimeout(timer);
				signal?.removeEventListener("abort", kill);
			}
		},
	});
}
