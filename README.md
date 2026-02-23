Below is an **updated, single Markdown requirements document** in **English + 中文**, revised to support **Japan + U.S. + other markets**, and **Stocks + ETF/Fund + Commodities** (via Yahoo Finance symbols).

---

# Multi-Market Stock Analyzer — Requirements Spec (EN / 中文)

## 0) Purpose / 文档目的

**EN:** Define requirements for a Dockerized web app that retrieves market data from Yahoo Finance, computes oscillators, generates **multiple buy/sell signals**, optimizes parameters, performs “deep research” (news + SNS) with open-source AI (CPU via llama.cpp), and notifies users via Google (Gmail). Supports **Japan, U.S., and other Yahoo-supported markets**, plus **ETF/Fund and commodities**.
**中文：** 定义一个基于 Docker 的 Web 应用需求：从 Yahoo Finance 获取行情数据，计算振荡指标并生成**多次**买卖信号，进行参数优化；在信号发生时通过开源 AI（CPU，llama.cpp）做新闻/社交“深度检索与解释”；通过 Google（Gmail）通知用户。支持**日本 + 美国 + 其他 Yahoo 支持市场**，并支持 **股票 + ETF/基金 + 大宗商品**。

---

## 1) Scope / 范围

### 1.1 Instruments & Markets / 资产与市场范围

**EN (Supported):**

* **Equities (stocks)**: Japan, U.S., and other Yahoo-supported exchanges
* **ETFs / Funds**: e.g., ETFs like `SPY` ([Yahoo!ファイナンス][1]) and mutual funds like `VTSAX` ([Yahoo!ファイナンス][2])
* **Commodities (futures on Yahoo)**: symbols often end with `=F` (e.g., `GC=F` gold, `CL=F` crude oil) ([Yahoo!ファイナンス][3])

**中文（支持）：**

* **股票**：日本、美国以及其他 Yahoo 支持的交易所
* **ETF / 基金**：例如 ETF `SPY` ([Yahoo!ファイナンス][1])、共同基金 `VTSAX` ([Yahoo!ファイナンス][2])
* **大宗商品（Yahoo 上的期货）**：常见符号以 `=F` 结尾（如黄金 `GC=F`、原油 `CL=F`）([Yahoo!ファイナンス][3])

### 1.2 In Scope / 包含

* Data retrieval: **Yahoo Finance** OHLCV historical market data (unofficial endpoint usage)
* Indicators (oscillators): **RSI**, **MFI** (initial), extensible
* **Multiple** BUY/SELL signals over time
* Optimization modes (switchable): Return-first, Risk-adjusted, Turning-point fit (causal)
* Position-aware workflow: **core/base position + trade around** (lower average cost basis)
* Research: news + SNS (as available) + AI explanation
* Notifications: Gmail (OAuth) on buy/sell/breakpoint/checkpoint events
* Persistence: **PostgreSQL required**
* Background jobs for research + notifications

### 1.3 Out of Scope (for now) / 暂不包含

* Automated broker order execution
* Redis caching (defer until needed)
* Guaranteed access to all SNS sources (depends on API permissions/pricing/limits)

---

## 2) Symbol / Ticker Handling (Critical Update) / 代码与符号处理（重要更新）

### 2.1 Symbol Input UX / 输入体验

**EN:**

* The symbol box must accept:

  * Japan numeric codes (e.g., `7203`)
  * U.S./global tickers (e.g., `AAPL`, `SPY`, `VTSAX`)
  * Commodity futures tickers (e.g., `GC=F`) ([Yahoo!ファイナンス][3])
* Must support **autocomplete/search** (TradingView-like) and allow user to select from multiple matches.

**中文：**

* 输入框必须支持：

  * 日本 4 位数字（如 `7203`）
  * 美国/全球字母代码（如 `AAPL`, `SPY`, `VTSAX`）
  * 大宗商品期货（如 `GC=F`）([Yahoo!ファイナンス][3])
* 必须支持类似 TradingView 的**搜索/自动补全**，并允许用户从多个候选中选择。

### 2.2 Symbol Resolution Rules / 解析规则

**EN (Suggested rules):**

1. If input matches `^\d{4}$` → assume **Japan** and resolve to `####.T` (e.g., `7203` → `7203.T`) ([Yahoo!ファイナンス][4])
2. If input contains explicit suffix/pattern (e.g., `.T`, `=F`) → treat as final symbol
3. Otherwise treat as global ticker and validate via Yahoo
4. Always validate by fetching a small sample of candles/metadata; if ambiguous, return candidates for user selection
5. Store both:

   * `displayCode` (what user typed, e.g., `7203`)
   * `resolvedSymbol` (e.g., `7203.T`)

