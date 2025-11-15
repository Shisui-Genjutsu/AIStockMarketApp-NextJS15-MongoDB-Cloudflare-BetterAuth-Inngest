import * as authSchema from "./auth.schema";
import * as watchlistSchema from "./watchlist.schema";

// Combine all schemas here for migrations
export const schema = {
    ...authSchema,
    ...watchlistSchema,
} as const;