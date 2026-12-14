import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
  storageFrom: vi.fn(),
}));

vi.mock("./supabase.js", () => ({
  isSupabaseConfigured: true,
  MEDIA_BUCKET: "field-notes-media",
  supabase: {
    from: mocks.from,
    storage: { from: mocks.storageFrom },
  },
}));

import {
  createPost,
  fetchAdminPostById,
  updatePost,
  uploadMediaFile,
  validateMediaFile,
} from "./postsApi.js";

function makeQuery(result) {
  const query = {};
  ["select", "eq", "insert", "update", "delete", "order", "or"].forEach((method) => {
    query[method] = vi.fn(() => query);
  });
  query.maybeSingle = vi.fn().mockResolvedValue(result);
  query.single = vi.fn().mockResolvedValue(result);
  return query;
}

describe("posts API validation and errors", () => {
  beforeEach(() => {
    mocks.from.mockReset();
    mocks.storageFrom.mockReset();
  });

  it("rejects invalid article input before making a database request", async () => {
    await expect(createPost({ title: "Missing valid slug", slug: "Bad Slug" })).rejects.toThrow(
      /slug must use lowercase/i
    );
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("propagates article fetch errors to the caller", async () => {
    const error = { message: "request failed", code: "NETWORK_ERROR" };
    const query = makeQuery({ data: null, error });
    mocks.from.mockReturnValue(query);

    await expect(fetchAdminPostById("post-id")).rejects.toBe(error);
  });

  it("preserves insert errors and verifies ambiguous create retries without updating rows", async () => {
    const insertError = { code: "23505", message: "duplicate key" };
    const failedInsert = makeQuery({ data: null, error: insertError });
    mocks.from.mockReturnValueOnce(failedInsert);
    await expect(createPost({ title: "New article", slug: "new-article" })).rejects.toBe(insertError);

    const articleId = "8c2e1a51-7e1e-4d1d-a71a-234a787b37de";
    const input = {
      title: "Recovered article",
      slug: "recovered-article",
      content: { type: "doc", content: [{ type: "paragraph" }] },
    };
    const retryError = { code: "23505", message: "duplicate key" };
    const retryInsert = makeQuery({ data: null, error: retryError });
    const lookup = makeQuery({
      data: {
        id: articleId,
        title: "Different tab content",
      },
      error: null,
    });
    mocks.from.mockReturnValueOnce(retryInsert).mockReturnValueOnce(lookup);

    await expect(createPost(input, articleId)).rejects.toMatchObject({ code: "CREATE_RECOVERY_CONFLICT" });
    expect(retryInsert.update).not.toHaveBeenCalled();
  });

  it("requires an updated timestamp and reports stale update conflicts", async () => {
    await expect(updatePost("post-id", { title: "Title", slug: "title" })).rejects.toThrow(
      /verified server timestamp/i
    );
    expect(mocks.from).not.toHaveBeenCalled();

    const query = makeQuery({ data: null, error: { code: "PGRST116" } });
    mocks.from.mockReturnValue(query);
    await expect(
      updatePost(
        "post-id",
        { title: "Title", slug: "title" },
        { expectedUpdatedAt: "2026-01-01T00:00:00.000Z" }
      )
    ).rejects.toThrow(/changed on the server/i);
  });
});

describe("media file validation and upload path", () => {
  beforeEach(() => {
    mocks.storageFrom.mockReset();
  });

  it("rejects unsupported MIME types and empty files", () => {
    expect(() => validateMediaFile(new File(["x"], "image.svg", { type: "image/svg+xml" }))).toThrow(
      /unsupported image type/i
    );
    expect(() => validateMediaFile(new File([], "empty.png", { type: "image/png" }))).toThrow(
      /empty/i
    );
  });

  it("uses the validated MIME type for the stored extension", async () => {
    const bucket = {
      upload: vi.fn().mockResolvedValue({ error: null }),
      getPublicUrl: vi.fn((path) => ({ data: { publicUrl: `https://storage.invalid/${path}` } })),
    };
    mocks.storageFrom.mockReturnValue(bucket);

    const uploaded = await uploadMediaFile(
      new File(["image bytes"], "misleading.svg", { type: "image/png" })
    );

    expect(uploaded.path).toMatch(/\.png$/);
    expect(uploaded.path).not.toMatch(/\.svg$/);
    expect(bucket.upload).toHaveBeenCalledWith(
      uploaded.path,
      expect.any(File),
      expect.objectContaining({ contentType: "image/png", upsert: false })
    );
  });
});
