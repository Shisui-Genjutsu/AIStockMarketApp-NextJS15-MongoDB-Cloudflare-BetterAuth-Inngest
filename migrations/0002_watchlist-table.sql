-- Migration number: 0002	2025-01-XX

CREATE TABLE IF NOT EXISTS "watchlist" (
    "id" TEXT PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "added_at" INTEGER NOT NULL DEFAULT (strftime('%s','now')),
    FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "user_symbol_unique" ON "watchlist" ("user_id", "symbol");

