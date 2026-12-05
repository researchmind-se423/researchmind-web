import { useEffect, useMemo, useState } from "react";
import { api, waitForJob, type Agent, type Message, type Model, type Run, type RunSummary } from "./api";

type IconName =
  | "spark"
  | "search"
  | "settings"
  | "download"
  | "file"
  | "chevron"
  | "external"
  | "check"
  | "clock"
  | "book"
  | "filter"
  | "copy"
  | "arrow"
  | "sidebar";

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
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    book: <><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H11v17H7.5A3.5 3.5 0 0 0 4 22z"/><path d="M20 5.5A3.5 3.5 0 0 0 16.5 2H13v17h3.5A3.5 3.5 0 0 1 20 22z"/></>,
    filter: <path d="M4 5h16l-6 7v6l-4 2v-8z"/>,
    copy: <><rect x="8" y="8" width="11" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/></>,
    arrow: <><path d="M5 12h14"/><path d="m15 8 4 4-4 4"/></>,
    sidebar: <><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

const examples = [
  "How is contrastive learning used for medical image segmentation with limited labels?",
  "What retrieval-augmented generation methods reduce hallucination in LLMs?",
  "How are graph neural networks applied to traffic forecasting?",
];

// Node colour per agent, in pipeline order (as in the design).
const tones = ["violet", "blue", "cyan", "amber", "pink", "violet", "green"];
const tabs = ["Summary", "Papers", "Comparison", "Verification", "Reader details", "Run log"];
const lengths = { Short: "short", Medium: "medium", Long: "long" } as const;
type LengthName = keyof typeof lengths;

type SourceStatus = "processing" | "ready" | "failed";
type UserSource = { id: string; paperId?: string; title: string; kind: "PDF" | "Link"; status: SourceStatus };
type ActiveJob = { kind: "research" | "sources"; question: string; agents: Agent[]; elapsed: string };

const blankAgents: Agent[] = ["Planner", "Search", "Ingest", "Reader", "Comparison", "Writer", "Critic"].map((name, i) => ({
  id: name.toLowerCase(), name, status: i === 0 ? "running" : "waiting", detail: "", warning: "", time: "",
}));

function StatusPill({ children, status = "supported" }: { children: React.ReactNode; status?: "supported" | "partial" | "unsupported" }) {
  return <span className={`status-pill ${status}`}>
    {status === "supported" ? <Icon name="check" size={13}/> : <span className="status-symbol">{status === "partial" ? "!" : "×"}</span>}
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

/** Text with [n] citations turned into clickable citation marks. */
function Cited({ text, onCite }: { text: string; onCite?: (n: number) => void }) {
  return <>{text.split(/(\[\d+\])/).map((part, i) => {
    const m = /^\[(\d+)\]$/.exec(part);
    return m ? <Citation key={i} n={+m[1]} onCite={onCite}/> : part;
  })}</>;
}

function ResearchComposer({
  value, setValue, onSubmit, placeholder, sources, onRemoveSource, onPdf, link, setLink, onAddLink,
  models, selectedModel, onSelectModel, disabled, settingsAction,
  ownSourcesOnly, setOwnSourcesOnly,
}: {
  value: string; setValue: (value: string) => void; onSubmit: () => void; placeholder: string;
  sources: UserSource[]; onRemoveSource: (id: string) => void; onPdf: (event: React.ChangeEvent<HTMLInputElement>) => void;
  link: string; setLink: (value: string) => void; onAddLink: () => void; models: Model[]; selectedModel: string;
  onSelectModel: (model: string) => void; disabled?: boolean;
  settingsAction?: { open: boolean; toggle: () => void };
  ownSourcesOnly?: boolean; setOwnSourcesOnly?: (value: boolean) => void;
}) {
  const [sourceMenuOpen, setSourceMenuOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const current = models.find((model) => model.id === selectedModel);
  return <div className="shared-composer-wrap">
    <div className="shared-composer">
      {sources.length > 0 && <div className="composer-source-chips">{sources.map((source) => <span className="composer-source-chip" key={source.id}>
        <Icon name={source.kind === "PDF" ? "file" : "external"} size={12}/><b title={source.title}>{source.title}</b>
        <small className={source.status}>{source.status}</small>
        <button onClick={() => onRemoveSource(source.id)} aria-label={`Remove ${source.title}`}>×</button>
      </span>)}</div>}
      <textarea value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); onSubmit(); } }} placeholder={placeholder}/>
      <div className="shared-composer-actions">
        <div className="add-source-wrap">
          <button className={sourceMenuOpen ? "add-source-button active" : "add-source-button"} onClick={() => { setSourceMenuOpen(!sourceMenuOpen); setModelOpen(false); }}><span>+</span> Add source</button>
          {sourceMenuOpen && <div className="source-popover">
            <label><Icon name="file" size={15}/><span><strong>Upload PDF</strong><small>Add one or more papers</small></span><input type="file" accept=".pdf,application/pdf" multiple onChange={(event) => { onPdf(event); setSourceMenuOpen(false); }}/></label>
            <button onClick={() => setLinkOpen(!linkOpen)}><Icon name="external" size={15}/><span><strong>Add link</strong><small>arXiv, DOI, or PDF URL</small></span></button>
            {linkOpen && <div className="popover-link-input"><input autoFocus value={link} onChange={(event) => setLink(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && link.trim()) { onAddLink(); setSourceMenuOpen(false); setLinkOpen(false); } }} placeholder="Paste a paper link…"/><button disabled={!link.trim()} onClick={() => { onAddLink(); setSourceMenuOpen(false); setLinkOpen(false); }}>Add</button></div>}
            {setOwnSourcesOnly && <label className="popover-source-only"><input type="checkbox" checked={ownSourcesOnly} onChange={(event) => setOwnSourcesOnly(event.target.checked)}/><span/> Use only my sources</label>}
          </div>}
        </div>
        {settingsAction && <button className={settingsAction.open ? "composer-settings-button active" : "composer-settings-button"} onClick={settingsAction.toggle}><Icon name="settings" size={15}/> Settings</button>}
        <div className="composer-model-wrap">
          <button className="model-select-button" onClick={() => { setModelOpen(!modelOpen); setSourceMenuOpen(false); }}><span className="model-dot"/>{current?.short ?? "Model"}<Icon name="chevron" size={13}/></button>
          {modelOpen && <div className="model-menu">
            <div className="model-menu-head"><strong>Choose a model</strong><span>Automatic failover is on</span></div>
            {models.map((model) => {
              const unavailable = !model.has_key || model.remaining <= 0;
              return <button key={model.id} disabled={unavailable} className={selectedModel === model.id ? "selected" : ""} onClick={() => { onSelectModel(model.id); setModelOpen(false); }}>
                <span className="model-radio"/><div><strong>{model.name}{model.id === "gemini-flash" && <em>DEFAULT</em>}</strong><small>{model.about}</small></div>
                <span className={`quota ${unavailable ? "empty" : ""}`}>{model.has_key ? <><b>{model.remaining}</b> / {model.limit} left</> : "No API key"}</span>
              </button>;
            })}
          </div>}
        </div>
        <button className="composer-submit" onClick={onSubmit} disabled={!value.trim() || disabled} aria-label="Send"><Icon name="arrow" size={18}/></button>
      </div>
    </div>
  </div>;
}

