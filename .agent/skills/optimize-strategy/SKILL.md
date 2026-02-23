# Skill: Strategy Optimization
**Description:** Optimizes RSI/MFI parameters based on three specific modes.

## Workflow
1. **Data Acquisition:** Fetch OHLCV data from the Yahoo Finance endpoint for the `resolvedSymbol`.
2. **Indicator Preparation:** Calculate RSI and MFI for the specified date range.
3. **Execution Modes:**
    - **Return-first:** Search for parameters (length 5-30) that maximize net profit including fees.
    - **Risk-adjusted:** Search for parameters maximizing the Sharpe or Sortino ratio.
    - **Turning-point fit:** Match signals to local minima/maxima (fractals) while remaining causal.
4. **Validation:** Ensure no "future leakage" (look-ahead bias) exists in the backtest.
5. **Output:** Return a JSON list of the Top 5 parameter sets with their performance metrics.