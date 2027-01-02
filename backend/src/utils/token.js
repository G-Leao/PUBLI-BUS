import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

// tv (tokenVersion) permite revogar sessões antigas quando a senha muda:
// o middleware compara a versão do token com a gravada no usuário.
export function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, tv: user.tokenVersion ?? 0 },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN, algorithm: "HS256" },
  );
}

export function verifySessionToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
}
