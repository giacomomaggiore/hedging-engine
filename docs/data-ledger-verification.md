# Data and ledger verification

Checked on 2026-12-26 for SPY, TSLA, VT, MSFT, AAPL, AMZN and NVDA. All seven are in scope. This report records research and arithmetic checks, **not a validated replay or a completed Gate A**. The app currently has no financial ledger to test.

## Local research snapshots

The seven files under `data/research-local/` were copied from the sibling research repository and match the SHA-256 values in [metadata.json](../metadata.json). They are Git-ignored, not public assets and not build/runtime dependencies. Each contains only `date,adjusted_price`; dates are unique and strictly increasing and values are finite and positive.

| Asset | Rows | First date | Last date | SHA-256 prefix |
|---|---:|---|---|---|
| SPY | 8,475 | 1993-01-29 | 2026-09-30 | `6c9d6023ae0aa176` |
| TSLA | 4,111 | 2010-06-29 | 2026-10-30 | `8cf57b3a545b7932` |
| VT | 4,594 | 2008-06-26 | 2026-09-30 | `b74f47b36f45652c` |
| MSFT | 10,238 | 1986-03-13 | 2026-10-30 | `babca17d2ec8ac24` |
| AAPL | 11,564 | 1980-12-12 | 2026-10-30 | `3bb4a29bd40ed79f` |
| AMZN | 7,412 | 1997-05-15 | 2026-10-30 | `f9f474dcc2de547a` |
| NVDA | 6,987 | 1999-01-22 | 2026-10-30 | `8d4fd8abd7b5d5a7` |

Within the common window, 2010-06-29 through 2026-09-30, the seven date sets are identical: 4,089 dates. An independently constructed **candidate**, not certified, weekday/holiday calendar also yielded 4,089 dates with no differences. It used NYSE-style holidays, Good Friday, Juneteenth from 2022, the Saturday New Year's exception and closures on 2012-10-29/30, 2018-12-05 and 2025-01-09. The candidate calendar and historical early closes still require reconciliation with authoritative exchange records for each listing; agreement between the snapshots does not prove that no shared dates are missing.

