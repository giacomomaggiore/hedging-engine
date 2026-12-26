# Implementation plan: option hedging replay

**Status:** Planning; no replay engine or production models exist. Updated 2026-12-26.

This is the execution plan for the requirements in [README.MD](./README.MD), the data findings in [data-ledger-verification.md](./docs/data-ledger-verification.md), and the definitions in [GLOSSARY.md](./GLOSSARY.md). The README governs product and financial requirements; this plan orders the work and records dependencies. Update the verification report as evidence changes rather than treating a checked task as permanent proof for new data versions.

## 1. Scope and current state

- Build a public, educational historical replay of one synthetic short European call or put, hedged with stock and cash. It is not a quoted-option backtest, brokerage account, recommendation, or margin simulator.
- The final target remains **SPY, TSLA, VT, MSFT, AAPL, AMZN and NVDA**, all eight strategies, both premium models, and the control domain in Section 4. Start source reconciliation and prototype work with SPY and MSFT where useful, but do not treat two-asset coverage as final release or reduce the target without owner approval. Gate A remains a seven-asset prerequisite under the current handoff.
- The current app is a static Next.js/MDX methods page. `/` currently re-exports `/docs`; neither a replay engine nor a ledger exists. The documented accounting examples are arithmetic checks, not implementation tests.
- Seven local `adjusted_price` research snapshots are present but are not verified split-only closes. Cboe aggregate volume days agree with the 4,089 common snapshot dates from 2010-06-29 to 2026-09-30; this does not prove ticker-level prices or closing times. The first verified common replay date is still unknown.
- Yahoo returned HTTP 429 twice, most recently at 20:27 UTC on 2026-12-26. Respect the rate limit. The owner confirmed permission for automated Yahoo price/corporate-action collection and publication for all seven tickers; record applicable terms for other sources and derivatives.
- SPY and MSFT issuer event candidates and a Fed EFFR rate snapshot exist only under Git-ignored `data/research-local/`. They are not approved browser data or reproducible dependencies. Some SPY capital-gain fields are blank; the SPY 2006-06-16 event has suspect chronology. Microsoft has two legitimate source rows sharing an ex-date. EFFR includes revisions without full point-in-time metadata.

### Boundaries

- Keep the app self-contained: no runtime/build dependency on the sibling research repository, private session files or absolute paths. It may be inspected as research input.
- Use static Next.js export, TypeScript/React browser replay, and offline Python for data preparation, reference calculations, calibration and training. No always-on backend, live trading, accounts or user-triggered training.
- While Gate A is open, generic UI, settings validation, non-dividend-dependent payoff logic, and clearly labeled synthetic fixtures may be developed. Do **not** implement the dividend-dependent ledger, pricers or simulator, train production policies, or portray fixture data as historical output.
- Availability is per contract, data version and strategy. Never fill missing prices, infer missing payment dates as known, silently clamp model inputs, substitute a model, or present partial strategy output as a terminal result.

## 2. Gates and dependencies

| Gate | Prerequisites to close | What follows |
|---|---|---|
| **A — data, dividends, clocks** | Verify all seven assets' required prices, sessions, splits and distributions; historical rate availability and quote basis; event/clock conventions; rights; and independent arithmetic examples. Record owner decisions and remaining blocked windows. | Implement the dependent reference ledger, pricers and simulator. Arithmetic examples can be checked before a ledger exists; automated ledger parity is a later acceptance requirement, not a prerequisite that makes the gate impossible to close. |
| **B — policy feasibility** | After A, use the agreed ledger to demonstrate stable conditional policies across the advertised asset, contract, premium and rebalance domains, with recorded held-out evidence. Freeze release cost/spread assumptions before production training. | Produce validated model artifacts and supported-domain manifests. If evidence fails, bring findings to the owner; do not silently restrict the promised domain. |
| **C — scientific/browser parity** | Reference ledger/pricers, browser implementations, exported models, independent Heston reference and shared fixtures agree to measured tolerances. | Connect historical results to the workspace and accept them as numerical output. |
| **Release** | All gates, seven-asset coverage, eight methods, reproducible standalone build, rights, accessibility, layout and performance evidence pass. | Publish verified assets and app. A public methods guide can remain available independently. |

