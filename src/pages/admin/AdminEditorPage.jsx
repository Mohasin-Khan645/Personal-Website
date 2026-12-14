import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import ArticleView from "../../components/ArticleView.jsx";
import MediaPickerModal from "../../components/admin/MediaPickerModal.jsx";
import { DEFAULT_CATEGORIES } from "../../lib/categories.js";
import { routerBasename } from "../../data/site.js";
import { createPost, deletePost, fetchAdminPostById, updatePost } from "../../lib/postsApi.js";
import {
  calculateReadingTime,
  isValidSlug,
  slugify,
  tiptapToMarkdown,
} from "../../lib/tiptapUtils.js";

const RichTextEditor = lazy(() => import("../../components/editor/RichTextEditor.jsx"));

const EMPTY_DOC = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
const EDITOR_DRAFT_PREFIX = "field-notes:admin-editor:draft:v1:";
const CREATE_RECOVERY_STATUS_PREFIX = "field-notes:admin-editor:create-status:v1:";
const volatileEditorDrafts = new Map();
const completedCreateIds = new Set();
const existingCreateIds = new Set();
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_TIME_LOCAL_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/;

function dateTimeLocalFromIso(value) {
  if (!value) return "";
  const instant = new Date(value);
  if (!Number.isFinite(instant.getTime())) return "";
  const localDate = new Date(instant.getTime() - instant.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function isoFromDateTimeLocal(value) {
  if (!value) return null;

  const match = DATE_TIME_LOCAL_PATTERN.exec(value);
  if (!match) return null;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText = "0", millisecondText = ""] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const millisecond = Number(millisecondText.padEnd(3, "0") || "0");
  const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] || 0;

  if (
    month < 1 || month > 12 || day < 1 || day > daysInMonth ||
    hour > 23 || minute > 59 || second > 59
  ) {
    return null;
  }

  const localDate = new Date(0);
  localDate.setFullYear(year, month - 1, day);
  localDate.setHours(hour, minute, second, millisecond);
  if (!Number.isFinite(localDate.getTime())) return null;

  // A local clock time skipped by a daylight-saving transition cannot map to
  // an instant. Reject it instead of silently normalizing to another time.
  if (
    localDate.getFullYear() !== year || localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day || localDate.getHours() !== hour ||
    localDate.getMinutes() !== minute || localDate.getSeconds() !== second ||
    localDate.getMilliseconds() !== millisecond
  ) {
    return null;
  }
  return localDate.toISOString();
}

function createArticleId() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  if (!cryptoApi?.getRandomValues) {
    throw new Error("Secure ID generation is unavailable in this browser.");
  }

  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function createRecoveryStatus(articleId) {
  if (completedCreateIds.has(articleId)) return "completed";
  if (existingCreateIds.has(articleId)) return "exists";
  try {
    const status = window.sessionStorage.getItem(`${CREATE_RECOVERY_STATUS_PREFIX}${articleId}`);
    if (status === "1" || status === "completed") return "completed";
    return status === "exists" ? "exists" : null;
  } catch {
    return null;
  }
}

function rememberCompletedCreate(articleId) {
  completedCreateIds.add(articleId);
  try {
    window.sessionStorage.setItem(`${CREATE_RECOVERY_STATUS_PREFIX}${articleId}`, "completed");
    return true;
  } catch {
    return false;
  }
}

function rememberExistingCreate(articleId) {
  existingCreateIds.add(articleId);
  try {
    window.sessionStorage.setItem(`${CREATE_RECOVERY_STATUS_PREFIX}${articleId}`, "exists");
    return true;
  } catch {
    return false;
  }
}

