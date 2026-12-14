import { useEffect, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Placeholder from "@tiptap/extension-placeholder";
import { sanitizeArticleUrl } from "../../lib/tiptapUtils.js";
import { lowlight } from "../../lib/lowlight.js";
import MediaPickerModal from "../admin/MediaPickerModal.jsx";

const CODE_LANGUAGES = [
  { value: "", label: "Plain text" },
  { value: "bash", label: "Bash / Shell" },
  { value: "javascript", label: "JavaScript" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "yaml", label: "YAML" },
  { value: "json", label: "JSON" },
  { value: "hcl", label: "Terraform / HCL" },
  { value: "dockerfile", label: "Dockerfile" },
  { value: "sql", label: "SQL" },
  { value: "css", label: "CSS" },
];

export default function RichTextEditor({ value, onChange }) {
  const [mediaOpen, setMediaOpen] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        link: false,
        underline: false,
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        isAllowedUri: (url) => Boolean(sanitizeArticleUrl(url)),
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "rte-image",
        },
      }),
      Table.configure({ resizable: false }),
      TableRow,
      TableHeader,
      TableCell,
      CodeBlockLowlight.configure({
        lowlight,
      }),
      Placeholder.configure({
        placeholder:
          "Write your field note here. Use headings, code blocks, tables, and architecture diagrams...",
      }),
    ],
    content: value || { type: "doc", content: [{ type: "paragraph" }] },
    onUpdate: ({ editor: instance }) => {
      onChange?.(instance.getJSON());
    },
  });

  useEffect(() => {
    if (!editor || !value) return;
    const current = JSON.stringify(editor.getJSON());
    const incoming = JSON.stringify(value);
    if (current !== incoming) {
      editor.commands.setContent(value, false);
    }
  }, [editor, value]);

  if (!editor) return null;

  function setLink() {
    const previous = editor.getAttributes("link").href || "";
    const url = window.prompt("Enter URL (leave blank to remove link):", previous);
    if (url === null) return;
    if (url.trim() === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  function handleSelectMedia({ url, alt, caption }) {
    editor
      .chain()
      .focus()
      .setImage({
        src: url,
        alt: alt || "",
        title: caption || "",
      })
      .run();
    setMediaOpen(false);
  }

  const inCodeBlock = editor.isActive("codeBlock");
  const currentLang = editor.getAttributes("codeBlock")?.language || "";

  return (
    <div className="rte-wrap">
      <div className="rte-toolbar" role="toolbar" aria-label="Article formatting">
        <div className="rte-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive("bold") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleBold().run()}
            title="Bold"
          >
            B
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("italic") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleItalic().run()}
            title="Italic"
          >
            I
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("underline") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            title="Underline"
          >
            U
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("strike") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleStrike().run()}
            title="Strikethrough"
          >
            S
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("code") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleCode().run()}
            title="Inline code"
          >
            {"`c`"}
          </button>
        </div>

        <div className="rte-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive("paragraph") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().setParagraph().run()}
            title="Paragraph"
          >
            P
          </button>
          {[1, 2, 3].map((level) => (
            <button
              key={level}
              type="button"
              className={`rte-btn ${
                editor.isActive("heading", { level }) ? "is-active" : ""
              }`.trim()}
              onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
              title={`Heading ${level}`}
            >
              H{level}
            </button>
          ))}
        </div>

        <div className="rte-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive("bulletList") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            title="Bullet list"
          >
            • List
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("orderedList") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            title="Numbered list"
          >
            1. List
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("blockquote") ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            title="Blockquote"
          >
            Quote
          </button>
          <button
            type="button"
            className="rte-btn"
            onClick={() => editor.chain().focus().setHorizontalRule().run()}
            title="Horizontal separator"
          >
            HR
          </button>
        </div>

        <div className="rte-group">
          <button
            type="button"
            className={`rte-btn ${editor.isActive("link") ? "is-active" : ""}`.trim()}
            onClick={setLink}
            title="Hyperlink"
          >
            Link
          </button>
          <button
            type="button"
            className={`rte-btn ${inCodeBlock ? "is-active" : ""}`.trim()}
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            title="Code block"
          >
            Code Block
          </button>
          {inCodeBlock && (
            <select
              className="rte-select"
              aria-label="Code block language"
              value={currentLang}
              onChange={(e) =>
                editor.chain().focus().updateAttributes("codeBlock", { language: e.target.value }).run()
              }
            >
              {CODE_LANGUAGES.map((lang) => (
                <option key={lang.value || "plain"} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="rte-btn"
            onClick={() => setMediaOpen(true)}
            title="Insert image or diagram"
          >
            Image
          </button>
          <button
            type="button"
            className={`rte-btn ${editor.isActive("table") ? "is-active" : ""}`.trim()}
            onClick={() =>
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
            title="Insert table"
          >
            Table
          </button>
          {editor.isActive("table") && (
            <>
              <button
                type="button"
                className="rte-btn"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
              >
                +Col
              </button>
              <button
                type="button"
                className="rte-btn"
                onClick={() => editor.chain().focus().addRowAfter().run()}
              >
                +Row
              </button>
              <button
                type="button"
                className="rte-btn"
                onClick={() => editor.chain().focus().deleteTable().run()}
              >
                -Tbl
              </button>
            </>
          )}
        </div>
      </div>

      <EditorContent editor={editor} className="rte-content" />

      {mediaOpen && (
        <MediaPickerModal
          onClose={() => setMediaOpen(false)}
          onSelect={handleSelectMedia}
        />
      )}
    </div>
  );
}
