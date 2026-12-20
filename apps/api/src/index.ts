import { ClaudeModule } from "@terramath/claude";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { neonAuthVerifier } from "./auth.ts";
import { createKeyring } from "./byok/keyring.ts";
import { db, sqlClient } from "./db/client.ts";
import { env } from "./env.ts";
import { DrizzleDrawRepository, DrizzleGenerationRepository, DrizzleTutoringRepository } from "@terramath/db/quiz";
import { withWebApp } from "./web/serve-web.ts";

// Generations, draws and tutor replies run inside this process: those of a previous process will never finish.
const interrupted = await new DrizzleGenerationRepository(db).markInterrupted();
if (interrupted > 0) console.log(`Marked ${interrupted} interrupted generation(s) as failed.`);
const interruptedDraws = await new DrizzleDrawRepository(db).markInterrupted();
if (interruptedDraws > 0) console.log(`Marked ${interruptedDraws} interrupted draw(s) as failed.`);
const interruptedReplies = await new DrizzleTutoringRepository(db).markInterrupted();
if (interruptedReplies > 0) console.log(`Marked ${interruptedReplies} interrupted tutor reply(ies) as failed.`);

const app = createApp({
  db,
  verifyToken: neonAuthVerifier(env.NEON_AUTH_URL),
  ping: () => sqlClient`select 1`,
  keyring: createKeyring(env.BYOK_MASTER_KEYS),
  verifyAnthropicKey: (key) => ClaudeModule.verifyKey(key),
  // The app depends on the domain's ports; Claude is plugged in here, one module per task.
  createWriter: (apiKey, meter) => new ClaudeModule({ apiKey, meter }).questionWriting(),
  createTutor: (apiKey, meter) => new ClaudeModule({ apiKey, meter }).tutoring(),
  // runGeneration, runDraw and runTutoringReply store their own failures; this only catches a failure to store one.
  runInBackground: (task) => {
    task().catch((e: unknown) => console.error("[background] task failed:", e));
  },
});

// Production: the same service also serves the built web app (one origin, no CORS).
let fetchHandler = app.fetch;
if (env.WEB_DIST_DIR) {
  const webRoot = resolve(env.WEB_DIST_DIR);
  if (!existsSync(resolve(webRoot, "index.html"))) {
    throw new Error(`WEB_DIST_DIR: no index.html in ${webRoot}. Build the web app first.`);
  }
  fetchHandler = withWebApp(app, webRoot).fetch;
}

const server = serve({ fetch: fetchHandler, port: env.PORT }, (info) => {
  console.log(`TerraMath → http://localhost:${info.port}${env.WEB_DIST_DIR ? "" : "/api"}`);
});

// Close the Postgres pool cleanly (useful with `tsx watch`, which restarts often).
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    server.close();
    void sqlClient.end({ timeout: 5 }).finally(() => process.exit(0));
  });
}
