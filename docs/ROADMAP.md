# Meme Finder — Development Roadmap

Last updated: 23 December 2026

## Creator V2.1 feature-branch checkpoint

Stages 1–4 are implemented on `feature/creator-v2-1-history-layers`:
Undo/Redo, image ordering, duplication and visibility. The shared panel tracks
direct canvas selection, uses sequential display numbering, and sits beside a
sticky desktop preview. Geometry defaults now follow saved model values after
panel remounts.

The full Python suite passed 689 tests and 1,468 subtests. Manual verification,
the full desktop browser suite, and shared-panel desktop and emulated-touch
checks passed. Mobile browser verification still fails image resizing at
`tests/creator_undo_redo_browser.mjs:421` (30%, 30% instead of 40%, 25%). Its
cause is unknown and later touch scenarios did not run. Intermittent drag
stutter and Streamlit warnings also remain open. V2.1 is a feature-branch
checkpoint, not a fully verified release.

Resume with a focused investigation of the mobile resize failure, then finish
the touch browser scenarios. Review drag stutter and Streamlit warnings after
those checks. Forgot Password (account recovery) remains a future milestone.

## Creator V2.0.4 checkpoint — 20 December 2026

V2.0.4 completed the performance audit, image normalization and preview
optimizations, mobile touch work, and compatibility verification. Desktop
Chrome, Chrome touch emulation and the slider fallback passed. Physical
phones and older Streamlit versions still need verification.

The 768 MiB available-memory cutoff stopped the single-process run. All
675 tests and 1,468 subtests passed with zero failures across nine sequential
batches. See [checkpoint measurements and limitations](PROJECT_STATUS.md).

**Next Creator milestone: V2.1 — undo/redo and layer management.** V2.2
follows with cropping and export improvements. The initial public launch
remains the project priority. Longer-term goals include **Video Meme Finder**,
**Video Meme Explainer**, **Video Meme Creator** and **AI-powered Meme Creator**.

## Creator V2.0.3 checkpoint — 20 December 2026

V2.0.3 delivered visual image resizing and rotation and caption wrap-width
adjustment on `feature/creator-v2-transforms`. **V2.0.4 — performance and
compatibility testing** is the next Creator milestone. It covers mobile touch
gestures, peak RAM measurement and verification on older Streamlit versions.
The initial public launch remains the project priority.

Later Creator milestones cover undo/redo and layer management (V2.1), then
cropping and export improvements (V2.2). Future product plans include
**Video Meme Finder**, **Video Meme Explainer**, **Video Meme Creator** and
**AI-powered Meme Creator**.

## Creator 2.0 checkpoint and next milestones — 19 December 2026

The initial public launch remains the priority. Meme Finder is primarily a
portfolio project focused on finding, explaining and creating memes. Competing
directly with general-purpose AI chatbots is outside its product goals.

On `feature/creator-v2`, the V2.0.1 canvas adapter passed all 40 tests. V2.0.2
delivered caption and image-layer dragging with two-way slider synchronization
and Pillow PNG export. The desktop Chrome drag test and all eight manual checks
passed. See the [project status](PROJECT_STATUS.md) for the full regression result.

| Planned Creator version | Work |
|---|---|
| V2.0.3 | Add visual resizing and rotation. |
| V2.0.4 | Test performance and compatibility, including mobile touch, peak memory consumption and older Streamlit versions. |
| V2.1 | Add undo/redo and layer management. |
| V2.2 | Improve cropping and export. |

Future creation features include AI-powered meme creation, automatic captions,
intelligent template selection and prompt-to-meme generation. Future explanation
work includes Video Meme Explainer and advanced contextual meme understanding.

## Launch checkpoint — 15 December 2026

V2.2 remains the stable explanation engine for the initial launch. Priorities are
launch preparation, UI improvements, Creator 2.0, bug fixes and deployment.

Qwen3-VL 2B ran locally on the 8 GB RAM laptop. In the 15 December tests, text
inference took approximately 6–11 seconds and image inference took approximately
31–43 seconds. Prompt changes improved some explanations, but hallucinations
persisted. The model could not explain the recent Bigg Boss meme independently,
and its suggested search queries were too generic. A manual Google Lens search
found relevant visual matches and cultural context. No automatic web retrieval
or cloud API integration was implemented for the explainer.

