// Thin TOS-clean OMP extension for Google's official Antigravity CLI:
// - `antigravity` provider: wraps unmodified `agy acp` as a UI client (`agy` keeps its own loop & tools)
// - `AskAntigravity` tool: delegates tasks to `agy -p` in headless mode
import * as piAi from "@oh-my-pi/pi-ai";
import type { AssistantMessageEventStream as EventStream } from "@oh-my-pi/pi-ai";
import type { ExtensionAPI, ExtensionCommandContext, ProviderModelConfig } from "@oh-my-pi/pi-coding-agent";
import { AcpRuntime, PROVIDER } from "./acp-client.ts";
import { registerAskAntigravityTool } from "./ask-tool.ts";

const { AssistantMessageEventStream } = piAi as unknown as {
	AssistantMessageEventStream: new () => EventStream;
};

const OMP_EFFORTS: Record<string, true> = {
	minimal: true,
	low: true,
	medium: true,
	high: true,
	xhigh: true,
	max: true,
};

function limitsFor(id: string): { contextWindow: number; maxTokens: number } {
	if (id.startsWith("gemini-")) return { contextWindow: 500_000, maxTokens: 64_000 };
	if (id.startsWith("claude-")) return { contextWindow: 200_000, maxTokens: 64_000 };
	return { contextWindow: 128_000, maxTokens: 32_000 };
}

function emit(pi: ExtensionAPI, ctx: ExtensionCommandContext, message: string): void {
	if (ctx.mode === "print") process.stdout.write(`${message}\n`);
	else if (ctx.hasUI) ctx.ui.notify(message, "info");
	else pi.sendMessage({ customType: "antigravity-bridge-doctor", content: message, display: true });
}

export default function ompAntigravityBridge(pi: ExtensionAPI): void {
	const runtime = new AcpRuntime();

	pi.registerProvider(PROVIDER, {
		baseUrl: "https://antigravity-acp.invalid/",
		apiKey: "agy-cli-managed-sign-in",
		api: "agy-acp",
		streamSimple(model, context, options) {
			const stream = new AssistantMessageEventStream();
			void runtime.stream(model, context, options ?? {}, stream);
			return stream;
		},
		async fetchDynamicModels(): Promise<ProviderModelConfig[]> {
			const discovered = await runtime.discoverModels();
			return discovered.map(m => {
				const { contextWindow, maxTokens } = limitsFor(m.id);
				const levels = m.efforts.filter(e => OMP_EFFORTS[e]);
				return {
					id: m.id,
					name: m.name,
					reasoning: levels.length > 0,
					input: ["text", "image"],
					cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
					contextWindow,
					maxTokens,
					...(levels.length > 0 ? { thinking: { minLevel: levels[0], maxLevel: levels[levels.length - 1] } } : {}),
				} as ProviderModelConfig;
			});
		},
	});

	registerAskAntigravityTool(pi);

	pi.on("cache_warming_decision", (_event, ctx) => {
		if (ctx.model?.provider === PROVIDER) return { action: "stop" };
	});

	pi.on("session_shutdown", async (_event, ctx) => {
		if (ctx.agent.kind !== "main") return;
		await runtime.closeAll();
	});

	pi.registerCommand("antigravity-bridge-doctor", {
		description: "Check Antigravity CLI sign-in, ACP capabilities, and discovered models (no generation)",
		handler: async (_args, ctx) => {
			try {
				const r = await runtime.doctor();
				const lines = [
					"omp-antigravity-bridge doctor: ok",
					`agy: ${r.agyPath}`,
					`ACP agent: ${r.agentName} ${r.agentVersion}`,
					`signed in: ${r.signedIn ? "yes" : "no"}`,
					...r.models.map(
						m => `model ${PROVIDER}/${m.id} — ${m.name}; efforts: ${m.efforts.length ? m.efforts.join(", ") : "none"}`,
					),
				];
				emit(pi, ctx, lines.join("\n"));
			} catch (err) {
				emit(pi, ctx, `omp-antigravity-bridge doctor: error\n${err instanceof Error ? err.message : String(err)}`);
			}
		},
	});
}
