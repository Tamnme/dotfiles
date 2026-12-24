---
name: diagram-style
description: >
  Consistent visual styling, layout, and typography rules for architecture,
  network, sequence, and flow diagrams (draw.io / Mermaid) matching the
  docx-consulting-layout palette. Use whenever creating, editing, or reviewing
  technical diagrams for proposals, HLDs, LLDs, or architecture briefs.
---

# Diagram Style

Produce clean, publication-ready technical diagrams that match `docx-consulting-layout` when embedded in A4 Word deliverables or Markdown docs.

## Bundled assets

Read only what the target format needs:
- `assets/palette.json` — canonical colors, zone fills, borders, and fonts.
- `assets/drawio-base.xml` — starter draw.io canvas (grid 10, layers, default edge/node styling).
- `assets/mermaid-init.txt` — `%%{init: ...}%%` theme block for Mermaid diagrams.

## Core rules

1. **Palette discipline:** Use `assets/palette.json` exclusively. Primary components use `tint` fill (`#E8F0FE`) with `primary` stroke (`#1A73E8`). Neutral/external systems use `surface` (`#F8F9FA`) with `border` (`#DADCE0`). Reserve semantic colors (`ok`, `caution`, `risk`) for status, trust boundaries, or alerts—never for decoration.
2. **Typography:** `Arial` sans-serif for labels, `Consolas` monospace for CIDRs, ports, protocols, and IDs. Keep node titles 11–12 pt bold and subtitles 9–10 pt muted (`#5F6368`).
3. **Layout & flow:** Left-to-right (default) or top-to-bottom—never mix both in one diagram. Snap all nodes to a 10 px grid with >= 40 px whitespace between sibling boxes and >= 24 px padding inside containers/zones.
4. **Edges & routing:** Use orthogonal (`edgeStyle=orthogonalEdgeStyle`) rounded connectors. Avoid crossing lines; if a crossing is unavoidable, use line jumps. Label every non-obvious arrow with protocol/port or action (e.g., `HTTPS / 443`, `OIDC`).
5. **Hierarchy & density:** Group components into at most 2 levels of nested zones (e.g., Cloud / VPC -> Subnet or Trust Zone). Cap a single diagram at ~15–20 nodes; split into Overview + Detail diagrams if denser.
6. **Export readiness:** Keep aspect ratio near 16:9 or 4:3 for A4 insertion (target width ~1200 px at 2x PNG or SVG). Verify no text clipping or overlapping labels before finalizing.

## Workflow

1. Read `assets/palette.json`.
2. For draw.io (`mcp__drawio` or `.drawio` files): start from `assets/drawio-base.xml` and preserve its layer split (`Zones`, `Components`, `Edges`).
3. For Mermaid: prepend `assets/mermaid-init.txt` and map classes to the same palette hex codes.
4. Before finishing, check: alignment, arrow labels, zero overlaps, and readability at A4 print width.
