'use client';
import { useEffect, useRef }     from "react";

const useTradingViewWidget = (scriptUrl: string, config: Record<string, unknown>, height = 600) => {
    const containerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!containerRef.current) return;
        if (containerRef.current.dataset.loaded) return;
        containerRef.current.innerHTML = `<div class="tradingview-widget-container__widget" style="width: 100%; height: ${height}px;"></div>`;

        // Enhance config with symbolUrl if not already set
        // TradingView replaces {symbol} with the actual symbol (e.g., NASDAQ:AAPL)
        const enhancedConfig = {
            ...config,
            // Set symbolUrl with full URL - TradingView will replace {symbol} placeholder
            symbolUrl: config.symbolUrl || `${window.location.origin}/stocks/{symbol}`,
            // Also try largeChartUrl for widgets that support it
            largeChartUrl: config.largeChartUrl || `${window.location.origin}/stocks/{symbol}`,
        };

        const script = document.createElement("script");
        script.src = scriptUrl;
        script.async = true;
        script.innerHTML = JSON.stringify(enhancedConfig);

        containerRef.current.appendChild(script);
        containerRef.current.dataset.loaded = 'true';

        return () => {
            if(containerRef.current) {
                containerRef.current.innerHTML = '';
                delete containerRef.current.dataset.loaded;
            }
        }
    }, [scriptUrl, config, height])

    return containerRef;
}
export default useTradingViewWidget
