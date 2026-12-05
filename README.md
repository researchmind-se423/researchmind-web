# ResearchMind Web

The web interface of **ResearchMind**, the multi-agent research assistant built for the SE423 term project. It was built
from our Figma Make design in React 19, Vite and TypeScript.

The agents, retrieval and verification all run in the Python backend. That backend lives in the
[`researchmind`](https://github.com/researchmind-se423/researchmind) repository, and this app talks to it through its
FastAPI layer (`api.py`).

## Features

- **New research.** Ask a question and pick the model, summary length, number of papers and maximum revisions. You can
  also add your own sources: upload PDFs or paste arXiv, DOI or PDF links.
- **Live agent pipeline.** While the research runs you can watch Planner → Search → Ingest → Reader → Comparison →
  Writer ⇄ Critic.
- **Report.** A summary with clickable citations, plus tabs for papers, the comparison table, claim verification with
  source passages, Reader extractions and the run log.
- **Follow-up chat.** Answers come from the run's papers and are verified by the Critic.
- **Add a source to a finished research.** The summary is then rewritten and re-verified.
- **History and export.** Past research is grouped by date, and you can rename or delete it. Reports export to
  Markdown, PDF and BibTeX.

## Running it

You need Node 20+ and the `researchmind` backend set up (its `.venv` and `.env`). Clone both repositories side by
side:

```
Desktop/
  researchmind/       # Python backend
  researchmind-web/   # this repository
```

### Development (hot reload)

```powershell
# terminal 1, in researchmind
.\.venv\Scripts\python.exe -m uvicorn api:app --port 8000
```

```powershell
# terminal 2, in researchmind-web
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` requests to the backend on port 8000.

### Single command (demo)

```powershell
npm run build
```

Then start only the backend, as above, and open http://localhost:8000. FastAPI serves the built app from
`../researchmind-web/dist`. To serve it from another folder, set `RESEARCHMIND_WEB_DIST`.

## Structure

| File | Purpose |
| --- | --- |
| `src/App.tsx` | All screens: sidebar, new research, report, follow-up, How it works |
| `src/api.ts` | Typed client for the ResearchMind API and job polling |
| `src/index.css` | Styles, taken from the Figma design |
| `vite.config.ts` | Dev server and the `/api` proxy |
