import { describe, expect, it } from "vitest";
import { lowlight } from "./lowlight.js";

describe("article code highlighting", () => {
  it("registers the code languages offered by the editor", () => {
    ["bash", "css", "dockerfile", "javascript", "json", "python", "sql", "typescript", "yaml"].forEach(
      (language) => expect(lowlight.registered(language)).toBe(true)
    );
  });
});
