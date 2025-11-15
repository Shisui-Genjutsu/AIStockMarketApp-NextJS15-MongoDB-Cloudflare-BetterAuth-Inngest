import { getWatchlistWithData } from "@/lib/actions/watchlist.actions";
import WatchlistTable from "@/components/WatchlistTable";
import SearchCommand from "@/components/SearchCommand";
import Link from "next/link";

// Force dynamic rendering since we use headers() for authentication
export const dynamic = 'force-dynamic';

export default async function WatchlistPage() {
  const watchlist = await getWatchlistWithData();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white">My Watchlist</h1>
          <p className="text-gray-400 mt-1">
            Track your favorite stocks and monitor their performance
          </p>
        </div>
        <SearchCommand renderAs="button" label="Add Stock" initialStocks={[]} />
      </div>

      {watchlist.length === 0 ? (
        <div className="text-center py-12 border border-gray-800 rounded-lg bg-gray-900/50">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="mx-auto h-12 w-12 text-gray-500 mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 6v6m0 0v6m0-6h6m-6 0H6"
            />
          </svg>
          <h3 className="text-lg font-semibold text-white mb-2">Your watchlist is empty</h3>
          <p className="text-gray-400 mb-4">
            Start building your watchlist by searching for stocks to add
          </p>
          <SearchCommand renderAs="button" label="Add Your First Stock" initialStocks={[]} />
        </div>
      ) : (
        <WatchlistTable watchlist={watchlist} />
      )}
    </div>
  );
}

