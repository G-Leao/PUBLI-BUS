import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL é obrigatória"),
  JWT_SECRET: z
    .string()
    .min(16, "JWT_SECRET deve ter pelo menos 16 caracteres"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  FRONTEND_URL: z.string().default("http://localhost:5173"),
  API_URL: z.string().default("http://localhost:4000"),
  MAX_FILE_SIZE_MB: z.coerce.number().default(50),
  STORAGE_DRIVER: z.enum(["local", "supabase"]).default("local"),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_BUCKET: z.string().optional(),
  RATE_LIMIT_MAX: z.coerce.number().default(300),
  RATE_LIMIT_AUTH_MAX: z.coerce.number().default(20),
  RATE_LIMIT_OTP_MAX: z.coerce.number().default(10),
  // AUTH_DEV_MODE: em dev devolve devOtp/devResetLink nas respuestas.
  // Default: true em development/test, false em production.
  AUTH_DEV_MODE: z
    .preprocess(
      (v) =>
        v === undefined || v === ""
          ? undefined
          : String(v).toLowerCase() === "true" || String(v) === "1",
      z.boolean().optional(),
    ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    "❌ Variáveis de ambiente inválidas:",
    JSON.stringify(parsed.error.flatten().fieldErrors, null, 2),
  );
  process.exit(1);
}

export const env = parsed.data;

if (env.NODE_ENV === "production") {
  const secret = env.JWT_SECRET;
  const placeholder = /troque|change|exemplo|example|publibus-secret|segredo/i.test(secret);
  if (secret.length < 32 || placeholder) {
    console.error(
      "JWT_SECRET de produção precisa ter pelo menos 32 caracteres e não pode ser o valor de exemplo.",
    );
    process.exit(1);
  }
  for (const [name, value] of [["FRONTEND_URL", env.FRONTEND_URL], ["API_URL", env.API_URL]]) {
    const first = value.split(",")[0].trim();
    if (first.startsWith("http://") && !/localhost|127\.0\.0\.1/.test(first)) {
      console.error(`${name} de produção precisa usar HTTPS fora de localhost.`);
      process.exit(1);
    }
  }
}

export const isProduction = env.NODE_ENV === "production";

/**
 * Controla el modo dev/prod de autenticación leyendo AUTH_DEV_MODE en tiempo
 * de llamada (permite alternarlo en tests). Default: dev fuera de producción.
 */
export function isAuthDevMode() {
  // Em produção o modo dev nunca é ligado, mesmo com AUTH_DEV_MODE=true:
  // OTP e link de redefinição não podem sair na resposta nem no log.
  if (isProduction) return false;
  const raw = process.env.AUTH_DEV_MODE;
  if (raw !== undefined && raw !== "") {
    return String(raw).toLowerCase() === "true" || String(raw) === "1";
  }
  return !isProduction;
}