**Parallel work:** Phase 0 and generic UI scaffolding in Phase 7 can run while Phase 1 investigates data. Everything that consumes real dividends, rates or trained artifacts waits for its respective gate. A partial internal milestone is not a public release claim.

## 3. Phase 0 — establish the baseline

**Dependencies:** none. **Output:** reproducible current baseline and a concise implementation branch/worktree state.

- [ ] Read the README, this plan, verification report, asset inventory and relevant research sources. Preserve existing uncommitted edits; never depend on the research notebook at runtime.
- [ ] Before writing Next.js code, read the relevant installed `node_modules/next/dist/docs/` guide and honor the project's agent-upgrade guidance.
- [ ] Run `npm run typecheck`, `node --test tests/docs-navigation.test.mjs`, and `npm run build`; record any existing failure without attributing it to later changes. The current package has no general `test` script yet.
- [ ] Choose a small existing-ecosystem TypeScript/browser test setup and pinned offline Python dependencies when implementation actually requires them; add scripts and lockfiles then, not speculatively. Keep the npm lockfile and static export.
- [ ] Preserve the current `/docs` article, navigation, direct links and KaTeX rendering. Do not delete or replace user-written documentation when introducing the workspace.

**Done when:** baseline commands and environment are recorded; no dependent finance or production training is started.

## 4. Shared contract and fixed decisions

Implement and test these requirements, not merely the UI labels:

| Item | Required behavior |
|---|---|
| Contract | One short European call or put, per one option share-equivalent; $K=mS_0$, $0.80\leq m\leq1.20$; $N=5\ldots63$ trading intervals require $N+1$ observed prices. |
| Dates | Resolve closures to the next verified session and show the mapping; require a complete expiry window and verified data. Limit the latest start by asset and maturity. |
| Controls | Premium family BS/Heston; rebalance every 1, 2 or 5 sessions; band 0-0.30 shares in 0.01 steps; fixed holding -1 to +1 shares in 0.05 steps. Strike UI step 0.01 is recommended. |
| Rate and costs | Historical last-available reference for positive cash; reference plus annual borrowing spread for negative cash. Feasibility starts at **5 bp one-way** and **100 bp annual spread**; both are provisional, common and read-only in replay. Freeze release values before production training. |
| Dividend forecast | At each decision use distributions paid in the preceding 365 calendar days, excluding the decision date, divided by current spot. Hold the resulting continuous yield fixed to expiry for that valuation and when differentiating delta. A missing lookback is not zero. |
| Volatility | Use 21 causal dividend-inclusive log returns on a consistent split basis, annualized by 252; freeze BS volatility at inception and update Heston's estimated variance at observed closes. |
| Clocks | Variance uses trading sessions; carry/funding uses calendar time and ACT/365F. For an ACT/360 add-on quote $q$ in percent, use the approved one-day-equivalent continuous rate $365\log(1+q/(100\cdot360))$. Do not treat a quote's effective date as its availability time. |
| Ledger | Start every method with the same premium and zero stock; include entry, interval funding, actual entitlements/payments, costs and liquidation. Signed unpaid receivables/payables are valued at face value at expiry, separate from spendable cash. |
| Strategy eligibility | Select the newest validated asset artifact with cutoff strictly before inception; check supported states at every decision. Preserve a valid prefix on failure, identify date/input and mark the terminal result unavailable. |

Reference prices are model assumptions, not unique no-arbitrage prices under asymmetric funding and costs. Same-close observation/fill is idealized. Preserve these caveats in UI and docs.

## 5. Phase 1 — resolve Gate A for all seven assets

**Dependencies:** none; can run in parallel with Phase 0 and generic UI work. **Output:** versioned data/convention evidence, not a claim of replay readiness until all acceptance checks pass.

### 5.1 Acquire and reconcile prices and events

