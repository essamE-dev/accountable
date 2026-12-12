import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? "8000";
const webPort = process.env.ACCOUNTABLE_WEB_PORT ?? "5173";

export default defineConfig({
  plugins: [react()],
  // Keep Vite's cache out of the project folder. When the project sits in a synced folder
  // (OneDrive, Dropbox), the sync app renames the freshly built `deps` folder ("deps 2"),
  // the browser gets 504s for every dependency and the app loads as a blank page.
  // One cache per port, so `npm run dev` and the e2e server don't rebuild each other's.
  cacheDir: join(tmpdir(), `accountable-vite-${webPort}`),
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  server: {
    port: Number(webPort),
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${apiPort}` },
  },
});