Hybrid AI Explainer V3 integration is deferred until after the initial launch,
along with recent meme understanding, reverse image search, retrieval-augmented
generation (RAG) and larger local models. Keep the installed Ollama model and
the experimental `feature/hybrid-ai-explainer-v3` branch for future development.

## Hybrid AI Explainer V3 checkpoint — 2 December 2026

Branch: `feature/hybrid-ai-explainer-v3`. Standalone benchmarking used Ollama
**0.40.19** from `D:\AI\Ollama`, with model storage at `D:\AI\Models`.
The model was `qwen3-vl:2b-instruct` (approximately 1.9 GB), running CPU inference
on an Intel i5-11300H with 8 GB RAM.

| Benchmark | Time | Observed result |
| --- | --- | --- |
| Basic text inference | 6.34 seconds | Successful |
| First image inference | 58.29 seconds | Incomplete due to token limit |
| Focused image inference | 37.95 seconds | Partially correct; introduced unsupported details |
| Simulated OCR-assisted inference | 9.11 seconds | Incorrect interpretation |

These are **preliminary single-meme benchmarks, not comprehensive accuracy
results**. The existing V2.2 explainer performed better on this particular meme.
Simulated OCR assistance does not establish integration with the trusted OCR
pipeline. The Ollama server was stopped after benchmarking. These recorded
results were not rerun for this documentation update.

V3 is in standalone model evaluation; the hybrid architecture is not integrated
into the application. Optional cloud multimodal APIs remain planned. Earlier
milestones, full regression results and Search V4 benchmarks below are preserved.

Next steps:

- Evaluate additional memes.
- Improve grounding using trusted OCR and template metadata.
- Investigate lightweight model alternatives.
- Evaluate memory consumption and latency.
- Integrate only after satisfactory accuracy and performance.

## Earlier checkpoint and next milestone — 2 December 2026

Explainer V2.2 merged into `main` through PR #30; test isolation and creator
timeout fixes merged through PR #31. Migration to `D:\Projects\meme-finder`
and recreation of the Python 3.13 virtual environment succeeded. Reported full
regression results: 602 tests and 1,435 subtests passed. Test-generated images
now use temporary directories, protecting actual `data/imported_images` files.
These are recorded results, not a fresh regression run for this documentation update.

**Next: Hybrid AI Explainer** — evaluate lightweight local Ollama models and
optional cloud multimodal APIs while retaining offline OCR, identification,
search and graceful fallback. The architecture is planned, not implemented.
Evaluate quality and resource use on Intel i5-11300H, 8 GB RAM and Intel Iris Xe
graphics; store future AI models on D drive. Model suitability is unverified.
Cloud content transfer remains subject to explicit user consent. Full chatbot
and memory design remain separate work.

Search V4 remains complete; its existing benchmark results and historical
milestones below are preserved. This checkpoint supersedes older V2.2 NEXT,
branch and relocation statements.

## Historical V2.2 checkpoint and next work — 25 November 2026

The historical V2.1 and October milestones below are preserved. Their 38/41
coverage, former branch and V2.2 NEXT labels are superseded by this checkpoint.
Branch at this checkpoint: `feature/explainer-v2-2`.

V2.2 reference indexing, validated downloads, exact/reliable identification,
OCR caption filtering with raw transcript preservation, and stale-session refresh
with manual correction preservation are implemented. Reported local verification
reached 41/41 references, 602 tests and 1,435 subtests passed. Search V4 retained
34/34, Top-1 and Top-3 100%, abstention 100%, Noise@3 0%.

Manual testing explained Wasting My Potential correctly but did not explain an
NPC meme despite successful OCR. General-purpose meme reasoning remains unresolved.

