import TradingViewWidget from "@/components/TradingViewWidget";
import WatchlistButton from "@/components/WatchlistButton";
import {
  SYMBOL_INFO_WIDGET_CONFIG,
  CANDLE_CHART_WIDGET_CONFIG,
  BASELINE_WIDGET_CONFIG,
  TECHNICAL_ANALYSIS_WIDGET_CONFIG,
  COMPANY_PROFILE_WIDGET_CONFIG,
  COMPANY_FINANCIALS_WIDGET_CONFIG,
} from "@/lib/constants";
import { initAuth } from "@/lib/better-auth/auth";
import { headers } from "next/headers";
import { getWatchlistSymbolsByEmail } from "@/lib/actions/watchlist.actions";
import { fetchJSON } from "@/lib/actions/finnhub.actions";
import { redirect } from "next/navigation";

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY ?? process.env.NEXT_PUBLIC_FINNHUB_API_KEY ?? '';

// Force dynamic rendering since we use headers() for authentication and searchParams
export const dynamic = 'force-dynamic';

export default async function StockDetails({ params, searchParams }: StockDetailsPageProps) {
  const { symbol } = await params;
  const searchParamsObj = await searchParams;
  
  // Handle TradingView widget redirects
  // TradingView sends symbol as query param when {symbol} placeholder isn't replaced
  let actualSymbol = symbol;
  
  // Check if symbol is the placeholder or if we have tvwidgetsymbol query param
  if (symbol === '{symbol}' || symbol === '%7Bsymbol%7D' || searchParamsObj?.tvwidgetsymbol) {
    const tvSymbol = searchParamsObj?.tvwidgetsymbol as string | undefined;
    if (tvSymbol) {
      // Extract symbol from TradingView format (e.g., "NASDAQ:AAPL" -> "AAPL")
      const symbolParts = decodeURIComponent(tvSymbol).split(':');
      actualSymbol = symbolParts.length > 1 ? symbolParts[1] : symbolParts[0];
      // Redirect to clean URL
      redirect(`/stocks/${actualSymbol}`);
    } else {
      // If no query param, try to extract from the placeholder
      actualSymbol = symbol.replace(/%7B|%7D|{|}/g, '');
      if (actualSymbol === 'symbol') {
        // Invalid symbol, redirect to home or show error
        redirect('/');
      }
    }
  } else {
    // Extract symbol from TradingView format if needed (e.g., "NASDAQ:AAPL" -> "AAPL")
    const symbolParts = symbol.split(':');
    actualSymbol = symbolParts.length > 1 ? symbolParts[1] : symbolParts[0];
  }
  
  const upperSymbol = actualSymbol.toUpperCase();
  const scriptUrl = `https://s3.tradingview.com/external-embedding/embed-widget-`;

  // Get watchlist status and company name
  let isInWatchlist = false;
  let companyName = upperSymbol;
  
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (session?.user?.email) {
      const watchlistSymbols = await getWatchlistSymbolsByEmail(session.user.email);
      isInWatchlist = watchlistSymbols.includes(upperSymbol);
    }

    // Fetch company profile for the name
    try {
      const url = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(upperSymbol)}&token=${FINNHUB_API_KEY}`;
      const profile = await fetchJSON<any>(url, 3600);
      companyName = profile?.name || upperSymbol;
    } catch (e) {
      // Use symbol as fallback
      console.error('Error fetching profile for', upperSymbol, e);
    }
  } catch (error) {
    console.error('Error getting watchlist status:', error);
  }

  return (
    <div className="flex min-h-screen p-4 md:p-6 lg:p-8">
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
        {/* Left column */}
        <div className="flex flex-col gap-6">
          <TradingViewWidget
            scriptUrl={`${scriptUrl}symbol-info.js`}
            config={SYMBOL_INFO_WIDGET_CONFIG(symbol)}
            height={170}
          />

          <TradingViewWidget
            scriptUrl={`${scriptUrl}advanced-chart.js`}
            config={CANDLE_CHART_WIDGET_CONFIG(symbol)}
            className="custom-chart"
            height={600}
          />

          <TradingViewWidget
            scriptUrl={`${scriptUrl}advanced-chart.js`}
            config={BASELINE_WIDGET_CONFIG(symbol)}
            className="custom-chart"
            height={600}
          />
        </div>

        {/* Right column */}
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <WatchlistButton symbol={upperSymbol} company={companyName} isInWatchlist={isInWatchlist} />
          </div>

          <TradingViewWidget
            scriptUrl={`${scriptUrl}technical-analysis.js`}
            config={TECHNICAL_ANALYSIS_WIDGET_CONFIG(symbol)}
            height={400}
          />

          <TradingViewWidget
            scriptUrl={`${scriptUrl}company-profile.js`}
            config={COMPANY_PROFILE_WIDGET_CONFIG(symbol)}
            height={440}
          />

          <TradingViewWidget
            scriptUrl={`${scriptUrl}financials.js`}
            config={COMPANY_FINANCIALS_WIDGET_CONFIG(symbol)}
            height={464}
          />
        </div>
      </section>
    </div>
  );
}
