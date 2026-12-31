// Usado pelo site (build.mjs) e pelo painel (prévia ao vivo). Todo texto passa por esc() antes de virar HTML.
export const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const cru = t => String(t ?? '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const enfase = t => t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
// **negrito**, *itálico* e [texto](endereço)
export const marca = (t, ic) => { const l = []; const h = esc(t).replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (tudo, x, u) => {
  if (/^\/(?!\/)/.test(u) || /^#/.test(u)) l.push(`<a href="${u}">${enfase(x)}</a>`);
  else if (/^https?:\/\//.test(u)) l.push(`<a class="bx" href="${u}" rel="noopener">${enfase(x)}${ic ? ic('arrow-up-right', 18, 2) : ''}</a>`);
  else return tudo; return `\u0001${l.length - 1}\u0001` });
  return enfase(h).replace(/\n/g, '<br>').replace(/\u0001(\d+)\u0001/g, (_, i) => l[i]) };
export const semMarca = t => String(t ?? '').replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, '$1').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
// caminho de volta: HTML do site para o texto que aparece no painel
export const desmarca = h => cru(String(h).replace(/<br\s*\/?>/g, '\n').replace(/<\/?strong>/g, '**').replace(/<\/?em>/g, '*'));
export const fazIc = m => (n, s = 24, w = 1.8) => `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${m[n] || m['circle-check']}</svg>`;
export const fazIco = ic => (n, c = '', s = 22) => `<span class="ico ${c}">${ic(n, s)}</span>`;
export const slugar = t => semMarca(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '');
const ls = x => Array.isArray(x) ? x : [], tem = x => semMarca(x) !== '';
const TEC = ['sp', 'st esc', 'sm esc', 'sc', 'lm esc'];
export const tecido = t => TEC.includes(t) ? t : 'sp';

export function blocos(lista, { ic, ico, foto }) {
  const m = t => marca(t, ic), partes = [];
  const lado = (x, c) => `<div class="${c}"><b>${ico(x?.ico, '', 20)}${m(x?.titulo)}</b>${ls(x?.itens).filter(tem).map(t => `<p>${m(t)}</p>`).join('')}</div>`;
  const tipos = {
    texto: b => String(b.t ?? '').split(/\n\s*\n/).filter(tem).map(p => `<p>${m(p.trim())}</p>`).join(''),
    titulo: b => tem(b.t) ? (partes.push(m(b.t)), `<h2 id="parte-${partes.length}">${m(b.t)}</h2>`) : '',
    foto: b => b.foto ? `<div class="fta">${foto(b.foto)}</div>` : '',
    lista: b => `<ul>${ls(b.itens).filter(tem).map(t => `<li>${m(t)}</li>`).join('')}</ul>`,
    cartoes: b => { const l = ls(b.itens).filter(x => tem(x.titulo) || tem(x.t)); return `<ul class="gi${l.some(x => tem(x.titulo)) ? ' gg' : ''}">${l.map(x => `<li>${ico(x.ico, '', 20)}<span>${tem(x.titulo) ? `<b>${m(x.titulo)}</b>` : ''}${m(x.t)}</span></li>`).join('')}</ul>` },
    passos: b => `<ol class="ps">${ls(b.itens).filter(tem).map(t => `<li><span>${m(t)}</span></li>`).join('')}</ol>`,
    citacao: b => tem(b.t) ? `<blockquote>${m(b.t)}</blockquote>` : '',
    destaque: b => `<div class="cx2t ${tecido(b.cor)}">${ico(b.ico, '', 20)}<div>${tem(b.t) ? `<p>${m(b.t)}</p>` : ''}${ls(b.itens).some(tem) ? `<ol>${ls(b.itens).filter(tem).map(t => `<li>${m(t)}</li>`).join('')}</ol>` : ''}</div></div>`,
    comparacao: b => `<div class="vs">${lado(b.a, 'sc')}${lado(b.b, 'sm esc')}</div>`,
    valores: b => `<div class="vs prc">${ls(b.itens).map((x, i) => `<div class="${i % 2 ? 'sc' : 'sp'}"><b>${m(x.titulo)}</b><p>${m(x.t)}</p></div>`).join('')}</div>`,
    tabela: b => `<dl class="trd"><div class="cb"><dt>${m(b.ca)}</dt><dd>${m(b.cb)}</dd></div>${ls(b.linhas).filter(x => tem(x.a) || tem(x.b)).map(x => `<div><dt>${ico('search')}${m(x.a)}</dt><dd>${m(x.b)}</dd></div>`).join('')}</dl>`,
    checklist: b => `<div class="mq">${ls(b.itens).filter(tem).map(t => `<label><input type="checkbox"><span>${m(t)}</span></label>`).join('')}</div>`
  };
  return { html: ls(lista).map(b => Object.hasOwn(tipos, b?.tipo) ? tipos[b.tipo](b) : '').join('\n'), partes };
}
// página completa do artigo, do topo até o card do Yulo
export function artigo(a, { ic, ico, foto, mig = '', autor = '', botao = '', base = '' }) {
  const { html, partes } = blocos(a.blocos, { ic, ico, foto }), m = t => marca(t, ic);
  const palavras = html.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length, min = Math.max(1, Math.ceil(palavras / 180)), res = ls(a.res).filter(tem);
  return { palavras, min, html: `<div class="lido" aria-hidden="true"><i></i></div><article><header class="cab cf cart ${tecido(a.tec)}">${foto(a.foto, 1)}<div class="w">${mig}<h1 class="ser">${m(a.titulo)}</h1><p class="sub">${esc(semMarca(a.desc))}</p><ul class="meta"><li>${ic('user', 17)}<a href="/sobre">Yulo Meira</a></li><li>${ic('calendar', 17)}<time datetime="${esc(a.data)}">${esc(String(a.data).split('-').reverse().join('/'))}</time></li><li>${ic('clock', 17)}${min} min de leitura</li></ul></div></header>
${res.length ? `<div class="w"><section class="tl3 lb" aria-label="Resumo do artigo"><h2>${ico('lightbulb', 't')}Em ${['', 'uma linha', 'duas linhas', 'três linhas'][res.length] || 'poucas linhas'}</h2><ol>${res.map(x => `<li><span>${m(x)}</span></li>`).join('')}</ol></section></div>` : ''}
<div class="s arts"><div class="w arti"><aside>${partes.length ? `<details class="idx card lb" open><summary>${ico('list-checks', 'c')}Neste artigo${ic('chevron-down', 20)}</summary><ol>${partes.map((t, i) => `<li><a href="#parte-${i + 1}">${t.replace(/<\/?a[^>]*>/g, '')}</a></li>`).join('')}</ol></details>` : ''}<button class="bv vcl comp2" data-link="${esc(base + '/artigos/' + a.slug)}">${ic('share-2', 18)}<span aria-live="polite">Compartilhar</span></button></aside><div class="texto card lb">${html}
<div class="autor sm esc">${autor}<div><h3>Quer isso no seu site?</h3><p>Eu sou o Yulo e faço <strong>sites pra quem cuida de gente</strong>. Me conta como você atende.</p>${botao}</div></div></div></div></div></article>` };
}
