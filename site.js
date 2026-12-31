const $=(s,c=document)=>c.querySelector(s),$$=(s,c=document)=>[...c.querySelectorAll(s)];
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
// topo e menu em card
const topo=$('.topo'),menu=$('.menu'),abrir=$('[data-menu]');
const ab=$('.abre,.cab.esc'),lim=ab?ab.offsetTop+ab.offsetHeight-90:0;
const rola=()=>topo.classList.toggle('claro',scrollY>lim||!ab);addEventListener('scroll',rola,{passive:true});rola();
abrir.addEventListener('click',()=>{menu.showModal();abrir.setAttribute('aria-expanded','true')});
menu.addEventListener('close',()=>abrir.setAttribute('aria-expanded','false'));
$('.sai',menu).addEventListener('click',()=>menu.close());menu.addEventListener('click',e=>{if(e.target===menu)menu.close()});
// título que sai do desfoque
const foco=new IntersectionObserver(l=>l.forEach(x=>{if(x.isIntersecting){x.target.classList.add('visto');foco.unobserve(x.target)}}),{threshold:.4});
$$('[data-foco]').forEach(e=>foco.observe(e));
// celular fixo que acompanha os passos
const passos=$$('.passo'),telas=$$('.cel .tela');
if(passos.length){const ir=i=>{passos.forEach((p,k)=>p.classList.toggle('ativo',k===i));telas.forEach((t,k)=>t.classList.toggle('ativa',k===i))};ir(0);
const ob=new IntersectionObserver(l=>l.forEach(x=>x.isIntersecting&&ir(passos.indexOf(x.target))),{rootMargin:'-48% 0px -48% 0px'});passos.forEach(p=>ob.observe(p))}
// camadas: o card destaca a camada
const pilh=$('.pilh');if(pilh){$$('.lcs li').forEach((l,i)=>{const s=v=>{pilh.classList.toggle('foca',v);$$('.lay',pilh)[i].classList.toggle('on',v)};l.addEventListener('pointerenter',()=>s(true));l.addEventListener('pointerleave',()=>s(false))})}
// painéis expansíveis
const pn=$$('.pn');pn.forEach(a=>{const b=$('button',a);const abre=()=>pn.forEach(x=>{const s=x===a;x.classList.toggle('on',s);$('button',x).setAttribute('aria-expanded',s)});b.addEventListener('click',abre);a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&innerWidth>860)abre()})});
// menu: o painel lateral mostra o item apontado
$$('nav a',menu).forEach((a,i)=>{a.style.setProperty('--i',i);const ver=()=>{$('.mvi',menu).replaceChildren($('svg',a).cloneNode(true));const s=$('.mvi svg',menu);s.setAttribute('width',44);s.setAttribute('height',44);s.setAttribute('stroke-width',1.3);$('.mvd',menu).textContent=$('small',a).textContent};a.addEventListener('pointerenter',ver);a.addEventListener('focus',ver)});
// diagnóstico: v guarda a opção escolhida em cada pergunta
$$('.quiz').forEach(qz=>{const ini=$('.qi',qz),ps=$$('.qp',qz),fimq=$('.qr',qz),vd=$$('.vd span',qz),jan=$('.jan',qz),nomes=$$('.vd small',qz).map(x=>x.textContent);let v=[];
const ponto=i=>v[i]==null?null:+$$('.vid',ps[i])[v[i]].dataset.v;
// nota de cada área, de 0 a 100: quanto maior, melhor
const area=b=>{let s=0,n=0,tot=0;ps.forEach((p,i)=>{if(p.dataset.b===String(b)){tot++;const x=ponto(i);if(x!=null){s+=2-x;n++}}});return{nota:n?Math.round(s/(2*n)*100):0,luz:s/(2*tot)}};
const luz=()=>{let t=0;vd.forEach((s,b)=>{const l=area(b).luz;t+=l;s.style.setProperty('--v',l.toFixed(2));s.classList.toggle('cl',l>.55)});jan.style.setProperty('--l',(t*.9).toFixed(2))};
const mostra=(e,f)=>{[ini,...ps,fimq].forEach(x=>x.hidden=x!==e);(f||$('.vid',e)||$('button',e)).focus({preventScroll:true});const y=qz.getBoundingClientRect().top;if(y<0||innerWidth<861&&e!==ini)scrollBy({top:(innerWidth<861?$('.qc',qz).getBoundingClientRect().top-84:y-96),behavior:calmo?'auto':'smooth'})};
const fecha=()=>{const notas=[0,1,2,3].map(b=>area(b).nota),site=notas.reduce((a,b)=>a+b,0)/4;let m=0;ps.forEach((p,i)=>{if(p.dataset.b==='m')m+=ponto(i)});
// necessidade: 70% vem do que falta na presença digital e 30%, do momento da agenda
const nec=Math.round((100-site)*.7+m/6*30),n=nec>=75?0:nec>=50?1:nec>=25?2:3;
const tit=['Alta: a luz está apagada','Considerável: tem luz, mas falta bastante','Moderada: falta pouco pra clarear','Baixa: a janela está acesa'][n];
$('.qr h3',qz).textContent=tit;$('.ros b',qz).textContent=nec;
$('.qtx',qz).textContent=['Quem te procura encontra pouco, e isso pesa no seu momento atual. Um site resolve boa parte desses pontos de uma vez.','O paciente acha uma parte da resposta e precisa perguntar o resto. Um site próprio organizaria isso tudo em um lugar.','Alguns ajustes já fariam diferença. Um site novo ajuda, mas talvez não seja o seu primeiro passo.','Sua presença já recebe bem. Talvez você nem precise de um site novo agora, só de pequenos cuidados.'][n];
$$('.bars dd',qz).forEach((d,b)=>{$('b',d).textContent=notas[b]+'%'});
const dic=ps.map((p,i)=>[ponto(i),p.dataset.c]).filter(([x,c])=>c&&x>0).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]);if(!dic.length)dic.push('Peça pra alguém de fora da sua área ler sua página e contar o que entendeu.');
$('.prio ol',qz).replaceChildren(...dic.map(t=>{const l=document.createElement('li'),s=document.createElement('span');s.textContent=t;l.append(s);return l}));
const msg='Oi, Yulo! Fiz o diagnóstico no seu site.\n\nNecessidade: '+nec+'/100 ('+tit.split(':')[0].toLowerCase()+')\n'+nomes.map((x,b)=>x+': '+notas[b]+'%').join(' | ')+'\n\n'+ps.map((p,i)=>'• '+$('.qt',p).textContent+' '+$$('.vid',p)[v[i]].textContent.trim()).join('\n');
$('.qr .bt',qz).href=`https://wa.me/${qz.dataset.zap}?text=${encodeURIComponent(msg)}`;mostra(fimq,fimq);
requestAnimationFrame(()=>requestAnimationFrame(()=>{$('.ros',qz).style.setProperty('--n',nec);$$('.bars dd i',qz).forEach((x,b)=>x.style.setProperty('--b',notas[b]+'%'))}))};
$('[data-ir]',qz).addEventListener('click',()=>mostra(ps[0]));$('[data-de]',qz).addEventListener('click',()=>{v=[];luz();$('.ros',qz).style.setProperty('--n',0);mostra(ps[0])});
ps.forEach((p,i)=>{$$('.vid',p).forEach((b,k)=>b.addEventListener('click',()=>{v[i]=k;v.length=i+1;luz();ps[i+1]?mostra(ps[i+1]):fecha()}));$('.vt',p)?.addEventListener('click',()=>{v.length=i-1;luz();mostra(ps[i-1])})})});
// cartões que viram
$$('.vira').forEach(b=>b.addEventListener('click',()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')));
// índice de projetos
const ia=$$('.ind li a'),iv=$$('.indv>div');ia.forEach((a,i)=>{const s=()=>{if(a.classList.contains('on'))return;iv.forEach((d,k)=>{d.classList.toggle('era',d.classList.contains('on'));d.classList.toggle('on',k===i)});ia.forEach(x=>x.classList.toggle('on',x===a))};a.addEventListener('pointerenter',s);a.addEventListener('focus',s)});
// pontos na tela
const pb=$$('.pt'),pl=$$('.ptl li');const vaip=i=>{pb.forEach((x,k)=>x.classList.toggle('on',k===i));pl.forEach((x,k)=>x.classList.toggle('on',k===i))};pb.forEach((x,i)=>{x.addEventListener('click',()=>vaip(i));x.addEventListener('pointerenter',()=>vaip(i))});pl.forEach((x,i)=>x.addEventListener('click',()=>vaip(i)));
// trajetória
const tr=$('.traj');if(tr)$$('.set button').forEach((b,i)=>b.addEventListener('click',()=>tr.scrollBy({left:(i?1:-1)*($('.card',tr).offsetWidth+20),behavior:'smooth'})));
// projetos: a tela desce ao passar o mouse
$$('.pl .im:not(.int)').forEach(v=>{const im=$('img',v);const vai=s=>{if(!calmo)im.style.transform=s?`translateY(-${Math.max(0,Math.min(im.offsetHeight-v.offsetHeight,900))}px)`:''};v.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&vai(1));v.addEventListener('pointerleave',()=>vai(0))});
// formulário: WhatsApp preenchido + cópia por e-mail
const f=$('.form');
if(f)f.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));if(d.site)return;
const t=`Oi, Yulo! Sou ${d.nome}, ${d.profissao.toLowerCase()}${d.cidade?` de ${d.cidade}`:''}. Quero um site com a minha cara.${d.mensagem?`\n\n${d.mensagem}`:''}`;
const u=`https://wa.me/${f.dataset.zap}?text=${encodeURIComponent(t)}`;
fetch('/api/contato',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(d),keepalive:true}).catch(()=>{});
const o=$('output',f);o.textContent='Abrindo o WhatsApp com a sua mensagem pronta. ';const a=document.createElement('a');a.href=u;a.className='lk';a.textContent='Se não abrir, toque aqui.';o.append(a);window.open(u,'_blank','noopener')});

