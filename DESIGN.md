# Dreamcatcher Workspace

Baseline: `/Users/az/Claude/bredren-ds`, December 2, 2026. Mode: Operate.

Persistent exploration navigation, a readable conversation, spatial map, explicit
comparison, and durable decisions with source snapshots. The payoff is a recorded
choice and reasoning, not activity points or a larger graph.

Use Bredren's theme tokens and Geist / Geist Mono. Flat docked surfaces, hairline
separators, 4px controls and 6px panels. Grey at rest; red for current position,
errors and the ready send action. Sans for reading; mono for data. No ambient glow.

Desktop: left navigation, title and view tabs, working content, bottom composer,
and brief/outcome rail. Mobile: dismissible navigation and inline brief.
Existing session data must survive. Storage failures are visible.

## Adoption

`src/app/bredren-tokens.css` is the generated snapshot from
`packages/tokens/tokens/theme.css`. Geist assets come from `ds-bundle/fonts`.
Custom workflow components adapt these tokens; they are not installed registry
components. The original canvas remains at `/canvas`. Upstream is unchanged.
Private-system-derived assets are not published without owner review.

## Working Flow

- `/`: exploration list, conversation, map, comparison, decisions, saved material.
- A sample creates a separate, explicitly labeled exploration with three options.
- Shortlist up to four responses, choose one, and record a rationale. Decisions
  retain snapshots of the brief, source text, model identity, and alternatives.
- Markdown export is the portable outcome. Sessions and saved material use the
  existing IndexedDB databases; briefs and decisions use versioned localStorage.
  Data is local to this browser and origin, not cloud-synced.
- The embedded map supports selection, rearrangement and continuation. Advanced
  radial, timeline, learning and clip interactions remain in `/canvas`.
- Chat uses the existing server-side OpenRouter route with GPT-4o. With no key,
  responses are explicitly labeled mock, including after reload. The visual
  preview is launched with an empty key; automated checks never call a provider.

## Verification

`corepack pnpm@10.24.0 greenland:check` runs unit tests, lint and production build.
With a dev server running, `WORKSPACE_BASE_URL=http://127.0.0.1:3038 node
scripts/workspace-check.mjs` checks the workflow in an isolated Chrome context,
captures desktop/laptop/mobile states, and writes an artifact manifest.
The legacy `?greenland=...` fixture route is preserved.

## Offshoot Prototype

The Offshoots view runs two opt-in text studies from a selected node, then one
review of their actual outputs. The worker model is `openai/gpt-4o-mini` and the
reviewer is `openai/gpt-4o`. Each worker is capped at 400 output tokens and the
review at 500. An in-memory token bucket permits a burst of four runs per
forwarded IP, then refills one run every 15 minutes.
Selecting a branch automatically starts a run only while Explore alongside is
enabled. Results are stored locally with their source node and can be reopened
or continued as an unsent prompt. Runs are not recursive; image generation and
background processing after closing the browser are not implemented. Without an
OpenRouter key the route returns a clear error rather than fabricated findings.