- [ ] When Yahoo permits access again, obtain permitted historical split-only `Close` observations for each asset from its first verified observation, covering the candidate replay period and model calibration. Alternatively obtain owner-authorized exports or an approved source; do not bypass rate limits.
- [ ] Save raw snapshots separately from canonical data. Record retrieval time, provider/symbol, fields, currency, source terms, hash and whether each field is as-traded, split-only or total-return adjusted. Preserve revision/vintage information where available.
- [ ] Reconcile dates against exchange calendars, special closures and early closes, not just agreement between symbols. Validate unique/increasing sessions, positive finite prices, ticker identity, exchange and currency. Mark missing provider observations instead of forward-filling.
- [ ] Obtain and reconcile actual split events, ex-dates, payment dates and distribution amounts, including ETF capital gains. Verify the 365-day paid-distribution lookback and payments after the last price date where contracts need them. Independently verify no-dividend histories rather than treating missing records as zero.
- [ ] Reconcile share basis across price, strike, holdings, option unit and cash distributions; establish how a future split factor is merely a unit change, not a forward-looking feature. Check TSLA 2020/2022, AAPL 2014/2020, AMZN 2022 and NVDA 2021/2024 against issuer/exchange sources.
- [ ] Resolve the SPY 2006-06-16 chronology and blank gain fields. Preserve both MSFT distributions on 2004-11-15; do not use ex-date as the only event key. Reconcile AAPL ex-dates and unadjusted amounts, VT distributions, and TSLA/AMZN non-payer evidence.
- [ ] Derive the first **verified** common session; do not promote the 2010-06-29 candidate by assumption. Identify full expiry and warm-up windows for each asset, plus any periods that must remain blocked.

### 5.2 Verify reference rates and event timing

- [ ] Validate full EFFR observations, units, date coverage and applicable source terms, including any pre-2009 data needed for asset-specific calibration/training and a previously available rate at each supported start. Cross-check Fed and exchange calendars separately, including holidays and exceptional closures.
- [ ] Reconstruct original publication/revision vintages or establish a defensible, verified conservative availability rule for every supported period, including before the March 2016 methodology change. In particular, do not apply the final value of a revised observation before it was available. The local snapshot has eight revision-flagged rows inside the candidate common window.
- [ ] Confirm ACT/360 quote conventions for the current EFFR series, validate the approved one-day conversion and negative-rate domain, and record source-to-engine units. Separate quote availability from the quote's effective date.
- [ ] Specify actual session closes and early closes, timezone/DST treatment, rate publication times, and the fixed local time for a non-session payment date. Define deterministic ordering for coincident entitlement, payment, rate, trade and expiry events; split accrual when cash sign changes.
- [ ] Independently calculate signed example accounts covering long/short entitlement, payment after expiry, split-unit invariance and rate conversion; document assumptions and expected values. These are pre-implementation acceptance examples, not automated ledger verification.

**Gate A exit:** all seven assets and relevant prehistory/payment windows have traceable evidence; approved conventions are complete enough to implement without inventing assumptions; missing inputs block only explicitly identified windows. Owner approval is recorded for any convention or approximation not already approved. Update [data-ledger-verification.md](./docs/data-ledger-verification.md) and [metadata.json](./metadata.json); do not mark unverified prices or rights as verified.

## 6. Phase 2 — data contracts and preparation

**Dependencies:** schemas and non-financial validators may be drafted before A; canonical financial transformations and replay-ready export require A. **Output:** reproducible, schema-validated data snapshots and manifests.

- [ ] Define versioned raw, canonical and browser-ready schemas for assets, exchange sessions, split-only closes, splits, signed distributions, reference-rate vintages, calibrations and dataset manifests. Include stable IDs, source hashes, units, timestamps, timezone, basis, coverage, availability and verification status.
- [ ] Implement offline ingestion and canonicalization from the app root, with app-owned pinned dependencies. Preserve source records and conversion provenance; validate duplicates, non-finite values, chronology, source conflicts and ambiguous share basis. Do not silently coerce an empty capital-gain field to zero.
- [ ] Define explicit event identities: multiple events can share an ex-date and each entitlement must retain its own payment date. Reject or block unverified payment dates, missing necessary lookback, unavailable rates and incomplete expiry windows with actionable diagnostics.
- [ ] Export only approved, versioned browser assets and the metadata needed to reproduce them. Verify that Git-ignored research files are neither bundled nor required. Check permitted public redistribution, including derived artifacts, per source.
- [ ] Provide preparation commands and focused tests for schema validity, date gaps, splits, units, revision/availability timing and each asset's calendar. Compare derived values with independently checked source cases.