**中文（建议规则）：**

1. 输入匹配 `^\d{4}$` → 默认日本市场，解析为 `####.T`（如 `7203`→`7203.T`）([Yahoo!ファイナンス][4])
2. 输入带明确后缀/模式（如 `.T`、`=F`）→ 直接视为最终 symbol
3. 否则按全球 ticker 处理，并通过 Yahoo 校验
4. 必须通过一次轻量行情拉取校验；若存在歧义则返回候选供用户选择
5. 数据库同时保存：

   * `displayCode`（用户输入）
   * `resolvedSymbol`（内部唯一标识）

**Note / 备注:** Japanese listings use `.T` on Yahoo Finance (example page shows `7203.T`). ([Yahoo!ファイナンス][4])

---

## 3) High-level Architecture / 总体架构

### 3.1 Services (Docker) / 服务（Docker）

* **web**: Next.js UI (TradingView-like layout)
* **api**: .NET 8 Web API
* **postgres**: PostgreSQL (required)
* **ai**: llama.cpp server (CPU) for summarization/explanations
* *(optional later)* redis

### 3.2 Event-driven Pipeline / 事件驱动流水线

When signals occur (BUY/SELL/BREAKPOINT/CHECKPOINT):

1. Save signal event into Postgres
2. Trigger background jobs:

   * Fetch related news + SNS posts
   * AI explanation generation (llama.cpp)
   * Send Gmail notification (if enabled)

---

## 4) Technology Stack / 技术栈

### 4.1 Backend / 后端

* C# **.NET 8** Web API
* PostgreSQL + EF Core + Npgsql
* Hangfire background jobs (Postgres storage)
* HttpClientFactory + System.Text.Json
* Indicator library (where possible) + custom fallback
* OpenAPI/Swagger
* Gmail API OAuth2 (store tokens encrypted)

### 4.2 Frontend / 前端

* Next.js
* Chart: TradingView-like candlestick + separate oscillator panel
* Watchlist + recent + holdings (core positions)

### 4.3 AI / 开源 AI（CPU）

* llama.cpp server container
* Used for:

  * summarization
  * theme clustering
  * “why overbought/oversold” narrative (non-causal wording)
* Output JSON structure stored in Postgres

---

## 5) Functional Requirements / 功能需求

### 5.1 Market Data Retrieval (Yahoo Finance) / 行情获取

**EN:**

* Retrieve OHLCV candles for:

  * symbol (resolved)
  * range (`1mo`, `6mo`, `1y`, `5y`, etc.)
  * interval (`1d`, `1h`, `15m`, etc.)
* Handle asset differences:

  * Some **funds** may have limited OHLC/volume (volume can be missing)
  * Some instruments may have non-trading days depending on market calendar
* Implement robust alignment: timestamps as canonical key, skip nulls, align series

**中文：**

* 支持 OHLCV K 线获取：

  * symbol（解析后）
  * range（`1mo`, `6mo`, `1y`, `5y` 等）
  * interval（`1d`, `1h`, `15m` 等）
* 考虑资产差异：

  * 部分**基金**可能缺少 volume 或 OHLC 不完整
  * 不同市场交易日历不同
* 要求健壮对齐：以时间戳为主键，跳过空值，对齐输出

---

### 5.2 Indicators (Oscillators) / 指标（振荡器）

**EN:**

* Minimum indicators:

  * RSI(length, default 14)
  * MFI(length, default 14)
* **Important constraint:** MFI requires volume; if volume is missing (common for some funds), system must:

  * either disable MFI with a clear message
  * or compute only where volume exists (configurable policy)
* Return series aligned to candle timestamps

**中文：**

* 至少支持：

  * RSI(length，默认 14)
  * MFI(length，默认 14)
* **重要约束：**MFI 依赖 volume；若 volume 缺失（部分基金常见），系统必须：

  * 要么禁用 MFI 并明确提示
  * 要么仅在有 volume 的区间计算（可配置策略）
* 指标序列与 K 线时间戳对齐输出

---

### 5.3 Signal Generation (Multiple signals) / 信号生成（多次信号）

**EN:**

* Generate multiple BUY/SELL signals over time
* Signal fields:

  * timestamp, side, priceReference, strength (optional), reason
* Provide at least one rule template:

  * BUY: RSI cross up oversold threshold + MFI rising (if MFI available)
  * SELL: RSI cross down overbought threshold OR MFI falling
* Must be causal (no future leakage)

