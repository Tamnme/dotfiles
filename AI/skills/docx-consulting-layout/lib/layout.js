"use strict";

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const {
  AlignmentType,
  BorderStyle,
  Document,
  ExternalHyperlink,
  Footer,
  HeadingLevel,
  HeightRule,
  HorizontalPositionAlign,
  HorizontalPositionRelativeFrom,
  ImageRun,
  LevelFormat,
  LineRuleType,
  Packer,
  PageNumber,
  Paragraph,
  PositionalTab,
  PositionalTabAlignment,
  PositionalTabLeader,
  PositionalTabRelativeTo,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableOfContents,
  TableRow,
  TextRun,
  TextWrappingType,
  VerticalAlign,
  VerticalPositionAlign,
  VerticalPositionRelativeFrom,
  WidthType,
} = require("docx");

// A4 portrait dimensions in DXA (1 inch = 1440 DXA)
const PAGE_WIDTH = 11906;
const PAGE_HEIGHT = 16838;
const MARGIN_LR = 1440; // 1.0 in
const MARGIN_TB = 960;  // 0.67 in
const FOOTER_MARGIN = 560;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_LR * 2; // 9026 DXA

const BULLET_REF = "consulting-bullets";
const NUMBER_REF = "consulting-numbers";

const DEFAULT_THEME = {
  primary: "1A73E8",
  primaryDark: "174EA6",
  accentBar: ["4285F4", "EA4335", "FBBC04", "34A853"], // 1 solid hex or 4 stacked segments
  spineColors: ["EA4335", "FBBC04", "34A853", "1A73E8"], // section-break vertical gradient
  ink: "202124",
  body: "3C4043",
  muted: "5F6368",
  surface: "F8F9FA",
  tint: "E8F0FE",
  codeBg: "F1F3F4",
  border: "DADCE0",
  status: {
    ga: { fill: "E6F4EA", text: "137333" },
    preview: { fill: "FEF7E0", text: "B06000" },
    risk: { fill: "FCE8E6", text: "C5221F" },
    info: { fill: "E8F0FE", text: "174EA6" },
  },
  fontSans: "Arial",
  fontMono: "Consolas",
  lang: "vi-VN",
  consultantName: "Cloud Architecture Advisory",
  monogram: "CA",
  clientName: "Client",
  footerTitle: "Architecture Advisory",
  logoPath: null,
  iconPath: null,
  coverGraphicPath: null,
  leftBarPath: null,
  dividerSpinePath: null,
  showCoverMotif: true,
};

function createTheme(overrides = {}) {
  const merged = {
    ...DEFAULT_THEME,
    ...overrides,
    status: {
      ...DEFAULT_THEME.status,
      ...(overrides.status || {}),
    },
  };
  if (overrides.primary && !overrides.accentBar) {
    merged.accentBar = [overrides.primary];
  }
  if (overrides.primary && !overrides.spineColors) {
    merged.spineColors = [overrides.primary, merged.primaryDark];
  }
  return merged;
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const NO_BORDERS = {
  top: NO_BORDER,
  bottom: NO_BORDER,
  left: NO_BORDER,
  right: NO_BORDER,
  insideHorizontal: NO_BORDER,
  insideVertical: NO_BORDER,
};

// --- Pure-Node PNG generator (zero external dependencies) ---
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, payload) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(payload.length, 0);
  const tag = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([tag, payload])), 0);
  return Buffer.concat([len, tag, payload, crc]);
}

