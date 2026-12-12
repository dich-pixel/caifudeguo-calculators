// Verbatim port (DOM-free) of berechneAlles() from the live page, for golden-test purposes. Raw values are strings as read from <input>.value.
const num = (v, d) => parseFloat(v) || d;
export function original(i) {
  const ausgaben = num(i.monatliche_ausgaben, 0), fruh = num(i.fruehrente_alter, 55), rAlter = num(i.renten_alter, 67);
  const fondsA_step1 = ausgaben * 12 * (rAlter - fruh);
  const rente = num(i.entgeltpunkte, 0) * 37.6;
  const luecke = num(i.ausgaben_b, 0) - num(i.rente_b, 0);
  const lc = num(i.luecke_c, 0), er = num(i.entnahmerate, 3) / 100;
  const fondsB_step4 = er > 0 ? (lc * 12) / er : 0;
  const fA = num(i.fondsA_val, 0), fB = num(i.fondsB_val, 0), r = num(i.rendite, 5) / 100;
  const jetzt = num(i.alter_jetzt, 30), fruh2 = num(i.fruehrente_alter2, 55), rAlter2 = num(i.renten_alter2, 67);
  const n = fruh2 - jetzt + 1, m = rAlter2 - fruh2;
  let jahrA = 0, jahrB = 0;
  if (n > 0 && r > 0) { const f = Math.pow(1 + r, n) - 1; jahrA = fA * r / f; jahrB = fB * r / (f * Math.pow(1 + r, m)); }
  else if (n > 0) { jahrA = fA / n; jahrB = fB / (n + m); }
  return { fondsA_step1, rente, luecke, fondsB_step4, jahrA, monA: jahrA / 12, jahrB, monB: jahrB / 12, total: jahrA / 12 + jahrB / 12 };
}