**Done when:** a fresh checkout plus permitted input sources can reproduce the same canonical hashes and an invalid input cannot produce a success-shaped replay dataset.

## 7. Phase 3 — reference accounting and financial primitives

**Dependencies:** Gate A and the relevant Phase 2 contracts. **Output:** independently checked Python reference ledger and shared deterministic fixtures.

- [ ] Define contract/settings/result types and explicit units. Distinguish pre-trade/post-trade holdings, stock, cash, each receivable/payable, funding, transaction cost, expiry liquidation, payoff, post-settlement cash and terminal error. Keep dollars separate from display normalization.
- [ ] Implement a single sequential reference ledger per strategy state: carry holdings; process cash flows and funding in approved event order; observe the close; trade only on eligible dates; record state. At entry all accounts receive the identical selected premium. At expiry process the final interval, liquidate with costs and settle without an extra hedge decision.
- [ ] Record entitlement from the carried holding before the ex-date open; short holdings create payables. Settle each entitlement only on its verified payment date; an unpaid item earns no cash interest and remains separate after expiry. Trades follow $B^+=B^- - S\Delta h-cS|\Delta h|$.
- [ ] Implement common payoff, cost, turnover, cash/funding and 21-return estimator primitives. Count entry and liquidation in turnover/costs; do not subtract costs twice. Verify payoff signs, BS-volatility inception freeze and causal state updates.
- [ ] Build independent fixtures for positive/negative cash and sign changes, weekends/early closes, dividend ex/payment separation, payment beyond expiry, short liabilities, multiple same-day distributions, no stock/no cost, split transformations and arbitrary rescaling. Include the worked examples in the verification report as fixtures, not as the only source of truth.
- [ ] Add perturbation tests: changing all later prices, dividends or rates must not change earlier available state or decisions. Verify event-order edge cases and fail explicitly when necessary observations are missing.

**Done when:** independent fixture calculations reconcile with the reference account and all failures identify the offending data/event. No browser parity is implied yet.

## 8. Phase 4 — pricing and baseline strategies

**Dependencies:** Gate A and Phase 3. **Output:** independently validated reference premiums and five non-learned strategies.

- [ ] Implement one common inception premium using the selected BS or Heston family; reuse the exact premium for every enabled strategy. Forecast carry using only the available decision-time reference rate and approved trailing yield, not realized future rates/dividends.
- [ ] Implement BS call/put prices and deltas using integrated carry and session-based variance time. Test closed forms, put-call parity for the same continuous-yield model, zero-volatility and expiry limits, put sign, and the ATM expiry kink without inventing a unique derivative.
- [ ] Fit Heston parameters per asset from its first verified observation through a cutoff before inception. Record seeds, bounds, moments, objective weights, residuals and stability checks. Use fitted physical variance parameters for pricing as a labeled assumption, not an option-implied calibration.
- [ ] Derive the mixed calendar/session clock for the chosen Heston simulation and pricing method. Select quadrature or a grid only after speed and independent price/delta validation. Test constant-variance limits, common-shock spot bumps, difficult states and refinement; account for independent-reference noise and bias.
- [ ] Implement no hedge, fixed holding, BS delta, banded BS and Heston price delta through the same ledger. The band trades only when the absolute difference is strictly greater than its threshold; equality retains holdings. Do not silently constrain neural or signature holdings to call-like ranges.
- [ ] Validate entry, schedules, no-trade equality, puts, financing, dividends, terminal liquidation and identical common premium. Confirm hiding a strategy cannot alter any calculation.

**Done when:** all five baselines reconcile with the reference ledger and independently validated pricing on their documented domains; unavailable inputs produce explicit reasons.

