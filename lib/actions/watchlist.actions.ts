'use server';

import { getDb } from '@/lib/actions';
import { watchlist } from '@/schemas/watchlist.schema';
import { initAuth } from '@/lib/better-auth/auth';
import { headers } from 'next/headers';
import { fetchJSON } from './finnhub.actions';
import { eq, and, desc } from 'drizzle-orm';

const FINNHUB_BASE_URL = 'https://finnhub.io/api/v1';
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY ?? process.env.NEXT_PUBLIC_FINNHUB_API_KEY ?? '';

async function getUserIdFromSession(): Promise<string | null> {
  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user?.id || null;
  } catch (err) {
    console.error('getUserIdFromSession error:', err);
    return null;
  }
}

export async function getWatchlistSymbolsByEmail(email: string): Promise<string[]> {
  if (!email) return [];

  try {
    const auth = await initAuth();
    const session = await auth.api.getSession({ headers: await headers() });
    
    if (!session?.user?.id) return [];

    const db = await getDb();
    const items = await db
      .select({ symbol: watchlist.symbol })
      .from(watchlist)
      .where(eq(watchlist.userId, session.user.id));

    return items.map((i) => String(i.symbol));
  } catch (err) {
    console.error('getWatchlistSymbolsByEmail error:', err);
    return [];
  }
}

export async function addToWatchlist(symbol: string, company: string): Promise<{ success: boolean; error?: string }> {
  try {
    const userId = await getUserIdFromSession();
    if (!userId) {
      return { success: false, error: 'Not authenticated' };
    }

    const db = await getDb();
    const upperSymbol = symbol.trim().toUpperCase();
    const trimmedCompany = company.trim();

    // Check if already exists
    const existing = await db
      .select()
      .from(watchlist)
      .where(and(eq(watchlist.userId, userId), eq(watchlist.symbol, upperSymbol)))
      .limit(1);

    if (existing.length > 0) {
      return { success: false, error: 'Stock already in watchlist' };
    }

    await db.insert(watchlist).values({
      id: crypto.randomUUID(),
      userId,
      symbol: upperSymbol,
      company: trimmedCompany,
      addedAt: new Date(),
    });

    return { success: true };
  } catch (err: any) {
    console.error('addToWatchlist error:', err);
    // Check for unique constraint violation
    if (err.message?.includes('UNIQUE constraint') || err.message?.includes('user_symbol_unique')) {
      return { success: false, error: 'Stock already in watchlist' };
    }
    return { success: false, error: 'Failed to add to watchlist' };
  }
}

export async function removeFromWatchlist(symbol: string): Promise<{ success: boolean; error?: string }> {
  try {
    const userId = await getUserIdFromSession();
    if (!userId) {
      return { success: false, error: 'Not authenticated' };
    }

    const db = await getDb();
    const upperSymbol = symbol.trim().toUpperCase();

    // Check if item exists before deleting
    const existing = await db
      .select()
      .from(watchlist)
      .where(and(eq(watchlist.userId, userId), eq(watchlist.symbol, upperSymbol)))
      .limit(1);

    if (existing.length === 0) {
      return { success: false, error: 'Stock not found in watchlist' };
    }

    // Delete the item
    await db
      .delete(watchlist)
      .where(and(eq(watchlist.userId, userId), eq(watchlist.symbol, upperSymbol)));

    return { success: true };
  } catch (err) {
    console.error('removeFromWatchlist error:', err);
    return { success: false, error: 'Failed to remove from watchlist' };
  }
}

export async function getWatchlistWithData(): Promise<StockWithData[]> {
  try {
    const userId = await getUserIdFromSession();
    if (!userId) {
      return [];
    }

    const db = await getDb();
    const items = await db
      .select()
      .from(watchlist)
      .where(eq(watchlist.userId, userId))
      .orderBy(desc(watchlist.addedAt));

    if (items.length === 0) {
      return [];
    }

    // Fetch quote and profile data for all symbols in parallel
    const symbols = items.map((item) => item.symbol);
    const [quotes, profiles] = await Promise.all([
      Promise.all(
        symbols.map(async (symbol) => {
          try {
            const url = `${FINNHUB_BASE_URL}/quote?symbol=${encodeURIComponent(symbol)}&token=${FINNHUB_API_KEY}`;
            const quote = await fetchJSON<QuoteData>(url, 60);
            return { symbol, quote };
          } catch (e) {
            console.error('Error fetching quote for', symbol, e);
            return { symbol, quote: null };
          }
        })
      ),
      Promise.all(
        symbols.map(async (symbol) => {
          try {
            const url = `${FINNHUB_BASE_URL}/stock/profile2?symbol=${encodeURIComponent(symbol)}&token=${FINNHUB_API_KEY}`;
            const profile = await fetchJSON<ProfileData>(url, 3600);
            return { symbol, profile };
          } catch (e) {
            console.error('Error fetching profile for', symbol, e);
            return { symbol, profile: null };
          }
        })
      ),
    ]);

    const quoteMap = new Map(quotes.map(({ symbol, quote }) => [symbol, quote]));
    const profileMap = new Map(profiles.map(({ symbol, profile }) => [symbol, profile]));

    const result: StockWithData[] = items
      .filter((item) => {
        // Skip invalid entries (like URL-encoded {SYMBOL})
        if (item.symbol.includes('%') || item.symbol.includes('{')) {
          console.warn('Skipping invalid symbol:', item.symbol);
          return false;
        }
        return true;
      })
      .map((item) => {
        const quote = quoteMap.get(item.symbol);
        const profile = profileMap.get(item.symbol);
        const currentPrice = quote?.c;
        const changePercent = quote?.dp;
        const marketCap = profile?.marketCapitalization;

        // Handle date conversion - D1 stores timestamps as integers
        let addedAtDate: Date;
        if (item.addedAt instanceof Date) {
          addedAtDate = item.addedAt;
        } else if (typeof item.addedAt === 'number') {
          // D1 timestamp is in seconds, convert to milliseconds
          addedAtDate = new Date(item.addedAt * 1000);
        } else if (typeof item.addedAt === 'string') {
          addedAtDate = new Date(item.addedAt);
        } else {
          addedAtDate = new Date();
        }

        return {
          userId: item.userId,
          symbol: item.symbol,
          company: item.company,
          addedAt: addedAtDate,
          currentPrice,
          changePercent,
          priceFormatted: currentPrice != null ? `$${currentPrice.toFixed(2)}` : 'N/A',
          changeFormatted: changePercent != null
            ? `${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`
            : 'N/A',
          marketCap: marketCap ? formatMarketCap(marketCap) : 'N/A',
          peRatio: 'N/A', // Would need financials endpoint for this
        };
      });

    return result;
  } catch (err) {
    console.error('getWatchlistWithData error:', err);
    return [];
  }
}

function formatMarketCap(value: number): string {
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  return `$${value.toFixed(2)}`;
}
