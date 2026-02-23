# KLine Analyzer - Startup & Debugging Manual

This guide provides step-by-step instructions on how to manually start the development servers and how to effectively debug both the .NET backend and the Next.js frontend.

---

## 🚀 Starting the Servers

### 1. Backend (.NET 8 Web API)
The backend requires a PostgreSQL database to be running.

**Prerequisites:**
- Ensure PostgreSQL is running.
- Ensure the connection string in `appsettings.json` points to your active database.

**To Start:**
1. Open a new terminal.
2. Navigate to the backend directory:
   ```bash
   cd d:\Projects\KLine\backend\KLine.Api
   ```
3. Run the project:
   ```bash
   dotnet run
   ```
*(The server will typically start on `http://localhost:5107`)*

### 2. Frontend (Next.js)
The frontend relies on the backend API being available.

**To Start:**
1. Open a second, separate terminal.
2. Navigate to the frontend directory:
   ```bash
   cd d:\Projects\KLine\frontend
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
*(The UI will be available at `http://localhost:3000`)*

---

## 🐛 Debugging the Application

### 1. Debugging the Next.js Frontend

**A. Console Logs & Browser DevTools**
The most effective way to debug UI locking, charting errors, or misbehaving React hooks.
1. Open **Chrome/Edge**.
2. Press `F12` (or Right Click -> Inspect) to open the **Developer Tools**.
3. Go to the **Console** tab.
   - *Look For:* Red errors related to `lightweight-charts` (often caused by duplicate timestamps or `NaN` values) or React `useEffect` loops.
   - *Tip:* `console.log()` statements placed inside your React components will print here.

**B. Network Tab**
Use this to verify what data the frontend is actually receiving from the backend.
1. Open Developer Tools (`F12`) and go to the **Network** tab.
2. Ensure the "Fetch/XHR" filter is selected.
3. Refresh the page or search for a ticker.
4. Click on the requests (e.g., `ohlcv?symbol=7203`, `indicators`, `signals`) and view the **Preview** or **Response** tab.
   - *Look For:* `HTTP 400` or `500` errors, or malformed JSON data (e.g. missing arrays).

**C. React Developer Tools (Browser Extension)**
Install the React Developer Tools extension to inspect component state.
1. Look at the `ChartComponent` props.
2. Verify exactly what `data`, `indicators`, and `signals` arrays look like *before* they crash.

### 2. Debugging the .NET Backend

**A. Terminal Output (Kestrel Logs)**
1. Look at the terminal where `dotnet run` is executing.
2. You will see every HTTP request logged here (e.g., `info: Microsoft.AspNetCore.Hosting.Diagnostics[1] Request starting HTTP/1.1 GET http://localhost:5107/api/marketdata/ohlcv...`).
3. If an API request fails, a detailed Stack Trace will be dumped here.

**B. Using Visual Studio or VS Code Debugger**
This is the best way to step through logic (like Yahoo Finance fetching or indicator math).
1. Open the `/backend/` folder in Visual Studio Code.
2. Open the file you want to inspect (e.g., `MarketDataController.cs` or `MarketDataService.cs`).
3. Click to the left of the line numbers to place a **red breakpoint**.
4. In VS Code, go to the **Run and Debug** panel (Ctrl+Shift+D) and launch the `.NET Core Attach` or start the project with debugging (F5).
5. Trigger the API from the frontend. Execution will pause exactly at your red dot, allowing you to hover over variables and inspect their exact values.

**C. Swagger UI**
Test APIs independently of the React frontend to isolate where the bug is.
1. While `dotnet run` is active, open your browser to: `http://localhost:5107/swagger`
2. You can manually execute endpoints like `/api/marketdata/ohlcv` by clicking "Try it out" and entering parameters directly.

---

## 🛠️ Common Issue Checklist

*   **"The chart is completely blank / no axes are showing"**
    *   *Cause:* The `lightweight-charts` library crashed due to invalid data points.
    *   *Fix:* Check the Browser Console for errors. Ensure the API is returning clean numbers (no `NaN`) and strictly unique UNIX timestamps.
*   **"API Returns 400 Bad Request"**
    *   *Cause:* Yahoo Finance rejected the symbol or range.
    *   *Fix:* Test the exact symbol in Swagger. Note that Yahoo often requires `.T` for Tokyo stocks (e.g., `7203.T` not just `7203`), which our `searchSymbol` endpoint handles.
*   **"The page keeps infinite looping / zooming"**
    *   *Cause:* React `useEffect` dependency arrays are misconfigured, causing the component to rapidly mount/unmount or call chart setup functions repeatedly.
    *   *Fix:* Use `useRef` to track data hashes and strictly block state updates if the underlying data hasn't physically changed.