## 9. Phase 5 — Gate B feasibility and model artifacts

**Dependencies:** Gate A, reference ledger, calibrated simulation and baseline premium. **Output:** evidence whether all required learned methods support the promised domain.

- [ ] Declare feature contracts before training: option type, strike, absolute remaining sessions, elapsed time, current normalized spot, causal variance, dividend/rate state, eligible schedule, common premium and each policy's own cash, previous holding and outstanding entitlement where relevant. Include interactions needed to make the chosen representation useful; no future unknown returns, rates or announcements.
- [ ] Generate matched independent simulated train/validation/test sets for every target asset, both option types, both premium families, 5-63 sessions, 80%-120% strikes and every offered rebalance interval. Include estimator warm-up and synthetic dividend/payment events based only on information available by each artifact cutoff.
- [ ] Fit and validate the conditional neural policy and numerically optimized signature policy through the realistic sequential ledger, with the same frozen production cost and spread used in replay. Log seeds, optimizer, validation selection, stability and out-of-domain behavior.
- [ ] Fit a separate frictionless ridge signature benchmark with symmetric funding and discounted **cum-dividend** gains. Use terminal-MSE-weighted regression, a stable least-squares/SVD solve, and features independent of fitted holdings/cash; account for receivables that outlive a holding or contract. Replay the fitted policy through the common realistic ledger.
- [ ] Check calls/puts, shortest/longest maturities, extreme strikes, near-expiry and intermediate state-domain corners; quantify unstable positions, convergence, seed sensitivity, independent test metrics, artifact sizes and browser inference speed. Do not silently clip positions or select models on the displayed historical outcome.
- [ ] Decide and record cutoff cadence from measured training cost. Export only artifacts with cutoff before inception, ordered features/formulas/units, standardization, bounds, model weights/coefficients, seeds, calibration identity, conventions, friction settings, dtype, hashes and Python/browser parity fixtures.

**Gate B exit:** both conditional methods and ridge have honest, stable, independently tested coverage for the declared full domain. If not, report the specific failure and request an owner decision rather than shipping fabricated curves or an indefinitely narrowed release.

## 10. Phase 6 — browser engine and Gate C

**Dependencies:** validated reference outputs from Phases 3-5. **Output:** a tested browser computation service, not yet a claim of full release.

- [ ] Port the canonical ledger, pricing and strategy state to TypeScript with one authoritative implementation; do not duplicate accounting in charts. Use Float64/JavaScript numbers for ledger and pricing; permit Float32 model math only after measured parity.
- [ ] Implement causal prefix signature updates, neural feature ordering and model inference according to manifests. Validate each state against the artifact domain without silent clamping. Keep strategy accounts and histories separate.
- [ ] Run expensive replay work in a Web Worker. Validate input and data/model versions; version requests, discard stale responses, cancel or supersede obsolete work, and surface errors. Cache datasets and causal estimators by data/convention version.
- [ ] Compare Python and browser shared fixtures for event order, ledger state, features, inference and terminal values. Check Heston against an independent high-accuracy reference across the supported grid and corners.
- [ ] Begin with the README's **proposed, not already achieved** tolerances: normalized deterministic ledger parity $10^{-9}$; model holdings $10^{-5}$ absolute and terminal error $10^{-6}S_0$; Heston price error $10^{-4}S_0$ and delta error $10^{-3}$ absolute. Measure difficult states and justify any change to tolerances with reference error analysis.

**Gate C exit:** recorded independent-reference and Python/TypeScript parity results meet justified tolerances throughout the accepted domain; unsupported scenarios fail explicitly.

## 11. Phase 7 — replay workspace, documentation and export

**Dependencies:** generic layout and non-financial controls may precede A; real result integration requires C. **Output:** the requested replay with no fabricated results.

