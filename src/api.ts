// Client for the ResearchMind API (FastAPI, researchmind repository). In development Vite proxies
// /api to http://localhost:8000; in the single-command demo FastAPI serves this app itself.

export type AgentStatus = "done" | "running" | "waiting";
export type Agent = { id: string; name: string; status: AgentStatus; detail: string; warning: string; time: string };
export type Label = "supported" | "partial" | "unsupported";

export type RunSummary = {
  id: string; question: string; created: string; papers: number; model: string; claims: number; supported: number;
  group: "Today" | "Yesterday" | "Previous 7 days" | "Older"; date: string; model_short: string;
  featured: boolean; example: boolean;  // pinned by the user / an example that comes with the project
};

export type Message = {
  role: "user" | "assistant"; text: string; insufficient?: boolean;
  counts?: { supported?: number; partial?: number; unsupported?: number };
};

export type Paper = {
  n: number; id: string; title: string; authors: string; year: number | null; citations: number | null;
  source: string; url: string | null; pdf: string | null; abstract: string; score: string; mine: boolean;
};

export type Claim = {
  id: number; text: string; label: Label; reason: string; sources: number[];
  passages: { id: string; section: string; text: string }[];
};

export type Run = {
  id: string; question: string; created: string; model: string; model_name: string; updated: boolean; incomplete: boolean; example: boolean; featured: boolean;
  elapsed: string; agents: Agent[];
  metrics: {
    found: number; selected: number; full_text: number; passages: number; supported: number; claims: number;
    supported_pct: number; revisions: number; max_revisions: number | null; time: string; words: number; mine: number;
  };
  summary: { title: string; paragraphs: string[] }[];
  papers: Paper[];
  comparison: { header: string[]; rows: string[][]; observations: string[] };
  verification: {
    counts: Record<Label, number>; coverage: string;
    groups: { section: string; coverage: string; claims: Claim[] }[];
  };
  reader: { title: string; authors: string; year: number | null; problem: string; method: string; dataset: string;
    metrics: string; findings: string }[];
  log: { time: string; agent: string; text: string }[];
  conversation: Message[];
};

export type Model = { id: string; name: string; short: string; about: string; limit: number; remaining: number; has_key: boolean };
export type ModelsInfo = { current: string; models: Model[]; settings: { length: string; max_papers: number; max_revisions: number } };
export type Job = { id: string; kind: string; status: "running" | "done" | "error"; agents: Agent[]; elapsed: string;
  run_id: string | null; error: string; notice: string;
  question: string; target: string | null; started: number };
export type SourceInfo = { id: string; title: string; kind: "PDF" | "Link"; status: "ready" };

/** An HTTP error from the API; `status` is 0 when the server could not be reached at all. */
export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, init);
  } catch {
    throw new ApiError("The ResearchMind server could not be reached.", 0);
  }
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = await res.json();
      if (body?.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch { /* not JSON */ }
    throw new ApiError(detail, res.status);
  }
  return res.json() as Promise<T>;
}

const json = (method: string, body: unknown): RequestInit => ({
  method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

export const api = {
  models: () => call<ModelsInfo>("/models"),
  runs: () => call<RunSummary[]>("/runs"),
  run: (id: string) => call<Run>(`/runs/${encodeURIComponent(id)}`),
  rename: (id: string, title: string) => call(`/runs/${encodeURIComponent(id)}/rename`, json("POST", { title })),
  remove: (id: string) => call(`/runs/${encodeURIComponent(id)}`, { method: "DELETE" }),
  featured: () => call<RunSummary[]>("/featured"),
  feature: (id: string, featured: boolean) => call(`/runs/${encodeURIComponent(id)}/feature`, json("POST", { featured })),
  research: (body: { question: string; model: string; length: string; max_papers: number; max_revisions: number;
    source_ids: string[]; only_mine: boolean; fresh: boolean; title: string }) => call<{ job_id: string }>("/research", json("POST", body)),
  job: (id: string) => call<Job>(`/jobs/${id}`),
  activeJob: () => call<{ job: Job | null }>("/jobs/active"),
  ask: (id: string, text: string, model: string) =>
    call<{ run: Run; notice: string }>(`/runs/${encodeURIComponent(id)}/ask`, json("POST", { text, model })),
  addSources: (id: string, source_ids: string[], model: string) =>
    call<{ job_id: string }>(`/runs/${encodeURIComponent(id)}/sources`, json("POST", { source_ids, model })),
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return call<SourceInfo>("/sources/upload", { method: "POST", body: form });
  },
  link: (link: string) => call<SourceInfo>("/sources/link", json("POST", { link })),
  exportUrl: (id: string, kind: "md" | "pdf" | "bib") => `/api/runs/${encodeURIComponent(id)}/export/${kind}`,
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Polls a background job until it ends. A failed poll (Wi-Fi drop, server busy) is retried with a
 * growing pause for about two minutes, and `onConnection(false)` lets the interface say so; the job
 * keeps running on the server meanwhile. A 404 means the server restarted and the job is gone.
 */
export async function waitForJob(id: string, onUpdate: (job: Job) => void,
  onConnection: (ok: boolean) => void = () => undefined): Promise<Job> {
  let failures = 0;
  for (;;) {
    try {
      const job = await api.job(id);
      if (failures) onConnection(true);
      failures = 0;
      onUpdate(job);
      if (job.status !== "running") return job;
      await sleep(900);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) {
        throw new ApiError("The server was restarted, so this research stopped. Please start it again.", 404);
      }
      failures += 1;
      if (failures > 20) throw new ApiError("The connection to the server was lost. Check that it is running, then reload the page.", 0);
      onConnection(false);
      await sleep(Math.min(1000 * failures, 8000));
    }
  }
}
