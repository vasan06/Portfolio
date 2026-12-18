# Development and review strategy

1. Create a GitHub issue with a bounded goal, acceptance criteria, and evidence requirements.
2. Branch from the latest approved base using a consecutive `build-N` name. Never push project changes straight into main.
3. Make logical, individually reviewable commits (asset, model source, integration, tests, docs/release notes). Reference the issue number; do not create filler/unrelated commits.
4. Continue the existing world. Every new preview must include the approved preceding portions; no isolated duplicate world or ungrounded/overlapping components.
5. Run automated structural, integrity and build checks; manually review rendering, support, clearances, interaction, color and mobile performance.
6. Update CHANGELOG and docs/HANDOFF with current module paths, interfaces, tests, issues, known restrictions and next steps.
7. Open a PR into main for review when requested. Do not self-approve as an independent reviewer or merge without explicit owner approval.

## Naming
Use lowercase kebab-case directories, numbered portions, descriptive stable file names and versioned build tags in release notes. Preserve the named Blender objects, pivots and interfaces. Keep sources and derived assets distinct. Do not commit Blender backups, temporary renders, dependency folders or redundant embedded preview copies.

No local installations or Codex-heavy rendering without owner approval; use cloud-based development and artifact previews.
