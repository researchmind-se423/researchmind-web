import { useEffect, useMemo, useRef, useState } from "react";
import { api, waitForJob, type Agent, type Message, type Model, type Run, type RunSummary } from "./api";

type IconName =
  | "spark" | "search" | "settings" | "download" | "file" | "chevron" | "external" | "check" | "clock" | "book"
  | "filter" | "copy" | "arrow" | "sidebar" | "plus" | "send" | "link" | "plan" | "layers" | "eye" | "columns"
  | "pen" | "shield" | "more" | "close" | "refresh" | "star";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    spark: <><path d="m12 3-1.15 3.85L7 8l3.85 1.15L12 13l1.15-3.85L17 8l-3.85-1.15L12 3Z"/><path d="m5 14-.65 2.35L2 17l2.35.65L5 20l.65-2.35L8 17l-2.35-.65L5 14Z"/><path d="m18 14-.55 1.95-1.95.55 1.95.55L18 19l.55-1.95 1.95-.55-1.95-.55L18 14Z"/></>,
    search: <><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V21h-4v-.08A1.7 1.7 0 0 0 8.97 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15 1.7 1.7 0 0 0 3.08 14H3v-4h.08A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 8.97 4.6 1.7 1.7 0 0 0 10 3.08V3h4v.08A1.7 1.7 0 0 0 15.03 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9 1.7 1.7 0 0 0 20.92 10H21v4h-.08A1.7 1.7 0 0 0 19.4 15Z"/></>,
    download: <><path d="M12 3v11"/><path d="m8 10 4 4 4-4"/><path d="M5 18v2h14v-2"/></>,
    file: <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4"/><path d="M9 13h6M9 17h6"/></>,
    chevron: <path d="m8 10 4 4 4-4"/>,
    external: <><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v7H4V6h7"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    star: <path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9L12 3.5Z"/>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    book: <><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H11v17H7.5A3.5 3.5 0 0 0 4 22z"/><path d="M20 5.5A3.5 3.5 0 0 0 16.5 2H13v17h3.5A3.5 3.5 0 0 1 20 22z"/></>,
    filter: <path d="M4 5h16l-6 7v6l-4 2v-8z"/>,
    copy: <><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/></>,
    arrow: <><path d="M5 12h14"/><path d="m15 8 4 4-4 4"/></>,
    sidebar: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    send: <><path d="M12 19V5"/><path d="m6 11 6-6 6 6"/></>,
    link: <><path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1"/><path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1"/></>,
    plan: <><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></>,
    layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
    columns: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></>,
    pen: <><path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/></>,
    shield: <><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></>,
    more: <><circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/></>,
    close: <path d="M6 6l12 12M18 6 6 18"/>,
    refresh: <><path d="M20 11a8 8 0 1 0-2.34 5.66"/><path d="M20 4v7h-7"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const examples = [
  "How is contrastive learning used for medical image segmentation with limited labels?",
  "What retrieval-augmented generation methods reduce hallucination in LLMs?",
  "How are graph neural networks applied to traffic forecasting?",
];
const exampleTopics = [
  { tag: "Medical imaging", color: "blue", icon: "eye" as IconName },
  { tag: "Language models", color: "purple", icon: "spark" as IconName },
  { tag: "Graph learning", color: "green", icon: "layers" as IconName },
];

// Each agent has its own icon and colour, like the output types in NotebookLM's Studio.
const AGENTS: { name: string; icon: IconName; color: string; does: string }[] = [
  { name: "Planner", icon: "plan", color: "blue", does: "Plans the searches" },
  { name: "Search", icon: "search", color: "cyan", does: "Finds and ranks papers" },
  { name: "Ingest", icon: "layers", color: "orange", does: "Reads the full texts" },
  { name: "Reader", icon: "eye", color: "yellow", does: "Extracts the evidence" },
  { name: "Comparison", icon: "columns", color: "pink", does: "Compares the papers" },
  { name: "Writer", icon: "pen", color: "purple", does: "Writes a cited summary" },
  { name: "Critic", icon: "shield", color: "green", does: "Verifies every claim" },
];
const topicColors = ["blue", "green", "pink", "purple", "cyan", "yellow", "orange"];
const coverColors = ["blue", "purple", "green", "teal", "rose", "amber"];  // featured card covers
const topicIcons: IconName[] = ["book", "spark", "layers", "eye", "columns", "search", "shield"];
const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

const tabs = ["Summary", "Papers", "Comparison", "Verification", "Reader details", "Run log"];
const tabSlug = (tab: string) => tab.toLowerCase().replace(/\s+/g, "-");
const tabIcons: Record<string, IconName> = { Summary: "pen", Papers: "book", Comparison: "columns", Verification: "shield", "Reader details": "eye", "Run log": "clock" };
const lengths = { Short: "short", Medium: "medium", Long: "long" } as const;
type LengthName = keyof typeof lengths;
const lengthInfo: Record<LengthName, { words: string; icon: IconName; color: string }> = {
  Short: { words: "~300 words", icon: "plan", color: "blue" },
  Medium: { words: "~600 words", icon: "book", color: "green" },
  Long: { words: "~1,000 words", icon: "layers", color: "purple" },
};

type SourceStatus = "processing" | "ready" | "failed";
type UserSource = { id: string; paperId?: string; title: string; kind: "PDF" | "Link"; status: SourceStatus };
type ActiveJob = { kind: "research" | "sources"; question: string; agents: Agent[]; elapsed: string };

const blankAgents: Agent[] = AGENTS.map(({ name }, i) => ({
  id: name.toLowerCase(), name, status: i === 0 ? "running" : "waiting", detail: "", warning: "", time: "",
}));

/** Milliseconds as "43s" or "4:52", the format the server uses for finished runs. */
function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function StatusPill({ children, status = "supported" }: { children: React.ReactNode; status?: "supported" | "partial" | "unsupported" }) {
  return <span className={`rm-status ${status}`}>
    {status === "supported" ? <Icon name="check" size={13}/> : <b>{status === "partial" ? "!" : "×"}</b>}
    {children}
  </span>;
}

