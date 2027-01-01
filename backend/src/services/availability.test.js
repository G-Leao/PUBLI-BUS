import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validatePeriod,
  periodsOverlap,
  findConflicts,
  buildCalendar,
} from "./availability.js";

const existing = [
  { campaignId: "a", campaignName: "Verão", status: "SCHEDULED", startDate: "2027-02-01", endDate: "2027-02-15" },
  { campaignId: "b", campaignName: "Rascunho", status: "DRAFT", startDate: "2027-02-01", endDate: "2027-02-15" },
  { campaignId: "c", campaignName: "Antiga", status: "FINISHED", startDate: "2027-02-01", endDate: "2027-02-15" },
];

test("período válido passa e período invertido falha", () => {
  assert.ok(validatePeriod("2027-02-01", "2027-02-15"));
  assert.throws(() => validatePeriod("2027-02-15", "2027-02-01"));
  assert.throws(() => validatePeriod(null, "2027-02-01"));
});

test("cruzamento de períodos", () => {
  assert.equal(periodsOverlap("2027-02-10", "2027-02-20", "2027-02-01", "2027-02-15"), true);
  assert.equal(periodsOverlap("2027-02-16", "2027-02-20", "2027-02-01", "2027-02-15"), false);
  assert.equal(periodsOverlap("2027-02-10", "2027-02-20", null, null), true);
});

test("só campanha que bloqueia gera conflito", () => {
  const conflicts = findConflicts(existing, { startDate: "2027-02-10", endDate: "2027-02-20" });
  assert.deepEqual(conflicts.map((c) => c.campaignId), ["a"]);
});

test("editar a própria campanha não conflita consigo mesma", () => {
  const conflicts = findConflicts(existing, {
    startDate: "2027-02-10",
    endDate: "2027-02-20",
    excludeCampaignId: "a",
  });
  assert.equal(conflicts.length, 0);
});

test("calendário marca livre, reservado e ocupado", () => {
  const days = buildCalendar({
    spaceStatus: "AVAILABLE",
    reservations: [
      { campaignId: "a", status: "SCHEDULED", startDate: "2027-02-02", endDate: "2027-02-03" },
      { campaignId: "d", status: "ACTIVE", startDate: "2027-02-04", endDate: "2027-02-04" },
    ],
    from: "2027-02-01",
    to: "2027-02-05",
  });
  assert.deepEqual(days.map((d) => d.status), ["livre", "reservado", "reservado", "ocupado", "livre"]);
});

test("espaço em manutenção aparece bloqueado no calendário", () => {
  const days = buildCalendar({
    spaceStatus: "MAINTENANCE",
    reservations: [],
    from: "2027-02-01",
    to: "2027-02-02",
  });
  assert.deepEqual(days.map((d) => d.status), ["manutencao", "manutencao"]);
});
