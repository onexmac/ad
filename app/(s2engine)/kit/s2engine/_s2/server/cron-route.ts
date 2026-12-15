import { live, redis } from "@/lib/kv";

// Updatr's clock. Vercel's cron (vercel.json) calls this at each of the day's
// runs, on the minute, an hour before each edition is due, and it starts the
// GitHub run that does the work (which holds the edition until its hour). It is
// there because GitHub's own schedule is not a clock: on this repository it
// started the daily edition anywhere from on time to fifteen hours late, and
// some days not at all (8 Dec, Marcos: "Why I don't see a new edition"). The
// workflows keep their schedules as a backup; an edition run started either
// way is told it is due (--due), so the second to arrive finds the edition
// made and stops.
//
// It needs a GitHub token that can start this repository's workflows
// (fine-grained, onexmac/nerv only, Actions: read and write) in the Vercel
// project as UPDATR_GITHUB_TOKEN; without one it answers 503 and the backup
// schedules are all there is. If the project has a CRON_SECRET, Vercel sends
// it with each call and nothing else gets in. Without it, a call counts only
// on its run's own minute window and once a slot (Redis), so a stranger can
// start nothing the cron would not have.
export const dynamic = "force-dynamic";

const REPOSITORY = "onexmac/nerv";
const WINDOW_MIN = 20;

type Job = { workflow: string; /** UTC [hour, minute]; hour -1 with `every`: every N hours at the minute */ at: [number, number]; every?: number; edition?: string };

/** The day's runs, UTC; Costa Rica is UTC-6. Keep in step with vercel.json and the workflows' schedules. */
const JOBS: Record<string, Job> = {
  // 05:00 CR, the 6 am edition (pushed at 6); Mondays with the weekly audit
  morning: { workflow: "updatr.yml", at: [11, 0], edition: "morning" },
  // 12:00 CR, the 1 pm refresh (pushed at 1)
  refresh: { workflow: "updatr.yml", at: [18, 0], edition: "refresh" },
  // 18:00 CR, the 7 pm full edition (pushed at 7)
  full: { workflow: "updatr.yml", at: [0, 0], edition: "full" },
  // every four hours at :41, the s2 collector
  collect: { workflow: "updatr-s2.yml", at: [-1, 41], every: 4 },
};

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** The slot this moment belongs to, as the UTC time it started, if it started less than WINDOW_MIN ago. */
function slotOf(job: Job, now: Date): Date | null {
  const start = new Date(now);
  start.setUTCSeconds(0, 0);
  start.setUTCMinutes(job.at[1]);
  if (job.every) start.setUTCHours(now.getUTCHours() - (now.getUTCHours() % job.every));
  else start.setUTCHours(job.at[0]);
  if (start > now) start.setUTCDate(start.getUTCDate() - (job.every ? 0 : 1));
  const late = (now.getTime() - start.getTime()) / 60_000;
  return late >= 0 && late < WINDOW_MIN ? start : null;
}

export async function GET(request: Request, { params }: { params: Promise<{ run: string }> }) {
  const { run } = await params;
  const job = JOBS[run];
  if (!job) return json({ error: "no such run" }, 404);

  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) return json({ error: "not the cron" }, 401);

  const now = new Date();
  const slot = slotOf(job, now);
  if (!slot) return json({ run, started: false, why: "not its time" }, 425);

  const token = process.env.UPDATR_GITHUB_TOKEN;
  if (!token) return json({ run, started: false, why: "no UPDATR_GITHUB_TOKEN" }, 503);

  // Once a slot: the first call takes it. If the store is down the run starts
  // anyway; an edition that is already made stops itself (--due).
  if (live) {
    const took = await redis([["SET", `updatr:cron:${run}:${slot.toISOString()}`, now.toISOString(), "NX", "EX", 2 * 86_400]]).then(([r]) => r, () => "OK");
    if (took !== "OK") return json({ run, started: false, why: "already started", slot });
  }

  // Monday in Costa Rica: the morning edition carries the weekly audit.
  const monday = new Date(now.getTime() - 6 * 3_600_000).getUTCDay() === 1;
  const inputs = job.edition ? { edition: job.edition, due: "true", audit: String(job.edition === "morning" && monday) } : undefined;
  const res = await fetch(`https://api.github.com/repos/${REPOSITORY}/actions/workflows/${job.workflow}/dispatches`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "magi0s-updatr-cron",
    },
    body: JSON.stringify({ ref: "main", ...(inputs ? { inputs } : {}) }),
  });
  if (!res.ok) {
    // Give the slot back, so the next call (or a retry by hand) can start it.
    if (live) await redis([["DEL", `updatr:cron:${run}:${slot.toISOString()}`]]).catch(() => {});
    const why = (await res.text()).slice(0, 300);
    console.error(`updatr cron ${run}: GitHub said ${res.status}: ${why}`);
    return json({ run, started: false, status: res.status, why }, 502);
  }
  return json({ run, started: true, workflow: job.workflow, inputs: inputs ?? null, slot });
}
