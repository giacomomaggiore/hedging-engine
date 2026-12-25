# Option hedging webapp: standalone implementation handoff

- **Date:** 2026-12-23.
- **Owner:** Giacomo Maggiore.
- **Audience:** a new implementation agent working from this app folder with no conversation history.
- **Status:** requirements and implementation design, not an implemented or validated app. The dividend convention requires investigation and owner approval before dependent financial code or model training is implemented.

## 1. Read this first

Build an educational, interactive historical replay of **a seller hedging one synthetic European call or put with stock and cash**. The audience is finance students familiar with Greeks and probability. This is not portfolio insurance, an option recommendation engine, a broker simulator, or a historical quoted-option P&L backtest.

The user chooses an instrument from the [asset inventory](./metadata.json), a historical start date, strike, maturity and trading/model parameters. Eight stock-and-cash strategies run on the same contract and historical path. Three vertically stacked, synchronized charts show price, stock holdings and hedge portfolio value. The replay fits within a desktop viewport without page scrolling. A separate `/docs` route explains the mathematics, implementation and limitations.

This folder is the standalone app root. The owner will initialize its Git repository. The sibling research repository is a development reference only: the app must not depend at runtime or build time on its notebooks, absolute filesystem paths, sibling projects or private session files. See the [glossary](./GLOSSARY.md) for the accounting terms used here.

Do not implement by executing the notebook in a web request. Do not label mock curves or stale notebook outputs as freshly calculated results. Do not silently substitute a different strategy when an artifact is missing.

### 1.1 Decisions explicitly agreed with the owner

| Area | Agreed requirement |
|---|---|
| Subject | Option-liability hedging, not protection of an investment portfolio |
| Audience | Finance students comfortable with Greeks and probability |
| Main page | One historical replay workspace; remove the experiment-bench tab and all multi-contract evaluation UI |
| Charts | Underlying price plus strike; stock holdings; stock-and-cash hedge portfolio value, vertically stacked |
| Alignment | Shared time domain/cursor and identical horizontal plot margins; separate vertical scales |
| Layout | No page scrolling at 1440 x 900 or larger at normal browser zoom; smaller screens may scroll |
| Explanations | Compact contextual help on the replay; full mathematics and theory on `/docs`, which may scroll |
| Instruments | Target universe: SPY, TSLA, VT, MSFT, AAPL, AMZN and NVDA. No European listings for now. Listing a ticker in the [asset inventory](./metadata.json) does not mean it is replay-ready. |
| Contracts | European calls and puts; strike 80%-120% of initial spot; maturity 5-63 trading sessions |
| History | Show prices from the first verified common session across the seven assets. A strategy becomes available only when its warm-up, model and ledger requirements are met. |
| Strategies | All eight methods in Section 5; arbitrary supported strike and maturity must work, not just ATM 21-session calls |
| Starting premium | User chooses Black-Scholes or Heston; the resulting premium is common to every strategy |
| Black-Scholes volatility | Editable |
| Heston parameters | Asset-specific, fitted from that asset's first verified observation through a recorded cutoff before the selected replay starts; frozen in the artifact and read-only in the app |
| Heston variance state | Causal historical estimate, read-only; not latent variance and not option-implied variance |
| Training | Offline conditional model training; browser inference; no user-triggered training |
| Funding | Historical USD overnight reference for positive cash; reference plus adjustable borrowing spread for negative cash |
| Dividends | Evaluate causal continuous-yield pricing with separate realized dividend accounting first; compare it with discrete-dividend pricing. If needed payment dates cannot be verified, block affected replays unless the owner approves an approximation. Approve the convention before implementation. |
| Market data | Use permitted local Yahoo Finance `Close` data as the price source candidate. Verify coverage and share basis; do not bundle or publish Yahoo data. |
| Shorting | Fractional long/short holdings allowed; no stock-borrow fees, collateral restrictions or margin calls |
| Architecture | Next.js static export with TypeScript and React; browser replay and inference; offline Python preparation/training; no paid API or always-on backend |
| Language | English only initially |
| Interaction | Play, pause, scrub; individually selectable strategies; replay/settings export if straightforward |
| Usage | Local-only app. No public deployment, accounts, live trading or brokerage integration. |

Choices marked **recommended** below are engineering/design proposals, not additional statements made by the owner. Domain bounds, numerical tolerances and performance targets must be recorded and validated, not represented as measurements already achieved.

### 1.2 Non-goals

- No experiment bench, leaderboard across historical contracts, historical parameter optimizer, or user training interface.
- No American exercise, early assignment, multi-leg option book, option-market calibration or live quotes.
- No broker-specific margin, forced liquidation, stock lending, tax or regulatory model.
- No claim of a unique arbitrage-free price under asymmetric funding, or of a universally optimal hedge.
- No unsupported claim that a neural network, signatures or Heston is superior.
- No redesign or publication of the existing personal website. The sibling website is outside this task.

## 2. Existing research: what to inspect and what not to assume

Read these sources before implementation:

1. [Project brief](../financial-analyses/08_HEDGING/08_README.MD).
2. [Current research notebook](../financial-analyses/08_HEDGING/08_main.ipynb), especially the named functions below.
3. [Method and foundations](../financial-analyses/08_HEDGING/08_METHOD.md).
4. [Project log](../financial-analyses/08_HEDGING/NOTES/LOG.md), especially the final 2026-12-23 production-budget reproduction.
5. [Earlier audit](../financial-analyses/08_HEDGING/OUTPUT/08_AUDIT_AND_RESULTS.md), recognizing that its opening warning says the Tesla neural comparison is superseded.
6. [Focused hedging tests](../financial-analyses/tests/test_hedging.py).
7. [Shared data loader](../financial-analyses/helpers/data.py) and [research metadata](../financial-analyses/data/metadata.csv).

### 2.1 Useful source functions

| Notebook function | Reusable idea | Important restriction |
|---|---|---|
| `moments`, `calibration_targets`, `calibrate` | Pre-holdout physical Heston moment calibration | Fixed mean reversion, weak identification and seed sensitivity; not an implied calibration |
| `simulate_contracts` | Full-truncation variance simulation and causal estimator warm-up | Fixed 21-session ATM contract, zero cash rate, no dividends or frictions |
| `terminal_factors`, `call_delta` | Independent risk-neutral futures and pathwise call delta | Existing interface assumes zero rates/dividends; not a general pricing service |
| `initial_premiums` | One common premium for all strategies | Existing code assumes normalized ATM call |
| `terminal_error`, `error_metrics` | Sign convention and normalization | Simple gains identity holds only for its zero-rate, zero-cost setup |
| `state_features`, `train_neural`, `neural_holdings` | Shared state policy, checkpoint selection and inference | Existing three inputs omit contract type, strike, premium/funding and previous holdings |
| `signature_features`, `signature_fit`, `signature_holdings` | Causal prefix signatures and ridge fitting | Existing ridge objective is frictionless and uses a fixed contract |
| `historical_windows`, `evaluate` | Causal input alignment and paired strategy evaluation | Existing non-overlapping 21-session windows do not provide arbitrary-date app behavior |

The source notebook currently compares daily hedges of an ATM European call over 21 sessions using zero rates and no transaction costs. Its variance estimate uses 21 prior daily log returns and 252 sessions/year. The two learned methods receive estimated, not latent, variance. Signatures encode path history; the neural policy receives current state. These are different information representations, not an isolated architecture experiment.

