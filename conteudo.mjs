// Artigos, projetos, fotos e ajustes ficam nos arquivos .json e são editados pelo painel (/admin).
// As páginas por profissão ficam aqui. No painel, dá pra trocar os textos delas clicando na página.
import fs from 'node:fs';
import { marca } from './blocos.js';
const le = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export const site = le('site.json'), fotos = le('fotos.json');
export const artigos = fs.readdirSync('.').filter(f => /^artigo-.+\.json$/.test(f)).map(le)
  .filter(a => a.status === 'publicado').sort((a, b) => b.data.localeCompare(a.data) || (b.criado || 0) - (a.criado || 0));
export const projetos = le('projetos.json').filter(p => !p.oculto).map(p => ({ ...p, bruto: p, nome: marca(p.nome), area: marca(p.area), titulo: marca(p.titulo),
  fx: p.fx.map(x => [x.ico, marca(x.t)]), blocos: p.blocos.map(b => [marca(b.titulo), marca(b.t), b.foto]) }));

const comuns = [
  ['Preciso escrever os textos?', 'Pode deixar comigo. A gente conversa sobre como você atende, eu escrevo, e **você aprova antes de ir ao ar**.'],
  ['Quanto tempo leva?', 'A entrega acontece em **até 7 dias**, contados a partir do momento em que eu tenho suas informações e fotos.'],
  ['Quanto custa?', 'Depende das páginas e do que você já tem pronto. Me conta o que precisa pelo formulário ou WhatsApp, e **eu te passo o valor**.'],
];
export const profissoes = {
  psicologos: { nome: 'Psicólogos', ob: 'poltrona', resp: ['Uma frase logo no início: nenhum assunto é pequeno demais pra uma conversa.', 'Um passo a passo curto, do “oi” até o fim do primeiro encontro.', 'Sua apresentação, e um jeito leve de dizer que a escolha é dela.'], ico: 'brain', tec: 'sm esc', fi: ['heart-pulse', 'message-circle', 'circle-help'], ii: ['calendar', 'users', 'book-open', 'video', 'shield-check'], slug: 'site-para-psicologos', um: 'psicólogo', frase: '“Como eu explico minha abordagem sem parecer aula?”',
    title: 'Site para psicólogos: sua abordagem explicada com calma', desc: 'Site para psicólogo que apresenta sua abordagem, explica a primeira sessão e facilita o contato. Textos, SEO e hospedagem por 1 ano inclusos.',
    h1: 'Site para psicólogos que acolhe <em>antes da primeira sessão</em>', sub: 'Quem procura terapia costuma ensaiar bastante antes de mandar mensagem. Seu site pode deixar esse **primeiro passo mais leve**.',
    falas: ['Será que meu problema é “sério” o bastante?', 'O que eu falo na primeira sessão?', 'E se eu não gostar da terapeuta?'],
    t1: 'O que a pessoa quer saber antes de te chamar', p1: ['A sigla da sua abordagem diz muito pra outros psicólogos. Pra quem está ansioso às 23h47, ela não explica **como vai ser a conversa**.', 'Por isso, o site começa **pelo que a pessoa sente e pelo que ela teme**. A TCC, a psicanálise ou a Gestalt entram depois, contadas pelo que acontece na sessão.'],
    itens: ['Como é a primeira sessão, do “oi” até o fim', 'Quem você atende e com quais questões trabalha', 'Sua abordagem em palavras do dia a dia', 'Atendimento online, presencial, dias e horários', 'Seu CRP visível e um jeito discreto de entrar em contato'],
    faq: [['Posso colocar depoimento de paciente?', 'Eu evito. O sigilo faz parte da terapia, e dá pra transmitir confiança **mostrando como você trabalha**. Antes de publicar, a gente confere as orientações do seu conselho.'], ...comuns] },
  nutricionistas: { nome: 'Nutricionistas', ob: 'maca', resp: ['O que está incluso no acompanhamento, antes do número.', 'Seu jeito de montar o plano, com a rotina e os gostos da pessoa.', 'Uma lista simples: consulta, plano, retornos e prazos.'], ico: 'apple', tec: 'sp', fi: ['wallet', 'apple', 'refresh-cw'], ii: ['check', 'calendar', 'users', 'video', 'badge-check'], slug: 'site-para-nutricionistas', um: 'nutricionista', frase: '“Perguntam o preço e somem.”',
    title: 'Site para nutricionistas que mostra mais do que o preço', desc: 'Site para nutricionista que explica o acompanhamento, mostra o que está incluso e leva o paciente ao WhatsApp. Pronto em até 7 dias.',
    h1: 'Site para nutricionistas que mostra <em>mais do que o preço</em>', sub: '“Oi, nutri! Quanto custa a consulta?” O valor é só uma parte da resposta. O site conta o resto **antes de a pergunta chegar**.',
    falas: ['Quanto custa a consulta?', 'Vou ter que cortar tudo que eu gosto?', 'O retorno está incluso?'],
    t1: 'Quando só existe o preço, ele vira a comparação', p1: ['Você manda o valor, um áudio caprichado e, às vezes, até um PDF. A pessoa agradece, some e **escolhe por um número**.', 'No site, ela vê **o acompanhamento inteiro**: a primeira conversa, o plano, os retornos e o que acontece entre uma consulta e outra. O valor chega depois, com contexto.'],
    itens: ['O que está incluso no acompanhamento', 'Como funciona a primeira consulta', 'Pra quem é: emagrecimento, esporte, gestação, comportamento', 'Atendimento online e presencial', 'Seu CRN e um caminho curto até o agendamento'],
    faq: [['Posso mostrar antes e depois?', 'Esse é um tema sensível nas regras da profissão, então eu deixo de fora. O site **mostra o seu processo**, e isso já diz muito sobre o seu cuidado.'], ...comuns] },
  medicos: { nome: 'Médicos', ob: 'esteto', resp: ['Os sintomas com as palavras dele, ligados ao que você trata.', 'Convênios e formas de atendimento, sem precisar ligar.', 'Quanto tempo dura a consulta e como você costuma conduzir.'], ico: 'stethoscope', tec: 'lm esc', fi: ['compass', 'shield-check', 'timer'], ii: ['heart-pulse', 'timer', 'map-pin', 'badge-check', 'circle-help'], slug: 'site-para-medicos', um: 'médico', frase: '“O paciente chega sem saber direito o que eu trato.”',
    title: 'Site para médicos: do sintoma ao agendamento', desc: 'Site para médicos com sintomas explicados na linguagem do paciente, SEO e contato fácil. Veja projetos reais de pneumologia e gastroenterologia.',
    h1: 'Site para médicos que fala <em>a língua do paciente</em>', sub: 'Ele pesquisa “falta de ar”. Você escreve “dispneia”. O site certo **faz essa tradução** e mostra que ele encontrou quem procurava.',
    falas: ['Que médico eu procuro pra isso?', 'Será que atende o meu convênio?', 'Vai ser mais uma consulta corrida?'],
    t1: 'O paciente procura pelo que sente', p1: ['Antes de saber o nome da especialidade, ele **digita o sintoma**. Se o seu site só fala em patologias e titulações, os dois se desencontram.', 'A página **parte da queixa**, explica o que pode ser investigado e mostra como você conduz a consulta. Sua formação aparece logo depois, quando a pessoa já quer saber quem é você.'],
    itens: ['Sintomas e doenças com as palavras do paciente', 'Como é a consulta e quanto tempo costuma durar', 'Exames, convênios, endereço e teleconsulta', 'CRM e RQE visíveis', 'Perguntas frequentes que poupam a sua recepção'],
    faq: [['O site segue as regras do CFM?', 'Eu escrevo com as regras de publicidade médica do lado e **sem promessa de resultado**. Você revisa e aprova tudo antes de publicar.'], ...comuns] },
  dentistas: { nome: 'Dentistas', ob: 'dente', resp: ['Como você cuida do conforto em cada procedimento.', 'Uma frase sua dizendo que recomeçar é sempre bem-vindo.', 'As duas opções lado a lado, e o convite pra uma avaliação.'], ico: 'smile', tec: 'st esc', fi: ['activity', 'clock', 'gem'], ii: ['smile', 'calendar', 'camera', 'map-pin', 'badge-check'], slug: 'site-para-dentistas', um: 'dentista', frase: '“Tem gente que só aparece quando dói.”',
    title: 'Site para dentistas que acalma antes da primeira consulta', desc: 'Site para dentista com tratamentos fáceis de entender, SEO local e agendamento pelo WhatsApp. Conheça o projeto da Dra. Beatriz Ribas, de Brumado/BA.',
    h1: 'Site para dentistas que acalma <em>antes da cadeira</em>', sub: 'Muita gente adia a consulta por medo, vergonha ou dúvida sobre o tratamento. O site pode ter **essa conversa antes de você**.',
    falas: ['Vai doer?', 'Faz tempo que não vou. Vou levar bronca?', 'Preciso de lente ou de aparelho?'],
    t1: 'O medo chega antes do paciente', p1: ['Quem tem receio de dentista passa um bom tempo pesquisando antes de marcar. Nessa hora, **uma lista de procedimentos ajuda pouco**.', 'O site explica cada tratamento em poucas linhas, mostra o seu rosto e conta **como funciona a avaliação**. A pessoa chega mais tranquila, e você começa a consulta alguns passos à frente.'],
    itens: ['Tratamentos explicados sem termo difícil', 'Como funciona a avaliação', 'Fotos do consultório e de quem atende', 'Endereço, mapa, horários e urgência', 'CRO visível e agendamento pelo WhatsApp'],
    faq: [['Posso mostrar casos de pacientes?', 'Existem regras específicas pra isso, incluindo **autorização do paciente**. A gente confere a orientação do seu conselho antes de decidir o que entra.'], ...comuns] }
};
