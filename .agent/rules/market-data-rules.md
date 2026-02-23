---
trigger: always_on
---

# Market Data & Trading Logic Rules

- **Symbol Resolution:**
- **Indicator Constraints:**
    - MFI calculation requires Volume. If `Volume` is null or zero (common in Mutual Funds), skip MFI and log a warning; do not break the RSI calculation.
- **Position Management:**
    - Always respect `coreShares`. Suggestions should never result in a balance below this threshold.
    - Aim to "lower the cost basis" (做T) by selling high and buying low around the core position.