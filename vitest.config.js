import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.js"],
      clearMocks: true,
      restoreMocks: true,
      unstubEnvs: true,
      coverage: {
        provider: "v8",
        reporter: ["text", "html"],
        include: [
          "src/App.jsx",
          "src/components/AppErrorBoundary.jsx",
          "src/components/ArticleView.jsx",
          "src/components/ContactForm.jsx",
          "src/components/ProtectedRoute.jsx",
          "src/contexts/AuthContext.jsx",
          "src/lib/pageMetadata.js",
          "src/lib/postsApi.js",
          "src/lib/tiptapRenderer.jsx",
          "src/lib/tiptapUtils.js",
        ],
        exclude: ["src/**/*.test.{js,jsx}", "src/test/**"],
      },
    },
  })
);
