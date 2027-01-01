import { prisma } from "../utils/prisma.js";
import { NotFoundError, AppError } from "../utils/AppError.js";
import { BLOCKING_CAMPAIGN_STATUSES, buildCalendar, validatePeriod } from "./availability.js";

const SPACE_INCLUDE = {
  bus: true,
  _count: { select: { campaignSpaces: true } },
};

function normalizeSpace(data) {
  const { price, ...rest } = data;
  return {
    ...rest,
    ...(price !== undefined ? { price: String(price) } : {}),
  };
}

export async function listSpaces({ page = 1, limit = 100, status, busId, search }) {
  const where = {};
  if (status) where.status = status;
  if (busId) where.busId = busId;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { type: { contains: search, mode: "insensitive" } },
    ];
  }
  const [rows, total] = await Promise.all([
    prisma.advertisingSpace.findMany({
      where,
      include: SPACE_INCLUDE,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.advertisingSpace.count({ where }),
  ]);
  return { rows, total };
}

export async function getSpaceById(id) {
  const space = await prisma.advertisingSpace.findUnique({
    where: { id },
    include: SPACE_INCLUDE,
  });
  if (!space) throw new NotFoundError("Espaço publicitário não encontrado");
  return space;
}

export async function createSpace(data) {
  const payload = {
    ...data,
    price: data.price !== undefined ? data.price : "0",
  };
  return prisma.advertisingSpace.create({
    data: { ...payload, price: String(payload.price) },
    include: SPACE_INCLUDE,
  });
}

export async function updateSpace(id, data) {
  const existing = await prisma.advertisingSpace.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Espaço publicitário não encontrado");
  const payload = { ...data, ...(data.price !== undefined ? { price: String(data.price) } : {}) };
  return prisma.advertisingSpace.update({ where: { id }, data: payload, include: SPACE_INCLUDE });
}

export async function removeSpace(id) {
  const existing = await prisma.advertisingSpace.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError("Espaço publicitário não encontrado");
  await prisma.advertisingSpace.delete({ where: { id } });
}

/**
 * Calendário de disponibilidade de um espaço entre from e to.
 * Sem período na consulta, mostra os próximos 30 dias.
 */
export async function getSpaceAvailability(id, { from, to } = {}) {
  const space = await getSpaceById(id);
  const start = from ? new Date(from) : new Date();
  const end = to ? new Date(to) : new Date(start.getTime() + 29 * 24 * 60 * 60 * 1000);
  let period;
  try {
    period = validatePeriod(start, end);
  } catch (error) {
    throw new AppError(error.message, 422);
  }
  if ((period.end - period.start) / (24 * 60 * 60 * 1000) > 366) {
    throw new AppError("Calendário de disponibilidade aceita no máximo 366 dias por consulta", 422);
  }

  const links = await prisma.campaignSpace.findMany({
    where: {
      advertisingSpaceId: id,
      campaign: { status: { in: BLOCKING_CAMPAIGN_STATUSES } },
    },
    include: { campaign: true },
  });
  const reservations = links.map((link) => ({
    campaignId: link.campaign.id,
    campaignName: link.campaign.name,
    status: link.campaign.status,
    startDate: link.campaign.startDate,
    endDate: link.campaign.endDate,
  }));

  return {
    space: { id: space.id, name: space.name, type: space.type, status: space.status, bus: space.bus },
    from: period.start.toISOString().slice(0, 10),
    to: period.end.toISOString().slice(0, 10),
    reservations,
    days: buildCalendar({ spaceStatus: space.status, reservations, from: period.start, to: period.end }),
  };
}

export { normalizeSpace };