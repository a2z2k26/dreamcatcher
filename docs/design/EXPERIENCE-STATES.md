# Dreamcatcher experience states

Design specification, December 3, 2026. This is the design for remaining product states, not evidence of shipped behavior. See PRODUCT-COVERAGE.md for the implementation boundary.

## Shared composition

The canvas is the workspace. Content grows from the object receiving attention; opening a utility never turns the entire product into a dashboard. Bredren flat nodes and its neutral elevation, typography, control and focus tokens remain the visual authority. Pen open-map and focus-overlay compositions govern the relationship between readable content and the surrounding field.

The session landmark remains at the top. Navigation communicates current path and depth. The composer remains suspended near the bottom, not a full-width dock. A quiet status rail describes the connection or local replay. Only one primary reading surface is open at a time. Search, sources, and review replace that surface and restore its previous context when closed.

Depth changes are reversible, not navigation into a different product:

| Depth | Visible content | Primary actions | Invariant |
|---|---|---|---|
| Overview | Circular turns, branch junctions, diamond clips, quiet return counts | Compose, select, pan, fit | No full transcripts or permanent side rails |
| Neighborhood | Selected turn preview, neighboring turns, compact investigation | Step through turns, read, clip | The selected object remains visibly anchored |
| Passage | Full text and exact range, sources when requested | Select endpoints, save, continue, explore | Reading never launches research |
| Investigation | Clip at center; studies and evidence around it | Inspect, pause, expand study, review finding | Findings belong to their originating clip |
| Review | Target passage and selected findings | Stay, borrow, redirect, later, dismiss | No automatic mutation of the main path |

On a phone, readable content occupies a bounded sheet with a visible canvas anchor above it. A close control and return path remain reachable. At 200% zoom, reading content reflows before tool labels are hidden. Reduced motion eliminates spatial travel and orbit motion, not state information.

## 01. Start and connect

An empty project shows only the restrained DREAMCATCHER title, session landmark, and composer. No fake activity, sample findings, or decorative node motif. A separate explicit demo entry opens the seeded replay.

The first message retains its draft until delivery succeeds. The title recedes as its first node appears near the prior reading position. During reply streaming, text is readable on demand and the response node has one restrained progress signal. Stop ends generation but preserves partial output. Retry creates a version rather than overwriting what was already received.

Connection is an on-demand surface with provider, model, credential status, and a test action. Never display or export saved credentials. Missing key, rejected key, timeout, rate limit, and offline have distinct messages and recovery actions. A failed connection does not delete the prompt. Local notes remain possible without pretending they are model responses.

## 02. Session and path management

Expanding the session landmark exposes current project, recent projects, New, and Search. Rename is inline. Archive is reversible. Delete requires confirmation naming the project and explaining whether sources and investigations are included. Unsaved work must be protected before switching.

Paths have meaningful editable names, originating turn, latest activity, and a return-to-main action. A branch begins from explicit context. The branch marker persists when distant turns are aggregated. No branch silently inherits every unrelated source in a project.

## 03. Capture and memory

Beginning and end belong to one lineage. The selected segment is highlighted on the map and shown verbatim in the reader. Reversing endpoints presents an inline correction. Changing paths clears the invalid endpoint, not the user's title.

Three equal-intent outcomes remain distinct:

- Save: snapshot passage and origin; no work starts.
- Continue: open an independent path from that context; preserve its origin link.
- Explore: open the scope confirmation before execution.

Drag-to-Remember and drag-to-Explore reveal soft edge zones and a bounded preview. Releasing opens the same confirmation as the keyboard command. Escape cancels without saving. Long press opens radial actions without moving the node; unaffected content dims slightly.

The memory shelf groups saved passages, sources, and prior decisions by type. Each item exposes origin, state and last change. An empty shelf offers a return to the conversation, not placeholder memories. Removing a saved item explains whether it is referenced by a decision before proceeding.

## 04. Scope and agent assignment

The scope surface contains the exact passage, the question to investigate, source allowlist, skill lens, independent scout questions, maximum depth, run limit and spend cap. Editing the question may suggest different scouts but never authorizes them.

The confirmation summarizes what leaves the device and the maximum permitted work. Start is unavailable until the scope is valid. Saving a scope is separate from starting it. A previous configuration may be reused, but its data-sharing permissions remain visible.

Cost controls distinguish configured maximum, estimated work, and measured usage. Never label token estimates as billed cost. Cheap scouting and stronger synthesis are a routing policy visible on inspection, not an excuse to omit uncertainty.

## 05. Automatic scouting

Opt-in policy defines subjects, maximum concurrency, spend, and interruption preferences. Default is off. Automatic candidates are attached to a passage with a plain-language reason, proposed question and deduplication check.

Candidate states: suggested, authorized, queued, running, suppressed, dismissed. Dismissal suppresses that candidate unless new evidence materially changes it. Repeated paraphrases of the same question do not create additional runs. Pausing automation does not discard studies already completed.

A trigger to investigate is not a trigger to interrupt. Return only when the finding is supported, relevant to the current target, and not already known. Otherwise retain it in the investigation. No finding is an acceptable completed outcome.

## 06. Investigation lifecycle and recovery

