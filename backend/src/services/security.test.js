import test from "node:test";
import assert from "node:assert/strict";
import { normalizePagination } from "../utils/pagination.js";
import { hasValidSignature } from "../utils/fileSignature.js";

test("paginação negativa ou gigante é limitada", () => {
  assert.deepEqual(normalizePagination(-5, -1), { page: 1, limit: 1, skip: 0, take: 1 });
  const big = normalizePagination(1, 100000);
  assert.equal(big.limit, 100);
  assert.equal(normalizePagination("abc", "xyz").page, 1);
});

test("script disfarçado de imagem é recusado pela assinatura", () => {
  const script = Buffer.from("<script>alert(1)</script>padding");
  assert.equal(hasValidSignature(script, "image/png"), false);
  assert.equal(hasValidSignature(script, "image/jpeg"), false);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(16)]);
  assert.equal(hasValidSignature(png, "image/png"), true);
  const mp4 = Buffer.concat([Buffer.alloc(4), Buffer.from("ftypisom"), Buffer.alloc(8)]);
  assert.equal(hasValidSignature(mp4, "video/mp4"), true);
  assert.equal(hasValidSignature(mp4, "image/png"), false);
});
