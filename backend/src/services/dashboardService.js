import { prisma } from "../utils/prisma.js";
import { summarizeOperations } from "./proofOfPlay.js";

/**
 * Totais do dashboard calculados diretamente do banco.
 * Para ADVERTISER, os totais são limitados aos dados do próprio anunciante.
 */
export async function getDashboard(user) {
  const isAdvertiser = user.role === "ADVERTISER";

  const campaignWhere = isAdvertiser
    ? { advertiserId: user.advertiser?.id || "__none__" }
    : {};

  const [totalCampaigns, activeCampaigns, totalBuses, totalAdvertisers, totalImpressions, revenueAgg] =
    await Promise.all([
      prisma.campaign.count({ where: campaignWhere }),
      prisma.campaign.count({
        where: { ...campaignWhere, status: "ACTIVE" },
      }),
      prisma.bus.count(),
      prisma.advertiser.count(),
      prisma.impression.count({
        where: isAdvertiser
          ? { campaign: { advertiserId: user.advertiser?.id || "__none__" } }
          : {},
      }),
      prisma.campaign.aggregate({
        where: {
          ...campaignWhere,
          status: { in: ["ACTIVE", "SCHEDULED", "FINISHED"] },
        },
        _sum: { budget: true },
      }),
    ]);

  return {
    totalCampaigns,
    activeCampaigns,
    totalBuses: isAdvertiser ? 0 : totalBuses,
    totalAdvertisers: isAdvertiser ? (user.advertiser ? 1 : 0) : totalAdvertisers,
    totalImpressions,
    revenue: Number(revenueAgg._sum.budget || 0),
  };
}

/**
 * Painel de operação do operador: tablets pelo último contato, campanhas
 * que começam e terminam nos próximos 7 dias, espaços livres para vender
 * e artes aguardando revisão.
 */
export async function getOperationsPanel() {
  const [tablets, campaigns, spaces, pendingReviews] = await Promise.all([
    prisma.tablet.findMany({
      include: { bus: { select: { id: true, code: true, line: true } } },
      orderBy: { code: "asc" },
    }),
    prisma.campaign.findMany({
      where: { status: { in: ["SCHEDULED", "ACTIVE", "PAUSED"] } },
      select: { id: true, name: true, status: true, startDate: true, endDate: true },
    }),
    prisma.advertisingSpace.findMany({
      include: { bus: { select: { id: true, code: true, line: true } } },
    }),
    prisma.media.count({ where: { approvalStatus: "PENDING" } }),
  ]);
  return summarizeOperations({ tablets, campaigns, spaces, pendingReviews });
}
