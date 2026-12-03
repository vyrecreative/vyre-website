(() => {
  "use strict";

  const selectors = [...document.querySelectorAll("[data-market-select]")];
  const routes = new Map(
    [...(selectors[0]?.options ?? [])].map(({ value }) => [
      value === "/" ? "en-us" : value.replaceAll("/", ""),
      value
    ])
  );

  // Preserve explicit links shared by the two previous site versions.
  const query = new URLSearchParams(location.search);
  // Discard inquiry fields that may occur in links from the former form.
  const privateKeys = ["email", "businessUrl", "goal", "website", "startedAt"];
  if (privateKeys.some(key => query.has(key))) {
    for (const key of privateKeys) query.delete(key);
    const clean = new URL(location.href);
    clean.search = query.toString();
    history.replaceState(history.state, "", clean.pathname + clean.search + clean.hash);
  }
  const requested = query.get("market") || query.get("lang");
  const legacyRoute = routes.get(requested?.toLowerCase());
  query.delete("market");
  query.delete("lang");
  function destination(path) {
    const target = new URL(path, location.origin);
    target.search = query.toString();
    target.hash = location.hash;
    return target.pathname + target.search + target.hash;
  }
  if (legacyRoute) {
    location.replace(destination(legacyRoute));
    return;
  }

  selectors.forEach((select) => {
    select.addEventListener("change", () => {
      const path = [...routes.values()].find((route) => route === select.value);
      if (path) location.assign(destination(path));
    });
  });

  document.documentElement.classList.add('market-ready');

  const marketLinks = document.querySelectorAll('nav a[hreflang]');
  function refreshMarketLinks() {
    marketLinks.forEach((link) => {
      if ([...routes.values()].includes(link.pathname)) link.href = destination(link.pathname);
    });
  }
  refreshMarketLinks();
  window.addEventListener("hashchange", refreshMarketLinks);

  const { currency } = document.documentElement.dataset;
  const prices = [...document.querySelectorAll("[data-usd]")];
  const note = document.querySelector("[data-market-note]");
  if (currency === "USD" || !prices.length || !note) return;

  async function updateEstimates() {
    const locale = document.documentElement.lang;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    try {
      const endpoint = new URL("https://api.frankfurter.dev/v2/rates");
      endpoint.searchParams.set("base", "USD");
      endpoint.searchParams.set("quotes", currency);
      const response = await fetch(endpoint, {
        signal: controller.signal,
        credentials: "omit",
        referrerPolicy: "no-referrer"
      });
      if (!response.ok) throw new Error();
      const rows = await response.json();
      const quote = rows.find((row) => row.base === "USD" && row.quote === currency);
      const rate = quote?.rate;
      if (!Number.isFinite(rate) || rate <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(quote.date)) {
        throw new Error();
      }
      const asOf = new Date(quote.date + "T00:00:00Z");
      if (!Number.isFinite(asOf.getTime()) || asOf.toISOString().slice(0, 10) !== quote.date) {
        throw new Error();
      }
      const dateText = new Intl.DateTimeFormat(locale, {
        year: "numeric", month: "short", day: "numeric", timeZone: "UTC"
      }).format(asOf);
      const money = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "code" });
      prices.forEach((label) => {
        const usd = Number(label.dataset.usd);
        if (Number.isFinite(usd) && usd > 0) label.textContent = "≈ " + money.format(usd * rate);
      });
      note.textContent = "Prices are in US dollars. " + currency +
        " estimates use Frankfurter’s reference rate for " + dateText +
        ". Stripe confirms the final charge before payment.";
    } catch {
      note.textContent = "Prices are in US dollars. The " + currency +
        " estimate is unavailable. Stripe confirms the final charge before payment.";
    } finally {
      window.clearTimeout(timeout);
    }
  }

  updateEstimates();
})();
