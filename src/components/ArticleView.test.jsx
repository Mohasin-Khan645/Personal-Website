import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import ArticleView from "./ArticleView.jsx";
import { sanitizeArticleUrl } from "../lib/tiptapUtils.js";

describe("article rendering safety", () => {
  it("renders text but rejects unsafe links, images, and arbitrary HTML-like nodes", () => {
    const post = {
      title: "Safe article",
      status: "PUBLISHED",
      cover_image: "javascript:alert(1)",
      tags: [],
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "unsafe link text",
                marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
              },
            ],
          },
          { type: "image", attrs: { src: "data:text/html,<script>alert(1)</script>" } },
          { type: "script", content: [{ type: "text", text: "alert(1)" }] },
        ],
      },
    };

    const { container } = render(
      <MemoryRouter>
        <ArticleView post={post} />
      </MemoryRouter>
    );

    expect(screen.getByText("unsafe link text")).toBeTruthy();
    expect(container.querySelector("a[href^='javascript:']")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("script")).toBeNull();
  });

  it("allows safe web URLs and blocks executable protocols", () => {
    expect(sanitizeArticleUrl("https://example.com/article")).toBe("https://example.com/article");
    expect(sanitizeArticleUrl("javascript:alert(1)")).toBe("");
    expect(sanitizeArticleUrl("data:text/html,<script>alert(1)</script>")).toBe("");
    expect(sanitizeArticleUrl("http://example.com/image.jpg", { image: true })).toBe(
      "http://example.com/image.jpg"
    );
    expect(sanitizeArticleUrl("javascript:alert(1)", { image: true })).toBe("");
  });
});
