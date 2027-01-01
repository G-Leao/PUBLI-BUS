/**
 * Regras puras de aprovação de arte.
 *
 * Toda mídia nasce PENDING. Operador ou administrador aprova, pede ajuste ou
 * rejeita, sempre com motivo quando a arte não é aprovada. Campanha só agenda
 * ou ativa com pelo menos uma arte aprovada, e só a arte aprovada entra no ar.
 */
export const MEDIA_APPROVAL_STATUSES = [
  "PENDING",
  "APPROVED",
  "CHANGES_REQUESTED",
  "REJECTED",
];

export const REVIEW_DECISIONS = ["APPROVED", "CHANGES_REQUESTED", "REJECTED"];

const REASON_REQUIRED = new Set(["CHANGES_REQUESTED", "REJECTED"]);

export function validateReview({ decision, reason } = {}) {
  if (!REVIEW_DECISIONS.includes(decision)) {
    throw new Error(
      "Decisão inválida: use APPROVED, CHANGES_REQUESTED ou REJECTED",
    );
  }
  const cleanReason = typeof reason === "string" ? reason.trim() : "";
  if (REASON_REQUIRED.has(decision) && cleanReason.length < 3) {
    throw new Error("Informe o motivo ao pedir ajuste ou rejeitar a arte");
  }
  if (cleanReason.length > 500) {
    throw new Error("Motivo muito longo: use no máximo 500 caracteres");
  }
  return { decision, reason: cleanReason || null };
}

/** Arte aprovada ou rejeitada é decisão final; troca de arquivo volta a PENDING. */
export function assertReviewable(currentStatus) {
  if (currentStatus === "APPROVED" || currentStatus === "REJECTED") {
    throw new Error(
      currentStatus === "APPROVED"
        ? "Esta arte já foi aprovada; envie um novo arquivo para revisar de novo"
        : "Esta arte foi rejeitada; envie um novo arquivo para revisar de novo",
    );
  }
  if (!MEDIA_APPROVAL_STATUSES.includes(currentStatus)) {
    throw new Error(`Status de aprovação desconhecido: ${currentStatus}`);
  }
}

export function approvedMedia(mediaList = []) {
  return mediaList.filter((media) => media.approvalStatus === "APPROVED");
}

/** Agendar ou ativar exige arte aprovada. Rascunho e pausa não exigem. */
export function assertApprovedArt(mediaList, targetStatus) {
  if (targetStatus !== "SCHEDULED" && targetStatus !== "ACTIVE") return;
  if (approvedMedia(mediaList).length === 0) {
    throw new Error(
      "A campanha precisa de pelo menos uma arte aprovada para agendar ou ativar",
    );
  }
}
