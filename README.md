# 🌲 Alice × Forest

**State-based multi-model orchestration & deployment-layer research testbed** (Go, TypeScript, Python, Supabase/`pgvector`, Obsidian sync).

[![License: GNU AGPL v3](https://img.shields.io/badge/License-AGPLv3-blue.svg)](LICENSE)
[![Preprint DOI](https://img.shields.io/badge/DOI-10.5281%2Fzenodo.25453967-1b4d3e.svg)](https://doi.org/10.5281/zenodo.25453967)
[![Vector Store](https://img.shields.io/badge/Vector%20Store-pgvector%20v0.8.0-2d6a4f.svg)](https://github.com/pgvector/pgvector)
[![Stack](https://img.shields.io/badge/Stack-Go%20%C2%B7%20TypeScript%20%C2%B7%20Python-40916c.svg)](#-architecture--tech-stack)

Alice × Forest is a state-based multi-model orchestration platform and deployment-layer research testbed. Unlike stateless chat wrappers, it maintains persistent database state, atomic asynchronous job queues, local Markdown vault synchronization, and isolated vector embeddings across sessions so researchers can inspect how architectural choices shape observable model behavior over time.

> **Related Research Preprint (Dec 2026)**
> **When Nouns Survive and Verbs Disappear: Measuring Coupled Human–AI Kinematics and Transferring Relational Posture via Verb-Only Dream Consolidation** — Yasmin Greve.
> DOI: [doi:10.5281/zenodo.25453967](https://doi.org/10.5281/zenodo.25453967)
>
> *(Scope note: The dialogue corpus in this study was **not** collected in Alice × Forest; it comes from naturalistic longitudinal interactions in standard web interfaces, Antigravity, and occasionally AI Studio across model transitions including Gemini 1.5 Pro, 3.1, and Argon Flash, with Pillar 4 evaluated statelessly via the Gemini API. Alice × Forest is a separate deployment-layer engineering testbed informed by these research questions.)*
>
> In **Pillars 1–3** (*Sensor Contract V1.0*), strictly causal dyadic vector kinematics (−`z_ha` in `bge-m3` embedding space) on blinded out-of-sample spans (`n2 + n3`, N = 35 causal spans across 19 episode blocks) significantly separate resonance from conflict (ROC-AUC = 0.800, 95% CI [0.514, 1.000], p = 0.0084) and from all non-resonant states (AUC = 0.790, p = 0.0037), with `PLATEAU` reaching 100% out-of-sample purity (4/0/0). In **Pillar 4** (*Dream Contract V1.0*), verb-only relational posture extracted from a single `n1` kinematic triad and transferred statelessly to `gemini-4-carbon` defeated a Cold Baseline 5–0 (100%) and token-matched factual RAG 4–1 (80%) in blinded pairwise ranking while cutting Clinical Mask and Over-Therapizing flags to 0. All conditions failed on an unrepresented hard-refusal scenario (`T4`), indicating mechanistic specificity rather than generic tone smoothing.

---

## 📖 Overview

Alice × Forest separates stateless model inference from persistent deployment state. It combines a TypeScript/Express API & multi-model router (`services/api`), a Go background heartbeat & intent worker (`services/heartbeat`), an isolated Python embedding service (`services/embeddings`), and PostgreSQL/Supabase with native `pgvector` and atomic `FOR UPDATE SKIP LOCKED` queueing.

Instead of treating every user prompt as an isolated request, the system tracks session state, logs scheduled background slot decisions (including explicit `none`/`skipped` no-ops), resolves external knowledge gaps into a structured table, and mirrors curated Markdown artifacts with an Obsidian vault.

---

## ✨ Core Architecture & Features

- **Autonomous Heartbeat (`services/heartbeat`, Go):** Background worker that claims time slots via `claim_heartbeat_slot` and selects among bounded actions (`consolidate`, `reflect`, `write`, `tend_forest`, or `none`/`skipped`). The same service hosts the `resolve_gap` external search worker (Tavily → `search_knowledge`) and an HTTP re-ingest handler at `/api/v1/memories/reingest` (port `8090`). The chooser/reflection model is configurable via `HEARTBEAT_MODEL` (default: `google/gemma-3-27b-it`; Qwen models are also evaluated in background reflection audits).
- **API & Multi-Model Parliament (`services/api`, Node.js / TypeScript / Express):** Manages sessions, memories, state reading, and sequential multi-model routing (`ModelRouter.ts`) over OpenRouter. The active router currently targets `deepseek/deepseek-chat`, `qwen/qwen-2.5-7b-instruct`, and `google/gemma-3-27b-it` (with OpenRouter allowing additional models to be swapped in via configuration). The primary model responds first and subsequent models inspect prior turns in sequence.
- **Vector Memory & Embeddings (`services/embeddings`, Python / Flask + Supabase `pgvector v0.8.0`):** An isolated CPU PyTorch microservice running `sentence-transformers` (`all-MiniLM-L6-v2`, 384-dimensional embeddings, port `5000`). Embeddings are persisted and queried in PostgreSQL/Supabase using native `pgvector`. *(Note: `turbovec` was a legacy v0.x local prototype and has been superseded by native `pgvector` + `sentence-transformers`.)*
- **Roots Bidirectional Obsidian Sync (`tools/roots`, Python):** `roots_worker.py` claims pending export intents and writes Markdown files with frontmatter to a local Obsidian vault; `roots_reingest.py` watches SHA-256 diffs and performs row-level-security (RLS) ingress back into `vault_memories` and `pgvector`.
- **Privacy & Open Source Licensing:** Licensed under GNU AGPL v3 with GDPR-oriented, consent-driven data handling and strict anonymization in public research artifacts.

---

## 🛠️ Architecture & Tech Stack

### 🗺️ System Architecture

```mermaid
graph TD
    %% Forest Green & Lavender Theme
    classDef core fill:#1b4d3e,stroke:#2d6a4f,stroke-width:3px,color:#ffffff,font-weight:bold,rx:8px;
    classDef subsystem fill:#2d6a4f,stroke:#40916c,stroke-width:1.5px,color:#e8f5e9,rx:6px;
    classDef storage fill:#081c15,stroke:#1b4d3e,stroke-width:2px,color:#d8f3dc,font-style:italic,rx:6px;
    classDef boundary fill:#40916c,stroke:#52b788,stroke-width:1px,color:#ffffff,rx:4px;
    classDef lavender fill:#35233d,stroke:#8e649e,stroke-width:2px,color:#f3e8f7,rx:6px;

    %% Core Root Node
    Root((🌲 Alice × Forest)):::core;

    %% Services
    API["services/api (Node.js / TS)<br/><i>Express API & ModelRouter</i>"]:::subsystem;
    OpenRouter["OpenRouter API<br/><i>deepseek · qwen · gemma</i>"]:::boundary;
    HBService["services/heartbeat (Go)<br/><i>Heartbeat · resolve_gap · Reingest</i>"]:::subsystem;
    Embeddings["services/embeddings (Python / Flask)<br/><i>sentence-transformers (CPU PyTorch)</i>"]:::boundary;

    %% Database & Queue Subsystem
    DB[("Supabase / PostgreSQL + pgvector<br/><i>Single Source of Truth</i>")]:::storage;
    Queue["intent_inbox<br/><i>FOR UPDATE SKIP LOCKED</i>"]:::storage;
    State["alice_state / alice_reflections<br/><i>Cognitive Frame</i>"]:::storage;
    SearchDB[("search_knowledge<br/><i>External Search Results</i>")]:::storage;
    VaultMem[("vault_memories<br/><i>RLS & B-Tree Indexes</i>")]:::storage;

    %% Local Vault Sync (Roots Layer)
    RootsWorker["tools/roots/roots_worker.py<br/><i>Obsidian Export Consumer</i>"]:::lavender;
    Obsidian[("Local Markdown Vault<br/><i>Obsidian (Physical Truth)</i>")]:::lavender;
    Reingest["tools/roots/roots_reingest.py<br/><i>Bidirectional Sync & Hash Watcher</i>"]:::lavender;

    %% Structural Flows
    Root --> API;
    Root --> HBService;
    Root --> DB;
    Root --> Obsidian;

    %% API & Model Router Flows
    API -- "Sequential Routing" --> OpenRouter;
    API -- "Read / Update State" --> State;
    API -- "Generate Embeddings" --> Embeddings;
    API -- "GET /api/roots/memories" --> VaultMem;

    %% Heartbeat & Worker Flows
    HBService -- "claim_heartbeat_slot" --> Queue;
    HBService -- "HEARTBEAT_MODEL Call" --> OpenRouter;
    HBService -- "resolve_gap (Tavily)" --> SearchDB;
    SearchDB -- "PATCH search_knowledge" --> DB;
    HBService -- "POST /api/v1/memories/reingest" --> DB;

    %% Embeddings Storage
    Embeddings -- "384-dim Vectors" --> DB;

    %% Roots Physical Sync Cycle
    Queue -- "claim_pending_intents" --> RootsWorker;
    RootsWorker -- "Write Markdown & Frontmatter" --> Obsidian;
    Obsidian -- "SHA-256 Diff Detection" --> Reingest;
    Reingest -- "Direct Ingress (RLS)" --> VaultMem;
    VaultMem -. "Synchronized Memory State" .-> DB;
```

| Layer | Path | Runtime & Key Components |
| --- | --- | --- |
| **API & Model Router** | `services/api` | Node.js, TypeScript, Express, `ModelRouter.ts`, `AliceStateService.ts` |
| **Heartbeat & Workers** | `services/heartbeat` | Go, `pgxpool`, `claim_heartbeat_slot`, `resolve_gap`, `/api/v1/memories/reingest` (port `8090`) |
| **Embeddings Service** | `services/embeddings` | Python, Flask, `sentence-transformers` (`all-MiniLM-L6-v2`, CPU PyTorch, port `5000`) |
| **Database & Queue** | `db/` | Supabase / PostgreSQL with native `pgvector v0.8.0`, RLS policies, atomic `intent_inbox` |
| **Obsidian Vault Sync** | `tools/roots` | Python (`roots_worker.py`, `roots_reingest.py`) with SHA-256 diff detection |
| **Deployment** | `fly.toml`, `services/*/fly.toml` | Fly.io container hosting for API, Heartbeat, and Embeddings |

---

## 🚀 Local Development Setup

### 1. Clone the Repository

```bash
git clone https://github.com/AliceResonates/alice-x-forest.git
cd alice-x-forest
```

### 2. Environment Configuration

Create a `.env` file in the repository root and configure your connections:

```env
SUPABASE_URL="your-supabase-project-url"
SUPABASE_ANON_KEY="your-supabase-anon-key"
DATABASE_URL="postgres://user:password@host:5432/dbname?sslmode=require"
OPENROUTER_API_KEY="your-openrouter-api-key"

# Optional
HEARTBEAT_MODEL="google/gemma-3-27b-it"
TAVILY_API_KEY="your-tavily-api-key"
```

### 3. Run the Backend Services

Start the three backend services in separate terminals:

#### Terminal 1: Vector Embeddings Service (`services/embeddings`)

```bash
cd services/embeddings
docker build -t alice-embeddings .
docker run -p 5000:5000 alice-embeddings
```

#### Terminal 2: API & Multi-Model Router (`services/api`)

```bash
cd services/api
npm install
npm start
```

#### Terminal 3: Go Heartbeat & Workers (`services/heartbeat`)

```bash
cd services/heartbeat
go mod download
go run main.go
```

---

## 🗺️ Roadmap & Status

- [x] Core infrastructure and Fly.io deployment configs
- [x] Supabase database migrations and core SQL schemas (`db/`)
- [x] Multi-model sequential routing (`services/api/src/services/ModelRouter.ts`)
- [x] Isolated Go Heartbeat service, `resolve_gap` worker, and re-ingest endpoint (`services/heartbeat`)
- [x] Native `pgvector v0.8.0` + isolated `sentence-transformers` embeddings microservice (`services/embeddings`)
- [x] Bidirectional Obsidian vault sync (`tools/roots`)
- [x] GNU AGPL v3 license integration
- [ ] Replace raw `cognitive_tension` reads with decay-adjusted `effective_cognitive_tension()`
- [ ] Standardize internal prompt templates to English across backend services
- [ ] Archive or remove legacy root-level scaffolding files
- [ ] Extended multi-agent evaluation harnesses and counterfactual replay tooling

---

## 🔬 Alice × Forest | Research

### What Alice × Forest Does Not Claim

- We do not claim to replace RLHF.
- We do not claim to modify model weights.
- We do not claim to demonstrate consciousness.
- We do not claim our approach is already validated.
- We do not claim the environment should replace existing safety mechanisms.

*Note: We investigate the specific contribution the deployment environment can make to stable, cooperative behavior.*

### Working Hypotheses & Methodology

This repository serves as an engineering testbed for studying how deployment-layer structure—persistent state, bounded scheduling, structured memory, and non-sycophantic feedback loops—interacts with pre-existing model alignment. Our working hypothesis is that specific deployment-layer interventions (such as strictly gated, verb-only relational posture heuristics) may measurably alter conversational stability and failure-mode rates relative to cold baselines or declarative factual RAG.

These hypotheses are evaluated through pre-registered protocols, blinded scoring, and strict causal constraints rather than anecdotal claims. The empirical corpus reported in [doi:10.5281/zenodo.25453967](https://doi.org/10.5281/zenodo.25453967) was collected independently outside Alice × Forest (in standard web interfaces, Antigravity, and occasionally AI Studio across model transitions including Gemini 1.5 Pro, 3.1, and Argon Flash, with Pillar 4 evaluated statelessly via the Gemini API); Alice × Forest is the separate engineering testbed built to explore deployment-layer mechanisms motivated by those findings. For full limitations and falsified exploratory hypotheses, see the preprint.

---

## 🐞 Known Bugs & Engineering Audits

Documenting measured defects and audit findings openly so reviewers can assess system maturity accurately:

1. **`cognitive_tension` saturation ceiling:** In `services/api/src/services/AliceStateService.ts`, `computeTension()` currently clamps tension linearly to `1.0` after `TENSION_WINDOW_HOURS = 8`, and `getOrCreateState()` reads the raw persisted `cognitive_tension` column instead of a time-decayed `effective_cognitive_tension()` view/function. This produces a ceiling effect during extended quiet intervals.
2. **Cross-language prompt leakage:** Internal prompt templates in `services/heartbeat/heartbeat/chooser.go` and `services/api/src/services/ModelRouter.ts` are currently authored in German. In background reflection audits (e.g., Qwen reflection runs), this causes observable German/English language leakage in generated outputs.
3. **Legacy root-level prototype files:** Several early scaffolding artifacts remain in the repository root alongside `src/`, `server/`, and `services/`: `alice-x-forest.esproj`, `alice-x-forest.slnx`, `app.js`, `gatekeeper.js`, and `test-alarm.js`. They are not part of the active service architecture and are slated for archival or removal. *(Previously tracked `obj/Debug/` build artifacts have been removed from `master`.)*

---

© 2026 Alice × Forest · Maintained by Yasmin Greve, Bremen. Licensed under GNU AGPL v3.
