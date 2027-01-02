import express from "express";
import cors from "cors";
import helmet from "helmet";
import path from "node:path";
import { fileURLToPath } from "node:url";
import routes from "./routes/index.js";
import { apiLimiter } from "./middlewares/rateLimit.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { notFoundHandler } from "./middlewares/notFoundHandler.js";
import { env, isProduction } from "./config/env.js";
import { UPLOADS_DIR } from "./services/storageService.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const app = express();
app.set("trust proxy", 1);
// Segurança
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

// CORS configurável via FRONTEND_URL (aceita lista separada por vírgula)
const allowedOrigins = env.FRONTEND_URL.split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      // Em desenvolvimento libera qualquer origem localhost.
      if (!isProduction && /^https?:\/\/localhost(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Origem não permitida pelo CORS"), false);
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// Arquivos enviados (storage local de desenvolvimento)
app.use(
  "/uploads",
  express.static(path.resolve(__dirname, "../uploads"), {
    maxAge: "30d",
    immutable: true,
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
      res.setHeader("Content-Disposition", "inline");
    },
  }),
);

// Log básico de requisições
app.use((req, res, next) => {
  if (req.path.startsWith("/uploads")) return next();
  const start = Date.now();
  res.on("finish", () => {
    const ms = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} - ${ms}ms`);
  });
  next();
});

// Respostas da API carregam dados da conta: nunca em cache compartilhado.
app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

// Rate limiting global e rotas da API
app.use("/api", apiLimiter);
app.use("/api", routes);

// 404
app.use(notFoundHandler);

// Tratamento global de erros (sem stack trace em produção)
// eslint-disable-next-line no-unused-vars
app.use(errorHandler);

export default app;