function encodePng(width, height, channels, rawRows) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = channels === 4 ? 6 : 2; // RGBA or RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const off = y * (stride + 1);
    raw[off] = 0; // filter None
    rawRows(y, raw, off + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function hexToRgb(hex) {
  const clean = String(hex).replace(/^#/, "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function makeLeftBarPng(hexColors, width = 8, height = 1122) {
  const colors = (hexColors && hexColors.length ? hexColors : ["1A73E8"]).map(hexToRgb);
  return encodePng(width, height, 3, (y, buf, off) => {
    const idx = Math.min(Math.floor((colors.length * y) / height), colors.length - 1);
    const [r, g, b] = colors[idx];
    for (let x = 0; x < width; x++) {
      const p = off + x * 3;
      buf[p] = r;
      buf[p + 1] = g;
      buf[p + 2] = b;
    }
  });
}

function makeGradientSpinePng(hexStops, width = 6, height = 846) {
  const raw = hexStops && hexStops.length ? hexStops : ["1A73E8"];
  const stops = (raw.length === 1 ? [raw[0], raw[0]] : raw).map(hexToRgb);
  const segs = stops.length - 1;
  return encodePng(width, height, 3, (y, buf, off) => {
    const t = (segs * y) / Math.max(height - 1, 1);
    const i = Math.min(Math.floor(t), segs - 1);
    const frac = t - i;
    const c0 = stops[i];
    const c1 = stops[i + 1];
    const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
    const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
    const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
    for (let x = 0; x < width; x++) {
      const p = off + x * 3;
      buf[p] = r;
      buf[p + 1] = g;
      buf[p + 2] = b;
    }
  });
}

function makeCornerMotifPng(primaryHex, size = 360) {
  const [r, g, b] = hexToRgb(primaryHex);
  const rings = [
    [66, 3, 68],
    [105, 2, 52],
    [144, 5, 60],
    [184, 2, 55],
    [225, 6, 47],
    [267, 2, 48],
    [307, 4, 52],
    [349, 2, 40],
  ];
  return encodePng(size, size, 4, (y, buf, off) => {
    for (let x = 0; x < size; x++) {
      const dist = Math.hypot(size - 0.5 - x, size - 0.5 - y);
      let maxAlpha = 0;
      for (let i = 0; i < rings.length; i++) {
        const [rad, w, opacity] = rings[i];
        const cov = Math.max(0, Math.min(1, (w + 1) / 2 - Math.abs(dist - rad)));
        const a = Math.round(opacity * cov);
        if (a > maxAlpha) maxAlpha = a;
      }
      const p = off + x * 4;
      buf[p] = r;
      buf[p + 1] = g;
      buf[p + 2] = b;
      buf[p + 3] = maxAlpha;
    }
  });
}

function imgTypeFromPath(filePath) {
  const ext = path.extname(filePath).toLowerCase().replace(".", "");
  return ext === "jpeg" ? "jpg" : ext || "png";
}

const TINY_SPACING = { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT };

function trailingTinyParagraph() {
  return new Paragraph({
    spacing: TINY_SPACING,
    children: [new TextRun({ text: " ", size: 2 })],
  });
}

/**
 * Parse lightweight inline markdown (**bold** and `code`) into TextRun[].
 */
function parseInlineRuns(text, theme, baseOpts = {}) {
  if (Array.isArray(text)) return text;
  const str = String(text ?? "");
  const runs = [];
  const tokenRe = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIdx = 0;
  let match;

  while ((match = tokenRe.exec(str)) !== null) {
    if (match.index > lastIdx) {
      runs.push(
        new TextRun({
          text: str.slice(lastIdx, match.index),
          font: theme.fontSans,
          size: baseOpts.size ?? 22,
          color: baseOpts.color ?? theme.body,
          bold: baseOpts.bold ?? false,
          italics: baseOpts.italics ?? false,
        })
      );
    }
    const tok = match[0];
    if (tok.startsWith("**")) {
      runs.push(
        new TextRun({
          text: tok.slice(2, -2),
          font: theme.fontSans,
          size: baseOpts.size ?? 22,
          color: baseOpts.boldColor ?? theme.ink,
          bold: true,
          italics: baseOpts.italics ?? false,
        })
      );
    } else if (tok.startsWith("`")) {
      runs.push(
        new TextRun({
          text: tok.slice(1, -1),
          font: theme.fontMono,
          size: Math.max((baseOpts.size ?? 22) - 3, 16),
          color: theme.ink,
          shading: { type: ShadingType.CLEAR, fill: theme.codeBg, color: "auto" },
        })
      );
    }
    lastIdx = tokenRe.lastIndex;
  }

  if (lastIdx < str.length) {
    runs.push(
      new TextRun({
        text: str.slice(lastIdx),
        font: theme.fontSans,
        size: baseOpts.size ?? 22,
        color: baseOpts.color ?? theme.body,
        bold: baseOpts.bold ?? false,
        italics: baseOpts.italics ?? false,
      })
    );
  }

  return runs.length
    ? runs
    : [
        new TextRun({
          text: "",
          font: theme.fontSans,
          size: baseOpts.size ?? 22,
          color: baseOpts.color ?? theme.body,
        }),
      ];
}

function h1(text, theme = DEFAULT_THEME) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 140 },
    keepNext: true,
    children: [
      new TextRun({
        text,
        font: theme.fontSans,
        size: 32,
        bold: true,
        color: theme.primary,
      }),
    ],
  });
}

