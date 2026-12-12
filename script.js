"use strict";

/* ---------- Pure logic (also used by test_tip.js under Node) ---------- */

var DEFAULTS = { bill: 2500, tipPercent: 10, people: 4, roundUp: false };
var LIMITS = { billMax: 1000000, tipMax: 100, peopleMax: 50 };

function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatRs(value) {
  var fixed = roundMoney(value).toFixed(2);
  var parts = fixed.split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return "Rs " + parts.join(".");
}

function formatPercent(value) {
  return (Math.round(value * 10) / 10).toString().replace(/\.0$/, "") + "%";
}

function serviceLabel(tipPercent) {
  if (tipPercent <= 0) return "No tip";
  if (tipPercent < 10) return "Small tip";
  if (tipPercent < 15) return "Fair tip";
  if (tipPercent < 20) return "Good tip";
  if (tipPercent < 25) return "Great tip";
  return "Generous tip";
}

/* Returns { bill, tipPercent, people, roundUp } as numbers, or
   { errors: { bill, tip, people } } with a message per bad field. */
function validateInputs(raw) {
  var errors = {};
  var bill = Number(raw.bill);
  var tipPercent = Number(raw.tipPercent);
  var people = Number(raw.people);

  if (raw.bill === "" || raw.bill === null || !isFinite(bill)) {
    errors.bill = "Enter the bill amount.";
  } else if (bill <= 0) {
    errors.bill = "Bill amount must be more than Rs 0.";
  } else if (bill > LIMITS.billMax) {
    errors.bill = "Bill amount must be " + formatRs(LIMITS.billMax) + " or less.";
  }

  if (raw.tipPercent === "" || raw.tipPercent === null || !isFinite(tipPercent)) {
    errors.tip = "Enter a tip percentage.";
  } else if (tipPercent < 0 || tipPercent > LIMITS.tipMax) {
    errors.tip = "Tip must be between 0% and 100%.";
  }

  if (raw.people === "" || raw.people === null || !isFinite(people)) {
    errors.people = "Enter how many people are sharing.";
  } else if (!Number.isInteger(people) || people < 1 || people > LIMITS.peopleMax) {
    errors.people = "People must be a whole number from 1 to 50.";
  }

  if (Object.keys(errors).length > 0) return { errors: errors };
  return { bill: bill, tipPercent: tipPercent, people: people, roundUp: !!raw.roundUp };
}

function calculateTip(bill, tipPercent, people, roundUp) {
  var tipAmount = roundMoney(bill * tipPercent / 100);
  var total = roundMoney(bill + tipAmount);
  var billPerPerson = roundMoney(bill / people);
  var tipPerPerson = roundMoney(tipAmount / people);
  var perPerson = roundMoney(total / people);

  var chargedPerPerson = perPerson;
  var collected = total;
  var extra = 0;
  if (roundUp) {
    chargedPerPerson = Math.ceil(perPerson / 10) * 10;
    collected = roundMoney(chargedPerPerson * people);
    extra = roundMoney(collected - total);
  }

  return {
    bill: roundMoney(bill),
    tipPercent: tipPercent,
    people: people,
    roundUp: !!roundUp,
    tipAmount: tipAmount,
    total: total,
    billPerPerson: billPerPerson,
    tipPerPerson: tipPerPerson,
    perPerson: perPerson,
    chargedPerPerson: chargedPerPerson,
    collected: collected,
    extra: extra,
    label: serviceLabel(tipPercent)
  };
}

function summaryText(result) {
  var text = formatRs(result.bill) + " bill + " + formatPercent(result.tipPercent) +
    " tip = " + formatRs(result.total) + ", split between " + result.people +
    (result.people === 1 ? " person" : " people") + " — " +
    formatRs(result.chargedPerPerson) + " each.";
  if (result.roundUp && result.extra > 0) {
    text += " Rounded up, so " + formatRs(result.collected) + " is collected (" +
      formatRs(result.extra) + " extra).";
  }
  return text;
}

