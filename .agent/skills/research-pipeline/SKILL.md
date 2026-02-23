# Skill: AI Deep Research Pipeline
**Description:** Triggered by a signal to provide context via GDELT and llama.cpp.

## Workflow
1. **Trigger:** Receive a `SignalEvent` (BUY/SELL).
2. **Data Scraping:** Query the GDELT API for news related to the symbol within the last 48 hours.
3. **AI Processing:** - Send headlines and snippets to the `llama.cpp` container.
    - Prompt: "Summarize why this asset is experiencing volatility. Identify key themes."
4. **Persistence:** Save the summary and source URLs into the `research_items` table.
5. **Notification:** Format a Gmail body including the AI summary and signal details, then send via the Gmail API.