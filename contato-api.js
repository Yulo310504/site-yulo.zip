// Envia uma cópia do formulário por e-mail usando o Resend (resend.com).
// Configure na Vercel: RESEND_API_KEY, CONTATO_EMAIL e, se tiver domínio verificado, CONTATO_REMETENTE.
const limpa = (v, n) => String(v ?? '').replace(/[<>\r\n]+/g, ' ').trim().slice(0, n);
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ erro: 'Use POST' });
  const { RESEND_API_KEY, CONTATO_EMAIL, CONTATO_REMETENTE = 'Site <onboarding@resend.dev>' } = process.env;
  const b = req.body ?? {};
  if (b.site) return res.status(204).end();
  const nome = limpa(b.nome, 80), contato = limpa(b.contato, 120);
  if (!nome || !contato || b.aceite !== 'sim') return res.status(400).json({ erro: 'Dados incompletos' });
  if (!RESEND_API_KEY || !CONTATO_EMAIL) return res.status(501).json({ erro: 'E-mail não configurado' });
  const texto = [`Nome: ${nome}`, `Contato: ${contato}`, `Profissão: ${limpa(b.profissao, 40)}`, `Cidade: ${limpa(b.cidade, 80)}`, '', limpa(b.mensagem, 2000)].join('\n');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { authorization: `Bearer ${RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: CONTATO_REMETENTE, to: [CONTATO_EMAIL], subject: `Pedido de site: ${nome}`, text: texto })
  });
  return res.status(r.ok ? 200 : 502).json({ ok: r.ok });
}