function h2(text, theme = DEFAULT_THEME) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120 },
    keepNext: true,
    children: [
      new TextRun({
        text,
        font: theme.fontSans,
        size: 30,
        bold: true,
        color: theme.primary,
      }),
    ],
  });
}

function h3(text, theme = DEFAULT_THEME) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 220, after: 80 },
    keepNext: true,
    children: [
      new TextRun({
        text,
        font: theme.fontSans,
        size: 24,
        bold: true,
        color: theme.primaryDark,
      }),
    ],
  });
}

function p(text, theme = DEFAULT_THEME, opts = {}) {
  return new Paragraph({
    alignment: opts.alignment,
    spacing: opts.spacing ?? { before: 0, after: 120, line: 276 },
    keepNext: opts.keepNext ?? false,
    children: parseInlineRuns(text, theme, opts),
  });
}

function bullet(leadBold, text, theme = DEFAULT_THEME, level = 0) {
  const children = [];
  if (leadBold) {
    children.push(
      new TextRun({
        text: leadBold.endsWith(":") || leadBold.endsWith(".") ? `${leadBold} ` : `${leadBold}: `,
        font: theme.fontSans,
        size: 22,
        bold: true,
        color: theme.ink,
      })
    );
  }
  children.push(...parseInlineRuns(text, theme, { size: 22, color: theme.body }));
  return new Paragraph({
    numbering: { reference: BULLET_REF, level },
    spacing: { before: 0, after: 80, line: 276 },
    children,
  });
}

function numbered(leadBold, text, theme = DEFAULT_THEME, level = 0) {
  const children = [];
  if (leadBold) {
    children.push(
      new TextRun({
        text: leadBold.endsWith(":") || leadBold.endsWith(".") ? `${leadBold} ` : `${leadBold}: `,
        font: theme.fontSans,
        size: 22,
        bold: true,
        color: theme.ink,
      })
    );
  }
  children.push(...parseInlineRuns(text, theme, { size: 22, color: theme.body }));
  return new Paragraph({
    numbering: { reference: NUMBER_REF, level },
    spacing: { before: 0, after: 80, line: 276 },
    children,
  });
}

function computeColWidths(totalWidth, ratios) {
  const sum = ratios.reduce((a, b) => a + b, 0);
  const widths = ratios.map((r) => Math.floor((totalWidth * r) / sum));
  widths[widths.length - 1] += totalWidth - widths.reduce((a, b) => a + b, 0);
  return widths;
}

function inferStatusStyle(cellValue, theme) {
  if (cellValue && typeof cellValue === "object" && cellValue.status) {
    return theme.status[cellValue.status] || theme.status.info;
  }
  const s = String(cellValue ?? "").toUpperCase();
  if (/\bGA\b|PASS|READY|ĐẠT|HOÀN THÀNH/.test(s)) return theme.status.ga;
  if (/PREVIEW|BETA|CẦN CHỐT|CAUTION|PARTIAL|OPEN/.test(s)) return theme.status.preview;
  if (/BLOCK|RISK|LEGACY|CẤM|KHÔNG HỖ TRỢ|DEPRECATED/.test(s)) return theme.status.risk;
  return null;
}

