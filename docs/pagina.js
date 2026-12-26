// Idioma: ?lang= na URL, depois a escolha salva (a mesma da página inicial), depois o navegador.
const raiz = document.documentElement;
const META = JSON.parse(document.getElementById('meta-idiomas').textContent);
const L = (pt, en) => (raiz.lang === 'en' ? en : pt);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const nf = (v, d = 0) => v.toLocaleString(raiz.lang === 'en' ? 'en-US' : 'pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const redesenhar = [];
function aplicarIdioma(id) {
  raiz.lang = id === 'en' ? 'en' : 'pt-BR';
  document.title = META[id].titulo;
  $('meta[name="description"]').content = META[id].descricao;
  for (const b of $$('.idiomas button')) b.setAttribute('aria-pressed', String(b.dataset.lang === id));
  for (const el of $$('[data-en]')) {
    const attr = el.dataset.attr || 'alt';
    if (el.dataset.pt === undefined) el.dataset.pt = el.getAttribute(attr);
    el.setAttribute(attr, id === 'en' ? el.dataset.en : el.dataset.pt);
  }
  redesenhar.forEach((f) => f());
}
let salvo = null;
try { salvo = localStorage.getItem('idioma'); } catch (e) { /* armazenamento bloqueado */ }
const daUrl = new URLSearchParams(location.search).get('lang');
const inicial = [daUrl, salvo].find((x) => x === 'pt' || x === 'en') || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
for (const b of $$('.idiomas button')) b.addEventListener('click', () => {
  aplicarIdioma(b.dataset.lang);
  try { localStorage.setItem('idioma', b.dataset.lang); } catch (e) { /* ignora */ }
  const u = new URL(location.href);
  if (u.searchParams.has('lang')) { u.searchParams.set('lang', b.dataset.lang); history.replaceState(null, '', u); }
});
const pouco = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Um dia fictício, em MW por hora. Às 9h: 1.000 de carga, 200 de vento, 150 de sol, sobram 650.
const CARGA = [720, 690, 670, 660, 670, 710, 790, 880, 950, 1000, 1030, 1040, 1030, 1040, 1050, 1050, 1060, 1110, 1210, 1260, 1230, 1120, 960, 820];
const VENTO = [310, 320, 330, 330, 320, 300, 270, 240, 220, 200, 180, 170, 170, 180, 200, 220, 240, 250, 260, 270, 280, 290, 300, 310];
const SOL = [0, 0, 0, 0, 0, 0, 20, 70, 110, 150, 340, 420, 440, 420, 340, 220, 100, 20, 0, 0, 0, 0, 0, 0];
const resid = (c) => c.map((v, i) => v - VENTO[i] - SOL[i]);
function deslocar(mwh) { // tira das horas mais altas da noite e põe nas mais baixas do dia, de 10 em 10
  const c = [...CARGA];
  for (let k = 0; k < mwh / 10; k++) { const r = resid(c); let a = 17, b = 9; for (let i = 17; i <= 22; i++) if (r[i] > r[a]) a = i; for (let i = 9; i <= 15; i++) if (r[i] < r[b]) b = i; c[a] -= 10; c[b] += 10; }
  return c;
}
// no celular o gráfico é redesenhado em medidas próprias, para o texto continuar legível
const estreito = matchMedia('(max-width:560px)');
const med = () => (estreito.matches ? { w: 350, a: 300, x0: 42, dx: 13, y0: 268, k: 0.19, fim: 341, passo: 6 } : { w: 900, a: 470, x0: 58, dx: 34.6, y0: 420, k: 0.3, fim: 854, passo: 3 });
let M = med();
const X = (h) => M.x0 + h * M.dx, Y = (v) => M.y0 - v * M.k;
const area = (sup, inf) => 'M' + sup.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L') + 'L' + inf.map((v, i) => [i, v]).reverse().map(([i, v]) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L') + 'Z';
const linha = (a) => 'M' + a.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('L');
function desenhar() {
  const mv = +$('#mv').value, h = +$('#hr').value, c = deslocar(mv), r = resid(c), r0 = resid(CARGA);
  const rv = r.map((v, i) => v + VENTO[i]);
  $('#mv-v').textContent = nf(mv) + ' MWh'; $('#hr-v').textContent = h + ' h';
  M = med(); $('#dia').setAttribute('viewBox', `0 0 ${M.w} ${M.a}`); $('#dia').classList.toggle('fino', estreito.matches);
  let s = '';
  for (const v of [0, 400, 800, 1200]) s += `<path d="M${M.x0} ${Y(v)}H${M.fim}" stroke="#201d19" stroke-opacity="${v ? 0.16 : 1}" stroke-width="${v ? 1 : 3}"/><text x="${M.x0 - 8}" y="${Y(v) + 5}" text-anchor="end">${nf(v)}</text>`;
  s += `<text x="${M.x0}" y="${Y(1200) - 14}">MW</text>`;
  for (let i = 0; i < 24; i += M.passo) s += `<text x="${X(i)}" y="${M.y0 + 27}" text-anchor="middle">${i} h</text>`;
  s += `<path d="${area(r, r.map(() => 0))}" fill="#201d19"/><path d="${area(rv, r)}" fill="#c9b48c"/><path d="${area(c, rv)}" fill="#ffb700"/>`;
  if (mv) s += `<path d="${linha(r0)}" fill="none" stroke="#f8eed9" stroke-width="2" stroke-dasharray="5 5"/><path d="${linha(CARGA)}" fill="none" stroke="#9c3314" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += `<path d="M${X(h)} ${Y(1300)}V${Y(0)}" stroke="#dd3b1b" stroke-width="3"/><circle cx="${X(h)}" cy="${Y(r[h])}" r="7" fill="#dd3b1b" stroke="#f8eed9" stroke-width="2"/>`;
  $('#d-g').innerHTML = s;
  const l = (cor, n, v) => `<tr><td>${cor ? `<i class="am" style="background:${cor}"></i>` : ''}${n}</td><td>${nf(v)}</td></tr>`;
  $('#tb').innerHTML = l('', L('Consumo', 'Demand'), c[h]) + l('#ffb700', 'Sol', SOL[h]).replace('Sol', L('Sol', 'Sun')) + l('#c9b48c', L('Vento', 'Wind'), VENTO[h]) + l('#201d19', L('Sobra para as outras usinas', 'Left for the other plants'), r[h]);
  const p0 = Math.max(...r0), p = Math.max(...r);
  const t = mv ? L(`Com ${nf(mv)} MWh fora da noite, o pico das outras usinas cai de ${nf(p0)} para ${nf(p)} MW. O dia consome a mesma energia.`, `With ${nf(mv)} MWh moved out of the evening, the peak for the other plants falls from ${nf(p0)} to ${nf(p)} MW. The day uses the same energy.`)
    : L(`Sem mexer em nada, as outras usinas precisam chegar a ${nf(p0)} MW no começo da noite. Ao meio-dia bastavam ${nf(r0[12])}.`, `If nothing changes, the other plants must reach ${nf(p0)} MW in the early evening. At noon ${nf(r0[12])} was enough.`);
  $('#ver').textContent = t; $('#d-t').textContent = t;
}
for (const i of ['#mv', '#hr']) $(i).addEventListener('input', desenhar);
estreito.addEventListener('change', desenhar);
redesenhar.push(desenhar);

aplicarIdioma(inicial);
