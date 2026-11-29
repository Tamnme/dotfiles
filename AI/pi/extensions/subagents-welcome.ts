import * as fs from "node:fs";
import * as path from "node:path";
import {
	getAgentDir,
	parseFrontmatter,
	type ExtensionAPI,
	type ExtensionContext,
} from "@earendil-works/pi-coding-agent";

const WIDGET_ID = "subagents-welcome";

const STAGES: Array<{ label: string; names: string[] }> = [
	{ label: "Gather", names: ["scout", "researcher"] },
	{ label: "Design", names: ["planner"] },
	{ label: "Build ", names: ["implementer", "writer"] },
	{ label: "Verify", names: ["spec-reviewer", "standards-reviewer"] },
];

interface AgentEntry {
	name: string;
	model?: string;
}

function loadUserAgents(): AgentEntry[] {
	const dir = path.join(getAgentDir(), "agents");
	if (!fs.existsSync(dir)) return [];

	const agents: AgentEntry[] = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (!entry.name.endsWith(".md") || (!entry.isFile() && !entry.isSymbolicLink())) continue;
		try {
			const content = fs.readFileSync(path.join(dir, entry.name), "utf-8");
			const { frontmatter } = parseFrontmatter<Record<string, string>>(content);
			if (frontmatter.name) {
				agents.push({ name: frontmatter.name, model: frontmatter.model });
			}
		} catch {
			// Skip unreadable agent files
		}
	}
	return agents;
}

function shortModel(model?: string): string {
	if (!model) return "default";
	const lastSegment = model.split("/").pop() ?? model;
	return lastSegment.replace(/^gemini-/, "").replace(/:medium$/, ":med");
}

function buildLines(ctx: ExtensionContext): string[] {
	const theme = ctx.ui.theme;
	const agents = loadUserAgents();
	if (agents.length === 0) return [];

	const byName = new Map(agents.map((a) => [a.name, a]));
	const seen = new Set<string>();

	const fmt = (a: AgentEntry) =>
		`${theme.bold(a.name)} ${theme.fg("dim", `(${shortModel(a.model)})`)}`;

	const lines: string[] = [
		`${theme.fg("accent", theme.bold("Subagents"))} ${theme.fg("dim", "(/subagents to toggle)")}`,
	];

	for (const stage of STAGES) {
		const matched = stage.names
			.map((n) => byName.get(n))
			.filter((a): a is AgentEntry => Boolean(a));
		if (matched.length === 0) continue;
		for (const a of matched) seen.add(a.name);
		lines.push(
			`  ${theme.fg("accent", stage.label)}  ${matched.map(fmt).join(theme.fg("dim", " · "))}`,
		);
	}

	const other = agents.filter((a) => !seen.has(a.name));
	if (other.length > 0) {
		lines.push(
			`  ${theme.fg("accent", "Other ")}  ${other.map(fmt).join(theme.fg("dim", " · "))}`,
		);
	}

	lines.push(
		`  ${theme.fg("muted", "Try   ")}  ${theme.fg("muted", '"Run researcher in parallel on X & Y, then writer"')}`,
	);
	lines.push(
		`          ${theme.fg("muted", '"Chain scout -> planner, then implementer + parallel reviewers"')}`,
	);

	return lines;
}

export default function (pi: ExtensionAPI) {
	let visible = false;

	const show = (ctx: ExtensionContext) => {
		if (!ctx.hasUI) return;
		const lines = buildLines(ctx);
		if (lines.length === 0) return;
		ctx.ui.setWidget(WIDGET_ID, lines);
		visible = true;
	};

	const hide = (ctx: ExtensionContext) => {
		if (!ctx.hasUI || !visible) return;
		ctx.ui.setWidget(WIDGET_ID, undefined);
		visible = false;
	};

	pi.on("session_start", (event, ctx) => {
		if (event.reason === "resume") return;
		show(ctx);
	});

	pi.on("before_agent_start", (_event, ctx) => {
		hide(ctx);
	});

	pi.on("session_shutdown", (_event, ctx) => {
		visible = false;
		if (ctx.hasUI) ctx.ui.setWidget(WIDGET_ID, undefined);
	});

	pi.registerCommand("subagents", {
		description: "Toggle subagents quick-reference widget",
		handler: async (_args, ctx) => {
			if (visible) hide(ctx);
			else show(ctx);
		},
	});
}
