import { useEffect, useState } from "react";
import { listMediaFiles, uploadMediaFile } from "../../lib/postsApi.js";

export default function MediaPickerModal({ onClose, onSelect, coverOnly = false }) {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [selectedUrl, setSelectedUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");

  async function loadFiles() {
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
    loadFiles();
  }, []);

  async function handleUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadMediaFile(file);
      setSelectedUrl(uploaded.publicUrl);
      await loadFiles();
    } catch (err) {
      setError(err?.message || "Upload failed.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  function handleConfirm() {
    if (!selectedUrl) {
      setError("Select or upload an image first.");
      return;
    }
    onSelect({ url: selectedUrl, alt: alt.trim(), caption: caption.trim() });
  }

  return (
    <div className="admin-modal-backdrop" role="dialog" aria-modal="true" aria-label="Media picker">
      <div className="admin-modal">
        <div className="admin-modal-head">
          <h2>{coverOnly ? "Select Cover Image" : "Insert Image or Diagram"}</h2>
          <button type="button" className="rte-btn" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="admin-modal-upload">
          <label className="btn-secondary" style={{ cursor: "pointer" }}>
            {uploading ? "Uploading..." : "Upload PNG / JPG / WebP"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
          <span className="muted" style={{ fontSize: "0.78rem" }}>
            Max 5 MB · Stored in Supabase Storage
          </span>
        </div>

        {error && (
          <div className="form-feedback is-error" role="alert">
            {error}
          </div>
        )}

        <div className="admin-modal-grid">
          {loading ? (
            <p className="muted">Loading media...</p>
          ) : files.length === 0 ? (
            <p className="muted">No images uploaded yet.</p>
          ) : (
            files.map((item) => (
              <button
                key={item.path}
                type="button"
                className={`media-tile ${selectedUrl === item.publicUrl ? "is-selected" : ""}`.trim()}
                onClick={() => setSelectedUrl(item.publicUrl)}
              >
                <img src={item.publicUrl} alt={item.name} loading="lazy" />
                <span className="media-tile-name">{item.name}</span>
              </button>
            ))
          )}
        </div>

        {!coverOnly && (
          <div className="admin-modal-fields">
            <div className="field">
              <label className="field-label" htmlFor="media-alt">
                Alt Text
              </label>
              <input
                id="media-alt"
                type="text"
                className="field-input"
                placeholder="Describe the diagram or screenshot"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
              />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="media-caption">
                Caption (optional)
              </label>
              <input
                id="media-caption"
                type="text"
                className="field-input"
                placeholder="Figure 1: ECS deployment path"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="admin-modal-foot">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn-primary" onClick={handleConfirm}>
            {coverOnly ? "Set Cover Image" : "Insert Image"}
          </button>
        </div>
      </div>
    </div>
  );
}
