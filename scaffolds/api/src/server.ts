import { serve } from "@hono/node-server";
import { app } from "./app.ts";

serve({ fetch: app.fetch, port: 3000 }, ({ port }) => {
  console.info(`API: http://localhost:${port}`);
});
