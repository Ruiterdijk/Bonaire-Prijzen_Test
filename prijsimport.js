// Leest een ingevulde prijslijst (CSV) en vult het bestaande prijzenformulier in Beheer. Schrijft zelf niets weg.
const norm = s => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

function splitRegel(regel, sep) {
  const uit = [""];
  let quote = false;
  for (let i = 0; i < regel.length; i++) {
    const c = regel[i];
    if (c === '"') {
      if (quote && regel[i + 1] === '"') { uit[uit.length - 1] += '"'; i++; } else quote = !quote;
    } else if (c === sep && !quote) uit.push("");
    else uit[uit.length - 1] += c;
  }
  return uit.map(v => v.trim());
}

// 2027-01-03, 3-1-2027 of 3/1/2027 (dag eerst). Leeg blijft leeg, onleesbaar geeft null.
export function leesDatum(txt) {
  const t = String(txt ?? "").trim();
  if (!t) return "";
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), j, mnd, d;
  if (m) [, j, mnd, d] = m;
  else if ((m = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/))) [, d, mnd, j] = m;
  else return null;
  const iso = `${j}-${String(mnd).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const test = new Date(iso + "T00:00:00Z");
  return !isNaN(test) && test.toISOString().slice(0, 10) === iso ? iso : null;
}

export function leesPrijslijst(tekst) {
  const regels = String(tekst ?? "").replace(/^\uFEFF/, "").split(/\r?\n/).filter(r => r.trim());
  if (!regels.length) throw Error("Het bestand is leeg.");
  const sep = [";", "\t", ","].find(s => splitRegel(regels[0], s).length > 1);
  const kop = sep ? splitRegel(regels[0], sep) : [];
  if (norm(kop[0]) !== "product") throw Error("De eerste kolom moet 'Product' heten.");
  const winkels = [];
  let maatKolom = -1, datumKolom = -1;
  kop.forEach((naam, i) => {
    if (!i) return;
    const n = norm(naam);
    if (n === "maat") maatKolom = i;
    else if (n.startsWith("datum")) datumKolom = i;
    else if (n) winkels.push({ naam: n.replace(/\s*\(\$\)$/, ""), i });
  });
  const rijen = regels.slice(1).map(r => {
    const v = splitRegel(r, sep);
    return {
      product: v[0] || "",
      maat: maatKolom < 0 ? "" : v[maatKolom] || "",
      datum: datumKolom < 0 ? "" : leesDatum(v[datumKolom]),
      prijzen: Object.fromEntries(winkels.map(w => [w.naam, (v[w.i] || "").replace(/^\$\s*/, "")]).filter(x => x[1]))
    };
  });
  return { winkels: winkels.map(w => w.naam), rijen };
}

// Koppelt de rijen aan producten voor één supermarkt. Bij twijfel wordt niets ingevuld.
export function koppelPrijzen(lijst, producten, winkelNaam, prodNaam, fmtPak, parseCenten) {
  const winkel = norm(winkelNaam);
  const gevonden = [], overgeslagen = [];
  if (!lijst.winkels.includes(winkel)) return { kolom: false, gevonden, overgeslagen };
  const gezien = new Set();
  for (const r of lijst.rijen) {
    const prijs = r.prijzen[winkel];
    if (!prijs) continue;
    const kandidaten = producten.filter(p => p.actief !== false && norm(prodNaam(p)) === norm(r.product) &&
      (!r.maat || norm(fmtPak(p.eenheid, p.pakGrootte)).replace(/ /g, "") === norm(r.maat).replace(/ /g, "")));
    const reden = kandidaten.length === 0 ? "product of maat niet gevonden"
      : kandidaten.length > 1 ? "meer dan één product past"
      : gezien.has(kandidaten[0].id) ? "staat dubbel in de lijst"
      : parseCenten(prijs) === null ? "ongeldige prijs"
      : r.datum === null ? "onleesbare datum" : "";
    if (reden) { overgeslagen.push(`${r.product}: ${reden}`); continue; }
    gezien.add(kandidaten[0].id);
    gevonden.push({ id: kandidaten[0].id, naam: r.product, prijs, datum: r.datum });
  }
  return { kolom: true, gevonden, overgeslagen };
}
