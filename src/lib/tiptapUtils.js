export function slugify(input = "") {
  return String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function isValidSlug(slug = "") {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

const ARTICLE_LINK_PROTOCOLS = new Set([
  "http:",
  "https:",
  "ftp:",
  "ftps:",
  "mailto:",
  "tel:",
  "callto:",
  "sms:",
  "cid:",
  "xmpp:",
]);

export function sanitizeArticleUrl(value, { image = false } = {}) {
  if (typeof value !== "string" || !value.trim()) return "";

  const href = value.trim();
  try {
    const parsed = new URL(href, "https://field-notes.invalid/");
    const allowed = image
      ? parsed.protocol === "http:" || parsed.protocol === "https:"
      : ARTICLE_LINK_PROTOCOLS.has(parsed.protocol);
    return allowed ? href : "";
  } catch {
    return "";
  }
}

function collectText(node) {
  if (!node) return "";
  if (typeof node.text === "string") return node.text;
  if (!Array.isArray(node.content)) return "";
  return node.content.map(collectText).join(" ");
}

export function calculateReadingTime(doc) {
  const text = collectText(doc).trim();
  if (!text) return 1;
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function extractHeadings(doc) {
  if (!doc || !Array.isArray(doc.content)) return [];
  const headings = [];
  const counts = new Map();

  for (const node of doc.content) {
    if (node.type === "heading") {
      const level = node.attrs?.level || 2;
      if (level < 1 || level > 3) continue;
      const text = collectText(node).trim();
      if (!text) continue;
      const baseId = slugify(text) || `section-${headings.length + 1}`;
      const seen = counts.get(baseId) || 0;
      counts.set(baseId, seen + 1);
      const id = seen === 0 ? baseId : `${baseId}-${seen + 1}`;
      headings.push({ id, level, text });
    }
  }

  return headings;
}

function serializeInline(nodes = []) {
  return nodes
    .map((node) => {
      if (node.type === "hardBreak") return "\n";
      if (node.type !== "text") return collectText(node);
      let out = node.text || "";
      const marks = node.marks || [];
      for (const mark of marks) {
        if (mark.type === "code") out = `\`${out}\``;
        else if (mark.type === "bold") out = `**${out}**`;
        else if (mark.type === "italic") out = `*${out}*`;
        else if (mark.type === "strike") out = `~~${out}~~`;
        else if (mark.type === "underline") out = `<u>${out}</u>`;
        else if (mark.type === "link" && mark.attrs?.href) {
          out = `[${out}](${mark.attrs.href})`;
        }
      }
      return out;
    })
    .join("");
}

function serializeBlock(node, depth = 0) {
  if (!node) return "";
  const indent = "  ".repeat(depth);

  switch (node.type) {
    case "heading": {
      const level = Math.min(6, Math.max(1, node.attrs?.level || 2));
      return `${"#".repeat(level)} ${serializeInline(node.content)}\n\n`;
    }
    case "paragraph": {
      const text = serializeInline(node.content);
      return text ? `${text}\n\n` : "\n";
    }
    case "blockquote": {
      const inner = (node.content || []).map((c) => serializeBlock(c, depth)).join("").trim();
      return (
        inner
          .split("\n")
          .map((line) => `> ${line}`)
          .join("\n") + "\n\n"
      );
    }
    case "codeBlock": {
      const lang = node.attrs?.language || "";
      const code = collectText(node);
      return `\`\`\`${lang}\n${code}\n\`\`\`\n\n`;
    }
    case "horizontalRule":
      return "---\n\n";
    case "bulletList":
      return (
        (node.content || [])
          .map((item) => {
            const inner = (item.content || [])
              .map((c) => serializeBlock(c, depth + 1))
              .join("")
              .trim();
            return `${indent}- ${inner}`;
          })
          .join("\n") + "\n\n"
      );
    case "orderedList":
      return (
        (node.content || [])
          .map((item, idx) => {
            const inner = (item.content || [])
              .map((c) => serializeBlock(c, depth + 1))
              .join("")
              .trim();
            return `${indent}${idx + 1}. ${inner}`;
          })
          .join("\n") + "\n\n"
      );
    case "image": {
      const alt = node.attrs?.alt || "";
      const src = node.attrs?.src || "";
      const caption = node.attrs?.title || "";
      return caption ? `![${alt}](${src} "${caption}")\n*${caption}*\n\n` : `![${alt}](${src})\n\n`;
    }
    case "table": {
      const rows = node.content || [];
      if (!rows.length) return "";
      const lines = rows.map((row) => {
        const cells = (row.content || []).map((cell) =>
          (cell.content || [])
            .map((c) => serializeInline(c.content))
            .join(" ")
            .replace(/\|/g, "\\|")
            .trim()
        );
        return `| ${cells.join(" | ")} |`;
      });
      if (lines.length >= 1) {
        const colCount = (rows[0].content || []).length;
        const sep = `| ${Array(colCount).fill("---").join(" | ")} |`;
        lines.splice(1, 0, sep);
      }
      return lines.join("\n") + "\n\n";
    }
    default:
      return (node.content || []).map((c) => serializeBlock(c, depth)).join("");
  }
}

export function tiptapToMarkdown(post) {
  const frontmatter = [
    "---",
    `title: "${(post.title || "").replace(/"/g, '\\"')}"`,
    `slug: "${post.slug || ""}"`,
    `category: "${post.category || ""}"`,
    `tags: [${(post.tags || []).map((t) => `"${t}"`).join(", ")}]`,
    `status: "${post.status || "DRAFT"}"`,
    post.published_at ? `published_at: "${post.published_at}"` : null,
    "---",
    "",
  ]
    .filter((line) => line !== null)
    .join("\n");

  const body = (post.content?.content || []).map((n) => serializeBlock(n)).join("").trim();
  return `${frontmatter}\n${body}\n`;
}