function dataTable({
  theme = DEFAULT_THEME,
  headers,
  rows,
  colRatios,
  statusCol = -1,
  tableWidth = CONTENT_WIDTH,
}) {
  const ratios = colRatios || headers.map(() => 1);
  const colWidths = computeColWidths(tableWidth, ratios);

  const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: theme.border };
  const tableBorders = {
    top: cellBorder,
    bottom: cellBorder,
    left: NO_BORDER,
    right: NO_BORDER,
    insideHorizontal: cellBorder,
    insideVertical: NO_BORDER,
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (hdr, i) =>
        new TableCell({
          width: { size: colWidths[i], type: WidthType.DXA },
          shading: { type: ShadingType.CLEAR, fill: theme.primary, color: "auto" },
          verticalAlign: VerticalAlign.CENTER,
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: [
            new Paragraph({
              spacing: { before: 0, after: 0 },
              children: [
                new TextRun({
                  text: String(hdr).toUpperCase(),
                  font: theme.fontSans,
                  size: 18,
                  bold: true,
                  color: "FFFFFF",
                }),
              ],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map((row, rIdx) => {
    const isAlt = rIdx % 2 === 1;
    return new TableRow({
      children: row.map((rawCell, cIdx) => {
        const isStatus = cIdx === statusCol;
        const statusStyle = isStatus ? inferStatusStyle(rawCell, theme) : null;
        const cellText =
          rawCell && typeof rawCell === "object" && "text" in rawCell ? rawCell.text : rawCell;
        const fill = statusStyle ? statusStyle.fill : isAlt ? theme.surface : "FFFFFF";
        const textColor = statusStyle ? statusStyle.text : cIdx === 0 ? theme.ink : theme.body;
        const isBold = isStatus || cIdx === 0;

        return new TableCell({
          width: { size: colWidths[cIdx], type: WidthType.DXA },
          shading: { type: ShadingType.CLEAR, fill, color: "auto" },
          verticalAlign: VerticalAlign.TOP,
          margins: { top: 90, bottom: 90, left: 120, right: 120 },
          children: [
            new Paragraph({
              alignment: isStatus ? AlignmentType.CENTER : AlignmentType.LEFT,
              spacing: { before: 0, after: 0, line: 240 },
              children: parseInlineRuns(String(cellText ?? ""), theme, {
                size: 19,
                color: textColor,
                bold: isBold,
              }),
            }),
          ],
        });
      }),
    });
  });

  return new Table({
    width: { size: tableWidth, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: tableBorders,
    rows: [headerRow, ...bodyRows],
  });
}

function docControlTable({
  theme = DEFAULT_THEME,
  version = "v1.0",
  date = "",
  consultant,
  scope = "",
  headers = ["PHIÊN BẢN", "NGÀY CẬP NHẬT", "ĐƠN VỊ TƯ VẤN", "PHẠM VI TÀI LIỆU"],
}) {
  return dataTable({
    theme,
    headers,
    rows: [[version, date, consultant || theme.consultantName, scope]],
    colRatios: [1.1, 1.5, 2.2, 4.2],
  });
}

function kpiStrip({ theme = DEFAULT_THEME, items }) {
  const n = items.length;
  const gutter = 160;
  const totalGutters = gutter * (n - 1);
  const cardWidth = Math.floor((CONTENT_WIDTH - totalGutters) / n);
  const colWidths = [];
  const cells = [];

  items.forEach((item, i) => {
    const w =
      i === n - 1
        ? CONTENT_WIDTH - totalGutters - cardWidth * (n - 1)
        : cardWidth;
    colWidths.push(w);
    cells.push(
      new TableCell({
        width: { size: w, type: WidthType.DXA },
        shading: { type: ShadingType.CLEAR, fill: theme.surface, color: "auto" },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 18, color: theme.primary },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
          left: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
          right: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
        },
        margins: { top: 140, bottom: 140, left: 140, right: 140 },
        children: [
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({
                text: String(item.value),
                font: theme.fontSans,
                size: 38,
                bold: true,
                color: theme.primary,
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 0, after: 40 },
            children: [
              new TextRun({
                text: String(item.label),
                font: theme.fontSans,
                size: 19,
                bold: true,
                color: theme.ink,
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 0, after: 0, line: 220 },
            children: [
              new TextRun({
                text: String(item.detail || ""),
                font: theme.fontSans,
                size: 17,
                color: theme.muted,
              }),
            ],
          }),
        ],
      })
    );
    if (i < n - 1) {
      colWidths.push(gutter);
      cells.push(
        new TableCell({
          width: { size: gutter, type: WidthType.DXA },
          borders: NO_BORDERS,
          children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: [] })],
        })
      );
    }
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [new TableRow({ children: cells })],
  });
}

function calloutBox({ theme = DEFAULT_THEME, label = "LƯU Ý", body, variant = "info" }) {
  const palette =
    variant === "warn"
      ? { fill: theme.status.preview.fill, accent: theme.status.preview.text }
      : variant === "danger"
      ? { fill: theme.status.risk.fill, accent: theme.status.risk.text }
      : variant === "success"
      ? { fill: theme.status.ga.fill, accent: theme.status.ga.text }
      : { fill: theme.tint, accent: theme.primary };

  const paragraphs = Array.isArray(body) ? body : [body];

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: [CONTENT_WIDTH],
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: palette.fill, color: "auto" },
            borders: {
              top: NO_BORDER,
              bottom: NO_BORDER,
              right: NO_BORDER,
              left: { style: BorderStyle.SINGLE, size: 24, color: palette.accent },
            },
            margins: { top: 120, bottom: 120, left: 180, right: 160 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 60 },
                children: [
                  new TextRun({
                    text: label.toUpperCase(),
                    font: theme.fontSans,
                    size: 18,
                    bold: true,
                    color: palette.accent,
                  }),
                ],
              }),
              ...paragraphs.map(
                (para, idx) =>
                  new Paragraph({
                    spacing: { before: 0, after: idx === paragraphs.length - 1 ? 0 : 80, line: 260 },
                    children: parseInlineRuns(para, theme, { size: 20, color: theme.body }),
                  })
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

function codeBlock({ theme = DEFAULT_THEME, language = "", code = "" }) {
  const lines = String(code).replace(/\r\n/g, "\n").split("\n");
  const children = [];
  if (language) {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: 60 },
        children: [
          new TextRun({
            text: language.toUpperCase(),
            font: theme.fontSans,
            size: 16,
            bold: true,
            color: theme.muted,
          }),
        ],
      })
    );
  }
  lines.forEach((ln, idx) => {
    children.push(
      new Paragraph({
        spacing: { before: 0, after: idx === lines.length - 1 ? 0 : 20, line: 220 },
        children: [
          new TextRun({
            text: ln === "" ? " " : ln,
            font: theme.fontMono,
            size: 18,
            color: theme.ink,
          }),
        ],
      })
    );
  });

  return new Table({
    width: { size: CONTENT_WIDTH, type: WidthType.DXA },
    columnWidths: [CONTENT_WIDTH],
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: CONTENT_WIDTH, type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: theme.codeBg, color: "auto" },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
              left: { style: BorderStyle.SINGLE, size: 16, color: theme.muted },
              right: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
            },
            margins: { top: 110, bottom: 110, left: 160, right: 140 },
            children,
          }),
        ],
      }),
    ],
  });
}

