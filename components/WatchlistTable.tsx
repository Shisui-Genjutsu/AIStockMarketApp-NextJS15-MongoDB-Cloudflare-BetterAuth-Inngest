"use client";

import Link from "next/link";
import WatchlistButton from "./WatchlistButton";

function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function WatchlistTable({ watchlist }: WatchlistTableProps) {
  const getChangeColor = (changePercent?: number) => {
    if (changePercent === undefined) return "text-gray-400";
    return changePercent >= 0 ? "text-green-400" : "text-red-400";
  };

  return (
    <div className="border border-gray-800 rounded-lg overflow-hidden bg-gray-900/50">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-800/50 border-b border-gray-800">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Symbol
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Company
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                Price
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                Change
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-400 uppercase tracking-wider">
                Market Cap
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                Added
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-400 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {watchlist.map((item) => (
              <tr
                key={item.symbol}
                className="hover:bg-gray-800/30 transition-colors"
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <Link
                    href={`/stocks/${item.symbol}`}
                    className="text-white font-semibold hover:text-yellow-400 transition-colors"
                  >
                    {item.symbol}
                  </Link>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-300">{item.company}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <div className="text-sm font-medium text-white">
                    {item.priceFormatted}
                  </div>
                </td>
                <td className={`px-6 py-4 whitespace-nowrap text-right ${getChangeColor(item.changePercent)}`}>
                  <div className="text-sm font-medium">
                    {item.changeFormatted}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <div className="text-sm text-gray-300">{item.marketCap}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-400">
                    {formatDate(item.addedAt)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <div className="flex items-center justify-center gap-2">
                    <WatchlistButton
                      symbol={item.symbol}
                      company={item.company}
                      isInWatchlist={true}
                      type="icon"
                    />
                    <Link
                      href={`/stocks/${item.symbol}`}
                      className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                    >
                      View
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