An additional independent comparison used [Cboe's historical daily market-volume files](https://www.cboe.com/markets/us/equities/market-statistics/historical-market-volume), downloaded for 2010-2026. Within the common window both `NASDAQ (Q)` and `NYSE Arca (P)` have 4,089 unique dates with positive total volume. Each of the seven snapshots matches its listing exchange's date set exactly: no missing or additional dates. This supports the session-date check, but aggregate exchange volume does not prove an individual ticker traded, certify official closing times, or validate any price. The 17 source files and their `SHA256SUMS` manifest are retained locally under `data/research-local/sources/cboe-market-volume/`.

The generic `adjusted_price` label does not establish a split-only basis. It cannot be used with separate dividend credits until reconciled; doing so could double-count distributions. The snapshots are not approved for public release or the dividend-aware ledger. Yahoo's history pages label `Close` split-adjusted and `Adj Close` adjusted for distributions, but no complete split-only snapshot has been obtained or reconciled for any of the seven assets. On 2026-12-26 the owner confirmed permission for automated collection and publication of Yahoo prices and corporate-action data for all seven tickers. Record the scope for other sources and derived artifacts separately.

A request to Yahoo's historical chart endpoint for SPY returned HTTP 429 on 2026-12-26. At the owner's request, one later retry at 20:27 UTC also returned 429, without a `Retry-After` header. Neither produced a dataset. Respect the rate limit; do not evade it by rotating hosts, identities or credentials. Retry only when permitted, or use an authorized export or alternate source.

One concrete discrepancy: on 2026-09-17 the local SPY snapshot is approximately $760.711, while [Yahoo's current history page](https://finance.yahoo.com/quote/SPY/history/?period1=1789603200&period2=1790035200) shows split-only close $762.60. VT's local value is approximately $158.812, compared with [Yahoo's close](https://finance.yahoo.com/quote/VT/history/?period1=1789603200&period2=1790035200) of $159.22. Both assets had distributions with an ex-date on 2026-09-18; on that day their snapshot and Yahoo close values both match to displayed cents. The other five local prices match their Yahoo close to displayed cents on both sampled dates. Different retrieval dates and possible revisions prevent inferring the full adjustment formula. Two sampled matching dates do not establish that a whole series is split-only.

## Asset and event evidence

This is a source inventory and sample check, not complete historical event verification. Amounts below are per share on the basis reported by each source; they must be reconciled to the chosen common share basis.

| Asset | Evidence checked | Remaining work |
|---|---|---|
| SPY | [Issuer distributions](https://www.ssga.com/us/en/intermediary/resources/documents/etf-dividend-distributions): workbook contains 65 ex-dates in the common window, all with parsed payment dates; maximum delay is 47 calendar days. The 2026-09-18 event is $1.888834, payable 2026-10-30. No nonzero short- or long-term capital gains were recorded in these 65 rows; most gain fields are blank, not explicit zeroes. | Reconcile the complete series, blank gain fields, price/share basis and permissions. The payable date extends beyond the SPY price snapshot. |
| TSLA | [Secondary dividend history](https://stockanalysis.com/stocks/tsla/dividend/) reports no available dividend history. | Confirm absence from issuer records for the entire replay and lookback; reconcile every split and split-only close. Missing history is not proof of zero dividends. |
| VT | [Secondary history](https://stockanalysis.com/etf/vt/dividend/) reports $0.4084 ex 2026-09-18, payable 2026-09-22. [Vanguard](https://advisors.vanguard.com/investments/products/vt/vanguard-total-world-stock-etf) confirms the fund. | Obtain and reconcile complete issuer distribution and split history, including any capital-gain distributions and payment dates. |
| MSFT | [Issuer history](https://www.microsoft.com/en-us/investor/dividends-and-stock-history): workbook has 65 events in the common window, all with amount, announcement, ex-date and payable date. One is $0.91 ex 2026-08-20, payable 2026-09-10. | Reconcile all records and the split-only price basis; verify coverage and permission. |
| AAPL | [Issuer history](https://investor.apple.com/dividend-history/default.aspx) lists amounts and payment dates, but says amounts are not split adjusted and does not provide ex-dates. For example, $0.27 was payable 2026-08-13; a [secondary source](https://stockanalysis.com/stocks/aapl/dividend/) lists its ex-date as 2026-08-10. | Verify all ex-dates independently and convert amounts through the 2014 and 2020 splits onto the price basis. |
| AMZN | [Secondary dividend history](https://stockanalysis.com/stocks/amzn/dividend/) reports no available dividend history. | Confirm absence from issuer records for the entire replay and lookback; reconcile every split, including 2022, and split-only close. |
| NVDA | [Issuer announcement](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-first-quarter-fiscal-2025) confirms the 2024 ten-for-one split and $0.01 post-split dividend payable 2024-06-28; a [secondary source](https://stockanalysis.com/stocks/nvda/dividend/) lists ex-date 2024-06-11. | Reconcile all ex-dates, payments, amounts, splits and price basis throughout the window. |

The SPY and MSFT workbook checks parsed the issuer workbooks on 2026-12-26. Their respective SHA-256 values were `c6308a961a06d19d166cec19fdbfda308591cc43542e9a7ed01baf4117e0855b` and `b2aae1dc29d7fc2b69c39ce84bb37e78e250461eabfa5af699540ac6074c4eaf`. These hashes identify the checked downloads, not future revisions. A sample and source table do not prove independent completeness.

### Prepared issuer candidates (2026-12-26)

The original issuer workbooks and the following extracted tables are in the Git-ignored `data/research-local/` directory, not app assets. The extractions preserve events outside the candidate common window as well as the 365-day inception lookback. They are **unverified candidates**; no split adjustments, assumed zeroes or invented dates have been applied.

| File under `data/research-local/candidates/` | Rows | Ex-date range | SHA-256 |
|---|---:|---|---|
| `spy-issuer-distributions-unverified.csv` | 137 | 1993-03-19 to 2026-12-18 | `929da40de4126fbca923625f45463b4f17bd2410e958ba6dc4af62c8343f8681` |
| `msft-issuer-distributions-unverified.csv` | 94 | 2003-02-19 to 2027-02-18 | `8c49ebb8781a7ecaa529537b907de1d8f5e8d62068ab533342f1d7ed59ec9ee8` |

- Four paid distributions per asset are present in the SPY and MSFT workbooks for the 365 days before 2010-06-29; completeness and share basis are still to be reconciled.
- The SPY workbook lists 2006-06-16 as both ex-date and payment date, with record date 2006-06-20. This anomalous chronology needs independent confirmation; it predates the common replay window but may matter for calibration from the asset's first observation.
- Microsoft has a regular $0.08 and special $3.00 distribution sharing the 2004-11-15 ex-date. They are retained as distinct rows. An ex-date alone must not be used as a unique event key.
- For the 65 SPY rows in the common window, 59 short-term and 61 long-term capital-gain fields are blank; the other respective fields are explicitly zero. Blank means unknown, not zero.

The following secondary-source split dates identify reconciliation cases, **not a complete verified event history**: [TSLA](https://companiesmarketcap.com/tesla/stock-splits/) 2020-08-31 5:1 and 2022-08-25 3:1; [AAPL](https://companiesmarketcap.com/apple/stock-splits/) 2014-06-09 7:1 and 2020-08-31 4:1; [AMZN](https://companiesmarketcap.com/amazon/stock-splits/) 2022-06-06 20:1; [NVDA](https://companiesmarketcap.com/nvidia/stock-splits/) 2021-07-20 4:1 and 2024-06-10 10:1. Confirm them against issuer/exchange records and the actual price basis before use.

## Funding evidence

The [New York Fed EFFR API](https://markets.newyorkfed.org/api/rates/unsecured/effr/search.csv?startDate=2010-06-28&endDate=2010-07-06&type=rate) returns effective-date, percentage-quoted observations for a sampled 2010 window; a 2016 sample spans the methodology change. This proves sampled availability, not full coverage or historical availability timing. The current [publication policy](https://www.newyorkfed.org/markets/reference-rates/additional-information-about-reference-rates#effr_obfr_details_on_publication_and_revisions) describes publication around 9 a.m. Eastern on the following Fed business day and possible same-day revisions around 2:30 p.m. Verify historical publication timing, revision vintages, source quote conversion and historical Fed holidays separately. In particular, do not assume today's policy also applied in 2010 or apply a final revised value before it was available.

The owner selected ACT/365F calendar-time funding, 252-session variance time and the last available published rate, with the decision-time rate held flat for reference pricing. On 2026-12-26 the owner selected the one-day-equivalent continuous conversion below. Neither a rate quote nor the provisional spread is evidence of an executable borrowing rate.

### Downloaded rate candidate (2026-12-26)

The local, Git-ignored raw file `data/research-local/sources/nyfed-effr-20090601-20261225.csv` comes from the [New York Fed EFFR endpoint](https://markets.newyorkfed.org/api/rates/unsecured/effr/search.csv?startDate=2009-06-01&endDate=2026-12-25&type=rate). It contains 4,413 unique, descending, finite percentage observations dated 2009-06-01 through 2026-12-23; SHA-256 `92486a68827e10d22ca2d99b0365e4291d53237fcda813a774239d11be813e56`. The file is a current snapshot, not a point-in-time archive.

There are 4,084 observations in 2010-06-29 through 2026-09-30. Their dates exactly match a separately constructed **candidate** Federal Reserve business-day calendar, with no missing or extra dates; this is not an independently certified historical calendar. It differs from the equity calendar, including for Good Friday, Columbus Day and Veterans Day. Nine rows across the full download carry revision indicator `r`, eight inside the common window: 2012-10-29, 2012-10-31, 2013-12-13, 2014-05-06, 2014-05-12, 2015-01-13, 2015-01-16 and 2017-05-31. Their original values and revision timestamps are not included in the CSV.

A trial FRED graph request with a `vintage_date` parameter returned observations after the requested vintage, so that request cannot be treated as proof of point-in-time data. The [Federal Reserve's corrected H.15 release](https://www.federalreserve.gov/releases/h15/20150120/) reports that the 2015-01-16 EFFR was originally published as 0.12% and corrected to 0.13%; it does not establish the intraday correction timestamp. Obtain genuine release vintages or verify a conservative availability rule, including pre-2016 and extraordinary revisions.

The Federal Reserve's [Trading and Capital-Markets Activities Manual, section 4000.1](https://www.federalreserve.gov/boarddocs/supmanual/trading/4000p1.pdf), page 3 of the PDF, identifies federal funds yields as **add-on, ACT/360**. The local source copy has SHA-256 `ff965e3aedf744b095e9327a3bc031eee87cb4e73823d2687be8898cf4174585`. If a quoted percentage $q$ applies as a simple rate for $d$ calendar days, its corresponding factor is $1+(q/100)d/360$. An ACT/365F continuous rate matching that particular period is

$$
r_d=\frac{365}{d}\log\!\left(1+\frac{q}{100}\frac{d}{360}\right).
$$

This is an algebraic equivalence for the chosen period. At $q=5\%$, matching one day gives about 5.069092% annual continuous, whereas matching a single three-day simple period gives about 5.068389%. The owner selected the **one-day-equivalent rate**, held continuous until the next available quote and split at cash events. It does not exactly match one simple-interest payment over a multi-day term. Specify historical publication and intraday cash-event times before implementation. The historical manual describes the earlier broker-based EFFR; confirm the same quote basis applies to the current published series as part of source validation.

## Independent arithmetic checks

These checks use synthetic prices, zero funding and a 5 bp one-way transaction cost to isolate accounting. They are not historical backtests, implementation tests, or evidence that actual contracts and dividend records are complete. Use the stated event amounts above; TSLA and AMZN use zero only as a **hypothetical** case, not a verified history.

For each row, assume premium $5, initial price $100, long holding $0.5, expiry price $101 and payoff $1. The holder is entitled to the indicated distribution, which has not yet been paid at expiry. Entry costs $0.025 and liquidation costs $0.02525. Thus entry cash is $-45.025$, post-liquidation cash before payoff is $5.44975$, and cash after settlement is $4.44975$. The signed unpaid entitlement remains separate.

| Asset | Example distribution | Unpaid entitlement | Post-settlement cash | Terminal error |
|---|---:|---:|---:|---:|
| SPY | 1.888834 | 0.944417 | 4.44975 | 5.394167 |
| TSLA | 0 (hypothetical) | 0 | 4.44975 | 4.44975 |
| VT | 0.4084 | 0.2042 | 4.44975 | 4.65395 |
| MSFT | 0.91 | 0.455 | 4.44975 | 4.90475 |
| AAPL | 0.27 | 0.135 | 4.44975 | 4.58475 |
| AMZN | 0 (hypothetical) | 0 | 4.44975 | 4.44975 |
| NVDA | 0.01 | 0.005 | 4.44975 | 4.45475 |

Using the same synthetic price path, premium, costs and SPY amount with a **short** holding of $-0.5$ gives entry cash $54.975$, post-settlement cash $3.44975$, an unpaid liability of $-0.944417$, and terminal error $2.505333$. Payment after expiry transfers the signed entitlement to cash; it does not create a second gain. These examples deliberately exclude financing to expose the dividend and trade arithmetic.

Other isolated checks:

- A three-for-one split transforms two shares at $150 into six at $50; both have value $300. With split-adjusted units, neither a trade nor turnover is created. Strike, option units and distributions must be transformed consistently too.
- At a hypothetical **already converted continuous** 5% lending rate and 1% annual borrowing spread, $-100 over three calendar days becomes approximately $-100.04932723 under $-100e^{0.06(3/365)}$. This does not validate converting an EFFR quote or switching rates at publication.

## Required before Gate A can close

1. Acquire independently verified split-only closes, historical session calendars and complete distribution/split histories for all seven assets, including the 365-day pre-start lookback and payments after price coverage ends. Verify corporate-action share units and all event dates, including confirmed non-payers.
2. Verify Fed observations, historical publication/revision availability, holidays and rate conversion. Specify a fixed local payment time for non-session dates and the exact intraday rate-accrual convention. Validate early closes and cash-sign changes at events.
3. Record the owner's publication permission with the relevant source and derivative scope. Produce versioned, reproducible manifests and hashes without exposing the research copies as public assets.
4. Independently check the accounting examples and finalize the conventions needed to implement them, including event ordering and unpaid entitlements.

After Gate A closes, build an independent reference ledger and automated fixtures for all seven assets, including the checks above, actual verified events, short positions, split invariance, funding, and expiry before payment. Compare the production TypeScript engine against those fixtures at Gate C before presenting replay results. See the [implementation plan](../IMPLEMENTATION_PLAN.md).
