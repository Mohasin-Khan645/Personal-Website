import { Fragment, useState } from "react";
import { sanitizeArticleUrl, slugify } from "./tiptapUtils.js";
import { lowlight } from "./lowlight.js";

function collectText(node) {
  if (!node) return "";
  if (typeof node.text === "string") return node.text;
  if (!Array.isArray(node.content)) return "";
  return node.content.map(collectText).join("");
}

function renderHastNode(node, key) {
  if (!node) return null;
  if (node.type === "text") return node.value;
  if (node.type === "element") {
    const Tag = node.tagName;
    const className = Array.isArray(node.properties?.className)
      ? node.properties.className.join(" ")
      : undefined;
    return (
      <Tag key={key} className={className}>
        {(node.children || []).map((child, idx) => renderHastNode(child, idx))}
      </Tag>
    );
  }
  return null;
}

function CodeBlockView({ language, code }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  }

  let highlighted = null;
  if (language && lowlight.registered(language)) {
    try {
      const tree = lowlight.highlight(language, code);
      highlighted = (tree.children || []).map((child, idx) => renderHastNode(child, idx));
    } catch {
      highlighted = null;
    }
  }

  return (
    <div className="code-block">
      <div className="code-block-head">
        <span className="code-block-lang">{language || "text"}</span>
        <button type="button" className="code-copy-btn" onClick={handleCopy}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre>
        <code className={language ? `hljs language-${language}` : undefined}>
          {highlighted || code}
        </code>
      </pre>
    </div>
  );
}

function renderMarks(textNode, key) {
  let content = textNode.text || "";
  const marks = textNode.marks || [];

  for (let i = 0; i < marks.length; i += 1) {
    const mark = marks[i];
    if (mark.type === "code") {
      content = <code className="inline-code">{content}</code>;
    } else if (mark.type === "bold") {
      content = <strong>{content}</strong>;
    } else if (mark.type === "italic") {
      content = <em>{content}</em>;
    } else if (mark.type === "underline") {
      content = <u>{content}</u>;
    } else if (mark.type === "strike") {
      content = <s>{content}</s>;
    } else if (mark.type === "link" && sanitizeArticleUrl(mark.attrs?.href)) {
      content = (
        <a
          href={sanitizeArticleUrl(mark.attrs.href)}
          target="_blank"
          rel="noopener noreferrer"
          className="article-link"
        >
          {content}
        </a>
      );
    }
  }

  return <Fragment key={key}>{content}</Fragment>;
}

function renderInline(nodes = []) {
  return nodes.map((node, idx) => {
    if (node.type === "hardBreak") return <br key={idx} />;
    if (node.type === "text") return renderMarks(node, idx);
    return <Fragment key={idx}>{collectText(node)}</Fragment>;
  });
}

export default function TiptapRenderer({ doc }) {
  if (!doc || !Array.isArray(doc.content)) return null;

  const headingCounts = new Map();

  function nextHeadingId(text, idx) {
    const base = slugify(text) || `section-${idx + 1}`;
    const seen = headingCounts.get(base) || 0;
    headingCounts.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  }

  function renderNode(node, idx) {
    switch (node.type) {
      case "heading": {
        const level = Math.min(3, Math.max(1, node.attrs?.level || 2));
        const Tag = `h${level}`;
        const text = collectText(node).trim();
        const id = nextHeadingId(text, idx);
        return (
          <Tag key={idx} id={id} className={`article-h${level}`}>
            {renderInline(node.content)}
          </Tag>
        );
      }
      case "paragraph":
        if (!node.content || node.content.length === 0) return null;
        return <p key={idx}>{renderInline(node.content)}</p>;
      case "blockquote":
        return (
          <blockquote key={idx} className="article-quote">
            {(node.content || []).map((child, i) => renderNode(child, `${idx}-${i}`))}
          </blockquote>
        );
      case "bulletList":
        return (
          <ul key={idx} className="article-ul">
            {(node.content || []).map((item, i) => (
              <li key={i}>
                {(item.content || []).map((child, j) => renderNode(child, `${idx}-${i}-${j}`))}
              </li>
            ))}
          </ul>
        );
      case "orderedList":
        return (
          <ol key={idx} className="article-ol">
            {(node.content || []).map((item, i) => (
              <li key={i}>
                {(item.content || []).map((child, j) => renderNode(child, `${idx}-${i}-${j}`))}
              </li>
            ))}
          </ol>
        );
      case "horizontalRule":
        return <hr key={idx} className="article-hr" />;
      case "codeBlock":
        return (
          <CodeBlockView
            key={idx}
            language={node.attrs?.language || ""}
            code={collectText(node)}
          />
        );
      case "image": {
        const src = sanitizeArticleUrl(node.attrs?.src, { image: true });
        if (!src) return null;
        const alt = node.attrs?.alt || "";
        const caption = node.attrs?.title || "";
        return (
          <figure key={idx} className="article-figure">
            <img src={src} alt={alt} loading="lazy" />
            {caption && <figcaption>{caption}</figcaption>}
          </figure>
        );
      }
      case "table": {
        const rows = node.content || [];
        return (
          <div key={idx} className="article-table-wrap">
            <table className="article-table">
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {(row.content || []).map((cell, cIdx) => {
                      const CellTag = cell.type === "tableHeader" ? "th" : "td";
                      return (
                        <CellTag key={cIdx}>
                          {(cell.content || []).map((child, k) =>
                            renderNode(child, `${idx}-${rIdx}-${cIdx}-${k}`)
                          )}
                        </CellTag>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      default:
        return null;
    }
  }

  return <div className="article-prose">{doc.content.map(renderNode)}</div>;
}
