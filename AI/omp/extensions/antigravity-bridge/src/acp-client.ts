// Thin ACP v1 client wrapping Google's unmodified `agy acp` server.
// `agy` runs its own native agent loop, tools, and conversation state; OMP acts purely as a UI wrapper.
import {
	client,
	ndJsonStream,
	PROTOCOL_VERSION,
	type InitializeResponse,
	type RequestPermissionRequest,
	type RequestPermissionResponse,
	type SessionConfigOption,
	type SessionNotification,
} from "@agentclientprotocol/sdk";
import type {
	AssistantMessage,
	AssistantMessageEventStream,
	Context,
	ImageContent,
	Model,
	SimpleStreamOptions,
	TextContent,
	Usage,
} from "@oh-my-pi/pi-ai";
import { childEnv, resolveAgy, skipPermissionsEnabled } from "./env.ts";

export const PROVIDER = "antigravity";

export interface DiscoveredModel {
	id: string;
	name: string;
	efforts: string[];
	defaultEffort?: string;
}

export interface DoctorReport {
	agyPath: string;
	agentName: string;
	agentVersion: string;
	signedIn: boolean;
	models: DiscoveredModel[];
}

interface PromptUsage {
	inputTokens?: number;
	outputTokens?: number;
	cachedReadTokens?: number;
	cachedWriteTokens?: number;
	thoughtTokens?: number;
}

function deadline<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
	const { promise: timeout, reject } = Promise.withResolvers<never>();
	const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
	return Promise.race([
		promise.finally(() => clearTimeout(timer)),
		timeout,
	]);
}

function selectOption(options: SessionConfigOption[] | null | undefined, category: string) {
	const opt = options?.find(o => o.type === "select" && o.category === category);
	if (!opt || opt.type !== "select") return undefined;
	const values: Array<{ value: string; name: string }> = [];
	for (const entry of opt.options) {
		if ("options" in entry) {
			for (const item of entry.options) values.push({ value: item.value, name: item.name });
		} else {
			values.push({ value: entry.value, name: entry.name });
		}
	}
	return { id: opt.id, current: opt.currentValue, values };
}

function readPromptUsage(res: unknown): PromptUsage | undefined {
	if (!res || typeof res !== "object" || !("usage" in res)) return undefined;
	const u = res.usage;
	if (!u || typeof u !== "object") return undefined;
	return u as PromptUsage;
}

function toUsage(u: PromptUsage | undefined): Usage {
	const input = u?.inputTokens ?? 0;
	const output = (u?.outputTokens ?? 0) + (u?.thoughtTokens ?? 0);
	const cacheRead = u?.cachedReadTokens ?? 0;
	const cacheWrite = u?.cachedWriteTokens ?? 0;
	return {
		input,
		output,
		cacheRead,
		cacheWrite,
		totalTokens: input + output + cacheRead + cacheWrite,
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
	};
}

function pickAllowOption(req: RequestPermissionRequest): RequestPermissionResponse {
	const allow = req.options.find(o => o.kind === "allow_once" || o.kind === "allow_always");
	if (allow) return { outcome: { outcome: "selected", optionId: allow.optionId } };
	return { outcome: { outcome: "cancelled" } };
}

function pickRejectOption(req: RequestPermissionRequest): RequestPermissionResponse {
	const reject = req.options.find(o => o.kind === "reject_once" || o.kind === "reject_always");
	if (reject) return { outcome: { outcome: "selected", optionId: reject.optionId } };
	return { outcome: { outcome: "cancelled" } };
}

function extractLatestUserBlocks(context: Context): Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }> {
	const messages = context.messages;
	for (let i = messages.length - 1; i >= 0; i--) {
		const msg = messages[i];
		if (msg.role !== "user") continue;
		if (typeof msg.content === "string") {
			return [{ type: "text", text: msg.content }];
		}
		const blocks: Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }> = [];
		for (const part of msg.content as readonly (TextContent | ImageContent)[]) {
			if (part.type === "text") blocks.push({ type: "text", text: part.text });
			else if (part.type === "image") blocks.push({ type: "image", data: part.data, mimeType: part.mimeType });
		}
		if (blocks.length > 0) return blocks;
	}
	return [{ type: "text", text: "Continue." }];
}

