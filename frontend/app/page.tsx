"use client";

import React, { useState } from 'react';
import ChartComponent from '../components/ChartComponent';
import { searchSymbol, getOhlcv, getIndicators, getSignals, OhlcvData, IndicatorsData, SignalData } from '../services/api';

export default function Home() {
  const [query, setQuery] = useState('');
  const [symbolData, setSymbolData] = useState<{ displayCode: string; resolvedSymbol: string } | null>(null);
  const [ohlcv, setOhlcv] = useState<OhlcvData[]>([]);
  const [indicators, setIndicators] = useState<IndicatorsData | null>(null);
  const [signals, setSignals] = useState<SignalData[]>([]);
  const [loading, setLoading] = useState(false);
  const [isProcessingSignals, setIsProcessingSignals] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState('1y');
  const [interval, setInterval] = useState('1d');
  const [hoverData, setHoverData] = useState<any | null>(null);
  const [isPortfolioOpen, setIsPortfolioOpen] = useState(false);

  // Memoize the crosshair handler to prevent infinite re-renders in ChartComponent
  const handleCrosshairMove = React.useCallback((data: any | null) => {
    setHoverData(data);
  }, []);

  // Use hovered data, otherwise fallback to the latest available candle
  const displayData = hoverData || (ohlcv.length > 0 ? ohlcv[ohlcv.length - 1] : null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query) return;

    setLoading(true);
    setError(null);
    try {
      const res = await searchSymbol(query);
      setSymbolData(res);
      await loadData(res.resolvedSymbol, range, interval);
    } catch (err: any) {
      setError(err.message || 'Symbol search failed');
      setOhlcv([]);
      setIndicators(null);
      setSignals([]);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async (sym: string, r: string, i: string) => {
    try {
      // 1. Fetch OHLCV first and immediately display it
      const ohlcvData = await getOhlcv(sym, r, i);
      setOhlcv(ohlcvData);
      setIndicators(null); // Clear old indicators while loading new ones
      setSignals([]);      // Clear old signals while loading new ones
      setIsProcessingSignals(true); // Show processing UI

      // 2. Fetch Indicators and Signals in the background without blocking the chart render
      Promise.allSettled([
        getIndicators(sym, r, i),
        getSignals(sym, r, i)
      ]).then(([indResult, sigResult]) => {
        if (indResult.status === 'fulfilled') {
          setIndicators(indResult.value);
        } else {
          console.warn("Indicators failed to load", indResult.reason);
          setIndicators(null);
        }

        if (sigResult.status === 'fulfilled') {
          setSignals(sigResult.value);
        } else {
          console.warn("Signals failed to load", sigResult.reason);
          setSignals([]);
        }
      }).finally(() => {
        setIsProcessingSignals(false); // Hide processing UI
      });

    } catch (err: any) {
      throw new Error(err.message || 'Failed to load market data. Perhaps Yahoo Finance changed its API or rate limited.');
    }
  };

  const handleRangeChange = async (newRange: string) => {
    setRange(newRange);
    if (symbolData) {
      setLoading(true);
      try {
        await loadData(symbolData.resolvedSymbol, newRange, interval);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleIntervalChange = async (newInterval: string) => {
    setInterval(newInterval);
    if (symbolData) {
      setLoading(true);
      try {
        await loadData(symbolData.resolvedSymbol, range, newInterval);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
  };

  const setQueryAndSearch = (newQuery: string) => {
    setQuery(newQuery);
    // Use a small timeout to ensure state is updated before searching
    setTimeout(() => {
      const btn = document.getElementById("searchBtn");
      btn?.click();
    }, 50);
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
        <div className="flex items-center space-x-4">
          <h1 className="text-xl font-bold text-blue-600 tracking-tight">KLine Analyzer</h1>
          <form onSubmit={handleSearch} className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search symbol (e.g. 7203, AAPL)"
              className="pl-3 pr-10 py-1.5 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 text-sm"
            />
            <button id="searchBtn" type="submit" disabled={loading} className="absolute right-2 top-1.5 text-gray-400 hover:text-blue-500 cursor-pointer">
              🔍
            </button>
          </form>
          <div className="flex space-x-1 text-sm bg-gray-100 p-0.5 rounded-md">
            <button onClick={() => handleRangeChange('1d')} className={`px-2.5 py-1 rounded cursor-pointer ${range === '1d' ? 'bg-white shadow-sm text-blue-600 font-semibold' : 'text-gray-600 hover:text-gray-900 font-medium'}`}>1D</button>
            <button onClick={() => handleRangeChange('1mo')} className={`px-2.5 py-1 rounded cursor-pointer ${range === '1mo' ? 'bg-white shadow-sm text-blue-600 font-semibold' : 'text-gray-600 hover:text-gray-900 font-medium'}`}>1M</button>
            <button onClick={() => handleRangeChange('1y')} className={`px-2.5 py-1 rounded cursor-pointer ${range === '1y' ? 'bg-white shadow-sm text-blue-600 font-semibold' : 'text-gray-600 hover:text-gray-900 font-medium'}`}>1Y</button>
            <button onClick={() => handleRangeChange('max')} className={`px-2.5 py-1 rounded cursor-pointer ${range === 'max' ? 'bg-white shadow-sm text-blue-600 font-semibold' : 'text-gray-600 hover:text-gray-900 font-medium'}`}>Max</button>
          </div>
          <div className="h-5 w-px bg-gray-300 mx-2"></div>
          <div className="flex space-x-1 text-sm bg-gray-100 p-0.5 rounded-md">
            <button onClick={() => handleIntervalChange('1d')} className={`px-2.5 py-1 rounded cursor-pointer ${interval === '1d' ? 'bg-white shadow-sm text-indigo-600 font-semibold' : 'text-gray-600 hover:text-gray-900 font-medium'}`}>1D</button>
            <button onClick={() => handleIntervalChange('1wk')} className={`px-2.5 py-1 rounded cursor-pointer ${interval === '1wk' ? 'bg-white shadow-sm text-indigo-600 font-semibold' : 'text-gray-600 hover:text-gray-900 font-medium'}`}>1W</button>
          </div>

          {displayData && (
            <div className="flex space-x-3 text-xs ml-4 items-center">
              <span className="text-gray-500">Open <span className="font-semibold text-gray-800">{displayData.open.toFixed(2)}</span></span>
              <span className="text-gray-500">High <span className="font-semibold text-gray-800">{displayData.high.toFixed(2)}</span></span>
              <span className="text-gray-500">Low <span className="font-semibold text-gray-800">{displayData.low.toFixed(2)}</span></span>
              <span className="text-gray-500">Close <span className="font-semibold text-gray-800">{displayData.close.toFixed(2)}</span></span>
              <span className={`font-semibold ${(displayData.close - displayData.open) >= 0 ? 'text-teal-600' : 'text-red-500'}`}>
                {((displayData.close - displayData.open) >= 0 ? '+' : '')}{(displayData.close - displayData.open).toFixed(2)} ({((displayData.close - displayData.open) >= 0 ? '+' : '')}{((displayData.close - displayData.open) / displayData.open * 100).toFixed(2)}%)
              </span>
              <span className="text-gray-500">Vol <span className="font-semibold text-gray-800">{displayData.volume >= 1000000 ? (displayData.volume / 1000000).toFixed(2) + 'M' : (displayData.volume / 1000).toFixed(0) + 'K'}</span></span>
            </div>
          )}
        </div>
        <div className="flex items-center space-x-3">
          <button onClick={() => setIsPortfolioOpen(true)} className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-md text-sm font-medium hover:bg-gray-50 cursor-pointer transition-colors shadow-sm">
            Manage Portfolio
          </button>
          <div className="h-5 w-px bg-gray-300 mx-1"></div>
          <span className="text-sm text-gray-500 font-medium whitespace-nowrap">
            {symbolData ? `${symbolData.displayCode} -> ${symbolData.resolvedSymbol}` : 'No symbol loaded'}
          </span>
          <button className="px-4 py-1.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 cursor-pointer transition-colors shadow-sm whitespace-nowrap">Indicators</button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Chart Area */}
        <main className="flex-1 flex flex-col border-r border-gray-200 relative bg-white">
          {loading && (
            <div className="absolute inset-0 bg-white/50 z-10 flex items-center justify-center backdrop-blur-sm">
              <span className="text-blue-600 font-semibold bg-white p-3 rounded-md shadow border cursor-wait border-gray-100">Loading market data...</span>
            </div>
          )}
          {error && (
            <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20 bg-red-100 border border-red-400 text-red-700 px-4 py-2 rounded shadow-md">
              {error}
            </div>
          )}

          <div className={`flex-1 flex flex-col min-h-0 min-w-0 transition-opacity duration-300 ${loading ? 'opacity-50' : 'opacity-100'}`}>
            {ohlcv.length > 0 ? (
              <ChartComponent
                data={ohlcv}
                indicators={indicators}
                signals={signals}
                onCrosshairMove={handleCrosshairMove}
                isProcessing={isProcessingSignals}
              />
            ) : (
              <div className="flex-1 flex items-center justify-center p-4">
                <div className="text-center bg-gray-50 p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center min-w-[300px]">
                  <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                  <h2 className="text-xl font-bold text-gray-400 mb-2">No Data Yet</h2>
                  <p className="text-gray-500 text-sm">Search for a symbol like <button className="text-blue-500 hover:underline" onClick={() => setQueryAndSearch('7203')}>7203</button> or <button className="text-blue-500 hover:underline" onClick={() => setQueryAndSearch('AAPL')}>AAPL</button></p>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Right Sidebar - Watchlist */}
        <aside className="w-80 bg-white flex flex-col shadow-[-2px_0_10px_rgba(0,0,0,0.02)]">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xs font-bold text-gray-600 uppercase tracking-wider">Watchlist (Core)</h2>
            <button className="text-gray-400 hover:text-blue-500 text-lg cursor-pointer transition-colors">+</button>
          </div>
          <div className="flex-1 overflow-y-auto w-full">
            <ul className="divide-y divide-gray-100">
              <li onClick={() => setQueryAndSearch('7203')} className="p-4 hover:bg-gray-50 cursor-pointer flex justify-between items-center group transition-colors">
                <div>
                  <div className="font-bold text-gray-900 group-hover:text-blue-600">7203.T</div>
                  <div className="text-xs text-gray-500 mt-0.5">Toyota Motor Corp</div>
                </div>
              </li>
              <li onClick={() => setQueryAndSearch('AAPL')} className="p-4 hover:bg-gray-50 cursor-pointer flex justify-between items-center group transition-colors">
                <div>
                  <div className="font-bold text-gray-900 group-hover:text-blue-600">AAPL</div>
                  <div className="text-xs text-gray-500 mt-0.5">Apple Inc.</div>
                </div>
              </li>
              <li onClick={() => setQueryAndSearch('GC=F')} className="p-4 hover:bg-gray-50 cursor-pointer flex justify-between items-center group transition-colors">
                <div>
                  <div className="font-bold text-gray-900 group-hover:text-blue-600">GC=F</div>
                  <div className="text-xs text-gray-500 mt-0.5">Gold Futures</div>
                </div>
              </li>
              <li onClick={() => setQueryAndSearch('VTSAX')} className="p-4 hover:bg-gray-50 cursor-pointer flex justify-between items-center group transition-colors">
                <div>
                  <div className="font-bold text-gray-900 group-hover:text-blue-600">VTSAX</div>
                  <div className="text-xs text-gray-500 mt-0.5">Vanguard Mutual Fund</div>
                </div>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Portfolio Modal Overlay */}
      {isPortfolioOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-[800px] max-w-full m-4 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <h2 className="text-lg font-bold text-gray-800 flex items-center">
                <svg className="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                Portfolio Manager
              </h2>
              <button onClick={() => setIsPortfolioOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer rounded-full p-1 hover:bg-gray-200">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto min-h-[400px]">
              <div className="text-center text-gray-500 mt-20">
                <svg className="w-16 h-16 mx-auto text-gray-200 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                <p className="text-lg font-medium text-gray-600">Portfolio management features coming soon.</p>
                <p className="text-sm mt-2">Track positions, manage risk parameters, and view performance metrics here.</p>
              </div>
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end">
              <button onClick={() => setIsPortfolioOpen(false)} className="px-5 py-2 bg-white border border-gray-300 text-gray-800 rounded-lg font-medium hover:bg-gray-50 cursor-pointer shadow-sm transition-colors">Close Dashboard</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
