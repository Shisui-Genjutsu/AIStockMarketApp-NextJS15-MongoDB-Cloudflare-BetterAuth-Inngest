import { integer, sqliteTable, text, unique } from "drizzle-orm/sqlite-core";
import { users } from "./auth.schema";

export const watchlist = sqliteTable("watchlist", {
    id: text("id").primaryKey(),
    userId: text("user_id")
        .notNull()
        .references(() => users.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    company: text("company").notNull(),
    addedAt: integer("added_at", { mode: "timestamp" })
        .$defaultFn(() => new Date())
        .notNull(),
}, (table) => ({
    userIdSymbolUnique: unique("user_symbol_unique").on(table.userId, table.symbol),
}));