- [ ] Replace the temporary `/` docs re-export with one replay workspace; retain `/docs` direct-load behavior, article, navigation and KaTeX. Do not add an experiment bench or multi-contract ranking.
- [ ] Build asset/date, option, strike, tenor, premium, rebalance, band and fixed-holding controls; display read-only reference inputs, cost, spread, premium family and common premium. Show explicit validity, missing-data and unsupported-strategy reasons.
- [ ] Stack price/strike, stepwise stock holdings, and stock-plus-cash-plus-receivables portfolio value charts. Use the same x-domain, cursor and plot margins, but separate y-scales. Show initial entry and expiry liquidation without rewriting the final held interval; distinguish pre-settlement hedge value, option payoff, terminal error, post-settlement cash and unpaid receivables.
- [ ] Implement play/pause/restart/scrub and keyboard support with one stored time index. Changes to contract inputs recompute the full replay atomically; visibility toggles and scrubbing must not change financial results. Indicate loading and errors honestly.
- [ ] Show all eight named strategies and per-path signed terminal error, turnover and costs; never call one path's absolute error RMSE or claim a general winner. Allow strategy selection, keyboard/focus highlighting and non-color-only line identification.
- [ ] Use the approved light visual direction and palette; preserve accessible contrast, focus and reduced-motion behavior. Contextual help works on hover and focus, supports click/tap and Escape, and does not hide required controls.
- [ ] If straightforward, export settings/manifest JSON and ledger CSV with versions, resolved dates, raw and normalized units, all assumptions, strategy states, funding/costs and settlement values. Validate any optional shared URL against a versioned schema.
- [ ] Update [content.mdx](./src/app/docs/content.mdx) and README descriptions to match verified behavior and limitations, including dividend forecast versus realized cash flows, physical-to-pricing Heston assumption, costs and post-expiry receivables.

## 12. Phase 8 — acceptance and release evidence

**Dependencies:** Gates A-C and Phase 7. **Output:** verifiable release evidence for all seven assets.

- [ ] Run focused TypeScript and Python unit/parity tests, all existing documentation tests, `npm run typecheck` and `npm run build`. Add and document test commands as tooling is introduced; do not assume nonexistent scripts already exist.
- [ ] Browser-test the static export at 1440 x 900 and 1920 x 1080 at normal zoom: no document-level scrolling or clipped controls/result rows. At narrow mobile and 200% zoom all content must remain reachable via normal scrolling.
- [ ] Measure shared chart plot margins and cursor alignment within one CSS pixel; confirm three vertically stacked charts, synchronized scrubbing and expiry/table/ledger reconciliation. Test keyboard, focus, contrast, reduced motion and direct `/docs/` reload/anchors.
- [ ] Test stale worker responses, errors, insufficient history, missing pricing/model artifacts, out-of-domain intermediate states, both option types and all schedules. A method failure must not alter other valid strategies; a missing common premium must not trigger an undisclosed family switch.
- [ ] Measure on a named ordinary laptop/browser after warm-up: cursor/visibility target within 100 ms; full eight-strategy, 63-session replay target p95 at or below one second after debounce. These are proposed targets, not measured facts; document methodology and failures. Measure cold load and artifact sizes rather than inventing a budget.
- [ ] Publish reproducible preparation, calibration, training, model-export, fixture, test and static-build commands with versions, seeds, hashes, data rights, model cutoffs, achieved numerical errors and known limitations. Ensure a standalone checkout has no private or sibling runtime/build dependencies.
- [ ] Verify all seven assets, all eight strategies, both option/premium types and the complete accepted control domain. Publish only validated, licensed assets; report any blocked windows and request approval for a scope change if full release evidence cannot be met.

## 13. Open items to resolve, not implicit defaults

1. Yahoo rate limiting and acquisition of full split-only price histories; corporate-action completeness and exact share basis for each asset.
2. Original EFFR release/revision timing, historical Fed holiday behavior, confirmation of current quote basis, early closes, non-session payment time and exact intraday accrual ordering.
3. Source-specific and derivative publication rights beyond the owner's confirmed Yahoo permission.
4. Feasibility and coverage of conditional policies, artifact cadence, cost/spread release values, Heston numerical method, and measured tolerances/performance. These are research outcomes, not guaranteed results.

If any open item prevents a phase from passing its exit criteria, keep it blocked and record the evidence; do not alter the product's seven-asset/eight-strategy release promise without the owner.
