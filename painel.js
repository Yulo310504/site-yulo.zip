import ICONES from './icones.js';
import PAG from './paginas.js';
import { esc, marca, semMarca, desmarca, slugar, fazIc, fazIco, artigo } from './blocos.js';
const raiz = document.documentElement.dataset.raiz, demo = document.documentElement.dataset.demo === '1';
const $ = (s, c = document) => c.querySelector(s), ic = fazIc(ICONES), ico = fazIco(ic), tela = $('#tela');
const copia = o => JSON.parse(JSON.stringify(o)), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` };
// cria elementos sem passar texto por innerHTML. {html} só recebe ícones ou o que já saiu de esc()/marca()
const el = (t, p = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(p)) { if (v == null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else if (k === 'value') e.value = v; else e.setAttribute(k, v) } e.append(...f.flat().filter(x => x != null && x !== false)); return e };
const icone = (n, s = 18) => el('span', { html: ic(n, s), style: 'display:contents' });
const botao = (t, n, f, c = '') => el('button', { type: 'button', class: 'bo ' + c, onclick: f }, n && icone(n), t);
const mini = (n, t, f, c = '') => el('button', { type: 'button', class: 'ai p ' + c, title: t, 'aria-label': t, onclick: f }, icone(n, 17));
let tAviso; const avisa = (t, erro = 0, fica = 0) => { const a = $('.aviso'); a.className = 'aviso' + (erro ? ' er' : ''); a.replaceChildren(...[t].flat()); clearTimeout(tAviso); if (!fica) tAviso = setTimeout(() => a.replaceChildren(), erro ? 9000 : 4500) };

/* ---------- conversa com o servidor ---------- */
// S = o que está gravado; E = o que está na tela
let S = {}, E = {}, SHA = {}, versao = '', novas = {}, vistas = {}, aba = 'artigos', aberto = null;
async function api(acao, d = {}) {
  if (demo) return simula(acao, d);
  let r; try { r = await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ acao, ...d }) }) } catch { throw Error('Sem conexão com o servidor. O que você escreveu continua aqui.') }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && acao !== 'entrar') { await pedeSenha(); return api(acao, d) }
  if (!r.ok) throw Error(j.erro || (r.status === 404 ? 'Não achei a API do painel. Ela só funciona no site publicado na Vercel.' : `Erro ${r.status}. Tente de novo.`)); return j;
}
let D; async function simula(acao, d) {
  if (!D) { const m = (await import('./demo.js')).default; D = { v: 'demo', arquivos: {} }; let n = 0; const poe = (p, x) => D.arquivos[p] = { sha: 's' + n++, dados: x }; poe('site.json', m.site); poe('fotos.json', m.fotos); poe('projetos.json', m.projetos); for (const a of m.artigos) poe(`artigo-${a.slug}.json`, a) }
  if (acao === 'estado') return copia(D); if (acao === 'enviar') return { sha: 'x' };
  if (acao === 'salvar') { const shas = {}; for (const a of d.arquivos) { shas[a.path] = 's' + Math.random(); D.arquivos[a.path] = { sha: shas[a.path], dados: copia(a.dados) } } for (const a of d.apagar || []) delete D.arquivos[a.path]; return { v: 'demo', shas } } return {};
}
async function carrega() {
  const r = await api('estado'); versao = r.v; SHA = {}; S = { artigos: {} };
  for (const [p, a] of Object.entries(r.arquivos)) { SHA[p] = a.sha; const m = /^artigo-(.+)\.json$/.exec(p); if (m) S.artigos[m[1]] = a.dados; else S[p.slice(0, -5)] = a.dados }
  for (const k of ['msgs', 'seo', 'textos', 'fotos']) S.site[k] ??= {};
  E = copia(S); novas = {};
}
const limpaProj = l => l.map(({ vis, novo, ...p }) => p);
const sujo = () => ['site', 'projetos', 'fotos'].filter(k => k === 'projetos' ? !igual(limpaProj(S[k]), limpaProj(E[k])) : !igual(S[k], E[k]));
const artSujo = () => aberto && aberto.tipo === 'artigo' && !igual(aberto.antes, aberto.a);
addEventListener('beforeunload', e => { if (!demo && (sujo().length || artSujo())) e.preventDefault() });

// grava os arquivos e as fotos novas em um commit só
async function grava({ arquivos = {}, apagar = [], rascunho = 0, titulo }) {
  const imagens = [], usadas = Object.entries(novas); avisa('Gravando…', 0, 1);
  for (const [, n] of usadas) for (const [path, b] of n) imagens.push({ path, sha: (n.shas ??= {})[path] ??= (await api('enviar', { base64: b })).sha });
  if (usadas.length || !igual(S.fotos, E.fotos)) arquivos['fotos.json'] = E.fotos;
  const env = copia(arquivos), r = await api('salvar', { arquivos: Object.entries(env).map(([path, dados]) => ({ path, dados, sha: SHA[path] || null })), imagens, apagar: apagar.map(path => ({ path, sha: SHA[path] })), rascunho: !!rascunho, titulo });
  for (const p of Object.keys(env)) { SHA[p] = r.shas[p]; const m = /^artigo-(.+)\.json$/.exec(p); if (m) S.artigos[m[1]] = copia(env[p]), E.artigos[m[1]] = copia(env[p]); else S[p.slice(0, -5)] = copia(env[p]) }
  for (const p of apagar) { delete SHA[p]; const k = p.slice(7, -5); delete S.artigos[k]; delete E.artigos[k] }
  novas = {}; barra(); if (rascunho) avisa('Rascunho salvo. Só você vê.'); else acompanha(r.v);
}
async function acompanha(v) {
  if (demo) return avisa('Pronto! Aqui é a demonstração, então nada foi pro ar de verdade.');
  avisa('Gravado. A Vercel está publicando, e isso costuma levar cerca de um minuto…', 0, 1);
  for (let i = 0; i < 50; i++) { await new Promise(r => setTimeout(r, 6000)); try { const j = await (await fetch('/versao.json?' + Date.now(), { cache: 'no-store' })).json(); if (j.v === v) return avisa(['Já está no ar! ', el('a', { href: '/', target: '_blank', rel: 'noopener' }, 'Abrir o site')], 0, 1) } catch {} }
  avisa('Está gravado, mas a publicação demorou mais que o normal. Confira em Deployments, na Vercel.', 1, 1);
}
const tenta = async f => { try { await f() } catch (e) { avisa(e.message, 1) } };
const ocupa = f => async ev => { const b = ev.currentTarget; if (b.disabled) return; b.disabled = true; await tenta(f); b.disabled = false };

/* ---------- entrada ---------- */
function pedeSenha() {
  return new Promise(ok => { const d = el('dialog', { class: 'dlg pq lgd', style: 'background:none;box-shadow:none;overflow:visible' }), er = el('p', { class: 'er', role: 'alert' }), s = el('input', { type: 'password', id: 'senha', autocomplete: 'current-password', required: true }), b = el('button', { class: 'bo pr' }, 'Entrar');
    d.append(el('div', { class: 'lg', style: 'min-height:0;padding:0' }, el('form', { class: 'sm', onsubmit: async e => { e.preventDefault(); b.disabled = true; er.textContent = ''; try { await api('entrar', { senha: s.value }); d.close(); d.remove(); ok() } catch (x) { er.textContent = x.message; s.select() } b.disabled = false } }, el('span', { class: 'logo' }), el('h1', {}, 'Que bom te ver, Yulo'), el('p', {}, 'Sua senha abre o painel por 12 horas neste aparelho.'), el('label', { for: 'senha' }, 'Senha', s), er, b)));
    d.addEventListener('cancel', e => e.preventDefault()); document.body.append(d); d.showModal(); s.focus() });
}

/* ---------- janelas ---------- */
function janela(titulo, corpo, pq = 0) { const d = el('dialog', { class: 'dlg' + (pq ? ' pq' : ''), 'aria-label': titulo }), f = () => d.close(); d.append(el('button', { type: 'button', class: 'ai fx1', 'aria-label': 'Fechar', onclick: f }, icone('x')), el('div', {}, el('h2', {}, titulo), corpo)); d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) f() }); document.body.append(d); d.showModal(); return f }
const pergunta = (t, txt, sim, mal = 0) => new Promise(ok => { let r = false; const f = janela(t, el('div', { class: 'g' }, el('p', {}, txt), el('div', { class: 'acs' }, botao(sim, '', () => { r = true; f() }, mal ? 'pr' : 'pr'), botao('Voltar', '', () => f()))), 1); document.querySelector('dialog.pq:last-of-type').addEventListener('close', () => ok(r)) });
const urlFoto = f => vistas[f.arq] || raiz + 'img/' + f.arq;
const foto = id => E.fotos[id] || E.fotos.projeto;
// foto enviada há pouco pode ainda não estar no site: busca direto no GitHub
async function confereFotos() { for (const f of Object.values(E.fotos)) if (f.arq.startsWith('envio-') && !vistas[f.arq] && !demo) { const ok = await new Promise(r => { const i = new Image(); i.onload = () => r(1); i.onerror = () => r(0); i.src = raiz + 'img/' + f.arq }); if (!ok) try { const j = await api('imagem', { caminho: f.arq }); vistas[f.arq] = `data:image/${j.tipo};base64,${j.base64}` } catch {} } }

async function preparaFoto(arq, telaCheia) {
  if (!/^image\//.test(arq.type)) throw Error('Escolha um arquivo de imagem.');
  const im = new Image(), u = URL.createObjectURL(arq); im.src = u; try { await im.decode() } catch { throw Error('Não consegui abrir essa imagem. Tente em JPG ou PNG.') }
  const faz = async (w, q) => { const esc1 = Math.min(1, w / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * esc1); c.height = Math.round(im.naturalHeight * esc1); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height);
    let b = await new Promise(r => c.toBlob(r, 'image/webp', q)); if (!b || b.type !== 'image/webp') b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (b.size > 2.4e6) { if (q > .5) return faz(w, q - .15); throw Error('A imagem ficou pesada demais. Tente uma menor.') } const d = await new Promise(r => { const l = new FileReader(); l.onload = () => r(l.result); l.readAsDataURL(b) }); return { d, w: c.width, h: c.height, e: b.type === 'image/webp' ? 'webp' : 'jpg' } };
  const g = await faz(telaCheia ? 1200 : 1600, .82), p = telaCheia ? null : await faz(720, .8); URL.revokeObjectURL(u); return { g, p };
}
// escolhe da biblioteca ou envia uma nova
function escolheFoto(atual, telaCheia, faz) {
  const corpo = el('div', { class: 'g' }), arq = el('input', { type: 'file', accept: 'image/*', class: 'sel', id: 'arq-foto' }); let fecha;
  arq.addEventListener('change', () => tenta(async () => { const a = arq.files[0]; if (!a) return; avisa('Preparando a foto…', 0, 1); const { g, p } = await preparaFoto(a, telaCheia); avisa('Foto pronta.'); fecha();
    const alt = el('input', { id: 'alt-foto', maxlength: '160' }), im = el('img', { src: g.d, alt: '', style: 'max-height:300px;width:100%;object-fit:contain;border-radius:16px;background:#ece7dd' });
    const f2 = janela('O que aparece nessa foto?', el('form', { class: 'g', onsubmit: e => { e.preventDefault(); if (!alt.value.trim()) return alt.focus(); const nome = (slugar(alt.value).slice(0, 44).replace(/-+$/, '') || 'foto') + '-' + Date.now().toString(36), id = nome, base = 'envio-' + nome; E.fotos[id] = { arq: `${base}.${g.e}`, w: g.w, h: g.h, alt: alt.value.trim(), x: 50, y: telaCheia ? 0 : 50, ...(p ? { peq: `${base}-720.${p.e}` } : { tela: true }) }; novas[id] = [[`${base}.${g.e}`, g.d.split(',')[1]], ...(p ? [[`${base}-720.${p.e}`, p.d.split(',')[1]]] : [])]; vistas[`${base}.${g.e}`] = g.d; f2(); faz(id) } }, im, el('div', { class: 'cp' }, el('label', { for: 'alt-foto' }, 'Descrição'), alt, el('span', { class: 'dc' }, 'Uma frase simples, como “Mesa com caderno e café”. Ajuda quem usa leitor de tela e o Google.')), el('button', { class: 'bo pr' }, 'Usar essa foto')), 1); alt.focus() }));
  corpo.append(el('div', {}, el('label', { class: 'bo pr', for: 'arq-foto', style: 'cursor:pointer' }, icone('upload'), 'Enviar do computador ou celular'), arq), el('div', { class: 'gal' }, Object.entries(E.fotos).filter(([, f]) => !!f.tela === !!telaCheia).reverse().map(([id, f]) => el('button', { type: 'button', 'aria-pressed': String(id === atual), onclick: () => { fecha(); faz(id) } }, el('img', { src: urlFoto(f), alt: '', loading: 'lazy' }), el('span', {}, f.alt)))));
  fecha = janela('Escolha uma foto', corpo);
}
function escolheIcone(atual, faz) { const f = janela('Escolha um ícone', el('div', { class: 'ics' }, Object.keys(ICONES).filter(n => !/^(arrow|chevron|bold|italic|heading|menu|x$|log-out|undo|plus|save|trash|copy)/.test(n)).map(n => el('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(n === atual), onclick: () => { f(); faz(n) } }, icone(n, 22))))) }

/* ---------- campos ---------- */
let cid = 0; const CORES = [['sp', 'Azul claro'], ['st esc', 'Terracota'], ['sm esc', 'Marinho'], ['sc', 'Linho']];
function campo(o, k, { t = 'linha', r = '', d = '', max, sub, novo, dado = '', tela: tc, ops, rows = 4 }, muda) {
  const id = 'c' + ++cid, cx = el('div', { class: 'cp' }), n = el('span', { class: 'n' }), dica = d && el('span', { class: 'dc' }, d);
  const conta = () => { if (max) { const l = semMarca(o[k]).length; n.textContent = `${l} de ${max}`; n.classList.toggle('x', l > max) } };
  if (r) cx.append(['linha', 'area', 'simples', 'opcao', 'data'].includes(t) ? el('label', { for: id }, r, n) : el('span', { class: 'rot' }, r, n));
  const poe = v => { o[k] = v; conta(); muda() };
  if (t === 'linha' || t === 'data') cx.append(el('input', { id, type: t === 'data' ? 'date' : 'text', value: o[k] ?? '', placeholder: dado, oninput: e => poe(e.target.value) }));
  if (t === 'opcao') { const s = el('select', { id, onchange: e => poe(e.target.value) }, ops.map(([v, x]) => el('option', { value: v }, x))); s.value = o[k]; cx.append(s) }
  if (t === 'area') cx.append(areaRica(id, o[k] ?? '', poe, rows));
  if (t === 'simples') cx.append(el('textarea', { id, rows, value: o[k] ?? '', oninput: e => poe(e.target.value) }));
  if (t === 'ico') { const b = el('button', { type: 'button', class: 'ic1', id, title: 'Trocar o ícone', 'aria-label': 'Trocar o ícone', onclick: () => escolheIcone(o[k], v => { poe(v); b.replaceChildren(icone(v, 22)) }) }, icone(o[k] || 'circle-check', 22)); cx.append(b) }
  if (t === 'cor') { const g = el('div', { class: 'cr' }, CORES.map(([v, x]) => el('button', { type: 'button', class: v.split(' ')[0], title: x, 'aria-label': x, 'aria-pressed': String(o[k] === v), onclick: e => { poe(v); for (const b of g.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)) } }))); cx.append(g) }
  if (t === 'foto') { const im = el('img', { alt: '' }), ver = () => { im.src = urlFoto(foto(o[k])) }; ver(); cx.append(el('div', { class: 'ft1' }, im, botao('Trocar a foto', 'image-plus', () => escolheFoto(o[k], tc, v => { poe(v); ver() })))) }
  if (t === 'grupo') { o[k] ??= {}; cx.append(el('div', { class: 'cx g', style: 'padding:14px;background:#faf8f4' }, formula(o[k], sub, muda))) }
  if (t === 'itens') { o[k] ??= []; const l = el('div', { class: 'sub' }), desenha = () => l.replaceChildren(...o[k].map((x, i) => el('div', { class: 'si' + (sub ? ' cj' : '') }, sub ? el('div', { class: 'g' }, formula(x, sub, muda)) : campo(o[k], i, { t: 'area', rows: 1 }, muda), el('div', { class: 'ms' }, mini('arrow-up', 'Subir', () => { if (i) { [o[k][i - 1], o[k][i]] = [o[k][i], o[k][i - 1]]; muda(); desenha() } }), mini('trash-2', 'Apagar', () => { o[k].splice(i, 1); muda(); desenha() }, 'mal')))), !max || o[k].length < max ? el('button', { type: 'button', class: 'lk2', onclick: () => { o[k].push(copia(novo ?? '')); muda(); desenha() } }, icone('plus'), 'Adicionar') : ''); desenha(); cx.append(l); n.textContent = ''; if (dica) cx.append(dica); return cx }
  if (dica) cx.append(dica); conta(); return cx;
}
const formula = (o, cs, muda) => { const r = []; let l; for (const [k, c] of cs) { const e = campo(o, k, c, muda); if (c.t === 'ico' && !c.r) { l = el('div', { class: 'jl' }, el('div', { style: 'flex:none' }, e)); r.push(l) } else if (l && l.children.length === 1) l.append(e); else r.push(e) } return r };
function areaRica(id, v, poe, rows = 4) {
  const a = el('textarea', { id, rows, value: v, oninput: () => { poe(a.value); cresce() } }), cresce = () => { a.style.height = 'auto'; if (a.scrollHeight) a.style.height = Math.min(520, a.scrollHeight + 2) + 'px' }; requestAnimationFrame(cresce);
  const poeEm = (x, y, de = a.selectionStart, ate = a.selectionEnd) => { const s = a.value.slice(de, ate) || 'texto'; a.setRangeText(x + s + y, de, ate, 'end'); a.focus(); a.setSelectionRange(de + x.length, de + x.length + s.length); a.dispatchEvent(new Event('input')) };
  const liga = () => { const de = a.selectionStart, ate = a.selectionEnd, u = el('input', { id: 'lk-u', placeholder: 'https:// ou /contato' }); const f = janela('Pra onde esse link leva?', el('form', { class: 'g', onsubmit: e => { e.preventDefault(); const x = u.value.trim(); if (!/^(https?:\/\/|\/(?!\/))\S+$/.test(x)) return avisa('Comece com https:// ou com / pra uma página do seu site.', 1); f(); poeEm('[', `](${x})`, de, ate) } }, u, el('button', { class: 'bo pr' }, 'Criar o link')), 1); u.focus() };
  a.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.altKey) { const k = e.key.toLowerCase(); if (k === 'b') { e.preventDefault(); poeEm('**', '**') } if (k === 'i') { e.preventDefault(); poeEm('*', '*') } if (k === 'k') { e.preventDefault(); liga() } } });
  const b = (n, t, f) => el('button', { type: 'button', title: t, 'aria-label': t, onmousedown: e => e.preventDefault(), onclick: f }, icone(n, 17));
  return el('div', { class: 'fer' }, el('div', {}, b('bold', 'Negrito', () => poeEm('**', '**')), b('italic', 'Itálico', () => poeEm('*', '*')), b('link', 'Link', liga)), a);
}

/* ---------- artigos ---------- */
const ics = ['ico', { t: 'ico' }], area = (r, m = {}) => ['t', { t: 'area', r, ...m }];
const lado = [ics, ['titulo', { r: 'Título' }], ['itens', { t: 'itens', r: 'Pontos' }]];
const TIPOS = {
  texto: ['Texto', 'pen-line', [area('', { rows: 5, d: 'Pule uma linha pra começar outro parágrafo.' })], { t: '' }],
  titulo: ['Subtítulo', 'heading', [['t', { d: 'Entra no índice do artigo.' }]], { t: '' }],
  foto: ['Foto', 'image', [['foto', { t: 'foto' }]], { foto: 'projeto' }],
  cartoes: ['Cartões', 'layout-grid', [['itens', { t: 'itens', sub: [ics, ['titulo', { r: 'Título (opcional)' }], area('Texto', { rows: 2 })], novo: { ico: 'circle-check', titulo: '', t: '' } }]], { itens: [{ ico: 'circle-check', titulo: '', t: '' }, { ico: 'circle-check', titulo: '', t: '' }] }],
  passos: ['Passo a passo', 'footprints', [['itens', { t: 'itens' }]], { itens: ['', ''] }],
  lista: ['Lista simples', 'list', [['itens', { t: 'itens' }]], { itens: ['', ''] }],
  citacao: ['Frase em destaque', 'text-quote', [area('', { rows: 2 })], { t: '' }],
  destaque: ['Quadro colorido', 'message-square-warning', [ics, area('Texto', { rows: 2 }), ['itens', { t: 'itens', r: 'Lista numerada (opcional)' }], ['cor', { t: 'cor', r: 'Cor' }]], { ico: 'lightbulb', t: '', itens: [], cor: 'sp' }],
  comparacao: ['Comparação', 'columns-2', [['a', { t: 'grupo', r: 'Lado claro', sub: lado }], ['b', { t: 'grupo', r: 'Lado escuro', sub: lado }]], { a: { ico: 'hourglass', titulo: '', itens: ['', ''] }, b: { ico: 'sparkles', titulo: '', itens: ['', ''] } }],
  checklist: ['Lista pra marcar', 'list-checks', [['itens', { t: 'itens' }]], { itens: ['', ''] }],
  tabela: ['Tabela de duas colunas', 'table', [['ca', { r: 'Título da primeira coluna' }], ['cb', { r: 'Título da segunda coluna' }], ['linhas', { t: 'itens', r: 'Linhas', sub: [['a', { r: 'Primeira' }], ['b', { r: 'Segunda' }]], novo: { a: '', b: '' } }]], { ca: 'O paciente digita', cb: 'Você escreve', linhas: [{ a: '', b: '' }] }],
  valores: ['Números lado a lado', 'banknote', [['itens', { t: 'itens', sub: [['titulo', { r: 'Número ou valor' }], area('Explicação', { rows: 1 })], novo: { titulo: '', t: '' } }]], { itens: [{ titulo: '', t: '' }, { titulo: '', t: '' }] }]
};
const cabeca = (t, p, ...b) => el('div', { class: 'cbx' }, el('div', {}, el('h1', {}, t), p && el('p', {}, p)), el('div', { class: 'acs' }, b));
function telaArtigos() {
  aberto = null; const l = Object.values(E.artigos).sort((a, b) => (a.status === 'rascunho' ? 0 : 1) - (b.status === 'rascunho' ? 0 : 1) || b.data.localeCompare(a.data) || (b.criado || 0) - (a.criado || 0));
  tela.replaceChildren(cabeca('Artigos', 'Os três mais recentes aparecem na página inicial.', botao('Escrever um artigo', 'plus', () => editaArtigo(), 'pr')), el('div', { class: 'lis' }, l.map(a => el('article', { class: 'it' }, el('img', { src: urlFoto(foto(a.foto)), alt: '' }), el('div', {}, el('h2', {}, semMarca(a.titulo) || 'Artigo sem título'), el('small', {}, el('span', { class: 'pil' + (a.status === 'rascunho' ? ' ra' : '') }, a.status === 'rascunho' ? 'Rascunho' : 'No ar'), a.data.split('-').reverse().join('/'))), el('div', { class: 'acs' }, a.status === 'publicado' && el('a', { class: 'ai', href: demo ? `${raiz}artigos/${a.slug}/index.html` : `/artigos/${a.slug}`, target: '_blank', rel: 'noopener', title: 'Ver no site', 'aria-label': 'Ver no site' }, icone('external-link')), botao('Editar', 'pencil', () => editaArtigo(a)))))), l.length ? '' : el('p', { class: 'esp' }, 'Nenhum artigo por aqui ainda. Que tal começar pela pergunta que você mais respondeu esta semana?'));
}
function editaArtigo(orig) {
  const a = orig ? copia(orig) : { slug: '', status: 'rascunho', titulo: '', desc: '', tec: 'sp', foto: 'caneta', data: hoje(), criado: Date.now(), res: ['', '', ''], blocos: [{ tipo: 'texto', t: '' }] };
  while (a.res.length < 3) a.res.push(''); aberto = { tipo: 'artigo', a, antes: copia(a) }; const noAr = orig?.status === 'publicado';
  const q = el('iframe', { title: 'Prévia do artigo', sandbox: 'allow-same-origin' }), quadro = el('div', { class: 'q' }, q), lista = el('div', { class: 'g' }), end = el('span', { class: 'dc' }); let larg = 1280, tp;
  const ajusta = () => { const w = quadro.clientWidth, z = Math.min(1, w / larg); q.style.width = (z < 1 ? larg : Math.min(w, larg)) + 'px'; q.style.height = quadro.clientHeight / z + 'px'; q.style.transform = `scale(${z})`; q.style.left = Math.max(0, (w - larg * z) / 2) + 'px' };
  const fotoP = (id, topo) => { const f = foto(id); return `<img class="ft" src="${esc(urlFoto(f))}" alt="${topo ? esc(f.alt) : ''}" style="object-position:${+f.x}% ${+f.y}%">` };
  const mostra = () => { const d = q.contentDocument; if (!d?.body?.dataset.ok) return; const y = d.scrollingElement.scrollTop; d.body.innerHTML = artigo({ ...a, titulo: a.titulo || 'O título aparece aqui', desc: a.desc || 'E a descrição, logo embaixo.' }, { ic, ico, foto: fotoP, autor: fotoP('yulo-meira'), botao: `<span class="bt">Quero um site com a minha cara<i>${ic('arrow-right', 20, 2.2)}</i></span>` }).html; d.scrollingElement.scrollTop = y };
  const muda = () => { if (!noAr) { a.slug = slugar(a.titulo); end.textContent = a.slug ? `Endereço: ${PAG.base.replace(/^https?:\/\//, '')}/artigos/${a.slug}` : 'O endereço nasce do título.' } clearTimeout(tp); tp = setTimeout(mostra, 180) };
  const desenha = () => lista.replaceChildren(...a.blocos.map((b, i) => { const T = TIPOS[b.tipo]; if (!T) return ''; const vai = d => { const j = i + d; if (j < 0 || j >= a.blocos.length) return; [a.blocos[i], a.blocos[j]] = [a.blocos[j], a.blocos[i]]; desenha(); muda(); lista.children[j].scrollIntoView({ block: 'nearest' }) };
    return el('section', { class: 'bl' }, el('header', {}, el('b', {}, icone(T[1], 18), T[0]), mini('arrow-up', 'Subir', () => vai(-1)), mini('arrow-down', 'Descer', () => vai(1)), mini('copy', 'Duplicar', () => { a.blocos.splice(i + 1, 0, copia(b)); desenha(); muda() }), mini('trash-2', 'Apagar bloco', () => { const [x] = a.blocos.splice(i, 1); desenha(); muda(); avisa(['Bloco apagado. ', el('button', { class: 'lk2', style: 'padding:0;margin-left:8px', onclick: () => { a.blocos.splice(i, 0, x); desenha(); muda(); avisa('Bloco de volta.') } }, 'Desfazer')]) }, 'mal')), el('div', { class: 'g' }, formula(b, T[2], muda))) }));
  const salva = st => async () => {
    const t = semMarca(a.titulo); if (!t || !a.slug) throw Error('O artigo precisa de um título com letras.');
    if (st === 'publicado') { if (!semMarca(a.desc)) throw Error('Escreva a descrição. Ela aparece no Google e nos cards.'); if (!a.blocos.some(b => b.tipo === 'texto' && semMarca(b.t))) throw Error('O artigo ainda está sem texto.') }
    const antigo = orig?.slug, path = `artigo-${a.slug}.json`; if (a.slug !== antigo && E.artigos[a.slug]) throw Error('Já existe um artigo com esse título. Mude alguma palavra.');
    const dados = { ...copia(a), status: st, res: a.res.filter(x => semMarca(x)) }; if (st === 'publicado' && !noAr && !orig?.publicadoEm) dados.publicadoEm = hoje(); if (noAr) dados.atualizado = hoje();
    if (st === 'publicado' && !(await pergunta(noAr ? 'Publicar as alterações?' : 'Publicar o artigo?', `“${t}” vai ficar visível pra todo mundo em cerca de um minuto.`, 'Publicar'))) return;
    if (st === 'rascunho' && noAr && !(await pergunta('Tirar o artigo do ar?', 'Ele volta pros rascunhos, e quem abrir o link antigo vai ver a página de erro.', 'Tirar do ar'))) return;
    await grava({ arquivos: { [path]: dados }, apagar: antigo && antigo !== a.slug ? [`artigo-${antigo}.json`] : [], rascunho: st === 'rascunho' && !noAr, titulo: (st === 'publicado' ? 'publica ' : 'guarda ') + t });
    editaArtigo(E.artigos[a.slug]);
  };
  const volta = async () => { if (artSujo() && !(await pergunta('Sair sem salvar?', 'O que você mudou neste artigo vai se perder.', 'Sair sem salvar'))) return; telaArtigos() };
  const larguras = el('div', { class: 'tb' }, el('span', {}, 'Prévia'), mini('monitor', 'Ver no computador', () => { larg = 1280; ajusta() }), mini('smartphone', 'Ver no celular', () => { larg = 390; ajusta() }));
  tela.replaceChildren(cabeca(orig ? 'Editar artigo' : 'Novo artigo', '', botao('Voltar', 'arrow-left', volta), noAr ? botao('Tirar do ar', '', ocupa(salva('rascunho'))) : botao('Salvar rascunho', 'save', ocupa(salva('rascunho'))), botao(noAr ? 'Publicar alterações' : 'Publicar', 'rocket', ocupa(salva('publicado')), 'pr')),
    el('div', { class: 'ed' }, el('div', {}, el('section', { class: 'cx g' }, formula(a, [['titulo', { r: 'Título', max: 65, d: 'Coloque um trecho entre asteriscos pra ficar em itálico: *assim*.' }]], muda), end, formula(a, [['desc', { t: 'simples', r: 'Descrição', max: 155, rows: 2, d: 'Aparece no Google, nos cards e embaixo do título.' }], ['foto', { t: 'foto', r: 'Foto do topo' }], ['tec', { t: 'cor', r: 'Cor do topo' }], ['data', { t: 'data', r: 'Data' }]], muda)),
      el('section', { class: 'cx' }, el('div', { class: 'cp' }, el('span', { class: 'rot' }, 'Em três linhas'), el('span', { class: 'dc' }, 'O resumo de quem só tem dez segundos.'), el('div', { class: 'g', style: 'gap:10px' }, [0, 1, 2].map(i => campo(a.res, i, { dado: ['Primeira ideia', 'Segunda ideia', 'Terceira ideia'][i] }, muda))))), lista,
      el('section', { class: 'add' }, el('b', {}, 'Adicionar ao artigo'), el('div', { class: 'tps' }, Object.entries(TIPOS).map(([k, T]) => el('button', { type: 'button', onclick: () => { a.blocos.push({ tipo: k, ...copia(T[3]) }); desenha(); muda(); const u = lista.lastElementChild; u.scrollIntoView({ block: 'center' }); u.querySelector('textarea,input,.bo')?.focus({ preventScroll: true }) } }, icone(T[1], 19), T[0])))),
      orig ? el('div', {}, botao('Apagar este artigo', 'trash-2', ocupa(async () => { if (!(await pergunta('Apagar de vez?', `“${semMarca(a.titulo)}” sai do site e do painel.`, 'Apagar'))) return; await grava({ apagar: [`artigo-${orig.slug}.json`], rascunho: !noAr, titulo: 'apaga ' + semMarca(orig.titulo) }); telaArtigos() }), 'mal')) : ''),
      el('div', { class: 'pre' }, larguras, quadro)));
  desenha(); muda(); q.addEventListener('load', () => { const d = q.contentDocument; d.body.dataset.ok = 1; d.addEventListener('click', e => { if (e.target.closest('a')) e.preventDefault() }); ajusta(); mostra() });
  q.srcdoc = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><link rel="stylesheet" href="${raiz}estilo.css"><body></body></html>`; new ResizeObserver(ajusta).observe(quadro); scrollTo(0, 0);
}

/* ---------- projetos ---------- */
const COR = [['p-va', 'Verde petróleo'], ['p-ch', 'Rosa claro'], ['p-be', 'Café escuro'], ['sm esc', 'Marinho'], ['st esc', 'Terracota'], ['sp', 'Azul claro']];
function telaProjetos() {
  aberto = null; const l = E.projetos;
  tela.replaceChildren(cabeca('Projetos', 'A ordem daqui é a ordem do site.', botao('Adicionar projeto', 'plus', () => { const p = { slug: '', nome: '', area: '', prof: 'psicologos', titulo: '', desc: '', cor: 'sm esc', link: '', foto: 'vanessa-site', oculto: true, novo: true, fx: [{ ico: 'heart-pulse', t: '' }, { ico: 'circle-help', t: '' }, { ico: 'gem', t: '' }], blocos: [{ titulo: '', t: '', foto: 'vanessa-site' }] }; l.push(p); editaProjeto(p) }, 'pr')),
    el('div', { class: 'lis' }, l.map((p, i) => el('article', { class: 'it' }, el('img', { src: urlFoto(foto(p.foto)), alt: '', style: 'object-position:50% 0' }), el('div', {}, el('h2', {}, semMarca(p.nome) || 'Projeto sem nome'), el('small', {}, el('span', { class: 'pil' + (p.oculto ? ' ra' : '') }, p.oculto ? 'Escondido' : 'No site'), semMarca(p.area))), el('div', { class: 'acs' }, el('button', { class: 'ai', title: 'Subir', 'aria-label': 'Subir', disabled: !i, onclick: () => { [l[i - 1], l[i]] = [l[i], l[i - 1]]; barra(); telaProjetos() } }, icone('arrow-up')), botao('Editar', 'pencil', () => editaProjeto(p)))))));
}
function editaProjeto(p) {
  aberto = { tipo: 'projeto' }; p.vis = p.oculto ? 'n' : 's'; const muda = () => { if (p.novo) p.slug = slugar(p.nome); p.oculto = p.vis === 'n'; barra() };
  const sai = () => { delete p.vis; if (p.novo && !p.slug) E.projetos.splice(E.projetos.indexOf(p), 1); barra(); telaProjetos() }; aberto.sai = () => { delete p.vis; if (p.novo && !p.slug) E.projetos.splice(E.projetos.indexOf(p), 1) };
  tela.replaceChildren(cabeca(semMarca(p.nome) || 'Novo projeto', 'Preencha e publique na barra que aparece embaixo.', botao('Voltar', 'arrow-left', sai)), el('div', { class: 'ed' }, el('section', { class: 'cx g' }, formula(p, [['vis', { t: 'opcao', r: 'Situação', ops: [['s', 'Aparece no site'], ['n', 'Escondido']] }], ['nome', { r: 'Nome do cliente', dado: 'Dra. Fulana de Tal' }], ['area', { r: 'Especialidade e cidade' }], ['prof', { t: 'opcao', r: 'Profissão', ops: Object.entries(PAG.profissoes) }], ['titulo', { r: 'Título do projeto', d: 'Um trecho entre *asteriscos* fica em itálico.' }], ['desc', { t: 'simples', r: 'Descrição pro Google', max: 155, rows: 2 }], ['link', { r: 'Endereço do site (opcional)', dado: 'https://' }], ['cor', { t: 'opcao', r: 'Cor do card', ops: COR }], ['foto', { t: 'foto', tela: 1, r: 'Imagem do site', d: 'Um print da página inteira funciona melhor.' }]], muda)),
    el('div', {}, el('section', { class: 'cx g' }, campo(p, 'fx', { t: 'itens', r: 'Três destaques', max: 3, sub: [ics, ['t', { r: 'Destaque' }]], novo: { ico: 'circle-check', t: '' } }, muda)), el('section', { class: 'cx g' }, campo(p, 'blocos', { t: 'itens', r: 'Partes do projeto', sub: [['titulo', { r: 'Título' }], ['t', { t: 'area', r: 'Texto', rows: 2 }], ['foto', { t: 'foto', tela: 1, r: 'Print' }]], novo: { titulo: '', t: '', foto: p.foto } }, muda)), el('div', {}, botao('Apagar este projeto', 'trash-2', async () => { if (E.projetos.length < 2) return avisa('O site precisa de pelo menos um projeto.', 1); if (await pergunta('Apagar o projeto?', 'Ele só sai do site quando você publicar.', 'Apagar')) { E.projetos.splice(E.projetos.indexOf(p), 1); barra(); telaProjetos() } }, 'mal')))));
  scrollTo(0, 0);
}

/* ---------- páginas: clicar e editar ---------- */
let pag = 0;
async function telaPaginas() {
  aberto = null; const P = PAG.lista[pag], T = E.site.textos, F = E.site.fotos, q = el('iframe', { title: 'Página ' + P.nome, sandbox: 'allow-same-origin' }), quadro = el('div', { class: 'q' }, q), pai = el('div', { class: 'pai cx' }); let larg = innerWidth < 760 ? 390 : 1280, marcado;
  const ajusta = () => { const w = quadro.clientWidth, z = Math.min(1, w / larg); q.style.width = larg + 'px'; q.style.height = quadro.clientHeight / z + 'px'; q.style.transform = `scale(${z})`; q.style.left = Math.max(0, (w - larg * z) / 2) + 'px' };
  const de = k => T[P.url + '|' + k] ?? T['*|' + k], pinta = () => { const d = q.contentDocument; d.querySelectorAll('y-t').forEach(e => { const n = de(e.dataset.k); e.innerHTML = n == null ? e.dataset.k : marca(n); e.toggleAttribute('mudou', n != null) }); d.querySelectorAll('img[data-f]').forEach(im => { im._o ??= [im.getAttribute('src'), im.getAttribute('srcset'), im.getAttribute('style')]; const v = im.dataset.f, n = F[v] ?? F['*|' + v.split('|')[1]], f = n && E.fotos[n]; if (f) { im.removeAttribute('srcset'); im.src = urlFoto(f); im.style.objectPosition = `${f.x}% ${f.y}%` } else { im.src = im._o[0]; im._o[1] && im.setAttribute('srcset', im._o[1]); im.setAttribute('style', im._o[2] || '') } }) };
  const dica = () => { pai.className = 'pai cx'; const s = E.site, pega = (o, k, padrao) => ({ get v() { return o[P.url]?.[k] ?? padrao }, set v(x) { o[P.url] ??= {}; if (x === padrao || !x.trim()) delete o[P.url][k]; else o[P.url][k] = x; if (!Object.keys(o[P.url]).length) delete o[P.url] } }), m = { get v() { return s.msgs[P.url] ?? P.msg }, set v(x) { if (x === P.msg || !x.trim()) delete s.msgs[P.url]; else s.msgs[P.url] = x } };
    pai.replaceChildren(el('div', {}, el('h2', {}, 'Clique pra editar'), el('p', { style: 'margin-top:8px' }, 'Toque em um texto ou em uma foto da página. Artigos e projetos têm as próprias abas.')), el('hr', { style: 'border:0;border-top:1px solid var(--l);width:100%' }), campo(pega(s.seo, 'title', P.title), 'v', { r: 'Título no Google', max: 60 }, barra), campo(pega(s.seo, 'desc', P.desc), 'v', { t: 'simples', r: 'Descrição no Google', max: 155, rows: 3 }, barra), P.url !== '/privacidade' && P.url !== '/contato' ? campo(m, 'v', { t: 'simples', r: 'Mensagem do botão do WhatsApp', rows: 3, d: '“Quero um site com a minha cara” abre o WhatsApp com esse texto.' }, barra) : '') };
  const marcaEl = e => { marcado?.removeAttribute('sel'); marcado = e; e?.setAttribute('sel', '') };
  const editaTexto = e => { const k = e.dataset.k, n = PAG.conta[k] || 1, aqui = P.url + '|' + k, todas = '*|' + k; marcaEl(e); let v = de(k) ?? desmarca(k); const ck = el('input', { type: 'checkbox', checked: n > 1 && T[aqui] == null });
    const aplica = () => { delete T[aqui]; if (ck.checked) delete T[todas]; if (v !== (ck.checked ? desmarca(k) : T[todas] ?? desmarca(k)) && semMarca(v)) T[ck.checked ? todas : aqui] = v; pinta(); barra() }; ck.addEventListener('change', aplica);
    pai.className = 'pai cx at'; pai.replaceChildren(el('div', { class: 'cbx', style: 'margin:0;flex-wrap:nowrap' }, el('h2', {}, 'Editar texto'), mini('x', 'Fechar', () => { marcaEl(); dica() })), areaRica('c-txt', v, x => { v = x; aplica() }, 3), n > 1 ? el('label', { class: 'ck' }, ck, `Mudar nas ${n} páginas em que esse texto aparece`) : '', el('div', {}, botao('Voltar ao original', 'undo-2', () => { delete T[aqui]; if (ck.checked) delete T[todas]; pinta(); barra(); editaTexto(e) }))); if (innerWidth > 1000) $('#c-txt').focus() };
  const editaFoto = im => { const v = im.dataset.f, slot = v.split('|')[1], telaC = !im.classList.contains('ft'); marcaEl(im); const id = F[v] ?? F['*|' + slot] ?? slot, f = foto(id), pos = (k, r) => el('label', { class: 'cp' }, el('span', { class: 'rot' }, r), el('input', { type: 'range', min: '0', max: '100', value: String(f[k] ?? 50), style: 'padding:0;border:0', oninput: e => { f[k] = +e.target.value; if (F[v] ?? F['*|' + slot]) pinta(); else im.style.objectPosition = `${f.x}% ${f.y}%`; barra() } }));
    pai.className = 'pai cx at'; pai.replaceChildren(el('div', { class: 'cbx', style: 'margin:0;flex-wrap:nowrap' }, el('h2', {}, 'Editar foto'), mini('x', 'Fechar', () => { marcaEl(); dica() })), el('img', { src: urlFoto(f), alt: '', style: 'width:100%;height:190px;object-fit:cover;border-radius:16px' }), botao('Trocar a foto aqui', 'image-plus', () => escolheFoto(id, telaC && f.tela, n => { F[v] = n; pinta(); barra(); editaFoto(im) }), 'pr'), F[v] ? botao('Voltar à foto original', 'undo-2', () => { delete F[v]; pinta(); barra(); editaFoto(im) }) : '', !telaC ? el('div', { class: 'g' }, el('p', { style: 'font-size:14px' }, 'O enquadramento vale pra todos os lugares que usam essa foto.'), pos('x', 'Enquadrar na horizontal'), pos('y', 'Enquadrar na vertical')) : '') };
  tela.replaceChildren(cabeca('Páginas', 'Clique direto no que você quer mudar.', el('div', { class: 'acs' }, mini('monitor', 'Ver no computador', () => { larg = 1280; ajusta() }), mini('smartphone', 'Ver no celular', () => { larg = 390; ajusta() }))), el('div', { class: 'chp', role: 'group', 'aria-label': 'Páginas do site' }, PAG.lista.map((p, i) => el('button', { type: 'button', 'aria-current': i === pag ? 'true' : null, onclick: () => { pag = i; telaPaginas() } }, p.nome))), el('div', { class: 'pg' }, el('div', { class: 'pre' }, quadro), pai)); dica();
  const { default: html } = await import(`./p/${P.i}.js`);
  q.addEventListener('load', () => { const d = q.contentDocument; if (!d.querySelector('y-t')) return; pinta(); ajusta();
    d.addEventListener('click', e => { e.preventDefault(); const l = d.elementsFromPoint(e.clientX, e.clientY), t = l.find(x => x.closest?.('y-t')), im = l.find(x => x.matches?.('img[data-f]')); if (t) editaTexto(t.closest('y-t')); else if (im) editaFoto(im); else { marcaEl(); dica(); if (l[0]?.closest('a,button,.pl,.ind,h1,h2,h3,p')) avisa('Esse trecho não é editado aqui. Artigos e projetos têm as próprias abas.') } }, true) });
  q.srcdoc = `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><link rel="stylesheet" href="${raiz}estilo.css"><style>*,*::before,*::after{animation:none!important;transition:none!important}.gig,.pular{display:none}.pilha .pl,.arti aside{position:relative!important;top:0!important}.pn{flex:1!important}.pn .d{display:block!important;opacity:1!important}.vira{height:auto!important}.vf,.vb{position:relative!important;transform:none!important;min-height:200px;margin-bottom:8px}.qr[hidden]{display:block!important;margin-top:30px}y-t{cursor:pointer;border-radius:5px}y-t:hover{outline:2px dashed #b03f27;outline-offset:3px}y-t[sel]{outline:3px solid #b03f27;outline-offset:3px}img[data-f]{cursor:pointer;pointer-events:auto!important}img[sel]{outline:5px solid #b03f27;outline-offset:-5px}.w,.card,.pn,.mos li{pointer-events:auto}</style><body>${html}</body></html>`;
  new ResizeObserver(ajusta).observe(quadro);
}

/* ---------- ajustes ---------- */
function telaAjustes() {
  aberto = null; const s = E.site; tela.replaceChildren(cabeca('Ajustes', 'Valem pro site inteiro.'), el('div', { class: 'ed' }, el('section', { class: 'cx g' }, formula(s, [['zap', { r: 'Número do WhatsApp', d: 'Só números, com 55 e DDD. Exemplo: 5573981581414' }], ['insta', { r: 'Usuário do Instagram', d: 'Sem o @.' }], ['orcamento', { t: 'simples', r: 'Mensagem do botão “Pedir meu orçamento”', rows: 3 }], ['google', { r: 'Verificação do Google Search Console', dado: '<meta name="google-site-verification" …>', d: 'Cole a etiqueta HTML inteira que o Google mostra. Depois publique e clique em Verificar.' }]], () => { s.zap = s.zap.replace(/\D/g, ''); s.insta = s.insta.replace(/^@/, '').trim(); barra() })),
    el('section', { class: 'cx g' }, el('h2', { style: 'font:400 23px/1.15 Instrument,serif' }, 'Bom saber'), ['Cada publicação fica guardada no GitHub. Se algo sair errado, dá pra voltar em Deployments, na Vercel, com “Instant Rollback”.', 'As perguntas do diagnóstico têm pontuação e ficam no código, em build.mjs.', 'Pra trocar sua senha, mude ADMIN_SENHA na Vercel e publique de novo. Os aparelhos conectados saem na hora.'].map(t => el('p', { style: 'color:var(--suave)' }, t)))));
}

/* ---------- barra de publicação e abas ---------- */
function barra() {
  const b = $('.barra'), k = sujo().filter(x => x !== 'fotos' || !Object.keys(novas).length || aba !== 'artigos'); b.hidden = !k.length || aberto?.tipo === 'artigo'; document.body.classList.toggle('cb', !b.hidden); if (b.hidden) return;
  b.replaceChildren(el('b', {}, 'Você tem mudanças fora do ar'), el('div', { class: 'acs' }, botao('Descartar', '', async () => { if (await pergunta('Descartar as mudanças?', 'Páginas, projetos e ajustes voltam pro que está no ar.', 'Descartar')) { for (const x of ['site', 'projetos', 'fotos']) E[x] = copia(S[x]); novas = {}; aberto = null; barra(); vai(aba) } }), botao('Publicar', 'rocket', ocupa(publica), 'pr')));
}
async function publica() {
  const arquivos = {}; E.projetos = E.projetos.filter(p => p.slug || !p.novo); const s = E.site;
  if (!/^\d{12,13}$/.test(s.zap)) throw Error('O WhatsApp precisa ter 55, DDD e número, só com dígitos.'); if (!/^[\w.]{1,40}$/.test(s.insta)) throw Error('Confira o usuário do Instagram.');
  if (s.google?.trim() && !/[\w-]{20,}/.test(s.google.replace('google-site-verification', ''))) throw Error('O código do Google parece incompleto. Copie a etiqueta HTML inteira.');
  const vistos = new Set(); for (const p of E.projetos) { const n = semMarca(p.nome) || 'novo projeto'; if (!p.slug || vistos.has(p.slug)) throw Error(`O projeto “${n}” precisa de um nome que não se repita.`); vistos.add(p.slug); if (!p.oculto && (!semMarca(p.titulo) || !semMarca(p.desc))) throw Error(`Falta o título ou a descrição em “${n}”.`); if (p.link && !/^https?:\/\/\S+$/.test(p.link)) throw Error(`O endereço de “${n}” precisa começar com https://`) }
  if (E.projetos.every(p => p.oculto)) throw Error('Deixe pelo menos um projeto aparecendo.');
  const pj = limpaProj(E.projetos); if (!igual(limpaProj(S.projetos), pj)) arquivos['projetos.json'] = pj; if (!igual(S.site, s)) arquivos['site.json'] = s;
  if (!Object.keys(arquivos).length && igual(S.fotos, E.fotos)) { E.projetos = pj; return barra() }
  if (!(await pergunta('Publicar as mudanças?', 'Elas ficam visíveis no site em cerca de um minuto.', 'Publicar'))) return;
  await grava({ arquivos, titulo: 'atualiza ' + (Object.keys(arquivos).map(x => x.slice(0, -5)).join(' e ') || 'fotos') }); E.projetos = copia(S.projetos); aberto = null; barra(); if (aba === 'projetos') telaProjetos();
}
const ABAS = { artigos: ['Artigos', 'newspaper', telaArtigos], projetos: ['Projetos', 'folder-open', telaProjetos], paginas: ['Páginas', 'mouse-pointer-click', telaPaginas], ajustes: ['Ajustes', 'settings', telaAjustes] };
function vai(k) { aberto?.sai?.(); aba = k; for (const b of $('.ab nav').children) b.toggleAttribute('aria-current', b.dataset.k === k); ABAS[k][2](); barra(); if (demo && !$('.dem')) tela.before(el('p', { class: 'dem', style: 'width:min(1336px,calc(100% - 24px));margin:22px auto 0' }, 'Demonstração: mexa à vontade. Nada daqui vai pro ar, e tudo volta ao normal quando você recarrega.')); scrollTo(0, 0) }
$('.ab nav').append(...Object.entries(ABAS).map(([k, [t, n]]) => el('button', { type: 'button', 'data-k': k, onclick: async () => { if (artSujo() && !(await pergunta('Sair sem salvar?', 'O que você mudou neste artigo vai se perder.', 'Sair sem salvar'))) return; vai(k) } }, icone(n), t)));
$('[data-sair]').append(icone('log-out')); $('[data-sair]').addEventListener('click', () => tenta(async () => { if ((sujo().length || artSujo()) && !(await pergunta('Sair do painel?', 'Você tem mudanças que ainda não foram salvas.', 'Sair'))) return; await api('sair'); S = copia(E); aberto = null; location.reload() }));
if (demo) $('.am').href = raiz + 'index.html';
tenta(async () => { try { await carrega() } catch (e) { tela.replaceChildren(el('p', { class: 'esp' }, e.message)); throw e } $('.ab').hidden = false; await confereFotos(); vai('artigos') });
