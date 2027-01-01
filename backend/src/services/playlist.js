/**
 * Playlist do tablet: campanha aprovada, no período e dentro da janela de
 * horário entra na ordem de exibição daquele ônibus.
 *
 * Janela de horário é opcional. Sem janela, a campanha toca o dia todo.
 * Com janela, displayStartTime e displayEndTime vêm em "HH:MM" no fuso da
 * operação (America/Sao_Paulo) e displayWeekdays guarda os dias da semana
 * em que a janela abre (0 domingo até 6 sábado, vazio é todo dia).
 * Janela que cruza a meia-noite, como 22:00 até 02:00, pertence ao dia em
 * que abriu: sábado 01:00 ainda é a janela de sexta.
 */

export const PLAYLIST_TIME_ZONE = "America/Sao_Paulo";
export const PLAYABLE_CAMPAIGN_STATUSES = ["SCHEDULED", "ACTIVE"];

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTimeToMinutes(value) {
  if (value === null || value === undefined || value === "") return null;
  const match = TIME_PATTERN.exec(String(value).trim());
  if (!match) return undefined;
  return Number(match[1]) * 60 + Number(match[2]);
}

/**
 * Valida e normaliza a janela vinda da API. Devolve os campos prontos para
 * gravar ou lança Error com a causa, que a camada de serviço vira 422.
 */
export function normalizeDisplayWindow({
  displayStartTime,
  displayEndTime,
  displayWeekdays,
} = {}) {
  const start = parseTimeToMinutes(displayStartTime);
  const end = parseTimeToMinutes(displayEndTime);
  if (start === undefined || end === undefined) {
    throw new Error("Janela de horário precisa estar no formato HH:MM");
  }
  if ((start === null) !== (end === null)) {
    throw new Error("Janela de horário precisa de início e fim juntos");
  }
  if (start !== null && start === end) {
    throw new Error("Janela de horário com início igual ao fim não exibe nada");
  }

  let weekdays = [];
  if (displayWeekdays !== undefined && displayWeekdays !== null) {
    if (!Array.isArray(displayWeekdays)) {
      throw new Error("Dias da janela precisam ser uma lista de 0 a 6");
    }
    for (const day of displayWeekdays) {
      if (!Number.isInteger(day) || day < 0 || day > 6) {
        throw new Error("Dias da janela precisam ser números de 0 a 6");
      }
    }
    weekdays = [...new Set(displayWeekdays)].sort((a, b) => a - b);
  }
  if (start === null && weekdays.length) {
    throw new Error("Dias da semana só fazem sentido com janela de horário");
  }

  return {
    displayStartTime: start === null ? null : displayStartTime.trim(),
    displayEndTime: end === null ? null : displayEndTime.trim(),
    displayWeekdays: weekdays,
  };
}

/** Minuto do dia e dia da semana de um instante no fuso da operação. */
export function localMoment(date, timeZone = PLAYLIST_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const weekdays = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    weekday: weekdays[get("weekday")],
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export function isWithinDisplayWindow(campaign, moment) {
  const start = parseTimeToMinutes(campaign.displayStartTime);
  const end = parseTimeToMinutes(campaign.displayEndTime);
  if (start === null || end === null) return true;
  if (start === undefined || end === undefined || start === end) return false;

  const days = campaign.displayWeekdays || [];
  const opensOn = (weekday) => !days.length || days.includes(weekday);
  const { minutes, weekday } = moment;

  if (start < end) {
    return opensOn(weekday) && minutes >= start && minutes < end;
  }
  // Cruzou a meia-noite: antes do fim, a janela abriu no dia anterior.
  if (minutes >= start) return opensOn(weekday);
  if (minutes < end) return opensOn((weekday + 6) % 7);
  return false;
}

function withinPeriod(campaign, now) {
  const start = campaign.startDate ? new Date(campaign.startDate) : null;
  const end = campaign.endDate ? new Date(campaign.endDate) : null;
  if (start && now < start) return false;
  // endDate gravada como data do último dia: vale até o fim daquele dia UTC,
  // mesmo critério que o Player já usava comparando só a data.
  if (end && now.getTime() > end.getTime() + 24 * 60 * 60 * 1000 - 1) {
    return false;
  }
  return true;
}

/**
 * Monta a playlist ordenada: campanhas agendadas ou ativas, no período,
 * dentro da janela e com pelo menos uma arte aprovada. Cada arte aprovada
 * vira um item, com a duração dela ou a da campanha.
 */
export function buildPlaylist(campaigns, now = new Date()) {
  const moment = localMoment(now);
  const playable = (campaigns || [])
    .filter((c) => PLAYABLE_CAMPAIGN_STATUSES.includes(c.status))
    .filter((c) => withinPeriod(c, now))
    .filter((c) => isWithinDisplayWindow(c, moment))
    .map((c) => ({
      campaign: c,
      media: (c.media || []).filter((m) => m.approvalStatus === "APPROVED"),
    }))
    .filter(({ media }) => media.length)
    .sort((a, b) => {
      const startA = a.campaign.startDate
        ? new Date(a.campaign.startDate).getTime()
        : 0;
      const startB = b.campaign.startDate
        ? new Date(b.campaign.startDate).getTime()
        : 0;
      if (startA !== startB) return startA - startB;
      return (
        new Date(a.campaign.createdAt || 0).getTime() -
        new Date(b.campaign.createdAt || 0).getTime()
      );
    });

  const items = [];
  for (const { campaign, media } of playable) {
    for (const item of media) {
      items.push({
        position: items.length + 1,
        campaignId: campaign.id,
        campaignName: campaign.name,
        mediaId: item.id,
        fileUrl: item.fileUrl,
        fileType: item.fileType,
        durationSeconds:
          item.durationSeconds || campaign.durationSeconds || 10,
        displayStartTime: campaign.displayStartTime || null,
        displayEndTime: campaign.displayEndTime || null,
        displayWeekdays: campaign.displayWeekdays || [],
      });
    }
  }
  return items;
}
