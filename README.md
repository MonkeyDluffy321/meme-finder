# Meme Finder

## Creator V2.1 feature-branch checkpoint — 23 December 2026

On `feature/creator-v2-1-history-layers`, Creator supports bounded Undo/Redo,
image ordering, duplication and visibility. A shared editing panel follows direct
canvas selection, layer controls use sequential display numbers while internal
IDs stay stable, and the preview remains accessible while editing. Geometry
controls now initialize from saved layer values. A reset to slider minima was
reproduced in Chrome and fixed, then verified by repeated layer switching and
slider edits on desktop and emulated touch.

The Python suite passed **689 tests and 1,468 subtests**. Manual checks and the
full desktop browser suite passed. Shared-panel desktop and emulated-touch
checks passed. In the full mobile browser suite, image resizing remained at
30% × 30% instead of reaching 40% × 25% at
`tests/creator_undo_redo_browser.mjs:421`. The cause is unconfirmed, and later
touch scenarios did not run. Intermittent canvas drag stutter and Streamlit
widget/deprecation warnings remain under investigation. Treat V2.1 as a
feature-branch checkpoint, not a fully verified release. Resume by investigating
the mobile resize failure, then rerun the remaining touch scenarios. Forgot
Password is a future account-recovery milestone.

## Creator V2.0.4 checkpoint — 20 December 2026

Enable **Edit on canvas** to drag captions and images, resize or rotate images,
and adjust caption wrap width. Touch handles now have a 44 CSS-pixel target
around the same small visible dot. If canvas support is unavailable, use the
sliders and numeric controls to edit the draft and download the PNG.

Creator reuses validated image bytes during edits and keeps up to 8 MiB of
fitted image pixels per session. With 10 captions and 8 images, repeated
Python benchmarks measured 49–69% shorter preview render times. Desktop Chrome
and Chrome touch emulation passed. Physical phone testing is still pending.

The 768 MiB available-memory cutoff stopped the single-process regression.
Across nine sequential batches, **675 tests and 1,468 subtests passed with
zero failures**. See the [benchmark and compatibility results](docs/PROJECT_STATUS.md)
and the [V2.1 plan for undo/redo and layer management](docs/ROADMAP.md).

## Creator V2.0.3 checkpoint — 20 December 2026

On `feature/creator-v2-transforms`, enable **Edit on canvas** and select an image.
Drag a white corner to adjust width and height independently around the image
center, or drag the gold handle to rotate. For a caption, drag its right handle
to change the wrap width. The text reflows on release and keeps its font size.

Canvas edits update the existing controls, and control edits update the canvas.
Dimensions and positions snap to 1%, and rotation snaps to whole degrees.
Pillow renders the committed preview and exports the PNG. V2.0.3 reuses the
bundled Konva.js 10.0.0 library and adds no dependencies.

The full regression passed 671 tests and 1,439 subtests in 102.37 seconds with
zero failures. V2.0.4 is the next Creator milestone for performance and
compatibility testing. [Verification details and remaining limitations](docs/PROJECT_STATUS.md)

## Creator 2.0 checkpoint — 19 December 2026

On `feature/creator-v2`, Creator V2.0.2 lets you select and drag captions and image
layers. Enable **Drag on canvas** in the Creator, then release an object to update
its position controls. Moving a slider also moves the object on the canvas. The
existing slider editor remains available. The canvas uses a local, MIT-licensed
bundle of Konva.js 10.0.0. Pillow renders the committed preview and exports the PNG.

All 40 Creator V2.0.1 canvas adapter tests passed. The desktop Chrome drag test
and all eight manual functional checks passed. The full regression run passed
644 tests and 1,437 subtests in 151.67 seconds with zero failures.

Drags snap to a 1% grid. Mobile touch testing, peak memory measurement and
verification on older Streamlit versions remain open. The initial public launch
remains the priority. See the [development roadmap](docs/ROADMAP.md).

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

Explainer V2.2 merged into `main` through PR #30. Test isolation and creator
timeout fixes merged through PR #31. The project migrated successfully to
`D:\Projects\meme-finder`, and its Python 3.13 virtual environment was recreated
successfully. Reported full regression results: **602 tests and 1,435 subtests
passed**. Test-generated images are now isolated in temporary directories;
tests do not create, overwrite or delete actual `data/imported_images` files.
These are recorded checkpoint results, not fresh runs for this documentation update.

