// Regras puras de disponibilidade do inventário (Fase A da reformulação).
// Um espaço só pode ter uma reserva por período: campanha agendada, ativa
// ou pausada bloqueia o espaço. Rascunho, encerrada e cancelada não bloqueiam.

export const BLOCKING_CAMPAIGN_STATUSES = ["SCHEDULED", "ACTIVE", "PAUSED"];

export function isBlockingStatus(status) {
  return BLOCKING_CAMPAIGN_STATUSES.includes(status);
}

function toTime(value) {
  if (value === null || value === undefined) return null;
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(time) ? null : time;
}

/** Valida o período de uma reserva. Retorna { start, end } em Date. */
export function validatePeriod(startDate, endDate) {
  const start = toTime(startDate);
  const end = toTime(endDate);
  if (start === null || end === null) {
    throw new Error("Reserva de espaço exige data de início e data de fim");
  }
  if (end < start) {
    throw new Error("Data de fim não pode ser anterior à data de início");
  }
  return { start: new Date(start), end: new Date(end) };
}

/**
 * Dois períodos se cruzam quando um começa antes de o outro terminar.
 * Período sem data (campanha antiga) ocupa o espaço sem prazo, então cruza
 * com qualquer reserva nova.
 */
export function periodsOverlap(aStart, aEnd, bStart, bEnd) {
  const as = toTime(aStart);
  const ae = toTime(aEnd);
  const bs = toTime(bStart);
  const be = toTime(bEnd);
  if (as === null || ae === null || bs === null || be === null) return true;
  return as <= be && bs <= ae;
}

/**
 * Acha conflitos de uma reserva nova contra as reservas existentes do espaço.
 * existing: [{ campaignId, campaignName, status, startDate, endDate }]
 */
export function findConflicts(existing, { startDate, endDate, excludeCampaignId = null }) {
  return existing.filter(
    (item) =>
      item.campaignId !== excludeCampaignId &&
      isBlockingStatus(item.status) &&
      periodsOverlap(startDate, endDate, item.startDate, item.endDate),
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

function dayKey(date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Monta o calendário de um espaço entre from e to, um item por dia:
 * livre, reservado (agendada ou pausada), ocupado (ativa) ou manutenção.
 */
export function buildCalendar({ spaceStatus, reservations, from, to }) {
  const { start, end } = validatePeriod(from, to);
  const days = [];
  const first = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const last = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  for (let time = first; time <= last; time += DAY_MS) {
    const dayStart = new Date(time);
    const dayEnd = new Date(time + DAY_MS - 1);
    let status = "livre";
    let campaignId = null;
    if (spaceStatus === "MAINTENANCE") {
      status = "manutencao";
    } else {
      const hit = reservations.find(
        (item) =>
          isBlockingStatus(item.status) &&
          periodsOverlap(dayStart, dayEnd, item.startDate, item.endDate),
      );
      if (hit) {
        status = hit.status === "ACTIVE" ? "ocupado" : "reservado";
        campaignId = hit.campaignId;
      }
    }
    days.push({ date: dayKey(dayStart), status, campaignId });
  }
  return days;
}
