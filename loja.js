// Loja da sala: vender e comprar armas personalizadas com moedas do jogo
(()=>{
  const NOMES={4:'Rifle',5:'Escopeta',6:'Picareta',8:'Sniper'},CHAVE='battlegrounds-loja';
  let D={moedas:100,vendas:{},comprados:[]},aviso='',pedido=0;
  try{D={...D,...JSON.parse(localStorage.getItem(CHAVE))}}catch(_){}
  const salvar=()=>{try{localStorage.setItem(CHAVE,JSON.stringify(D))}catch(_){aviso='Memória cheia.'}};
  const ofertas=new Map();
  const tela=document.createElement('section');tela.id='loja';
  tela.style.cssText='position:absolute;inset:0;z-index:12;display:none;overflow:auto;padding:12px;background:#101a45f5;touch-action:pan-y';
  tudo.append(tela);tela.addEventListener('keydown',e=>e.stopPropagation());
  function el(tag,pai,texto,acao){const e=document.createElement(tag);if(texto)e.textContent=texto;if(acao)e.onclick=acao;pai.append(e);return e}
  function linha(texto){const d=el('div',tela);d.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';if(texto)el('span',d,texto);return d}
  function botao(pai,texto,acao){const b=el('button',pai,texto,acao);b.style.cssText='position:static;height:34px;min-width:0';return b}
  function painel(){
    if(tela.style.display==='none')return;
    const rolagem=tela.scrollTop;tela.innerHTML='';
    let d=linha('🪙 '+D.moedas+' moedas');botao(d,'✕ Fechar',()=>tela.style.display='none');
    el('b',tela,'Armas à venda na sala');
    if(!ofertas.size)linha(Rede.online()?'Ninguém está vendendo ainda.':'Entre numa sala para comprar e vender.');
    for(const o of ofertas.values()){
      d=linha(NOMES[o.arma]+' de '+o.nome+' · 🪙 '+o.preco+' ');
      for(const c of Object.values(o.s.cores)){const q=el('i',d);q.style.cssText='width:18px;height:18px;border-radius:4px;background:'+c}
      for(const a of o.s.ad){const i=el('img',d);i.src=a.img;i.width=i.height=32;i.alt='Adesivo'}
      if(o.id===Rede.meuId()){el('small',d,'(sua)');continue}
      const b=botao(d,'Comprar',()=>{
        if(D.moedas<o.preco){aviso='Moedas insuficientes.';return painel()}
        if(Date.now()-pedido<3000)return;pedido=Date.now();
        Rede.enviar({t:'comprar',de:o.id,arma:o.arma,preco:o.preco});
      });
      if(D.comprados.some(c=>c.chave===chaveDe(o))){b.textContent='Comprada';b.disabled=true}
    }
    el('b',tela,'Vender a minha (como está no Arsenal)');
    for(const t in NOMES){
      d=linha(NOMES[t]);const v=D.vendas[t],i=el('input',d);
      i.type='number';i.min=10;i.max=1000;i.value=v?.preco||50;i.style.width='80px';i.setAttribute('aria-label','Preço');
      botao(d,v?'Atualizar':'Vender',async()=>{
        const s=await Arsenal.exportar(+t);
        if(!s.ad.length&&!Object.keys(s.cores).length){aviso='Personalize essa arma no Arsenal antes.';return painel()}
        D.vendas[t]={preco:Math.round(Math.min(1000,Math.max(10,+i.value||50))),s};salvar();anunciar();painel();
      });
      if(v)botao(d,'Tirar da loja',()=>{delete D.vendas[t];salvar();Rede.enviar({t:'anunciar',arma:+t,preco:0});painel()});
    }
    if(D.comprados.length)el('b',tela,'Minhas compras');
    D.comprados.forEach(c=>{d=linha(NOMES[c.arma]+' de '+c.nome);botao(d,'Equipar',()=>{Arsenal.receber(c.arma,c.s);aviso='Arma equipada!';painel()})});
    if(aviso){linha(aviso);aviso=''}
    tela.scrollTop=rolagem;
  }
  const chaveDe=o=>o.nome+'|'+o.arma+'|'+JSON.stringify(o.s);
  function anunciar(){for(const t in D.vendas)Rede.enviar({t:'anunciar',arma:+t,...D.vendas[t]})}
  function ganhar(n,porque){D.moedas+=n;salvar();aviso='+'+n+' moedas '+(porque||'');painel()}
  function receber(m){
    if(m.t==='oferta'){const k=m.id+'_'+m.arma;m.preco?ofertas.set(k,m):ofertas.delete(k);painel()}
    else if(m.t==='comprou'){
      if(D.moedas<m.preco)return;
      D.moedas-=m.preco;D.comprados.unshift({arma:m.arma,nome:m.nome,s:m.s,chave:chaveDe(m)});D.comprados.length=Math.min(D.comprados.length,12);
      salvar();Arsenal.receber(m.arma,m.s);aviso='Compra feita e equipada!';painel();
    }
  }
  window.Loja={anunciar,ganhar,receber,
    sair(id){for(const[k,o]of ofertas)if(id===undefined||o.id===id)ofertas.delete(k);painel()}};
  const abrir=document.querySelector('[data-breve="Loja"]');
  abrir.removeAttribute('data-breve');abrir.textContent='LOJA';
  abrir.onclick=()=>{tela.style.display='block';painel()};
})();
