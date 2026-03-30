import "dotenv/config";
import express from "express";
import cors from "cors";
import { configure, tasks, runs } from "@trigger.dev/sdk/v3";
import { WebhookPayloadSchema, type WebhookResult } from "./types.js";

const accessToken = process.env.TRIGGER_ACCESS_TOKEN;
if (!accessToken) throw new Error("TRIGGER_ACCESS_TOKEN is not set");

configure({ secretKey: accessToken });

const app = express();
app.use(
  cors({
    origin: "*",
    methods: ["POST", "OPTIONS"],
    allowedHeaders: ["authorization", "x-client-info", "apikey", "content-type"],
  })
);
app.use(express.json());

const PORT = process.env.PORT || 3000;
const TERMINAL_STATUSES = new Set(["COMPLETED", "FAILED", "CRASHED", "CANCELED", "TIMED_OUT", "SYSTEM_FAILURE"]);

app.post("/enrich", async (req, res) => {
  const parsed = WebhookPayloadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
    return;
  }

  const taskId = (req.query.taskId as string) || "apollo-enrichment-pipeline";
  const payload = parsed.data;
  console.log(`[enrich] Received request for ${payload.companies.length} companies, task: ${taskId}`);

  try {
    const triggered = await tasks.trigger(taskId, payload);
    console.log(`[enrich] Run started: ${triggered.id}`);

    for await (const run of runs.subscribeToRun(triggered.id)) {
      console.log(`[enrich] Status: ${run.status}`);

      if (TERMINAL_STATUSES.has(run.status)) {
        if (run.status !== "COMPLETED") {
          res.status(500).json({ error: `Task failed with status: ${run.status}`, runId: triggered.id });
          return;
        }
        const result = run.output as WebhookResult;
        console.log(`[enrich] Done — ${result.contactsEnriched} contacts enriched`);
        res.json(result);
        return;
      }
    }
  } catch (err) {
    console.error("[enrich] Unexpected error:", err);
    res.status(500).json({ error: `Unexpected error: ${String(err)}` });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`POST http://localhost:${PORT}/enrich`);
});
