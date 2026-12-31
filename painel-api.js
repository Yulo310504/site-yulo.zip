// API do painel: login por senha e gravação no GitHub. Cada gravação vira um commit, e a Vercel publica sozinha.
// Variáveis na Vercel: ADMIN_SENHA (12 caracteres ou mais) e GITHUB_TOKEN (só este repositório, Contents: Read and write).
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
const { ADMIN_SENHA = '', GITHUB_TOKEN = '' } = process.env;
const REPO = process.env.GITHUB_REPO || (process.env.VERCEL_GIT_REPO_OWNER ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}` : '');
const RAMO = process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || 'main', HORAS = 12;
class Erro extends Error { constructor(st, m) { super(m); this.st = st } }

/* ---------- sessão ---------- */
const hash = t => createHash('sha256').update(String(t)).digest();
const chave = () => hash('painel|' + ADMIN_SENHA + '|' + GITHUB_TOKEN); // trocar a senha derruba as sessões abertas
const assina = v => createHmac('sha256', chave()).update(v).digest('hex');
const igual = (a, b) => timingSafeEqual(hash(a), hash(b));
const cookie = (v, s) => `painel=${v}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${s}`;
const logado = req => { const c = /(?:^|;\s*)painel=(\d+)\.([a-f0-9]{64})/.exec(req.headers.cookie || ''); return !!c && +c[1] > Date.now() && igual(c[2], assina(c[1])) };
const falhas = new Map();

/* ---------- GitHub ---------- */
async function gh(caminho, corpo, method) {
  const r = await fetch(`https://api.github.com/repos/${REPO}/${caminho}`, { method: method || (corpo ? 'POST' : 'GET'), headers: { authorization: `Bearer ${GITHUB_TOKEN}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28', 'user-agent': 'painel-yulo' }, body: corpo && JSON.stringify(corpo) });
  if (r.ok) return r.json();
  if (r.status === 401) throw new Erro(502, 'O GitHub recusou o token. Confira se ele não venceu e atualize GITHUB_TOKEN na Vercel.');
  if (r.status === 403 || r.status === 404) throw new Erro(502, 'O token não tem acesso a este repositório. Ele precisa da permissão Contents: Read and write.');
  if (r.status === 409 || r.status === 422) throw new Erro(409, 'O site mudou enquanto você editava. Recarregue o painel e tente de novo.');
  throw new Erro(502, `O GitHub não respondeu direito (${r.status}). Tente de novo em instantes.`);
}
const topo = async () => { const v = (await gh(`git/ref/heads/${RAMO}`)).object.sha, c = await gh(`git/commits/${v}`), t = await gh(`git/trees/${c.tree.sha}?recursive=1`); return { v, tree: c.tree.sha, itens: new Map(t.tree.filter(x => x.type === 'blob').map(x => [x.path, x.sha])) } };
const texto = async sha => Buffer.from((await gh(`git/blobs/${sha}`)).content, 'base64').toString('utf8');

/* ---------- só estes arquivos podem ser gravados ---------- */
const DADO = /^(site|fotos|projetos|artigo-[a-z0-9]+(?:-[a-z0-9]+)*)\.json$/, ARTIGO = /^artigo-([a-z0-9]+(?:-[a-z0-9]+)*)\.json$/, IMAGEM = /^envio-[a-z0-9]+(?:-[a-z0-9]+)*\.(webp|jpg)$/;
const tipoImg = b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : '';
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
function confere(p, d) {
  const lista = Array.isArray(d), obj = d && typeof d === 'object' && !lista; let m;
  if (m = ARTIGO.exec(p)) { if (!obj || d.slug !== m[1] || typeof d.titulo !== 'string' || typeof d.desc !== 'string' || typeof d.tec !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(d.data) || !Array.isArray(d.blocos) || !Array.isArray(d.res) || !['publicado', 'rascunho'].includes(d.status)) throw new Erro(400, 'Falta alguma informação no artigo.') }
  else if (p.endsWith('projetos.json')) { if (!lista || !d.length || d.some(x => !SLUG.test(x?.slug) || typeof x.nome !== 'string' || typeof x.titulo !== 'string' || !Array.isArray(x.fx) || !Array.isArray(x.blocos))) throw new Erro(400, 'Falta alguma informação em um dos projetos.') }
  else if (p.endsWith('fotos.json')) { if (!obj || !d.projeto || Object.values(d).some(f => !/^[\w./-]+$/.test(f?.arq) || f.arq.includes('..') || !(+f.w > 0) || !(+f.h > 0))) throw new Erro(400, 'A lista de fotos está incompleta.') }
  else if (!obj || !/^\d{12,13}$/.test(String(d.zap)) || !/^[\w.]{1,40}$/.test(String(d.insta))) throw new Erro(400, 'Confira o número do WhatsApp e o usuário do Instagram.');
}

