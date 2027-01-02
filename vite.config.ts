import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    // MapLibre alone is about 990 kB and can't be split further.
    chunkSizeWarningLimit: 1100,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // Keep the large libraries out of the app chunk: they change far
          // less often than the app, so returning visitors can reuse their
          // cached copy after a release that only touches our own code.
          groups: [
            { name: "maplibre", test: /node_modules[\\/]maplibre-gl[\\/]/ },
            // Not the glTF loader, which stays in its own on-demand chunk.
            {
              name: "three",
              test: /node_modules[\\/]three[\\/](?!examples[\\/]jsm[\\/]loaders)/,
            },
            {
              name: "vendor",
              test: /node_modules[\\/](?:react|react-dom|scheduler|zustand)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    // Component tests (src/components/__tests__/*.test.tsx) opt into a DOM
    // via a per-file `// @vitest-environment jsdom` pragma; everything else
    // (pure-helper src/**/*.test.ts, tools/*.test.mjs) keeps the default
    // node environment untouched. setupFiles only wires up jest-dom
    // matchers (toHaveAttribute etc.) — it doesn't force jsdom globally.
    setupFiles: ["./src/test/setup.ts"],
  },
});
