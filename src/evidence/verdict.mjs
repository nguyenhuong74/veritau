// Deterministic verdict engine — no LLM, no guessing.
//
// The LLM steps (SN 64 Chutes) are the judges in live mode, but arithmetic
// must be checkable without them. This module parses the decidable part of
// a market question (a threshold, a version, a count) and checks it against
// the primary records the fetchers already pulled. It only ever decides
// YES/NO when the primary record itself settles the question; everything
// else is UNCLEAR with the numbers shown, so a judge can see exactly what
// is known and what is still missing.
//
// Rules, in order:
//  - Past-tense release questions ("has Node.js v26.14.0 been released?",
//    "has Go 1.27.5 been released?"): the release index IS the answer.
//  - Count questions with a target already reached ("Wikipedia reach
//    7,275,500 articles"): YES if the live count is at/above the target.
//  - Future-threshold questions ("Rhine below 85 cm on Dec 7", "BTC above
//    $50,000 by ..."): UNCLEAR, but with the gap and the recent trend so
//    the size of the move still needed is explicit.
//  - Anything else: UNCLEAR, "no decidable threshold parsed".

export function parseThresholds(question) {
  const q = question;
  const out = {};
  const cm = q.match(/(below|above|under|over)\s+([\d,.]+)\s*cm/i);
  if (cm) out.cm = { direction: cm[1].toLowerCase(), value: Number(cm[2].replace(/,/g, "")) };
  const usd = q.match(/(below|above|under|over)\s+\$?([\d,.]+)/i);
  if (usd && /bitcoin|btc|\$|usd|price/i.test(q)) out.usd = { direction: usd[1].toLowerCase(), value: Number(usd[2].replace(/,/g, "")) };
  const articles = q.match(/([\d,.]+)\s+articles/i);
  if (articles) out.articles = Number(articles[1].replace(/,/g, ""));
  const fahrenheit = q.match(/(below|above|under|over)\s+(-?[\d,.]+)\s*°?\s*F\b/i);
  if (fahrenheit) out.fahrenheit = { direction: fahrenheit[1].toLowerCase(), value: Number(fahrenheit[2].replace(/,/g, "")) };
  const version = q.match(/v?(\d+\.\d+\.\d+)/);
  if (version) out.version = version[1];
  const date = q.match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2}),?\s+(\d{4})/i);
  if (date) {
    // Parse as UTC noon so toISOString().slice(0, 10) is the intended
    // calendar date in any local timezone (new Date("Dec 10, 2026")
    // parses at local midnight and shifted to Dec 9 in UTC-7 and west).
    const months = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
    out.targetDate = new Date(Date.UTC(Number(date[3]), months[date[1].toLowerCase().slice(0, 3)], Number(date[2]), 12));
  }
  out.pastTense = /\bhas\b.*\bbeen released\b/i.test(q) || /\bwas\b.*\breleased\b/i.test(q);
  out.futureTense = /\bwill\b/i.test(q);
  return out;
}

function daysUntil(date, from = new Date()) {
  if (!date || Number.isNaN(date.getTime())) return null;
  return Math.max(0, Math.ceil((date.getTime() - from.getTime()) / 86400000));
}

/** @param evidence — the agent's evidence items ({label, fact, source})
 *  @returns { verdict: "YES"|"NO"|"UNCLEAR", confidence: 0..1,
 *             calculation: string, basis: string } */
