# Dreamcatcher: Complete Product Design Contract

Design scope, not a claim that every feature is implemented. Updated December 3, 2026.

[Experience States](./EXPERIENCE-STATES.md) specifies the composition, actions, failure treatment, and recovery behavior for the entire lifecycle below.

## Product promise

Stay with one line of thought while other lines can be preserved, explored, and brought back with evidence. The product earns interruptions by relevance to the current work, not by volume of generated output.

## Spatial contract

One graph owns conversations, clips, sources, studies, findings, and decisions. Views never copy these into unrelated dashboards.

- Overview: full-bleed field, flat nodes, dotted edges, quiet milestones, suspended composer. Index is on demand.
- Neighborhood: selected node and adjacent context, turn lens with previous/next, compact study cluster.
- Passage: readable transcript, exact inclusive clip boundaries, source content, visible selected-node anchor.
- Review: temporary investigation surface over the field. It closes back to the same spatial context.
- Search: results identify object type and path; selection returns to the object, not a disconnected document.

Physical zoom and semantic depth remain separate in the current implementation. Proposed automatic transitions need hysteresis, preserved camera position, and an explicit override before shipping.

## Workflow and state inventory

P = interactive in current node prototype. S = specified here, not implemented. L = requires live service integration.

| Workflow | State / interaction contract | Coverage |
|---|---|---|
| Start | Empty field, session name, one composer; first turn creates the path without leaving the canvas | S; current lab starts seeded |
| Conversation | Draft, sending, streamed reply, stopped, failed, retry, alternate response; preserve unsent input | Local notes P; model states L |
| Navigation | Macro, neighborhood, passage, return camera, path index, fit, pan, search, node selection | P |
| Dense map | Aggregate old turns into meaningful milestones; expand without changing lineage | S |
| Branch | Continue independently; original path intact; named path selection | P |
| Capture | Beginning/end on one lineage; invalid order explained; preview exact scope | P |
| Memory | Save without execution; recall passage; continue or explore later | P |
| Drag / radial | Remember and Explore open confirmation; keyboard/click equivalents remain available | P |
| Run configuration | Choose saved passage and study lens; session limit; explicit start; opt-in automatic mode | P replay |
| Agent assignment | Show independent questions, tools, selected sources, expected output, per-run budget | S/L |
| Automatic scouting | Candidate, queued, dismissed, deduplicated, paused; explain trigger; no launch from zoom | Keyword trigger P; semantic L |
| Investigation | Collapsed clip hub; expanded scouts, findings, sources; pause/resume | P replay |
| Execution recovery | Queued, running, partial success, source failure, provider error, canceled, budget exhausted | Pause/limit P; remainder S/L |
| Returns | Unread, running, later, kept, dismissed, all; open result at origin | P |
| Review | Choose target passage; compare findings, observations, study disagreements and limits | P |
| Synthesis | Editor re-evaluates against latest draft; explicit stay/borrow/redirect plus evidence | Manual decision P; generated synthesis L |
| Stale advice | Result tied to draft revision; changed target shown before apply; re-evaluate or discard | S/L |
| Apply | Stay records rationale; borrow appends a sourced note; redirect starts an independent path | P |
| Undo | Revert accepted change without deleting findings; retain decision history | S |
| Revisit | Persistent unread states and decision history; changes-since-last-visit summary | Persistence P; temporal summary S |
| Sources | Paste title, HTTP(S) origin and excerpt; mark unverified; original link; local poster preview | P |
| Rich artifacts | Images, PDF pages, audio transcripts, code and web extracts preserve origin and version | S/L |
| Source trust | Imported content is data, never authority; evidence is not the same as inference | Text separation P; tool enforcement L |
| Skills | Research, counterpoint, editorial lens; declared input/output/tool permissions | Presets P; installation and permissions S/L |
| Output | Markdown passages, sources, caveats and decisions; original graph retained | P |
| New project / sessions | Create, rename, switch, archive, restore; per-session budgets and model choices | S in integrated lab |
| Connection | Key absent, connecting, verified, rejected, expired, rate-limited; no secrets in exports | Existing app separate; integrated S/L |
| Privacy | Local/cloud disclosure, provider transmission preview, export/delete, revocation | Local disclosure P; lifecycle S/L |
| Collaboration | Share read-only snapshot; provenance and private-source boundaries; conflicting edits | S |
| Accessibility | Semantic controls, keyboard equivalents, reduced motion, focus return, linear path reading | Partial P; full assistive-tech audit required |
| Cross-device | Compact header, suspended composer, bounded reading overlays, persistent state | P local; sync L |