function download(url: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = "";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Text with [n] citations turned into clickable citation badges. */
function Cited({ text, onCite }: { text: string; onCite?: (n: number) => void }) {
  return <>{text.split(/(\[\d+\])/).map((part, i) => {
    const m = /^\[(\d+)\]$/.exec(part);
    return m ? <Citation key={i} n={+m[1]} onCite={onCite}/> : part;
  })}</>;
}

function Citation({ n, onCite }: { n: number; onCite?: (n: number) => void }) {
  return <button className="rm-cite" title={`View paper ${n}`} onClick={() => onCite?.(n)}>{n}</button>;
}

function AgentIcon({ index, size = 34, done }: { index: number; size?: number; done?: boolean }) {
  const agent = AGENTS[index];
  return <span className={`rm-tile ${agent.color}`} style={{ width: size, height: size }}>
    <Icon name={done ? "check" : agent.icon} size={Math.round(size * 0.5)}/>
  </span>;
}

/** The seven agents with their state; used in the Sources panel and while a research runs. */
function AgentTimeline({ agents, compact, runningTime }: { agents: Agent[]; compact?: boolean; runningTime?: string }) {
  return <ol className={`rm-timeline ${compact ? "compact" : ""}`}>
    {agents.map((agent, i) => {
      const done = agent.status === "done";
      const current = agent.status === "running";
      return <li key={agent.id} className={done ? "done" : current ? "current" : "waiting"}>
        <AgentIcon index={i} size={compact ? 30 : 40}/>
        <div>
          <strong>{agent.name}</strong>
          <span>{current ? `${AGENTS[i].does}…` : done ? (agent.detail || AGENTS[i].does) : AGENTS[i].does}</span>
          {done && agent.warning && <em>{agent.warning}</em>}
        </div>
        <small className="rm-timeline-state">{done ? <><Icon name="check" size={12}/>{agent.time}</> : current ? <><i className="rm-spinner"/>{runningTime ? `Running · ${runningTime}` : "Running"}</> : "Waiting"}</small>
      </li>;
    })}
  </ol>;
}

/** Closes a popover on a click outside it (`inside` says what counts as inside) or on Escape. */
function useDismiss(open: boolean, close: () => void, inside: (target: Element) => boolean) {
  const latest = useRef({ close, inside });
  latest.current = { close, inside };
  useEffect(() => {
    if (!open) return;
    const down = (event: PointerEvent) => {
      if (event.target instanceof Element && !latest.current.inside(event.target)) latest.current.close();
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") latest.current.close(); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
}

/** A modal in the app's own style (the browser's prompt/confirm boxes do not match it). Escape,
 * Cancel and a click on the backdrop close it. */
function Dialog({ title, children, actions, onClose, onSubmit }: {
  title: string; children: React.ReactNode; actions: React.ReactNode; onClose: () => void; onSubmit: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  return <dialog ref={box} className="rm-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === box.current) onClose(); }}>
    <form method="dialog" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <h2>{title}</h2>
      {children}
      <div className="rm-dialog-actions">
        <button type="button" className="rm-text-button" onClick={onClose}>Cancel</button>
        {actions}
      </div>
    </form>
  </dialog>;
}

/** A title that is edited in place, as in NotebookLM: Enter or leaving the field saves, Escape cancels. */
function TitleField({ value, placeholder, onSave }: { value: string; placeholder: string; onSave: (value: string) => void }) {
  const [text, setText] = useState(value);
  const cancelled = useRef(false);
  useEffect(() => setText(value), [value]);
  return <input className="rm-title-input" value={text} placeholder={placeholder} aria-label="Research title" title="Click to rename"
    onChange={(event) => setText(event.target.value)}
    onFocus={(event) => event.target.select()}
    onKeyDown={(event) => {
      if (event.key === "Enter") event.currentTarget.blur();
      if (event.key === "Escape") { cancelled.current = true; event.currentTarget.blur(); }
    }}
    onBlur={() => {
      const next = text.trim();
      if (cancelled.current) { cancelled.current = false; setText(value); return; }
      if (next !== value) onSave(next);
      if (!next) setText(value);  // an empty name keeps the old one (a draft simply stays untitled)
    }}/>;
}

function Composer({
  value, setValue, onSubmit, placeholder, models, selectedModel, onSelectModel, disabled, hint,
}: {
  value: string; setValue: (value: string) => void; onSubmit: () => void; placeholder: string;
  models: Model[]; selectedModel: string; onSelectModel: (model: string) => void; disabled?: boolean; hint?: string;
}) {
  const [modelOpen, setModelOpen] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const modelBox = useRef<HTMLDivElement>(null);
  useDismiss(modelOpen, () => setModelOpen(false), (target) => Boolean(modelBox.current?.contains(target)));
  const current = models.find((model) => model.id === selectedModel);
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [value]);
  const canSend = Boolean(value.trim()) && !disabled;
  return <div className="rm-composer">
    <textarea ref={area} rows={1} value={value} onChange={(event) => setValue(event.target.value)}
      onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); if (canSend) onSubmit(); } }} placeholder={placeholder}/>
    <div className="rm-composer-side">
      {hint && <span className="rm-composer-hint">{hint}</span>}
      <div className="rm-model" ref={modelBox}>
        <button className="rm-model-button" onClick={() => setModelOpen(!modelOpen)}><span className="rm-dot"/>{current?.short ?? "Model"}<Icon name="chevron" size={14}/></button>
        {modelOpen && <div className="rm-popover rm-model-menu">
          <div className="rm-popover-head"><strong>Model</strong><span>Falls back automatically when a quota runs out</span></div>
          {models.map((model) => {
            const unavailable = !model.has_key || model.remaining <= 0;
            return <button key={model.id} disabled={unavailable} className={selectedModel === model.id ? "selected" : ""} onClick={() => { onSelectModel(model.id); setModelOpen(false); }}>
              <span className="rm-radio"/>
              <span className="rm-model-text"><strong>{model.name}</strong><small>{model.about}</small></span>
              <span className={`rm-quota ${unavailable ? "empty" : ""}`}>{model.has_key ? `${model.remaining}/${model.limit}` : "No key"}</span>
            </button>;
          })}
        </div>}
      </div>
      <button className="rm-send" onClick={onSubmit} disabled={!canSend} aria-label="Send"><Icon name="send" size={18}/></button>
    </div>
  </div>;
}

