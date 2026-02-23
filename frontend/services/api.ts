export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5107/api";

export interface SymbolResult {
    displayCode: string;
    resolvedSymbol: string;
}

export interface OhlcvData {
    timestamp: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}

export interface IndicatorsData {
    rsi: { timestamp: string; value: number }[];
    mfi: { timestamp: string; value: number }[];
}

export interface SignalData {
    resolvedSymbol: string;
    eventType: string;
    side: string;
    timestamp: string;
    priceReference: number;
    reason: string;
}

export const searchSymbol = async (query: string): Promise<SymbolResult> => {
    const response = await fetch(`${API_BASE_URL}/marketdata/search?query=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error("Search failed");
    return response.json();
};

export const getOhlcv = async (symbol: string, range = "1y", interval = "1d"): Promise<OhlcvData[]> => {
    const response = await fetch(`${API_BASE_URL}/marketdata/ohlcv?symbol=${encodeURIComponent(symbol)}&range=${range}&interval=${interval}`);
    if (!response.ok) throw new Error("Failed to fetch OHLCV");
    return response.json();
};

export const getIndicators = async (symbol: string, range = "1y", interval = "1d"): Promise<IndicatorsData> => {
    const response = await fetch(`${API_BASE_URL}/marketdata/indicators?symbol=${encodeURIComponent(symbol)}&range=${range}&interval=${interval}`);
    if (!response.ok) throw new Error("Failed to fetch indicators");
    return response.json();
};

export const getSignals = async (symbol: string, range = "1y", interval = "1d"): Promise<SignalData[]> => {
    const response = await fetch(`${API_BASE_URL}/marketdata/signals?symbol=${encodeURIComponent(symbol)}&range=${range}&interval=${interval}`);
    if (!response.ok) throw new Error("Failed to fetch signals");
    return response.json();
};
