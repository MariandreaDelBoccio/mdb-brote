import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.NODE_ENV === "production" ? "/mdb-brote/" : "/",
  plugins: [react()],
  server: { port: 5188, strictPort: true },
});