**中文：**

* 生成随时间出现的多次 BUY/SELL 信号
* 字段：

  * timestamp, side, priceReference, strength（可选）, reason
* 至少提供一个规则模板：

  * BUY：RSI 上穿超卖阈值 + MFI 上升（若 MFI 可用）
  * SELL：RSI 下穿超买阈值 或 MFI 下降
* 必须因果，不允许未来数据泄漏

---

### 5.4 Optimization (3 Modes, Switchable) / 参数优化（三模式可切换）

**EN:**
Modes:

1. Return-first (maximize net return with fees)
2. Risk-adjusted (Sharpe/Sortino/Calmar; configurable)
3. Turning-point fit (signals near swing lows/highs; still causal)

Search parameters:

* RSI length range (e.g., 5–30)
* MFI length range (e.g., 5–30) (if volume exists)
* thresholds (oversold/overbought)
  Constraints:
* minimum trades, max drawdown cap, cooldown between trades, etc.

Output:

* Top N parameter sets + metrics
* Best set’s signal preview (events)

**中文：**
模式：

1. 收益优先（含手续费/滑点，最大化净收益）
2. 风险调整（Sharpe/Sortino/Calmar 可配）
3. 拐点拟合（信号接近局部高低点，但必须因果）

搜索参数：

* RSI length（如 5–30）
* MFI length（如 5–30，需有 volume）
* 阈值（超卖/超买）

约束：

* 最少交易次数、最大回撤限制、交易冷却等

输出：

* Top N 参数组合与指标
* 最佳组合的信号预览（事件列表）

---

### 5.5 Position-aware Workflow (Core + Trade Around) / 持仓策略（底仓 + 做波段）

**EN:**

* User keeps core/base position per symbol
* Partial buys/sells suggested; never reduce below coreShares
* Track:

  * coreShares, avgCost, max add/trim per trade
* Backtest metrics include realized P&L, unrealized P&L, average cost basis changes

**中文：**

* 每个 symbol 维护底仓
* 只做部分买卖，不得低于 coreShares
* 记录：

  * coreShares、avgCost、单次最大加/减仓
* 回测输出：已实现/未实现盈亏、均价变化

---

### 5.6 Research (News + SNS + AI Deep Search) / 研究（新闻 + 社交 + AI 深度检索）

**EN:**

* On event, fetch related news + social context for the symbol/time window
* News:

  * Start with free sources like GDELT
* SNS:

  * Include if API access exists (pluggable providers)
* Store raw items + metadata
* AI (llama.cpp):

  * Summarize and cluster themes
  * Generate explanation: “may be related to …” (non-causal)
* Output shown in UI when clicking signal marker; also included in email notification

**中文：**

* 信号/事件触发时，拉取该时间窗的新闻与社交信息
* 新闻：

  * 优先使用免费渠道（如 GDELT）
* 社交：

  * 取决于 API 权限，可插拔
* 存储原始条目与元数据
* AI（llama.cpp）：

  * 总结与主题聚类
  * 生成“可能相关”解释（避免强因果）
* UI 点击信号点展示解释；邮件通知中也包含

---

### 5.7 Notifications (Google Gmail) / 通知（Google Gmail）

**EN:**

* Gmail API OAuth2 connection
* Encrypted token storage in Postgres
* Preferences:

  * which event types trigger
  * cooldown per symbol
* Email: symbol + time + price + reason + key headlines + AI summary bullets

**中文：**

* Gmail API OAuth2 授权
* token 加密存储
* 可配置：

  * 触发事件类型
  * 每 symbol 冷却时间
* 邮件内容：symbol/时间/价格/原因/标题链接/AI 要点总结

---

## 6) UI Requirements (TradingView-like) / UI 需求（TradingView 风格）

**EN:**

* Superchart-style layout:

  * Main: candlestick chart
  * Bottom: oscillator pane (RSI/MFI)
  * Markers: BUY/SELL points (multiple)
* Symbol picker supports:

  * numeric (JP)
  * alpha tickers (US/global)
  * commodity futures symbols (`=F`)
* Watchlist:

  * holdings (core positions)
  * favorites/recent

**中文：**

* 超级图表式布局：

  * 主图：K 线
  * 副图：振荡指标（RSI/MFI）
  * 信号点：多次 BUY/SELL
* 代码选择器支持：

  * 日本数字
  * 美国/全球字母
  * 大宗商品（`=F`）
* 自选列表：

  * 持仓（底仓）
  * 收藏/最近浏览

---

## 7) Database Requirements / 数据库需求（高层）

Minimum entities:

