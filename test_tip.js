"use strict";
/* Logic tests for the Tip Calculator. Run: node test_tip.js */
const {
  formatRs, formatPercent, serviceLabel, validateInputs,
  calculateTip, summaryText, sanitiseHistory
} = require("./script.js");

let passed = 0, failed = 0;
function check(name, actual, expected) {
  const a = JSON.stringify(actual), e = JSON.stringify(expected);
  if (a === e) { passed++; }
  else { failed++; console.log("FAIL: " + name + " — expected " + e + ", got " + a); }
}

/* Default example: Rs 2,500 bill, 10% tip, 4 people */
const d = calculateTip(2500, 10, 4, false);
check("default tip amount", d.tipAmount, 250);
check("default total", d.total, 2750);
check("default bill per person", d.billPerPerson, 625);
check("default tip per person", d.tipPerPerson, 62.5);
check("default per person", d.perPerson, 687.5);
check("default charged = per person (no round-up)", d.chargedPerPerson, 687.5);
check("default collected = total", d.collected, 2750);
check("default extra = 0", d.extra, 0);
check("default label", d.label, "Fair tip");
check("default summary", summaryText(d),
  "Rs 2,500.00 bill + 10% tip = Rs 2,750.00, split between 4 people — Rs 687.50 each.");

/* Round-up to nearest Rs 10 */
const r = calculateTip(2500, 10, 4, true);
check("round-up charged per person", r.chargedPerPerson, 690);
check("round-up collected", r.collected, 2760);
check("round-up extra", r.extra, 10);
check("round-up summary mentions extra", summaryText(r).includes("Rs 10.00 extra"), true);
const exact = calculateTip(2000, 0, 4, true); // 500 each exactly
check("round-up exact share unchanged", exact.chargedPerPerson, 500);
check("round-up exact extra 0", exact.extra, 0);
check("round-up exact summary has no extra note", summaryText(exact).includes("extra"), false);

/* Money rounding */
const m = calculateTip(999.99, 15, 3, false);
check("tip rounds to paisa", m.tipAmount, 150);
check("total after tip", m.total, 1149.99);
check("per person thirds", m.perPerson, 383.33);
check("zero tip", calculateTip(1200, 0, 2, false).total, 1200);
check("100% tip doubles bill", calculateTip(800, 100, 1, false).total, 1600);
check("one person pays all", calculateTip(800, 10, 1, false).perPerson, 880);
check("summary singular person", summaryText(calculateTip(800, 10, 1, false)).includes("1 person"), true);

/* Formatting */
check("formatRs thousands", formatRs(1234567.5), "Rs 1,234,567.50");
check("formatRs small", formatRs(62.5), "Rs 62.50");
check("formatRs zero", formatRs(0), "Rs 0.00");
check("formatPercent whole", formatPercent(10), "10%");
check("formatPercent half", formatPercent(12.5), "12.5%");

/* Service labels at every boundary */
check("label 0", serviceLabel(0), "No tip");
check("label 5", serviceLabel(5), "Small tip");
check("label 9.9", serviceLabel(9.9), "Small tip");
check("label 10", serviceLabel(10), "Fair tip");
check("label 14.9", serviceLabel(14.9), "Fair tip");
check("label 15", serviceLabel(15), "Good tip");
check("label 19.9", serviceLabel(19.9), "Good tip");
check("label 20", serviceLabel(20), "Great tip");
check("label 24.9", serviceLabel(24.9), "Great tip");
check("label 25", serviceLabel(25), "Generous tip");
check("label 100", serviceLabel(100), "Generous tip");

/* Validation */
check("valid input passes", validateInputs({ bill: "2500", tipPercent: "10", people: "4" }).bill, 2500);
check("empty bill rejected", !!validateInputs({ bill: "", tipPercent: "10", people: "4" }).errors.bill, true);
check("zero bill rejected", !!validateInputs({ bill: "0", tipPercent: "10", people: "4" }).errors.bill, true);
check("negative bill rejected", !!validateInputs({ bill: "-5", tipPercent: "10", people: "4" }).errors.bill, true);
check("huge bill rejected", !!validateInputs({ bill: "1000001", tipPercent: "10", people: "4" }).errors.bill, true);
check("max bill allowed", validateInputs({ bill: "1000000", tipPercent: "10", people: "4" }).bill, 1000000);
check("text bill rejected", !!validateInputs({ bill: "abc", tipPercent: "10", people: "4" }).errors.bill, true);
check("negative tip rejected", !!validateInputs({ bill: "100", tipPercent: "-1", people: "4" }).errors.tip, true);
check("tip over 100 rejected", !!validateInputs({ bill: "100", tipPercent: "101", people: "4" }).errors.tip, true);
check("zero tip allowed", validateInputs({ bill: "100", tipPercent: "0", people: "4" }).tipPercent, 0);
check("zero people rejected", !!validateInputs({ bill: "100", tipPercent: "10", people: "0" }).errors.people, true);
check("fractional people rejected", !!validateInputs({ bill: "100", tipPercent: "10", people: "2.5" }).errors.people, true);
check("51 people rejected", !!validateInputs({ bill: "100", tipPercent: "10", people: "51" }).errors.people, true);
check("50 people allowed", validateInputs({ bill: "100", tipPercent: "10", people: "50" }).people, 50);
check("all three errors together",
  Object.keys(validateInputs({ bill: "", tipPercent: "x", people: "0" }).errors).length, 3);

/* History sanitising */
check("history non-array", sanitiseHistory("junk"), []);
check("history keeps good, drops bad", sanitiseHistory([
  { bill: 2500, tipPercent: 10, people: 4, perPerson: 687.5, date: "11 Dec 2026" },
  { bill: -1, tipPercent: 10, people: 4, perPerson: 1, date: "x" },
  { bill: 100, tipPercent: 10, people: 0, perPerson: 1, date: "x" },
  null,
  { bill: 100, tipPercent: 10, people: 2, perPerson: 55, date: "" }
]).length, 1);

console.log(passed + "/" + (passed + failed) + " checks pass" + (failed ? " — " + failed + " FAILED" : ""));
process.exit(failed ? 1 : 0);