The notebook uses 2,048 training, 512 validation and 256 simulated test paths; signature depths 1 and 2; ridge penalties from $10^{-8}$ to $10^{-2}$; neural widths 16 and 32; and 5,000 steps per neural candidate. Risk-neutral pricing uses 512 paths for training premiums, 8,000 for evaluation premiums, and 4,000 per delta, with four pricing substeps/session. These are **historical settings, not accuracy guarantees or recommended budgets for the wider app domain**.

The 2026-12-23 log records a full-budget reproduction of the existing exports. That verifies the configured notebook, not flexible contracts, dividends, borrowing spreads, numerical convergence, input provenance or browser inference. The notebook prints model fingerprints; do not assume deployable trained checkpoint files exist.

Historical inputs verified against the original handoff and copied to `data/research-local/` for local research only. This directory is Git-ignored and must not be served by the app. Source paths below are relative to the sibling research repository:

| Input | Coverage | SHA-256 |
|---|---|---|
| SPY adjusted closes (`data/SPY.CSV`) | 1993-01-29 to 2026-09-30 | `6c9d6023ae0aa176a55527882fec5b52e5992f095afc4dd4c4a2e7ca0a6e6029` |
| TSLA snapshot adjusted closes (`data/07_survivorship_bias/snapshot_prices/TSLA.CSV`) | 2010-06-29 to 2026-10-30 | `8cf57b3a545b7932ed917255478386a5ea3c530f0c9b5a3f2a3c6735a13ca38e` |

The copies match the original hashes and contain 8,475 SPY rows and 4,111 TSLA rows. Both have only `date,adjusted_price`, strictly increasing dates and positive finite prices. These checks do not prove session coverage or adjustment semantics. SPY's provider and dividend treatment remain unverified. TSLA is a normalized constituent-snapshot series labeled Yahoo, with identity, currency and adjustment treatment not independently verified. Neither file is approved for the dividend-aware ledger or public redistribution.

The source replay and early-2020 cases have already been inspected. Describe historical app comparisons as exploratory even when their model artifacts predate the selected replay. Do not infer statistical superiority from a single replay.

### 2.2 Relationship to the visual prototype

A throwaway local prototype demonstrated SPY/TSLA selection, dates, strike, tenor, constant BS volatility, costs, frequency, band width and synchronized scrubbing. It computed only elementary BS/fixed/no-hedge examples using adjusted-price proxies. It was not a validated research implementation.

The owner approved the direction but explicitly requested these changes: remove the experiment bench; stack all three charts; eliminate desktop page scrolling; move long explanations into accessible contextual help and `/docs`. Do not depend on the prototype's temporary server, session key, source files or browser calculations. Reconstruct the approved experience from this specification.

## 3. Research and implementation gates

### 3.1 Gate A: dividends, corporate actions and clocks

Before implementing the dependent ledger/pricers/simulators or training production policies, investigate free data availability and present the owner with a short recommendation covering:

1. A verified source for prices, cash dividend amounts, ex-dates, payment dates and split events, including publication/availability timing and redistribution terms.
2. A coherent share-unit convention: how prices, strike, holdings, dividends and option units remain consistent across splits.
3. A causal model for future dividends used by BS, Heston and training, distinguishing forecast inputs from realized dividend cash flows.
4. How volatility time, calendar-time funding, trading holidays and dividend timing are reconciled.
5. What happens when dividend payment dates or point-in-time schedules cannot be verified.

Evaluate continuous-yield pricing first, and compare it with discrete-dividend pricing before recommending a convention. These are not equivalent:

- **Continuous-yield pricing with realized discrete dividend accounting:** relatively simple, but the yield estimate must use only information available at the decision date; disclose model/ledger mismatch.
- **Discrete-dividend pricing and training:** more faithful to a specified schedule, but requires a defensible forecast/announcement history and appropriate pricing/delta methods. Do not use future realized payouts as if known earlier.

Historical replay dividends may be credited when they actually occur, because outcomes are realized sequentially. A strategy must not know an unannounced future amount. The simulator and pricing model need their own causal dividend assumptions.

A file containing retrospectively reported dividends does not establish when those dividends were announced. If a payment date needed for replay cannot be verified, block the affected replay by default. Crediting cash on the ex-date is an approximation that requires separate owner approval.

Gate A is intentionally unresolved at the owner's request. Build generic UI scaffolding if useful, but do not invent missing research assumptions merely to complete the app.

#### Data findings (2026-12-24)

