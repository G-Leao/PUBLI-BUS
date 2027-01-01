import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeDisplayWindow,
  isWithinDisplayWindow,
  buildPlaylist,
} from "./playlist.js";

// 2027-01-01 é sexta. 15:00 UTC são 12:00 em America/Sao_Paulo.
const fridayNoon = new Date("2027-01-01T15:00:00Z");

function campaign(overrides = {}) {
  return {
    id: "c1",
    name: "Campanha",
    status: "ACTIVE",
    startDate: null,
    endDate: null,
    durationSeconds: 15,
    displayStartTime: null,
    displayEndTime: null,
    displayWeekdays: [],
    createdAt: "2027-01-01T00:00:00Z",
    media: [
      {
        id: "m1",
        fileUrl: "https://exemplo.test/arte.jpg",
        fileType: "image/jpeg",
        durationSeconds: null,
        approvalStatus: "APPROVED",
      },
    ],
    ...overrides,
  };
}

test("janela válida normaliza dias sem repetir e ordenados", () => {
  assert.deepEqual(
    normalizeDisplayWindow({
      displayStartTime: "07:00",
      displayEndTime: "09:30",
      displayWeekdays: [5, 1, 1, 3],
    }),
    {
      displayStartTime: "07:00",
      displayEndTime: "09:30",
      displayWeekdays: [1, 3, 5],
    },
  );
});

test("janela incompleta, igual ou fora do formato é recusada", () => {
  assert.throws(
    () => normalizeDisplayWindow({ displayStartTime: "07:00" }),
    /início e fim juntos/,
  );
  assert.throws(
    () =>
      normalizeDisplayWindow({
        displayStartTime: "07:00",
        displayEndTime: "07:00",
      }),
    /não exibe nada/,
  );
  assert.throws(
    () =>
      normalizeDisplayWindow({
        displayStartTime: "25:00",
        displayEndTime: "26:00",
      }),
    /HH:MM/,
  );
  assert.throws(
    () => normalizeDisplayWindow({ displayWeekdays: [1] }),
    /só fazem sentido/,
  );
});

test("sem janela toca o dia todo e com janela respeita o horário", () => {
  const moment = { weekday: 5, minutes: 12 * 60 };
  assert.equal(isWithinDisplayWindow(campaign(), moment), true);
  assert.equal(
    isWithinDisplayWindow(
      campaign({ displayStartTime: "11:00", displayEndTime: "13:00" }),
      moment,
    ),
    true,
  );
  assert.equal(
    isWithinDisplayWindow(
      campaign({ displayStartTime: "07:00", displayEndTime: "09:00" }),
      moment,
    ),
    false,
  );
  // Fim é exclusivo: 13:00 em ponto já saiu da janela das 11:00 às 13:00.
  assert.equal(
    isWithinDisplayWindow(
      campaign({ displayStartTime: "11:00", displayEndTime: "13:00" }),
      { weekday: 5, minutes: 13 * 60 },
    ),
    false,
  );
});

test("janela de madrugada pertence ao dia em que abriu", () => {
  const night = campaign({
    displayStartTime: "22:00",
    displayEndTime: "02:00",
    displayWeekdays: [5],
  });
  assert.equal(
    isWithinDisplayWindow(night, { weekday: 5, minutes: 23 * 60 }),
    true,
  );
  // Sábado 01:00 ainda é a janela que abriu na sexta.
  assert.equal(
    isWithinDisplayWindow(night, { weekday: 6, minutes: 60 }),
    true,
  );
  // Domingo 01:00 seria a janela de sábado, que não abre.
  assert.equal(
    isWithinDisplayWindow(night, { weekday: 0, minutes: 60 }),
    false,
  );
  assert.equal(
    isWithinDisplayWindow(night, { weekday: 5, minutes: 12 * 60 }),
    false,
  );
});

test("playlist só entra campanha no ar, no período, na janela e aprovada", () => {
  const items = buildPlaylist(
    [
      campaign({ id: "ok", name: "No ar" }),
      campaign({ id: "rascunho", status: "DRAFT" }),
      campaign({ id: "pausada", status: "PAUSED" }),
      campaign({
        id: "fora-da-janela",
        displayStartTime: "07:00",
        displayEndTime: "09:00",
      }),
      campaign({
        id: "sem-aprovacao",
        media: [
          {
            id: "m2",
            fileUrl: "https://exemplo.test/pendente.jpg",
            fileType: "image/jpeg",
            approvalStatus: "PENDING",
          },
        ],
      }),
      campaign({ id: "futura", startDate: "2027-02-01T00:00:00Z" }),
    ],
    fridayNoon,
  );
  assert.deepEqual(
    items.map((i) => i.campaignId),
    ["ok"],
  );
  assert.equal(items[0].position, 1);
  assert.equal(items[0].durationSeconds, 15);
});

test("playlist ordena por início e expande cada arte aprovada", () => {
  const items = buildPlaylist(
    [
      campaign({
        id: "depois",
        startDate: "2026-12-20T00:00:00Z",
        createdAt: "2026-12-01T00:00:00Z",
      }),
      campaign({
        id: "antes",
        startDate: "2026-12-01T00:00:00Z",
        media: [
          {
            id: "a1",
            fileUrl: "https://exemplo.test/a.jpg",
            fileType: "image/jpeg",
            durationSeconds: 8,
            approvalStatus: "APPROVED",
          },
          {
            id: "a2",
            fileUrl: "https://exemplo.test/b.mp4",
            fileType: "video/mp4",
            durationSeconds: 20,
            approvalStatus: "APPROVED",
          },
        ],
      }),
    ],
    fridayNoon,
  );
  assert.deepEqual(
    items.map((i) => [i.position, i.campaignId, i.durationSeconds]),
    [
      [1, "antes", 8],
      [2, "antes", 20],
      [3, "depois", 15],
    ],
  );
});
