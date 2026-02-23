"use client";

import React, { useEffect, useRef, useState } from "react";
import { createChart, IChartApi, ISeriesApi, Time, SeriesMarker, ColorType } from "lightweight-charts";
import { OhlcvData, IndicatorsData, SignalData } from "../services/api";

interface ChartComponentProps {
    data: OhlcvData[];
    indicators: IndicatorsData | null;
    signals?: SignalData[] | null;
    onCrosshairMove?: (data: any | null) => void;
    isProcessing?: boolean;
}

export default function ChartComponent({ data, indicators, signals, onCrosshairMove, isProcessing = false }: ChartComponentProps) {
    const componentContainerRef = useRef<HTMLDivElement>(null);
    const chartContainerRef = useRef<HTMLDivElement>(null);
    const oscillatorContainerRef = useRef<HTMLDivElement>(null);
    const [oscHoverData, setOscHoverData] = React.useState<{ rsi?: number, mfi?: number } | null>(null);
    const [debugLengths, setDebugLengths] = React.useState<{ candles: number, markers: number, error: string }>({ candles: 0, markers: 0, error: '' });
    const [topPaneHeight, setTopPaneHeight] = React.useState(500);

    const chartRef = useRef<IChartApi | null>(null);
    const candlestickSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
    const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);

    const oscillatorChartRef = useRef<IChartApi | null>(null);
    const rsiSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
    const mfiSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);

    const oscHasDataRef = useRef(false);

    useEffect(() => {
        if (!chartContainerRef.current) return;

        const chart = createChart(chartContainerRef.current, {
            autoSize: true,
            layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#333' },
            grid: { vertLines: { color: '#f0f0f0' }, horzLines: { color: '#f0f0f0' } },
            timeScale: {
                timeVisible: true,
                secondsVisible: false,
            },
            crosshair: {
                mode: 0,
            }
        });

        chartRef.current = chart;

        candlestickSeriesRef.current = chart.addCandlestickSeries({
            upColor: '#26a69a', downColor: '#ef5350', borderVisible: false,
            wickUpColor: '#26a69a', wickDownColor: '#ef5350'
        });

        volumeSeriesRef.current = chart.addHistogramSeries({
            priceFormat: { type: 'volume' },
            priceScaleId: 'volume', // v4 fix: must use a declared string instead of empty
        });
        chart.priceScale('volume').applyOptions({
            scaleMargins: { top: 0.8, bottom: 0 },
            visible: false,
        });

        // Oscillator chart setup
        if (oscillatorContainerRef.current) {
            const oscChart = createChart(oscillatorContainerRef.current, {
                autoSize: true,
                layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#333' },
                grid: { vertLines: { color: '#f0f0f0' }, horzLines: { color: '#f0f0f0' } },
                timeScale: {
                    timeVisible: false,
                    secondsVisible: false,
                },
                rightPriceScale: {
                    scaleMargins: { top: 0.1, bottom: 0.1 },
                },
                crosshair: {
                    mode: 0,
                }
            });
            oscillatorChartRef.current = oscChart;

            rsiSeriesRef.current = oscChart.addLineSeries({
                color: '#2962FF',
                lineWidth: 2,
                title: 'RSI(14)'
            });

            mfiSeriesRef.current = oscChart.addLineSeries({
                color: '#FF6D00',
                lineWidth: 2,
                title: 'MFI(14)'
            });

            // Sync charts using logical range
            let isSyncingMain = false;
            let isSyncingOsc = false;

            chart.timeScale().subscribeVisibleLogicalRangeChange((logicalRange) => {
                if (!logicalRange || isSyncingMain || !oscHasDataRef.current) return;
                try {
                    isSyncingOsc = true;
                    oscChart.timeScale().setVisibleLogicalRange(logicalRange);
                } catch (e) { } finally {
                    isSyncingOsc = false;
                }
            });
            oscChart.timeScale().subscribeVisibleLogicalRangeChange((logicalRange) => {
                if (!logicalRange || isSyncingOsc || !oscHasDataRef.current) return;
                try {
                    isSyncingMain = true;
                    chart.timeScale().setVisibleLogicalRange(logicalRange);
                } catch (e) { } finally {
                    isSyncingMain = false;
                }
            });

            chart.subscribeCrosshairMove((param) => {
                if (param.point === undefined || !param.time || param.point.x < 0 || param.point.y < 0) {
                    oscChart.clearCrosshairPosition();
                    if (onCrosshairMove) onCrosshairMove(null);
                    setOscHoverData(null);
                } else {
                    if (onCrosshairMove && param.seriesData) {
                        const cd = param.seriesData.get(candlestickSeriesRef.current!) as any;
                        const vd = param.seriesData.get(volumeSeriesRef.current!) as any;
                        if (cd) {
                            onCrosshairMove({ timestamp: '', open: cd.open, high: cd.high, low: cd.low, close: cd.close, volume: vd ? vd.value : 0 });
                        } else {
                            onCrosshairMove(null);
                        }
                    }

                    const rsiData = param.seriesData.get(rsiSeriesRef.current!);
                    const mfiData = param.seriesData.get(mfiSeriesRef.current!);
                    setOscHoverData({
                        rsi: rsiData ? (rsiData as any).value : undefined,
                        mfi: mfiData ? (mfiData as any).value : undefined
                    });
                }
            });

            oscChart.subscribeCrosshairMove((param) => {
                if (param.point === undefined || !param.time || param.point.x < 0 || param.point.y < 0) {
                    chart.clearCrosshairPosition();
                    if (onCrosshairMove) onCrosshairMove(null);
                    setOscHoverData(null);
                } else {
                    if (onCrosshairMove && param.seriesData) {
                        const cd = param.seriesData.get(candlestickSeriesRef.current!) as any;
                        const vd = param.seriesData.get(volumeSeriesRef.current!) as any;
                        if (cd) {
                            onCrosshairMove({ timestamp: '', open: cd.open, high: cd.high, low: cd.low, close: cd.close, volume: vd ? vd.value : 0 });
                        } else {
                            onCrosshairMove(null);
                        }
                    }

                    const rsiData = param.seriesData.get(rsiSeriesRef.current!);
                    const mfiData = param.seriesData.get(mfiSeriesRef.current!);
                    setOscHoverData({
                        rsi: rsiData ? (rsiData as any).value : undefined,
                        mfi: mfiData ? (mfiData as any).value : undefined
                    });
                }
            });
        }

        return () => {
            chart.remove();
            oscillatorChartRef.current?.remove();

            // RESET strict mode caches so the second mount accurately re-draws the data!
            lastDataHashRef.current = '';
            lastSignalsHashRef.current = '';
            lastIndicatorsHashRef.current = '';
        };
    }, []);

    // Use refs to track deeply equal arrays to prevent infinite useEffect loops
    const lastDataHashRef = useRef<string>('');
    const lastSignalsHashRef = useRef<string>('');
    const lastIndicatorsHashRef = useRef<string>('');

    const extractTimeKey = (ts: string): string | number => {
        const date = new Date(ts);
        if (ts.includes('T00:00:00') || (date.getUTCHours() === 0 && date.getUTCMinutes() === 0)) {
            return ts.split('T')[0];
        }
        return Math.round(date.getTime() / 1000);
    };

    useEffect(() => {
        if (!candlestickSeriesRef.current || !volumeSeriesRef.current || data.length === 0) return;

        const currentDataHash = data.length.toString() + (data[0]?.timestamp || '') + (data[data.length - 1]?.timestamp || '');
        if (lastDataHashRef.current === currentDataHash) return; // Prevent re-setting exact same OHLCV

        // Filter out invalid times and sort
        const validData = [...data]
            .filter(d => new Date(d.timestamp).getTime() > 0)
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

        const formattedData: any[] = [];
        const volumeData: any[] = [];
        const seenDataTimes = new Set<string | number>();

        for (const d of validData) {
            const timeKey = extractTimeKey(d.timestamp);

            if (!seenDataTimes.has(timeKey)) {
                seenDataTimes.add(timeKey);
                formattedData.push({
                    time: timeKey as Time,
                    open: typeof d.open === 'number' && !isNaN(d.open) ? d.open : 0,
                    high: typeof d.high === 'number' && !isNaN(d.high) ? d.high : 0,
                    low: typeof d.low === 'number' && !isNaN(d.low) ? d.low : 0,
                    close: typeof d.close === 'number' && !isNaN(d.close) ? d.close : 0,
                });
                volumeData.push({
                    time: timeKey as Time,
                    value: typeof d.volume === 'number' && !isNaN(d.volume) ? d.volume : 0,
                    color: d.close >= d.open ? 'rgba(38, 166, 154, 0.3)' : 'rgba(239, 83, 80, 0.3)',
                });
            }
        }

        try {
            candlestickSeriesRef.current.setData(formattedData);
            volumeSeriesRef.current.setData(volumeData);

            setDebugLengths(prev => ({ ...prev, candles: formattedData.length, error: 'Success' }));

            // Only fit content on the initial significant data load or a completely new symbol
            if (lastDataHashRef.current !== currentDataHash) {
                chartRef.current?.timeScale().fitContent();
                lastDataHashRef.current = currentDataHash;
            }
        } catch (e: any) {
            setDebugLengths(prev => ({ ...prev, error: String(e) }));
            console.error("Error setting OHLCV data", e);
        }
    }, [data]);

    useEffect(() => {
        if (!candlestickSeriesRef.current || data.length === 0) return;

        const currentSignalsHash = signals ? signals.length.toString() : '0';
        if (lastSignalsHashRef.current === currentSignalsHash) return; // Prevent re-rendering same signals
        lastSignalsHashRef.current = currentSignalsHash;

        try {
            if (signals && signals.length > 0) {
                // To avoid lightweight-charts crash, markers MUST perfectly align with existing logical time points
                const validTimes = new Set(data.map(d => extractTimeKey(d.timestamp)));

                const markers: SeriesMarker<Time>[] = [];
                for (const s of signals) {
                    const timeKey = extractTimeKey(s.timestamp);
                    // Only add the marker if the exact timestamp exists in our dataset
                    if (validTimes.has(timeKey)) {
                        const isBuy = s.eventType.toUpperCase() === "BUY";
                        markers.push({
                            time: timeKey as Time,
                            position: isBuy ? 'belowBar' : 'aboveBar',
                            color: isBuy ? '#26a69a' : '#ef5350',
                            shape: isBuy ? 'arrowUp' : 'arrowDown',
                            text: isBuy ? 'BUY' : 'SELL',
                            size: 1,
                        });
                    }
                }

                // Sort markers by time as required by lightweight-charts
                markers.sort((a, b) => {
                    if (typeof a.time === 'string' && typeof b.time === 'string') {
                        return new Date(a.time).getTime() - new Date(b.time).getTime();
                    }
                    return (a.time as number) - (b.time as number);
                });

                try {
                    (candlestickSeriesRef.current as any).setMarkers(markers);
                    setDebugLengths(prev => ({ ...prev, markers: markers.length, error: 'Success' }));
                } catch (err: any) {
                    setDebugLengths(prev => ({ ...prev, error: `Marker Error: ${String(err)}` }));
                    console.error("Marker Crash:", err);
                }
            } else {
                (candlestickSeriesRef.current as any).setMarkers([]);
                setDebugLengths(prev => ({ ...prev, markers: 0 }));
            }
        } catch (e: any) {
            console.error("Error setting markers", e);
        }
    }, [data, signals]);

    useEffect(() => {
        if (!rsiSeriesRef.current || !mfiSeriesRef.current) return;

        if (!indicators || (!indicators.rsi && !indicators.mfi)) {
            // Do not clear the chart if indicators are merely null (e.g. during fresh load)
            return;
        }

        const currentIndicatorsHash = (indicators.rsi?.length || 0).toString() + (indicators.mfi?.length || 0).toString();
        if (lastIndicatorsHashRef.current === currentIndicatorsHash) return; // Prevent re-rendering same indicators
        lastIndicatorsHashRef.current = currentIndicatorsHash;

        const formatIndicatorData = (indData?: { timestamp: string, value: number }[]) => {
            if (!indData || indData.length === 0) return [];

            const indMap = new Map<string | number, number>();
            for (const d of indData) {
                if (d.value !== undefined && d.value !== null && !isNaN(d.value) && new Date(d.timestamp).getTime() > 0) {
                    const timeKey = extractTimeKey(d.timestamp);
                    indMap.set(timeKey, d.value);
                }
            }

            const result: any[] = [];
            const seen = new Set<string | number>();

            // Master loop matched identically to Candlesticks logic
            const validData = [...data]
                .filter(d => new Date(d.timestamp).getTime() > 0)
                .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

            for (const d of validData) {
                const timeKey = extractTimeKey(d.timestamp);

                if (!seen.has(timeKey)) {
                    seen.add(timeKey);

                    if (indMap.has(timeKey)) {
                        result.push({ time: timeKey as Time, value: indMap.get(timeKey)! });
                    } else {
                        // Whitespace item to keep Logical Range array lengths 100% physically identical
                        result.push({ time: timeKey as Time });
                    }
                }
            }
            return result;
        }

        const rsiData = formatIndicatorData(indicators.rsi);
        const mfiData = formatIndicatorData(indicators.mfi);

        try {
            let hasAdded = false;
            if (rsiData.length > 0) {
                rsiSeriesRef.current.setData(rsiData);
                hasAdded = true;
            }
            if (mfiData.length > 0) {
                mfiSeriesRef.current.setData(mfiData);
                hasAdded = true;
            }
            oscHasDataRef.current = hasAdded;
        } catch (e) {
            console.error("Error setting indicator data", e);
        }
    }, [indicators]);

    // Default oscillator data if no hover
    const defaultOscData = indicators ? {
        rsi: indicators.rsi?.length ? indicators.rsi[indicators.rsi.length - 1].value : undefined,
        mfi: indicators.mfi?.length ? indicators.mfi[indicators.mfi.length - 1].value : undefined
    } : null;

    const displayOsc = oscHoverData || defaultOscData;

    const isDragging = useRef(false);

    const handleMouseDown = React.useCallback((e: React.MouseEvent) => {
        isDragging.current = true;
        document.body.style.cursor = 'row-resize';
        document.body.style.userSelect = 'none'; // prevent text selection while dragging
        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
    }, []);

    const handleMouseMove = React.useCallback((e: MouseEvent) => {
        if (!isDragging.current || !componentContainerRef.current) return;
        const rect = componentContainerRef.current.getBoundingClientRect();
        const newHeight = e.clientY - rect.top;
        if (newHeight >= 200 && newHeight <= rect.height - 100) {
            setTopPaneHeight(newHeight);
        }
    }, []);

    const handleMouseUp = React.useCallback(() => {
        isDragging.current = false;
        document.body.style.cursor = 'default';
        document.body.style.userSelect = '';
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
    }, [handleMouseMove]);

    return (
        <div ref={componentContainerRef} className="flex-1 flex flex-col h-full overflow-hidden w-full m-2 shadow-sm border border-gray-200 rounded-lg relative">
            {isProcessing && (
                <div className="absolute top-4 right-4 z-30 flex items-center space-x-2 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow-sm border border-orange-200">
                    <svg className="animate-spin h-4 w-4 text-orange-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-xs font-semibold text-orange-600">Calculating Signals...</span>
                </div>
            )}

            <div style={{ height: topPaneHeight, minHeight: 200, width: '100%' }} className="w-full bg-white relative">
                <div className="absolute top-2 left-3 z-50 text-xs text-red-600 bg-white/80 p-1 rounded pointer-events-none">
                    DEBUG: Candles: {debugLengths.candles} | Markers: {debugLengths.markers} | Error: {debugLengths.error}
                </div>
                <div className="absolute inset-0" ref={chartContainerRef} />
            </div>

            {/* Splitter */}
            <div
                className="w-full h-1 bg-gray-200 hover:bg-blue-400 cursor-row-resize transition-colors z-20 flex items-center justify-center group"
                onMouseDown={handleMouseDown}
            >
                <div className="h-0.5 w-8 bg-gray-400 opacity-0 group-hover:opacity-100 transition-opacity rounded-full"></div>
            </div>

            <div className="relative w-full flex-1 min-h-[100px] bg-white">
                {displayOsc && (
                    <div className="absolute top-2 left-3 z-10 flex space-x-4 text-xs font-medium pointer-events-none">
                        {displayOsc.mfi !== undefined && <span style={{ color: '#FF6D00' }}>MFI(14): {displayOsc.mfi.toFixed(2)}</span>}
                        {displayOsc.rsi !== undefined && <span style={{ color: '#2962FF' }}>RSI(14): {displayOsc.rsi.toFixed(2)}</span>}
                    </div>
                )}
                <div className="absolute inset-0" ref={oscillatorContainerRef} />
            </div>
        </div>
    );
}
