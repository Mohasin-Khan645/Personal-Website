import { MEDIA_BUCKET, isSupabaseConfigured, supabase } from "./supabase.js";
import { calculateReadingTime, isValidSlug } from "./tiptapUtils.js";

const LIST_COLUMNS =
  "id, title, slug, excerpt, category, tags, cover_image, reading_time, status, published_at, created_at, updated_at";

const FULL_COLUMNS = `${LIST_COLUMNS}, content, seo_title, seo_description`;

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const IMAGE_EXTENSION_BY_TYPE = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MEDIA_LIST_PAGE_SIZE = 100;

function requireClient() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY."
    );
  }
  return supabase;
}

export async function fetchPublishedPosts({ limit, category, search } = {}) {
  const client = requireClient();
  let query = client
    .from("posts")
    .select(LIST_COLUMNS)
    .eq("status", "PUBLISHED")
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (category && category !== "ALL") {
    query = query.eq("category", category);
  }

  if (search && search.trim()) {
    const q = search.trim();
    query = query.or(`title.ilike.%${q}%,excerpt.ilike.%${q}%`);
  }

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function fetchPublishedPostBySlug(slug) {
  const client = requireClient();
  const { data, error } = await client
    .from("posts")
    .select(FULL_COLUMNS)
    .eq("slug", slug)
    .eq("status", "PUBLISHED")
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function fetchAdminPosts() {
  const client = requireClient();
  const { data, error } = await client
    .from("posts")
    .select(LIST_COLUMNS)
    .order("updated_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function fetchAdminPostById(id) {
  const client = requireClient();
  const { data, error } = await client
    .from("posts")
    .select(FULL_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

function sanitizePostPayload(input) {
  const title = (input.title || "").trim();
  const slug = (input.slug || "").trim().toLowerCase();

  if (!title) {
    throw new Error("Article title is required.");
  }
  if (!isValidSlug(slug)) {
    throw new Error("Slug must use lowercase letters, numbers, and hyphens only.");
  }

  const status = input.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  const content = input.content || { type: "doc", content: [{ type: "paragraph" }] };
  const readingTime = input.reading_time
    ? Math.max(1, Number(input.reading_time) || 1)
    : calculateReadingTime(content);

  return {
    title,
    slug,
    excerpt: (input.excerpt || "").trim(),
    content,
    category: (input.category || "Engineering Thoughts").trim(),
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    cover_image: input.cover_image ? String(input.cover_image).trim() : null,
    reading_time: readingTime,
    status,
    seo_title: input.seo_title ? String(input.seo_title).trim() : null,
    seo_description: input.seo_description ? String(input.seo_description).trim() : null,
    published_at:
      status === "PUBLISHED" ? input.published_at || new Date().toISOString() : input.published_at || null,
  };
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function matchesCreatePayload(existing, payload) {
  return Object.entries(payload).every(([key, expected]) => {
    const actual = existing[key];
    if (key === "published_at" && expected && actual) {
      const expectedTime = Date.parse(expected);
      const actualTime = Date.parse(actual);
      return Number.isFinite(expectedTime) && expectedTime === actualTime;
    }
    if (expected && typeof expected === "object") {
      return stableJson(expected) === stableJson(actual);
    }
    return expected === actual;
  });
}

export async function createPost(input, idempotencyId) {
  const client = requireClient();
  if (idempotencyId && input?.status === "PUBLISHED" && !input.published_at) {
    throw new Error("A stable publication timestamp is required for a recoverable published article create.");
  }
  const payload = sanitizePostPayload(input);
  if (idempotencyId) payload.id = idempotencyId;

  try {
    const { data, error } = await client
      .from("posts")
      .insert(payload)
      .select(FULL_COLUMNS)
      .single();

    if (error) throw error;
    if (!data?.id) throw new Error("Article creation returned no article ID.");
    return data;
  } catch (createError) {
    if (!idempotencyId) throw createError;

    // A request can commit on the server and lose its response. Treat a row
    // with the same ID as this create only when its saved payload matches the
    // exact payload that was sent. Never overwrite a competing tab's version.
    let existing;
    try {
      const { data, error } = await client
        .from("posts")
        .select(FULL_COLUMNS)
        .eq("id", idempotencyId)
        .maybeSingle();
      if (error) throw error;
      existing = data;
    } catch {
      throw new Error(
        "The create result is ambiguous and the article could not be verified. No update was applied; the local draft and retry ID are retained. Retry when the server is available."
      );
    }

    if (existing?.id === idempotencyId) {
      if (matchesCreatePayload(existing, payload)) return existing;
      const conflict = new Error(
        "An article already exists for this create ID with different content. No update was applied; the local recovery copy is retained for conflict resolution."
      );
      conflict.code = "CREATE_RECOVERY_CONFLICT";
      throw conflict;
    }
    throw createError;
  }
}

export async function updatePost(id, input, { expectedUpdatedAt } = {}) {
  const client = requireClient();
  if (typeof expectedUpdatedAt !== "string" || !expectedUpdatedAt) {
    throw new Error("A verified server timestamp is required before updating an article.");
  }
  const payload = sanitizePostPayload(input);
  let query = client
    .from("posts")
    .update(payload)
    .eq("id", id)
    .eq("updated_at", expectedUpdatedAt);

  const { data, error } = await query.select(FULL_COLUMNS).single();

  if (error) {
    if (error.code === "PGRST116") {
      throw new Error(
        "The article changed on the server while you were editing. No update was applied. Reload the article to review the newer version; your local recovery copy is retained."
      );
    }
    throw error;
  }
  return data;
}

export async function deletePost(id, { expectedUpdatedAt } = {}) {
  const client = requireClient();
  if (typeof expectedUpdatedAt !== "string" || !expectedUpdatedAt) {
    throw new Error("A verified server timestamp is required before deleting an article.");
  }
  const { data, error } = await client
    .from("posts")
    .delete()
    .eq("id", id)
    .eq("updated_at", expectedUpdatedAt)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    const conflict = new Error(
      "The article changed, no longer exists, or could not be deleted with the current permissions. Reload the article list before trying again."
    );
    conflict.code = "POST_DELETE_CONFLICT";
    throw conflict;
  }
}

export function validateMediaFile(file) {
  if (!file) throw new Error("Please select an image file.");
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Unsupported image type. Use PNG, JPG, JPEG, or WebP.");
  }
  if (file.size <= 0) {
    throw new Error("The selected image file is empty.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds the 5 MB file size limit.");
  }
}

export async function uploadMediaFile(file) {
  validateMediaFile(file);
  const client = requireClient();

  const ext = IMAGE_EXTENSION_BY_TYPE[file.type];
  const baseName = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "image";

  const now = new Date();
  const folder = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const path = `${folder}/${Date.now()}-${baseName}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = client.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return {
    name: file.name,
    path,
    publicUrl: data.publicUrl,
  };
}

export async function listMediaFiles() {
  const client = requireClient();

  async function listFolderEntries(prefix) {
    const entries = [];
    let offset = 0;

    while (true) {
      const { data, error } = await client.storage.from(MEDIA_BUCKET).list(prefix, {
        limit: MEDIA_LIST_PAGE_SIZE,
        offset,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error) throw error;

      const page = data || [];
      entries.push(...page);
      if (page.length < MEDIA_LIST_PAGE_SIZE) break;
      offset += page.length;
    }

    return entries;
  }

  async function walk(prefix = "") {
    const files = [];
    for (const item of await listFolderEntries(prefix)) {
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id === null) {
        const nested = await walk(fullPath);
        files.push(...nested);
      } else if (item.name !== ".emptyFolderPlaceholder") {
        const { data: urlData } = client.storage.from(MEDIA_BUCKET).getPublicUrl(fullPath);
        files.push({
          id: item.id,
          name: item.name,
          path: fullPath,
          size: item.metadata?.size || 0,
          createdAt: item.created_at,
          publicUrl: urlData.publicUrl,
        });
      }
    }
    return files;
  }

  const all = await walk("");
  return all.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
}
