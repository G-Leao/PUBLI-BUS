import { prisma } from "../utils/prisma.js";
import { NotFoundError, AppError } from "../utils/AppError.js";
import { storageService } from "./storageService.js";
import { getCampaignById } from "./campaignService.js";
import { validateReview, assertReviewable } from "./mediaApproval.js";

const REVIEW_INCLUDE = {
  reviews: {
    orderBy: { createdAt: "desc" },
    include: { reviewer: { select: { id: true, name: true, role: true } } },
  },
  reviewedBy: { select: { id: true, name: true, role: true } },
};

/** Cria a mídia pendente e registra o envio no histórico, na mesma transação. */
async function createPendingMedia(data, user) {
  return prisma.$transaction(async (tx) => {
    const media = await tx.media.create({
      data: { ...data, approvalStatus: "PENDING" },
    });
    await tx.mediaReview.create({
      data: { mediaId: media.id, reviewerId: user?.id ?? null, decision: "SUBMITTED" },
    });
    return tx.media.findUnique({ where: { id: media.id }, include: REVIEW_INCLUDE });
  });
}

export async function listMediaByCampaign(campaignId, user) {
  // Verifica acesso à campanha (lança 404 para ADVERTISER sem permissão).
  await getCampaignById(campaignId, user);
  return prisma.media.findMany({
    where: { campaignId },
    orderBy: { createdAt: "asc" },
    include: REVIEW_INCLUDE,
  });
}

export async function createMediaFromUpload(campaignId, { file, metadata }, user) {
  await getCampaignById(campaignId, user);

  if (metadata) {
    const { fileName, fileUrl, fileType, fileSize, durationSeconds } = metadata;
    if (!fileUrl) {
      throw new AppError("fileUrl é obrigatório no metadata", 422);
    }
    return createPendingMedia(
      {
        campaignId,
        fileName: fileName || "media",
        fileUrl,
        fileType: fileType || "application/octet-stream",
        fileSize: Number(fileSize || 0) || 0,
        durationSeconds: durationSeconds ? Number(durationSeconds) : null,
      },
      user,
    );
  }

  if (!file) {
    throw new AppError("Envie um arquivo (campo `file`) ou metadados JSON", 422);
  }

  const stored = await storageService.upload({
    buffer: file.buffer,
    mimetype: file.mimetype,
    originalName: file.originalname,
  });

  return createPendingMedia(
    {
      campaignId,
      fileName: stored.fileName,
      fileUrl: stored.fileUrl,
      fileType: stored.fileType,
      fileSize: stored.fileSize,
      durationSeconds: metadata?.durationSeconds
        ? Number(metadata.durationSeconds)
        : null,
    },
    user,
  );
}

/** Fila de artes aguardando revisão, para operador e administrador. */
export async function listPendingReviews() {
  return prisma.media.findMany({
    where: { approvalStatus: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      ...REVIEW_INCLUDE,
      campaign: {
        select: {
          id: true,
          name: true,
          status: true,
          advertiser: {
            include: {
              company: true,
              user: { select: { id: true, name: true, email: true } },
            },
          },
        },
      },
    },
  });
}

/**
 * Aprova, pede ajuste ou rejeita a arte. Motivo é obrigatório quando a arte
 * não é aprovada. A decisão e o histórico são gravados na mesma transação.
 */
export async function reviewMedia(id, payload, user) {
  let review;
  try {
    review = validateReview(payload);
    const media = await prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundError("Mídia não encontrada");
    assertReviewable(media.approvalStatus);
  } catch (error) {
    if (error instanceof NotFoundError) throw error;
    throw new AppError(error.message, 422);
  }

  return prisma.$transaction(async (tx) => {
    await tx.media.update({
      where: { id },
      data: {
        approvalStatus: review.decision,
        reviewReason: review.reason,
        reviewedAt: new Date(),
        reviewedById: user.id,
      },
    });
    await tx.mediaReview.create({
      data: {
        mediaId: id,
        reviewerId: user.id,
        decision: review.decision,
        reason: review.reason,
      },
    });
    return tx.media.findUnique({ where: { id }, include: REVIEW_INCLUDE });
  });
}

/** Histórico completo de envio e decisões de uma arte. */
export async function listMediaReviews(id, user) {
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) throw new NotFoundError("Mídia não encontrada");
  await getCampaignById(media.campaignId, user);
  return prisma.mediaReview.findMany({
    where: { mediaId: id },
    orderBy: { createdAt: "desc" },
    include: { reviewer: { select: { id: true, name: true, role: true } } },
  });
}

export async function deleteMedia(id, user) {
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media) throw new NotFoundError("Mídia não encontrada");

  await getCampaignById(media.campaignId, user);

  await storageService.delete(media.fileUrl);
  await prisma.media.delete({ where: { id } });
}