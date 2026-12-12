/* Verbatim copy of the inline script of the original calculator on
 * https://www.caifudeguo.de/allgemein/德国丐版财富自由指南/ (fetched 2026-12-13). Test fixture only; not shipped.
 * Do not edit: the golden test runs this exact code against a fake DOM. */

// Theme toggle
(function(){
  const t = document.querySelector('[data-theme-toggle]');
  const r = document.documentElement;
  let d = matchMedia('(prefers-color-scheme:light)').matches ? 'dark' : 'light';
  r.setAttribute('data-theme', d);
  const sunIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>';
  const moonIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  if (t) {
    t.innerHTML = d === 'dark' ? sunIcon : moonIcon;
    t.addEventListener('click', () => {
      d = d === 'dark' ? 'light' : 'dark';
      r.setAttribute('data-theme', d);
      t.setAttribute('aria-label', 'Zu ' + (d === 'dark' ? 'Light' : 'Dark') + ' Mode wechseln');
      t.innerHTML = d === 'dark' ? sunIcon : moonIcon;
    });
  }
})();

function fmt(val, decimals = 0) {
  if (!isFinite(val) || isNaN(val)) return '—';
  return val.toLocaleString('de-DE', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
}

function berechneAlles() {
  // Step 1: Fonds A
  const ausgaben = parseFloat(document.getElementById('monatliche_ausgaben').value) || 0;
  const fruhAlter = parseFloat(document.getElementById('fruehrente_alter').value) || 55;
  const renteAlter = parseFloat(document.getElementById('renten_alter').value) || 67;
  const fondsA = ausgaben * 12 * (renteAlter - fruhAlter);
  document.getElementById('res_fondsA').textContent = fmt(fondsA);

  // Step 2: Gesetzliche Rente
  const ep = parseFloat(document.getElementById('entgeltpunkte').value) || 0;
  const rente = ep * 37.6;
  document.getElementById('res_rente').textContent = fmt(rente, 2);

  // Step 3: Rentenlücke
  const ausgaben_b = parseFloat(document.getElementById('ausgaben_b').value) || 0;
  const rente_b = parseFloat(document.getElementById('rente_b').value) || 0;
  const luecke = ausgaben_b - rente_b;
  document.getElementById('res_luecke').textContent = fmt(luecke, 2);

  // Step 4: Fonds B
  const luecke_c = parseFloat(document.getElementById('luecke_c').value) || 0;
  const entnahmerate = (parseFloat(document.getElementById('entnahmerate').value) || 3) / 100;
  const fondsB = entnahmerate > 0 ? (luecke_c * 12) / entnahmerate : 0;
  document.getElementById('res_fondsB').textContent = fmt(fondsB);

  // Step 5: Sparraten
  const fA = parseFloat(document.getElementById('fondsA_val').value) || 0;
  const fB = parseFloat(document.getElementById('fondsB_val').value) || 0;
  const rendite = (parseFloat(document.getElementById('rendite').value) || 5) / 100;
  const alterJetzt = parseFloat(document.getElementById('alter_jetzt').value) || 30;
  const fruehAlter2 = parseFloat(document.getElementById('fruehrente_alter2').value) || 55;
  const renteAlter2 = parseFloat(document.getElementById('renten_alter2').value) || 67;

  const n = fruehAlter2 - alterJetzt + 1; // Sparjahre bis Frührente
  const m = renteAlter2 - fruehAlter2;    // Jahre Frührente -> gesetzl. Rente

  let jahrA = 0, jahrB = 0;
  if (n > 0 && rendite > 0) {
    const sinkingFundFactor = Math.pow(1 + rendite, n) - 1;
    jahrA = fA * rendite / sinkingFundFactor;
    jahrB = fB * rendite / (sinkingFundFactor * Math.pow(1 + rendite, m));
  } else if (n > 0) {
    jahrA = fA / n;
    jahrB = fB / (n + m);
  }

  const monA = jahrA / 12;
  const monB = jahrB / 12;

  document.getElementById('res_jahrA').textContent = fmt(jahrA, 0);
  document.getElementById('res_monA').textContent = fmt(monA, 0);
  document.getElementById('res_jahrB').textContent = fmt(jahrB, 0);
  document.getElementById('res_monB').textContent = fmt(monB, 0);

  // Summary
  document.getElementById('sum_fondsA').textContent = fmt(fA) + ' €';
  document.getElementById('sum_fondsB').textContent = fmt(fB) + ' €';
  document.getElementById('sum_monA').textContent = fmt(monA, 0) + ' €';
  document.getElementById('sum_monB').textContent = fmt(monB, 0) + ' €';
  const total = monA + monB;
  document.getElementById('sum_total').innerHTML = fmt(total, 0) + ' €<span class="s-monthly"> / Monat</span>';
}

// Initial calculation
berechneAlles();