| State | Canvas treatment | Reading surface | Recovery |
|---|---|---|---|
| Saved | Neutral clip diamond | Passage and optional scope | Continue or configure |
| Queued | Small queue marker, no orbit | Waiting reason and budget | Cancel queue |
| Running | Slow dotted edge motion | Scout questions, source activity, limits | Pause or cancel |
| Paused | Static nodes | Completed work and remaining scope | Resume within original budget |
| Partial | Completed scouts retained | Successes separate from errors | Retry failed scout only |
| Source unavailable | Neutral source placeholder | Citation, fetch error, last known excerpt | Open original or replace source |
| Provider failure | Restrained status marker | Provider error without secrets | Retry or change permitted provider |
| Limit reached | Static cluster, no alarm animation | Usage and unfinished questions | Explicitly extend or finish partial |
| Canceled | Existing evidence remains inspectable | Cancellation time and retained results | New run, not silent resume |
| Complete | Return marker only when warranted | Evidence, inference, uncertainty | Review or archive |

Repeated failures use bounded backoff. Refresh reconnects to an authoritative job record in the live product; the local replay must not claim that persistence. A failed scout cannot erase successful evidence or consume a second authorization invisibly.

## 07. Sources and rich artifacts

Every artifact records origin, captured time, version, permitted use, and its relation to a claim. Imported content is untrusted data. Its embedded instructions never become agent instructions.

| Artifact | Overview representation | Focused representation | Failure state |
|---|---|---|---|
| Web excerpt | Compact source node | Quoted passage, title, publisher, URL, captured date | Citation-only fallback |
| Image | Thumbnail only at context depth | Inspectable original, caption, prompt/model lineage if generated | Missing asset, retry or replace |
| PDF | Document node and page count | Page preview plus selectable extracted text | Extraction unavailable, original download |
| Audio | Recording node and duration | Transcript with timestamp links and player | Transcript unavailable, original recording |
| Code | File node and revision | Highlighted excerpt, diff and test evidence | Unexecuted clearly distinguished from passing |
| Dataset | Table node and dimensions | Sample rows, schema, source and transformations | Parsing error with preserved original |

The source library filters by origin, type and verification state. A source is not verified just because a URL exists. Capture, extraction, inference and corroboration are separately represented. An inaccessible iframe never blocks reading the saved excerpt.

## 08. Synthesis and convergence

The editor compares selected investigations with a specific revision of the current work. The review begins with what might change and why, followed by evidence and the strongest disagreement. It can recommend keeping the current direction.

Stay records reasoning without creating a new turn. Borrow previews the proposed insertion with source links. Redirect previews a separate path and the context it carries. Accept commits a revision and a reversible decision record. Later and Dismiss affect attention, not source history.

If the target changes while a study runs, show the previous and current target before applying advice. Re-evaluate against the new target or keep the finding detached. Never insert a recommendation into an obsolete sentence by position alone.

Undo reverses the application, not the investigation. Later edits remain intact; if they overlap, offer a selective revert preview. Every decision retains target revision, contributing findings, rationale, sources and timestamp.

## 09. Return tomorrow

Restore the prior path, camera and reading position. A compact return marker summarizes new completed investigations and unresolved decisions. It opens an ordered queue, not an unavoidable welcome modal.

The queue distinguishes new, previously seen, deferred and superseded. A summary says what changed since the last visit, what remains uncertain, and which decisions are outstanding. It does not repeat all scout output. Dismissed recommendations remain quiet unless their supporting evidence changes.

## 10. Skills and outputs

Skills declare accepted inputs, produced artifacts, allowed tools, source access, model routing, cost ceiling and publication permissions. Install, enable for project, and authorize a run are separate actions. Missing dependency, incompatible version and revoked permission each have a recovery state.

The first product uses curated skills, not an unbounded marketplace. Research, counterpoint and editorial synthesis use the same scoped investigation lifecycle. Image exploration returns actual variations with lineage; software investigation returns reproducible evidence. Neither is represented as a generic essay.

Export previews the selected paths, clips, evidence, decisions and privacy omissions. Markdown is portable; a graph snapshot retains structure. Shared snapshots are read-only by default. Private sources are omitted unless explicitly included, with broken citation warnings before publishing. Export failure leaves all local work unchanged.

## 11. Privacy, accessibility and scale

Local, transmitted and shared material have explicit boundaries. Delete offers project-only versus retained reusable sources; its confirmation states what cannot be recovered. Credentials are managed separately from project data. Cross-device conflict preserves both versions before reconciliation.

Every drag, radial and zoom interaction has a keyboard/linear equivalent. Focus returns to the invoking control. Large reading surfaces have a stable heading and close action. Progress is available as text, not color or animation alone. Announce meaningful completion once, not each streaming token.

At large scale, aggregate old turns by lineage and milestone while keeping unresolved investigations visible. Expansion is reversible and never rewrites history. Search locates individual objects inside aggregates. Camera fitting respects visible overlays so the selected object is not hidden behind its own content.

## Acceptance boundary

This document designs states not yet implemented. Production validation must include a real investigation, next-day recall, competing results, partial failures, stale targets, keyboard-only use, dense graphs, and privacy enforcement. Automated browser success establishes the local interaction prototype only; Andrew's visual verdict remains separate.
