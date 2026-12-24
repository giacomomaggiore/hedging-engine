# Hedging engine

Use [README.MD](./README.MD) for requirements and [GLOSSARY.md](./GLOSSARY.md) for domain terms. This folder is the standalone app root; the owner will initialize Git. The sibling [hedging research](../financial-analyses/08_HEDGING) is a reference, not a build or runtime dependency.

- Use Next.js static export. Run the replay in the browser and train models offline.
- Keep the design minimal. Use the personal site and NW pages as visual references only.
- Use short comments for non-obvious logic and plain language in the UI and docs. Link to reliable external references where useful.
- Resolve Gate A before implementing dividend-dependent finance code or training production models.
- The intended host is `hedging.giacomomaggiore.com`. Do not deploy without approval.