// efeitos ligados ao scroll
const ef=$$('[data-p]');if(ef.length&&!calmo){let ped=0;const l=(x)=>Math.max(0,Math.min(1,x));
const anda=()=>{ped=0;const H=innerHeight;ef.forEach(e=>{const r=e.getBoundingClientRect();if(r.bottom<-200||r.top>H+200)return;const t=e.dataset.p;
const p=t==='topo'?-r.top/r.height:t==='fim'?-r.top/Math.max(1,r.height-H):t==='cena'?(H*.92-r.top)/(H*.75):(H*.95-r.top)/(H*.62);e.style.setProperty('--p',l(p).toFixed(3))})};
const pede=()=>{if(!ped)ped=requestAnimationFrame(anda)};addEventListener('scroll',pede,{passive:true});addEventListener('resize',pede);anda()}
else ef.forEach(e=>e.style.setProperty('--p',e.dataset.p==='topo'?0:1));
// artigo: barra de leitura, índice que acompanha e compartilhar
const art=$('.arti .texto');if(art){const barra=$('.lido'),idx=$('.idx'),ls=$$('a',idx),hs=$$('h2[id]',art);if(innerWidth<861)idx.open=false;
const le=()=>{const r=art.getBoundingClientRect();barra.style.setProperty('--l',Math.max(0,Math.min(1,(innerHeight*.5-r.top)/r.height)).toFixed(3));let k=-1;hs.forEach((h,i)=>{if(h.getBoundingClientRect().top<innerHeight*.38)k=i});ls.forEach((a,i)=>{a.classList.toggle('on',i===k);i===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')})};
addEventListener('scroll',le,{passive:true});le();
ls.forEach(a=>a.addEventListener('click',()=>{if(innerWidth<861)idx.open=false}));
const cp=$('.comp2'),tx=$('span',cp),diz=t=>{tx.textContent=t;setTimeout(()=>tx.textContent='Compartilhar',2600)};
cp.addEventListener('click',async()=>{const url=cp.dataset.link;try{if(navigator.share&&matchMedia('(pointer:coarse)').matches){await navigator.share({title:document.title,url});return}await navigator.clipboard.writeText(url);diz('Link copiado')}catch(e){if(e.name!=='AbortError')diz('Copie pelo navegador')}})}
// prints dos resultados: abrem ampliados
$$('[data-print]').forEach(b=>b.addEventListener('click',()=>{const d=document.createElement('dialog'),c=document.createElement('header'),h=document.createElement('h2'),x=document.createElement('button'),g=document.createElement('div');d.className='prv';h.textContent=$('b',b).textContent;d.setAttribute('aria-label','Prints do Clarity de '+h.textContent);x.type='button';x.textContent='Fechar';x.addEventListener('click',()=>d.close());$$('img',b).forEach(i=>{const n=i.cloneNode();n.loading='eager';g.append(n)});c.append(h,x);d.append(c,g);d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal()}));
// entrada dos elementos: cada um sobe com suavidade quando aparece na tela, uma vez só
if(!calmo&&'IntersectionObserver' in window&&Element.prototype.animate){
const alvos=$$('main :is(.tit,.mos>li,.passo,.cp,.lcs>li,.pl,.bento>.card:not(.foto),.fases>.card,.regua,.pn,.quiz,.tres>*,.dois>*,.quatro>*,.rst,.rsl,.rsd,.rsh,.rsp>*,.ind,.pts,.traj,.split>div:first-child,.perg>details,.tl3,.arti aside,.texto>*),.rod .rc').filter(e=>e.getBoundingClientRect().top>innerHeight*.92&&!e.parentElement.closest('.vem')&&(e.classList.add('vem'),true));
const mostra=(e,d=0)=>{if(!e.classList.contains('vem'))return;e.classList.remove('vem');e.animate([{opacity:0,translate:'0 38px'},{}],{duration:850,delay:d,easing:'cubic-bezier(.2,.75,.2,1)',fill:'backwards'})};
const vigia=new IntersectionObserver(l=>{let n=0;l.filter(x=>x.isIntersecting||x.boundingClientRect.top<0).forEach(x=>{vigia.unobserve(x.target);x.isIntersecting?mostra(x.target,Math.min(n++,5)*85):x.target.classList.remove('vem')})},{rootMargin:'0px 0px -7% 0px',threshold:.04});
alvos.forEach(e=>vigia.observe(e));
// quem navega por teclado nunca foca em algo invisível
document.addEventListener('focusin',e=>{const v=e.target.closest('.vem');if(v)mostra(v)})}
