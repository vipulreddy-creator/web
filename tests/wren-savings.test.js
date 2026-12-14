"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { WREN_SAVINGS_DEFAULTS, calculateWrenSavings, differenceKind } = require("../wren-savings.js");

const close = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < eps, `${actual} != ${expected}`);

test("defaults: shared Wren figures at 30 km/day, 26 days", () => {
  const r = calculateWrenSavings();
  assert.equal(r.monthlyKm, 780);
  assert.equal(r.annualKm, 9360);
  close(r.batteryWhPerKm, 60);
  close(r.wallKWhPerKm, 0.06666666666666667);
  close(r.wrenPerKm, 0.5333333333333333);
  close(r.monthlyWrenCost, 416);
  assert.equal(r.annualGridCO2Kg, null);
  assert.equal(r.annualOperationalCO2DifferenceKg, null);
});

test("scooter baseline fixture", () => {
  const r = calculateWrenSavings({ baseline: "scooter" });
  close(r.petrolPerKm, 2.3333333333333335);
  close(r.monthlyPetrolCost, 1820);
  close(r.monthlySavings, 1404);
  close(r.threeYearSavings, 50544);
  close(r.annualPetrolLitresAvoided, 208);
  close(r.annualTailpipeCO2KgAvoided, 488.384, 1e-6);
});

test("hatchback baseline fixture", () => {
  const r = calculateWrenSavings({ baseline: "hatchback" });
  close(r.petrolPerKm, 7);
  close(r.monthlyPetrolCost, 5460);
  close(r.monthlySavings, 5044);
  close(r.threeYearSavings, 181584);
  close(r.annualPetrolLitresAvoided, 624);
  close(r.annualTailpipeCO2KgAvoided, 1465.152, 1e-6);
});

test("30 commuting days, scooter defaults", () => {
  close(calculateWrenSavings({ daysPerMonth: 30 }).monthlySavings, 1620);
});

test("three-year value comes from unrounded monthly savings", () => {
  const r = calculateWrenSavings({ dailyKm: 33, electricityPerKWh: 7.37, petrolPerLitre: 103.44 });
  close(r.threeYearSavings, r.monthlySavings * 36);
  assert.notEqual(r.threeYearSavings, Math.round(r.monthlySavings) * 36);
});

test("zero travel returns zero totals", () => {
  const r = calculateWrenSavings({ dailyKm: 0 });
  for (const key of ["monthlyKm", "annualKm", "monthlyWrenCost", "monthlyPetrolCost", "monthlySavings",
    "threeYearSavings", "annualPetrolLitresAvoided", "annualTailpipeCO2KgAvoided", "annualWallKWh"]) {
    assert.equal(r[key], 0, key);
  }
  assert.equal(differenceKind(r.monthlySavings), "equal");
});

test("free electricity and free petrol are valid zero prices", () => {
  close(calculateWrenSavings({ electricityPerKWh: 0 }).monthlyWrenCost, 0);
  const r = calculateWrenSavings({ petrolPerLitre: 0 });
  close(r.monthlyPetrolCost, 0);
  assert.ok(r.monthlySavings < 0);
});

test("expensive electricity yields an additional cost, not savings", () => {
  const r = calculateWrenSavings({ electricityPerKWh: 100 });
  assert.ok(r.monthlySavings < 0);
  assert.equal(differenceKind(r.monthlySavings), "extra");
  assert.equal(differenceKind(r.threeYearSavings), "extra");
});

test("difference labels follow the displayed rounding", () => {
  assert.equal(differenceKind(1404), "saving");
  assert.equal(differenceKind(-12), "extra");
  assert.equal(differenceKind(0), "equal");
  assert.equal(differenceKind(0.4), "equal");
  assert.equal(differenceKind(-0.49), "equal");
  assert.equal(differenceKind(0.5), "saving");
});

test("custom mileage per baseline is used instead of the default", () => {
  close(calculateWrenSavings({ baseline: "scooter", kmpl: 50 }).petrolPerKm, 2.1);
  close(calculateWrenSavings({ baseline: "hatchback", kmpl: 21 }).petrolPerKm, 5);
});

test("delivered-electricity factor enables operational difference only when configured", () => {
  const r = calculateWrenSavings({ gridKgCO2PerWallKWh: 0.8 });
  close(r.annualGridCO2Kg, r.annualWallKWh * 0.8);
  close(r.annualOperationalCO2DifferenceKg, r.annualTailpipeCO2KgAvoided - r.annualGridCO2Kg);
});

test("invalid inputs throw rather than coercing", () => {
  const bad = [
    { dailyKm: NaN }, { dailyKm: Infinity }, { dailyKm: -1 }, { dailyKm: 81 }, { dailyKm: "30" }, { dailyKm: null },
    { daysPerMonth: 25 }, { daysPerMonth: "26" },
    { baseline: "bus" }, { baseline: "" },
    { petrolPerLitre: -1 }, { petrolPerLitre: NaN }, { electricityPerKWh: -0.01 }, { electricityPerKWh: Infinity },
    { usableBatteryKWh: 0 }, { usableBatteryKWh: -6 }, { targetRangeKm: 0 }, { targetRangeKm: NaN },
    { chargingEfficiency: 0 }, { chargingEfficiency: 1.01 }, { chargingEfficiency: -0.5 },
    { kmpl: 0 }, { kmpl: -45 }, { kmpl: NaN }, { kmpl: Infinity },
    { petrolKgCO2PerLitre: -1 }, { gridKgCO2PerWallKWh: -1 }, { gridKgCO2PerWallKWh: NaN }
  ];
  for (const input of bad) assert.throws(() => calculateWrenSavings(input), RangeError, JSON.stringify(input));
  assert.throws(() => calculateWrenSavings(null), TypeError);
  assert.throws(() => calculateWrenSavings([]), TypeError);
});

test("non-finite computed outputs are rejected", () => {
  assert.throws(() => calculateWrenSavings({ petrolPerLitre: Number.MAX_VALUE, kmpl: Number.MIN_VALUE }), RangeError);
});

test("efficiency of exactly 100% is accepted", () => {
  close(calculateWrenSavings({ chargingEfficiency: 1 }).wallKWhPerKm, 0.06);
});

test("defaults are frozen", () => {
  assert.ok(Object.isFrozen(WREN_SAVINGS_DEFAULTS));
  assert.ok(Object.isFrozen(WREN_SAVINGS_DEFAULTS.mileageKmpl));
});
