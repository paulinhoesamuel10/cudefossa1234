import express, { type Express } from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// ESM-safe __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function serveStatic(app: Express) {
  // Vite production output when using: vite build --root client
  const distPath = path.resolve(process.cwd(), "client", "dist");

  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the client build directory: ${distPath}\n` +
        `Run "npm run build" first to generate it.`,
    );
  }

  const indexHtml = path.resolve(distPath, "index.html");
  if (!fs.existsSync(indexHtml)) {
    throw new Error(
      `Found client build directory at: ${distPath} but index.html is missing.`,
    );
  }

  app.use(express.static(distPath));

  // Express 5 SPA fallback
  app.use("/{*path}", (_req, res) => {
    res.sendFile(indexHtml);
  });
}
