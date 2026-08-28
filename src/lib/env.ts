import { z } from "zod";

/**
 * Typed environment access with safe defaults so `next build` works without
 * a configured .env. Secrets are validated at point-of-use instead of boot.
 */
const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  APP_URL: z.string().default("http://localhost:3000"),

  SESSION_SECRET: z.string().optional(),
  CRON_SECRET: z.string().default("dev-only-cron-secret"),

  AI_PROVIDER: z
    .enum(["openai", "anthropic", "gemini", "none"])
    .default("none"),
  AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().optional(),

  MPESA_ENVIRONMENT: z
    .enum(["sandbox", "production", "simulated"])
    .default("simulated"),
  MPESA_CONSUMER_KEY: z.string().optional(),
  MPESA_CONSUMER_SECRET: z.string().optional(),
  MPESA_SHORTCODE: z.string().default("174379"),
  MPESA_PASSKEY: z.string().optional(),
  MPESA_CALLBACK_URL: z.string().optional(),

  SPORTS_DATA_PROVIDER: z
    .enum(["apifootball", "footballdata", "sportmonks", "mock"])
    .default("mock"),
  APIFOOTBALL_KEY: z.string().optional(),
  APIFOOTBALL_BASE_URL: z.string().default("https://v3.football.api-sports.io"),
  FOOTBALLDATA_TOKEN: z.string().optional(),
  FOOTBALLDATA_BASE_URL: z.string().default("https://api.football-data.org/v4"),
  SPORTMONKS_TOKEN: z.string().optional(),
  SPORTMONKS_BASE_URL: z
    .string()
    .default("https://api.sportmonks.com/v3/football"),
});

type Env = z.infer<typeof EnvSchema>;

let cachedEnv: Env | null = null;

export function env(): Env {
  if (!cachedEnv) {
    const parsed = EnvSchema.safeParse(process.env);
    cachedEnv = parsed.success ? parsed.data : EnvSchema.parse({});
  }
  return cachedEnv;
}
