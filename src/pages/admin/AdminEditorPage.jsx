import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ArticleView from "../../components/ArticleView.jsx";
import MediaPickerModal from "../../components/admin/MediaPickerModal.jsx";
import RichTextEditor from "../../components/editor/RichTextEditor.jsx";
import { DEFAULT_CATEGORIES } from "../../lib/categories.js";
import { createPost, deletePost, fetchAdminPostById, updatePost } from "../../lib/postsApi.js";
import {
  calculateReadingTime,
  isValidSlug,
  slugify,
  tiptapToMarkdown,
} from "../../lib/tiptapUtils.js";

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export default function AdminEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();

  const [postId, setPostId] = useState(isNew ? null : id);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [tagsText, setTagsText] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [readingTime, setReadingTime] = useState(1);
  const [readingManual, setReadingManual] = useState(false);
  const [status, setStatus] = useState("DRAFT");
  const [publishedAt, setPublishedAt] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [content, setContent] = useState(EMPTY_DOC);

  const [loading, setLoading] = useState(!isNew);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const [error, setError] = useState("");
  const [dirty, setDirty] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);

  const autosaveTimer = useRef(null);
  const isFirstLoad = useRef(true);

  useEffect(() => {
    document.title = isNew ? "Create Article — Field Notes CMS" : "Edit Article — Field Notes CMS";
  }, [isNew]);

  useEffect(() => {
    if (isNew) {
      setLoading(false);
      isFirstLoad.current = false;
      return;
    }

    let active = true;
    setLoading(true);
    fetchAdminPostById(id)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setError("Article not found.");
          return;
        }
        setPostId(data.id);
        setTitle(data.title || "");
        setSlug(data.slug || "");
        setSlugTouched(true);
        setExcerpt(data.excerpt || "");
        setCategory(data.category || DEFAULT_CATEGORIES[0]);
        setTagsText((data.tags || []).join(", "));
        setCoverImage(data.cover_image || "");
        setReadingTime(data.reading_time || 1);
        setStatus(data.status || "DRAFT");
        setPublishedAt(data.published_at ? data.published_at.slice(0, 16) : "");
        setSeoTitle(data.seo_title || "");
        setSeoDescription(data.seo_description || "");
        setContent(data.content || EMPTY_DOC);
        setDirty(false);
        setSaveState("saved");
        setTimeout(() => {
          isFirstLoad.current = false;
        }, 50);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || "Failed to load article.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, isNew]);

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (dirty || saveState === "saving") {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, saveState]);

  const buildPayload = useCallback(
    (overrideStatus) => {
      const nextStatus = overrideStatus || status;
      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const computedReading = readingManual
        ? Math.max(1, Number(readingTime) || 1)
        : calculateReadingTime(content);

      return {
        title: title.trim(),
        slug: slug.trim().toLowerCase(),
        excerpt: excerpt.trim(),
        content,
        category,
        tags,
        cover_image: coverImage.trim() || null,
        reading_time: computedReading,
        status: nextStatus,
        seo_title: seoTitle.trim() || null,
        seo_description: seoDescription.trim() || null,
        published_at: publishedAt
          ? new Date(publishedAt).toISOString()
          : nextStatus === "PUBLISHED"
            ? new Date().toISOString()
            : null,
      };
    },
    [
      title,
      slug,
      excerpt,
      content,
      category,
      tagsText,
      coverImage,
      readingManual,
      readingTime,
      status,
      seoTitle,
      seoDescription,
      publishedAt,
    ]
  );

  const persist = useCallback(
    async (overrideStatus, { redirectOnCreate = true } = {}) => {
      const payload = buildPayload(overrideStatus);
      if (!payload.title) {
        setError("Title is required before saving.");
        setSaveState("error");
        return null;
      }
      if (!isValidSlug(payload.slug)) {
        setError("Valid URL slug is required (lowercase letters, numbers, hyphens).");
        setSaveState("error");
        return null;
      }

      setError("");
      setSaveState("saving");

      try {
        let saved;
        if (postId) {
          saved = await updatePost(postId, payload);
        } else {
          saved = await createPost(payload);
          setPostId(saved.id);
          if (redirectOnCreate) {
            navigate(`/admin/articles/${saved.id}`, { replace: true });
          }
        }
        setStatus(saved.status);
        setReadingTime(saved.reading_time);
        if (saved.published_at) {
          setPublishedAt(saved.published_at.slice(0, 16));
        }
        setDirty(false);
        setSaveState("saved");
        return saved;
      } catch (err) {
        setError(err?.message || "Save failed.");
        setSaveState("error");
        return null;
      }
    },
    [buildPayload, postId, navigate]
  );

  // Debounced autosave when editing an existing post or valid draft
  useEffect(() => {
    if (isFirstLoad.current || loading || !dirty) return;
    if (!title.trim() || !isValidSlug(slug.trim().toLowerCase())) return;
    // Only auto-save drafts automatically or existing saved posts
    if (!postId && status === "PUBLISHED") return;

    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      persist(undefined, { redirectOnCreate: true });
    }, 1200);

    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, [
    dirty,
    loading,
    postId,
    title,
    slug,
    excerpt,
    content,
    category,
    tagsText,
    coverImage,
    readingTime,
    seoTitle,
    seoDescription,
    publishedAt,
    status,
    persist,
  ]);

  function handleTitleChange(val) {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
    setDirty(true);
  }

  function handleContentChange(nextDoc) {
    setContent(nextDoc);
    if (!readingManual) {
      setReadingTime(calculateReadingTime(nextDoc));
    }
    setDirty(true);
  }

  async function handleDelete() {
    if (!postId) return;
    const ok = window.confirm(
      `Permanently delete "${title || "this article"}"? This cannot be undone.`
    );
    if (!ok) return;
    try {
      await deletePost(postId);
      setDirty(false);
      navigate("/admin/articles", { replace: true });
    } catch (err) {
      setError(err?.message || "Delete failed.");
    }
  }

  function handleExportMarkdown() {
    const payload = buildPayload();
    const md = tiptapToMarkdown(payload);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${payload.slug || "field-note"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="admin-page">
        <p className="muted">Loading article editor...</p>
      </div>
    );
  }

  const previewPost = buildPayload();

  return (
    <div className="admin-page">
      <div className="admin-editor-bar">
        <div className="admin-editor-bar-left">
          <Link to="/admin/articles" className="rte-btn">
            ← All Articles
          </Link>
          <span className={`save-indicator is-${saveState}`}>
            {saveState === "saving" && "Saving..."}
            {saveState === "saved" && !dirty && "Saved"}
            {saveState === "error" && "Save failed"}
            {(dirty && saveState !== "saving") && "Unsaved changes"}
          </span>
        </div>

        <div className="admin-editor-bar-right">
          <button
            type="button"
            className="rte-btn"
            onClick={() => setPreviewOpen((prev) => !prev)}
          >
            {previewOpen ? "Back to Editor" : "Preview"}
          </button>
          <button type="button" className="rte-btn" onClick={handleExportMarkdown}>
            Export .md
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={saveState === "saving"}
            onClick={() => persist("DRAFT")}
          >
            Save Draft
          </button>
          <button
            type="button"
            className="btn-primary"
            disabled={saveState === "saving"}
            onClick={() => persist(status === "PUBLISHED" ? "DRAFT" : "PUBLISHED")}
          >
            {status === "PUBLISHED" ? "Unpublish" : "Publish"}
          </button>
          {postId && (
            <button type="button" className="rte-btn is-danger" onClick={handleDelete}>
              Delete
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="form-feedback is-error" role="alert">
          {error}
        </div>
      )}

      {previewOpen ? (
        <div className="admin-preview-shell">
          <ArticleView post={previewPost} isPreview />
        </div>
      ) : (
        <div className="admin-editor-grid">
          <div className="admin-editor-main">
            <div className="field">
              <label className="field-label" htmlFor="post-title">
                Article Title
              </label>
              <input
                id="post-title"
                type="text"
                className="field-input admin-title-input"
                placeholder="What actually happens after git push?"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-excerpt">
                Short Description
              </label>
              <textarea
                id="post-excerpt"
                className="field-textarea"
                style={{ minHeight: "76px" }}
                placeholder="One or two sentences summarizing the technical problem and takeaway."
                value={excerpt}
                onChange={(e) => {
                  setExcerpt(e.target.value);
                  setDirty(true);
                }}
              />
            </div>

            <div className="field">
              <span className="field-label">Content</span>
              <RichTextEditor value={content} onChange={handleContentChange} />
            </div>
          </div>

          <aside className="admin-editor-meta" aria-label="Article metadata">
            <h2 className="admin-panel-title">Metadata</h2>

            <div className="field">
              <label className="field-label" htmlFor="post-slug">
                URL Slug
              </label>
              <input
                id="post-slug"
                type="text"
                className="field-input mono"
                placeholder="docker-networking"
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
                  setDirty(true);
                }}
              />
              <span className="muted" style={{ fontSize: "0.72rem" }}>
                /field-notes/{slug || "slug"}
              </span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-category">
                Category
              </label>
              <select
                id="post-category"
                className="field-input"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setDirty(true);
                }}
              >
                {DEFAULT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-tags">
                Tags (comma separated)
              </label>
              <input
                id="post-tags"
                type="text"
                className="field-input"
                placeholder="aws, ecs, docker"
                value={tagsText}
                onChange={(e) => {
                  setTagsText(e.target.value);
                  setDirty(true);
                }}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-reading">
                Reading Time (minutes)
              </label>
              <input
                id="post-reading"
                type="number"
                min={1}
                className="field-input"
                value={readingTime}
                onChange={(e) => {
                  setReadingManual(true);
                  setReadingTime(Math.max(1, Number(e.target.value) || 1));
                  setDirty(true);
                }}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-published-at">
                Publication Date
              </label>
              <input
                id="post-published-at"
                type="datetime-local"
                className="field-input"
                value={publishedAt}
                onChange={(e) => {
                  setPublishedAt(e.target.value);
                  setDirty(true);
                }}
              />
            </div>

            <div className="field">
              <span className="field-label">Cover Image</span>
              {coverImage && (
                <div className="admin-cover-preview">
                  <img src={coverImage} alt="Article cover preview" />
                </div>
              )}
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="rte-btn"
                  onClick={() => setCoverModalOpen(true)}
                >
                  {coverImage ? "Change Cover" : "Choose / Upload Cover"}
                </button>
                {coverImage && (
                  <button
                    type="button"
                    className="rte-btn is-danger"
                    onClick={() => {
                      setCoverImage("");
                      setDirty(true);
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-seo-title">
                SEO Title (optional)
              </label>
              <input
                id="post-seo-title"
                type="text"
                className="field-input"
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.target.value);
                  setDirty(true);
                }}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="post-seo-desc">
                SEO Description (optional)
              </label>
              <textarea
                id="post-seo-desc"
                className="field-textarea"
                style={{ minHeight: "76px" }}
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  setDirty(true);
                }}
              />
            </div>
          </aside>
        </div>
      )}

      {coverModalOpen && (
        <MediaPickerModal
          coverOnly
          onClose={() => setCoverModalOpen(false)}
          onSelect={({ url }) => {
            setCoverImage(url);
            setDirty(true);
            setCoverModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
