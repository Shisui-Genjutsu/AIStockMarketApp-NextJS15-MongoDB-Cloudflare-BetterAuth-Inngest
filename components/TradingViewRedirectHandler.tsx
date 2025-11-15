'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Intercepts navigation to TradingView and redirects to our app's stock pages
 * Handles both window.open calls and postMessage events from TradingView iframes
 */
export default function TradingViewRedirectHandler() {
  const router = useRouter();

  // Helper function to extract symbol from TradingView URL
  const extractSymbolFromUrl = (url: string): string | null => {
    // Pattern: tradingview.com/symbols/NASDAQ-AAPL or NASDAQ:AAPL
    const patterns = [
      /symbols\/([A-Z]+)-([A-Z]+)/i,  // NASDAQ-AAPL format
      /symbols\/([A-Z]+):([A-Z]+)/i,  // NASDAQ:AAPL format
      /symbol[=:]([A-Z]+):([A-Z]+)/i, // symbol=NASDAQ:AAPL format
    ];

    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) {
        return match[2]; // Return the symbol part (AAPL)
      }
    }
    return null;
  };

  useEffect(() => {
    // Intercept window.open calls (TradingView widgets use this to open new tabs)
    const originalOpen = window.open;
    const openHandler = function(url?: string | URL, target?: string, features?: string) {
      if (url) {
        const urlString = typeof url === 'string' ? url : url.toString();
        
        // Check if it's a TradingView symbol page
        if (urlString.includes('tradingview.com')) {
          const symbol = extractSymbolFromUrl(urlString);
          if (symbol) {
            router.push(`/stocks/${symbol}`);
            return null; // Prevent opening TradingView
          }
        }
      }
      return originalOpen.call(window, url, target, features);
    };
    
    // Override window.open
    window.open = openHandler;
    
    // Also override on the window prototype to catch iframe calls
    const WindowProto = window.constructor.prototype;
    if (WindowProto.open !== openHandler) {
      WindowProto.open = openHandler;
    }

    // Intercept postMessage events from TradingView iframes
    const handleMessage = (event: MessageEvent) => {
      // Only process messages from TradingView
      if (event.origin.includes('tradingview.com')) {
        try {
          // TradingView might send navigation data in various formats
          if (event.data) {
            let url: string | null = null;
            
            // Check if data contains a URL
            if (typeof event.data === 'string' && event.data.includes('tradingview.com')) {
              url = event.data;
            } else if (typeof event.data === 'object') {
              // Check various possible properties
              if (event.data.url) url = event.data.url;
              else if (event.data.href) url = event.data.href;
              else if (event.data.symbol) {
                // Direct symbol data
                const symbol = event.data.symbol;
                const symbolParts = symbol.split(/[:-]/);
                const extractedSymbol = symbolParts.length > 1 ? symbolParts[1] : symbolParts[0];
                router.push(`/stocks/${extractedSymbol}`);
                return;
              }
            }

            if (url) {
              const symbol = extractSymbolFromUrl(url);
              if (symbol) {
                router.push(`/stocks/${symbol}`);
              }
            }
          }
        } catch (error) {
          // Silently ignore errors
        }
      }
    };

    // Intercept attempts to change window.location (some widgets might try this)
    const handleBeforeUnload = () => {
      // This won't prevent navigation but we can try to catch it
    };

    // Monitor for new windows/tabs opening (when iframe opens TradingView)
    const handleVisibilityChange = () => {
      // When tab becomes hidden, a new tab might have opened
      if (document.hidden) {
        // Try to get the last opened window URL from browser history or check
        // This is a fallback - the window.open interceptor should catch it first
      }
    };

    // Monitor for focus loss (indicates new window/tab opened)
    const handleBlur = () => {
      // A new window/tab might have opened
      // We can't prevent it at this point, but we can try to close it
      setTimeout(() => {
        // Check if we can detect the new window
        try {
          // This won't work due to browser security, but we try
        } catch (e) {
          // Ignore
        }
      }, 100);
    };
    
    // Intercept link clicks that might open TradingView
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const link = target.closest('a');
      if (link && link.href && link.href.includes('tradingview.com')) {
        e.preventDefault();
        e.stopPropagation();
        const symbol = extractSymbolFromUrl(link.href);
        if (symbol) {
          router.push(`/stocks/${symbol}`);
        }
      }
    };

    // Monitor for iframe navigation attempts
    const checkIframes = () => {
      const iframes = document.querySelectorAll('iframe[src*="tradingview"]');
      iframes.forEach((iframe) => {
        try {
          // We can't access iframe content due to CORS, but we can monitor the iframe element
          const iframeElement = iframe as HTMLIFrameElement;
          // Set up a mutation observer to detect src changes
          const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
              if (mutation.type === 'attributes' && mutation.attributeName === 'src') {
                const src = iframeElement.src;
                if (src.includes('/symbols/')) {
                  const symbolMatch = src.match(/symbols\/([A-Z]+)-([A-Z]+)/i);
                  if (symbolMatch) {
                    const symbol = symbolMatch[2];
                    router.push(`/stocks/${symbol}`);
                  }
                }
              }
            });
          });
          observer.observe(iframeElement, { attributes: true, attributeFilter: ['src'] });
        } catch (e) {
          // Can't access iframe due to CORS
        }
      });
    };

    // Check for iframes periodically
    const iframeCheckInterval = setInterval(checkIframes, 1000);

    window.addEventListener('message', handleMessage);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('click', handleClick, true); // Use capture phase

    // Initial check
    checkIframes();

    return () => {
      window.removeEventListener('message', handleMessage);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('click', handleClick, true);
      window.open = originalOpen;
      if (WindowProto) {
        WindowProto.open = originalOpen;
      }
      clearInterval(iframeCheckInterval);
    };
  }, [router]);

  return null;
}

