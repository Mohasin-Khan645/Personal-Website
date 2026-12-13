import { useEffect, useState } from "react";
import { deleteMediaFile, listMediaFiles, uploadMediaFile } from "../../lib/postsApi.js";

function formatSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AdminMediaPage() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [copiedPath, setCopiedPath] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const items = await listMediaFiles();
      setFiles(items);
    } catch (err) {
      setError(err?.message || "Failed to load media library.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    document.title = "Media Library — Field Notes CMS";
    load();
  }, []);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await uploadMediaFile(file);
      await load();
    } catch (err) {
      setError(err?.message || "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleDelete(item) {
    const ok = window.confirm(`Delete "${item.name}" from storage?`);
    if (!ok) return;
    setError("");
    try {
      await deleteMediaFile(item.path);
      setFiles((prev) => prev.filter((f) => f.path !== item.path));
    } catch (err) {
      setError(err?.message || "Failed to delete file.");
    }
  }

  async function handleCopy(item) {
    try {
      await navigator.clipboard.writeText(item.publicUrl);
      setCopiedPath(item.path);
      setTimeout(() => setCopiedPath(""), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1 className="admin-page-title">Media Library</h1>
          <p className="muted" style={{ fontSize: "0.9rem" }}>
            Upload PNG, JPG, JPEG, or WebP screenshots, diagrams, and cover images (max 5 MB).
          </p>
        </div>

        <label className="btn-primary" style={{ cursor: "pointer" }}>
          {uploading ? "Uploading..." : "+ Upload Image"}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>

      {error && (
        <div className="form-feedback is-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <p className="muted">Loading media...</p>
      ) : files.length === 0 ? (
        <div className="admin-panel">
          <p className="muted">No images uploaded yet.</p>
        </div>
      ) : (
        <div className="admin-media-grid">
          {files.map((item) => (
            <div key={item.path} className="admin-media-card">
              <div className="admin-media-thumb">
                <img src={item.publicUrl} alt={item.name} loading="lazy" />
              </div>
              <div className="admin-media-meta">
                <div className="admin-media-name" title={item.path}>
                  {item.name}
                </div>
                <div className="mono muted" style={{ fontSize: "0.7rem" }}>
                  {formatSize(item.size)}
                </div>
              </div>
              <div className="admin-media-actions">
                <button type="button" className="rte-btn" onClick={() => handleCopy(item)}>
                  {copiedPath === item.path ? "Copied" : "Copy URL"}
                </button>
                <button
                  type="button"
                  className="rte-btn is-danger"
                  onClick={() => handleDelete(item)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
