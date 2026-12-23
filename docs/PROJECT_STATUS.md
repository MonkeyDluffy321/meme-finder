# Meme Finder — Project Status

Last updated: 22 December 2026

## Creator V2.1 feature-branch checkpoint — 23 December 2026

Branch: `feature/creator-v2-1-history-layers`. V2.1 implements Undo/Redo,
Bring Forward/Send Backward, duplication and visibility. Layer actions preserve
stable IDs and history. The shared editing panel follows direct canvas
selection. Sequential display numbering does not change IDs or widget keys.
The preview stays sticky on desktop and appears before controls on narrow
screens. Forgot Password is recorded as a future account-recovery milestone.

The geometry reset to slider minima was reproduced in Chrome. Streamlit
remounted the shared sliders using their minimum defaults. Explicit model-based
widget defaults fixed the issue. Repeated switching and slider edits passed in
focused AppTests and in desktop and emulated-touch browser checks. The full
Python suite passed **689 tests and 1,468 subtests** with no failures. Manual
verification and the full desktop browser suite passed.

The full mobile browser suite passed visibility, ordering, duplication,
selection, history and their PNG checks, then failed the resize assertion at
`tests/creator_undo_redo_browser.mjs:421`. Dimensions stayed at 30%, 30%
instead of 40%, 25%. The cause is unconfirmed and later touch scenarios did not
run. A prior standalone duplicate-drag probe passed at 34%, 34% with the
original unchanged and the export matching the preview, so the intermittent
stutter remains open. Streamlit still reports widget state/default and
deprecated `use_container_width` warnings.

Resume by diagnosing the mobile resize failure before changing code. Recheck
the subsequent touch scenarios, then review drag stutter and Streamlit
warnings. Keep V2.1 labeled a feature-branch checkpoint until those checks
finish. No Stage 5 or later feature work is recorded here.

Future account roadmap: Forgot Password (account recovery).

## Creator V2.1 Stage 3 — image layer duplication

Desktop mouse and emulated mobile touch passed the duplication suite sequentially
in one isolated Chrome session. Both verified automatic selection, independent
editing and deletion, the eight-image limit, Undo/Redo, and recovery below the
limit. All 34 downloaded PNGs matched their previews. The minimum sampled
available RAM was 768 MiB.

## Creator V2.1 Stage 2 — image layer ordering

Bring Forward and Send Backward in each image panel move that image one place
within the stack. The first panel is the backmost image. The base stays below
the image stack and captions stay above it. Undo and Redo restore the order.

Desktop mouse and emulated mobile touch passed the Stage 2 browser suite in
one isolated Chrome session. Both verified overlapping pixels, selection,
boundary buttons, Bring Forward, Send Backward, Undo and Redo. All 28 PNG
downloads matched their previews byte for byte with the 400×300 fixture.
Minimum sampled available RAM was 1,050 MiB.

Creator exports the full normalized draft, up to 1600 pixels per side. The
installed Streamlit version serves a resized preview for widths above 1460
pixels (for example, 1600×800 becomes 1460×730). The preview stays PNG and
uses the same layer order, but its dimensions and bytes can differ from export.

## Creator V2.0.4 checkpoint — 20 December 2026

Branch `feature/creator-v2-performance`. All four stages completed on the
8 GB Windows laptop. The next Creator milestone is **V2.1 — undo/redo and
layer management**.

### Stage 1 — Performance audit

The audit traced two costs to each committed image edit. The model normalized
the edited image again, and Pillow decoded and fitted every visible overlay.
The Python baseline used 800 × 600 solid-color PNGs and eight edits per
operation. Peak Python working set reached 33.6 MiB with 10 captions and
8 images. End-to-end handle-release latency, browser memory during editing
and repeat image transfers remain unmeasured.

### Stage 2 — Model and committed preview optimization

**2A.** Uploads and replacements still undergo validation and normalization.
Geometry, opacity and fit edits reuse immutable PNG bytes and their digest.
Across both draft sizes, median model update times fell from 12.8–16.2 ms
to 0.2–0.3 ms. Pillow rendering was timed separately.