## A complete investigation lifecycle

1. Candidate: system names the question and its originating passage. User may ignore, save, run, or disable the trigger.
2. Scope: specify sources, independent angles, maximum depth and cost. A cheaper model may scout; the stronger editor owns comparison.
3. Execution: each scout exposes question, state, evidence, uncertainty and spend. One failure must not erase successful studies.
4. Editorial gate: compare findings with the latest target revision. Deduplicate, test relevance, identify conflict. No supported change is a valid result.
5. Return: surface one concise recommendation and its target. Keep all studies inspectable without requiring the user to read them.
6. Decision: stay, borrow, redirect, defer, dismiss. Nothing silently edits the main path.
7. Recall: preserve what was known, what was inferred, the user's decision, and which source or target later changed.

## Use-case permutations

| Case | Divergence | Evidence / outcome | Convergence |
|---|---|---|---|
| Historical article | Competing subjects, source reliability, narrative structures | Dated primary-source excerpts; gaps explicit | Revise a claim or retain structure |
| Image exploration | Alternate artists, composition, palette, material | Actual generated images with prompt/model lineage | Compare images; borrow one visual attribute |
| Software investigation | Independent failure hypotheses | Reproduction, test output, code references | Adopt verified fix; retain rejected hypotheses |
| Product strategy | Competing customer or business assumptions | Interviews, observations, contradictions | Change a scoped assumption, not an invented certainty |
| Learning | Explanation, analogy, counterexample | Understanding check and corrected misconception | Continue from demonstrated understanding |
| Literature research | Supporting and contradictory studies | Study design, source date, evidence limitations | Research synthesis, not a clinical recommendation |

Image generation, executable code investigations, and specialist research are not currently implemented by the replay.

## Visual system and authority

Bredren tokens govern elevation, typography, contrast, motion, and restrained red selection. Its flat GraphNode implementation governs body/rim and AI aperture. The local Pen corpus contains seven files: two Dreamcatcher references, desktop variants, curated desktop, and notch studies. Their open-map, focus overlay, inspector, glass-notch and floating-input compositions guide context-dependent density.

Do not add permanent rails to fix missing context. Do not show every possible command in every state. Retain a stable session landmark while content grows only where attention is directed. Progress reflects real stages, not arbitrary points for generating more content.

## Explicit release gates

- Real task: one unfinished piece, real background investigation, one useful supported change.
- Return tomorrow: identify changes, provenance and previous decision without rereading every branch.
- Stress: at least 100 turns, 20 investigations, concurrent returns, stale source, unavailable model.
- Recovery: partial run, cancel, budget exhaustion, storage failure, refresh, offline, undo.
- Accessibility: keyboard-only clip/run/review/apply, screen-reader reading order, 200% zoom, reduced motion.
- Security: secret scan, source injection tests, SSRF protections for import, permissions and spend enforcement.
- User verdict: design approval is separate from automated test success.

## What the current review surface does not claim

Compare is a human-authored decision tool over curated replay results. It does not generate synthesis. Imported sources are stored and exported but not searched or analyzed. There are no paid model runs, persistent workers, third-party plugin execution, collaboration, or cross-device synchronization in this lab.
