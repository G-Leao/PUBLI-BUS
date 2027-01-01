import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateReview,
  assertReviewable,
  approvedMedia,
  assertApprovedArt,
} from "./mediaApproval.js";

test("aprovar não exige motivo e limpa espaços", () => {
  assert.deepEqual(validateReview({ decision: "APPROVED" }), {
    decision: "APPROVED",
    reason: null,
  });
  assert.equal(
    validateReview({ decision: "APPROVED", reason: "  ok  " }).reason,
    "ok",
  );
});

test("pedir ajuste e rejeitar exigem motivo", () => {
  assert.throws(
    () => validateReview({ decision: "CHANGES_REQUESTED" }),
    /motivo/,
  );
  assert.throws(() => validateReview({ decision: "REJECTED", reason: " " }), /motivo/);
  assert.equal(
    validateReview({ decision: "REJECTED", reason: "Texto ilegível" }).reason,
    "Texto ilegível",
  );
});

test("decisão inválida e motivo longo são recusados", () => {
  assert.throws(() => validateReview({ decision: "PENDING" }), /inválida/);
  assert.throws(
    () => validateReview({ decision: "APPROVED", reason: "x".repeat(501) }),
    /500/,
  );
});

test("arte pendente ou com ajuste pedido pode ser revisada", () => {
  assert.doesNotThrow(() => assertReviewable("PENDING"));
  assert.doesNotThrow(() => assertReviewable("CHANGES_REQUESTED"));
});

test("arte aprovada ou rejeitada é decisão final", () => {
  assert.throws(() => assertReviewable("APPROVED"), /já foi aprovada/);
  assert.throws(() => assertReviewable("REJECTED"), /rejeitada/);
});

test("só arte aprovada conta para entrar no ar", () => {
  const list = [
    { approvalStatus: "PENDING" },
    { approvalStatus: "APPROVED" },
    { approvalStatus: "REJECTED" },
  ];
  assert.equal(approvedMedia(list).length, 1);
  assert.doesNotThrow(() => assertApprovedArt(list, "ACTIVE"));
  assert.throws(
    () => assertApprovedArt([{ approvalStatus: "PENDING" }], "SCHEDULED"),
    /arte aprovada/,
  );
  assert.throws(() => assertApprovedArt([], "ACTIVE"), /arte aprovada/);
});

test("rascunho e pausa não exigem arte aprovada", () => {
  assert.doesNotThrow(() => assertApprovedArt([], "DRAFT"));
  assert.doesNotThrow(() => assertApprovedArt([], "PAUSED"));
});