**2B.** The session-local cache retains one fitted RGBA tile per visible
layer within an 8 MiB pixel budget. Moving a layer reuses its tile. Changes
to image content, canvas or layer dimensions, fit, rotation or opacity
invalidate it. Oversized tiles are rendered without retention. Tests verified
byte-identical cached previews and uncached PNG exports.

The table shows uncached → cached render times in milliseconds, using the
median of three round medians. Each round used fresh Python processes and
eight edits per operation. The second fixture used seeded RGB noise.

| 800 × 600 fixture | Captions / images | Position | Resize | Rotation | Peak Python working set (MiB) |
|---|---|---:|---:|---:|---:|
| Solid | 1 / 1 | 20.3 → 15.9 | 22.5 → 34.7 | 34.9 → 41.1 | 32.3 → 32.8 |
| Solid | 10 / 8 | 97.8 → 30.6 | 112.0 → 42.2 | 108.8 → 48.0 | 32.5 → 34.3 |
| Textured | 1 / 1 | 116.3 → 105.2 | 121.1 → 117.8 | 117.0 → 116.6 | 38.5 → 38.6 |
| Textured | 10 / 8 | 259.3 → 117.2 | 288.4 → 134.6 | 259.3 → 131.4 | 47.5 → 49.1 |

Maximum-layer runs reused 170 of 192 tiles and cut render times by 49–69%.
Single-layer runs reused 9 of 24 tiles. Solid-image resize and rotation
were slower. After releasing cached drafts and collecting garbage, median
working sets ranged from 25.3 to 25.5 MiB. Temporary Pillow buffers and PNGs
consume additional memory beyond the tile budget. Photographs and maximum
resolution remain unbenchmarked.

### Stage 3 — Mobile touch and desktop mouse

Touch targets grew to 44 CSS pixels while visible handles kept their 10-pixel
diameter. Chrome touch emulation passed at 360, 390 and 414 CSS-pixel widths
across the gesture sequence. Checks covered cancellation and recovery,
canvas bounds, aspect ratio and scrolling inside and outside the canvas.
Both touch and desktop mouse runs passed caption and image dragging, control
synchronization, caption width adjustment, independent image resizing,
rotation and rotated resizing. The successful sequential run in one Chrome
session reached a minimum of 1,012 MiB available. Physical phones remain untested.

### Stage 4 — Compatibility and final verification

Streamlit 1.63.0 exposed the v2 component API. With that API hidden in AppTest,
Creator omitted the canvas toggle and supported caption and image edits,
slider and numeric synchronization, matching preview and download bytes,
and clearing a populated cache. The declared range is `streamlit>=1.40,<2`.
Older releases remain untested. Streamlit warned that `use_container_width`
is deprecated. Check minimum-version support before migrating to `width="stretch"`.

Clearing or replacing the draft, leaving Creator, logging out or account
expiry releases the fitted cache. Leaving Creator preserves the draft for
return visits. Streamlit can retain disconnected sessions for reconnection.
Its default timeout is 120 seconds. Actual release timing remains unmeasured.

The single-process regression stopped at 17% when available RAM fell to
701 MiB, below the 768 MiB safety cutoff. The complete suite then passed in
**nine sequential batches with 675 tests, 1,468 subtests and zero failures**.
The lowest sampled available memory during the batches was 1,791 MiB.
`git diff --check` passed.

## Creator V2.0.3 checkpoint — 20 December 2026

Branch `feature/creator-v2-transforms`. Image layers now have corner handles for
independent width and height adjustment and a rotation handle. Captions have a
width handle that preserves font size. The canvas and existing controls stay
synchronized in both directions. Pillow remains the authoritative renderer and
PNG exporter. The implementation reused the existing Konva.js 10.0.0 bundle.
No additional dependencies were installed.

