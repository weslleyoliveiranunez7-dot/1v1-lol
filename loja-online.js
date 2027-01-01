// Loja com servidor (Supabase). Sem config.js preenchido, vale a loja da sala (loja.js).
(()=>{
  const C=window.SUPABASE;if(!C?.url||!C?.chave||!window.supabase)return;
  const db=supabase.createClient(C.url,C.chave),NOMES={4:'Rifle',5:'Escopeta',6:'Butterfly',8:'Sniper'};
  const tela=document.getElementById('loja');let dados=null,aviso='',ocupado=false,logado=null;
  async function rpc(nome,args){const{data,error}=await db.rpc(nome,args);if(error)throw error;return data}
  function conectar(){
    return logado??=(async()=>{
      const{data}=await db.auth.getSession();
      if(!data.session){const{error}=await db.auth.signInAnonymously();if(error)throw error}
    })().catch(e=>{logado=null;throw e});
  }
  async function acao(f){
    if(ocupado)return;ocupado=true;
    try{await conectar();await rpc('entrar',{p_nome:document.getElementById('nome').value});if(f)await f();dados=await rpc('loja')}
    catch(e){aviso=e.message||'Sem conexão com a loja'}
    ocupado=false;painel();
  }
  function el(tag,pai,texto){const e=document.createElement(tag);if(texto)e.textContent=texto;pai.append(e);return e}
  function linha(texto){const d=el('div',tela);d.style.cssText='display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0';if(texto)el('span',d,texto);return d}
  function botao(pai,texto,f){const b=el('button',pai,texto);b.style.cssText='position:static;height:34px;min-width:0';b.onclick=f;return b}
  function painel(){
    if(tela.style.display==='none')return;
    const rolagem=tela.scrollTop;tela.innerHTML='';
    let d=linha(dados?'🪙 '+dados.moedas+' moedas':'Conectando...');
    botao(d,'↻',()=>acao());botao(d,'✕ Fechar',()=>tela.style.display='none');
    if(aviso){linha(aviso);aviso=''}
    if(!dados)return;
    el('b',tela,'À venda');
    for(const o of dados.ofertas){
      const s=Rede.limpa(o.skin);d=linha(NOMES[o.arma]+' de '+o.nome+' · 🪙 '+o.preco);
      for(const c of Object.values(s.cores))el('i',d).style.cssText='width:18px;height:18px;border-radius:4px;background:'+c;
      for(const a of s.ad){const i=el('img',d);i.src=a.img;i.width=i.height=32}
      if(o.minha)botao(d,'Tirar da loja',()=>acao(()=>rpc('retirar',{p_arma:o.arma})));
      else{const b=botao(d,o.comprada?'Comprada':'Comprar',()=>acao(async()=>{await rpc('comprar',{p_oferta:o.id,p_preco:o.preco});Arsenal.receber(o.arma,s);aviso='Compra feita e equipada!'}));b.disabled=o.comprada}
    }
    el('b',tela,'Vender a minha (como está no Arsenal)');
    for(const t in NOMES){
      d=linha(NOMES[t]);const i=el('input',d);i.type='number';i.min=10;i.max=1000;i.value=50;i.style.width='80px';
      botao(d,'Vender',()=>{const preco=Math.round(Math.min(1000,Math.max(10,+i.value||50)));acao(async()=>{
        const s=await Arsenal.exportar(+t);
        if(!s.ad.length&&!Object.keys(s.cores).length)throw new Error('Personalize essa arma no Arsenal antes.');
        await rpc('vender',{p_arma:+t,p_preco:preco,p_skin:s});aviso='Arma à venda!';
      })});
    }
    el('b',tela,'Minhas compras');
    for(const c of dados.compras){d=linha(NOMES[c.arma]+' de '+c.nome);botao(d,'Equipar',()=>{Arsenal.receber(c.arma,Rede.limpa(c.skin));aviso='Equipada!';painel()})}
    tela.scrollTop=rolagem;
  }
  const ganhar=async n=>{try{await conectar();await rpc('entrar',{p_nome:document.getElementById('nome').value});await rpc('ganhar',{p_tipo:n===50?'vitoria':'abate'})}catch(_){}};
  window.Loja={anunciar(){},sair(){},receber(){},ganhar};
  [...document.querySelectorAll('#abas button')].find(b=>b.textContent==='LOJA').onclick=()=>{tela.style.display='block';painel();acao()};
})();