* `symbols` (displayCode, resolvedSymbol, name, exchange, assetType)
* `signal_events` (eventType, side, timestamp, price, paramsHash, ruleId)
* `research_items` (eventId, sourceType, title/text, url, publishedAt, relevanceScore)
* `research_explanations` (eventId, model, language, summaryJson)
* `portfolio_positions` (symbol, coreShares, avgCost, constraints)
* `notification_settings` (enabled, eventTypes, cooldown)
* `oauth_tokens` (encrypted refresh/access tokens)

---

## 8) Non-Functional Requirements / 非功能需求

* Performance: heavy tasks (research/AI/email) must be background jobs
* Reliability: retry transient failures; log all job outcomes
* Security: encrypt tokens; avoid ToS-violating scraping
* Compliance: disclaimers “Not financial advice”

---

## 9) Default Suggestions / 默认建议

* Japan numeric code: `####` → `####.T` ([Yahoo!ファイナンス][4])
* Commodities: support Yahoo futures symbols like `GC=F`, `CL=F` ([Yahoo!ファイナンス][3])
* ETFs/Funds: accept symbols directly (e.g., `SPY`, `VTSAX`) ([Yahoo!ファイナンス][1])
* RSI/MFI length default: 14
* Research window default: last 48 hours
* Notification cooldown default: 30 minutes per symbol

---

## 10) Deliverables / 交付物

* Dockerized multi-service repo (web/api/postgres/ai)
* Swagger API docs
* DB migrations
* UI: candlestick + oscillator + markers + optimization + portfolio + research panel
* Gmail notification integration (OAuth + send)

---

If you want, I can also generate a **“symbol test list”** section (JP/US/ETF/Fund/Commodity sample tickers) tailored to what you trade most often, so the implementing tool can use them as acceptance tests.

[1]: https://finance.yahoo.com/quote/SPY/?utm_source=chatgpt.com "State Street SPDR S&P 500 ETF Trust (SPY) - Yahoo Finance"
[2]: https://finance.yahoo.com/quote/VTSAX/?utm_source=chatgpt.com "Vanguard Total Stock Mkt Idx Adm (VTSAX) - Yahoo Finance"
[3]: https://sg.finance.yahoo.com/markets/commodities/?utm_source=chatgpt.com "Futures - Yahoo Finance"
[4]: https://finance.yahoo.co.jp/quote/7203.T?utm_source=chatgpt.com "トヨタ自動車 (株)【7203】：株価・株式情報 - Yahoo!ファイナンス"


## Symbol Test List (Starter) / 符号测试清单（初始）

> Add more symbols below as needed. / 需要时可在下方继续追加更多符号。

### Japan Stocks (numeric input → resolves to `.T`) / 日本股票（数字输入 → 解析为 `.T`）
- 7203  (Toyota)          → 7203.T
- 6758  (Sony Group)      → 6758.T
- 9984  (SoftBank Group)  → 9984.T
- 8306  (MUFG)            → 8306.T
- 9432  (NTT)             → 9432.T

### U.S. Stocks / 美国股票
- AAPL  (Apple)
- MSFT  (Microsoft)
- NVDA  (NVIDIA)
- AMZN  (Amazon)
- TSLA  (Tesla)

### ETFs / ETF
- SPY   (S&P 500 ETF)
- QQQ   (Nasdaq-100 ETF)
- IWM   (Russell 2000 ETF)
- VTI   (Total U.S. Stock Market ETF)
- GLD   (Gold ETF)

### Funds (Mutual Funds examples) / 基金（共同基金示例）
- VTSAX (Vanguard Total Stock Market Index Fund)
- VFIAX (Vanguard 500 Index Fund)
- SWPPX (Schwab S&P 500 Index Fund)

### Commodities (Yahoo Futures symbols often end with `=F`) / 大宗商品（Yahoo 期货通常以 `=F` 结尾）
- GC=F  (Gold)
- SI=F  (Silver)
- CL=F  (Crude Oil WTI)
- NG=F  (Natural Gas)
- HG=F  (Copper)

### Indexes (optional) / 指数（可选）
- ^N225 (Nikkei 225)
- ^TOPX (TOPIX)
- ^GSPC (S&P 500)
- ^IXIC (Nasdaq Composite)
- ^DJI  (Dow Jones)

### Notes / 备注
- For Japan numeric codes, the system should auto-resolve `####` → `####.T`.
- Some funds may have missing OHLC/volume; MFI should be disabled or handled gracefully if volume is missing.
- Commodities use futures symbols like `GC=F`; indexes often start with `^`.