import { prisma } from "../utils/prisma.js";
import { NotFoundError, AppError } from "../utils/AppError.js";
import { buildPlaylist, PLAYLIST_TIME_ZONE } from "./playlist.js";

const TABLET_INCLUDE = {
  bus: true,
  _count: { select: { impressions: true } },
};

export async function listTablets({ page = 1, limit = 100, status, search }) {
  const where = {};
  if (status) where.status = status;
  if (search) {
    where.OR = [
      { code: { contains: search, mode: "insensitive" } },
      { bus: { code: { contains: search, mode: "insensitive" } } },
      { bus: { line: { contains: search, mode: "insensitive" } } },
    ];
  }
  const [rows, total] = await Promise.all([
    prisma.tablet.findMany({
      where,
      include: TABLET_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.tablet.count({ where }),
  ]);
  return { rows, total };
}

export async function getTabletById(id) {
  const tablet = await prisma.tablet.findUnique({
    where: { id },
    include: TABLET_INCLUDE,
  });
  if (!tablet) throw new NotFoundError("Tablet não encontrado");
  return tablet;
}

export async function createTablet(data) {
  return prisma.tablet.create({ data, include: TABLET_INCLUDE });
}

export async function updateTablet(id, data) {
  const existing = await prisma.tablet.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Tablet não encontrado");
  return prisma.tablet.update({ where: { id }, data, include: TABLET_INCLUDE });
}

export async function removeTablet(id) {
  const existing = await prisma.tablet.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Tablet não encontrado");
  await prisma.tablet.delete({ where: { id } });
}

/**
 * Playlist do tablet: campanhas do ônibus dele, agendadas ou ativas, no
 * período, dentro da janela de horário e com arte aprovada, já ordenadas
 * para tocar. Sincronizar também marca o tablet como visto agora.
 * `at` opcional em ISO permite conferir a playlist de outro horário.
 */
export async function getTabletPlaylist(id, at) {
  const tablet = await prisma.tablet.findUnique({
    where: { id },
    include: { bus: true },
  });
  if (!tablet) throw new NotFoundError("Tablet não encontrado");

  const now = at ? new Date(at) : new Date();
  if (Number.isNaN(now.getTime())) {
    throw new AppError("Parâmetro at precisa ser uma data ISO válida", 422);
  }

  let items = [];
  if (tablet.busId && tablet.status !== "MAINTENANCE") {
    const campaigns = await prisma.campaign.findMany({
      where: {
        status: { in: ["SCHEDULED", "ACTIVE"] },
        OR: [
          { campaignBuses: { some: { busId: tablet.busId } } },
          {
            campaignSpaces: {
              some: { advertisingSpace: { busId: tablet.busId } },
            },
          },
        ],
      },
      include: { media: { orderBy: { createdAt: "asc" } } },
    });
    items = buildPlaylist(campaigns, now);
  }

  if (!at) {
    await prisma.tablet.update({
      where: { id },
      data: {
        lastSeenAt: new Date(),
        ...(tablet.status === "MAINTENANCE" ? {} : { status: "ONLINE" }),
      },
    });
  }

  return {
    tablet: {
      id: tablet.id,
      code: tablet.code,
      status: tablet.status,
      bus: tablet.bus
        ? { id: tablet.bus.id, code: tablet.bus.code, line: tablet.bus.line }
        : null,
    },
    generatedAt: now.toISOString(),
    timeZone: PLAYLIST_TIME_ZONE,
    totalDurationSeconds: items.reduce((sum, i) => sum + i.durationSeconds, 0),
    items,
  };
}

/** Atualiza lastSeenAt e marca o tablet ONLINE quando recebe uma exibição. */
export async function touchTablet(id) {
  return prisma.tablet.update({
    where: { id },
    data: { lastSeenAt: new Date(), status: "ONLINE" },
  });
}