function figureBlock({
  theme = DEFAULT_THEME,
  imagePath,
  widthPx = 560,
  heightPx = 320,
  label = "Figure 1.",
  caption = "",
  source = "",
}) {
  const out = [];
  if (imagePath && fs.existsSync(imagePath)) {
    out.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 120, after: 80 },
        keepNext: true,
        children: [
          new ImageRun({
            data: fs.readFileSync(imagePath),
            type: imgTypeFromPath(imagePath),
            transformation: { width: widthPx, height: heightPx },
          }),
        ],
      })
    );
  }
  out.push(
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { before: 40, after: source ? 40 : 140 },
      children: [
        new TextRun({
          text: `${label} `,
          font: theme.fontSans,
          size: 19,
          bold: true,
          color: theme.ink,
        }),
        new TextRun({
          text: caption,
          font: theme.fontSans,
          size: 19,
          color: theme.body,
        }),
      ],
    })
  );
  if (source) {
    out.push(
      new Paragraph({
        spacing: { before: 0, after: 140 },
        children: [
          new TextRun({
            text: `Source: ${source}`,
            font: theme.fontSans,
            size: 16,
            italics: true,
            color: theme.muted,
          }),
        ],
      })
    );
  }
  return out;
}

function referencesList({ theme = DEFAULT_THEME, groups }) {
  return groups.map((g) => {
    const children = [
      new TextRun({
        text: `${g.category}: `,
        font: theme.fontSans,
        size: 19,
        bold: true,
        color: theme.ink,
      }),
    ];
    g.links.forEach((lk, idx) => {
      if (idx > 0) {
        children.push(
          new TextRun({
            text: " · ",
            font: theme.fontSans,
            size: 19,
            color: theme.muted,
          })
        );
      }
      children.push(
        new ExternalHyperlink({
          link: lk.url,
          children: [
            new TextRun({
              text: lk.label,
              font: theme.fontSans,
              size: 19,
              color: theme.primary,
              underline: {},
            }),
          ],
        })
      );
    });
    return new Paragraph({
      numbering: { reference: BULLET_REF, level: 0 },
      spacing: { before: 0, after: 70, line: 240 },
      children,
    });
  });
}

function tocBlock({ theme = DEFAULT_THEME, title = "Mục lục (Table of Contents)" }) {
  return [
    new Paragraph({
      spacing: { before: 120, after: 120 },
      children: [
        new TextRun({
          text: title,
          font: theme.fontSans,
          size: 26,
          bold: true,
          color: theme.ink,
        }),
      ],
    }),
    new TableOfContents(title, {
      hyperlink: true,
      headingStyleRange: "1-3",
    }),
  ];
}

function spacer(after = 120) {
  return new Paragraph({ spacing: { before: 0, after }, children: [] });
}