/* Keep only well-formed history entries (guards corrupt localStorage). */
function sanitiseHistory(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(function (entry) {
    return entry && typeof entry === "object" &&
      isFinite(entry.bill) && entry.bill > 0 &&
      isFinite(entry.tipPercent) && entry.tipPercent >= 0 && entry.tipPercent <= 100 &&
      Number.isInteger(entry.people) && entry.people >= 1 && entry.people <= 50 &&
      isFinite(entry.perPerson) && entry.perPerson > 0 &&
      typeof entry.date === "string" && entry.date.length > 0;
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    DEFAULTS: DEFAULTS,
    LIMITS: LIMITS,
    roundMoney: roundMoney,
    formatRs: formatRs,
    formatPercent: formatPercent,
    serviceLabel: serviceLabel,
    validateInputs: validateInputs,
    calculateTip: calculateTip,
    summaryText: summaryText,
    sanitiseHistory: sanitiseHistory
  };
}

/* ---------- Browser UI ---------- */

if (typeof document !== "undefined") {
  (function () {
    var STORAGE_KEY = "tipCalculatorHistory";
    var els = {};
    [
      "billInput", "billError", "tipRange", "tipInput", "tipError",
      "peopleInput", "peopleMinus", "peoplePlus", "peopleHint", "peopleError",
      "roundUpToggle", "saveBtn", "copyBtn", "resetBtn", "statusMsg",
      "serviceBadge", "perPerson", "perPersonNote", "billOut", "tipLabel",
      "tipOut", "totalOut", "tipPerPersonOut", "roundRow", "collectedOut",
      "extraRow", "extraOut", "summaryLine", "historyEmpty", "historyList",
      "clearHistoryBtn"
    ].forEach(function (id) { els[id] = document.getElementById(id); });
    var tipButtons = Array.prototype.slice.call(document.querySelectorAll(".tip-btn"));

    var current = null; // last valid calculation, or null when inputs are invalid

    function loadHistory() {
      try {
        return sanitiseHistory(JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"));
      } catch (e) {
        return [];
      }
    }

    function saveHistory(list) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (e) { /* private mode */ }
    }

    function setError(input, errorEl, message) {
      errorEl.textContent = message || "";
      input.classList.toggle("is-invalid", !!message);
    }

    function render() {
      var checked = validateInputs({
        bill: els.billInput.value.trim(),
        tipPercent: els.tipInput.value.trim(),
        people: els.peopleInput.value.trim(),
        roundUp: els.roundUpToggle.checked
      });

      setError(els.billInput, els.billError, checked.errors && checked.errors.bill);
      setError(els.tipInput, els.tipError, checked.errors && checked.errors.tip);
      setError(els.peopleInput, els.peopleError, checked.errors && checked.errors.people);

      var peopleNum = Number(els.peopleInput.value);
      els.peopleMinus.disabled = !(peopleNum > 1);
      els.peoplePlus.disabled = !(peopleNum < LIMITS.peopleMax);
      els.peopleHint.textContent = Number.isInteger(peopleNum) && peopleNum >= 1
        ? peopleNum + (peopleNum === 1 ? " person paying" : " people sharing")
        : "";

      tipButtons.forEach(function (btn) {
        btn.classList.toggle("active", Number(btn.dataset.tip) === Number(els.tipInput.value));
      });

      if (checked.errors) {
        current = null;
        els.saveBtn.disabled = true;
        els.copyBtn.disabled = true;
        els.perPerson.textContent = "—";
        els.perPersonNote.textContent = "Fix the highlighted field to see the split.";
        els.serviceBadge.textContent = "—";
        els.billOut.textContent = "—";
        els.tipLabel.textContent = "Tip";
        els.tipOut.textContent = "—";
        els.totalOut.textContent = "—";
        els.tipPerPersonOut.textContent = "—";
        els.roundRow.hidden = true;
        els.extraRow.hidden = true;
        els.summaryLine.textContent = "Enter a bill, a tip and the number of people to see the split.";
        return;
      }

      current = calculateTip(checked.bill, checked.tipPercent, checked.people, checked.roundUp);
      els.saveBtn.disabled = false;
      els.copyBtn.disabled = false;
      els.serviceBadge.textContent = current.label;
      els.perPerson.textContent = formatRs(current.chargedPerPerson);
      els.perPersonNote.textContent = current.roundUp && current.extra > 0
        ? "Rounded up from " + formatRs(current.perPerson) + " (" +
          formatRs(current.billPerPerson) + " bill + " + formatRs(current.tipPerPerson) + " tip)"
        : formatRs(current.billPerPerson) + " bill + " + formatRs(current.tipPerPerson) + " tip";
      els.billOut.textContent = formatRs(current.bill);
      els.tipLabel.textContent = "Tip (" + formatPercent(current.tipPercent) + ")";
      els.tipOut.textContent = formatRs(current.tipAmount);
      els.totalOut.textContent = formatRs(current.total);
      els.tipPerPersonOut.textContent = formatRs(current.tipPerPerson);
      els.roundRow.hidden = !current.roundUp;
      els.extraRow.hidden = !current.roundUp;
      if (current.roundUp) {
        els.collectedOut.textContent = formatRs(current.collected);
        els.extraOut.textContent = formatRs(current.extra);
      }
      els.summaryLine.textContent = summaryText(current);
    }

    function renderHistory() {
      var list = loadHistory();
      els.historyList.innerHTML = "";
      els.historyEmpty.hidden = list.length > 0;
      els.clearHistoryBtn.hidden = list.length === 0;
      list.forEach(function (entry, index) {
        var li = document.createElement("li");
        var left = document.createElement("div");
        var main = document.createElement("div");
        main.className = "history-main";
        main.textContent = formatRs(entry.perPerson) + " each · " + entry.people +
          (entry.people === 1 ? " person" : " people");
        var sub = document.createElement("div");
        sub.className = "history-sub";
        sub.textContent = formatRs(entry.bill) + " bill + " + formatPercent(entry.tipPercent) +
          " tip" + (entry.roundUp ? " · rounded up" : "") + " · " + entry.date;
        left.appendChild(main);
        left.appendChild(sub);
        var del = document.createElement("button");
        del.type = "button";
        del.className = "history-del";
        del.textContent = "×";
        del.setAttribute("aria-label", "Delete this saved split");
        del.addEventListener("click", function () {
          var next = loadHistory();
          next.splice(index, 1);
          saveHistory(next);
          renderHistory();
          els.statusMsg.textContent = "Saved split deleted.";
        });
        li.appendChild(left);
        li.appendChild(del);
        els.historyList.appendChild(li);
      });
    }

    tipButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        els.tipInput.value = btn.dataset.tip;
        els.tipRange.value = btn.dataset.tip;
        els.statusMsg.textContent = "";
        render();
      });
    });

    els.tipRange.addEventListener("input", function () {
      els.tipInput.value = els.tipRange.value;
      els.statusMsg.textContent = "";
      render();
    });
    els.tipInput.addEventListener("input", function () {
      var value = Number(els.tipInput.value);
      if (isFinite(value)) els.tipRange.value = Math.min(50, Math.max(0, value));
      els.statusMsg.textContent = "";
      render();
    });
    els.billInput.addEventListener("input", function () { els.statusMsg.textContent = ""; render(); });
    els.peopleInput.addEventListener("input", function () { els.statusMsg.textContent = ""; render(); });
    els.roundUpToggle.addEventListener("change", function () { els.statusMsg.textContent = ""; render(); });

    els.peopleMinus.addEventListener("click", function () {
      var value = Number(els.peopleInput.value);
      els.peopleInput.value = String((isFinite(value) ? Math.floor(value) : 2) - 1);
      els.statusMsg.textContent = "";
      render();
    });
    els.peoplePlus.addEventListener("click", function () {
      var value = Number(els.peopleInput.value);
      els.peopleInput.value = String((isFinite(value) ? Math.floor(value) : 0) + 1);
      els.statusMsg.textContent = "";
      render();
    });

    els.saveBtn.addEventListener("click", function () {
      if (!current) return;
      var list = loadHistory();
      list.unshift({
        bill: current.bill,
        tipPercent: current.tipPercent,
        people: current.people,
        roundUp: current.roundUp,
        perPerson: current.chargedPerPerson,
        date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
      });
      saveHistory(list.slice(0, 20));
      renderHistory();
      els.statusMsg.textContent = "Split saved below.";
    });

    els.copyBtn.addEventListener("click", function () {
      if (!current) return;
      var text = summaryText(current);
      function done() { els.statusMsg.textContent = "Summary copied — paste it anywhere."; }
      function failed() { els.statusMsg.textContent = "Copy did not work here — the summary is in the green box."; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, failed);
      } else {
        failed();
      }
    });

    els.resetBtn.addEventListener("click", function () {
      els.billInput.value = String(DEFAULTS.bill);
      els.tipInput.value = String(DEFAULTS.tipPercent);
      els.tipRange.value = String(DEFAULTS.tipPercent);
      els.peopleInput.value = String(DEFAULTS.people);
      els.roundUpToggle.checked = DEFAULTS.roundUp;
      els.statusMsg.textContent = "Back to the example bill.";
      render();
    });

    els.clearHistoryBtn.addEventListener("click", function () {
      saveHistory([]);
      renderHistory();
      els.statusMsg.textContent = "Saved splits cleared.";
    });

    render();
    renderHistory();
  })();
}
