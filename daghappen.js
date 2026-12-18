import {dagOpBonaire} from "./boodschappen.js";

const copy = {
  nl: {
    title:"Daghappen Bonaire", intro:"Ontdek wat restaurants op Bonaire serveren en voor welke prijs.",
    today:"Vandaag", tomorrow:"Morgen", date:"Kies een datum", search:"Zoek een restaurant of gerecht",
    budget:"Prijs per persoon", any:"Elke prijs", under:"Tot en met", empty:"Voor deze dag zijn nog geen daghappen geplaatst.",
    noMatch:"Geen daghappen gevonden met deze filters.", reset:"Wis filters", loading:"Daghappen laden…",
    offline:"De daghappen konden niet worden geladen.", demo:"Demo met fictieve gerechten en prijzen.",
    allergens:"Allergenen volgens het restaurant", booking:"Reserveer bij het restaurant", unavailable:"Prijs onbekend"
  },
  en: {
    title:"Bonaire daily specials", intro:"See what restaurants on Bonaire are serving and how much it costs.",
    today:"Today", tomorrow:"Tomorrow", date:"Choose a date", search:"Find a restaurant or dish",
    budget:"Price per person", any:"Any price", under:"Up to", empty:"No specials have been posted for this day yet.",
    noMatch:"No specials match these filters.", reset:"Clear filters", loading:"Loading daily specials…",
    offline:"Daily specials could not be loaded.", demo:"Demo with fictional dishes and prices.",
    allergens:"Allergens listed by the restaurant", booking:"Book with the restaurant", unavailable:"Price unavailable"
  },
  pap: {
    title:"Plato di dia na Boneiru", intro:"Wak kiko restorantnan na Boneiru ta sirbi i kuantu e ta kosta.",
    today:"Awe", tomorrow:"Mañan", date:"Skohe un fecha", search:"Buska un restorant òf un plato",
    budget:"Preis pa persona", any:"Tur preis", under:"Te na", empty:"Ainda no tin plato di dia publiká pa e fecha aki.",
    noMatch:"No tin plato di dia ku ta kuadra ku e filtronan.", reset:"Kita filtronan", loading:"Kargando platonan di dia…",
    offline:"No por a karga e platonan di dia.", demo:"Demo ku platonan i preis fiktisio.",
    allergens:"Alérgenonan segun e restorant", booking:"Reservá na e restorant", unavailable:"Preis deskonosí"
  }
};

export function nextSpecialDate(day) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function specialUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch { return ""; }
}

const fold = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const amount = value => (typeof value === "number" || typeof value === "string" && value.trim())
  && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : Infinity;

function sampleSpecials(day) {
  return [
    {restaurant:"Demo • Patio", gerecht:"Stoof met funchi", prijs:15, datum:day, omschrijving:"Met gestoofde groenten en gebakken funchi."},
    {restaurant:"Demo • Kustkeuken", gerecht:"Vis met limoenrijst", prijs:22.5, datum:day, allergenen:"Vis", omschrijving:"Met komkommer en limoen."},
    {restaurant:"Demo • Patio", gerecht:"Pompoencurry", prijs:14, datum:nextSpecialDate(day), omschrijving:"Met kikkererwten en rijst."}
  ];
}

export function startDaghappen({getLang, esc, test, connected}) {
  const el = id => document.getElementById(id);
  const view = el("pagina-daghappen");
  const input = el("dh-date"), query = el("dh-search"), budget = el("dh-budget");
  let records = [], mode = "today", lastDay = dagOpBonaire();
  let state = test ? "ready" : connected ? "loading" : "offline";

  function render() {
    const lang = getLang();
    const l = copy[lang] || copy.nl;
    const today = dagOpBonaire(), tomorrow = nextSpecialDate(today);
    lastDay = today;
    input.min = today;
    if (mode === "today" || !input.value || input.value < today) {
      input.value = today;
      mode = "today";
    } else if (mode === "tomorrow") input.value = tomorrow;
    view.querySelectorAll("[data-special-text]").forEach(node => { node.textContent = l[node.dataset.specialText]; });
    view.querySelectorAll("[data-special-day]").forEach(btn => {
      btn.setAttribute("aria-pressed", String(input.value === (btn.dataset.specialDay === "today" ? today : tomorrow)));
    });
    for (const option of budget.options) option.textContent = option.value ? l.under + " $" + option.value : l.any;
    el("dh-demo").hidden = !test;
    const data = test ? sampleSpecials(today) : records;
    const byPrice = (a,b) => amount(a.prijs) - amount(b.prijs) || String(a.restaurant).localeCompare(String(b.restaurant));
    const todayRows = data.filter(d => d.datum === today).sort(byPrice);
    const dayRows = data.filter(d => d.datum === input.value);
    const term = fold(query.value.trim());
    const rows = dayRows.filter(d => fold([d.restaurant,d.gerecht,d.omschrijving].join(" ")).includes(term)
      && (!budget.value || amount(d.prijs) <= Number(budget.value))).sort(byPrice);
    const money = value => Number.isFinite(amount(value)) ? "$" + amount(value).toFixed(2) : l.unavailable;
    const message = state === "ready" ? l.empty : l[state];
    const empty = text => '<p class="klein">' + esc(text) + '</p>';
    el("dhvoorproef").innerHTML = (test ? empty(l.demo) : "") + (state === "ready" && todayRows.length ?
      todayRows.slice(0,3).map(d => `<div class="dh"><span><b>${esc(d.restaurant)}</b> · ${esc(d.gerecht)}</span><span class="kosten">${money(d.prijs)}</span></div>`).join("") : empty(message));
    el("dh-status").textContent = state !== "ready" || !dayRows.length ? message : !rows.length ? l.noMatch : "";
    el("dh-reset").hidden = !(query.value || budget.value);
    el("daghappenlijst").innerHTML = state !== "ready" ? "" : rows.map(d => {
      const photo = specialUrl(d.foto), booking = specialUrl(d.reserveringslink);
      return `<article class="dh-special">
        ${photo ? `<img loading="lazy" alt="" referrerpolicy="no-referrer" src="${esc(photo)}">` : ""}
        <div class="dh-body"><div class="dh-line"><span>${esc(d.restaurant)}</span><strong>${money(d.prijs)}</strong></div>
        <h3>${esc(d.gerecht)}</h3>${d.omschrijving ? `<p>${esc(d.omschrijving)}</p>` : ""}
        ${d.allergenen ? `<p class="klein">${esc(l.allergens)} · ${esc(d.allergenen)}</p>` : ""}
        ${booking ? `<a href="${esc(booking)}" target="_blank" rel="noopener noreferrer">${esc(l.booking)} ↗</a>` : ""}</div></article>`;
    }).join("");
  }

  view.querySelectorAll("[data-special-day]").forEach(btn => btn.onclick = () => { mode = btn.dataset.specialDay; render(); });
  input.onchange = () => { mode = "date"; render(); };
  query.oninput = budget.onchange = render;
  el("dh-reset").onclick = () => { query.value = budget.value = ""; render(); query.focus(); };
  const refreshDay = () => { if (lastDay !== dagOpBonaire()) render(); };
  document.addEventListener("visibilitychange", refreshDay);
  window.setInterval(refreshDay, 60000);
  return {render, update(data, status) { records = data; state = status; render(); }};
}