function makeFooter(theme, footerTitle) {
  return new Footer({
    children: [
      new Paragraph({
        spacing: { before: 80, after: 0 },
        border: {
          top: { style: BorderStyle.SINGLE, size: 4, color: theme.border },
        },
        children: [
          new TextRun({
            text: footerTitle || theme.footerTitle,
            font: theme.fontSans,
            size: 16,
            color: theme.muted,
          }),
          new TextRun({
            children: [
              new PositionalTab({
                alignment: PositionalTabAlignment.RIGHT,
                relativeTo: PositionalTabRelativeTo.MARGIN,
                leader: PositionalTabLeader.NONE,
              }),
            ],
          }),
          new TextRun({
            children: [PageNumber.CURRENT],
            font: theme.fontSans,
            size: 16,
            bold: true,
            color: theme.primary,
          }),
          new TextRun({
            text: " / ",
            font: theme.fontSans,
            size: 16,
            color: theme.muted,
          }),
          new TextRun({
            children: [PageNumber.TOTAL_PAGES],
            font: theme.fontSans,
            size: 16,
            color: theme.muted,
          }),
        ],
      }),
    ],
  });
}

function buildFullBleedSection(children) {
  return {
    properties: {
      type: SectionType.NEXT_PAGE,
      page: {
        size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
        margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 },
      },
      titlePage: true,
    },
    children,
  };
}

/**
 * Editorial full-bleed Cover Page:
 * - Far-left vertical accent bar (floating behindDocument, full A4 height)
 * - Optional bottom-right geometric corner motif (or custom coverGraphicPath)
 * - Height-free 1x1 fixed table + 1pt trailing paragraph (never spills onto page 2)
 */
function buildCoverSection({
  theme = DEFAULT_THEME,
  eyebrow = "ARCHITECTURE ADVISORY",
  title,
  subtitle = "",
  preparedFor,
  metaLines = [],
}) {
  const leftBarData =
    theme.leftBarPath && fs.existsSync(theme.leftBarPath)
      ? fs.readFileSync(theme.leftBarPath)
      : makeLeftBarPng(theme.accentBar);
  const leftBarType =
    theme.leftBarPath && fs.existsSync(theme.leftBarPath)
      ? imgTypeFromPath(theme.leftBarPath)
      : "png";

  const artworkChildren = [
    new TextRun({ text: " ", size: 2 }),
    new ImageRun({
      data: leftBarData,
      type: leftBarType,
      transformation: { width: 8, height: 1122 },
      floating: {
        behindDocument: true,
        allowOverlap: true,
        wrap: { type: TextWrappingType.NONE },
        horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 },
        verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 },
      },
    }),
  ];

  if (theme.coverGraphicPath && fs.existsSync(theme.coverGraphicPath)) {
    artworkChildren.push(
      new ImageRun({
        data: fs.readFileSync(theme.coverGraphicPath),
        type: imgTypeFromPath(theme.coverGraphicPath),
        transformation: { width: 340, height: 340 },
        floating: {
          behindDocument: true,
          allowOverlap: true,
          wrap: { type: TextWrappingType.NONE },
          horizontalPosition: {
            relative: HorizontalPositionRelativeFrom.PAGE,
            align: HorizontalPositionAlign.RIGHT,
          },
          verticalPosition: {
            relative: VerticalPositionRelativeFrom.PAGE,
            align: VerticalPositionAlign.BOTTOM,
          },
        },
      })
    );
  } else if (theme.showCoverMotif !== false) {
    artworkChildren.push(
      new ImageRun({
        data: makeCornerMotifPng(theme.primary),
        type: "png",
        transformation: { width: 340, height: 340 },
        floating: {
          behindDocument: true,
          allowOverlap: true,
          wrap: { type: TextWrappingType.NONE },
          horizontalPosition: {
            relative: HorizontalPositionRelativeFrom.PAGE,
            align: HorizontalPositionAlign.RIGHT,
          },
          verticalPosition: {
            relative: VerticalPositionRelativeFrom.PAGE,
            align: VerticalPositionAlign.BOTTOM,
          },
        },
      })
    );
  }

  const artworkParagraph = new Paragraph({
    spacing: TINY_SPACING,
    children: artworkChildren,
  });

  const innerParagraphs = [];
  if (theme.logoPath && fs.existsSync(theme.logoPath)) {
    innerParagraphs.push(
      new Paragraph({
        spacing: { before: 880, after: 0 },
        children: [
          new ImageRun({
            data: fs.readFileSync(theme.logoPath),
            type: imgTypeFromPath(theme.logoPath),
            transformation: { width: 160, height: 44 },
          }),
        ],
      })
    );
  } else {
    innerParagraphs.push(
      new Paragraph({
        spacing: { before: 880, after: 0 },
        children: [
          new TextRun({
            text: theme.consultantName.toUpperCase(),
            font: theme.fontSans,
            size: 26,
            bold: true,
            color: theme.primary,
          }),
        ],
      })
    );
  }

  // Short horizontal accent tick above eyebrow
  innerParagraphs.push(
    new Paragraph({
      spacing: { before: 2600, after: 0 },
      indent: { right: 9200 },
      border: { bottom: { style: BorderStyle.SINGLE, color: theme.primary, size: 12 } },
      children: [new TextRun({ text: " ", size: 2 })],
    }),
    new Paragraph({
      spacing: { before: 260, after: 0 },
      children: [
        new TextRun({
          text: eyebrow.toUpperCase(),
          font: theme.fontSans,
          size: 26,
          bold: true,
          color: theme.primary,
        }),
      ],
    }),
    new Paragraph({
      spacing: { before: 280, after: 0, line: 235 },
      children: [
        new TextRun({
          text: title,
          font: theme.fontSans,
          size: 56, // 28pt
          bold: true,
          color: theme.ink,
        }),
      ],
    })
  );

  if (subtitle) {
    innerParagraphs.push(
      new Paragraph({
        spacing: { before: 220, after: 0, line: 280 },
        children: [
          new TextRun({
            text: subtitle,
            font: theme.fontSans,
            size: 23,
            color: theme.muted,
          }),
        ],
      })
    );
  }

  innerParagraphs.push(
    new Paragraph({
      spacing: { before: 1200, after: 80 },
      children: [
        new TextRun({
          text: "Prepared for: ",
          font: theme.fontSans,
          size: 21,
          color: theme.muted,
        }),
        new TextRun({
          text: preparedFor || theme.clientName,
          font: theme.fontSans,
          size: 21,
          bold: true,
          color: theme.body,
        }),
      ],
    })
  );

  metaLines.forEach((line) => {
    innerParagraphs.push(
      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({
            text: line,
            font: theme.fontSans,
            size: 19,
            color: theme.muted,
          }),
        ],
      })
    );
  });

  const coverTable = new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [PAGE_WIDTH],
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            width: { size: PAGE_WIDTH, type: WidthType.DXA },
            borders: NO_BORDERS,
            margins: { top: 0, bottom: 0, left: 1020, right: 1020 },
            children: innerParagraphs,
          }),
        ],
      }),
    ],
  });

  return buildFullBleedSection([artworkParagraph, coverTable, trailingTinyParagraph()]);
}

