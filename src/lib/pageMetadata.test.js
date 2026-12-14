import { afterEach, describe, expect, it } from "vitest";
import { applyPageMetadata } from "./pageMetadata.js";

describe("applyPageMetadata", () => {
  afterEach(() => {
    document.head.innerHTML = "";
    document.title = "";
  });

  it("sets page metadata and restores the prior head values on cleanup", () => {
    document.head.innerHTML = `
      <title>Homepage</title>
      <link rel="canonical" href="https://mohasinkhan.com.np">
      <meta name="description" content="Home description">
      <meta property="og:url" content="https://mohasinkhan.com.np">
      <meta property="og:title" content="Home title">
      <meta property="og:description" content="Home description">
      <meta name="twitter:title" content="Home title">
      <meta name="twitter:description" content="Home description">
    `;
    document.title = "Homepage";

    const restore = applyPageMetadata({
      title: "Article title",
      description: "Article description",
      url: "https://mohasinkhan.com.np/field-notes/example",
    });

    expect(document.title).toBe("Article title");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://mohasinkhan.com.np/field-notes/example"
    );
    expect(document.querySelector('meta[property="og:url"]')?.getAttribute("content")).toBe(
      "https://mohasinkhan.com.np/field-notes/example"
    );
    expect(document.querySelector('meta[name="twitter:description"]')?.getAttribute("content")).toBe(
      "Article description"
    );

    restore();

    expect(document.title).toBe("Homepage");
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute("href")).toBe(
      "https://mohasinkhan.com.np"
    );
    expect(document.querySelector('meta[property="og:title"]')?.getAttribute("content")).toBe(
      "Home title"
    );
  });

  it("removes metadata elements it created when the page unmounts", () => {
    document.head.innerHTML = "";
    const restore = applyPageMetadata({ title: "New page", description: "New", url: "/new" });
    expect(document.querySelector('link[rel="canonical"]')).toBeTruthy();
    restore();
    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('meta[property="og:url"]')).toBeNull();
  });
});