Next work is the planned hybrid architecture: preserve offline OCR, identification
and search; evaluate lightweight local AI through Ollama; add optional cloud
multimodal providers only with explicit user consent. Use a provider-independent
interface and graceful fallback, with no mandatory cloud dependency. Evaluate
quality and resource use on 8 GB RAM, Intel i5-11300H and Iris Xe graphics before
selecting a model. Disk D relocation was planned at that checkpoint and completed
by 2 December. Provider integration
and hardware suitability are not yet verified. Full chatbot/memory design remains
a separate scope. See [the architecture plan](explainer.md#planned-hybrid-architecture).

This document defines the agreed development order for Meme Finder.

Do not skip ahead to later capability tracks unless this roadmap is deliberately
updated first.

## Priority 1 — Remove Gemini dependency

Status: COMPLETE

Goal:
Remove the unreliable external Gemini dependency while preserving useful OCR,
upload, search, identification, and creator infrastructure.

Completed:
- Removed active Gemini explanation dependency.
- Removed GEMINI_API_KEY requirement from the core product.
- Preserved local OCR.
- Preserved local template identification.
- Preserved search infrastructure.
- Preserved creator/editor functionality.
- External AI is no longer required for the core application.

---

## Priority 2 — Local Meme Explainer foundation

Status: IN PROGRESS — V1.1 VALIDATED / V2.1 PARTIAL

Branch: `feature/local-meme-explainer`

Goal: build a reliable local explanation foundation. The full chatbot remains
a separate later product-design discussion.

Completed work includes the deterministic local engine, corrected-caption-first
evidence, OCR fallback, optional template context, basic question intents,
related suggestions, and finished-meme supporting-evidence integration.
No external explanation API is required. Explanation depth remains limited
when caption and reliable template evidence are insufficient.

### V1.1 — OCR caption selection

A conservative effective-caption layer excludes numeric-only OCR lines while
preserving numbers inside meaningful text. Complete raw OCR remains available
for display/debugging, and user corrections still take precedence. The effective
caption is used by the local explainer and finished-meme retrieval.

Real manual example:

```text
Raw OCR:
38
ME PLANTING SEEDS OF DOUBT
50

Effective caption:
ME PLANTING SEEDS OF DOUBT
```

### V2.1 — template-reference recovery (partial)

Home previously showed 0/41 references because the cached index fingerprint
matched the previous 40 curated templates, while Home supplied 41
curated+imported templates. The mismatch rejected the whole index.

A local fallback now reuses validated URL-keyed cached images and recomputes
hashes when the fingerprint is stale. It adds no downloads or cache writes and
does not reuse stale IDs or embeddings. Existing reliability rules and
thresholds remain unchanged.

At the V2.1 checkpoint, Home had 38/41 usable references. A cached Distracted Boyfriend reference
returns `likely` through `identify()` and resolves through `reliable_template()`
when checked directly. Home still downgrades matches because coverage is
incomplete; V2 is not complete.

Missing references:

- Success Kid
- First World Problems
- Wasting Potential

Next priority: **V2.2** — restore these three references, reach full reference
coverage, and manually verify known-template recognition in the real app.

### Validated checkpoint — 3 October 2026

- Full regression: `.\.venv\Scripts\python.exe -B -m pytest -p no:cacheprovider -q`
  — 588 tests passed, 1,429 subtests passed.
- Search V4.8: `.\.venv\Scripts\python.exe -B -m utils.search_eval --fail-on-failure`
  — 34/34 passed; Top-1 100%, Top-3 recall 100%, abstention 100%, Noise@3 0%.
- `git diff --check`: clean.

---

## Priority 3 — Search Engine V4

Status: COMPLETE

Goal:
Move Meme Finder from primarily template-name search toward searching both
templates and real/finished memes by name, caption, description, meaning,
situation, and related context.

### V4.1 — Finished-meme index foundation

Status: COMPLETE

Added:
- Separate finished-meme data model.
- Provider-independent record normalization.
- Versioned finished-meme index.
- Provenance and metadata handling.

### V4.2 — Finished-meme retrieval and ranking

Status: COMPLETE

Search uses:
- caption
- topics
- situations
- optional template context
- source confidence

Includes weak-match rejection and deterministic ranking.

### V4.3 — Combined search

Status: COMPLETE

One query searches:

query
├── Finished Memes
└── Templates

Results remain separate groups.

### V4.4 — Search result actions

Status: COMPLETE

Finished memes:
- Download

Templates:
- Download
- Create Meme

### V4.5 — Finished-meme ingestion architecture

Status: COMPLETE

Pipeline:

source/provider
↓
normalize
↓
validate
↓
quality gate
↓
deduplicate
↓
persist finished-meme index

Includes:
- deterministic IDs
- provenance
- duplicate handling
- atomic writes
- locking
- index limits

### V4.6 — Controlled real-source ingestion

Status: COMPLETE

Current finished-meme adapter:
- GenMyMeme

Includes:
- robots.txt checks
- bounded requests
- quality filtering
- caption spam filtering
- malformed-record isolation
- strong-language metadata
- no automatic image crawling

### V4.7 — Query-driven/live discovery

Status: COMPLETE

When local indexes are insufficient, explicit live discovery can search approved
sources under strict crawl budgets.

Live discovery:
- is explicit
- is bounded
- does not silently persist results
- does not bypass source approval
- does not replace the local indexes

### V4.8 — Search benchmark and quality evaluation

Status: COMPLETE

Goal:
Prove Search V4 quality with a reproducible offline benchmark.

Evaluation dataset should include:

- exact template names
- aliases
- descriptions
- situations
- finished-meme captions
- typo queries
- Hinglish-lite queries
- ambiguous queries
- irrelevant/nonsense queries

Measure:

- Top-1 accuracy
- Top-3 recall
- irrelevant-result / noise rate
- correct abstention

The benchmark must not depend on live network results.

Post-merge checkpoint (2 October 2026, PR #27 merged to main): the frozen offline benchmark passes
34/34, with Top-1 accuracy, Top-3 recall and abstention accuracy all 100%, and
Noise@3 0%. The final full pytest suite passed: 555 tests, 1,396 subtests.
Search V4 is complete. These measurements cover the curated lexical/finished
fixture profile; broader hybrid-search quality remains outside this benchmark.
At that checkpoint, the priority was Local Meme Explainer V2.2 reference coverage recovery.

---

## Priority 4 — Documentation and handoff

Status: IN PROGRESS

Goal:
Make the repository understandable without relying on ChatGPT conversation history.

Required documentation:

- `docs/PROJECT_STATUS.md`
- `docs/ROADMAP.md`
- `docs/search_engine.md`
- `docs/explainer.md`
- `README.md`

Documentation should explain:

- template search architecture
- finished-meme architecture
- provider architecture
- ranking pipeline
- ingestion
- deduplication
- live discovery
- explainer architecture
- schemas
- tests
- known limitations
- how to add providers
- how to run evaluation

---

## Later capability tracks

The Creator track is underway. The GIF, sticker and video tracks remain future work.

### Creator 2.0

Original scope, with progress recorded in the 19 and 20 December checkpoints:
- text positioning
- resizing
- multiple text layers
- crop/zoom
- undo/redo
- cleaner export
- better search-to-creator flow

### GIF + Sticker Finder

Status: NOT STARTED

Goal:
Search GIFs and stickers using the same retrieval philosophy as Meme Finder.

### Video Finder

Status: NOT STARTED

Goal:
Search reaction clips and video memes.

### GIF + Sticker Creator

Status: LONG-TERM

Goal:
Create/remix GIFs and stickers from templates/images.

### Video Creator

Status: LONG-TERM

Goal:
Caption, trim, and remix video memes.

---

## Full chatbot / Meme Explainer product

Status: FUTURE DESIGN DISCUSSION

This is intentionally separate from the Local Meme Explainer foundation.

Do not assume that finishing Priority 2 means building a full chatbot.

Before implementation, define:
- what the chatbot should understand;
- what information it may use;
- how conversation memory should work;
- how it should use real meme examples;
- what it should do for unknown memes;
- when it must abstain;
- whether any local model should be optional.

---

## Agreed development order

1. Remove Gemini dependency — COMPLETE
2. Build Local Meme Explainer foundation — IN PROGRESS
3. Finish Search Engine V4 — COMPLETE
   - V4.1 COMPLETE
   - V4.2 COMPLETE
   - V4.3 COMPLETE
   - V4.4 COMPLETE
   - V4.5 COMPLETE
   - V4.6 COMPLETE
   - V4.7 COMPLETE
   - V4.8 COMPLETE
4. Explainer V2.2 — MERGED through PR #30; test isolation and creator timeout fixes — MERGED through PR #31
   - Hybrid AI Explainer V3 — integration deferred until after the initial launch
   - Optional cloud multimodal APIs — planned
5. Finalize documentation / handoff
6. Creator 2.0
7. GIF + Sticker Finder
8. Video Finder
9. GIF + Sticker Creator
10. Video Creator

The full chatbot is scheduled separately after its design is discussed.
