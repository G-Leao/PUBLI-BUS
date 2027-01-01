import { test } from "node:test";
import assert from "node:assert/strict";
import {
  summarizeProofOfPlay,
  proofOfPlayCsv,
  effectiveTabletStatus,
  summarizeOperations,
} from "./proofOfPlay.js";

const rows = [
  {
    startedAt: "2027-01-01T15:00:00Z",
    durationSeconds: 15,
    campaign: { id: "c1", name: "Padaria" },
    tablet: {
      id: "t1",
      code: "TAB-01",
      bus: { id: "b1", code: "BUS-01", line: "Centro" },
    },
  },
  {
    // 02:30 UTC ainda é 23:30 do dia anterior em São Paulo.
    startedAt: "2027-01-02T02:30:00Z",
    durationSeconds: 10,
    campaign: { id: "c1", name: "Padaria" },
    tablet: {
      id: "t2",
      code: "TAB-02",
      bus: { id: "b2", code: "BUS-02", line: "Uvaranas" },
    },
  },
];

test("prova resume por dia da operação, linha, ônibus e campanha", () => {
  const summary = summarizeProofOfPlay(rows);
  assert.equal(summary.totalImpressions, 2);
  assert.equal(summary.totalDurationSeconds, 25);
  assert.deepEqual(
    summary.byDay.map((d) => [d.key, d.impressions]),
    [["2027-01-01", 2]],
  );
  assert.equal(summary.byLine.length, 2);
  assert.equal(summary.byBus.length, 2);
  assert.equal(summary.byCampaign[0].label, "Padaria");
  assert.equal(summary.byCampaign[0].impressions, 2);
});

test("csv da prova tem cabeçalho, horário local e não vira fórmula", () => {
  const csv = proofOfPlayCsv([
    {
      ...rows[0],
      campaign: { id: "c9", name: "=SOMA(A1:A2)" },
    },
  ]);
  const lines = csv.trim().split("\r\n");
  assert.equal(lines[0], "data;horario;campanha;tablet;onibus;linha;duracao_segundos");
  assert.match(lines[1], /"2027-01-01";"12:00:00";"'=SOMA\(A1:A2\)"/);
});

test("tablet sem contato recente conta como offline", () => {
  const now = new Date("2027-01-01T15:00:00Z");
  assert.equal(
    effectiveTabletStatus(
      { status: "ONLINE", lastSeenAt: "2027-01-01T14:50:00Z" },
      now,
    ),
    "ONLINE",
  );
  assert.equal(
    effectiveTabletStatus(
      { status: "ONLINE", lastSeenAt: "2027-01-01T14:00:00Z" },
      now,
    ),
    "OFFLINE",
  );
  assert.equal(
    effectiveTabletStatus({ status: "ONLINE", lastSeenAt: null }, now),
    "OFFLINE",
  );
  assert.equal(
    effectiveTabletStatus(
      { status: "MAINTENANCE", lastSeenAt: "2027-01-01T14:59:00Z" },
      now,
    ),
    "MAINTENANCE",
  );
});

test("painel de operação junta tablets, prazos, espaços livres e fila", () => {
  const now = new Date("2027-01-01T15:00:00Z");
  const panel = summarizeOperations(
    {
      tablets: [
        { id: "t1", code: "TAB-01", status: "ONLINE", lastSeenAt: "2027-01-01T14:55:00Z", bus: null },
        { id: "t2", code: "TAB-02", status: "ONLINE", lastSeenAt: "2026-12-31T10:00:00Z", bus: null },
      ],
      campaigns: [
        { id: "c1", name: "Começa", status: "SCHEDULED", startDate: "2027-01-03T00:00:00Z", endDate: null },
        { id: "c2", name: "Termina", status: "ACTIVE", startDate: null, endDate: "2027-01-05T00:00:00Z" },
        { id: "c3", name: "Longe", status: "SCHEDULED", startDate: "2027-02-01T00:00:00Z", endDate: null },
      ],
      spaces: [
        { id: "s1", name: "Lateral", type: "EXTERNAL_SIDE", status: "AVAILABLE", bus: null },
        { id: "s2", name: "Interno", type: "INTERNAL", status: "OCCUPIED", bus: null },
      ],
      pendingReviews: 3,
    },
    now,
  );
  assert.equal(panel.tablets.online, 1);
  assert.equal(panel.tablets.offline, 1);
  assert.deepEqual(panel.campaigns.startingNext7Days.map((c) => c.id), ["c1"]);
  assert.deepEqual(panel.campaigns.endingNext7Days.map((c) => c.id), ["c2"]);
  assert.equal(panel.spaces.free, 1);
  assert.equal(panel.pendingReviews, 3);
});