export function deterministicVerdict(question, evidence) {
  const t = parseThresholds(question);
  const byLabel = (re) => evidence.find((e) => re.test(e.label) || re.test(e.fact));
  const lines = [];

  // 1. Release questions — the index is the answer.
  if (t.version) {
    const node = byLabel(/Node\.js release index/);
    const go = byLabel(/Go release history/);
    const hit = node ?? go;
    if (hit) {
      const released = /was released on|is listed/i.test(hit.fact) && !/NOT listed/i.test(hit.fact);
      const notReleased = /NOT listed/i.test(hit.fact);
      if (t.pastTense) {
        if (released) {
          return {
            verdict: "YES", confidence: 0.95,
            calculation: `${hit.fact} The question asks whether it has been released, and the official release index lists it — settled by the primary record.`,
            basis: "release-index",
          };
        }
        if (notReleased) {
          return {
            verdict: "NO", confidence: 0.95,
            calculation: `${hit.fact} The question asks whether it has been released, and the official release index does not list it — settled by the primary record.`,
            basis: "release-index",
          };
        }
      }
      lines.push(`Release index: ${hit.fact}`);
    }
  }

  // 2. Wikipedia article count.
  const wiki = byLabel(/Wikipedia/);
  if (wiki && t.articles) {
    const m = wiki.fact.match(/has ([\d,]+) articles/);
    const count = m ? Number(m[1].replace(/,/g, "")) : null;
    if (count != null) {
      const gap = t.articles - count;
      const days = daysUntil(t.targetDate);
      if (gap <= 0) {
        return {
          verdict: "YES", confidence: 0.95,
          calculation: `English Wikipedia has ${count.toLocaleString("en-US")} articles, which is at or above the target of ${t.articles.toLocaleString("en-US")} — target already reached (gap ${gap.toLocaleString("en-US")}).`,
          basis: "wikipedia-count",
        };
      }
      lines.push(
        `Wikipedia: ${count.toLocaleString("en-US")} articles now, target ${t.articles.toLocaleString("en-US")}, gap ${gap.toLocaleString("en-US")} articles` +
        (days != null ? `, ${days} day(s) left until the target date — needs ${Math.ceil(gap / Math.max(days, 1)).toLocaleString("en-US")} net new articles per day.` : ".") +
        ` No growth-rate record was fetched, so whether the gap closes is not decidable from this evidence alone.`,
      );
    }
  }

  // 3. Rhine water level.
  const rhine = byLabel(/Rhine at Kaub/);
  if (rhine && t.cm) {
    const m = rhine.fact.match(/latest measurement ([\d.]+) cm/);
    const level = m ? Number(m[1]) : null;
    const trend = rhine.fact.match(/Change over the last \d+h: ([+-]?[\d.]+) cm/);
    if (level != null) {
      const gap = level - t.cm.value;
      const dir = t.cm.direction === "below" || t.cm.direction === "under" ? "below" : "above";
      const meets = dir === "below" ? level < t.cm.value : level > t.cm.value;
      if (!t.futureTense && !t.targetDate) {
        return {
          verdict: meets ? "YES" : "NO", confidence: 0.9,
          calculation: `Rhine at Kaub: latest ${level} cm, threshold ${t.cm.value} cm (${dir}) — the level ${meets ? "meets" : "does not meet"} the threshold right now (gap ${gap > 0 ? "+" : ""}${gap} cm).`,
          basis: "rhine-current",
        };
      }
      lines.push(
        `Rhine at Kaub: latest ${level} cm, threshold ${t.cm.value} cm (${dir}), gap ${gap > 0 ? "+" : ""}${gap} cm` +
        (trend ? `, 24h trend ${trend[1]} cm` : "") +
        `. The question is about a future date, and the level moves with weather — the current reading alone does not settle it.`,
      );
    }
  }

  // 4. Bitcoin price.
  const btc = byLabel(/Bitcoin price/);
  if (btc && t.usd) {
    const m = btc.fact.match(/\$([\d,]+)/);
    const price = m ? Number(m[1].replace(/,/g, "")) : null;
    if (price != null) {
      const gap = price - t.usd.value;
      const meets = t.usd.direction === "above" || t.usd.direction === "over" ? price > t.usd.value : price < t.usd.value;
      if (!t.futureTense && !t.targetDate) {
        return {
          verdict: meets ? "YES" : "NO", confidence: 0.9,
          calculation: `Bitcoin: $${price.toLocaleString("en-US")} now, threshold $${t.usd.value.toLocaleString("en-US")} (${t.usd.direction}) — the price ${meets ? "meets" : "does not meet"} the threshold right now (gap ${gap >= 0 ? "+" : ""}$${Math.abs(gap).toLocaleString("en-US")}).`,
          basis: "bitcoin-current",
        };
      }
      lines.push(
        `Bitcoin: $${price.toLocaleString("en-US")} now, threshold $${t.usd.value.toLocaleString("en-US")} (${t.usd.direction}), gap ${gap >= 0 ? "+" : ""}$${Math.abs(gap).toLocaleString("en-US")}. ` +
        `The question is about a future date, and the price moves continuously — the current price alone does not settle it.`,
      );
    }
  }

  // 5. Temperature (°F) — Open-Meteo daily forecast.
  // A forecast is not the settled record: for a future date this is
  // always UNCLEAR, with the forecast low/high and the gap shown.
  const meteo = byLabel(/Open-Meteo forecast/);
  if (meteo && t.fahrenheit) {
    const dateStr = t.targetDate ? t.targetDate.toISOString().slice(0, 10) : null;
    const day = dateStr ? meteo.fact.match(new RegExp(`${dateStr} low (-?[\\d.]+)°F / high (-?[\\d.]+)°F`)) : null;
    const low = day ? Number(day[1]) : null;
    const high = day ? Number(day[2]) : null;
    if (low != null) {
      const dir = t.fahrenheit.direction === "below" || t.fahrenheit.direction === "under" ? "below" : "above";
      const gap = low - t.fahrenheit.value;
      lines.push(
        `Open-Meteo forecast for ${dateStr}: low ${low}°F / high ${high}°F, threshold ${t.fahrenheit.value}°F (${dir} — asking about the low), gap ${gap > 0 ? "+" : ""}${gap.toFixed(1)}°F. ` +
        `A forecast is a model prediction, not the measured low — the market resolves on the actual temperature, so this does not settle it.`,
      );
    } else {
      lines.push(`Open-Meteo forecast: ${meteo.fact}`);
    }
  }

  // 6. World Bank CPI (informational — no threshold parsed from it yet).
  const cpi = byLabel(/World Bank/);
  if (cpi) lines.push(`World Bank: ${cpi.fact}`);

  if (lines.length === 0) {
    return {
      verdict: "UNCLEAR", confidence: 0,
      calculation: "No decidable threshold could be parsed from the question against the fetched primary records. The evidence is listed below; a live LLM judge (SN 64 Chutes) is needed to weigh it.",
      basis: "none",
    };
  }
  return {
    verdict: "UNCLEAR", confidence: 0.4,
    calculation: lines.join("\n"),
    basis: "partial-numbers",
  };
}