| Verification | Result |
|---|---|
| Focused Creator regression | 170 tests and 109 subtests passed. |
| Desktop browser | Real Chrome transformation tests passed for caption width, independent image dimensions, rotation and resizing a rotated image. |
| Manual checks | Image resizing and rotation were checked manually. |
| Full regression | 671 tests and 1,439 subtests passed in 102.37 seconds, with zero failures. |

Dimensions and positions snap to a 1% grid. Rotation snaps to whole degrees.
Caption text reflows on release. Mobile touch testing is pending, peak RAM
consumption has not been measured, and compatibility with older Streamlit
versions still requires verification.

## Creator 2.0 checkpoint — 19 December 2026

Branch `feature/creator-v2`.

| Milestone | Verified result |
|---|---|
| Creator V2.0.1 | Implemented the canvas adapter for validated drag events against the immutable draft. All 40 adapter tests passed. |
| Creator V2.0.2 | Implemented interactive dragging for captions and image layers with locally bundled Konva.js 10.0.0 (MIT). The existing slider editor and canvas position controls stay synchronized in both directions. Pillow remains the authoritative renderer for the committed preview and PNG export. |
| Functional verification | The real desktop Chrome drag test and all eight manual functional checks passed. |
| Full regression | 644 tests and 1,437 subtests passed in 151.67 seconds, with zero failures. |

Drag positions snap to a 1% grid. Mobile touch testing is pending, peak memory
consumption has not been measured, and older Streamlit compatibility requires
further verification.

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

## Earlier project checkpoint — 2 December 2026

- Explainer V2.2 merged into `main` through PR #30.
- Test isolation and creator timeout fixes merged through PR #31.
- Migration to `D:\Projects\meme-finder` completed successfully; the Python 3.13
  virtual environment was recreated successfully.
- Reported full regression: **602 tests and 1,435 subtests passed**. These are
  recorded checkpoint results, not rerun for this documentation update.
- Test-generated images are isolated in temporary directories; tests do not
  create, overwrite or delete files in the actual `data/imported_images` directory.
- Next milestone: **Hybrid AI Explainer**, evaluating lightweight local Ollama
  models and optional cloud multimodal APIs. The hybrid architecture is planned,
  not implemented.
- Hardware constraints: Intel i5-11300H, 8 GB RAM, Intel Iris Xe graphics.
  Store future AI models on D drive; model suitability remains unverified.