export default function App() {
  const [page, setPage] = useState<"research" | "how">("research");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(() => window.innerWidth >= 1100);  // the chat starts closed on narrow screens
  const [rightTab, setRightTab] = useState<"studio" | "chat">("studio");
  const [chatReady, setChatReady] = useState(false);  // a research just finished: the Chat tab shows a dot until opened
  const [addOpen, setAddOpen] = useState(false);
  const [sessions, setSessions] = useState<RunSummary[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [sessionSearch, setSessionSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ kind: "rename" | "delete"; item: RunSummary; name: string } | null>(null);
  const [question, setQuestion] = useState("");
  const [activeTab, setActiveTab] = useState("Summary");
  const reportScroll = useRef<HTMLDivElement>(null);
  const reportTabs = useRef<HTMLElement>(null);
  useDismiss(openMenu !== null, () => setOpenMenu(null), (target) => Boolean(target.closest(".rm-card-popover, .rm-card-menu")));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [length, setLength] = useState<LengthName>("Medium");
  const [paperCount, setPaperCount] = useState(8);
  const [revisions, setRevisions] = useState(2);
  const [expandedPaper, setExpandedPaper] = useState<number | null>(null);
  const [job, setJob] = useState<ActiveJob | null>(null);
  // Live clock while a research runs: the server only reports the time when an agent finishes.
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const agentStart = useRef<{ id: string; at: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState("gemini-flash");
  const [sources, setSources] = useState<UserSource[]>([]);
  const [sourceLink, setSourceLink] = useState("");
  const [ownSourcesOnly, setOwnSourcesOnly] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [featured, setFeatured] = useState<RunSummary[]>([]);  // pinned runs, then the bundled examples
  const [draftTitle, setDraftTitle] = useState("");  // the name typed in the top bar before a research starts
  const [followUp, setFollowUp] = useState("");
  const [answering, setAnswering] = useState<string | null>(null);
  const [runNotice, setRunNotice] = useState("");
  const [offline, setOffline] = useState(false);  // polling a job failed; retrying

  const running = job?.kind === "research";
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  const currentModel = models.find((model) => model.id === selectedModel);

  async function refreshSessions() {
    try { setSessions(await api.runs()); } catch (e) { setRunNotice(`Could not reach the ResearchMind API: ${(e as Error).message}`); }
    api.featured().then(setFeatured).catch(() => undefined);
  }

  async function toggleFeatured(item: RunSummary) {
    setOpenMenu(null);
    await api.feature(item.id, !item.featured).catch((e: Error) => setRunNotice(e.message));
    refreshSessions();
  }

  async function refreshModels() {
    try {
      const info = await api.models();
      setModels(info.models);
      return info;
    } catch { return null; }
  }

  useEffect(() => {
    applyPath(window.location.pathname);  // open the page the address points at (a shared link, a reload)
    const onPop = () => applyPathRef.current(window.location.pathname);
    window.addEventListener("popstate", onPop);
    refreshSessions();
    refreshModels().then((info) => {
      if (!info) return;
      // Start on the configured model, or the first one that still has quota today.
      const usable = (m?: Model) => Boolean(m && m.has_key && m.remaining > 0);
      const configured = info.models.find((m) => m.id === info.current);
      setSelectedModel(usable(configured) ? info.current : info.models.find(usable)?.id ?? info.current);
      const name = (Object.keys(lengths) as LengthName[]).find((k) => lengths[k] === info.settings.length);
      if (name) setLength(name);
      setPaperCount(info.settings.max_papers);
      setRevisions(info.settings.max_revisions);
    });
    // A research (or sources job) may still be running from before the page was reloaded.
    api.activeJob().then(({ job: active }) => {
      if (active?.kind === "research") followResearch(active.id, active.question, active.started * 1000);
      else if (active?.kind === "sources" && active.target) followSources(active.id, active.target, active.question);
    }).catch(() => undefined);
    return () => window.removeEventListener("popstate", onPop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadRun(id: string) {
    try {
      const loaded = await api.run(id);
      setRun(loaded);
      if (loaded.incomplete)
        setRunNotice((n) => n || "Some model requests got no answer while this research ran (quota used up or network trouble), so parts of it may be incomplete.");
    } catch (e) {
      setRunNotice(`This research could not be opened: ${(e as Error).message}`);
      setSelectedSession(null);
    }
  }

  const progress = useMemo(() => (job?.agents ?? run?.agents ?? []).filter((a) => a.status === "done").length, [job, run]);
  const progressPercent = Math.round((progress / 7) * 100);

  async function startResearch() {
    if (!question.trim() || running) return;
    const ready = sources.filter((s) => s.status === "ready" && s.paperId);
    const text = question.trim();
    let jobId: string;
    try {
      ({ job_id: jobId } = await api.research({
        question: text, model: selectedModel, length: lengths[length], max_papers: paperCount, max_revisions: revisions,
        source_ids: ready.map((s) => s.paperId!), only_mine: ownSourcesOnly && ready.length > 0, fresh,
        title: draftTitle.trim(),
      }));
    } catch (e) {
      setRunNotice(`The research could not be started: ${(e as Error).message}`);
      return;
    }
    await followResearch(jobId, text, Date.now());
  }

  /** Shows the running screen for a research job until it ends, then opens the report. */
  async function followResearch(jobId: string, text: string, started: number) {
    setPage("research");
    setRunNotice("");
    setSelectedSession("__running");
    setRun(null);
    setActiveTab("Summary");
    setJob({ kind: "research", question: text, agents: blankAgents, elapsed: "0s" });
    setStartedAt(started);
    agentStart.current = null;
    try {
      const done = await waitForJob(jobId, (j) => setJob({ kind: "research", question: text, agents: j.agents, elapsed: j.elapsed }),
        (ok) => setOffline(!ok));
      setJob(null);
      if (done.status === "done" && done.run_id) {
        setDraftTitle("");
        setSources([]);
        setOwnSourcesOnly(false);
        setRunNotice(done.notice);
        setSelectedSession(done.run_id);
        setChatReady(true);  // the panel stays on Studio; the Chat tab says it is ready
        await loadRun(done.run_id);
      } else {
        setQuestion(text);
        setSelectedSession("__draft");
        setRunNotice(`The research could not be completed: ${done.error}`);
      }
    } catch (e) {  // the server restarted or stayed unreachable: the research is not tracked any more
      setJob(null);
      setQuestion(text);
      setSelectedSession("__draft");
      setRunNotice((e as Error).message);
    }
    setOffline(false);
    refreshSessions();
    refreshModels();
  }

  function openRun(item: RunSummary) {
    if (running) return;
    setPage("research");
    setSelectedSession(item.id);
    setRun(null);
    setActiveTab("Summary");
    setExpandedPaper(null);
    setSources([]);
    setRunNotice("");
    setRightTab("chat");
    setChatReady(false);
    loadRun(item.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function startDraft(example?: string) {
    if (running) return;
    setPage("research");
    setSelectedSession("__draft");
    setRun(null);
    setQuestion(example ?? "");
    setOpenMenu(null);
    setSources([]);
    setOwnSourcesOnly(false);
    setRunNotice("");
    setRightTab("studio");
    setChatReady(false);
  }

  function newResearch() {
    if (running) return;
    setPage("research");
    setSelectedSession(null);
    setRun(null);
    setQuestion("");
    setDraftTitle("");
    setSettingsOpen(false);
    setOpenMenu(null);
    setSources([]);
    setOwnSourcesOnly(false);
    setRunNotice("");
  }

  // A source added to a finished research: read it, then rewrite and re-verify the summary.
  async function regenerateWith(source: UserSource) {
    if (!run || !source.paperId) return;
    let jobId: string;
    try {
      ({ job_id: jobId } = await api.addSources(run.id, [source.paperId], selectedModel));
    } catch (e) {
      setRunNotice(`The summary could not be regenerated: ${(e as Error).message}`);
      return;
    }
    await followSources(jobId, run.id, run.question, source);
  }

  /** Waits for a sources job on run `runId`, then reloads that research. */
  async function followSources(jobId: string, runId: string, question: string, source?: UserSource) {
    if (selectedSession !== runId) {  // picked up after a reload: open the research it changes
      setPage("research");
      setSelectedSession(runId);
      await loadRun(runId);
    }
    setRunNotice(`Reading ${source ? `"${source.title}"` : "your sources"}, then rewriting and re-verifying the summary…`);
    setJob({ kind: "sources", question, agents: blankAgents, elapsed: "" });
    try {
      const done = await waitForJob(jobId, () => undefined, (ok) => setOffline(!ok));
      setJob(null);
      if (done.status === "done") {
        await loadRun(runId);
        if (source) setSources((current) => current.filter((item) => item.id !== source.id));
        setRunNotice(`Source ready. The summary was regenerated with the new evidence. ${done.notice}`.trim());
      } else {
        setRunNotice(`The summary could not be regenerated: ${done.error}`);
      }
    } catch (e) {
      setJob(null);
      setRunNotice(`The summary could not be regenerated: ${(e as Error).message}`);
    }
    setOffline(false);
    refreshSessions();
    refreshModels();
  }

  async function queueSource(title: string, kind: UserSource["kind"], request: () => Promise<{ id: string; title: string }>) {
    const source: UserSource = { id: String(Date.now() + Math.random()), title, kind, status: "processing" };
    setSources((current) => [...current, source]);
    try {
      const info = await request();
      const ready: UserSource = { ...source, paperId: info.id, title: info.title, status: "ready" };
      setSources((current) => current.map((item) => item.id === source.id ? ready : item));
      if (run && selectedSession === run.id) await regenerateWith(ready);
    } catch (e) {
      setSources((current) => current.map((item) => item.id === source.id ? { ...item, status: "failed" } : item));
      setRunNotice(`That source could not be processed: ${(e as Error).message}`);
    }
  }

  function addLinkSource() {
    const link = sourceLink.trim();
    if (!link) return;
    queueSource(link, "Link", () => api.link(link));
    setSourceLink("");
  }

  function addPdf(event: React.ChangeEvent<HTMLInputElement>) {
    Array.from(event.target.files ?? []).forEach((file) => queueSource(file.name.replace(/\.pdf$/i, ""), "PDF", () => api.upload(file)));
    event.target.value = "";
  }

  function removeSource(id: string) {
    setSources((current) => current.filter((source) => source.id !== id));
  }

  async function askFollowUp() {
    const text = followUp.trim();
    if (!text || !run || answering || job) return;
    setAnswering(text);
    setFollowUp("");
    try {
      const result = await api.ask(run.id, text, selectedModel);
      setRun(result.run);
      if (result.notice) setRunNotice(result.notice);
    } catch (e) {
      setRunNotice((e as Error).message);
      setFollowUp(text);
    }
    setAnswering(null);
    refreshModels();
  }

  function renameSession(item: RunSummary) {
    setOpenMenu(null);
    setDialog({ kind: "rename", item, name: item.question });
  }

  function deleteSession(item: RunSummary) {
    setOpenMenu(null);
    setDialog({ kind: "delete", item, name: "" });
  }

  async function renameCurrent(value: string) {
    if (!run || !value || value === run.question) return;
    setRun({ ...run, question: value });
    await api.rename(run.id, value).catch((e: Error) => setRunNotice(e.message));
    refreshSessions();
  }

  async function saveName(item: RunSummary, value: string) {
    const name = value.trim();
    setDialog(null);
    if (!name || name === item.question) return;
    await api.rename(item.id, name).catch((e: Error) => setRunNotice(e.message));
    refreshSessions();
    if (run?.id === item.id) setRun({ ...run, question: name });
  }

  async function confirmDelete(item: RunSummary) {
    setDialog(null);
    await api.remove(item.id).catch((e: Error) => setRunNotice(e.message));
    if (selectedSession === item.id) newResearch();
    refreshSessions();
  }

  function copySummary() {
    if (!run) return;
    // The [n] numbers in the text need the list they point to, so the references come along.
    const text = run.summary.map((s) => `${s.title}\n\n${s.paragraphs.join("\n\n")}`).join("\n\n");
    const references = run.papers.map((p) =>
      `[${p.n}] ${p.authors ? `${p.authors} ` : ""}(${p.year ?? "n.d."}). ${p.title}.${p.url ? ` ${p.url}` : ""}`).join("\n");
    navigator.clipboard?.writeText(`${text}\n\nReferences\n\n${references}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  /** A new tab starts at its top: if the page was scrolled past the tab bar, go back up to it. */
  function selectTab(tab: string) {
    setActiveTab(tab);
    const box = reportScroll.current, bar = reportTabs.current, body = bar?.nextElementSibling;
    if (!box || !bar || !body) return;
    // The bar is sticky, so its own position moves; the body below it gives where the bar really sits.
    const barTop = body.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - bar.offsetHeight;
    if (box.scrollTop > barTop) box.scrollTop = barTop;
  }

  function showPaper(n: number) {
    setActiveTab("Papers");
    setExpandedPaper(n);
  }

  // ---------------------------------------------------------------- address bar
  // The screen decides the address: / home, /new draft, /research running, /run/<id>[/<tab>] report,
  // /how. Back and forward put the screen the address names back.
  const routeReady = useRef(false);
  const screenPath = page === "how" ? "/how"
    : selectedSession === null ? "/"
    : selectedSession === "__draft" ? "/new"
    : selectedSession === "__running" ? "/research"
    : `/run/${encodeURIComponent(selectedSession)}${activeTab === "Summary" ? "" : `/${tabSlug(activeTab)}`}`;

  useEffect(() => {
    // The first run sees the state from before the address was applied: leave the address alone.
    if (!routeReady.current) { routeReady.current = true; return; }
    if (screenPath === window.location.pathname) return;
    const from = window.location.pathname;
    const runOf = (path: string) => path.match(/^\/run\/[^/]+/)?.[0];
    const sameRun = runOf(from) !== undefined && runOf(from) === runOf(screenPath);
    // The running screen and tab switches do not get their own history entries.
    if (from === "/research" || sameRun) window.history.replaceState(null, "", screenPath);
    else window.history.pushState(null, "", screenPath);
  }, [screenPath]);

  useEffect(() => {
    const name = page === "how" ? "How it works"
      : selectedSession === "__draft" ? draftTitle || "New research"
      : selectedSession === "__running" ? job?.question
      : selectedSession ? run?.question : "";
    document.title = name ? `${name} · ResearchMind` : "ResearchMind";
  }, [page, selectedSession, run, job, draftTitle]);

  function applyPath(path: string) {
    if (running) {  // a running research stays on screen; the address goes back to it
      window.history.replaceState(null, "", "/research");
      return;
    }
    const m = path.match(/^\/run\/([^/]+)(?:\/([a-z-]+))?\/?$/);
    if (m) {
      const id = decodeURIComponent(m[1]);
      const tab = tabs.find((t) => tabSlug(t) === m[2]) ?? "Summary";
      if (page !== "research" || selectedSession !== id) openRun({ id } as RunSummary);
      setActiveTab(tab);
    } else if (path === "/how") {
      setPage("how");
    } else if (path === "/new") {
      if (page !== "research" || selectedSession !== "__draft") startDraft();
    } else {
      newResearch();
      if (path !== "/") window.history.replaceState(null, "", "/");  // e.g. /research after the run ended
    }
  }
  const applyPathRef = useRef(applyPath);
  applyPathRef.current = applyPath;

  const filteredSessions = sessions.filter((session) => session.question.toLowerCase().includes(sessionSearch.toLowerCase()));
  const pipelineAgents = job?.kind === "research" ? job.agents : run?.agents ?? blankAgents;
  const totalTime = running ? (startedAt ? clock(now - startedAt) : job!.elapsed) : run?.elapsed ?? "";
  const currentAgent = running ? job!.agents.find((a) => a.status === "running") : undefined;
  if (currentAgent && agentStart.current?.id !== currentAgent.id) agentStart.current = { id: currentAgent.id, at: Date.now() };
  const currentAgentTime = currentAgent && agentStart.current ? clock(now - agentStart.current.at) : undefined;
  const headerQuestion = running ? draftTitle || job!.question : run?.question ?? "";
  const headerModel = running ? currentModel?.name : run?.model_name;
  const paperCountNow = run?.papers.length ?? 0;
  const chatAvailable = !running && Boolean(run);
  const showChat = chatAvailable && rightTab === "chat";
  const readySources = sources.filter((s) => s.status === "ready");
  const notice = runNotice && <div className="rm-notice"><Icon name="spark" size={16}/><span>{runNotice}</span><button onClick={() => setRunNotice("")} aria-label="Dismiss"><Icon name="close" size={14}/></button></div>;

  // Upload and link controls of the Sources panel (NotebookLM's "Add source" and web search box).
  const addSources = <>
    <label className="rm-pill-button full"><Icon name="plus" size={16}/> Add PDF<input type="file" accept=".pdf,application/pdf" multiple onChange={addPdf}/></label>
    <div className="rm-linkbox">
      <input value={sourceLink} onChange={(event) => setSourceLink(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && sourceLink.trim()) addLinkSource(); }} placeholder="Paste an arXiv, DOI or PDF link"/>
      <div><span className="rm-chip"><Icon name="link" size={14}/> Link</span><button onClick={addLinkSource} disabled={!sourceLink.trim()} aria-label="Add link"><Icon name="arrow" size={16}/></button></div>
    </div>
  </>;
  const pendingSources = sources.map((source) => <div className={`rm-source-row pending ${source.status}`} key={source.id}>
    <span className={`rm-tile small ${source.status === "failed" ? "red" : "blue"}`}><Icon name={source.kind === "PDF" ? "file" : "link"} size={14}/></span>
    <span className="rm-source-title" title={source.title}>{source.title}</span>
    <small>{source.status === "processing" ? <i className="rm-spinner"/> : source.status}</small>
    {source.status !== "processing" && <button onClick={() => removeSource(source.id)} aria-label={`Remove ${source.title}`}><Icon name="close" size={13}/></button>}
  </div>);

  // Report length, paper count, revisions and fresh answers: the Studio panel and the home page's settings.
  const studioLength = <>
    <p className="rm-label">Report length</p>
    <div className="rm-studio-grid three">{(Object.keys(lengths) as LengthName[]).map((x) => <button key={x} className={`rm-studio-tile ${length === x ? "selected" : ""}`} onClick={() => setLength(x)}>
      <span className={`rm-tile small ${lengthInfo[x].color}`}><Icon name={lengthInfo[x].icon} size={14}/></span><strong>{x}</strong><small>{lengthInfo[x].words}</small>
    </button>)}</div>
  </>;
  const studioNumbers = <>
    <div className="rm-stepper"><span className="rm-tile small cyan"><Icon name="search" size={14}/></span><span><strong>Papers to read</strong><small>3 to 12</small></span>
      <div><button onClick={() => setPaperCount(Math.max(3, paperCount - 1))} disabled={paperCount <= 3} aria-label="Fewer papers">−</button><b>{paperCount}</b><button onClick={() => setPaperCount(Math.min(12, paperCount + 1))} disabled={paperCount >= 12} aria-label="More papers">+</button></div></div>
    <div className="rm-stepper"><span className="rm-tile small green"><Icon name="shield" size={14}/></span><span><strong>Critic revisions</strong><small>0 to 3</small></span>
      <div><button onClick={() => setRevisions(Math.max(0, revisions - 1))} disabled={revisions <= 0} aria-label="Fewer revisions">−</button><b>{revisions}</b><button onClick={() => setRevisions(Math.min(3, revisions + 1))} disabled={revisions >= 3} aria-label="More revisions">+</button></div></div>
    <label className="rm-toggle-row rm-fresh"><span><strong>Fresh answers</strong><small>Ask the models again instead of reusing answers saved from an earlier run of the same question. Slower and uses quota.</small></span><input type="checkbox" checked={fresh} onChange={(e) => setFresh(e.target.checked)}/><i/></label>
  </>;
  const studioSettings = <>{studioLength}{studioNumbers}</>;

  const isDraft = selectedSession === "__draft";
  const examplesFeatured = featured.filter((item) => item.example);
  const pinned = sessions.filter((session) => session.featured);

  // A card of the user's own research (Pinned and Recent research on the home page).
  const researchCard = (session: RunSummary) => {
    const h = hash(session.question);
    const pct = session.claims ? Math.round((100 * session.supported) / session.claims) : null;
    return <div className="rm-research-card" key={session.id}>
      <button className="rm-research-open" onClick={() => openRun(session)} title={session.question}>
        <span className={`rm-tile ${topicColors[h % topicColors.length]}`}><Icon name={topicIcons[h % topicIcons.length]} size={20}/></span>
        <strong>{session.question}</strong>
        <span className="rm-card-meta">
          {pct !== null && <span className={`rm-verified ${pct >= 80 ? "good" : "mid"}`}><Icon name="check" size={12}/>{session.supported}/{session.claims} verified</span>}
          <small>{session.papers} papers · {session.group === "Older" || session.group === "Previous 7 days" ? session.date : `${session.group}, ${session.date}`}</small>
        </span>
      </button>
      <button className="rm-icon-button rm-card-menu" aria-label={`Actions for ${session.question}`} onClick={() => setOpenMenu(openMenu === session.id ? null : session.id)}><Icon name="more" size={18}/></button>
      {openMenu === session.id && <div className="rm-popover rm-card-popover">
        <button onClick={() => toggleFeatured(session)}>{session.featured ? "Unpin" : "Pin"}</button>
        <button onClick={() => renameSession(session)}>Rename</button>
        <button className="danger" onClick={() => deleteSession(session)}>Delete</button>
      </div>}
    </div>;
  };

  const panelHead = (title: string, icon: IconName, extra?: React.ReactNode, onCollapse?: () => void) => <div className="rm-panel-head">
    <h2>{title}</h2>{extra}
    {onCollapse && <button className="rm-icon-button" onClick={onCollapse} title={`Collapse ${title.toLowerCase()}`} aria-label={`Collapse ${title.toLowerCase()}`}><Icon name="sidebar" size={18}/></button>}
    {!onCollapse && <span className="rm-panel-icon"><Icon name={icon} size={16}/></span>}
  </div>;
  const rail = (title: string, open: () => void) => <aside className="rm-panel rm-rail"><button className="rm-icon-button" onClick={open} title={`Show ${title.toLowerCase()}`} aria-label={`Show ${title.toLowerCase()}`}><Icon name="sidebar" size={18}/></button><span>{title}</span></aside>;

  const inNotebook = page === "research" && selectedSession !== null;
  const notebookTitle = headerQuestion;

  return (
    <div className="rm-app">
      <header className="rm-topbar">
        <div className="rm-topbar-left">
          <button className="rm-brand" onClick={newResearch} title="Home">
            <span className="rm-brand-mark"><Icon name="spark" size={18}/></span>
            {!inNotebook && <span className="rm-brand-name">ResearchMind</span>}
          </button>
          {inNotebook && (selectedSession === "__draft"
            ? <TitleField value={draftTitle} placeholder="Untitled research" onSave={setDraftTitle}/>
            : run && !running && !run.example
              ? <TitleField value={run.question} placeholder="Untitled research" onSave={renameCurrent}/>
              : <span className="rm-brand-title" title={notebookTitle}>{notebookTitle || "Research"}</span>)}
        </div>
        <div className="rm-topbar-actions">
          <button className={`rm-text-button ${page === "how" ? "active" : ""}`} onClick={() => setPage("how")}><Icon name="book" size={16}/> How it works</button>
          <button className="rm-filled-button" onClick={() => startDraft()}><Icon name="plus" size={18}/> New research</button>
        </div>
      </header>

      {dialog?.kind === "rename" && <Dialog title="Rename research" onClose={() => setDialog(null)} onSubmit={() => saveName(dialog.item, dialog.name)}
        actions={<button type="submit" className="rm-filled-button" disabled={!dialog.name.trim()}>Save</button>}>
        <input className="rm-dialog-input" autoFocus value={dialog.name} aria-label="Title"
          onChange={(event) => setDialog({ ...dialog, name: event.target.value })} onFocus={(event) => event.target.select()}/>
      </Dialog>}
      {dialog?.kind === "delete" && <Dialog title="Delete this research?" onClose={() => setDialog(null)} onSubmit={() => confirmDelete(dialog.item)}
        actions={<button type="submit" className="rm-filled-button rm-danger-button">Delete</button>}>
        <p>“{dialog.item.question}” and its report, sources and chat will be removed. This cannot be undone.</p>
      </Dialog>}
      {offline && <div className="rm-offline" role="status"><i className="rm-spinner"/>Connection to the server lost. Reconnecting…</div>}

      {page === "how" ? <HowItWorks onStart={() => startDraft()}/> : selectedSession === null ? (
        <main className="rm-home">
          {notice}
          {examplesFeatured.length > 0 && <section>
            <div className="rm-section-head"><h2>Featured research</h2></div>
            <div className="rm-featured-grid">{examplesFeatured.map((item) => {
              const h = hash(item.question);
              return <button key={item.id} className={`rm-featured-card ${coverColors[h % coverColors.length]}`} onClick={() => openRun(item)} title={item.question}>
                <span className="rm-featured-top">
                  <span className="rm-featured-icon"><Icon name={topicIcons[h % topicIcons.length]} size={20}/></span>
                  <span className="rm-featured-tag"><Icon name="book" size={12}/>Example</span>
                </span>
                <strong>{item.question}</strong>
                <span className="rm-featured-meta">{item.papers} papers · {item.supported}/{item.claims} claims verified</span>
              </button>;
            })}</div>
          </section>}
          {pinned.length > 0 && <section>
            <div className="rm-section-head"><h2>Pinned</h2></div>
            <div className="rm-card-grid">{pinned.map(researchCard)}</div>
          </section>}
          {sessions.length > 0 && <div className="rm-home-stats">
            <span><span className="rm-tile small blue"><Icon name="book" size={13}/></span><b>{sessions.length}</b> {sessions.length === 1 ? "research run" : "research runs"}</span>
            <span><span className="rm-tile small cyan"><Icon name="file" size={13}/></span><b>{sessions.reduce((n, s) => n + s.papers, 0)}</b> papers read</span>
            <span><span className="rm-tile small green"><Icon name="shield" size={13}/></span><b>{sessions.reduce((n, s) => n + (s.supported ?? 0), 0)}</b> of {sessions.reduce((n, s) => n + (s.claims ?? 0), 0)} claims verified</span>
          </div>}
          <section>
            <div className="rm-section-head"><h2>Recent research</h2>{sessions.length > 0 && <label className="rm-search"><Icon name="search" size={16}/><input value={sessionSearch} onChange={(e) => setSessionSearch(e.target.value)} placeholder="Search research"/></label>}</div>
            <div className="rm-card-grid">
              <button className="rm-create-card" onClick={() => startDraft()}><span><Icon name="plus" size={28}/></span><strong>Create new research</strong></button>
              {filteredSessions.filter((session) => !session.featured).map(researchCard)}
            </div>
            {sessionSearch && filteredSessions.length === 0 && <p className="rm-empty-line">No research matches “{sessionSearch}”.</p>}
          </section>
        </main>
      ) : (
        <main className="rm-notebook" style={{ gridTemplateColumns: `${leftOpen ? "minmax(280px, 0.85fr)" : "56px"} minmax(0, 2fr) ${rightOpen ? "minmax(300px, 0.95fr)" : "56px"}` }}>
          {/* One screen from the draft to the report: the columns stay, only what is in them changes. */}
          {leftOpen ? <aside className="rm-panel">
            {panelHead("Sources", "book", isDraft ? (sources.length > 0 ? <span className="rm-count">{sources.length}</span> : undefined)
              : run && !running ? <span className="rm-count">{run.papers.length}</span> : undefined, () => setLeftOpen(false))}
            <div className="rm-panel-body">
              {isDraft ? <>
                {addSources}
                {pendingSources}
                {readySources.length > 0 && <label className="rm-toggle-row"><span><strong>Use only my sources</strong><small>Skip the literature search</small></span><input type="checkbox" checked={ownSourcesOnly} onChange={(e) => setOwnSourcesOnly(e.target.checked)}/><i/></label>}
                {sources.length === 0 && <div className="rm-panel-empty"><span className="rm-tile blue"><Icon name="file" size={22}/></span><strong>Your sources appear here</strong><p>Add PDFs or paste arXiv, DOI and PDF links. The agents also search OpenAlex, Semantic Scholar and arXiv for you.</p></div>}
              </> : running ? <>
                {readySources.map((source) => <div className="rm-source-row pending ready" key={source.id}>
                  <span className="rm-tile small blue"><Icon name={source.kind === "PDF" ? "file" : "link"} size={14}/></span>
                  <span className="rm-source-title" title={source.title}>{source.title}</span><em className="rm-mini-badge">Yours</em>
                </div>)}
                <div className="rm-panel-empty"><span className="rm-tile cyan"><i className="rm-spinner big"/></span><strong>Finding sources</strong><p>The papers appear here once the report is ready.</p></div>
              </> : run && <>
                {!run.example && <>{addSources}{pendingSources}</>}
                <div className="rm-source-list">{run.papers.map((paper) => <button key={paper.id} className={`rm-source-row ${activeTab === "Papers" && expandedPaper === paper.n ? "active" : ""}`} onClick={() => showPaper(paper.n)} title={paper.title}>
                  <span className={`rm-num ${paper.mine ? "mine" : ""}`}>{paper.n}</span>
                  <span className="rm-source-title">{paper.title}<small>{[paper.authors, paper.year].filter(Boolean).join(" · ")}</small></span>
                  {paper.mine && <em className="rm-mini-badge">Yours</em>}
                </button>)}</div>
              </>}
            </div>
          </aside> : rail("Sources", () => setLeftOpen(true))}

          <section className="rm-center">
            <div className="rm-center-scroll" ref={reportScroll}>
              {isDraft ? <div className="rm-center-inner rm-draft">
                <span className="rm-tile blue big"><Icon name="spark" size={30}/></span>
                <h1>What would you like to explore?</h1>
                <p className="rm-lead">Ask a research question. Seven agents find, read, compare and verify the literature, and the report opens here.</p>
                {notice}
                <div className="rm-suggestions">{examples.map((example, i) => <button key={example} onClick={() => setQuestion(example)}><span className={`rm-tile small ${exampleTopics[i].color}`}><Icon name={exampleTopics[i].icon} size={14}/></span>{example}</button>)}</div>
              </div> : <div className="rm-center-inner">
                {notice}
                {running ? <div className="rm-running">
                  <span className="rm-tile blue big"><i className="rm-spinner big"/></span>
                  <h1>{job!.question}</h1>
                  <p className="rm-meta">Research in progress · {totalTime} · {headerModel}</p>
                  <div className="rm-progress"><div style={{ width: `${Math.max(6, progressPercent)}%` }}/></div>
                  <p className="rm-running-now">{currentAgent ? <><b>{currentAgent.name}</b> · {AGENTS[pipelineAgents.indexOf(currentAgent)]?.does ?? ""}…</> : "Starting…"}</p>
                  <div className="rm-skeleton" aria-hidden="true">
                    <i style={{ width: "38%" }}/><i/><i/><i style={{ width: "82%" }}/><i style={{ width: "30%", marginTop: 18 }}/><i/><i style={{ width: "90%" }}/><i style={{ width: "64%" }}/>
                  </div>
                  <p className="rm-disclaimer">This usually takes one to three minutes. The report opens here when the Critic has checked every claim; follow the agents in Studio.</p>
                </div> : !run ? <div className="rm-loading"><i className="rm-spinner big"/>Loading the research…</div> : <>
                  <header className="rm-report-head">
                    <span className={`rm-tile big ${topicColors[hash(run.question) % topicColors.length]}`}><Icon name={topicIcons[hash(run.question) % topicIcons.length]} size={28}/></span>
                    <h1>{run.question}</h1>
                    {run.example && <span className="rm-example-chip"><Icon name="book" size={13}/>Example research · read-only</span>}
                    <p className="rm-meta">{run.papers.length} papers · {run.metrics.words} words{run.model_name && <> · {run.model_name}</>}{run.updated && <> · Updated with your sources</>}</p>
                    <div className="rm-report-actions">
                      <button className="rm-pill-button" onClick={copySummary}><Icon name={copied ? "check" : "copy"} size={16}/>{copied ? "Copied" : "Copy"}</button>
                      <button className="rm-pill-button" onClick={() => download(api.exportUrl(run.id, "md"))}><Icon name="download" size={16}/> Markdown</button>
                      <button className="rm-pill-button" onClick={() => download(api.exportUrl(run.id, "bib"))}><Icon name="book" size={16}/> BibTeX</button>
                      <button className="rm-filled-button" onClick={() => download(api.exportUrl(run.id, "pdf"))}><Icon name="file" size={16}/> PDF</button>
                    </div>
                  </header>
                  <div className="rm-stats">
                    <span><span className="rm-tile small cyan"><Icon name="search" size={13}/></span><b>{run.metrics.found}</b> found · {run.metrics.selected} selected</span>
                    <span><span className="rm-tile small orange"><Icon name="layers" size={13}/></span><b>{run.metrics.full_text}/{run.metrics.selected}</b> full text</span>
                    <span><span className="rm-tile small green"><Icon name="shield" size={13}/></span><b>{run.metrics.claims ? `${run.metrics.supported}/${run.metrics.claims}` : "–"}</b> claims supported</span>
                    <span><span className="rm-tile small purple"><Icon name="pen" size={13}/></span><b>{run.metrics.revisions}</b>{run.metrics.max_revisions != null ? ` of ${run.metrics.max_revisions}` : ""} {run.metrics.revisions === 1 && run.metrics.max_revisions == null ? "revision" : "revisions"}</span>
                    <span><span className="rm-tile small blue"><Icon name="clock" size={13}/></span><b>{run.metrics.time}</b></span>
                  </div>
                  <nav className="rm-tabs" ref={reportTabs}>{tabs.map((tab) => <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => selectTab(tab)}>
                    <Icon name={tabIcons[tab]} size={15}/>{tab}{tab === "Papers" && <span>{run.papers.length}</span>}{tab === "Verification" && <span>{run.metrics.claims}</span>}
                  </button>)}</nav>
                  <div className="rm-tab-body">
                    {activeTab === "Summary" && <Summary run={run} onCite={showPaper}/>}
                    {activeTab === "Papers" && <Papers papers={run.papers} expanded={expandedPaper} setExpanded={setExpandedPaper}/>}
                    {activeTab === "Comparison" && <Comparison data={run.comparison} onCite={showPaper}/>}
                    {activeTab === "Verification" && <Verification data={run.verification}/>}
                    {activeTab === "Reader details" && <ReaderDetails items={run.reader}/>}
                    {activeTab === "Run log" && <RunLog rows={run.log}/>}
                  </div>
                </>}
              </div>}
            </div>
            {isDraft && <>
              <div className="rm-center-composer">
              <Composer value={question} setValue={setQuestion} onSubmit={startResearch} placeholder="Ask a scientific research question…"
                models={models} selectedModel={selectedModel} onSelectModel={setSelectedModel}
                disabled={sources.some((s) => s.status === "processing")} hint={readySources.length ? `${readySources.length} of your sources` : undefined}/>
              <p className="rm-disclaimer">Every claim in the report is checked against its source passages by the Critic agent.</p>
            </div>
            </>}
          </section>

          {rightOpen ? <aside className={`rm-panel ${showChat ? "rm-chat" : ""}`}>
            <div className="rm-panel-head rm-panel-tabs">
              <div role="tablist">
                <button role="tab" aria-selected={!showChat} className={!showChat ? "active" : ""} onClick={() => setRightTab("studio")}><Icon name="settings" size={15}/>Studio</button>
                <button role="tab" aria-selected={showChat} className={showChat ? "active" : ""} disabled={!chatAvailable}
                  title={chatAvailable ? undefined : "Opens when the report is ready"}
                  onClick={() => { setRightTab("chat"); setChatReady(false); }}><Icon name="spark" size={15}/>Chat{chatReady && !showChat && <span className="rm-tab-dot">Ready</span>}</button>
              </div>
              <button className="rm-icon-button" onClick={() => setRightOpen(false)} title="Collapse panel" aria-label="Collapse panel"><Icon name="sidebar" size={18}/></button>
            </div>
            {showChat && run ? <>
            <div className="rm-chat-scroll">
              {run.conversation.length > 0 || answering
                ? <Conversation messages={run.conversation} answering={answering} onNewResearch={() => startDraft()} onCite={showPaper}/>
                : <div className="rm-panel-empty"><span className="rm-tile purple"><Icon name="spark" size={22}/></span><strong>Ask the research</strong><p>Answers come only from these {paperCountNow} papers, and the Critic checks every claim before you see it. The report stays as it is.</p></div>}
            </div>
            <div className="rm-chat-composer">
              <Composer value={followUp} setValue={setFollowUp} onSubmit={askFollowUp} placeholder="Ask about these papers…"
                models={models} selectedModel={selectedModel} onSelectModel={setSelectedModel} disabled={Boolean(answering) || Boolean(job)}/>
            </div>
            </> : <div className="rm-panel-body">
              {isDraft ? <>
                {studioSettings}
                <p className="rm-label">What happens next</p>
                <ol className="rm-agent-list">{AGENTS.map((agent, i) => <li key={agent.name}><AgentIcon index={i} size={30}/><strong>{agent.name}</strong><small>{agent.does}</small></li>)}</ol>
              </> : <>
                <div className="rm-pipeline-row">
                  {running ? <span className="rm-tile small blue"><i className="rm-spinner"/></span> : <span className="rm-tile small green"><Icon name="check" size={14}/></span>}
                  <span><strong>{running ? "Research running" : "Research complete"}</strong><small>{progress}/7 agents · {totalTime}</small></span>
                </div>
                <AgentTimeline agents={pipelineAgents} compact runningTime={currentAgentTime}/>
                {running && <>
                  <p className="rm-label">Settings of this research</p>
                  <fieldset className="rm-studio-fieldset" disabled>{studioSettings}</fieldset>
                </>}
                {chatAvailable && <button className="rm-pill-button full" onClick={() => { setRightTab("chat"); setChatReady(false); }}><Icon name="spark" size={16}/> Ask about these papers</button>}
              </>}
            </div>}
          </aside> : rail(showChat ? "Chat" : "Studio", () => setRightOpen(true))}
        </main>
      )}
    </div>
  );
}

function Summary({ run, onCite }: { run: Run; onCite: (n: number) => void }) {
  const { metrics } = run;
  return <article className="rm-summary">
    <div className="rm-chip-row"><StatusPill>{metrics.claims} claims checked</StatusPill>{metrics.mine > 0 && <span className="rm-chip">{metrics.mine} of your {metrics.mine === 1 ? "sources" : "sources"}</span>}</div>
    {run.updated && <div className="rm-callout"><span className="rm-tile small blue"><Icon name="refresh" size={14}/></span><div><strong>Summary regenerated</strong><p>Evidence from your sources was added and every claim was checked again.</p></div></div>}
    {run.summary.map((section, i) => <section key={i}>
      {section.title && <h3>{section.title}</h3>}
      {section.paragraphs.map((p, j) => <p key={j}><Cited text={p} onCite={onCite}/></p>)}
    </section>)}
  </article>;
}

function Papers({ papers, expanded, setExpanded }: { papers: Run["papers"]; expanded: number | null; setExpanded: (i: number | null) => void }) {
  const [paperSearch, setPaperSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "High relevance" | "Your sources">("All");
  const filteredPapers = papers.filter((paper) => `${paper.title} ${paper.authors} ${paper.year ?? ""}`.toLowerCase().includes(paperSearch.toLowerCase())
    && (filter === "All" || (filter === "Your sources" ? paper.mine : paper.score === "High relevance")));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (expanded) box.current?.querySelector(`[data-n="${expanded}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [expanded]);
  return <div className="rm-papers" ref={box}>
    <div className="rm-toolbar">
      <label className="rm-search wide"><Icon name="search" size={16}/><input value={paperSearch} onChange={(e) => setPaperSearch(e.target.value)} placeholder="Search by title, author or year"/></label>
      <div className="rm-segment">{(["All", "High relevance", "Your sources"] as const).map((f) => <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>{f}</button>)}</div>
    </div>
    {filteredPapers.length === 0 && <p className="rm-empty-line">No matching papers.</p>}
    {filteredPapers.map((paper) => <div className={`rm-paper ${expanded === paper.n ? "open" : ""}`} key={paper.id} data-n={paper.n}>
      <span className={`rm-num big ${paper.mine ? "mine" : ""}`}>{paper.n}</span>
      <div className="rm-paper-main">
        <div className="rm-paper-title"><h3>{paper.title}</h3>{paper.mine ? <span className="rm-mini-badge">Your source</span> : <span className={`rm-score ${paper.score.startsWith("High") ? "high" : ""}`}>{paper.score}</span>}</div>
        <p>{paper.authors || "Unknown authors"} · {paper.year ?? "n.d."}{paper.citations != null && <> · {paper.citations.toLocaleString()} citations</>} · {paper.source}</p>
        <div className="rm-paper-links">
          {paper.url && <button className="rm-chip-button" onClick={() => window.open(paper.url!, "_blank", "noopener")}><Icon name="external" size={13}/> Paper</button>}
          {paper.pdf && <button className="rm-chip-button" onClick={() => window.open(paper.pdf!, "_blank", "noopener")}><Icon name="file" size={13}/> PDF</button>}
          <button className="rm-chip-button" onClick={() => setExpanded(expanded === paper.n ? null : paper.n)}>Abstract <Icon name="chevron" size={13}/></button>
        </div>
        {expanded === paper.n && <p className="rm-abstract">{paper.abstract || "No abstract available."}</p>}
      </div>
    </div>)}
  </div>;
}

function Conversation({
  messages, answering, onNewResearch, onCite,
}: {
  messages: Message[]; answering: string | null; onNewResearch: () => void; onCite: (n: number) => void;
}) {
  const verified = (m: Message) => (m.counts?.supported ?? 0) + (m.counts?.partial ?? 0);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length, answering]);
  return <div className="rm-thread">
    {messages.map((message, i) => message.role === "user"
      ? <div className="rm-message user" key={i}><p>{message.text}</p></div>
      : <div className="rm-message assistant" key={i}>
          <p><Cited text={message.text} onCite={onCite}/></p>
          <div className="rm-message-foot">
            <StatusPill status={message.insufficient ? "partial" : "supported"}>{message.insufficient ? "Not enough evidence" : `Verified · ${verified(message)} claims`}</StatusPill>
            <button className="rm-icon-button small" onClick={() => navigator.clipboard?.writeText(message.text)} title="Copy" aria-label="Copy answer"><Icon name="copy" size={15}/></button>
          </div>
          {message.insufficient && <button className="rm-pill-button" onClick={onNewResearch}>Start a new research <Icon name="arrow" size={14}/></button>}
        </div>)}
    {answering && <div className="rm-message user"><p>{answering}</p></div>}
    {answering && <div className="rm-message assistant"><p className="rm-typing"><i/><i/><i/> Checking the papers…</p></div>}
    <div ref={end}/>
  </div>;
}

function Comparison({ data, onCite }: { data: Run["comparison"]; onCite: (n: number) => void }) {
  if (!data.rows.length) return <p className="rm-empty-line">No comparison table could be produced for this research.</p>;
  return <div className="rm-comparison">
    <div className="rm-table"><table><thead><tr>{data.header.map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{data.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><Cited text={c} onCite={onCite}/></td>)}</tr>)}</tbody></table></div>
    {data.observations.length > 0 && <>
      <h3>Cross-paper observations</h3>
      <div className="rm-observations">{data.observations.map((x, i) => <div key={i}><span className={`rm-tile small ${topicColors[i % topicColors.length]}`}>{i + 1}</span><p><Cited text={x} onCite={onCite}/></p></div>)}</div>
    </>}
  </div>;
}

function Verification({ data }: { data: Run["verification"] }) {
  const { counts } = data;
  const total = counts.supported + counts.partial + counts.unsupported;
  if (!total) return <p className="rm-empty-line">No verification was run for this research.</p>;
  const pct = (n: number) => `${(n / total) * 100}%`;
  return <div className="rm-verification">
    <div className="rm-verify-summary">
      <div className="rm-chip-row"><StatusPill>{counts.supported} supported</StatusPill><StatusPill status="partial">{counts.partial} partial</StatusPill><StatusPill status="unsupported">{counts.unsupported} unsupported</StatusPill></div>
      <div className="rm-verify-bar"><i className="supported" style={{ width: pct(counts.supported) }}/><i className="partial" style={{ width: pct(counts.partial) }}/><i className="unsupported" style={{ width: pct(counts.unsupported) }}/></div>
      <small>{data.coverage}</small>
    </div>
    {data.groups.map((group) => <section className="rm-claim-group" key={group.section}>
      <div className="rm-claim-group-head"><h3>{group.section}</h3><small>{group.coverage}</small></div>
      {group.claims.map((claim) => <details className={`rm-claim ${claim.label}`} key={claim.id}>
        <summary><span className="rm-claim-id">C{claim.id}</span><div><p>{claim.text}</p><span><StatusPill status={claim.label}>{claim.label === "supported" ? "Supported" : claim.label === "partial" ? "Partially supported" : "Unsupported · removed"}</StatusPill>{claim.sources.length > 0 && <small>Sources {claim.sources.join(", ")}</small>}</span></div><Icon name="chevron" size={18}/></summary>
        <div className="rm-claim-detail"><strong>Critic</strong><p>{claim.reason || "The cited passages state this claim."}</p>
          {claim.passages.map((p) => <blockquote key={p.id}>{p.text.length > 420 ? `${p.text.slice(0, 420)}…` : p.text}<span>{p.section || "Source passage"}</span></blockquote>)}
        </div>
      </details>)}
    </section>)}
  </div>;
}

function ReaderDetails({ items }: { items: Run["reader"] }) {
  return <div className="rm-reader">
    {items.map((p, i) => <details className="rm-reader-card" open={i === 0} key={i}>
      <summary><span className="rm-num big">{i + 1}</span><div><strong>{p.title}</strong><small>{[p.authors, p.year].filter(Boolean).join(" · ")}</small></div><Icon name="chevron" size={18}/></summary>
      <div className="rm-extract">
        <div><label><span className="rm-tile small blue"><Icon name="search" size={12}/></span>Problem</label><p>{p.problem}</p></div>
        <div><label><span className="rm-tile small purple"><Icon name="settings" size={12}/></span>Method</label><p>{p.method}</p></div>
        <div><label><span className="rm-tile small orange"><Icon name="layers" size={12}/></span>Dataset and metrics</label><p>{p.dataset}{p.metrics && p.metrics !== "not stated" ? ` · ${p.metrics}` : ""}</p></div>
        <div><label><span className="rm-tile small green"><Icon name="check" size={12}/></span>Key finding</label><p>{p.findings}</p></div>
      </div>
    </details>)}
  </div>;
}

function RunLog({ rows }: { rows: Run["log"] }) {
  const index = (agent: string) => AGENTS.findIndex((a) => agent.toLowerCase().startsWith(a.name.toLowerCase()));
  return <div className="rm-log">{rows.map((x, i) => {
    const a = index(x.agent);
    return <div className="rm-log-row" key={i}><time>{x.time}</time>{a >= 0 ? <AgentIcon index={a} size={24}/> : <span className="rm-tile small"><Icon name="spark" size={12}/></span>}<span>{x.agent}</span><p>{x.text}</p></div>;
  })}</div>;
}

function HowItWorks({ onStart }: { onStart: () => void }) {
  const details = [
    "Turns the research question into focused search queries, synonyms and domain keywords.",
    "Queries OpenAlex, Semantic Scholar and arXiv, removes duplicates and ranks the papers by relevance.",
    "Downloads the PDFs, splits them into sections and passages with PyMuPDF and builds a vector store.",
    "Uses retrieval to extract each paper's problem, method, data, metrics and findings with evidence.",
    "Lines the extracted evidence up in one table and finds the patterns across the studies.",
    "Writes a literature synthesis from the retrieved passages, citing a source for every claim.",
    "Checks every claim against its passages, sends weak ones back for revision and removes unsupported ones.",
  ];
  const stack = [
    ["LangGraph", "Agent orchestration", "blue"], ["Google Gemini", "Reasoning and writing", "purple"], ["BGE embeddings", "Retrieval", "green"],
    ["OpenAlex", "Scholarly search", "cyan"], ["Semantic Scholar", "Metadata and citations", "orange"], ["arXiv", "Preprints and full text", "pink"],
    ["PyMuPDF", "PDF extraction", "yellow"], ["React · FastAPI", "Interface and API", "blue"],
  ];
  return <main className="rm-how">
    <section className="rm-how-hero">
      <span className="rm-tile blue big"><Icon name="spark" size={30}/></span>
      <h1>Research you can trace, <span>not just trust.</span></h1>
      <p className="rm-lead">ResearchMind coordinates seven specialised agents that search the scientific record, read the primary sources and check every claim before it reaches your report.</p>
      <button className="rm-filled-button large" onClick={onStart}>Start researching <Icon name="arrow" size={18}/></button>
    </section>
    <section>
      <div className="rm-section-head"><h2>One question, seven agents</h2></div>
      <div className="rm-flow">{AGENTS.map((agent, i) => <div className="rm-flow-step" key={agent.name}><AgentIcon index={i} size={44}/><strong>{agent.name}</strong>{i < AGENTS.length - 1 && <Icon name="arrow" size={16}/>}</div>)}</div>
      <p className="rm-flow-note"><Icon name="refresh" size={15}/> The Critic sends weak claims back to the Writer, up to the number of revisions you allow.</p>
    </section>
    <section>
      <div className="rm-section-head"><h2>What each agent does</h2></div>
      <div className="rm-how-grid">{AGENTS.map((agent, i) => <article key={agent.name}><AgentIcon index={i} size={40}/><h3>{agent.name}</h3><p>{details[i]}</p></article>)}</div>
    </section>
    <section>
      <div className="rm-section-head"><h2>Why the claims can be trusted</h2></div>
      <div className="rm-how-grid three">
        <article><span className="rm-tile cyan"><Icon name="search" size={20}/></span><h3>Only real papers</h3><p>Every source comes from scholarly search APIs, never from generated references.</p></article>
        <article><span className="rm-tile blue"><Icon name="file" size={20}/></span><h3>Passage-level citations</h3><p>Each claim links to the exact passages it rests on, not just a paper title.</p></article>
        <article><span className="rm-tile green"><Icon name="shield" size={20}/></span><h3>Independent checking</h3><p>The Critic checks claims against the evidence and removes anything unsupported.</p></article>
      </div>
    </section>
    <section>
      <div className="rm-section-head"><h2>Technology</h2></div>
      <div className="rm-stack">{stack.map(([name, role, color]) => <div key={name}><span className={`rm-tile small ${color}`}>{name.slice(0, 2)}</span><p><strong>{name}</strong>{role}</p></div>)}</div>
    </section>
  </main>;
}
