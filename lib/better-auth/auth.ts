import { betterAuth } from "better-auth";
import { withCloudflare } from "better-auth-cloudflare";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous, openAPI } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/actions";
import { getCloudflareContext } from "@opennextjs/cloudflare";

const baseOptions = {
    secret: process.env.BETTER_AUTH_SECRET,
    baseURL: process.env.BETTER_AUTH_URL,
    emailAndPassword: {
        enabled: true,
        disableSignUp: false,
        requireEmailVerification: false,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        autoSignIn: true,
    },
};

const runtimePlugins = [nextCookies(), openAPI(), anonymous()];

type AuthInstance = Awaited<ReturnType<typeof authBuilder>>;
let authInstance: AuthInstance | null = null;

async function authBuilder() {
    const context = await getCloudflareContext({ async: true }).catch(() => null);

    if (!context?.env?.tickerD1) {
        throw new Error(
            "Cloudflare D1 binding `tickerD1` is unavailable. Ensure you're running under `wrangler dev` or have called `initOpenNextCloudflareForDev()` during local development."
        );
    }

    const dbInstance = await getDb();

    return betterAuth(
        withCloudflare(
            {
                autoDetectIpAddress: true,
                geolocationTracking: true,
                cf: context.cf,
                d1: {
                    db: dbInstance,
                    options: {
                        usePlural: true,
                        debugLogs: true,
                    },
                },
                kv: context.env.tickerKv as any,
                r2: context.env.tickerR2
                    ? {
                        bucket: context.env.tickerR2 as any,
                        maxFileSize: 2 * 1024 * 1024,
                        allowedTypes: [".jpg", ".jpeg", ".png", ".gif"],
                        additionalFields: {
                            category: { type: "string", required: false },
                            isPublic: { type: "boolean", required: false },
                            description: { type: "string", required: false },
                        },
                    }
                    : undefined,
            },
            {
                ...baseOptions,
                rateLimit: {
                    enabled: true,
                    window: 60,
                    max: 100,
                    customRules: {
                        "/sign-in/email": {
                            window: 60,
                            max: 100,
                        },
                        "/sign-in/social": {
                            window: 60,
                            max: 100,
                        },
                    },
                },
                plugins: runtimePlugins,
            }
        )
    );
}

export async function initAuth() {
    if (!authInstance) {
        authInstance = await authBuilder();
    }

    return authInstance;
}

export const auth = betterAuth({
    ...withCloudflare(
        {
            autoDetectIpAddress: true,
            geolocationTracking: true,
            cf: {},
            r2: {
                bucket: {} as any,
                additionalFields: {
                    category: { type: "string", required: false },
                    isPublic: { type: "boolean", required: false },
                    description: { type: "string", required: false },
                },
            },
        },
        {
            ...baseOptions,
            plugins: [openAPI(), anonymous()],
        }
    ),
    database: drizzleAdapter(process.env.DATABASE as any, {
        provider: "sqlite",
        usePlural: true,
        debugLogs: true,
    }),
});