Search V4 benchmark results remain 34/34, Top-1 and Top-3 100%, abstention 100%,
Noise@3 0%, within the documented offline profile. Historical milestones and
benchmark results below are preserved. This checkpoint supersedes their former
branch, relocation and next-task statements. See
[the architecture plan](explainer.md#planned-hybrid-architecture).

## Historical V2.2 checkpoint — 25 November 2026

Branch at this checkpoint: `feature/explainer-v2-2`. The sections dated 3 October below are
historical milestones, including the former branch, 38/41 coverage and next-task
list. This checkpoint supersedes those current-state claims.

Implemented features include combined curated/imported reference indexing,
validated reference downloads, exact/reliable identification, layout-aware OCR
caption filtering with complete raw transcript preservation, and Streamlit
stale-session analysis refresh. Automatic refresh preserves manual corrections;
corrections take precedence in explanation and related search.

Reported local verification achieved 41/41 reference coverage, 602 tests and
1,435 subtests passed. Search V4 retained 34/34, Top-1 and Top-3 100%, abstention
100%, Noise@3 0%. These are prior session results, not rerun for this update.

Manual testing explained Wasting My Potential correctly. An NPC meme was not
explained despite successful OCR. General-purpose meme reasoning remains unresolved.

The next task is hybrid explanation design and quality/resource evaluation,
including the NPC failure. Retain offline OCR, identification and search, then
evaluate lightweight local AI through Ollama and optional cloud multimodal APIs
with explicit user consent. Use a provider-independent interface and graceful
fallback with no mandatory cloud dependency. These integrations are planned.
Target hardware is 8 GB RAM, Intel i5-11300H and Iris Xe graphics; model suitability
is unverified. At that checkpoint, relocation to Disk D was still planned;
it was completed by 2 December as recorded above.
See [the explainer architecture](explainer.md#planned-hybrid-architecture).

This file is the source of truth for the current development checkpoint.
Read this file before continuing Meme Finder development.

## Historical branch — 3 October 2026

`feature/local-meme-explainer`

Search V4.8 is complete and was merged into `main` via PR #27. This checkpoint
records the validated Local Meme Explainer working tree; it does not record a
new commit, push or merge.

## Historical priority — 3 October 2026

Priority 2 — Local Meme Explainer foundation.

Finished-meme supporting-evidence integration remains in place. V1.1 caption
selection is validated; V2.1 reference recovery is partial. Next priority is
V2.2: restore the three missing references, reach full coverage, and manually
verify known-template recognition in the real app.

Full chatbot design, creator, GIF, sticker and video work remain later tracks.
Search V4 work remains limited to actual regressions or deliberately scoped improvements.

## Roadmap progress

### Priority 1 — Remove Gemini dependency

Status: COMPLETE

- Active Gemini API dependency removed.
- GEMINI_API_KEY requirement removed from the active product.
- Useful OCR, upload, search, identification, and creator infrastructure preserved.
- External AI is not required for the current Meme Finder core.

### Priority 2 — Local Meme Explainer foundation

Status: IN PROGRESS — V1.1 VALIDATED / V2.1 PARTIAL

The deterministic local foundation uses user corrections before effective OCR
captions, optional reliable template metadata, basic question intents, and
finished-meme supporting evidence without an external explanation API.
Explanations remain conservative and can be shallow for arbitrary finished memes.

#### V1.1 — OCR caption selection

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

#### V2.1 — template-reference recovery (partial)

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

### Priority 3 — Search Engine V4

Status: COMPLETE

- V4.1 — Finished-meme index foundation: COMPLETE
- V4.2 — Finished-meme retrieval and ranking: COMPLETE
- V4.3 — Combined finished-meme + template search: COMPLETE
- V4.4 — Search result actions: COMPLETE
- V4.5 — Finished-meme ingestion pipeline: COMPLETE
- V4.6 — Controlled real-source ingestion and quality filtering: COMPLETE
- V4.7 — Explicit query-driven/live web discovery: COMPLETE
- V4.8 — Search benchmark and measurable quality evaluation: COMPLETE

Search currently supports separate Finished Memes and Templates result groups.

## Important finished-meme data note

The committed application index:

`data/meme_instances.json`

now contains 19 reviewed persistent finished-meme records on `main`.
The app uses this index, not a temporary preview file. Manual verification
confirmed finished searches for `2006 honda`, `change my mind`, and `movie night`.
Ordinary profanity is not blanket-blocked. The frozen offline benchmark continues
to use its separate controlled fixture; data population and evaluation are distinct.

## V4.8 goals

Create a deterministic evaluation dataset covering:

- exact template names
- aliases
- descriptive searches
- situations
- finished-meme caption searches
- typo queries
- Hinglish-lite queries
- ambiguous queries
- irrelevant/nonsense queries

Measure at minimum:

- Top-1 accuracy
- Top-3 recall
- noise / irrelevant-result rate
- correct abstention

The benchmark must be reproducible and must not depend on live network results.

### First offline baseline — 23 September 2026

Added `tests/search_eval.json` (34 cases across all nine categories),
`tests/fixtures/search_eval_memes.json` (four isolated synthetic finished memes
from existing search tests), `utils/search_eval.py`, and evaluator correctness
tests in `tests/test_search_eval.py`.

Run `.\.venv\Scripts\python.exe -m utils.search_eval` from the repository root.
Use `--json` for the full report, including input fingerprints, or
`--fail-on-failure` to exit nonzero for failed judgments.

Profile: `offline-lexical-curated-and-fixture-v1`. It measures all 40 curated
templates and the isolated finished fixture through existing search APIs.
Semantic models, external-template fallback, live discovery and UI routing are
excluded. No ranking behavior, production data, dependencies or configuration
were changed. This baseline does not establish full hybrid-search quality.

| Metric | Baseline |
| --- | --- |
| Cases | 34: 30 passed, 4 failed |
| Positive / abstention cases | 26 / 8 |
| Top-1 accuracy | 88.46% (23/26) |
| Top-3 recall (mean per positive case) | 88.46% |
| Correct abstention | 100% (8/8) |
| Noise@3 | 3.85% (1 irrelevant / 26 returned slots) |
| Template cases passed | 20/23 |
| Finished-meme cases passed | 10/11 |

All exact-name, alias, description, finished-caption, typo, ambiguous and nonsense
cases passed. Situations passed 3/4; Hinglish-lite passed 0/3.

Original failed judgments (all resolved at the completion checkpoint below):

- `can't decide what to eat`: expected finished ID `food`; returned `food`,
  `sleep`. The first result is correct, but the second is irrelevant.
- `do buttons mein choice`: expected template `two-buttons`; returned nothing.
- `sab jal raha hai but this is fine`: expected template `this-is-fine`;
  returned nothing.
- `harold dard wali smile`: expected template `hide-the-pain-harold`;
  returned nothing.

Positive cases require a relevant first result, complete recall@3, and zero
noise@3 to pass. Abstention cases require an empty result list. See
[search evaluation documentation](search_engine.md#offline-evaluation-v48)
for metric definitions, scope and reproducibility limitations.

### V4.8 post-merge completion checkpoint — 2 October 2026

Search V4 is complete and merged to `main` via PR #27. The frozen benchmark passes 34/34:

- Top-1 accuracy: 100% (26/26 positive cases).
- Top-3 recall: 100% (mean over 26 positive cases).
- Abstention accuracy: 100% (8/8 cases).
- Noise@3: 0% (0/28 returned slots).
- No remaining benchmark failures; all nine categories pass.

Changes add conservative query-only Hinglish-lite normalization, unique embedded
complete catalog-name/alias recovery with supported context and ambiguity/negation
guards, and suppression of weaker finished-meme subset matches behind a
full-coverage leader. Exact captions and equally supported alternatives survive.
The benchmark is unchanged; the persistent application index now has 19 reviewed
records. Benchmark results apply to the documented
offline lexical profile, not comprehensive production hybrid-search quality.

At that 2 October Search checkpoint, no explainer development or branch integration
had been performed. The current explainer checkpoint is recorded above.

## Documentation state

Current documentation structure:

- `docs/PROJECT_STATUS.md` — current checkpoint and next task
- `docs/ROADMAP.md` — agreed development order
- `docs/search_engine.md` — search architecture
- `docs/explainer.md` — local explainer architecture and limitations
- `README.md` — public project overview and usage

Documentation must be updated after every meaningful development checkpoint.

`PROJECT_STATUS.md` should be updated whenever:

- the active branch changes;
- a milestone is completed;
- work is intentionally paused;
- a major test checkpoint is reached;
- the exact next task changes.

README should not be used as a development diary.

## Historical verified test checkpoint — 3 October 2026

Local Meme Explainer working tree — 3 October 2026:

- Full regression: `.\.venv\Scripts\python.exe -B -m pytest -p no:cacheprovider -q`
  — 588 tests passed, 1,429 subtests passed.
- Search V4.8: `.\.venv\Scripts\python.exe -B -m utils.search_eval --fail-on-failure`
  — 34/34 passed; Top-1 100%, Top-3 recall 100%, abstention 100%, Noise@3 0%.
- `git diff --check`: clean.

## Historical next task — superseded by V2.2 checkpoint

1. V2.2: restore Success Kid, First World Problems and Wasting Potential references.
2. Reach full reference coverage and manually verify known-template recognition in the real app.
3. Continue explainer-specific quality and abstention evaluation before expansion.
4. Keep full chatbot design as a separate later discussion.

## Session-start rule

Before continuing development, read in this order:

1. `docs/PROJECT_STATUS.md`
2. `docs/ROADMAP.md`
3. the relevant architecture document
4. `README.md` when public-product context is needed
