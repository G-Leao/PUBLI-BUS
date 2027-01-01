/**
 * Prova de exibição e painel de operação.
 *
 * A prova resume as impressões registradas por dia, linha, ônibus e tablet,
 * no fuso da operação, e exporta em CSV que não vira fórmula na planilha.
 * O painel classifica tablet pelo último contato: online no cadastro mas
 * sem contato há mais de 15 minutos conta como offline de verdade.
 */

export const OPERATION_TIME_ZONE = "America/Sao_Paulo";
export const TABLET_STALE_MINUTES = 15;

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: OPERATION_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function operationDay(date) {
  return dayFormatter.format(new Date(date));
}

function bucket(map, key, label, durationSeconds) {
  const current = map.get(key) || {
    key,
    label,
    impressions: 0,
    durationSeconds: 0,
  };
  current.impressions += 1;
  current.durationSeconds += Number(durationSeconds) || 0;
  map.set(key, current);
}

/**
 * rows: impressões com startedAt, durationSeconds, campaign {id, name} e
 * tablet {id, code, bus {id, code, line} ou null}.
 */
export function summarizeProofOfPlay(rows) {
  const byDay = new Map();
  const byLine = new Map();
  const byBus = new Map();
  const byTablet = new Map();
  const byCampaign = new Map();
  let totalDurationSeconds = 0;

  for (const row of rows || []) {
    const duration = Number(row.durationSeconds) || 0;
    totalDurationSeconds += duration;
    const day = operationDay(row.startedAt);
    bucket(byDay, day, day, duration);
    const bus = row.tablet?.bus || null;
    bucket(byLine, bus?.line || "Sem linha", bus?.line || "Sem linha", duration);
    bucket(
      byBus,
      bus?.id || "sem-onibus",
      bus ? bus.code : "Sem ônibus",
      duration,
    );
    bucket(
      byTablet,
      row.tablet?.id || "sem-tablet",
      row.tablet?.code || "Sem tablet",
      duration,
    );
    bucket(
      byCampaign,
      row.campaign?.id || "sem-campanha",
      row.campaign?.name || "Sem campanha",
      duration,
    );
  }

  const sorted = (map) =>
    [...map.values()].sort((a, b) => String(a.key).localeCompare(String(b.key)));
  const byImpressions = (map) =>
    [...map.values()].sort((a, b) => b.impressions - a.impressions);

  return {
    totalImpressions: (rows || []).length,
    totalDurationSeconds,
    byDay: sorted(byDay),
    byLine: byImpressions(byLine),
    byBus: byImpressions(byBus),
    byTablet: byImpressions(byTablet),
    byCampaign: byImpressions(byCampaign),
  };
}

function csvCell(value) {
  let text = value === null || value === undefined ? "" : String(value);
  // Célula que começa com sinal de fórmula vira texto, não comando.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function proofOfPlayCsv(rows) {
  const header = [
    "data",
    "horario",
    "campanha",
    "tablet",
    "onibus",
    "linha",
    "duracao_segundos",
  ];
  const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
    timeZone: OPERATION_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const lines = [header.join(";")];
  for (const row of rows || []) {
    lines.push(
      [
        operationDay(row.startedAt),
        timeFormatter.format(new Date(row.startedAt)),
        row.campaign?.name || "",
        row.tablet?.code || "",
        row.tablet?.bus?.code || "",
        row.tablet?.bus?.line || "",
        Number(row.durationSeconds) || 0,
      ]
        .map(csvCell)
        .join(";"),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}

export function effectiveTabletStatus(tablet, now = new Date()) {
  if (tablet.status === "MAINTENANCE") return "MAINTENANCE";
  if (!tablet.lastSeenAt) return "OFFLINE";
  const ageMinutes =
    (now.getTime() - new Date(tablet.lastSeenAt).getTime()) / 60000;
  return ageMinutes <= TABLET_STALE_MINUTES ? "ONLINE" : "OFFLINE";
}

export function summarizeOperations(
  { tablets = [], campaigns = [], spaces = [], pendingReviews = 0 },
  now = new Date(),
) {
  const horizon = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const inHorizon = (value) => {
    if (!value) return false;
    const date = new Date(value);
    return date >= now && date <= horizon;
  };

  const tabletRows = tablets.map((tablet) => ({
    id: tablet.id,
    code: tablet.code,
    status: tablet.status,
    effectiveStatus: effectiveTabletStatus(tablet, now),
    lastSeenAt: tablet.lastSeenAt || null,
    bus: tablet.bus
      ? { id: tablet.bus.id, code: tablet.bus.code, line: tablet.bus.line }
      : null,
  }));

  return {
    generatedAt: now.toISOString(),
    tablets: {
      total: tabletRows.length,
      online: tabletRows.filter((t) => t.effectiveStatus === "ONLINE").length,
      offline: tabletRows.filter((t) => t.effectiveStatus === "OFFLINE").length,
      maintenance: tabletRows.filter((t) => t.effectiveStatus === "MAINTENANCE")
        .length,
      items: tabletRows,
    },
    campaigns: {
      startingNext7Days: campaigns
        .filter((c) => inHorizon(c.startDate))
        .map((c) => ({ id: c.id, name: c.name, status: c.status, startDate: c.startDate })),
      endingNext7Days: campaigns
        .filter((c) => inHorizon(c.endDate))
        .map((c) => ({ id: c.id, name: c.name, status: c.status, endDate: c.endDate })),
    },
    spaces: {
      free: spaces.filter((s) => s.status === "AVAILABLE").length,
      items: spaces
        .filter((s) => s.status === "AVAILABLE")
        .map((s) => ({
          id: s.id,
          name: s.name,
          type: s.type,
          bus: s.bus ? { id: s.bus.id, code: s.bus.code, line: s.bus.line } : null,
        })),
    },
    pendingReviews,
  };
}