/**
 * Editorial full-bleed Section Break (Chapter Divider):
 * - Pure-white 50/50 vertical split (5893 | 120 | 5893 DXA)
 * - Top-left icon or monogram, razor-thin vertical gradient center spine
 * - Bottom-weighted right column (regular-weight 76pt number, 26pt bold title, muted summary)
 * - 16200 DXA min-height row + 1pt trailing paragraph (fits strictly on 1 page)
 */
function buildChapterDividerSection({
  theme = DEFAULT_THEME,
  number = "01",
  title = "",
  summary = "",
}) {
  const leftW = 5893;
  const spineW = 120;
  const rightW = PAGE_WIDTH - leftW - spineW;

  const spineData =
    theme.dividerSpinePath && fs.existsSync(theme.dividerSpinePath)
      ? fs.readFileSync(theme.dividerSpinePath)
      : makeGradientSpinePng(theme.spineColors);
  const spineType =
    theme.dividerSpinePath && fs.existsSync(theme.dividerSpinePath)
      ? imgTypeFromPath(theme.dividerSpinePath)
      : "png";

  const leftChildren =
    theme.iconPath && fs.existsSync(theme.iconPath)
      ? [
          new Paragraph({
            spacing: { before: 840, after: 0 },
            children: [
              new ImageRun({
                data: fs.readFileSync(theme.iconPath),
                type: imgTypeFromPath(theme.iconPath),
                transformation: { width: 44, height: 36 },
              }),
            ],
          }),
        ]
      : [
          new Paragraph({
            spacing: { before: 840, after: 0 },
            children: [
              new TextRun({
                text: theme.monogram || "CA",
                font: theme.fontSans,
                size: 32,
                bold: true,
                color: theme.primary,
              }),
            ],
          }),
        ];

  const dividerTable = new Table({
    width: { size: PAGE_WIDTH, type: WidthType.DXA },
    columnWidths: [leftW, spineW, rightW],
    layout: TableLayoutType.FIXED,
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        cantSplit: true,
        height: { value: 16200, rule: HeightRule.ATLEAST },
        children: [
          new TableCell({
            width: { size: leftW, type: WidthType.DXA },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 0, bottom: 0, left: 840, right: 240 },
            children: leftChildren,
          }),
          new TableCell({
            width: { size: spineW, type: WidthType.DXA },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.TOP,
            margins: { top: 0, bottom: 0, left: 0, right: 0 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  new ImageRun({
                    data: spineData,
                    type: spineType,
                    transformation: { width: 5, height: 846 },
                  }),
                ],
              }),
            ],
          }),
          new TableCell({
            width: { size: rightW, type: WidthType.DXA },
            borders: NO_BORDERS,
            verticalAlign: VerticalAlign.BOTTOM,
            margins: { top: 0, bottom: 0, left: 400, right: 840 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 200, line: 228 },
                children: [
                  new TextRun({
                    text: String(number),
                    font: theme.fontSans,
                    size: 152, // 76pt regular weight
                    bold: false,
                    color: theme.primary,
                  }),
                ],
              }),
              new Paragraph({
                heading: HeadingLevel.HEADING_1,
                spacing: { before: 0, after: 0, line: 259 },
                children: [
                  new TextRun({
                    text: title,
                    font: theme.fontSans,
                    size: 52, // 26pt bold
                    bold: true,
                    color: theme.ink,
                  }),
                ],
              }),
              new Paragraph({
                spacing: { before: 240, after: 4130, line: 324 },
                children: [
                  new TextRun({
                    text: summary,
                    font: theme.fontSans,
                    size: 21, // 10.5pt
                    color: theme.muted,
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return buildFullBleedSection([dividerTable, trailingTinyParagraph()]);
}

function buildContentSection({ theme = DEFAULT_THEME, children, footerTitle }) {
  return {
    properties: {
      type: SectionType.NEXT_PAGE,
      page: {
        size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
        margin: {
          top: MARGIN_TB,
          bottom: MARGIN_TB,
          left: MARGIN_LR,
          right: MARGIN_LR,
          header: 0,
          footer: FOOTER_MARGIN,
        },
      },
    },
    footers: {
      default: makeFooter(theme, footerTitle),
    },
    children,
  };
}

function createDocument({ theme = DEFAULT_THEME, sections }) {
  return new Document({
    features: { updateFields: true },
    styles: {
      default: {
        document: {
          run: {
            font: theme.fontSans,
            size: 22,
            color: theme.body,
            language: { value: theme.lang || "vi-VN" },
          },
          paragraph: { spacing: { after: 120, line: 276 } },
        },
        heading1: {
          run: { font: theme.fontSans, size: 32, bold: true, color: theme.primary },
          paragraph: { spacing: { before: 320, after: 140 }, keepNext: true },
        },
        heading2: {
          run: { font: theme.fontSans, size: 30, bold: true, color: theme.primary },
          paragraph: { spacing: { before: 280, after: 120 }, keepNext: true },
        },
        heading3: {
          run: { font: theme.fontSans, size: 24, bold: true, color: theme.primaryDark },
          paragraph: { spacing: { before: 220, after: 80 }, keepNext: true },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: BULLET_REF,
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "\u2022",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 420, hanging: 240 } } },
            },
            {
              level: 1,
              format: LevelFormat.BULLET,
              text: "\u25E6",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 780, hanging: 240 } } },
            },
          ],
        },
        {
          reference: NUMBER_REF,
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: "%1.",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 420, hanging: 240 } } },
            },
            {
              level: 1,
              format: LevelFormat.LOWER_LETTER,
              text: "%2.",
              alignment: AlignmentType.LEFT,
              style: { paragraph: { indent: { left: 780, hanging: 240 } } },
            },
          ],
        },
      ],
    },
    sections,
  });
}

async function saveDocx(doc, outputPath) {
  const buf = await Packer.toBuffer(doc);
  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  fs.writeFileSync(outputPath, buf);
  return outputPath;
}

module.exports = {
  PAGE_WIDTH,
  PAGE_HEIGHT,
  CONTENT_WIDTH,
  DEFAULT_THEME,
  createTheme,
  h1,
  h2,
  h3,
  p,
  bullet,
  numbered,
  spacer,
  dataTable,
  docControlTable,
  kpiStrip,
  calloutBox,
  codeBlock,
  figureBlock,
  referencesList,
  tocBlock,
  buildCoverSection,
  buildChapterDividerSection,
  buildContentSection,
  createDocument,
  saveDocx,
};
