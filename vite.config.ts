import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  root: "./client",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(path.dirname(fileURLToPath(import.meta.url)), "./client/src"),
    },
  },

  // ✅ IMPORTANT: build the frontend into dist/public (where the server expects it)
  build: {
    outDir: "../dist/public",
    emptyOutDir: true,
  },

  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: [".replit.dev"],
  },
});
