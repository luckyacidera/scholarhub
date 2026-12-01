import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: "127.0.0.1", proxy: { "/api": { target: "http://localhost:5050", changeOrigin: true, ws: true }, "/health": { target: "http://localhost:5050" } } },
});