export default function App() {
  const [page, setPage] = useState<"research" | "how">("research");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [sessions, setSessions] = useState<RunSummary[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const [sessionSearch, setSessionSearch] = useState("");
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [activeTab, setActiveTab] = useState("Summary");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [length, setLength] = useState<LengthName>("Medium");
  const [paperCount, setPaperCount] = useState(8);
  const [revisions, setRevisions] = useState(2);
  const [expandedPaper, setExpandedPaper] = useState<number | null>(null);
  const [job, setJob] = useState<ActiveJob | null>(null);
  const [copied, setCopied] = useState(false);
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState("gemini-flash");
  const [sources, setSources] = useState<UserSource[]>([]);
  const [sourceLink, setSourceLink] = useState("");
  const [ownSourcesOnly, setOwnSourcesOnly] = useState(false);
  const [followUp, setFollowUp] = useState("");
  const [answering, setAnswering] = useState<string | null>(null);
  const [runNotice, setRunNotice] = useState("");

  const running = job?.kind === "research";
  const currentModel = models.find((model) => model.id === selectedModel);

  async function refreshSessions() {
    try { setSessions(await api.runs()); } catch (e) { setRunNotice(`Could not reach the ResearchMind API: ${(e as Error).message}`); }
  }

  async function refreshModels() {
    try {
      const info = await api.models();
      setModels(info.models);
      return info;
    } catch { return null; }
  }

  useEffect(() => {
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
  }, []);

  async function loadRun(id: string) {
    try {
      setRun(await api.run(id));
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
    try {
      const { job_id } = await api.research({
        question: text, model: selectedModel, length: lengths[length], max_papers: paperCount, max_revisions: revisions,
        source_ids: ready.map((s) => s.paperId!), only_mine: ownSourcesOnly && ready.length > 0,
      });
      setRunNotice("");
      setSelectedSession("__running");
      setRun(null);
      setActiveTab("Summary");
      setJob({ kind: "research", question: text, agents: blankAgents, elapsed: "0s" });
      const done = await waitForJob(job_id, (j) => setJob({ kind: "research", question: text, agents: j.agents, elapsed: j.elapsed }));
      setJob(null);
      if (done.status === "done" && done.run_id) {
        setSources([]);
        setOwnSourcesOnly(false);
        setRunNotice(done.notice);
        setSelectedSession(done.run_id);
        await loadRun(done.run_id);
      } else {
        setSelectedSession("__draft");
        setRunNotice(`The research could not be completed: ${done.error}`);
      }
    } catch (e) {
      setJob(null);
      setRunNotice(`The research could not be started: ${(e as Error).message}`);
    }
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
  }

  function newResearch() {
    if (running) return;
    setPage("research");
    setSelectedSession(null);
    setRun(null);
    setQuestion("");
    setSettingsOpen(false);
    setOpenMenu(null);
    setSources([]);
    setOwnSourcesOnly(false);
    setRunNotice("");
  }

  // A source added to a finished research: read it, then rewrite and re-verify the summary.
  async function regenerateWith(source: UserSource) {
    if (!run || !source.paperId) return;
    setRunNotice(`Reading "${source.title}", then rewriting and re-verifying the summary…`);
    try {
      const { job_id } = await api.addSources(run.id, [source.paperId], selectedModel);
      setJob({ kind: "sources", question: run.question, agents: run.agents, elapsed: run.elapsed });
      const done = await waitForJob(job_id, () => undefined);
      setJob(null);
      if (done.status === "done") {
        await loadRun(run.id);
        setSources((current) => current.filter((item) => item.id !== source.id));
        setRunNotice(`Source ready. The summary was regenerated with the new evidence. ${done.notice}`.trim());
      } else {
        setRunNotice(`The summary could not be regenerated: ${done.error}`);
      }
    } catch (e) {
      setJob(null);
      setRunNotice(`The summary could not be regenerated: ${(e as Error).message}`);
    }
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

  async function renameSession(item: RunSummary) {
    const name = window.prompt("Rename research", item.question)?.trim();
    setOpenMenu(null);
    if (!name) return;
    await api.rename(item.id, name).catch((e: Error) => setRunNotice(e.message));
    refreshSessions();
    if (run?.id === item.id) setRun({ ...run, question: name });
  }

  async function deleteSession(item: RunSummary) {
    setOpenMenu(null);
    if (!window.confirm(`Delete "${item.question}"? This cannot be undone.`)) return;
    await api.remove(item.id).catch((e: Error) => setRunNotice(e.message));
    if (selectedSession === item.id) newResearch();
    refreshSessions();
  }

  function copySummary() {
    if (!run) return;
    navigator.clipboard?.writeText(run.summary.map((s) => `${s.title}\n\n${s.paragraphs.join("\n\n")}`).join("\n\n"));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  function showPaper(n: number) {
    setActiveTab("Papers");
    setExpandedPaper(n);
  }

  const filteredSessions = sessions.filter((session) => session.question.toLowerCase().includes(sessionSearch.toLowerCase()));
  const pipelineAgents = job?.kind === "research" ? job.agents : run?.agents ?? blankAgents;
  const totalTime = running ? job!.elapsed : run?.elapsed ?? "";
  const headerQuestion = running ? job!.question : run?.question ?? "";
  const headerModel = running ? currentModel?.name : run?.model_name;
  const paperCountNow = run?.papers.length ?? 0;
  const showChat = !running && Boolean(run);
  const addSourceBlock = (
                    <div className="nb-add-source">
                      <button className={addOpen ? "active" : ""} onClick={() => setAddOpen(!addOpen)}><span>+</span> Add source</button>
                      {addOpen && <div className="nb-add-menu">
                        <label><Icon name="file" size={14}/> Upload PDF<input type="file" accept=".pdf,application/pdf" multiple onChange={(event) => { addPdf(event); setAddOpen(false); }}/></label>
                        <div><input value={sourceLink} onChange={(event) => setSourceLink(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && sourceLink.trim()) { addLinkSource(); setAddOpen(false); } }} placeholder="arXiv, DOI or PDF link…"/><button disabled={!sourceLink.trim()} onClick={() => { addLinkSource(); setAddOpen(false); }}>Add</button></div>
                      </div>}
                    </div>
  );

  return (
    <div className="chat-app nb-app">
      <header className="topbar">
        <button className="brand topbar-brand" onClick={newResearch} title="Home">
          <div className="brand-mark"><Icon name="spark" size={18}/></div>
          <span>Research<span>Mind</span></span>
        </button>
        <div className="topbar-actions">
          <button className={`topbar-link ${page === "how" ? "active" : ""}`} onClick={() => setPage("how")}><Icon name="book" size={14}/> How it works</button>
          <span className="topbar-model" title={currentModel ? (currentModel.has_key ? `${currentModel.remaining} requests left today` : "No API key") : ""}><span className="model-dot"/>{currentModel?.short ?? "…"}{currentModel?.has_key && <small>{currentModel.remaining} left</small>}</span>
          <button className="topbar-new" onClick={() => startDraft()}><span>+</span> New research</button>
        </div>
      </header>

      <main className="chat-main">
        {page === "how" ? <HowItWorks onStart={() => startDraft()}/> : selectedSession === null ? (
          <section className="nb-home">
            <div className="nb-home-head">
              <h1>Welcome to Research<span>Mind</span></h1>
              <p>Seven agents find, read, compare and verify the scientific literature for your question.</p>
            </div>
            {runNotice && <div className="run-notice new-notice"><Icon name="spark" size={16}/><span>{runNotice}</span><button onClick={() => setRunNotice("")}>×</button></div>}
            <div className="recent-head"><h2>Recent research</h2>{sessions.length > 0 && <div className="recent-search"><Icon name="search" size={14}/><input value={sessionSearch} onChange={(e) => setSessionSearch(e.target.value)} placeholder="Search past research"/></div>}</div>
            <div className="recent-grid">
              <button className="recent-create" onClick={() => startDraft()}><span>+</span><strong>Create new research</strong></button>
              {filteredSessions.map((session) => <div className="recent-card" key={session.id}>
                <button className="recent-open" onClick={() => openRun(session)} title={session.question}>
                  <span className="recent-icon"><Icon name="book" size={15}/></span>
                  <strong>{session.question}</strong>
                  <small>{session.group} · {session.date} · {session.papers} papers{session.model_short && <em>{session.model_short}</em>}</small>
                </button>
                <button className="recent-menu-trigger" aria-label={`Actions for ${session.question}`} onClick={() => setOpenMenu(openMenu === session.id ? null : session.id)}>⋯</button>
                {openMenu === session.id && <div className="session-menu recent-menu"><button onClick={() => renameSession(session)}>Rename</button><button className="delete" onClick={() => deleteSession(session)}>Delete</button></div>}
              </div>)}
            </div>
            {sessionSearch && filteredSessions.length === 0 && <p className="recent-empty">No research matches “{sessionSearch}”.</p>}
            <div className="recent-head nb-examples-head"><h2>Try an example</h2></div>
            <div className="nb-example-grid">{examples.map((example, i) => <button key={example} onClick={() => startDraft(example)}>
              <span className={`nb-example-tag ${["violet", "blue", "green"][i]}`}>{["Medical imaging", "Language models", "Graph learning"][i]}</span>
              <strong>{example}</strong><small>Start with this question <Icon name="arrow" size={12}/></small>
            </button>)}</div>
          </section>
        ) : selectedSession === "__draft" ? (
          <div className="report-shell nb-shell">
            <section className="nb-grid" style={{ gridTemplateColumns: "290px minmax(0, 1fr) 320px" }}>
              <aside className="nb-panel nb-sources">
                <div className="nb-panel-head"><span className="nb-head-icon"><Icon name="book" size={14}/></span><h2>Sources</h2>{sources.length > 0 && <small>{sources.length}</small>}</div>
                <div className="nb-body">
                  {addSourceBlock}
                  {sources.map((source) => <div className={`nb-pending ${source.status}`} key={source.id}><Icon name={source.kind === "PDF" ? "file" : "external"} size={13}/><span title={source.title}>{source.title}</span><small>{source.status}</small><button onClick={() => removeSource(source.id)} aria-label={`Remove ${source.title}`}>×</button></div>)}
                  {sources.some((s) => s.status === "ready") && <label className="nb-only-mine"><input type="checkbox" checked={ownSourcesOnly} onChange={(e) => setOwnSourcesOnly(e.target.checked)}/><span><strong>Use only my sources</strong><small>Skip the literature search</small></span></label>}
                  {sources.length === 0 && <div className="nb-sources-empty"><span><Icon name="file" size={18}/></span><strong>Your sources appear here</strong><p>Add PDFs or arXiv, DOI and PDF links. The agents also search OpenAlex, Semantic Scholar and arXiv for you.</p></div>}
                </div>
              </aside>

              <section className="nb-panel nb-draft">
                <div className="nb-panel-head"><span className="nb-head-icon"><Icon name="spark" size={14}/></span><h2>New research</h2></div>
                <div className="nb-body nb-draft-body">
                  <div className="new-research-mark"><Icon name="spark" size={26}/></div>
                  <h1>What would you like to explore?</h1>
                  <p>Ask a research question. The report opens here once every claim has been checked against its sources.</p>
                  {runNotice && <div className="run-notice"><Icon name="spark" size={16}/><span>{runNotice}</span><button onClick={() => setRunNotice("")}>×</button></div>}
                  <div className="nb-chips">{examples.map((example) => <button key={example} onClick={() => setQuestion(example)}>{example}</button>)}</div>
                </div>
                <div className="nb-draft-composer">
                  <ResearchComposer
                    value={question} setValue={setQuestion} onSubmit={startResearch} placeholder="Ask a scientific research question…"
                    sources={[]} onRemoveSource={removeSource} onPdf={addPdf} link={sourceLink} setLink={setSourceLink} onAddLink={addLinkSource}
                    models={models} selectedModel={selectedModel} onSelectModel={setSelectedModel}
                    disabled={sources.some((s) => s.status === "processing")}
                  />
                </div>
              </section>

              <aside className="nb-panel nb-studio">
                <div className="nb-panel-head"><span className="nb-head-icon"><Icon name="settings" size={14}/></span><h2>Studio</h2></div>
                <div className="nb-body">
                  <p className="nb-studio-label">Report length</p>
                  <div className="nb-length">{(Object.keys(lengths) as LengthName[]).map((x) => <button className={length === x ? "selected" : ""} onClick={() => setLength(x)} key={x}><strong>{x}</strong><small>{x === "Short" ? "~300 words" : x === "Medium" ? "~600 words" : "~1,000 words"}</small></button>)}</div>
                  <div className="nb-range"><p className="nb-studio-label">Papers to read <b>{paperCount}</b></p><input type="range" min="3" max="12" value={paperCount} onChange={(e) => setPaperCount(+e.target.value)}/><div className="range-labels"><span>3</span><span>12</span></div></div>
                  <div className="nb-range"><p className="nb-studio-label">Critic revisions <b>{revisions}</b></p><input type="range" min="0" max="3" value={revisions} onChange={(e) => setRevisions(+e.target.value)}/><div className="range-labels"><span>0</span><span>3</span></div></div>
                  <p className="nb-studio-label">What happens next</p>
                  <ol className="nb-steps">{blankAgents.map((agent, i) => <li key={agent.id}><span className={`agent-node ${tones[i]}`}>{i + 1}</span><strong>{agent.name}</strong><small>{["plans the searches", "finds and ranks papers", "reads the full texts", "extracts the evidence", "compares the papers", "writes a cited summary", "verifies every claim"][i]}</small></li>)}</ol>
                </div>
              </aside>
            </section>
          </div>
        ) : (
          <div className="report-shell nb-shell">
            {runNotice && <div className="run-notice"><Icon name="spark" size={16}/><span>{runNotice}</span><button onClick={() => setRunNotice("")}>×</button></div>}
            <section className="nb-grid" style={{ gridTemplateColumns: `${leftOpen ? "290px" : "46px"} minmax(0, 1fr)${showChat ? (rightOpen ? " 350px" : " 46px") : ""}` }}>
              {leftOpen ? <aside className="nb-panel nb-sources">
                <div className="nb-panel-head"><span className="nb-head-icon"><Icon name="book" size={14}/></span><h2>Sources</h2>{run && !running && <small>{run.papers.length}</small>}<button className="nb-collapse" onClick={() => setLeftOpen(false)} title="Collapse sources" aria-label="Collapse sources"><Icon name="sidebar" size={16}/></button></div>
                <div className="nb-body">
                  <button className={`nb-pipeline-row ${running ? "running" : ""}`} onClick={() => setPipelineOpen(!pipelineOpen)}>
                    <span className="nb-pipeline-icon">{running ? <span className="pulse"/> : <Icon name="check" size={13}/>}</span>
                    <span><strong>{running ? "Research in progress" : "Research complete"}</strong><small>{progress}/7 agents · {totalTime}</small></span>
                    <Icon name="chevron" size={14}/>
                  </button>
                  {running && <div className="progress-track nb-progress"><div style={{ width: `${progressPercent}%` }}/></div>}
                  {(pipelineOpen || running) && <div className="agent-list nb-agents">
                    {pipelineAgents.map((agent, i) => {
                      const done = agent.status === "done";
                      const current = agent.status === "running";
                      return <div className={`agent ${done ? "done" : ""} ${current ? "current" : ""}`} key={agent.id}>
                        <div className={`agent-node ${tones[i]}`}>{done ? <Icon name="check" size={14}/> : current ? <span className="pulse"/> : i + 1}</div>
                        <div><strong>{agent.name}<em className={`agent-state ${done ? "done" : current ? "running" : ""}`}>{done ? "Done" : current ? "Running" : "Waiting"}</em></strong><span>{current ? "Working on this stage…" : done ? agent.detail : "Queued for processing"}</span>{done && agent.warning && <span className="agent-warning">! {agent.warning}</span>}</div>
                        {(done || current) && <span className="agent-time">{done ? agent.time : "…"}</span>}
                      </div>;
                    })}
                  </div>}
                  {run && !running && <>
                    {addSourceBlock}
                    {sources.map((source) => <div className={`nb-pending ${source.status}`} key={source.id}><Icon name={source.kind === "PDF" ? "file" : "external"} size={13}/><span>{source.title}</span><small>{source.status}</small></div>)}
                    <ul className="nb-source-list">{run.papers.map((paper) => <li key={paper.id}>
                      <button className={activeTab === "Papers" && expandedPaper === paper.n ? "active" : ""} onClick={() => showPaper(paper.n)} title={paper.title}>
                        <span className="nb-num">{paper.n}</span>
                        <span className="nb-source-text"><strong>{paper.title}</strong><small>{[paper.authors, paper.year].filter(Boolean).join(" · ")}</small></span>
                        {paper.mine && <em>Yours</em>}
                      </button>
                    </li>)}</ul>
                  </>}
                </div>
              </aside> : <aside className="nb-panel nb-rail"><button onClick={() => setLeftOpen(true)} title="Show sources" aria-label="Show sources"><Icon name="sidebar" size={16}/></button><span>Sources</span></aside>}

              <section className="nb-panel nb-report">
                <header className="nb-report-head">
                  <div><p className="eyebrow">RESEARCH REPORT</p><h1>{headerQuestion || "Loading…"}</h1><span className="nb-meta"><Icon name="clock" size={12}/> {running ? "Running" : "Saved automatically"}{headerModel && <><i/><b className="report-model"><span className="model-dot"/>{headerModel}</b></>}{run?.updated && <><i/>Updated with your sources</>}</span></div>
                  {run && !running && <div className="nb-exports"><button onClick={() => download(api.exportUrl(run.id, "md"))} title="Download Markdown"><Icon name="download" size={14}/> MD</button><button onClick={() => download(api.exportUrl(run.id, "bib"))} title="Download BibTeX"><Icon name="book" size={14}/> BibTeX</button><button className="primary" onClick={() => download(api.exportUrl(run.id, "pdf"))} title="Download PDF"><Icon name="file" size={14}/> PDF</button></div>}
                </header>
                {running || !run ? <div className="nb-body waiting-card">
                  <div className="conversation-empty"><span><Icon name="spark" size={17}/></span><strong>{running ? "The agents are working on your question" : "Loading the research…"}</strong><p>{running ? "The report opens here once the Critic has verified every claim. This usually takes 1–3 minutes." : ""}</p></div>
                </div> : <>
                  <div className="nb-stats">
                    <span><Icon name="search" size={13}/><b>{run.metrics.found}</b> found · {run.metrics.selected} selected</span>
                    <span><Icon name="book" size={13}/><b>{run.metrics.full_text}/{run.metrics.selected}</b> full text</span>
                    <span className="good"><Icon name="check" size={13}/><b>{run.metrics.claims ? `${run.metrics.supported}/${run.metrics.claims}` : "–"}</b> claims supported</span>
                    <span><Icon name="spark" size={13}/><b>{run.metrics.revisions}</b> of {run.metrics.max_revisions} revisions</span>
                    <span><Icon name="clock" size={13}/><b>{run.metrics.time}</b></span>
                  </div>
                  <nav className="tabs">{tabs.map((tab) => <button key={tab} className={activeTab === tab ? "active" : ""} onClick={() => setActiveTab(tab)}>{tab}{tab === "Papers" && <span>{run.papers.length}</span>}{tab === "Verification" && <span className="verified-count">{run.metrics.claims}</span>}</button>)}</nav>
                  <div className="nb-body tab-content">
                    {activeTab === "Summary" && <Summary run={run} onCopy={copySummary} copied={copied} onCite={showPaper}/>}
                    {activeTab === "Papers" && <Papers papers={run.papers} expanded={expandedPaper} setExpanded={setExpandedPaper}/>}
                    {activeTab === "Comparison" && <Comparison data={run.comparison} onCite={showPaper}/>}
                    {activeTab === "Verification" && <Verification data={run.verification}/>}
                    {activeTab === "Reader details" && <ReaderDetails items={run.reader}/>}
                    {activeTab === "Run log" && <RunLog rows={run.log}/>}
                  </div>
                </>}
              </section>

              {showChat && run && (rightOpen ? <aside className="nb-panel nb-chat side-followup-panel">
                <div className="nb-panel-head"><span className="nb-head-icon"><Icon name="spark" size={14}/></span><h2>Chat</h2><small>{paperCountNow} papers</small><button className="nb-collapse" onClick={() => setRightOpen(false)} title="Collapse chat" aria-label="Collapse chat"><Icon name="sidebar" size={16}/></button></div>
                <div className="side-conversation">
                  {run.conversation.length > 0 || answering
                    ? <Conversation messages={run.conversation} answering={answering} onNewResearch={() => startDraft()} onCite={showPaper}/>
                    : <div className="conversation-empty"><span><Icon name="spark" size={17}/></span><strong>Ask the research</strong><p>Answers come only from these papers and are checked by the Critic.</p></div>}
                </div>
                <ResearchComposer
                  value={followUp} setValue={setFollowUp} onSubmit={askFollowUp} placeholder={`Ask about these ${paperCountNow} papers…`}
                  sources={sources} onRemoveSource={removeSource} onPdf={addPdf} link={sourceLink} setLink={setSourceLink} onAddLink={addLinkSource}
                  models={models} selectedModel={selectedModel} onSelectModel={setSelectedModel} disabled={Boolean(answering) || Boolean(job)}
                />
              </aside> : <aside className="nb-panel nb-rail"><button onClick={() => setRightOpen(true)} title="Show chat" aria-label="Show chat"><Icon name="sidebar" size={16}/></button><span>Chat</span></aside>)}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function Citation({ n, onCite }: { n: number; onCite?: (n: number) => void }) {
  return <button className="citation" title={`View paper ${n}`} onClick={() => onCite?.(n)}>{n}</button>;
}

function Summary({ run, onCopy, copied, onCite }: { run: Run; onCopy: () => void; copied: boolean; onCite: (n: number) => void }) {
  const { metrics } = run;
  return <article className="summary">
    <div className="summary-meta"><div><StatusPill>{metrics.claims} claims reviewed</StatusPill><span>{metrics.words} words</span><span>{metrics.selected} papers</span>{metrics.mine > 0 && <span className="your-source-count">{metrics.mine} your {metrics.mine === 1 ? "source" : "sources"}</span>}</div><button onClick={onCopy}><Icon name="copy" size={15}/>{copied ? "Copied" : "Copy summary"}</button></div>
    {run.updated && <div className="regenerated-note"><Icon name="spark" size={16}/><div><strong>Summary regenerated</strong><p>Evidence from your sources has been incorporated and re-verified.</p></div></div>}
    {run.summary.map((section, i) => <section key={i}>
      {section.title && <h3>{section.title}</h3>}
      {section.paragraphs.map((p, j) => <p key={j}><Cited text={p} onCite={onCite}/></p>)}
    </section>)}
  </article>;
}

function Papers({ papers, expanded, setExpanded }: { papers: Run["papers"]; expanded: number | null; setExpanded: (i: number | null) => void }) {
  const [paperSearch, setPaperSearch] = useState("");
  const [filter, setFilter] = useState<"All" | "High relevance" | "Your sources">("All");
  const [showAll, setShowAll] = useState(false);
  const filteredPapers = papers.filter((paper) => `${paper.title} ${paper.authors} ${paper.year ?? ""}`.toLowerCase().includes(paperSearch.toLowerCase())
    && (filter === "All" || (filter === "Your sources" ? paper.mine : paper.score === "High relevance")));
  const visible = showAll || paperSearch || filter !== "All" || expanded ? filteredPapers : filteredPapers.slice(0, 5);
  const nextFilter = () => setFilter(filter === "All" ? "High relevance" : filter === "High relevance" ? "Your sources" : "All");
  return <div className="papers-view">
    <div className="view-toolbar"><div><Icon name="search" size={16}/><input value={paperSearch} onChange={(e) => setPaperSearch(e.target.value)} placeholder="Search by title, author, or year"/></div><button onClick={nextFilter}><Icon name="filter" size={15}/> {filter === "All" ? "Filter" : filter}</button><span>{filteredPapers.length} of {papers.length} papers</span></div>
    {filteredPapers.length === 0 && <div className="paper-empty"><Icon name="search" size={20}/><strong>No matching papers</strong><p>Try a different title, author, or year.</p></div>}
    {visible.map((paper) => <div className={`paper-row ${paper.mine ? "user-paper" : ""}`} key={paper.id}>
      <div className="rank">{paper.n}</div>
      <div className="paper-main">
        <div className="paper-title-row"><h3>{paper.title}</h3>{paper.mine ? <span className="your-source-badge">Your source</span> : <span className={`score ${paper.score.startsWith("High") ? "" : "medium"}`}>{paper.score}</span>}</div>
        <p>{paper.authors || "Unknown authors"} <span>·</span> {paper.year ?? "n.d."}{paper.citations != null && <> <span>·</span> {paper.citations.toLocaleString()} citations</>}</p>
        <div className="paper-links"><span>{paper.source}</span>{paper.url && <button onClick={() => window.open(paper.url!, "_blank", "noopener")}><Icon name="external" size={13}/> Paper</button>}{paper.pdf && <button onClick={() => window.open(paper.pdf!, "_blank", "noopener")}><Icon name="file" size={13}/> PDF</button>}<button onClick={() => setExpanded(expanded === paper.n ? null : paper.n)}>Abstract <Icon name="chevron" size={13}/></button></div>
        {expanded === paper.n && <p className="abstract">{paper.abstract || "No abstract available."}</p>}
      </div>
    </div>)}
    {visible.length < filteredPapers.length && <button className="show-more" onClick={() => setShowAll(true)}>Show {filteredPapers.length - visible.length} more papers <Icon name="chevron" size={14}/></button>}
  </div>;
}

function Conversation({
  messages, answering, onNewResearch, onCite,
}: {
  messages: Message[]; answering: string | null; onNewResearch: () => void; onCite: (n: number) => void;
}) {
  const verified = (m: Message) => (m.counts?.supported ?? 0) + (m.counts?.partial ?? 0);
  return <section className="conversation-card">
    <div className="message-thread">{messages.map((message, i) => <div className={`message ${message.role}`} key={i}>
      <span className="message-avatar">{message.role === "user" ? "You" : "RM"}</span>
      <div className="message-body">
        {message.role === "assistant" && <div className="message-meta"><strong>ResearchMind</strong><StatusPill status={message.insufficient ? "partial" : "supported"}>{message.insufficient ? "Insufficient evidence" : `Verified · ${verified(message)} claims`}</StatusPill></div>}
        <p><Cited text={message.text} onCite={onCite}/></p>
        {message.insufficient && <button className="start-new-inline" onClick={onNewResearch}>Start a new research <Icon name="arrow" size={14}/></button>}
      </div>
    </div>)}
    {answering && <div className="message user"><span className="message-avatar">You</span><div className="message-body"><p>{answering}</p></div></div>}
    {answering && <div className="message assistant"><span className="message-avatar">RM</span><div className="message-body typing"><i/><i/><i/><span>Checking the existing papers…</span></div></div>}</div>
  </section>;
}

function Comparison({ data, onCite }: { data: Run["comparison"]; onCite: (n: number) => void }) {
  if (!data.rows.length) return <div className="comparison"><div className="section-intro"><h3>Cross-paper comparison</h3><p>No comparison table could be produced for this research.</p></div></div>;
  return <div className="comparison">
    <div className="section-intro"><h3>Cross-paper comparison</h3><p>Methods, datasets, and headline results extracted from the selected literature.</p></div>
    <div className="table-wrap"><table><thead><tr>{data.header.map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{data.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j === r.length - 1 ? "result-cell" : ""}><Cited text={c} onCite={onCite}/></td>)}</tr>)}</tbody></table></div>
    {data.observations.length > 0 && <>
      <h3 className="observation-title">Cross-paper observations</h3>
      <div className="observations">{data.observations.map((x, i) => <div key={i}><span>{String(i + 1).padStart(2, "0")}</span><p><Cited text={x} onCite={onCite}/></p></div>)}</div>
    </>}
  </div>;
}

function Verification({ data }: { data: Run["verification"] }) {
  const { counts } = data;
  const total = counts.supported + counts.partial + counts.unsupported;
  if (!total) return <div className="verification"><div className="verification-head"><div><h3>Claim verification</h3><p>No verification was run for this research.</p></div></div></div>;
  return <div className="verification">
    <div className="verification-head"><div><h3>Claim verification</h3><p>Every claim was checked against its cited source passages.</p></div><div className="verification-totals"><StatusPill>{counts.supported} supported</StatusPill><StatusPill status="partial">{counts.partial} partial</StatusPill><StatusPill status="unsupported">{counts.unsupported} unsupported</StatusPill></div></div>
    <div className="verification-bar"><div/><span>{data.coverage}</span></div>
    {data.groups.map((group) => <section className="claim-group" key={group.section}>
      <div className="claim-group-title"><h4>{group.section}</h4><span>{group.coverage}</span></div>
      {group.claims.map((claim) => <details className="claim" key={claim.id}>
        <summary><span className="claim-num">C{claim.id}</span><div><p>{claim.text}</p><span><StatusPill status={claim.label}>{claim.label === "supported" ? "Supported" : claim.label === "partial" ? "Partially supported" : "Unsupported · removed from summary"}</StatusPill> {claim.sources.length ? `Sources [${claim.sources.join(", ")}]` : "No supporting source"}</span></div><Icon name="chevron" size={17}/></summary>
        <div className="claim-detail"><strong>Critic assessment</strong><p>{claim.reason || "The cited passages state this claim."}</p>
          {claim.passages.map((p) => <blockquote key={p.id}>“{p.text.length > 420 ? `${p.text.slice(0, 420)}…` : p.text}” <span>— Source passage, {p.section || "text"}</span></blockquote>)}
        </div>
      </details>)}
    </section>)}
  </div>;
}

function ReaderDetails({ items }: { items: Run["reader"] }) {
  return <div className="reader-details">
    <div className="section-intro"><h3>Structured paper extractions</h3><p>Problem, method, data, metrics, and findings extracted by the Reader agent.</p></div>
    {items.map((p, i) => <details className="reader-paper" open={i === 0} key={i}><summary><span>{i + 1}</span><div><strong>{p.title}</strong><small>{[p.authors, p.year].filter(Boolean).join(" · ")}</small></div><Icon name="chevron" size={17}/></summary><div className="extraction-grid"><div><label>Problem</label><p>{p.problem}</p></div><div><label>Method</label><p>{p.method}</p></div><div><label>Dataset and metrics</label><p>{p.dataset}{p.metrics && p.metrics !== "not stated" ? ` · ${p.metrics}` : ""}</p></div><div><label>Key finding</label><p>{p.findings}</p></div></div></details>)}
  </div>;
}

function RunLog({ rows }: { rows: Run["log"] }) {
  return <div className="run-log"><div className="section-intro"><h3>Run log</h3><p>Complete execution trace for this research run.</p></div>{rows.map((x, i) => <div className="log-row" key={i}><time>{x.time}</time><span>{x.agent}</span><p>{x.text}</p>{i === rows.length - 1 && <Icon name="check" size={15}/>}</div>)}</div>;
}

function HowItWorks({ onStart }: { onStart: () => void }) {
  const agentDescriptions = [
    ["01", "Planner", "Turns the research question into focused search queries, synonyms, and domain-specific keywords."],
    ["02", "Search", "Queries OpenAlex, Semantic Scholar, and arXiv, removes duplicates, then ranks papers by relevance."],
    ["03", "Ingest", "Downloads PDFs, parses sections and passages with PyMuPDF, and builds a searchable vector store."],
    ["04", "Reader", "Uses retrieval to extract each paper’s problem, method, datasets, metrics, findings, and exact evidence."],
    ["05", "Comparison", "Aligns the extracted evidence into a structured comparison and identifies patterns across studies."],
    ["06", "Writer", "Builds a cited literature synthesis from retrieved passages, organized around themes and evidence."],
    ["07", "Critic", "Checks every claim independently, returns weak claims for revision, and removes unsupported claims."],
  ];
  const stack = [
    ["LangGraph", "Agent orchestration"],
    ["Google Gemini", "Reasoning and synthesis"],
    ["BGE embeddings", "Retrieval-augmented generation"],
    ["OpenAlex", "Scholarly search"],
    ["Semantic Scholar", "Paper metadata and citations"],
    ["arXiv", "Preprints and full text"],
    ["PyMuPDF", "PDF extraction"],
    ["React · FastAPI", "Application interface and API"],
  ];
  return <main className="how-page">
    <section className="how-hero">
      <p className="eyebrow">FROM QUESTION TO VERIFIED EVIDENCE</p>
      <h1>Research you can trace,<br/><span>not just trust.</span></h1>
      <p>ResearchMind coordinates seven specialized agents to search the scientific record, read primary sources, and verify every claim before it reaches your report.</p>
      <button className="research-button" onClick={onStart}>Start researching <Icon name="arrow" size={16}/></button>
    </section>

    <section className="how-section">
      <div className="how-section-heading"><p className="eyebrow">THE AGENT FLOW</p><h2>One question, seven specialists</h2><p>Each stage produces structured evidence for the next. Nothing is written before the papers have been found, read, and compared.</p></div>
      <div className="flow-card">
        <div className="flow-row">
          {["Research question", "Planner", "Search", "Ingest", "Reader", "Comparison", "Writer", "Critic", "Verified report"].map((step, i) => <div className="flow-step-wrap" key={step}>
            <div className={`flow-step ${i === 0 || i === 8 ? "endpoint" : ""}`}><span>{i === 0 ? "?" : i === 8 ? <Icon name="check" size={15}/> : i}</span><strong>{step}</strong></div>
            {i < 8 && <Icon name="arrow" size={15}/>}
          </div>)}
        </div>
        <div className="revision-loop"><span>Critic returns weak claims to the Writer for revision</span><Icon name="arrow" size={14}/></div>
        <div className="flow-notes">
          <div><Icon name="search" size={18}/><p><strong>Search across trusted indexes</strong>OpenAlex · Semantic Scholar · arXiv</p></div>
          <div><Icon name="book" size={18}/><p><strong>Evidence-aware retrieval</strong>Ingest builds a vector store used by Reader and Writer</p></div>
        </div>
      </div>
    </section>

    <section className="how-section">
      <div className="how-section-heading"><p className="eyebrow">SPECIALIZED BY DESIGN</p><h2>What each agent does</h2></div>
      <div className="agent-grid">{agentDescriptions.map(([num, name, description]) => <article key={name}><span>{num}</span><div className="agent-grid-icon"><Icon name={name === "Search" ? "search" : name === "Reader" || name === "Ingest" ? "book" : name === "Critic" ? "check" : "spark"} size={18}/></div><h3>{name}</h3><p>{description}</p></article>)}</div>
    </section>

    <section className="trust-section">
      <div className="trust-copy"><p className="eyebrow">BUILT FOR VERIFIABILITY</p><h2>Why the claims can be trusted</h2><p>A polished answer is not enough. ResearchMind preserves the evidence chain from each sentence back to the literature.</p></div>
      <div className="trust-list">
        <div><span><Icon name="search"/></span><p><strong>Only real papers</strong>Every source comes directly from established scholarly search APIs—not generated references.</p></div>
        <div><span><Icon name="file"/></span><p><strong>Passage-level citations</strong>Every claim links to the exact source passages it rests on, not just a paper title.</p></div>
        <div><span><Icon name="check"/></span><p><strong>Independent criticism</strong>The Critic checks claims against evidence, then revises or removes anything unsupported.</p></div>
      </div>
    </section>

    <section className="how-section stack-section">
      <div className="how-section-heading"><p className="eyebrow">UNDER THE HOOD</p><h2>Technology stack</h2><p>A focused stack for agentic reasoning, retrieval, and scientific document processing.</p></div>
      <div className="stack-grid">{stack.map(([name, role]) => <div key={name}><span>{name.slice(0, 2).toUpperCase()}</span><p><strong>{name}</strong>{role}</p></div>)}</div>
    </section>
  </main>;
}
