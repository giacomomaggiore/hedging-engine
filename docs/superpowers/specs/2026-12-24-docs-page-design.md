# Docs page design

## Intent

Make `/docs` a readable, manually editable guide to the option pricing models and hedging strategies. Remove the interactive band demo, sidebar contents, and local-preview label.

## Audience and goals

Finance students who understand basic option terminology. Explain intuition and mathematics in straightforward language, and link references within the explanatory prose. Support both inline and display LaTeX.

## Non-goals

No interactive dashboards or widgets, market data, hedge engine, public deployment, or new material beyond the requested pricing and strategy chapters.

## Approaches

- Keep content in `page.tsx`: minimal setup, but math-heavy prose is less convenient to edit.
- Move the article to MDX: more readable and directly editable as documentation; requires configuring MDX and math rendering.

Use MDX because manual prose and formula editing are important. Keep `/docs` statically exportable.

## Page structure and style

- Chapters: Pricing Models (Black–Scholes, Heston); Hedging Strategies (one section for each of the eight specified strategies).
- Each section explains intuition, formula, and relevant assumptions. Put external references in sentences where they support an explanation.
- Follow the local visual conventions of `nw` and `giacomo-maggiore-com`: white background, black and neutral text, Arial/Helvetica-style body typography, readable article width, and understated underlined links. Keep color accents for charts, not documentation decoration.
- Render both `$inline math$` and `$$display math$$` with KaTeX.

## Manual editing

Write copy and LaTeX in the MDX article. The TypeScript route handles metadata and presentation. Preview locally with `npm run dev` at `/docs/`; validate with the static build.

## Open implementation details

Choose the simplest compatible Next.js MDX integration and preserve static export. Add only the required MDX and math dependencies. Preserve accessible headings, keyboard focus, and readable horizontal scrolling for long display equations.