const acoes = {
  async estado() {
    const t = await topo(), nomes = [...t.itens.keys()].filter(p => DADO.test(p)), arquivos = {};
    await Promise.all(nomes.map(async p => { const sha = t.itens.get(p); arquivos[p] = { sha, dados: JSON.parse(await texto(sha)) } }));
    if (!arquivos['site.json']) throw new Erro(502, 'Não achei o arquivo site.json no repositório. Envie a versão nova do site pro GitHub.');
    return { v: t.v, arquivos };
  },
  // cada imagem sobe separada e só entra no site quando a gravação confirma
  async enviar({ base64 }) {
    const b = Buffer.from(String(base64 || ''), 'base64'); if (b.length > 2.5e6 || !tipoImg(b)) throw new Erro(400, 'Envie uma imagem JPG ou WebP de até 2,5 MB.');
    return { sha: (await gh('git/blobs', { content: b.toString('base64'), encoding: 'base64' })).sha, tipo: tipoImg(b) };
  },
  async imagem({ caminho }) {
    if (!IMAGEM.test(caminho)) throw new Erro(400, 'Imagem inválida.'); const sha = (await topo()).itens.get(caminho); if (!sha) throw new Erro(404, 'Essa imagem não existe mais.');
    return { base64: (await gh(`git/blobs/${sha}`)).content.replace(/\s/g, ''), tipo: caminho.endsWith('webp') ? 'webp' : 'jpeg' };
  },
  async salvar({ arquivos, imagens = [], apagar = [], rascunho, titulo }) {
    if (!Array.isArray(arquivos) || !Array.isArray(imagens) || !Array.isArray(apagar) || arquivos.length + imagens.length + apagar.length > 80) throw new Erro(400, 'Pedido inválido.');
    const t = await topo(), tree = [], muda = 'O site mudou em outra aba ou aparelho. Copie o que escreveu, recarregue o painel e tente de novo.';
    for (const a of arquivos) { if (!DADO.test(a?.path)) throw new Erro(400, 'Arquivo não permitido.'); confere(a.path, a.dados); if ((t.itens.get(a.path) || null) !== (a.sha || null)) throw new Erro(409, muda); tree.push({ path: a.path, mode: '100644', type: 'blob', content: JSON.stringify(a.dados, null, 2) + '\n' }) }
    for (const a of imagens) { if (!IMAGEM.test(a?.path) || !/^[a-f0-9]{40}$/.test(a.sha)) throw new Erro(400, 'Imagem inválida.'); tree.push({ path: a.path, mode: '100644', type: 'blob', sha: a.sha }) }
    for (const a of apagar) { if (!ARTIGO.test(a?.path) || t.itens.get(a.path) !== a.sha) throw new Erro(409, muda); tree.push({ path: a.path, mode: '100644', type: 'blob', sha: null }) }
    if (!tree.length) throw new Erro(400, 'Nada pra gravar.');
    const nova = await gh('git/trees', { base_tree: t.tree, tree }), msg = `Painel: ${String(titulo || 'atualização').replace(/[\r\n\[\]]+/g, ' ').slice(0, 90)}${rascunho ? ' [rascunho]' : ''}`;
    const c = await gh('git/commits', { message: msg, tree: nova.sha, parents: [t.v] }); await gh(`git/refs/heads/${RAMO}`, { sha: c.sha, force: false }, 'PATCH');
    const feito = await gh(`git/trees/${nova.sha}?recursive=1`), alvo = new Set(arquivos.map(a => a.path));
    return { v: c.sha, shas: Object.fromEntries(feito.tree.filter(x => alvo.has(x.path)).map(x => [x.path, x.sha])) };
  }
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method !== 'POST') throw new Erro(405, 'Use POST');
    if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Erro(415, 'Formato inválido');
    let origem = ''; try { origem = new URL(req.headers.origin).host } catch {}
    if (origem !== req.headers.host) throw new Erro(403, 'Origem não permitida');
    if (ADMIN_SENHA.length < 12) throw new Erro(501, 'Falta criar a variável ADMIN_SENHA na Vercel, com 12 caracteres ou mais.');
    if (!GITHUB_TOKEN || !REPO) throw new Erro(501, 'Falta criar a variável GITHUB_TOKEN na Vercel, ou o projeto não está ligado a um repositório do GitHub.');
    const { acao, ...d } = req.body && typeof req.body === 'object' ? req.body : {};
    if (acao === 'entrar') {
      const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim(), agora = Date.now(), f = falhas.get(ip);
      if (f && f.ate > agora && f.n >= 6) throw new Erro(429, 'Muitas tentativas. Espere 15 minutos.');
      if (!igual(d.senha ?? '', ADMIN_SENHA)) { if (falhas.size > 500) falhas.clear(); falhas.set(ip, { n: f && f.ate > agora ? f.n + 1 : 1, ate: agora + 9e5 }); await new Promise(r => setTimeout(r, 900)); throw new Erro(401, 'Senha incorreta.') }
      falhas.delete(ip); const v = String(agora + HORAS * 36e5); res.setHeader('Set-Cookie', cookie(`${v}.${assina(v)}`, HORAS * 3600)); return res.status(200).json({ ok: true });
    }
    if (acao === 'sair') { res.setHeader('Set-Cookie', cookie('', 0)); return res.status(200).json({ ok: true }) }
    if (!logado(req)) throw new Erro(401, 'Entre com a sua senha.');
    if (!Object.hasOwn(acoes, acao)) throw new Erro(400, 'Ação desconhecida.');
    return res.status(200).json(await acoes[acao](d));
  } catch (e) { if (!(e instanceof Erro)) console.error(e); return res.status(e.st || 500).json({ erro: e instanceof Erro ? e.message : 'Algo falhou no servidor. Tente de novo.' }) }
}
