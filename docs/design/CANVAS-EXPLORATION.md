# Dreamcatcher: a canvas for unfinished lines of inquiry

Prototype thesis, not a release commitment.

See [Product Coverage](./PRODUCT-COVERAGE.md) for the complete workflow and state inventory, implementation boundaries, and release gates.

## Implemented prototype

The homepage now opens the integrated circular-node lab, reusing the original graph renderer, animated dashed connections, session notch, radial actions, and drag zones. The prior card experiment remains at `/?cards=1`, the structured workspace at `/?workspace=1`, and the original spatial canvas at `/canvas`. The integrated lab persists separately under `dreamcatcher-spatial-lab-v1`; the card experiment uses `dreamcatcher-canvas-lab-v1`. Neither lab loads or replaces the original saved sessions.

## One world, three depths

- Overview: circular conversation nodes and compact clip hubs. Investigation details collapse; they do not disappear from storage.
- Neighborhood: focus a passage or expand its investigation in place. Scouts, findings, and linked sources remain attached to the originating clip.
- Passage: dim unrelated nodes and read the conversation in a focused panel. Select inclusive endpoints before saving or exploring. On mobile the panel becomes a bounded bottom sheet.

Returning restores the previous overview camera. Depth changes ease over 360ms, stop on direct manipulation, and are immediate with reduced motion. Depth controls do not initiate runs. Physical zoom retains the original level-of-detail renderer; semantic depth is currently explicit, not inferred from wheel position.

Drag to Remember or Explore and the radial Save/Explore actions share the same passage-confirmation flow. Save does not launch work. An investigation can be paused, inspected, or resumed while the main path continues. The memory button opens saved passages. These are local prototype records, not migrated production memory records.

Design authority: Bredren's generated dark-theme glass, text, elevation, and radius tokens style the new controls. Existing circular node geometry, notch, and animated edges are retained from the original implementation. The tracked `Dreamcatcher.pen` and `Dreamcatcher1.pen` canonical foundations, graph-node, component, and chrome definitions were inspected read-only through Git; their existing worktree deletions were not changed. This is design-source-informed integration, not a claim of pixel parity with a rendered Pen frame.

## Prototype coverage

The integrated node lab supports capture, save, continuation, scouting replay, source inspection, borrowing, pause/resume, and export. Its temporary investigation review now adds returns filtering, pasted sources, comparison against a target passage, explicit keep/borrow/redirect decisions, persistent decision history, and bounded run setup. Session management and model selection are not yet connected to the lab's local note model. They must not be presented as live orchestration.

Working interactions: inclusive start/end passage selection; save without a run; independent continuation; manual exploration; opt-in automatic direction-language trigger; per-session run limits; pause/resume; three selectable replay skills; findings with observation, inference, caveat, source and original passage; borrow, redirect, defer and dismiss; accepted-findings collection; pasted source cards; an archival poster preview; zoom/pan; Markdown provenance export.

Boundaries: conversations are local notes, not live assistant replies. Scouts and their editor replay authored studies; no model calls, external browsing, billable spend, or background server jobs occur. Automatic selection uses explicit keyword matching, not semantic importance detection. Imported material is preserved but not analyzed by the replay. Accepted findings are collected, not newly synthesized by a model. Skill packs are selectable presets, not executable third-party plugins. Pending runs complete when the page is active or reopened. Live web embedding, arbitrary media imports, a plugin SDK, persistent workers, and adaptive multi-step investigation remain future work.

The demo source is the festival's own archive at https://www.sfblues.com/archives/1973/. Its poster is included only as a local research preview; review rights before publication. The source establishes a listed lineup, not an exhaustive history or confirmation of every performance.

Verification: `corepack pnpm@10.24.0 test` (102 tests), TypeScript, production build, and `node scripts/spatial-depth-check.mjs` for the integrated node lab. The browser script checks the complete clip-to-finding journey at desktop, laptop and mobile sizes, plus desktop drag capture and radial Save. It saves screenshots and a manifest and asserts zero API calls. Latest checked evidence: `artifacts/spatial-depth/2026-12-03T06-25-15.307Z/`. Screenshots were inspected at all three sizes, and the clip-to-source journey was also demonstrated in desktop Chrome. Lint has zero errors and 12 existing unused-variable warnings. `scripts/canvas-prototype-check.mjs` remains the check for the earlier card experiment. No claim of agent quality or product acceptance follows from these checks.

When a side question is worth pursuing but not worth losing the thread over, keep working. Dreamcatcher can preserve the passage, investigate it separately, and bring back something that changes the work.

## One clip, two ways to start

A clip is a bounded passage on a particular conversation path. Mark a first and last turn; preview exactly what is included. Sibling branches are not silently included. Keep links to the original turns.

- **Save:** preserve the passage. No model call, background work, or charge.
- **Continue:** reopen the passage as the starting context for a new conversation. Leave the original path intact.
- **Explore:** assign the clip a question, a time or spend limit, and distinct scout approaches. Findings belong to the clip; nothing edits the user's work automatically.

Manual clipping is an expression of intent, not an annotation chore. Automatic scouting is an optional second entry point into the same mechanism. A candidate passage might contain a consequential choice, an unresolved contradiction, or a promising aside the user has moved past. Before spending, the editor should be able to identify the passage, the open question, and what a useful answer might change. Deduplicate overlapping investigations and respect pause and budget controls. The threshold for surfacing a result is higher than the threshold for looking.

## Make the canvas do the work

Keep the active conversation readable along one path. Fold an investigation behind its clip until opened. Expand it in place to see source artifacts and findings; selecting a finding reveals the passage or draft claim it concerns. Provide a linear reading view of the same objects for keyboard navigation, small screens, and long-form writing. A second navigation system should not be necessary to understand where a finding came from.

For a passage on B.B. King in an article about the San Francisco blues scene, a scout might return a period gig listing. Its card should show the relevant excerpt, publication, date, and source link. An advertised appearance is not proof the performance took place. Keep the source, the scout's inference, and the user's decision distinct. This is an illustrative scenario, not a historical finding.

## Artifacts, convergence, and skills

- **Source cards:** begin with a user-selected web excerpt or image and a source link. Preview in context; open the original for verification. Do not make arbitrary live iframes the storage or trust model. Handle unavailable embeds with a citation instead. Show what was actually imported and what gets shared with a model.
- **Return a finding:** offer one consequential result with its evidence and a target passage. Let the user borrow a detail, redirect the work, defer, or dismiss it. Preserve disagreement and allow a run to finish without a recommendation.
- **Keep the history:** a borrowed detail retains its source and reasoning even after the draft changes. On return, distinguish what changed since the last visit from what was already read. Do not resurface dismissed findings without new evidence.
- **Skill packs:** prototype one bounded capability, not a marketplace. An archival-research pack might accept a clip and return a dated lead, citation, and uncertainty. An editorial-output pack might turn accepted findings into annotated endnotes without acquiring new sources. Declare inputs, outputs, allowed sources or tools, cost limits, and whether material leaves the device. Give neither pack authority to publish or modify a draft silently.

## First experiment

Start on the canvas with one real unfinished article. Mark a passage, resume writing, inspect one sourced return, and accept or dismiss it without losing the original place. Check whether the writer can find the source and explain why the finding mattered the next day. Record interruptions and dead ends, not just accepted findings. Only then compare automatic clip selection against the passages the writer actually cared about. Defer a general plugin platform and a full navigation rebuild until this loop earns them.
