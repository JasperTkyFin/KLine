---
trigger: always_on
---

# Technology Stack & Architecture Rules

- **Backend:** Use .NET 8 Web API with Entity Framework Core.
- **Database:** PostgreSQL is the mandatory primary database. Use Npgsql.
- **Frontend:** Next.js with a focus on a TradingView-style light theme, also be aware of make keywords been searchable to Google ,Bing search engines or AI Web Crawler
- **Background Jobs:** Use Hangfire with PostgreSQL storage for all research and notification tasks.
- **AI Integration:** Interface with a local llama.cpp server via HTTP. Do not use external OpenAI/Claude APIs.
- **Coding Style:** - Use English for all variable names and logic.
    - Code comments should be in English for the main repository, but for documentation and chat explanations, both English and Chinese are preferred.
    - Follow standard .NET naming conventions (PascalCase for methods/classes).
    - perfer high performance C# code, but also appireciate Linq-Style code to make code simpler 