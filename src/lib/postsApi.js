import { MEDIA_BUCKET, isSupabaseConfigured, supabase } from "./supabase.js";
import { calculateReadingTime, isValidSlug } from "./tiptapUtils.js";

const LIST_COLUMNS =
  "id, title, slug, excerpt, category, tags, cover_image, reading_time, status, published_at, created_at, updated_at";

const FULL_COLUMNS = `${LIST_COLUMNS}, content, seo_title, seo_description`;

const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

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

export async function createPost(input) {
  const client = requireClient();
  const payload = sanitizePostPayload(input);
  const { data, error } = await client
    .from("posts")
    .insert(payload)
    .select(FULL_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function updatePost(id, input) {
  const client = requireClient();
  const payload = sanitizePostPayload(input);
  const { data, error } = await client
    .from("posts")
    .update(payload)
    .eq("id", id)
    .select(FULL_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function deletePost(id) {
  const client = requireClient();
  const { error } = await client.from("posts").delete().eq("id", id);
  if (error) throw error;
}

export function validateMediaFile(file) {
  if (!file) throw new Error("Please select an image file.");
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Unsupported image type. Use PNG, JPG, JPEG, or WebP.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds the 5 MB file size limit.");
  }
}

export async function uploadMediaFile(file) {
  validateMediaFile(file);
  const client = requireClient();

  const ext = file.name.split(".").pop()?.toLowerCase() || "png";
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

  async function walk(prefix = "") {
    const { data, error } = await client.storage.from(MEDIA_BUCKET).list(prefix, {
      limit: 100,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error) throw error;

    const files = [];
    for (const item of data || []) {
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

export async function deleteMediaFile(path) {
  const client = requireClient();
  const { error } = await client.storage.from(MEDIA_BUCKET).remove([path]);
  if (error) throw error;
}
