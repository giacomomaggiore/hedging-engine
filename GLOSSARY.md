# Option hedging replay

A historical replay of a seller hedging a synthetic European option with stock and cash.

## Language

**Hedge Portfolio Value**:
The value of the hedge's stock, cash and any outstanding dividend receivables or payables. It excludes the option liability.

_Avoid_: P&L, interim hedging error

**Terminal Hedging Error**:
The **Hedge Portfolio Value** after stock liquidation and its costs, minus the option payoff. Unpaid dividends are included at signed face value, not treated as spendable cash. A positive value is a surplus; a negative value is a shortfall.

_Avoid_: return on margin, quoted-option P&L