class AcpProcess {
	readonly agyPath: string;
	readonly init: InitializeResponse;
	readonly #proc: Bun.Subprocess<"pipe", "pipe", "pipe">;
	readonly #conn: ReturnType<ReturnType<typeof client>["connect"]>;
	#onUpdate?: (params: SessionNotification) => void;
	#closed = false;

	private constructor(
		agyPath: string,
		proc: Bun.Subprocess<"pipe", "pipe", "pipe">,
		conn: ReturnType<ReturnType<typeof client>["connect"]>,
		init: InitializeResponse,
	) {
		this.agyPath = agyPath;
		this.#proc = proc;
		this.#conn = conn;
		this.init = init;
	}

	static async start(cwd: string, skipPermissions: boolean): Promise<AcpProcess> {
		const agyPath = resolveAgy();
		const args = [agyPath, "acp", "--process-per-session"];
		if (skipPermissions) args.push("--dangerously-skip-permissions");

		const proc = Bun.spawn(args, {
			cwd,
			env: childEnv(),
			stdin: "pipe",
			stdout: "pipe",
			stderr: "pipe",
			detached: true,
		});

		let stderr = "";
		void (async () => {
			const dec = new TextDecoder();
			for await (const chunk of proc.stderr) {
				stderr = (stderr + dec.decode(chunk, { stream: true })).slice(-8000);
			}
		})();

		const stdin = new WritableStream<Uint8Array>({
			write(chunk) {
				proc.stdin.write(chunk);
				proc.stdin.flush();
			},
			close() {
				proc.stdin.end();
			},
		});

		let instance: AcpProcess | undefined;
		const app = client({ name: "omp-antigravity-bridge" })
			.onNotification("session/update", ({ params }) => {
				if (instance) instance.#onUpdate?.(params);
			})
			.onRequest("session/request_permission", async ({ params }) => {
				return skipPermissions ? pickAllowOption(params) : pickRejectOption(params);
			});

		const conn = app.connect(ndJsonStream(stdin, proc.stdout, { maxMessageBytes: 64 * 1024 * 1024 }));
		try {
			const initReq = conn.agent.request("initialize", {
				protocolVersion: PROTOCOL_VERSION,
				clientCapabilities: { fs: { readTextFile: false, writeTextFile: false }, terminal: false },
				clientInfo: { name: "omp-antigravity-bridge", title: "OMP Antigravity Bridge", version: "0.1.0" },
			});
			const exited = proc.exited.then(code => {
				throw new Error(`agy acp exited during startup (code ${code}): ${stderr.slice(-500)}`);
			});
			const init = await deadline(Promise.race([initReq, exited]), 30_000, "agy acp initialize");
			instance = new AcpProcess(agyPath, proc, conn, init);
			return instance;
		} catch (err) {
			try {
				process.kill(-proc.pid, "SIGKILL");
			} catch {}
			conn.close();
			throw err;
		}
	}

	setUpdateHandler(fn: ((params: SessionNotification) => void) | undefined): void {
		this.#onUpdate = fn;
	}

	async newSession(cwd: string) {
		return deadline(
			this.#conn.agent.request("session/new", { cwd, mcpServers: [] }),
			60_000,
			"session/new",
		);
	}

	async setConfig(sessionId: string, configId: string, value: string) {
		return deadline(
			this.#conn.agent.request("session/set_config_option", { sessionId, configId, value }),
			30_000,
			`set_config_option(${configId})`,
		);
	}

	async prompt(sessionId: string, prompt: Array<{ type: "text"; text: string } | { type: "image"; data: string; mimeType: string }>) {
		return this.#conn.agent.request("session/prompt", { sessionId, prompt });
	}