export default function AdminEditorPage() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const navigate = useNavigate();
  const location = useLocation();
  const editorRouteKey = isNew ? "new" : `article:${id}`;
  const recoveryStorageKey = `${EDITOR_DRAFT_PREFIX}${editorRouteKey}`;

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

  const [loading, setLoading] = useState(true);
  const [newRecoveryReady, setNewRecoveryReady] = useState(!isNew);
  const [existingArticleReady, setExistingArticleReady] = useState(isNew);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saveState, setSaveState] = useState("idle"); // idle | saving | saved | error
  const [error, setError] = useState("");
  const [recoveryWarning, setRecoveryWarning] = useState("");
  const [recoveryArticleId, setRecoveryArticleId] = useState(null);
  const [revision, setRevision] = useState(0);
  const [savedRevision, setSavedRevision] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [coverModalOpen, setCoverModalOpen] = useState(false);

  const autosaveTimer = useRef(null);
  const isFirstLoad = useRef(true);
  const revisionRef = useRef(0);
  const savedRevisionRef = useRef(0);
  const postIdRef = useRef(isNew ? null : id);
  const newArticleIdRef = useRef(null);
  const newCreateAttemptedRef = useRef(false);
  const newCreateValidationRef = useRef(null);
  const baseUpdatedAtRef = useRef(null);
  const recoveredExistingRef = useRef(null);
  const preserveRecoveryWithoutPendingRef = useRef(false);
  const publishedAtOriginalIsoRef = useRef(null);
  const publishedAtOriginalLocalRef = useRef("");
  const pendingCreatePublishedAtRef = useRef(null);
  const savePromiseRef = useRef(null);
  const saveIntentRef = useRef(null);
  const saveIntentVersionRef = useRef(0);
  const buildPayloadRef = useRef(null);
  const mountedRef = useRef(true);
  const deletingRef = useRef(false);
  const navigationInProgressRef = useRef(false);
  const replayNavigationClickRef = useRef(false);
  const historyIndexRef = useRef(
    Number.isInteger(window.history.state?.idx) ? window.history.state.idx : null
  );
  const popRestoreRef = useRef(null);
  const writeRecoveryDraftRef = useRef(null);
  const preserveNewRecoveryForExistingRef = useRef(null);

  const dirty = revision > savedRevision;
  const recoveryBlocked = isNew && Boolean(recoveryArticleId);
  const createRecoveryPending = isNew && newCreateValidationRef.current?.status === "checking";
  const editorBlocked =
    loading || createRecoveryPending || recoveryBlocked ||
    (isNew ? !newRecoveryReady : !existingArticleReady);

  function markDirty() {
    const nextRevision = revisionRef.current + 1;
    revisionRef.current = nextRevision;
    setRevision(nextRevision);
    setSaveState((current) => (current === "saving" ? current : "idle"));
    setError("");
  }

  const clearAutosaveTimer = useCallback(() => {
    if (autosaveTimer.current) {
      clearTimeout(autosaveTimer.current);
      autosaveTimer.current = null;
    }
  }, []);

  const clearRecoveryDraft = useCallback((failureMessage = "This tab could not clear its local article recovery copy.") => {
    try {
      window.sessionStorage.removeItem(recoveryStorageKey);
      if (window.sessionStorage.getItem(recoveryStorageKey) !== null) {
        throw new Error("Recovery storage did not clear the requested key.");
      }
      volatileEditorDrafts.delete(recoveryStorageKey);
      setRecoveryWarning("");
      return true;
    } catch {
      setRecoveryWarning(failureMessage);
      return false;
    }
  }, [recoveryStorageKey]);

  const readRecoveryDraft = useCallback(() => {
    try {
      const stored = window.sessionStorage.getItem(recoveryStorageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (
          parsed?.version === 1 &&
          parsed.routeKey === editorRouteKey &&
          parsed.fields &&
          typeof parsed.fields === "object"
        ) {
          return parsed;
        }
        window.sessionStorage.removeItem(recoveryStorageKey);
      }
      return volatileEditorDrafts.get(recoveryStorageKey) || null;
    } catch {
      setRecoveryWarning(
        "This tab cannot access session storage. Its in-memory recovery copy will not survive a reload."
      );
      return volatileEditorDrafts.get(recoveryStorageKey) || null;
    }
  }, [editorRouteKey, recoveryStorageKey]);

  const writeRecoveryDraft = useCallback(() => {
    const hasPendingSave =
      revisionRef.current > savedRevisionRef.current ||
      saveState === "saving" ||
      saveState === "error" ||
      Boolean(saveIntentRef.current);

    if (!hasPendingSave) {
      if (preserveRecoveryWithoutPendingRef.current) return true;
      return clearRecoveryDraft();
    }

    const recoveryCopy = {
      version: 1,
      routeKey: editorRouteKey,
      articleId: isNew
        ? newArticleIdRef.current || newCreateValidationRef.current?.articleId || null
        : null,
      baseUpdatedAt: baseUpdatedAtRef.current,
      publishedAtOriginalIso: publishedAtOriginalIsoRef.current,
      publishedAtOriginalLocal: publishedAtOriginalLocalRef.current,
      pendingCreatePublishedAt: pendingCreatePublishedAtRef.current,
      revision: revisionRef.current,
      savedRevision: savedRevisionRef.current,
      saveState,
      saveIntent: saveIntentRef.current,
      saveIntentVersion: saveIntentVersionRef.current,
      createAttempted:
        isNew &&
        (newCreateAttemptedRef.current ||
          ["attempting", "unverified", "exists", "completed"].includes(
            newCreateValidationRef.current?.status
          )),
      createStatus: isNew && ["exists", "completed"].includes(newCreateValidationRef.current?.status)
        ? newCreateValidationRef.current.status
        : null,
      fields: {
        title,
        slug,
        slugTouched,
        excerpt,
        category,
        tagsText,
        coverImage,
        readingTime,
        readingManual,
        status,
        publishedAt,
        seoTitle,
        seoDescription,
        content,
      },
    };

    volatileEditorDrafts.set(recoveryStorageKey, recoveryCopy);
    try {
      window.sessionStorage.setItem(recoveryStorageKey, JSON.stringify(recoveryCopy));
      setRecoveryWarning("");
      return true;
    } catch {
      setRecoveryWarning(
        isNew
          ? "This tab cannot store a reload recovery copy. New article creation is paused until tab storage is available, to prevent a retry from creating a duplicate."
          : "This tab could not save a reload recovery copy. Keep the editor open until the article is saved."
      );
      return false;
    }
  }, [
    category,
    clearRecoveryDraft,
    content,
    editorRouteKey,
    excerpt,
    isNew,
    publishedAt,
    readingManual,
    readingTime,
    recoveryStorageKey,
    saveState,
    seoDescription,
    seoTitle,
    slug,
    slugTouched,
    status,
    tagsText,
    title,
    coverImage,
  ]);
  writeRecoveryDraftRef.current = writeRecoveryDraft;

  useLayoutEffect(() => {
    const index = window.history.state?.idx;
    if (Number.isInteger(index)) historyIndexRef.current = index;
  }, [location.hash, location.key, location.pathname, location.search]);

  useEffect(() => {
    if (!loading) writeRecoveryDraft();
  }, [
    loading,
    revision,
    savedRevision,
    saveState,
    title,
    slug,
    excerpt,
    category,
    tagsText,
    coverImage,
    readingTime,
    readingManual,
    status,
    publishedAt,
    seoTitle,
    seoDescription,
    content,
    writeRecoveryDraft,
  ]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearAutosaveTimer();
    };
  }, [clearAutosaveTimer]);

  useEffect(() => {
    document.title = isNew ? "Create Article — Field Notes CMS" : "Edit Article — Field Notes CMS";
  }, [isNew]);

  function restoreRecoveryCopy(copy, { useStoredBaseline = false } = {}) {
    const fields = copy.fields;
    const restoredRevision = Number.isSafeInteger(copy.revision) && copy.revision >= 0
      ? copy.revision
      : 1;
    const restoredSavedRevision = Number.isSafeInteger(copy.savedRevision) && copy.savedRevision >= 0
      ? Math.min(copy.savedRevision, restoredRevision)
      : 0;

    if (useStoredBaseline) {
      baseUpdatedAtRef.current = copy.baseUpdatedAt || null;
      publishedAtOriginalIsoRef.current = copy.publishedAtOriginalIso || null;
      publishedAtOriginalLocalRef.current = copy.publishedAtOriginalLocal || "";
    }
    const pendingCreatePublishedAt = copy.pendingCreatePublishedAt;
    pendingCreatePublishedAtRef.current =
      typeof pendingCreatePublishedAt === "string" &&
      Number.isFinite(Date.parse(pendingCreatePublishedAt)) &&
      new Date(pendingCreatePublishedAt).toISOString() === pendingCreatePublishedAt
        ? pendingCreatePublishedAt
        : null;
    if (isNew && UUID_PATTERN.test(copy.articleId || "")) {
      newArticleIdRef.current = copy.articleId;
      newCreateAttemptedRef.current = Boolean(copy.createAttempted);
      newCreateValidationRef.current = {
        articleId: copy.articleId,
        status: "absent",
      };
    } else if (!isNew) {
      recoveredExistingRef.current = {
        baselineUpdatedAt: baseUpdatedAtRef.current,
      };
    }

    setTitle(fields.title || "");
    setSlug(fields.slug || "");
    setSlugTouched(Boolean(fields.slugTouched));
    setExcerpt(fields.excerpt || "");
    setCategory(fields.category || DEFAULT_CATEGORIES[0]);
    setTagsText(fields.tagsText || "");
    setCoverImage(fields.coverImage || "");
    setReadingTime(Math.max(1, Number(fields.readingTime) || 1));
    setReadingManual(Boolean(fields.readingManual));
    setStatus(fields.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT");
    setPublishedAt(fields.publishedAt || "");
    setSeoTitle(fields.seoTitle || "");
    setSeoDescription(fields.seoDescription || "");
    setContent(fields.content && typeof fields.content === "object" ? fields.content : EMPTY_DOC);

    revisionRef.current = restoredRevision;
    savedRevisionRef.current = restoredSavedRevision;
    setRevision(restoredRevision);
    setSavedRevision(restoredSavedRevision);

    const storedIntent = copy.saveIntent;
    saveIntentRef.current = storedIntent && typeof storedIntent === "object"
      ? {
          status: storedIntent.status === "DRAFT" || storedIntent.status === "PUBLISHED"
            ? storedIntent.status
            : undefined,
          redirectOnCreate: storedIntent.redirectOnCreate !== false,
        }
      : null;
    saveIntentVersionRef.current = Number.isSafeInteger(copy.saveIntentVersion)
      ? Math.max(0, copy.saveIntentVersion)
      : saveIntentRef.current ? 1 : 0;

    setSaveState(copy.saveState === "error" || saveIntentRef.current ? "error" : "idle");
    setError("Recovered local article changes from this tab. Save them to sync the draft.");
  }

  function preserveNewRecoveryForExisting(copy, articleId) {
    rememberExistingCreate(articleId);
    restoreRecoveryCopy(copy);
    newCreateAttemptedRef.current = true;
    newCreateValidationRef.current = { articleId, status: "exists" };
    preserveRecoveryWithoutPendingRef.current = true;
    setRecoveryArticleId(articleId);
    setError(
      "An article already exists for this create ID. This local copy is held read-only and will not be applied to it. Export it or open the saved article; discard this recovery to start fresh."
    );
  }

  function writeCompletedCreateTombstone(articleId) {
    const tombstone = {
      version: 1,
      routeKey: editorRouteKey,
      articleId,
      createAttempted: true,
      createStatus: "completed",
      fields: {},
    };
    volatileEditorDrafts.set(recoveryStorageKey, tombstone);
    rememberCompletedCreate(articleId);
    try {
      window.sessionStorage.setItem(recoveryStorageKey, JSON.stringify(tombstone));
    } catch {
      setRecoveryWarning(
        "The article was saved, but its recovery record could not be marked complete. Its server ID will be checked before any future recovery."
      );
    }
  }
  preserveNewRecoveryForExistingRef.current = preserveNewRecoveryForExisting;

  useEffect(() => {
    if (isNew) {
      setNewRecoveryReady(false);
      postIdRef.current = null;
      newArticleIdRef.current = null;
      baseUpdatedAtRef.current = null;
      recoveredExistingRef.current = null;
      publishedAtOriginalIsoRef.current = null;
      publishedAtOriginalLocalRef.current = "";
      pendingCreatePublishedAtRef.current = null;
      newCreateAttemptedRef.current = false;
      newCreateValidationRef.current = null;
      preserveRecoveryWithoutPendingRef.current = false;
      setPostId(null);
      setTitle("");
      setSlug("");
      setSlugTouched(false);
      setExcerpt("");
      setCategory(DEFAULT_CATEGORIES[0]);
      setTagsText("");
      setCoverImage("");
      setReadingTime(1);
      setReadingManual(false);
      setStatus("DRAFT");
      setPublishedAt("");
      setSeoTitle("");
      setSeoDescription("");
      setContent(EMPTY_DOC);
      setPreviewOpen(false);
      setCoverModalOpen(false);
      setError("");
      setRecoveryArticleId(null);
      setSaveState("idle");
      saveIntentRef.current = null;
      saveIntentVersionRef.current = 0;
      revisionRef.current = 0;
      savedRevisionRef.current = 0;
      setRevision(0);
      setSavedRevision(0);
      isFirstLoad.current = false;

      let active = true;
      const recoveryCopy = readRecoveryDraft();
      const finishLoading = () => {
        if (active) setLoading(false);
      };
      if (!recoveryCopy || !UUID_PATTERN.test(recoveryCopy.articleId || "")) {
        if (recoveryCopy) restoreRecoveryCopy(recoveryCopy);
        setNewRecoveryReady(true);
        finishLoading();
        return () => {
          active = false;
        };
      }

      const articleId = recoveryCopy.articleId;
      const storedCreateStatus = ["completed", "exists"].includes(recoveryCopy.createStatus)
        ? recoveryCopy.createStatus
        : createRecoveryStatus(articleId);
      const existingRecoveryStatus = storedCreateStatus;
      const alreadyMarkedCompleted = existingRecoveryStatus === "completed";
      newArticleIdRef.current = articleId;
      newCreateAttemptedRef.current = Boolean(recoveryCopy.createAttempted);
      newCreateValidationRef.current = { articleId, status: "checking" };

      void (async () => {
        let existingArticle;
        try {
          existingArticle = await fetchAdminPostById(articleId);
        } catch (err) {
          if (!active) return;
          if (existingRecoveryStatus) {
            newCreateValidationRef.current = {
              articleId,
              status: existingRecoveryStatus,
            };
            preserveRecoveryWithoutPendingRef.current = existingRecoveryStatus === "exists";
            setRecoveryArticleId(articleId);
            setError(
              "This create ID is already marked as an existing server article, but it could not be verified. It will not be resumed as new. Retry when the server is available."
            );
          } else {
            restoreRecoveryCopy(recoveryCopy);
            newCreateValidationRef.current = { articleId, status: "unverified" };
            setError(
              `Could not verify whether this create attempt reached the server. The local draft and original ID are retained, and saving is blocked. Retry Verification when the server is available. ${err?.message || ""}`.trim()
            );
          }
          return;
        }

        if (!active) return;
        setNewRecoveryReady(true);
        if (existingArticle) {
          if (existingRecoveryStatus) {
            newCreateValidationRef.current = { articleId, status: existingRecoveryStatus };
            setRecoveryArticleId(articleId);
            setError(
              "This create ID is already marked as an existing article. It will not be resumed as new. Open the saved article from here."
            );
            if (alreadyMarkedCompleted) clearRecoveryDraft();
          } else if (recoveryCopy.createAttempted) {
            newCreateValidationRef.current = { articleId, status: "unverified" };
            restoreRecoveryCopy(recoveryCopy);
            setError(
              "A create attempt may already exist on the server. Retry Save will treat it as this draft only if every saved field matches; otherwise it will stop and preserve this recovery copy."
            );
          } else {
            preserveNewRecoveryForExisting(recoveryCopy, articleId);
          }
          return;
        }

        if (existingRecoveryStatus) {
          newCreateValidationRef.current = { articleId, status: existingRecoveryStatus };
          preserveRecoveryWithoutPendingRef.current = existingRecoveryStatus === "exists";
          setRecoveryArticleId(articleId);
          setError(
            "This create ID is marked as an existing server article and cannot be reused as a new article. Check the article list before starting another draft."
          );
          return;
        }

        newCreateValidationRef.current = { articleId, status: "absent" };
        restoreRecoveryCopy(recoveryCopy);
      })().finally(finishLoading);

      return () => {
        active = false;
      };
    }

    let active = true;
    setExistingArticleReady(false);
    setLoading(true);
    setError("");
    setSaveState("idle");
    recoveredExistingRef.current = null;
    saveIntentRef.current = null;
    saveIntentVersionRef.current = 0;
    revisionRef.current = 0;
    savedRevisionRef.current = 0;
    setRevision(0);
    setSavedRevision(0);
    fetchAdminPostById(id)
      .then((data) => {
        if (!active) return;
        if (!data || !data.updated_at) {
          isFirstLoad.current = false;
          const recoveryCopy = readRecoveryDraft();
          if (recoveryCopy) {
            restoreRecoveryCopy(recoveryCopy, { useStoredBaseline: true });
          }
          setError(
            !data
              ? recoveryCopy
                ? "The server article could not be verified. Your local recovery copy is available, but saving is blocked until the server version can be confirmed."
                : "Article not found. Retry loading before editing or saving."
              : "The server article has no version timestamp. Editing and saving are blocked until it can be verified."
          );
          return;
        }
        postIdRef.current = data.id;
        baseUpdatedAtRef.current = data.updated_at || null;
        publishedAtOriginalIsoRef.current = data.published_at || null;
        publishedAtOriginalLocalRef.current = dateTimeLocalFromIso(data.published_at);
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
        setPublishedAt(publishedAtOriginalLocalRef.current);
        setSeoTitle(data.seo_title || "");
        setSeoDescription(data.seo_description || "");
        setContent(data.content || EMPTY_DOC);
        revisionRef.current = 0;
        savedRevisionRef.current = 0;
        setRevision(0);
        setSavedRevision(0);
        setSaveState("saved");
        isFirstLoad.current = false;

        const recoveryCopy = readRecoveryDraft();
        if (recoveryCopy) {
          if (recoveryCopy.baseUpdatedAt !== data.updated_at) {
            const restore = window.confirm(
              "A local recovery draft exists, and this article has changed on the server since that copy was saved. Restore the local changes over the current article? Choosing Cancel discards the local recovery copy."
            );
            if (restore) {
              restoreRecoveryCopy(recoveryCopy);
            } else {
              if (!clearRecoveryDraft()) {
                setExistingArticleReady(false);
                setError(
                  "The local recovery copy could not be discarded because browser storage is unavailable. This article remains blocked; retry the load and discard when storage is available."
                );
                return;
              }
            }
          } else {
            restoreRecoveryCopy(recoveryCopy);
          }
        }
        setExistingArticleReady(true);
      })
      .catch((err) => {
        if (!active) return;
        isFirstLoad.current = false;
        setExistingArticleReady(false);
        const recoveryCopy = readRecoveryDraft();
        if (recoveryCopy) {
          restoreRecoveryCopy(recoveryCopy, { useStoredBaseline: true });
          setError(
            "The article could not be loaded. Your local recovery copy is preserved read-only; retry loading to verify the server version before saving."
          );
        } else {
          setError(`${err?.message || "Failed to load article."} Retry loading before editing or saving.`);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [clearRecoveryDraft, id, isNew, loadAttempt, readRecoveryDraft]);

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (
        revisionRef.current > savedRevisionRef.current ||
        savePromiseRef.current ||
        saveIntentRef.current
      ) {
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
      let convertedPublishedAt = null;
      if (publishedAt) {
        convertedPublishedAt =
          publishedAt === publishedAtOriginalLocalRef.current && publishedAtOriginalIsoRef.current
            ? publishedAtOriginalIsoRef.current
            : isoFromDateTimeLocal(publishedAt);
      } else if (nextStatus === "PUBLISHED") {
        if (isNew) {
          if (!pendingCreatePublishedAtRef.current && !publishedAtOriginalIsoRef.current) {
            pendingCreatePublishedAtRef.current = new Date().toISOString();
          }
          convertedPublishedAt =
            pendingCreatePublishedAtRef.current || publishedAtOriginalIsoRef.current;
        } else if (!publishedAtOriginalIsoRef.current) {
          convertedPublishedAt = new Date().toISOString();
        }
      }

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
        published_at: convertedPublishedAt,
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
      isNew,
    ]
  );

  // The save loop reads this ref after every request so it always snapshots
  // the latest committed React state rather than the state from its first call.
  buildPayloadRef.current = buildPayload;

  const persist = useCallback((overrideStatus, { redirectOnCreate = true } = {}) => {
    if (
      loading ||
      (isNew && newCreateValidationRef.current?.status === "checking") ||
      editorBlocked
    ) {
      const message = isNew
        ? "Verify the create recovery ID before saving this draft. Retry verification when the server is available."
        : "Load and verify this article before editing or saving it.";
      setError(message);
      setSaveState("error");
      return Promise.resolve(null);
    }

    clearAutosaveTimer();

    if (overrideStatus !== undefined || !saveIntentRef.current) {
      saveIntentRef.current = { status: overrideStatus, redirectOnCreate };
      saveIntentVersionRef.current += 1;
    }
    writeRecoveryDraftRef.current?.();

    if (savePromiseRef.current) {
      return savePromiseRef.current;
    }

    setError("");
    setSaveState("saving");

    const runPromise = Promise.resolve().then(async () => {
      try {
        let saved = null;
        let createdPostId = null;

        while (true) {
          const revisionBeingSaved = revisionRef.current;
          const intentVersionBeingSaved = saveIntentVersionRef.current;
          const intentBeingSaved = saveIntentRef.current;
          const payload = buildPayloadRef.current(intentBeingSaved?.status);

          if (!payload.title) {
            throw new Error("Title is required before saving.");
          }
          if (!isValidSlug(payload.slug)) {
            throw new Error("Valid URL slug is required (lowercase letters, numbers, hyphens).");
          }
          if (publishedAt && !payload.published_at) {
            throw new Error("Enter a valid publication date and time before saving.");
          }

          const existingId = postIdRef.current;
          if (existingId) {
            const expectedUpdatedAt = baseUpdatedAtRef.current;
            if (!expectedUpdatedAt) {
              throw new Error("The server article version is not verified. Reload it before saving.");
            }
            saved = await updatePost(existingId, payload, { expectedUpdatedAt });
          } else {
            if (!newArticleIdRef.current) newArticleIdRef.current = createArticleId();
            const articleId = newArticleIdRef.current;
            const validation = newCreateValidationRef.current;
            if (createRecoveryStatus(articleId) || validation?.status === "completed" || validation?.status === "exists") {
              throw new Error(
                "This create ID already belongs to an existing article and cannot be retried as new. Open the existing article to continue."
              );
            }
            newCreateAttemptedRef.current = true;
            newCreateValidationRef.current = { articleId, status: "attempting" };
            const recoveryStored = writeRecoveryDraftRef.current?.() === true;
            if (!recoveryStored) {
              throw new Error(
                "This tab could not persist the new article's retry ID. The article was not sent; restore tab storage and retry."
              );
            }
            try {
              saved = await createPost(payload, articleId);
            } catch (err) {
              newCreateValidationRef.current = { articleId, status: "unverified" };
              writeRecoveryDraftRef.current?.();
              if (err?.code === "CREATE_RECOVERY_CONFLICT" && mountedRef.current) {
                const localCopy = volatileEditorDrafts.get(recoveryStorageKey);
                if (localCopy) {
                  preserveNewRecoveryForExistingRef.current?.(localCopy, articleId);
                } else {
                  setRecoveryArticleId(articleId);
                }
              }
              throw err;
            }
          }

          baseUpdatedAtRef.current = saved.updated_at || baseUpdatedAtRef.current;
          publishedAtOriginalIsoRef.current = saved.published_at || null;
          publishedAtOriginalLocalRef.current = dateTimeLocalFromIso(saved.published_at);
          if (
            pendingCreatePublishedAtRef.current &&
            saved.published_at &&
            Date.parse(pendingCreatePublishedAtRef.current) === Date.parse(saved.published_at)
          ) {
            pendingCreatePublishedAtRef.current = null;
          }

          if (!existingId) {
            // Set the ref before React state or navigation changes so every
            // later iteration updates this same row instead of creating again.
            postIdRef.current = saved.id;
            createdPostId = saved.id;
            rememberExistingCreate(saved.id);
            newCreateValidationRef.current = { articleId: saved.id, status: "exists" };
            pendingCreatePublishedAtRef.current = null;
            if (mountedRef.current) setPostId(saved.id);
          } else if (recoveredExistingRef.current) {
            recoveredExistingRef.current.baselineUpdatedAt = saved.updated_at || null;
          }

          savedRevisionRef.current = Math.max(savedRevisionRef.current, revisionBeingSaved);
          if (mountedRef.current) {
            setSavedRevision((current) => Math.max(current, revisionBeingSaved));
          }

          const hasNewerEdits = revisionRef.current !== revisionBeingSaved;
          const hasNewerSaveIntent = saveIntentVersionRef.current !== intentVersionBeingSaved;
          if (hasNewerEdits || hasNewerSaveIntent) {
            if (mountedRef.current) setSaveState("saving");
            continue;
          }

          if (saveIntentVersionRef.current === intentVersionBeingSaved) {
            saveIntentRef.current = null;
          }
          recoveredExistingRef.current = null;

          if (createdPostId) {
            newCreateValidationRef.current = {
              articleId: createdPostId,
              status: "completed",
            };
            writeCompletedCreateTombstone(createdPostId);
          }

          if (mountedRef.current) {
            setStatus(saved.status);
            setReadingTime(saved.reading_time);
            setPublishedAt(dateTimeLocalFromIso(saved.published_at));
            setSaveState("saved");
          }
          const recoveryCleared = clearRecoveryDraft();
          if (createdPostId && !recoveryCleared && mountedRef.current) {
            setRecoveryWarning(
              "The article was saved, but its local recovery copy could not be removed. Future recovery checks its ID before using it again."
            );
          }
          if (
            createdPostId &&
            intentBeingSaved?.redirectOnCreate !== false &&
            !navigationInProgressRef.current &&
            mountedRef.current
          ) {
            navigate(`/admin/articles/${createdPostId}`, { replace: true });
          }
          return saved;
        }
      } catch (err) {
        // Keep savedRevision unchanged. The dirty indicator therefore remains
        // accurate. Keep the latest save intent so Retry Save can repeat it.
        if (mountedRef.current) {
          setError(err?.message || "Save failed.");
          setSaveState("error");
        }
        return null;
      } finally {
        if (savePromiseRef.current === runPromise) {
          savePromiseRef.current = null;
        }
      }
    });

    savePromiseRef.current = runPromise;
    return runPromise;
  }, [clearAutosaveTimer, clearRecoveryDraft, editorBlocked, isNew, loading, navigate, publishedAt]);

  useEffect(() => {
    function handleNavigationClick(event) {
      if (replayNavigationClickRef.current) {
        replayNavigationClickRef.current = false;
        return;
      }
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target instanceof Element ? event.target : null;
      const logoutButton = target?.closest(".admin-logout-btn");
      const anchor = target?.closest("a[href]");
      if (!logoutButton && !anchor) return;

      if (deletingRef.current) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        setError("Delete is in progress. Wait for it to finish before leaving this article.");
        return;
      }

      const recoveryArticleId = anchor?.dataset.recoveryArticleId;
      if (UUID_PATTERN.test(recoveryArticleId || "")) {
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        navigate(`/admin/articles/${recoveryArticleId}`);
        return;
      }

      let destinationUrl = null;
      if (anchor) {
        if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
        destinationUrl = new URL(anchor.href, window.location.href);
        if (destinationUrl.origin !== window.location.origin) return;
      }

      const hasPendingChanges =
        revisionRef.current > savedRevisionRef.current ||
        Boolean(savePromiseRef.current) ||
        Boolean(autosaveTimer.current) ||
        Boolean(saveIntentRef.current);
      if (!hasPendingChanges) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (navigationInProgressRef.current) return;

      const shouldSave = window.confirm(
        "This article has unsaved changes or a pending save action. Save the latest changes before leaving?"
      );
      if (!shouldSave) return;

      navigationInProgressRef.current = true;
      clearAutosaveTimer();

      void (async () => {
        try {
          let saved = await persist(undefined, { redirectOnCreate: false });
          while (saved && revisionRef.current > savedRevisionRef.current) {
            saved = await persist(undefined, { redirectOnCreate: false });
          }
          if (!saved || revisionRef.current > savedRevisionRef.current) return;

          if (logoutButton) {
            replayNavigationClickRef.current = true;
            logoutButton.click();
            return;
          }

          if (destinationUrl) {
            let routePath = destinationUrl.pathname;
            const basename = routerBasename();
            if (basename && (routePath === basename || routePath.startsWith(`${basename}/`))) {
              routePath = routePath.slice(basename.length) || "/";
            }
            navigate(`${routePath}${destinationUrl.search}${destinationUrl.hash}`);
          }
        } finally {
          navigationInProgressRef.current = false;
        }
      })();
    }

    document.addEventListener("click", handleNavigationClick, true);
    return () => document.removeEventListener("click", handleNavigationClick, true);
  }, [clearAutosaveTimer, navigate, persist]);

  useEffect(() => {
    function handlePopState(event) {
      const targetIndex = event.state?.idx;
      if (popRestoreRef.current && targetIndex === popRestoreRef.current.index) {
        const { resolve } = popRestoreRef.current;
        popRestoreRef.current = null;
        resolve();
        return;
      }

      const currentIndex = historyIndexRef.current;
      if (deletingRef.current) {
        if (
          Number.isInteger(targetIndex) &&
          Number.isInteger(currentIndex) &&
          targetIndex !== currentIndex
        ) {
          event.stopImmediatePropagation();
          popRestoreRef.current = { index: currentIndex, resolve: () => {} };
          window.history.go(currentIndex - targetIndex);
        } else if (Number.isInteger(targetIndex)) {
          historyIndexRef.current = targetIndex;
        }
        return;
      }
      const hasPendingChanges =
        revisionRef.current > savedRevisionRef.current ||
        Boolean(savePromiseRef.current) ||
        Boolean(autosaveTimer.current) ||
        Boolean(saveIntentRef.current);
      if (
        !hasPendingChanges ||
        !Number.isInteger(targetIndex) ||
        !Number.isInteger(currentIndex) ||
        targetIndex === currentIndex
      ) {
        if (Number.isInteger(targetIndex)) historyIndexRef.current = targetIndex;
        return;
      }

      // BrowserRouter handles popstate on window. Stop its listener until we
      // have restored this entry, saved the latest revision, and replayed it.
      event.stopImmediatePropagation();
      const shouldSave = window.confirm(
        "This article has unsaved changes or a pending save action. Save the latest changes before leaving?"
      );
      navigationInProgressRef.current = true;

      const restoreCurrentEntry = () =>
        new Promise((resolve) => {
          popRestoreRef.current = { index: currentIndex, resolve };
          window.history.go(currentIndex - targetIndex);
        });

      void (async () => {
        try {
          await restoreCurrentEntry();
          if (!shouldSave) return;

          let saved = await persist(undefined, { redirectOnCreate: false });
          while (saved && revisionRef.current > savedRevisionRef.current) {
            saved = await persist(undefined, { redirectOnCreate: false });
          }
          if (!saved || revisionRef.current > savedRevisionRef.current) return;

          // Replaying the original history delta now lets BrowserRouter handle
          // the destination with no pending editor revisions.
          historyIndexRef.current = targetIndex;
          window.history.go(targetIndex - currentIndex);
        } finally {
          navigationInProgressRef.current = false;
        }
      })();
    }

    window.addEventListener("popstate", handlePopState, true);
    return () => window.removeEventListener("popstate", handlePopState, true);
  }, [persist]);

  // Debounced autosave when editing an existing post or valid draft
  useEffect(() => {
    if (isFirstLoad.current || loading || !dirty || deletingRef.current || editorBlocked) return;
    if (!title.trim() || !isValidSlug(slug.trim().toLowerCase())) return;
    // Only auto-save drafts automatically or existing saved posts
    if (!postId && status === "PUBLISHED") return;

    clearAutosaveTimer();
    autosaveTimer.current = setTimeout(() => {
      autosaveTimer.current = null;
      void persist(undefined, { redirectOnCreate: true });
    }, 1200);

    return clearAutosaveTimer;
  }, [
    dirty,
    revision,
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
    editorBlocked,
    clearAutosaveTimer,
    persist,
  ]);

  function handleTitleChange(val) {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
    markDirty();
  }

  function handleContentChange(nextDoc) {
    setContent(nextDoc);
    if (!readingManual) {
      setReadingTime(calculateReadingTime(nextDoc));
    }
    markDirty();
  }

  function handleFieldChange(setter, value) {
    setter(value);
    markDirty();
  }

  function handleStartFreshDraft() {
    if (!window.confirm("Discard this local create recovery and start a blank article?")) return;

    if (
      !clearRecoveryDraft(
        "Browser storage is unavailable, so the recovery copy could not be discarded. Retry when storage is available."
      )
    ) {
      return;
    }

    clearAutosaveTimer();
    preserveRecoveryWithoutPendingRef.current = false;
    setNewRecoveryReady(true);
    postIdRef.current = null;
    newArticleIdRef.current = null;
    newCreateAttemptedRef.current = false;
    newCreateValidationRef.current = null;
    pendingCreatePublishedAtRef.current = null;
    recoveredExistingRef.current = null;
    saveIntentRef.current = null;
    saveIntentVersionRef.current = 0;
    revisionRef.current = 0;
    savedRevisionRef.current = 0;
    setPostId(null);
    setTitle("");
    setSlug("");
    setSlugTouched(false);
    setExcerpt("");
    setCategory(DEFAULT_CATEGORIES[0]);
    setTagsText("");
    setCoverImage("");
    setReadingTime(1);
    setReadingManual(false);
    setStatus("DRAFT");
    setPublishedAt("");
    setSeoTitle("");
    setSeoDescription("");
    setContent(EMPTY_DOC);
    setRevision(0);
    setSavedRevision(0);
    setSaveState("idle");
    setError("");
    setRecoveryArticleId(null);
  }

  function handleRetryLoad() {
    if (loading || isNew) return;
    setError("");
    setLoading(true);
    setLoadAttempt((current) => current + 1);
  }

  function handleRetryRecoveryVerification() {
    if (loading || !isNew || newRecoveryReady) return;
    setError("");
    setLoading(true);
    setLoadAttempt((current) => current + 1);
  }

  function handleDiscardFailedSaveIntent() {
    if (
      !saveIntentRef.current ||
      revisionRef.current > savedRevisionRef.current ||
      savePromiseRef.current ||
      autosaveTimer.current
    ) {
      return;
    }
    if (
      !window.confirm(
        "Discard the failed save action? The article will remain in its current saved server state."
      )
    ) {
      return;
    }
    if (
      !clearRecoveryDraft(
        "Browser storage is unavailable, so the failed save action could not be discarded. Retry when storage is available."
      )
    ) {
      return;
    }

    saveIntentRef.current = null;
    saveIntentVersionRef.current += 1;
    setError("");
    setSaveState("saved");
  }

  async function handleDelete() {
    if (!isNew && !existingArticleReady) {
      setError("Load and verify this article before deleting it.");
      return;
    }
    const deletingId = postIdRef.current;
    if (!deletingId || deletingRef.current) return;
    const hasUnsavedWork =
      revisionRef.current > savedRevisionRef.current ||
      saveState === "error" ||
      Boolean(saveIntentRef.current);
    const ok = window.confirm(
      `Permanently delete "${title || "this article"}"? This cannot be undone.${
        hasUnsavedWork ? "\n\nUnsaved edits will be permanently discarded." : ""
      }`
    );
    if (!ok) return;

    deletingRef.current = true;
    setDeleting(true);
    clearAutosaveTimer();
    try {
      // Let any already-started write settle before deleting its row.
      if (savePromiseRef.current) {
        const saved = await savePromiseRef.current;
        if (!saved) {
          setError("The pending save failed. Retry the save before deleting this article.");
          return;
        }
      }
      await deletePost(deletingId, { expectedUpdatedAt: baseUpdatedAtRef.current });
      clearRecoveryDraft();
      navigate("/admin/articles", { replace: true });
    } catch (err) {
      setError(err?.message || "Delete failed.");
    } finally {
      deletingRef.current = false;
      setDeleting(false);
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
            disabled={deleting || editorBlocked}
            onClick={() => persist("DRAFT")}
          >
            Save Draft
          </button>
          {saveState === "error" && (
            <button
              type="button"
              className="btn-secondary"
              disabled={deleting || editorBlocked}
              onClick={() => persist()}
            >
              Retry Save
            </button>
          )}
          {saveState === "error" &&
            saveIntentRef.current &&
            revision <= savedRevision &&
            !savePromiseRef.current && (
              <button
                type="button"
                className="btn-secondary"
                disabled={deleting || editorBlocked}
                onClick={handleDiscardFailedSaveIntent}
              >
                Discard failed save action
              </button>
            )}
          <button
            type="button"
            className="btn-primary"
            disabled={deleting || editorBlocked}
            onClick={() => persist(status === "PUBLISHED" ? "DRAFT" : "PUBLISHED")}
          >
            {status === "PUBLISHED" ? "Unpublish" : "Publish"}
          </button>
          {postId && (
            <button
              type="button"
              className="rte-btn is-danger"
              disabled={deleting || editorBlocked}
              onClick={handleDelete}
            >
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
      {!isNew && !existingArticleReady && (
        <button type="button" className="rte-btn" onClick={handleRetryLoad}>
          Retry Load
        </button>
      )}
      {isNew && !newRecoveryReady && (
        <button type="button" className="rte-btn" onClick={handleRetryRecoveryVerification}>
          Retry Verification
        </button>
      )}
      {recoveryWarning && (
        <div className="form-feedback is-error" role="alert">
          {recoveryWarning}
        </div>
      )}
      {recoveryArticleId && (
        <div className="form-feedback" role="status">
          <Link
            to={`/admin/articles/${recoveryArticleId}`}
            data-recovery-article-id={recoveryArticleId}
          >
            Open the saved article
          </Link>
          {isNew && (
            <button type="button" className="rte-btn" onClick={handleStartFreshDraft}>
              Discard recovery and start a blank article
            </button>
          )}
        </div>
      )}

      {previewOpen ? (
        <div className="admin-preview-shell" inert={deleting || editorBlocked}>
          <ArticleView post={previewPost} isPreview />
        </div>
      ) : (
        <div className="admin-editor-grid" inert={deleting || editorBlocked}>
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
                  handleFieldChange(setExcerpt, e.target.value);
                }}
              />
            </div>

            <div className="field">
              <span className="field-label">Content</span>
              <Suspense fallback={<p className="muted">Loading rich-text editor...</p>}>
                <RichTextEditor value={content} onChange={handleContentChange} />
              </Suspense>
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
                  handleFieldChange(
                    setSlug,
                    e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                  );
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
                  handleFieldChange(setCategory, e.target.value);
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
                  handleFieldChange(setTagsText, e.target.value);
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
                  handleFieldChange(setReadingTime, Math.max(1, Number(e.target.value) || 1));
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
                  handleFieldChange(setPublishedAt, e.target.value);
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
                  disabled={deleting}
                  onClick={() => setCoverModalOpen(true)}
                >
                  {coverImage ? "Change Cover" : "Choose / Upload Cover"}
                </button>
                {coverImage && (
                  <button
                    type="button"
                    className="rte-btn is-danger"
                    onClick={() => {
                      handleFieldChange(setCoverImage, "");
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
                  handleFieldChange(setSeoTitle, e.target.value);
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
                  handleFieldChange(setSeoDescription, e.target.value);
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
            handleFieldChange(setCoverImage, url);
            setCoverModalOpen(false);
          }}
        />
      )}
    </div>
  );
}