- **SPY distributions:** The [State Street historical distributions workbook](https://www.ssga.com/us/en/intermediary/resources/documents/etf-dividend-distributions) contains 137 SPY rows, all with an ex-date, payable date and dividend amount. The 31 ex-dates from January 2019 through the end of the SPY price snapshot have payment delays of up to 47 calendar days. For example, the September 18, 2026 entitlement has an October 30 payment date, after the price snapshot ends. The workbook does not establish when amounts became public; redistribution permission was not verified.
- **Daily closes and splits:** [Yahoo Finance's SPY history](https://finance.yahoo.com/quote/SPY/history/) distinguishes split-only `Close` from dividend-adjusted `Adj Close`. Use `Close` for permitted local access; local use does not authorize automated collection. Verify full session coverage and reconcile the share basis against issuer or exchange corporate-action records. The adjusted-price research files first overlap on 2010-06-29; this is a candidate start, not a verified replay start. TSLA's event history and lack of cash dividends over the extended replay window still need independent verification.
- **Funding:** The [New York Fed's EFFR CSV endpoint](https://markets.newyorkfed.org/api/rates/unsecured/effr/search.csv?startDate=2020-01-02&endDate=2020-01-08&type=rate) returned percentage quotes and effective dates, not publication timestamps. The [publication policy](https://www.newyorkfed.org/markets/reference-rates/additional-information-about-reference-rates#effr_obfr_details_on_publication_and_revisions) specifies next Fed business day around 9 a.m. Eastern, with possible same-day revisions. The EFFR methodology changed in March 2016; verify historical coverage and release timing before using the earlier regime. Use original releases if available; otherwise justify a conservative availability rule for revised values before using them. The [New York Fed terms](https://www.newyorkfed.org/privacy/termsofuse) allow sharing subject to conditions, including a reference-rate notice and disclaimer.
- **Proposed convention, not approved:** For continuous-yield pricing, start by testing the last 365 calendar days of SPY cash distributions paid strictly before the decision date, divided by the current split-only close. This avoids needing announcement timestamps for the forecast. For the ledger, record the entitlement on the ex-date and move it to spendable cash on the verified payment date. Discrete-dividend pricing could model quarterly timing more closely but still needs a point-in-time announcement history or a separately validated forecast. Keep trading-session variance time separate from calendar-time funding. Close the gate only after verifying prices and events, deciding how to value unpaid entitlements at expiry and converting published rate quotes under an approved clock convention.

### 3.2 Gate B: conditional policy feasibility

Before promising the full control domain, run an offline feasibility spike for both option types and each target asset, 5-63-session maturities and 80%-120% strikes with the agreed ledger. Establish:

- Exact policy inputs, supported parameter/state ranges and all output units.
- How inception premium family, historical funding, borrowing spread, costs, rebalance interval, dividend assumptions and previous holdings enter training/inference.
- Training/validation/test split, optimization stability, artifact size and inference speed.
- Coverage at corners of the advertised domain and near expiry; evidence against extreme or unstable positions.

If the full agreed scope cannot be supported reliably, bring evidence to the owner. Do not quietly ship only the old 21-session ATM models, disable half the controls indefinitely, or fabricate learned-method outputs.

### 3.3 Gate C: scientific and browser parity

Validate Python reference calculations, exported policies and TypeScript accounting against shared fixtures before accepting interactive results. Validate the selected Heston browser pricer/grid independently across the supported domain. Resolve pricing noise/interpolation artifacts before attributing small hedge differences to algorithms.

## 4. Financial contract and common ledger

### 4.1 Contract, units and dates

One unit of a **short European option** is issued at $t_0$ and cash-settled after the close at $t_N$. The seller receives $p$ and owes

$$
H_{\mathrm{call}}=(S_N-K)^+,
\qquad
H_{\mathrm{put}}=(K-S_N)^+.
$$

Here $S_n$ and $K$ must use the same documented share basis. The contract is synthetic; it is not a claim that a listed option existed with that date, strike, premium or settlement convention. Ignore exchange contract multipliers in the base UI: report per one option share-equivalent.

- Choose start dates from verified sessions. A calendar date on a closure maps to the next available trading session, with the mapping displayed; never silently move the date.
- Expiry is exactly $N$ subsequent return intervals, requiring $N+1$ prices. $N$ is an integer from 5 to 63, not calendar days.
- Set $K=mS_0$, with $m$ from 0.80 to 1.20. Keep $K$ fixed in the contract's consistent share basis.
- Show price history from the first verified common session. A contract needs a complete expiry window and verified ledger inputs. A strategy that lacks the required warm-up or a validated model with a cutoff before inception is unavailable for that contract; show the reason without hiding the price history or other valid comparisons.
- Limit valid latest start dates dynamically by asset and maturity. Never shorten a contract or forward-fill missing prices to force it to fit.
- A fractional hedge holding $h_n$ is held after the decision at $t_n$ and before the next interval. A short call usually has positive stock hedge holdings; a short put usually has negative holdings. These are hedger positions, not the liability's signed Greek.

Normalize display values by $S_0$ only after computing a consistent ledger. Recommended display: price/portfolio value per 100 initial spot; terminal error and costs as percent of initial spot; holdings in shares per option share-equivalent; turnover as a multiple of initial spot. Offer raw USD values in contextual detail/export, not as an extra persistent chart.

### 4.2 Timing and information set

The recommended daily sequence is:

1. Carry the previous stock holding and cash balance through the interval.
2. Accrue funding over actual calendar time and process dividend entitlements/payments under the approved convention.
3. Observe the current verified close and current available state/rate information.
4. If this is an eligible rebalance date, calculate target holdings and trade at that close using the stated execution convention.
5. Record holdings, cash, receivables, costs and portfolio value.

This same-close observation/fill convention is causal with respect to future returns but is still an idealized execution assumption. Explain it. Do not imply that a student could submit a trade after observing the official close and obtain that exact price.

At inception, all strategies start with exactly $p$ of capital and zero stock holdings. Entry trades and their costs are funded from that same capital. At expiry, process final interval cash flows, liquidate stock, charge liquidation costs and settle the option. There is no fresh capital injection.

No future historical price, rate realization or unannounced dividend may enter a decision. The app may reveal the entire path visually for exploration, but that does not change the strategy's filtration.

### 4.3 Funding and trades

Let $B_n^-$ be cash immediately before a trade and $B_n^+$ cash after it. A trade from $h_n^-$ to $h_n$ at price $S_n$ with proportional one-way cost $c$ gives

$$
\Delta h_n=h_n-h_n^-,\qquad
\mathrm{TC}_n=cS_n|\Delta h_n|,\qquad
B_n^+=B_n^- - S_n\Delta h_n-\mathrm{TC}_n.
$$

The owner selected historical overnight reference funding, not a zero-rate or selectable constant-rate production mode. Use the last **published and available** reference observation for each accrual segment, with explicit weekend/holiday handling. An observation labeled with today's date may not yet have been published at today's close. Store publication/availability metadata or apply a verified conservative lag.

For a continuously compounded reference rate $r^L(u)$ and nonnegative borrowing spread $b$, cash evolves between events as

$$
B(t+\Delta)=
\begin{cases}
B(t)\exp\left(\int_t^{t+\Delta}r^L(u)\,du\right),&B(t)\geq 0,\\
B(t)\exp\left(\int_t^{t+\Delta}[r^L(u)+b]\,du\right),&B(t)<0.
\end{cases}
$$

Accrue separately across cash-flow events if the cash sign changes. Use actual elapsed calendar days and a declared day-count convention, recommended ACT/365F for the internal engine. Convert the source rate's quotation convention correctly; do not assume a percent-quoted money-market rate is already a continuous decimal rate.

Recommended source candidate: the publicly accessible historical effective federal funds reference via FRED/Federal Reserve. Verify actual units, publication lag, coverage and redistribution before use. This is a modeled funding proxy, not an executable deposit or borrowing offer. Under the recommended last-available convention, the accrual rate changes as a new reference becomes available; do not retrospectively replace an earlier accrual with a rate published later. A decision-time price forecasts future rates using available information only. Use this same declared availability convention in replay, training and reference fixtures.

Borrowing spread applies to negative cash, not to short-stock notional. Positive cash, including short-sale proceeds, earns the reference rate in this idealized account. Stock-borrow fees, segregated collateral, margin requirements and margin calls are explicitly excluded. Negative cash and extreme holdings must remain visible; do not hide financing behind a normalized portfolio line.

### 4.4 Dividends and splits

If shares earn a dividend $D$ ex-dividend at a given event, the entitlement is determined by the holding carried into that event, not the hedge selected after observing the ex-dividend close. Signed holdings imply signed dividends: a short stock position owes the corresponding dividend.

Where ex-date and payment date differ, distinguish the receivable/payable $A_n$ from spendable cash. A recommended ledger records entitlement on ex-date and transfers it to cash on payment date:

$$
A\leftarrow A+h_{\mathrm{entitled}}D
\quad\text{on ex-date},\qquad
B\leftarrow B+h_{\mathrm{entitled}}D,\quad
A\leftarrow A-h_{\mathrm{entitled}}D
\quad\text{on payment date}.
$$

Do not earn cash-account interest on an unpaid receivable unless that convention is explicitly modeled. Portfolio value before option settlement is $V_n=B_n+h_nS_n+A_n$. If $A_N\neq0$ at expiry, specify its valuation and financing/settlement treatment; do not silently treat future cash as already paid. This is part of Gate A.

Do not combine dividend-adjusted total-return prices with separate dividend credits. That double-counts distributions. Do not interpret a split as an investment return. Either implement actual split events and corresponding changes to stock/option units, or use a demonstrably consistent split-only price/dividend basis. A normalization using a future split factor must be only a change of units, never a forward signal; prove scale invariance with fixtures containing TSLA splits.

### 4.5 Error, turnover and reporting

Terminal hedging error is the signed difference between the hedge portfolio value after stock liquidation and its costs, but before option settlement, and the option payoff. Under the approved receivable valuation convention,

$$
E_N=V_N-H,\qquad e_N=E_N/S_0.
$$

Positive error means surplus; negative means shortfall. It is not the seller's entire option-market strategy return, nor a return on required margin.

$$
\mathrm{Turnover}=\frac{1}{S_0}\sum_{n\in\mathcal T}S_n|\Delta h_n|,
\qquad
\mathrm{CostFraction}=\frac{1}{S_0}\sum_{n\in\mathcal T}\mathrm{TC}_n.
$$

Include both entry and final liquidation in $\mathcal T$. This intentionally differs from the source notebook's turnover, which excludes final liquidation. Show cumulative lending income and borrowing expense in detail/export. Do not subtract costs twice: the ledger already pays them.

For one selected path, show terminal signed error, shortfall $\max(-e_N,0)$, turnover and total costs. Do not label a single contract's absolute error as empirical RMSE or claim a distribution/statistical ranking. Offline validation may compute

$$
\mathrm{RMSE}=\sqrt{M^{-1}\sum_{i=1}^{M}e_i^2}
$$

across independent test paths, together with mean error, median absolute error, mean/worst shortfall, turnover and uncertainty. These are validation artifacts, not a revived experiment-bench page.

## 5. Required strategies

Every enabled strategy receives the same contract, premium, observable path, trading opportunities, cash/dividend ledger and transaction-cost rate. Hold strategy-specific state separately. Visibility toggles must not change another strategy's result.

| Method | Rule and required explanation |
|---|---|
| No hedge | $h=0$ throughout; premium earns the same lending reference; option payoff remains owed |
| Fixed stock holding | A constant user-set holding after entry, with documented split handling; recommended initial holding +0.5 for calls and -0.5 for puts |
| Black-Scholes delta | Recompute price delta from current spot, fixed strike, remaining time, editable BS volatility and approved rate/dividend assumptions |
| BS delta with no-trade band | On eligible dates, trade to BS delta only if $\lvert\Delta^{BS}-h^-\rvert>\varepsilon$; otherwise retain holdings; equality means no trade |
| Heston price delta | Partial derivative of the reference Heston model value with respect to spot holding the variance input and other state fixed |
| Conditional neural hedge | Offline-trained state policy conditional on the supported contract, premium and financial controls; evaluated sequentially with its own cash/holding state |
| Conditional signature hedge | Signature-feature policy numerically optimized under the agreed funding/cost ledger; includes the necessary contract and account-state information |
| Frictionless ridge signature benchmark | Separately trained in a declared linear, frictionless funding setting, then replayed through the common realistic ledger; not called funding- or cost-optimal |

Recommended controls: a common eligible rebalance interval, the fixed-stock value and the no-trade band. The no-hedge rule remains zero; the fixed-stock rule does not repeatedly trade without an economic reason. Splits may require a unit adjustment, not discretionary turnover.

Neither the neural nor signature holdings are constrained to $[0,1]$ merely because a call delta often lies there. Short puts require negative stock hedges. If output constraints are needed, apply them explicitly in training and evaluation, document them and seek approval where they change the comparison. Never silently clip unstable models into apparently safe curves.

### 5.1 Black-Scholes foundations

Under the standard continuous-time model with constant annual rate $r$, dividend yield $q$, volatility $\sigma$ and remaining years $\tau$,

$$
dS=(r-q)S\,dt+\sigma S\,dW^{\mathbb Q},
$$

$$
d_1=\frac{\log(S/K)+(r-q+\sigma^2/2)\tau}{\sigma\sqrt\tau},
\qquad d_2=d_1-\sigma\sqrt\tau.
$$

$$
C=Se^{-q\tau}\Phi(d_1)-Ke^{-r\tau}\Phi(d_2),\qquad
P=Ke^{-r\tau}\Phi(-d_2)-Se^{-q\tau}\Phi(-d_1),
$$

$$
\Delta_C=e^{-q\tau}\Phi(d_1),\qquad
\Delta_P=e^{-q\tau}[\Phi(d_1)-1].
$$

The short option's stock hedge holds $\partial\Pi/\partial S$, not $-\partial\Pi/\partial S$. The derivative itself is normally negative for a put. Explain the liability/hedging sign distinction without calling a put's hedge numerically positive.

Handle expiry and deterministic limits separately; do not divide by zero or invent a unique derivative at the ATM expiry kink. There is no new hedge trade at expiry before liquidation. Use the exact payoff for settlement.

If volatility is annualized in 252-session units while rates/dividend yields accrue in calendar years, do not insert the same $\tau$ blindly everywhere. With deterministic integrated carry $R=\int r\,dt$, $Q=\int q\,dt$ and total log-variance $w$, the corresponding continuous-yield formula is

$$
d_1=\frac{\log(S/K)+R-Q+w/2}{\sqrt w},\qquad
d_2=d_1-\sqrt w,\qquad
C=Se^{-Q}\Phi(d_1)-Ke^{-R}\Phi(d_2).
$$

For a business-time constant volatility, $w=\sigma^2N_{\mathrm{remaining}}/252$ is one possible explicit clock convention. Funding still uses actual calendar time. Establish the same convention in pricing, training and Heston simulation at Gate A. A discrete-dividend model requires an appropriate alternative, not substituting a dividend dollar amount for $q$.

The BS volatility slider is a model assumption, not observed implied volatility. Recommended behavior: it is constant for the selected contract as a pricing/BS-hedge input. Changing it affects the common premium when BS pricing is selected and the BS rules in either pricing mode. It need not affect other hedges unless it changes their shared premium or declared policy inputs. Make this dependency clear.

### 5.2 Heston foundations and calibration

Under a standard physical specification,

$$
\frac{dS_t}{S_t}=(\mu-q)dt+\sqrt{v_t}\,dW_t^S,\qquad
dv_t=\kappa(\theta-v_t)dt+\xi\sqrt{v_t}\,dW_t^v,\qquad
d\langle W^S,W^v\rangle_t=\rho\,dt.
$$

Under the pricing measure replace the stock drift by the chosen reference-rate/dividend convention and specify the variance parameters under $\mathbb Q$. Physical return history does **not** identify option-implied variance risk premia.

Recommended continuation of the pilot: use each asset's fitted physical variance parameters as its pricing variance parameters, explicitly labeled a modeling assumption. This changes the old Tesla replay, whose pricing parameters remained SPY-based. Do not promise parity with old Tesla results after making this change. Use asset-specific calibration with a recorded cutoff strictly before inception; this is not calibration to option quotes.

The existing calibration fixes $\kappa=2$ per year and fits $\mu,\theta,\xi,\rho$ to four daily-return moments with multiple starts. Reuse as an investigated starting point, not as proof of identification. Record seed, starts, parameter bounds, objective weighting, fit residuals and stability checks. Investigate estimates at bounds or material seed sensitivity before freezing artifacts.

The causal variance estimator starts from the notebook's 21-return convention:

$$
R_t=\log(S_t/S_{t-1}),\quad
\widehat v_t=\frac{252}{20}\sum_{j=0}^{20}(R_{t-j}-\overline R_t)^2.
$$

Gate A must decide whether these estimator returns are ex-dividend price returns or a consistent dividend-inclusive wealth return. Ex-dividend drops can affect volatility estimates. Use the same definition in physical calibration, simulated warm-up and replay; explicitly document any difference from the original adjusted-close estimates. The estimator is available only after observing the decision close and never uses $R_{t+1}$.

The Heston premium is a reference risk-neutral expectation,

$$
\Pi_t=\mathbb E^{\mathbb Q}\left[e^{-\int_t^T r(u)du}H(S_T)\mid\mathcal F_t^{\mathrm{model}}\right],
\qquad \Delta_t^{H}=\partial\Pi_t/\partial S_t.
$$

For multiplicative spot dynamics, continuous proportional dividends, spot-independent variance dynamics and a valid pathwise derivative,

$$
\widehat\Delta_C=e^{-R}\frac1M\sum_j\mathbf1_{\{S_T^{(j)}>K\}}\frac{S_T^{(j)}}S,
\qquad
\widehat\Delta_P=-e^{-R}\frac1M\sum_j\mathbf1_{\{S_T^{(j)}<K\}}\frac{S_T^{(j)}}S.
$$

Do not carry this multiplier derivative over to a fixed-cash-dividend simulator without deriving the appropriate tangent process. Spot bumps with common random numbers provide an independent check where regularity holds.

Heston can also be priced using established characteristic-function quadrature for the appropriate dividend/clock model. There is no requirement to run nested Monte Carlo in the browser. Prefer an independently validated fast method or an explicitly validated interpolation artifact. Poor interpolation of prices or deltas can create fake strategy differences.

Price delta holds variance fixed. It is generally not the continuous-time minimum-variance stock hedge when price and variance shocks correlate. In the fully observed continuous Heston setting that local hedge is

$$
h=C_S+\frac{\rho\xi}{S}C_v.
$$

This formula is explanatory context, **not a ninth required strategy** or the solution to daily terminal-MSE hedging with estimated variance and asymmetric funding.

### 5.3 Premium convention and consequences

For every selected replay:

1. Estimate the initial state causally.
2. Compute one BS or Heston reference premium from the selected family and approved pricing inputs.
3. Give that exact premium to all eight strategies.
4. Use the same rate/dividend forecasting convention across reference prices; borrowing spread affects the account, not a hidden strategy-specific entry premium.

Reference pricing uses a declared base-rate convention, recommended the available inception reference held flat for future discount/carry calculations, rather than future realized historical rates. Re-estimated decision-time prices similarly use information available at that decision. Gate A must finalize this with dividend and clock choices.

Because lending/borrowing are asymmetric and trading costs exist, BS/Heston prices are **reference model premiums**, not guaranteed replication costs or unique arbitrage-free prices in the displayed account. A common premium ensures equal initial funding, not that pricing uncertainty is irrelevant. Premium changes can alter MSE-optimal learned policies and strategy rankings.

### 5.4 Conditional neural policy

Use a sequential policy such as

$$
h_n=f_\vartheta(x_n),\qquad
\min_\vartheta\frac1M\sum_i\left(\frac{V_N^{(i)}-H^{(i)}}{S_0^{(i)}}\right)^2.
$$

The ledger calculating $V_N$ includes the agreed dividends, rates, borrowing spread, trades and costs. Optimizing a frictionless gains formula and subtracting costs afterward is not cost-aware training.

Required information to consider in the feature contract:

- Current $S_n/S_0$, $K/S_0$, option type, remaining sessions and elapsed contract time.
- Causal variance state, observable dividend-model state and current available reference rate.
- Cost rate, borrowing spread and eligible rebalance schedule.
- Previous **own-strategy** holdings, normalized cash and any receivable/payable state relevant to financing.
- Inception premium or another sufficient representation of initial capital, and premium-family/BS-volatility inputs if they convey needed information.

The exact minimal sufficient input design belongs to Gate B. Include future calendar dates/known schedules where the chosen clock/dividend model requires them, but not future unknown returns or rate realizations. Time normalized only by a variable tenor is insufficient to identify absolute remaining variance time; retain absolute tenor/remaining sessions.

Train on both calls and puts or ship separately identified models. Likewise, asset-specific or combined policies are permissible only with declared calibration conditioning. Retraining is required for this wider problem. Existing 353/1,217-parameter pilot networks and fingerprints are references, not accepted production artifacts.

### 5.5 Signature policies and frictionless ridge

For an observable path $X$ augmented with time, truncated signatures contain iterated integrals:

$$
\operatorname{Sig}^{(m)}(X)_{0,t}
=\left(1,\int_0^t dX_u,\int_{0<u<v<t}dX_u\otimes dX_v,\ldots\right).
$$

For a piecewise-linear increment $\Delta X$, the segment's level-$k$ tensor is $(\Delta X)^{\otimes k}/k!$. Update prefix signatures using Chen's identity. At decision $n$, include only segments ending at or before $n$. Do not calculate a full-path signature and slice it to manufacture causality.

The notebook uses time, normalized spot and scaled variance as channels; depth 2 contains 3 first-level and 9 ordered second-level components, with current variance added separately. Training-only standardization and an explicit constant holding are important. Do not assume that these fixed feature choices are sufficient for flexible strikes, maturities and account state.

**Numerically optimized conditional signature policy:** derive holdings from causal signature features plus explicit contract/account context. Recommended starting form is an interpretable linear-in-parameters rule on a declared augmented feature map, optimized through the sequential realistic ledger. Contract interactions must be represented, not merely named. Funding sign switches and absolute transaction costs make the terminal objective nonlinear/piecewise smooth in the coefficients even if the policy is linear in its features. Record the optimizer, penalty and selection process. If a more nonlinear policy is necessary, explain the departure rather than still calling it ridge regression.

**Frictionless ridge benchmark:** retain a separately labeled linear baseline in a market with one symmetric cash numeraire, no costs, and the declared dividend process. With numeraire $D_t=\exp(\int_0^t r(u)du)$, use discounted **cum-dividend trading gains**, not just discounted ex-dividend price changes. Let $\Delta G_{n+1}$ denote the gain of one held share, including dividends/receivables under the approved timing convention, expressed in numeraire units. Then

$$
A_i=\frac1{S_0^{(i)}}\sum_n\phi_n^{(i)}\Delta G_{n+1}^{(i)},\quad
y_i=\frac{H_i/D_T-p_i}{S_0^{(i)}},\quad
\widehat a=\arg\min_a\left[\frac1M\|Aa-y\|^2+\lambda\|La\|^2\right].
$$

Here $L$ leaves the constant holding unpenalized. This displayed objective fits **discounted** normalized error. If the benchmark is intended to minimize the same undiscounted terminal-normalized MSE as the other learned policies, multiply each regression row and target by its $D_T$ before fitting: $A_i^*=D_T^{(i)}A_i$, $y_i^*=D_T^{(i)}y_i$. With varying rates or maturities these weights need not be constant. Record which objective is used; recommended default is the terminal-MSE-weighted version. Use stable augmented least squares/SVD, not an explicit matrix inverse. If modeling delayed dividend settlement, derive $\Delta G$ to handle an entitlement that may outlive the holding or contract correctly; do not pretend a receivable is an immediately paid dividend. A simpler training convention is possible only if the mismatch is explicitly declared.

Condition ridge features on contract descriptors and any relevant reference-state variables, while preserving linearity in fitted coefficients. Select depth/penalty on simulated validation data, not historical app outcomes. Replay this frozen benchmark under the same realistic ledger as the other strategies, explicitly stating that its training objective excludes the funding spread and trading costs.

## 6. Offline training and validation design

### 6.1 Chronology and matching

- Fit each asset from its first verified observation through a recorded cutoff strictly before the selected replay starts. Use only information available by that cutoff for calibration, empirical initialization pools, standardization, training design and model selection. Disclose source revisions and adjustments.
- Train offline and freeze each artifact at its cutoff. A replay may use an eligible artifact and causal inputs observed during the contract, but that contract's outcomes may not fit or tune the artifact. Do not run training in response to changing the start date.
- Generate independent simulated training, validation and test paths with recorded seeds. Sharing test futures with premium or delta simulations is prohibited.
- Give learned methods matched physical paths, contract draws, initial capitals, available information and ledger assumptions wherever comparing their performance. Different feature maps/penalties remain differences and must be disclosed.
- Include sufficient pre-contract simulated history to initialize the same causal estimator used in history. Do not give latent variance to a method replayed with estimated variance.
- Train across both premium families and every advertised trading/funding control, or explicitly prove why an omitted control need not condition that policy.
- Future simulated rates/dividends may affect simulated outcomes, but policies see only their then-available state. A flat-rate or continuous-yield simulator is an assumption and may differ from historical replay.

Known historical outcomes may expose a coverage failure, but repeated adaptation to them makes development exploratory. Record every such adaptation and do not relabel the same history as independent validation. Do not choose a universe or erase a supported control because a strategy looks worse on it.

### 6.2 Parameter-domain proposal

Only strike and maturity bounds below are owner-fixed. Other entries are recommended initial bounds requiring feasibility/domain validation before release:

| Input | Owner-fixed or proposed supported range |
|---|---|
| Option | Call or put, European |
| Strike / initial spot | 0.80-1.20; recommended UI step 0.01 |
| Maturity | 5-63 sessions, integer |
| Replay dates | From the first verified common session, subject to complete expiry and valid ledger inputs; strategy availability also depends on warm-up and model cutoff |
| BS volatility | Proposed 5%-150% annualized; percentage display, decimal engine input |
| Proportional cost | Proposed 0-30 bp per dollar traded, one-way |
| Borrowing spread | Proposed 0-1,000 bp annually above the reference; not stock borrow |
| Eligible rebalancing | Proposed every 1, 2 or 5 sessions, always entry and expiry liquidation |
| No-trade band | Proposed 0-0.30 shares, step 0.01, affecting banded BS only |
| Fixed holding | Proposed -1 to +1 shares, step 0.05; strategy-specific, not a global cap |
| Reference rate | Historical, read-only; define/validate rate domain in each artifact |
| Variance/dividend/account states | Derived causally; explicitly bound/validate per artifact, not guessed from the old SPY training range |

The global user-control domain and each model's supported state domain are different. An accepted strike/tenor does not guarantee that an extreme intermediate historical state is in distribution. Check each inference step. Never clamp inputs to training bounds silently.

A release artifact should support the declared first-release asset/date/control domain. Until it does, show a specific unavailable/unsupported reason for the affected method and leave other valid comparisons intact. If the agreed full scope remains infeasible, seek a scope change rather than calling the release complete.

Changing rebalance frequency changes learned account paths and policy opportunities, not just the chart's sampling density. Train for that schedule or demonstrate a justified conditional design. At an ineligible date carry holdings, but still accrue funding, process dividends and update observable state/signatures.

### 6.3 Model artifact manifest

Each exported policy needs a versioned machine-readable manifest containing:

- Method ID/version, asset/calibration identity, option types, training cutoff and data hashes.
- Ledger, clock, pricing and dividend-convention versions.
- Ordered feature names, formulas, units, shapes and standardization parameters.
- Contract/control/state bounds and explicit out-of-domain behavior.
- Network architecture/activation/weights or signature channel ordering/depth/feature interactions/coefficients.
- Training distribution, seeds, validation-selected checkpoint/penalty and independent test diagnostics.
- Premium convention/conditioning and cash/holding/receivable state semantics.
- Numerical dtype, artifact checksum, exporter version and Python/browser parity fixtures.

An array of weights without the exact feature contract is not a deployable model. Simple networks may be exported as small numeric arrays; an ONNX/browser runtime is optional, not required. Do not add a heavyweight inference dependency without a measured need.

## 7. Interface and interaction specification

### 7.1 Layout

Recommended structure at 1440 x 900:

```text
Header: Hedge lab | Historical replay | Docs | context/help
------------------------------------------------------------------
Controls, ~260 px       | Price and strike          | aligned y-axis
                       |---------------------------| plot margins
Asset, call/put, date   | Holdings by strategy      |
Strike, tenor          |---------------------------|
Premium family, BS vol | Hedge portfolio value     |
                       |---------------------------|
Trading + funding      | Play / pause / shared timeline / date
Strategy toggles       | Compact terminal outcomes (8 strategies)
------------------------------------------------------------------
Compact model/data status; expandable details through popovers
```

All three charts share the same chart-body width, left/right gutters, x-domain, time mapping and synchronized cursor. Their y-axis **positions** align, not their numeric ranges. Use separate units and labels. Do not place holdings and portfolio value side by side.

Use a viewport-height grid/flex layout with shrinkable chart rows and explicit minimum sizes. Do not achieve no-scroll by hiding overflow on inaccessible controls, clipping table rows, removing focus outlines or shrinking text beyond readability. Budget room for browser viewport changes and translated numerical labels, even though language is English only.

At smaller widths/heights, stack controls and charts and permit normal page scrolling. At increased text size/browser zoom, prioritize access over the desktop no-scroll rule. `/docs` always permits normal scrolling.

Keep the restrained blue/teal/plum financial-laboratory visual direction of the prototype, but use a distinct accessible color for each selected strategy. Differentiate lines with labels/dash patterns as well as color. Eight curves can overlap: strategy visibility controls and hover/focus highlighting are essential. Recommended default visibility: BS delta, Heston delta, neural and optimized signature; all eight remain individually selectable and present in the compact result table. This default is a design recommendation, not a restricted method set.

### 7.2 Persistent information versus contextual information

Keep visible:

- Essential contract/trading controls and current asset/date.
- Three charts, playback control, shared cursor date and selected-step readout.
- Common inception premium and premium-family label.
- A compact table with all strategy names, signed terminal error, turnover and costs.
- A short status: synthetic European option on historical data; not quoted-option P&L.

Move formulas, parameter explanations, units, full funding breakdown, calibration values, provenance and limitations into contextual popovers and `/docs`. The owner requested hover-based help; implement it on **hover and keyboard focus**, with click/tap toggling and Escape dismissal. Do not put necessary controls behind hover-only targets or rely on the HTML `title` attribute for essential disclosure.

Advanced trading/funding controls can use a compact accessible popover/tab panel within the same workspace. Model assumptions must remain discoverable, with read-only Heston values and estimator definition accessible near the pricing controls. No experiment-bench tab or placeholder.

### 7.3 Chart semantics

**Price chart:** historical share price in the approved basis, horizontal strike and optional event markers for dividends/splits. Default normalization: initial spot = 100. Distinguish trading sessions from calendar gaps in tooltip/export. Recommended x-axis: session index with actual date labels, shared across all charts.

**Holdings chart:** own strategy holdings through each interval, using a step function. Show negative put hedges naturally. Mark initial entry and final liquidation as distinct events; liquidation at expiry does not retrospectively change the final held interval to zero.

**Portfolio-value chart:** stock plus cash plus valued receivables if applicable, before option settlement, including modeled financing and costs. Label it exactly as portfolio value, not P&L or hedging error. At expiry show the option payoff and the pre-settlement post-liquidation hedge value, with their gap labeled terminal error. Keep the post-settlement cash balance in the result table/detail rather than disguising it as another portfolio-price observation.

Do not mark an option at intrinsic value before expiry to manufacture an interim error curve. Interim model-marked hedging error is not in the agreed three-chart scope.

### 7.4 Playback and recomputation

- Play, pause, restart and scrub, including keyboard operation and reduced-motion behavior.
- A single time index drives every chart, hover readout and account-state detail.
- Scrubbing only reveals stored computed states; it never retrains, changes inputs or reuses a later state to compute an earlier decision.
- Changing contract/model/trading settings cancels stale work, recomputes the complete replay and updates all views atomically.
- Rapid input changes must not let an older worker response overwrite the current scenario. Use request/version IDs.
- Visibility toggles change presentation, not financial results; pause/resume must not change the ledger.
- During loading, indicate work honestly and prevent stale results from appearing to match new controls. Surface failures with an actionable reason.
- Do not label the best error on one selected path as the best strategy generally. Do not selectively conceal surplus errors: both signs count in squared error.

### 7.5 Export

If straightforward, provide one settings/manifest JSON and a ledger CSV for the current replay. Include resolved start/expiry dates, input/model versions, assumptions, every control, normalized/raw units and per-strategy state/cost/funding/terminal values. URL sharing is optional; if added, validate a versioned settings schema and resolve the same data/model versions rather than silently using newer snapshots.

## 8. `/docs`: required content

The documentation is written in [content.mdx](./src/app/docs/content.mdx); [page.tsx](./src/app/docs/page.tsx) supplies the route metadata and article styling. Until the replay workspace is built, the same documentation appears at `/` and `/docs/`. Edit the MDX prose and formulas directly: `$...$` renders inline math, `$$...$$` renders a centered equation, and standard Markdown links add references inside the explanation. Run `npm ci` and `npm run dev`, then open `http://localhost:3000/` or `http://localhost:3000/docs/` to preview. Run `npm run build` to verify the static export. The docs explain the methods; replay data and financial implementations are tracked separately in this specification.

[vercel.json](./vercel.json) sets the Vercel output directory to `out`, the directory generated by the static export. Commit and push this file before redeploying from Git; a redeploy of an older commit will not include it.

The page follows the agreed two-chapter outline:

1. **Pricing models:** Black–Scholes and Heston.
2. **Hedging strategies:** no hedge, fixed stock holding, Black–Scholes delta, Black–Scholes delta with a no-trade band, Heston price delta, conditional neural hedge, conditional signature hedge, and the frictionless ridge signature benchmark.

Use plain language, intuition and formulas for each. Use KaTeX for inline `$...$` and display `$$...$$` math. Place external references within the relevant explanation. The docs are a reading page, not an interactive dashboard. Keep model, account and data claims consistent with the validated engine as it is implemented; distinguish proposed methods from verified functionality. Do not copy copyrighted exposition or reproduce inaccessible papers.

## 9. Data preparation and provenance

### 9.1 Separation from the shared research data contract

The sibling research repository requires ordinary market time series to have exactly `date,adjusted_price`. Rich corporate-action tables do not fit that contract. Do not change the sibling data or shared loaders to support this app.

In this app, define purpose-specific schemas for raw source material, canonical market events and browser-ready snapshots. Preserve the raw-to-canonical derivation, validation reports and source hashes. Do not make another project's notebook or output a dependency.

### 9.2 Required canonical concepts

Use schema-validated typed data with at least:

- **Asset:** stable ID, provider symbol, name, USD currency, exchange/calendar, share basis and snapshot version.
- **Session price:** date, closing price, units/basis and source. Flag unavailable sessions rather than filling them silently.
- **Split:** effective timestamp/date, ratio and explicit basis transformation.
- **Dividend:** ex-date, amount/basis, payment date where verified, announcement/availability information where used for forecasts, source and verification status.
- **Reference rate:** accrual observation/effective date, publication/available timestamp, quoted value, units, source day-count/compounding and converted engine rate.
- **Calibration:** asset, cutoff, physical/pricing assumptions, parameters, units, fit diagnostics and hashes.
- **Snapshot manifest:** retrieval timestamps, provider URLs/identifiers, field meanings, return/adjustment treatment, source terms/redistribution status, transformations, coverage, limitations and hashes.

Do not use the generic label `adjusted_price` for a level whose adjustment semantics are still unknown. A split-only price, total-return level, raw close, option premium and interest rate are different data types.

Validate positivity/finiteness where applicable, strictly increasing unique session dates, duplicate/event consistency, corporate-action continuity and rate units. Negative reference rates are not inherently invalid. Reject missing values explicitly; distinguish legitimate market closures from a missing provider observation. Do not forward-fill stock prices to make an option maturity possible.

Free sources are candidates, not guaranteed complete or publication-cleared feeds. Verify current availability, source terms and whether derived-data redistribution is permitted before a public release. If rights remain unresolved, keep the dataset local and document the blocker. Do not upload private research data to external services for convenience.

## 10. Recommended implementation architecture

### 10.1 Approaches considered

| Approach | Benefits | Trade-offs / decision |
|---|---|---|
| Precompute every replay | Simple browser | Arbitrary dates, strikes, tenors and funding controls create a combinatorial grid; not sufficient alone |
| Browser replay plus offline trained models/pricing artifacts | Fast interaction, static hosting, reproducible snapshots, no always-on backend | Requires parity tests, supported-domain manifests and worker/caching design; **recommended** |
| Online Python server/training | Maximum runtime flexibility | Waiting time, operations and deployment cost; conflicts with the selected offline-training/static-first direction |

The owner chose offline conditional training and browser inference. Use the second approach unless a documented feasibility blocker requires approval to change it.

### 10.2 Stack and boundaries

Use Next.js static export with TypeScript and React for `/` and `/docs`. Both routes must support direct loads on the static host. Keep replay, pricing and inference browser-side, with expensive work in Web Workers rather than request-time server features. Use Python offline for source ingestion, calibration, training and reference fixtures. Local Markdown/MDX with KaTeX and synchronized charts built with a chart library or SVG remain recommendations.

Choose a package manager once and keep its lockfile in the app repository. Use a small conventional test stack. Pin and test the app's own Python training dependencies, including PyTorch and SciPy if used; do not rely on or change the sibling research repository's shared requirements.

Logical modules, not a requirement to create one file per bullet:

```text
app routes             replay workspace and /docs
domain/settings        validated contract, controls, units and defaults
market/events          sessions, rates, dividends and split transformations
finance/ledger         one authoritative sequential account engine
finance/pricing        BS, Heston, common inception premium and delta
finance/strategies     stateful target-holding policies
models                 artifact schemas, validation and inference
worker                 cancellable scenario computation
charts                 aligned views of one replay result
offline                data preparation, calibration, training and fixtures
public/data + models   approved versioned browser assets
tests                  Python/TypeScript parity and UI acceptance
```

Keep visual state separate from financial state. Do not duplicate the ledger once per strategy or recalculate account values independently inside chart components. Do not parse/execute notebook source at runtime. Use ordinary pure/testable modules, with explicit state where policies require it.

### 10.3 Replay result contract

The result should distinguish:

- Resolved settings and validity/domain diagnostics.
- Dataset, calendar, dividend/clock conventions, premium and model versions.
- $N+1$ observed dates/prices and causal state estimates.
- Per-strategy pre-trade holdings, post-trade holdings, cash, receivables, interval funding, trade amounts and costs.
- Expiry before-liquidation value, after-liquidation pre-option-settlement value, payoff and post-settlement balance.
- Normalized terminal error, shortfall, turnover and cost/funding breakdown.

Use explicit named fields; do not overload the last value of one array to mean both pre-settlement hedge value and post-settlement cash. Use JavaScript numbers/Float64 for pricing and ledger arithmetic. Float32 is acceptable within an exported model only if parity tests validate its effect after conversion back to ledger precision.

### 10.4 Performance

Load datasets/models once and cache derived causal estimators by dataset/convention version. Keep expensive work off the main thread. Slider dragging can debounce expensive recomputation; cursor scrubbing should remain immediate because results are already stored.

Proposed performance acceptance targets, to measure on a declared ordinary laptop/browser after warm-up:

- Cursor/visibility interactions: visually responsive within 100 ms.
- A supported 63-session replay of all eight strategies: target p95 at or below 1 second after debounce.
- A cold-load performance budget must be measured and documented after choosing the model/pricing artifacts; do not invent a download-size claim now.

Do not solve latency by lowering pricing accuracy without disclosure, using stale parameters or silently swapping Heston for BS. If a Heston grid is used, manifest its dimensions, bounds, interpolation and measured price/delta errors; missing/out-of-domain lookups need an explicit validated computation or an honest unavailable state.

## 11. Verification and acceptance

### 11.1 Financial tests

The new agent must supply focused automated tests for:

1. Call/put payoff signs, maturity endpoints, entry, costs and liquidation, including negative stock holdings.
2. Independent ledger reconciliation with positive/negative cash, borrowing spread, weekend funding and cash-sign changes at events.
3. Dividend entitlement from the carried holding, short-stock dividend liability, ex-date/payment-date separation and no double counting with price adjustments.
4. Split/share-unit consistency and invariance under an arbitrary common rescaling of prices, strike, premium, dividends and cash.
5. Deterministic/no-stock/no-cost cases, known closed-form BS values/deltas, put-call parity under the exact approved dividend convention and limiting cases.
6. Heston checks against an independent high-accuracy reference, constant-variance BS limits, common-shock spot bumps and time-step/path-budget or quadrature refinement.
7. Causality: perturbing all later prices/dividends/rates must not change earlier holdings, estimator values or eligible information.
8. No-trade-band equality, entry semantics, rebalance schedule, zero-cost/zero-spread reductions and final liquidation.
9. Python/TypeScript ledger, feature and inference parity, including signature prefix updates and neural feature ordering.
10. Conditional-model corners: calls/puts, 5/63 sessions, 80%/120% strikes, both premium families, every supported asset and every advertised cost/funding/frequency regime.

For rate/dividend parity tests, ensure the claimed analytical identity actually applies: an approximation based on continuous yield need not equal a discrete-dividend formula. Do not weaken a failing test to validate the wrong model.

Recommended initial numerical targets, subject to a reference study: normalized ledger parity to $10^{-9}$ for deterministic Float64 fixtures; exported Float32-policy holdings within $10^{-5}$ absolute and terminal error within $10^{-6}S_0$ against Python; Heston pricing error within $10^{-4}S_0$ and delta error within $10^{-3}$ absolute across the validated grid. Validate tolerances on difficult states, not just ATM examples. If Monte Carlo is the independent reference, account for its confidence interval and discretization bias; reference noise must not be mistaken for browser error or vice versa.

Ridge tests should check the intended objective and stable solve. Optimized policies need independent simulation test metrics, account-state consistency, seed/optimization checks and unsupported-domain detection. There is no requirement that a learned model win: poor honest performance is a legitimate result. A release must not select checkpoints on the historical replay to force a win.

### 11.2 UI tests

- At 1440 x 900 and 1920 x 1080, normal zoom: no document-level horizontal/vertical scrolling; all controls and eight result rows remain accessible, with no hidden clipped content.
- At a narrow mobile viewport and at 200% zoom: all content/controls are reachable with scrolling; no hover-only functionality.
- Chart plot-area x positions and shared cursor coordinates agree within one CSS pixel at matched session indices; differing y-label widths must not shift the plot bodies.
- All three charts are stacked at desktop and mobile widths.
- Expiry payoff marker and terminal table reconcile with the exported ledger, including liquidation costs.
- Keyboard operation, visible focus, readable contrast, non-color-only strategy identification and reduced-motion support.
- Route `/docs` works in a static deployment, including direct navigation/reload and anchors.
- Input errors, insufficient history, missing models, domain failures and unavailable data surface explicitly.
- Rapid settings changes do not render stale worker results; toggles/scrubbing do not change financial outputs.
- No experiment-bench tab, placeholder or multi-contract performance panel remains.

Use browser-level tests/screenshots at the exact declared sizes. A successful build is not proof of the no-scroll or alignment requirements.

### 11.3 Release evidence

Deliver commands that reproduce data preparation (where redistribution permits), calibration, training, model export, fixtures, tests and static build. Record actual versions/seeds/hashes, measured performance, numerical tolerances achieved, supported domains and all remaining limitations.

A handoff is complete only when the app can run from this app root without the original notebook, datasets in private absolute paths or this conversation. Do not treat unresolved dividend policy, missing models or blocked data rights as completed features.

## 12. Implementation order for the new agent

1. Read the source inventory and reconcile this specification with the notebook. Use this folder as the app root; the owner will initialize Git. Do not modify or publish the sibling website or commit or push in the sibling research repository.
2. Resolve Gate A with the owner. Verify free data/provenance/rights and finalize dividend/share-unit/clock/rate conventions before coding their financial consequences.
3. Define the typed data/settings/result contracts and implement a small independent Python reference ledger and fixtures.
4. Implement and verify no hedge, fixed stock, BS delta, banded delta, common premiums and Heston price delta under the agreed conventions.
5. Complete Gate B: train/validate/export conditional neural, optimized signature and frictionless ridge models for the advertised domain. Produce manifests and parity fixtures.
6. Implement the browser engine/worker and satisfy Gate C before connecting attractive charts to unverified outputs.
7. Build the one-screen replay and `/docs`; add export if straightforward, without expanding into the rejected experiment bench.
8. Run numerical, chronological, browser/layout and accessibility tests; document measured results and limitations.
9. Verify the local build and replay. Do not deploy, redistribute the datasets, make superiority claims or silently reduce scope.

The first research decision for the next agent is **the dividend/corporate-action/clock convention**, not chart-library selection. The largest technical risk is **validated conditional policies plus consistent realistic accounting across the full UI domain**, not drawing the three charts.

## 13. Final handoff checklist

- [ ] Owner decisions in Section 1.1 preserved; proposed defaults distinguished from approvals.
- [ ] Dividend/clock/share-unit decision approved and recorded.
- [ ] Data sources, rate availability and redistribution permissions verified.
- [ ] All eight real methods implemented for supported calls/puts, strikes and maturities; no fabricated or mislabeled curves.
- [ ] Every strategy starts with the same selected model premium and uses the same account rules.
- [ ] Offline learned models retrained for the new problem; manifests/domain checks and browser parity supplied.
- [ ] Funding, dividend entitlements, costs and expiry settlement reconcile independently.
- [ ] Three vertically stacked, aligned charts fit the declared desktop viewport.
- [ ] Contextual help is accessible; `/docs` contains the actual implemented theory and caveats.
- [ ] No experiment bench, accounts, live trading or always-on backend.
- [ ] Standalone reproduction/build/test instructions and validated artifacts live in the new repo.
- [ ] Remaining limitations reported honestly; no publication or deployment.
# hedging-engine
