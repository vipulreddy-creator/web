/* Illustrative energy-cost comparison. No confirmed Wren battery specification.
   Pure arithmetic only: no DOM, no network. Loaded by the homepage and by tests/wren-savings.test.js. */
"use strict";

const WREN_SAVINGS_DEFAULTS = Object.freeze({
  dailyKm: 30,
  daysPerMonth: 26,
  baseline: "scooter",
  petrolPerLitre: 105,
  electricityPerKWh: 8,
  usableBatteryKWh: 6, // Example only; Wren usable capacity remains TBD.
  targetRangeKm: 100,
  chargingEfficiency: 0.90,
  petrolKgCO2PerLitre: 2.348, // Generic gasoline approximation, not India-blend-specific.
  gridKgCO2PerWallKWh: null, // Optional delivered-electricity factor; no default net claim.
  mileageKmpl: Object.freeze({ scooter: 45, hatchback: 15 })
});

function calculateWrenSavings(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("Calculator input must be an object.");
  }
  const p = { ...WREN_SAVINGS_DEFAULTS, ...input };
  if (!Object.prototype.hasOwnProperty.call(WREN_SAVINGS_DEFAULTS.mileageKmpl, p.baseline)) {
    throw new RangeError("Choose scooter or hatchback.");
  }
  const kmpl = input.kmpl === undefined
    ? WREN_SAVINGS_DEFAULTS.mileageKmpl[p.baseline]
    : input.kmpl;

  function finiteNumber(name, value, minimum, inclusive = true) {
    if (typeof value !== "number" || !Number.isFinite(value) ||
        (inclusive ? value < minimum : value <= minimum)) {
      throw new RangeError("Invalid " + name + ".");
    }
  }
  // Public slider is 10–80. Zero is accepted here for a valid no-travel scenario.
  finiteNumber("daily distance", p.dailyKm, 0);
  if (p.dailyKm > 80) throw new RangeError("Daily distance exceeds 80 km.");
  if (![26, 30].includes(p.daysPerMonth)) {
    throw new RangeError("Choose 26 or 30 commuting days per month.");
  }
  finiteNumber("petrol price", p.petrolPerLitre, 0);
  finiteNumber("electricity tariff", p.electricityPerKWh, 0);
  finiteNumber("usable battery capacity", p.usableBatteryKWh, 0, false);
  finiteNumber("range assumption", p.targetRangeKm, 0, false);
  finiteNumber("charging efficiency", p.chargingEfficiency, 0, false);
  if (p.chargingEfficiency > 1) {
    throw new RangeError("Charging efficiency cannot exceed 100%.");
  }
  finiteNumber("fuel economy", kmpl, 0, false);
  finiteNumber("petrol CO2 factor", p.petrolKgCO2PerLitre, 0);
  if (p.gridKgCO2PerWallKWh !== null) {
    finiteNumber("delivered-electricity CO2 factor", p.gridKgCO2PerWallKWh, 0);
  }

  const monthlyKm = p.dailyKm * p.daysPerMonth;
  const annualKm = monthlyKm * 12;
  const batteryWhPerKm = p.usableBatteryKWh * 1000 / p.targetRangeKm;
  const wallKWhPerKm = batteryWhPerKm / 1000 / p.chargingEfficiency;
  const wrenPerKm = wallKWhPerKm * p.electricityPerKWh;
  const petrolPerKm = p.petrolPerLitre / kmpl;
  const monthlyWrenCost = monthlyKm * wrenPerKm;
  const monthlyPetrolCost = monthlyKm * petrolPerKm;
  const monthlySavings = monthlyPetrolCost - monthlyWrenCost;
  const threeYearSavings = monthlySavings * 36;
  const annualPetrolLitresAvoided = annualKm / kmpl;
  const annualTailpipeCO2KgAvoided = annualPetrolLitresAvoided * p.petrolKgCO2PerLitre;
  const annualWallKWh = annualKm * wallKWhPerKm;
  const annualGridCO2Kg = p.gridKgCO2PerWallKWh === null
    ? null : annualWallKWh * p.gridKgCO2PerWallKWh;
  const annualOperationalCO2DifferenceKg = annualGridCO2Kg === null
    ? null : annualTailpipeCO2KgAvoided - annualGridCO2Kg;

  const output = {
    monthlyKm, annualKm, batteryWhPerKm, wallKWhPerKm, wrenPerKm,
    petrolPerKm, monthlyWrenCost, monthlyPetrolCost, monthlySavings,
    threeYearSavings, annualPetrolLitresAvoided, annualTailpipeCO2KgAvoided,
    annualWallKWh, annualGridCO2Kg, annualOperationalCO2DifferenceKg
  };
  if (Object.values(output).some(value => value !== null && !Number.isFinite(value))) {
    throw new RangeError("The assumptions produce values outside the supported range.");
  }
  return output;
}

/* Sign of a difference after display rounding, so the label always matches the figure shown
   (e.g. ₹0.40 rounds to ₹0 and reads "No energy-cost difference", never "savings of ₹0"). */
function differenceKind(value, displayDecimals = 0) {
  const factor = 10 ** displayDecimals;
  const rounded = Math.round(Math.abs(value) * factor) / factor;
  if (rounded === 0) return "equal";
  return value > 0 ? "saving" : "extra";
}

if (typeof window !== "undefined") {
  window.WREN_SAVINGS_DEFAULTS = WREN_SAVINGS_DEFAULTS;
  window.calculateWrenSavings = calculateWrenSavings;
  window.differenceKind = differenceKind;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = { WREN_SAVINGS_DEFAULTS, calculateWrenSavings, differenceKind };
}