The next milestone is **Hybrid AI Explainer**, using lightweight local Ollama
models and optional cloud multimodal APIs. This architecture is planned, not
implemented. Evaluate models within the Intel i5-11300H, 8 GB RAM and Intel Iris Xe
graphics constraints; store future AI models on D drive. See
[Project Status](docs/PROJECT_STATUS.md) and the
[architecture plan](docs/explainer.md#planned-hybrid-architecture).

## Historical V2.2 checkpoint — 25 November 2026

At this checkpoint, the branch was `feature/explainer-v2-2`. Reported local verification reached
41/41 references, with 602 regression tests and 1,435 subtests passed. Search V4
retained 34/34, Top-1 and Top-3 100%, abstention 100%, Noise@3 0%, within its
documented offline benchmark profile. These are prior session results, not fresh
runs for this documentation update.

V2.2 implements imported-image indexing, validated reference downloads, exact and
reliable identification, layout-aware OCR caption filtering with raw transcript
preservation, and stale-session analysis refresh with manual correction preservation.
Manual testing explained Wasting My Potential correctly, but an NPC meme remained
unexplained despite successful OCR. The explainer is not a general-purpose meme
reasoning engine. This checkpoint supersedes the older reference-recovery priorities
below. See [the explainer checkpoint](docs/explainer.md#v22-checkpoint) for details
and the planned hybrid architecture.

## Search Engine V4 (V4.1–V4.8 complete)

V4.8 completes the search-quality milestone with a reproducible offline
benchmark covering exact names, aliases, descriptions, situations, finished-meme
captions, typos, Hinglish-lite queries, ambiguous queries, and correct abstention
for irrelevant/nonsense queries. See [Project Status](docs/PROJECT_STATUS.md) and
the [Roadmap](docs/ROADMAP.md) for the current development checkpoint.

V4 is designed to search both **meme templates** and **recurring/known finished
memes**, not every meme ever posted online. V4.1 adds the finished-meme data
layer; V4.2 adds retrieval. V4.3 runs both engines independently for one Home query
through `utils/search_all.py`, displaying Finished Memes first and Templates second.
Empty groups are hidden. Both ranking engines and existing template cards remain
unchanged; category/emotion filters apply only to templates. Finished memes need
no template identity and do not appear in the account libraries.

`data/meme_instances.json` is a separate versioned index with 19 reviewed records.
`utils/meme_index.py` validates and normalizes provider-independent records:
`meme_id`, `provider`, `caption_text`, derived `normalized_caption`, optional
`template_id`/`template_name`, `topics`, `situation`, `language`, `image_url`,
`source_page` and `source_confidence`. A known template is never required.
V4.5 adds `utils.meme_ingestion.ingest_memes(provider_or_providers)`: adapters
implement the existing `MemeProvider.records()` interface and may expose `name`
as their default provider. The offline pipeline maps `id`/`external_id`,
`text`/`caption`, `tags`, and `description` into the existing schema, validates
each record, applies V4 duplicate rules, and atomically updates the index.
Use `index_path=...` for a separate fixture index. The returned summary includes
received, accepted, invalid, duplicates, added, index size, errors, and write status.
Malformed records and failed providers do not stop other providers.

Normalized source records remain on disk so deduplicated search results retain
all provenance and caption variants across imports. External IDs become `meme_id`;
missing IDs are derived deterministically. Optional local `image_bytes` produce
validated fingerprints; provider hash claims are ignored. Unknown fields such as
popularity are not indexed. No image URLs are fetched. Repeated imports are
deterministic and bounded by the existing 10,000-record / 8 MB index limits.
Corrupt existing indexes and failed writes leave the previous file intact.
An exclusive sibling `.lock` prevents concurrent ingestion writes; after a killed
process, a stale lock must be removed manually. Persist source records, not collapsed
search results.

### V4.6 controlled real-source imports

Incoming finished memes pass a shared, local caption quality gate before persistence.
It conservatively skips empty/effectively empty captions, extreme repetition,
severe encoding corruption, malformed text, obvious placeholders/link-only content,
and explicit adult-content phrases. Reports include `quality_skipped` (a subset
of `invalid`) and `skip_reasons`: `empty_caption`, `repetitive_spam`, `garbled_text`,
`unsafe_adult_content`, `malformed_caption`, and `low_information`.
**Profanity alone is not filtered.** Short captions, slang, dark humor, emoji,
non-English text, and unknown templates remain eligible. Accepted records carry
optional `contains_strong_language` metadata, retained across loads/duplicates;
search does not require or rank by it. Captions and provenance are preserved.
These deterministic heuristics inspect text only; adult phrase/strong-language
recognition is primarily English and cannot guarantee image or contextual safety.
Existing catalogs/previews are not retroactively cleaned; use a fresh output index
to review a newly filtered import.

Available finished-meme provider: **GenMyMeme** (`genmymeme`), using its public
[`/api/v1/gallery`](https://genmymeme.com/api/v1/gallery) response. The adapter
reuses approval from `data/catalog_sources.json` and passes records into V4.5.
It extracts caption layers, image URLs, external IDs, source pages, and optional
template/tags/description/language metadata. Source confidence is `reported`;
popularity counters are not indexed or used for ranking.

```powershell
# Controlled local preview index (at most 20 candidates):
.\.venv\Scripts\python.exe -m utils.meme_sources --provider genmymeme --limit 20 --index tmp/finished-meme-preview.json
# Add at most 50 candidates to the reusable application index:
.\.venv\Scripts\python.exe -m utils.meme_sources --provider genmymeme --limit 50
```

The JSON summary reports provider, received, accepted, invalid, duplicates, errors,
and index size. `--limit` is 1–50 per provider, including invalid/duplicate candidates.
One bounded gallery response is fetched; no pagination, images, login, or automatic
search-time requests. The shared safe HTTP helper pins public IPs, uses
`MemeFinder/1.0`, a five-second timeout, and a 1 MB response ceiling. Every run
checks robots.txt; missing/denied policies fail closed. Requests wait at least one
second and honor robots crawl-delay/request-rate up to five seconds; slower sites
are skipped. HTTP errors (including 403/429), redirects, indexing prohibitions,
and challenges are not retried or bypassed. Existing V4.5 locks, atomic writes,
record/byte limits, and duplicate rules remain in force.

This is a small community-gallery sample, not a comprehensive or curated recurring
meme dataset. URLs can expire; API shape can change; captions reflect submitted
text layers rather than OCR. Language defaults to `und` when absent. No image
fingerprints are available in this metadata-only mode, so cross-URL visual copies
may remain. Unknown templates are allowed. OldMeme has no finished-meme adapter
in this step. **V4.7 handles query-driven live discovery.**

`utils.meme_search.search_finished_memes(query, index_path=..., limit=20)` returns
ranked finished records. Exact captions lead, followed by query-token coverage and
weighted captions, topics, situations and optional template context. Source confidence
breaks relevance ties; soft copies receive a small demotion but remain eligible.
Empty or insufficiently matching queries return no results. Ranking is deterministic,
local and lexical: it loads no semantic models, makes no network calls, and does not
infer paraphrases without shared words in the indexed metadata.

Local ingestion can compute image fingerprints from validated bytes. Exact image
or decoded-pixel copies collapse with source provenance and caption variants.
Identical URL/caption records also collapse. Matching perceptual hashes with the
same caption only flag possible copies, retaining both records; compressed/resized
variants are not aggressively removed. Different captions and meaningful variations
remain separate. Hashes and source-confidence claims require trusted ingestion;
URL syntax validation does not authorize downloading or approve a source.

Results expose **Finished Memes**, then **Templates**, as separate groups. Finished
cards show previews, captions, provider and optional template name. V4.4 adds
**Download** for finished memes and **Download** / **Create Meme** for templates.
Downloads reuse displayed image bytes without another network request. Create Meme
opens the existing Creator with the selected template as a fresh draft. Save and
details remain available. Unavailable images disable image actions without hiding
results. Tests use small synthetic
records with placeholder URLs, not a production collection.

Meme Finder is a Python and Streamlit app for finding meme templates by
name, description, emotion, or situation. The current collection contains
**40 meme templates**, with searchable metadata and remote image previews.
Browse and search as a guest, or sign in to keep a personal meme library.

The external Gemini explainer was removed. The **local Meme Explainer foundation**
explains finished memes using corrected captions first, then effective OCR captions,
optional reliable template metadata and finished-meme supporting evidence to give grounded,
rule-based answers without external AI APIs, keys or network model calls.
The historical `feature/local-meme-explainer` reference-recovery work reached
41/41 references in V2.2, now merged through PR #30. V2.2 will serve the initial launch.
The full chatbot is a separate later design discussion. Local OCR, upload
normalization, template identification, metadata and related meme retrieval remain
available. Existing template search, accounts, libraries and the creator/editor
retain their existing behavior.

## Local image analysis setup and use

Install `requirements.txt` using the Windows setup below. RapidOCR runs locally
on CPU through ONNX Runtime. No external explanation API key is needed.

On Home, expand **Analyze a Meme**:

1. Upload one JPEG, PNG or static WebP (up to 10 MB and 20 megapixels).
2. Check the normalized, metadata-free preview. Processing uses at most
   1600 pixels per side; animated and corrupt images are rejected.
3. Click **Read text locally** to run OCR and local template identification.
   OCR downloads its small models on first use, then reuses the local cache.
4. Optionally correct the visible text and review **Template context**. Raw OCR
   remains available; effective captions exclude numeric-only lines while preserving
   numbers inside meaningful text. Corrections take precedence.
5. Click **Explain meme** for a local explanation. Optionally ask about meaning,
   why it works, when to use it, the caption, or similar memes. This uses the
   analysis already available; run **Read text locally** first or supply a caption.
   Template identification is optional and does not gate caption explanations.
   Corrected text, including an intentionally empty correction, takes precedence.
6. Use **Related memes** to find templates using the visible/corrected text.
7. Use **Clear image** to discard the upload and its results. Replacing the
   upload clears prior analysis; editing text or the question clears the explanation.

The explainer itself loads no models and performs no network requests. OCR and
optional reference/model preparation still need their initial setup described below;
prepare these assets before offline use. Existing remote previews and account
features retain their own connectivity requirements.

### Local processing and template context

Validation, preview, OCR and matching run on the app's machine (the Streamlit
server on a hosted deployment). Uploaded images and visible text are not sent
to an external explainer or persisted to disk or Supabase. Public references,
indexes and model files are cached under gitignored `.cache/v3/`.
Logout/session expiry clears upload state and resets the uploader.

The local matcher uses prepared references from `memes.json`, lightweight
hashes and optional cached FastEmbed image embeddings. No references/models
are downloaded by the matcher during normal UI use. Prepare references with
`python -m utils.template_index --hash-only` (omit `--hash-only` to prepare
optional CLIP embeddings).

Reliable matches provide secondary context for interpreting the uploaded caption.
Unknown or weak matches still allow supported text-level readings. Missing references
or image embeddings do not block OCR or related caption search. Metadata
importers reuse reliable local template metadata by default; the generic
explanation/result interface remains available for explicitly supplied providers.

Related suggestions use lexical caption search and shared situations,
categories and emotions, with duplicates and the selected template excluded.
Caption search opts out of the global semantic query cache. Ordinary search
retains its existing semantic fallback.

### Prototype limitations

- Identification is limited to the prepared collection; incomplete indexes
  cannot produce a reliable match.
- Hash matching works best for near-duplicates. Captions, crops, borders and
  remakes can prevent a match. Optional CLIP can confuse similar scenes.
- Matching thresholds are conservative heuristics, not calibrated certainty.
- OCR can miss small, stylized or obscured text. English is the primary tested
  use case; recognition quality in other languages is not guaranteed.
- This is a deterministic caption-first V1, not general visual intelligence or a chatbot.
  It recognizes expectation/reality, me/also-me, contrast and situation captions,
  plus basic literal statements. It explains supported contrasts without forcing humor.
  Reliable template conventions can help explain the caption/reaction pairing.
  Other wording may receive a limited reading; slang, origins and cultural context
  are not guessed. Full abstention requires insufficient caption and reliable context.
  Unknown/uncertain
  templates are not named by the explainer; OCR is quoted and search matches are
  labeled as suggestions, never proof of identity. Questions use basic keyword
  intents rather than open-ended language understanding.

## Current features

- **Description, emotion, and situation search:** search names, aliases,
  keywords, meanings, descriptions, and contextual metadata.
- **Lexical + semantic/hybrid search:** weighted lexical matching prioritizes
  names and exact context, with conservative typo tolerance. If no lexical
  results qualify, longer queries can use a FastEmbed semantic fallback
  (`BAAI/bge-small-en-v1.5`) to return one confident, unambiguous match.
  Short queries stay lexical-only; semantic search does not rerank lexical
  results. Lexical search remains available if the model cannot load.
- **Categories and filters:** quick category buttons, emotion browsing, and
  advanced category/emotion filters. An empty search with no filters browses
  the whole collection, six templates per page.
- **Meme previews:** remote previews hosted by Imgflip, with a fallback message
  when an image is unavailable.
- **Supabase email authentication:** sign up, log in with email and password,
  and log out through the sidebar Account panel.
- **User profiles:** the app creates or updates the authenticated user's
  Supabase profile record and displays their email in the Account panel.
- **Saved Memes:** signed-in users can save, unsave, and revisit templates in
  their personal Saved library.
- **Recently Viewed:** opening a meme's details while signed in records the
  view; the library shows up to 50 distinct templates, most recent first.
- **Per-meme More details toggle:** show or hide categories, emotions, aliases,
  common situations, description, and keywords independently for each meme.
- **User-specific data:** Supabase Row Level Security (RLS) protects profiles,
  Saved Memes, and Recently Viewed records. App queries also scope library
  operations to the authenticated user, and logout clears private session state.

Try searches such as `distracted boyfriend`, `painful forced smile`,
`2 choices`, or a description of the situation you have in mind.

## Project structure

```text
app.py                  Streamlit app, search, filters, previews, and pagination
ui.css                  App styling
data/memes.json         40 meme templates and their metadata
utils/search.py         Lexical ranking and hybrid search routing
utils/semantic.py       Local text embeddings and semantic fallback
utils/filters.py        Category and emotion filtering
utils/images.py         Remote preview loading and caching
utils/auth.py           Supabase authentication and profile synchronization
utils/account_ui.py     Sidebar account controls
utils/library.py        Saved Memes and Recently Viewed data operations
utils/library_ui.py     Library navigation, save actions, and details toggles
utils/uploads.py        Bounded upload validation and normalized preview
utils/ocr.py            Optional local RapidOCR engine and failure states
utils/template_index.py Explicit reference/model preparation and local index
utils/identification.py Hash/visual matching and abstention
utils/explanations.py   Grounded metadata and related-template retrieval
utils/intelligence.py   Analysis orchestration and partial failure handling
utils/intelligence_ui.py Session-local Home upload interface
utils/vision.py         Generic explanation/result classes and provider interface
utils/local_explainer.py Grounded local explanations and basic question intents
tests/                  unittest regression and Streamlit app tests
requirements.txt        App dependencies and local OCR
.streamlit/secrets.toml Local Supabase configuration (ignored; never commit)
```

## Local setup on Windows (PowerShell)

Install Python 3.10 or newer, then open PowerShell in the project directory.
Create and activate a virtual environment:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install the dependencies from the repository:

```powershell
python -m pip install -r requirements.txt
```

Configure Supabase as described below if you want to use accounts and personal
libraries. Guest browsing and search do not require Supabase credentials.
Internet access is needed for remote previews, Supabase features, and the
initial semantic model download; embeddings run locally after the model loads.

Run the Streamlit app:

```powershell
python -m streamlit run app.py --browser.gatherUsageStats false
```

Open the local address printed by Streamlit (normally localhost on port 8501).
Stop the server with **Ctrl+C**. Run `deactivate` when finished with the environment.

If PowerShell blocks activation, use the virtual environment's Python directly:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m streamlit run app.py --browser.gatherUsageStats false
```

## Supabase configuration

Account features require a Supabase project with email/password authentication
and the database tables used by the app. If email confirmation is enabled,
confirm the account's email before logging in.

Create `.streamlit/secrets.toml` locally. Set these top-level TOML entries using
your own project settings; the values below are placeholders only:

```toml
SUPABASE_URL = "<YOUR_SUPABASE_PROJECT_URL>"
SUPABASE_PUBLISHABLE_KEY = "<YOUR_SUPABASE_PUBLISHABLE_KEY>"
```

The app expects an HTTPS project URL and a publishable key beginning with
`sb_publishable_`. Do not use a service-role or secret key.
**Local Supabase credentials belong in `.streamlit/secrets.toml`, and this file
must not be committed.** It is already excluded by `.gitignore`. Never put real
project URLs, keys, passwords, or session tokens in this README or tracked files.

The database must support the following records and conflict targets:

| Table | Fields used or expected by the app | Unique key |
| --- | --- | --- |
| `profiles` | `user_id`, `updated_at`, defaulted `created_at`, nullable `display_name` | `user_id` |
| `saved_memes` | `user_id`, `meme_id`, `created_at` | `user_id, meme_id` |
| `recently_viewed` | `user_id`, `meme_id`, `last_viewed_at` | `user_id, meme_id` |

Use the authenticated Supabase user's ID for `user_id` and the template's ID
from `data/memes.json` for `meme_id`. Enable RLS on all three tables and configure
policies so authenticated users can only read or write their own rows
(`auth.uid() = user_id`), including checks on inserted or updated rows.
Allow the own-row operations needed for profile upserts, saving/unsaving,
and recording/fetching recent views. App-side filters do not replace RLS.

The repository does not include a Supabase SQL schema or migrations; provision
these tables, constraints, permissions, and policies in Supabase before using
the account and library features.

## Testing

### Catalog expansion from approved webpages

Maintain `data/catalog_sources.json`, then run `python -m utils.catalog_sources`
(or supply `--config path/to/sources.json`). The initial source list is empty;
add only webpages you have reviewed and approved for crawling:

```json
{
  "limits": {"max_sources": 5, "max_pages": 3, "max_images": 20},
  "sources": [
    {"name": "source-a", "approved": true, "seeds": ["https://example.org/memes"]},
    {"name": "source-b", "approved": false, "seeds": ["https://example.net/templates"]}
  ]
}
```

These example URLs are placeholders. Approval here permits discovery only.
Candidates remain pending until manually approved through `admin_review.py`;
search continues to use only the local catalog. No external meme-search API is used.

Page and image budgets apply per source, with hard ceilings of 10 pages,
100 image attempts and 10 sources; defaults bound a run to 15 pages and 100
image attempts. Oversized configurations fail before crawling; split larger
lists into separate configs. Unapproved sources are skipped. Only explicit
seeds are visited, using the existing robots.txt and download/image protections.
Duplicate normalized seeds are visited once per run; the durable review queue
deduplicates image URLs and content hashes across sources and previous runs,
including rejected candidates. Source failures do not stop subsequent sources.

JSON output reports per-source and overall `pages_processed` (page attempts),
`candidates_discovered` (crawler candidates before queue deduplication),
`candidates_queued`, `skipped` (crawler skips, queue duplicates, unapproved or
duplicate seeds), and `errors`. Unexpected source failures include an `error`
message; interrupted indexing cannot report partial counts. Exit status is 1
if errors occurred, otherwise 0. No candidates are automatically ingested.

From the project root with the virtual environment activated, run:

```powershell
python -m unittest discover -s tests -v
```

To run only the short-query search regressions:

```powershell
python -m unittest discover -s tests -p "test_search_short.py" -v
```

Without activation, replace `python` with `.\.venv\Scripts\python.exe`.
The suite covers dataset validation, search and semantic fallback, filters,
preview handling, authentication, profiles, library operations, and Streamlit
interactions. Authentication and library tests use mocked clients; they do not
validate a live Supabase project's RLS policies.

Local image analysis tests cover upload formats/limits/orientation, OCR failures, hash and visual
matching decisions, cache preparation/reuse, metadata fidelity, deduplication,
partial failures, upload replacement/clearing and Streamlit result rendering.
Generic provider tests cover corrected OCR, reliable hint selection, explicit
provider injection, failure handling and the unavailable default explainer.
Model/network calls are mocked in unit tests. Upload integration tests exercise
validation, local analysis, editing, clearing and related retrieval through
Streamlit. Run a browser upload smoke test before release.

For a live isolation check, use two different accounts: save different memes
and open different details under each account, then verify Saved and Recently
Viewed show only that account's records after switching accounts.

## V2 status

V2 has been live-tested with two different user accounts for Saved Memes and
Recently Viewed isolation. This is the reported V2 validation status; the
local automated tests separately cover application behavior with mocked services.

## Future roadmap

- Creator V2.0.4 performance and compatibility testing.
- Video/GIF support.
- Future GIF and sticker discovery and creation features.

These are later roadmap tracks after the current Local Meme Explainer foundation
work. The sidebar Explore and Categories navigation entries
are disabled placeholders; the category filters described above are available.
