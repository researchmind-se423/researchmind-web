import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// The ResearchMind API (FastAPI, in the researchmind repository) runs on port 8000.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  server: { port: 5173, proxy: { "/api": "http://localhost:8000" } },
});