	cancel(sessionId: string): void {
		void this.#conn.agent.notify("session/cancel", { sessionId });
	}

	async close(): Promise<void> {
		if (this.#closed) return;
		this.#closed = true;
		this.#onUpdate = undefined;
		try {
			this.#conn.close();
		} catch {}
		try {
			process.kill(-this.#proc.pid, "SIGTERM");
		} catch {}
		await Promise.race([this.#proc.exited, Bun.sleep(1000)]);
		try {
			process.kill(-this.#proc.pid, "SIGKILL");
		} catch {}
	}
}

interface LiveSession {
	proc: AcpProcess;
	acpSessionId: string;
	modelId: string;
	effort?: string;
	cwd: string;
	configOptions?: SessionConfigOption[] | null;
}

export class AcpRuntime {
	readonly #sessions = new Map<string, LiveSession>();

	async discoverModels(cwd = process.cwd()): Promise<DiscoveredModel[]> {
		const report = await this.doctor(cwd);
		return report.models;
	}

	async doctor(cwd = process.cwd()): Promise<DoctorReport> {
		const proc = await AcpProcess.start(cwd, false);
		try {
			const created = await proc.newSession(cwd);
			const modelOpt = selectOption(created.configOptions, "model");
			const effortOpt = selectOption(created.configOptions, "thought_level");
			const models: DiscoveredModel[] = (modelOpt?.values ?? []).map(v => ({
				id: v.value,
				name: v.name,
				efforts: effortOpt?.values.map(e => e.value) ?? [],
				defaultEffort: effortOpt?.current,
			}));
			return {
				agyPath: proc.agyPath,
				agentName: proc.init.agentInfo?.name ?? "Antigravity ACP",
				agentVersion: proc.init.agentInfo?.version ?? "unknown",
				signedIn: true,
				models,
			};
		} finally {
			await proc.close();
		}
	}

	async stream(
		model: Model,
		context: Context,
		options: SimpleStreamOptions,
		out: AssistantMessageEventStream,
	): Promise<void> {
		const key = options.sessionId ?? `oneshot-${crypto.randomUUID()}`;
		const cwd = process.cwd();
		const skipPerms = skipPermissionsEnabled();
		const effort = options.reasoning;

		const partial: AssistantMessage = {
			role: "assistant",
			content: [],
			api: model.api,
			provider: model.provider,
			model: model.id,
			usage: toUsage(undefined),
			stopReason: "stop",
			timestamp: Date.now(),
		};

		let textIdx = -1;
		let thinkingIdx = -1;

		const pushThinking = (delta: string) => {
			if (!delta) return;
			if (thinkingIdx === -1) {
				thinkingIdx = partial.content.length;
				partial.content.push({ type: "thinking", thinking: "" });
				out.push({ type: "thinking_start", contentIndex: thinkingIdx, partial });
			}
			const block = partial.content[thinkingIdx];
			if (block.type === "thinking") block.thinking += delta;
			out.push({ type: "thinking_delta", contentIndex: thinkingIdx, delta, partial });
		};

		const pushText = (delta: string) => {
			if (!delta) return;
			if (textIdx === -1) {
				textIdx = partial.content.length;
				partial.content.push({ type: "text", text: "" });
				out.push({ type: "text_start", contentIndex: textIdx, partial });
			}
			const block = partial.content[textIdx];
			if (block.type === "text") block.text += delta;
			out.push({ type: "text_delta", contentIndex: textIdx, delta, partial });
		};

		out.push({ type: "start", partial });

		let live = this.#sessions.get(key);
		const isOneShot = !options.sessionId;
		try {
			if (!live || live.cwd !== cwd) {
				if (live) await live.proc.close();
				const proc = await AcpProcess.start(cwd, skipPerms);
				const created = await proc.newSession(cwd);
				let cfg = created.configOptions;
				const modelOpt = selectOption(cfg, "model");
				if (modelOpt && modelOpt.current !== model.id) {
					cfg = (await proc.setConfig(created.sessionId, modelOpt.id, model.id)).configOptions;
				}
				const effortOpt = selectOption(cfg, "thought_level");
				if (effort && effortOpt && effortOpt.values.some(v => v.value === effort) && effortOpt.current !== effort) {
					cfg = (await proc.setConfig(created.sessionId, effortOpt.id, effort)).configOptions;
				}
				live = { proc, acpSessionId: created.sessionId, modelId: model.id, effort, cwd, configOptions: cfg };
				if (!isOneShot) this.#sessions.set(key, live);
			} else if (live.modelId !== model.id || live.effort !== effort) {
				let cfg = live.configOptions;
				const modelOpt = selectOption(cfg, "model");
				if (live.modelId !== model.id && modelOpt) {
					cfg = (await live.proc.setConfig(live.acpSessionId, modelOpt.id, model.id)).configOptions;
					live.modelId = model.id;
				}
				const effortOpt = selectOption(cfg, "thought_level");
				if (effort && live.effort !== effort && effortOpt && effortOpt.values.some(v => v.value === effort)) {
					cfg = (await live.proc.setConfig(live.acpSessionId, effortOpt.id, effort)).configOptions;
					live.effort = effort;
				}
				live.configOptions = cfg;
			}

			const session = live;
			const onAbort = () => session.proc.cancel(session.acpSessionId);
			options.signal?.addEventListener("abort", onAbort, { once: true });

			session.proc.setUpdateHandler(note => {
				if (note.sessionId !== session.acpSessionId) return;
				const u = note.update;
				switch (u.sessionUpdate) {
					case "agent_message_chunk":
						if (u.content.type === "text") pushText(u.content.text);
						break;
					case "agent_thought_chunk":
						if (u.content.type === "text") pushThinking(u.content.text);
						break;
					case "tool_call":
						pushThinking(`\n[agy tool: ${u.title ?? u.toolCallId}]\n`);
						break;
					case "tool_call_update":
						if (u.status === "failed") pushThinking(`[agy tool failed: ${u.title ?? u.toolCallId}]\n`);
						break;
				}
			});

			try {
				const blocks = extractLatestUserBlocks(context);
				const res: unknown = await session.proc.prompt(session.acpSessionId, blocks);
				partial.usage = toUsage(readPromptUsage(res));
				const stop = res && typeof res === "object" && "stopReason" in res ? res.stopReason : undefined;
				partial.stopReason = stop === "cancelled" ? "aborted" : stop === "max_tokens" ? "length" : "stop";
			} finally {
				options.signal?.removeEventListener("abort", onAbort);
				session.proc.setUpdateHandler(undefined);
				if (isOneShot) await session.proc.close();
			}

			if (thinkingIdx !== -1) {
				const block = partial.content[thinkingIdx];
				out.push({ type: "thinking_end", contentIndex: thinkingIdx, content: block.type === "thinking" ? block.thinking : "", partial });
			}
			if (textIdx !== -1) {
				const block = partial.content[textIdx];
				out.push({ type: "text_end", contentIndex: textIdx, content: block.type === "text" ? block.text : "", partial });
			}
			if (partial.stopReason === "aborted") {
				out.push({ type: "error", reason: "aborted", error: partial });
			} else {
				out.push({ type: "done", reason: partial.stopReason === "length" ? "length" : "stop", message: partial });
			}
		} catch (err) {
			if (live) {
				this.#sessions.delete(key);
				await live.proc.close();
			}
			partial.stopReason = options.signal?.aborted ? "aborted" : "error";
			partial.errorMessage = err instanceof Error ? err.message : String(err);
			out.push({ type: "error", reason: partial.stopReason === "aborted" ? "aborted" : "error", error: partial });
		} finally {
			out.end();
		}
	}

	async closeAll(): Promise<void> {
		const entries = [...this.#sessions.values()];
		this.#sessions.clear();
		await Promise.allSettled(entries.map(s => s.proc.close()));
	}
}
