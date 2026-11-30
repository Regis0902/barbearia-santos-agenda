import React, {useEffect, useMemo, useState} from 'react';
import { supabase } from './supabase.js';
import Cliente from './Cliente.jsx';
import {createRoot} from 'react-dom/client';
import './style.css';
import {toMinutes, toTime, isSlotAvailable, findAvailableStarts} from './scheduler.js';
const defaultServices=[
 {id:'fade',name:'Degradê',price:32,duration:40},
 {id:'social',name:'Corte social',price:25,duration:25},
 {id:'machine',name:'Corte na máquina',price:22,duration:20},
 {id:'beard',name:'Barba',price:26,duration:25},
 {id:'eyebrow',name:'Sobrancelha',price:8,duration:10},
 {id:'hydration',name:'Hidratação',price:20,duration:20},
 {id:'cleaning',name:'Limpeza',price:20,duration:25},
];
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const initial={services:defaultServices,appointments:[],clients:[],debts:[],subscriptions:[],packages:[],schedule:{open:'08:00',close:'19:00',breakStart:'12:00',breakEnd:'13:00',days:[1,2,3,4,5,6]},blocks:[],daysOff:[]};
function read(){try{return {...initial,...JSON.parse(localStorage.getItem('bs_data')||'{}')}}catch{return initial}}
function save(d){localStorage.setItem('bs_data',JSON.stringify(d))}
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function minutes(t){return toMinutes(t)}
function time(m){return toTime(m)}

function App(){

 const [data,setData]=useState(read);
const [servicosCarregados,setServicosCarregados]=useState(false);
 const [tab,setTab]=useState('Agenda');
 const [date,setDate]=useState(today());
 const [session,setSession]=useState(null);
 const [isOwner,setIsOwner]=useState(false);
 const [loading,setLoading]=useState(true);
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [error,setError]=useState('');

 useEffect(()=>{
  let active=true;

  async function checkOwner(currentSession){
   if(!currentSession){
    if(active){
     setSession(null);
     setIsOwner(false);
     setLoading(false);
    }
    return;
   }

   const {data:owner,error}=await supabase.rpc('is_owner');

   if(!active)return;

   setSession(currentSession);
   setIsOwner(!error && owner===true);
   setError(error?'Não foi possível verificar o acesso de proprietário.':owner===true?'':'Este usuário não tem acesso de proprietário.');
   setLoading(false);
  }

  supabase.auth.getSession().then(({data,error})=>{
   if(error){
    if(active){
     setError(error.message);
     setLoading(false);
    }
   }else{
    checkOwner(data.session);
   }
  });

  const {data:{subscription}}=supabase.auth.onAuthStateChange(
   (_event,currentSession)=>{
    checkOwner(currentSession);
   }
  );

  return ()=>{
   active=false;
   subscription.unsubscribe();
  };
 },[]);

 useEffect(()=>save(data),[data]);
 useEffect(()=>{
  async function carregarServicos(){
    const {data:servicos,error}=await supabase
      .from('services')
      .select('*')
      .eq('active',true);

    if(error){
      console.error('Erro ao carregar serviços:',error);
      return;
    }

    if(servicos){
      update('services',servicos.map(s=>({
        id:s.id,
        name:s.name,
        price:Number(s.price),
        duration:Number(s.duration_minutes)
      })));
      setServicosCarregados(true);
    }
  }

  carregarServicos();
},[]);

 const update=(key,val)=>setData(d=>({...d,[key]:val}));

 async function login(e){
  e.preventDefault();
  setError('');

  const {data:result,error}=await supabase.auth.signInWithPassword({
   email:email.trim(),
   password
  });

  if(error){
   setError('Não foi possível entrar: '+error.message);
   return;
  }

  const {data:owner,error:ownerError}=await supabase.rpc('is_owner');

  if(ownerError || owner!==true){
   await supabase.auth.signOut();
   setError('Este usuário não tem permissão de proprietário.');
   return;
  }

  setSession(result.session);
  setIsOwner(true);
 }

 async function logout(){
  await supabase.auth.signOut();
  setSession(null);
  setIsOwner(false);
 }

 if(loading){
  return <div style={{padding:40,textAlign:'center'}}>Carregando acesso...</div>;
 }

 if(!session || !isOwner){
  return <div style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#111',padding:20}}>
   <form onSubmit={login} style={{background:'#fff',padding:28,borderRadius:16,width:'100%',maxWidth:380,boxSizing:'border-box'}}>
    <h1 style={{textAlign:'center'}}>BARBEARIA SANTOS</h1>
    <p style={{textAlign:'center'}}>Área exclusiva do proprietário</p>
    <label style={{display:'block',marginTop:20}}>E-mail
     <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} style={{display:'block',width:'100%',padding:12,boxSizing:'border-box',marginTop:6}}/>
    </label>
    <label style={{display:'block',marginTop:14}}>Senha
     <input type="password" required value={password} onChange={e=>setPassword(e.target.value)} style={{display:'block',width:'100%',padding:12,boxSizing:'border-box',marginTop:6}}/>
    </label>
    {error&&<p style={{color:'red',fontSize:14}}>{error}</p>}
    <button type="submit" style={{width:'100%',padding:14,marginTop:20,background:'#b58a45',color:'#fff',border:0,borderRadius:8}}>Entrar</button>
   </form>
  </div>;
 }

 const paid=data.debts.reduce((a,d)=>a+(d.paid||0),0);
 const owed=data.debts.reduce((a,d)=>a+d.due,0);
 const received=data.appointments.filter(a=>a.status==='done'&&a.payment==='paid').reduce((s,a)=>s+a.total,0)+paid;
 const nav=['Agenda','Clientes','Pendências','Serviços','Assinaturas','Pacotes','Financeiro'];

 return <div className="shell">
  <aside className="sidebar">
   <div className="brand"><span className="brand-mark">BS</span><div><b>BARBEARIA</b><strong>SANTOS</strong><small>GESTÃO</small></div></div>
   <nav>{nav.map(n=><button className={tab===n?'active':''} onClick={()=>setTab(n)} key={n}><span className="navico">{({'Agenda':'▦','Clientes':'♙','Pendências':'◷','Serviços':'✂','Assinaturas':'♧','Pacotes':'▣','Financeiro':'R$'})[n]}</span>{n}</button>)}</nav>
   <div className="sidefoot">PAINEL DO PROPRIETÁRIO<br/><span>Versão inicial • protótipo</span><br/><button onClick={logout}>Sair da conta</button></div>
  </aside>
  <main>
   <header className="topbar"><div><div className="eyebrow">BARBEARIA SANTOS / PAINEL</div><h1>{tab}</h1></div><div className="today">{new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})}</div></header>
   {tab==='Agenda'&&<Agenda data={data} setData={setData} date={date} setDate={setDate}/>}
   {tab==='Clientes'&&<Clients data={data} update={update}/>}
   {tab==='Pendências'&&<Debts data={data} update={update}/>}
   {tab==='Serviços'&&<Services data={data} update={update}/>}
   {tab==='Assinaturas'&&<Subscriptions data={data} update={update}/>}
   {tab==='Pacotes'&&<Packages data={data} update={update}/>}
   {tab==='Financeiro'&&<Finance data={data} owed={owed} received={received}/>}
   <footer>Barbearia Santos • Protótipo de desenvolvimento • Dados guardados neste navegador</footer>
  </main>
 </div>;
}

 
 

function Agenda({data,setData,date,setDate}){
 const cfg=data.schedule||{open:'08:00',close:'19:00',breakStart:'12:00',breakEnd:'13:00',days:[1,2,3,4,5,6]};
 const [name,setName]=useState(''),[phone,setPhone]=useState(''),[services,setServices]=useState(data.services[0]?[data.services[0].id]:[]),[start,setStart]=useState('08:00');
 const [blockStart,setBlockStart]=useState('13:00'),[blockEnd,setBlockEnd]=useState('14:00'),[blockReason,setBlockReason]=useState('Intervalo / compromisso');
 const [showSettings,setShowSettings]=useState(false);
 const list=data.appointments.filter(a=>a.date===date).sort((a,b)=>a.start.localeCompare(b.start));
 const dayOff=(data.daysOff||[]).some(x=>x.date===date);
 const weekday=new Date(date+'T12:00:00').getDay();
 const chosen=data.services.filter(s=>services.includes(s.id));
 const duration=chosen.reduce((n,s)=>n+Number(s.duration||0),0);
 const total=chosen.reduce((n,s)=>n+Number(s.price||0),0);
 const endAt=a=>minutes(a.start)+a.duration;
 const blocks=(data.blocks||[]).filter(b=>b.date===date);
 const busy=[...list.filter(a=>a.status!=='cancelled').map(a=>({start:minutes(a.start),end:endAt(a),label:a.clientName})),...blocks.map(b=>({start:minutes(b.start),end:minutes(b.end),label:b.reason}))].sort((a,b)=>a.start-b.start);
 const opening=minutes(cfg.open),closing=minutes(cfg.close);
 const isBreak= (a,b)=>cfg.breakStart&&cfg.breakEnd&&a<minutes(cfg.breakEnd)&&b>minutes(cfg.breakStart);
 const isFree=(a,b)=>isSlotAvailable({start:a,duration:b-a,open:opening,close:closing,breakStart:cfg.breakStart?minutes(cfg.breakStart):null,breakEnd:cfg.breakEnd?minutes(cfg.breakEnd):null,busy});
 const gaps=[];let cursor=opening;for(const x of busy){if(x.start>cursor)gaps.push([cursor,x.start]);cursor=Math.max(cursor,x.end)}if(cursor<closing)gaps.push([cursor,closing]);
 const suggestions=duration&&!dayOff&&cfg.days.includes(weekday)?findAvailableStarts({duration,open:opening,close:closing,breakStart:cfg.breakStart?minutes(cfg.breakStart):null,breakEnd:cfg.breakEnd?minutes(cfg.breakEnd):null,busy}).map(time):[];
 function add(){if(!name.trim()||!chosen.length)return alert('Informe o cliente e selecione pelo menos um serviço.');const st=minutes(start),en=st+duration;if(dayOff||!cfg.days.includes(weekday))return alert('Este dia está configurado como folga.');if(!isFree(st,en))return alert('Esse horário não está livre para a duração total dos serviços. Verifique os intervalos, bloqueios e atendimentos.');const client=data.clients.find(c=>c.phone&&c.phone===phone)||{id:crypto.randomUUID(),name:name.trim(),phone,notes:''};setData(d=>({...d,clients:d.clients.some(c=>c.phone&&c.phone===phone)?d.clients:[...d.clients,client],appointments:[...d.appointments,{id:crypto.randomUUID(),date,start,duration,serviceIds:chosen.map(s=>s.id),services:chosen.map(s=>s.name),service:chosen.map(s=>s.name).join(' + '),total,clientName:name.trim(),phone,status:'booked',payment:'unpaid'}]}));setName('');setPhone('');alert(`Agendamento criado: ${start} às ${time(en)} (${duration} min).`)}
 function addBlock(){const a=minutes(blockStart),b=minutes(blockEnd);if(b<=a)return alert('O fim do bloqueio precisa ser depois do início.');if(a<opening||b>closing)return alert('O bloqueio precisa ficar dentro do expediente.');if(busy.some(x=>a<x.end&&b>x.start))return alert('Esse bloqueio cruza um atendimento ou outro bloqueio.');setData(d=>({...d,blocks:[...(d.blocks||[]),{id:crypto.randomUUID(),date,start:blockStart,end:blockEnd,reason:blockReason}]}));}
 function toggleOff(){setData(d=>({...d,daysOff:(d.daysOff||[]).some(x=>x.date===date)?d.daysOff.filter(x=>x.date!==date):[...(d.daysOff||[]),{date,reason:'Folga'}]}))}
 function cancel(a){if(confirm('Cancelar esse horário?'))setData(d=>({...d,appointments:d.appointments.map(x=>x.id===a.id?{...x,status:'cancelled'}:x)}))}
 function updateCfg(key,value){setData(d=>({...d,schedule:{...(d.schedule||cfg),[key]:value}}))}
 return <><div className="stats"><Stat label="Atendimentos do dia" value={list.filter(a=>a.status!=='cancelled').length}/><Stat label="Duração selecionada" value={`${duration} min`}/><Stat label="Horários sugeridos" value={suggestions.length}/></div>
 <div className="panel"><div className="panelhead"><h2>Configuração da jornada</h2><button className="mini" onClick={()=>setShowSettings(!showSettings)}>{showSettings?'Fechar':'Editar expediente'}</button></div>{showSettings&&<div className="form" style={{marginTop:14}}><div className="rowfields"><label>Abre<input type="time" value={cfg.open} onChange={e=>updateCfg('open',e.target.value)}/></label><label>Fecha<input type="time" value={cfg.close} onChange={e=>updateCfg('close',e.target.value)}/></label></div><div className="rowfields"><label>Início do intervalo<input type="time" value={cfg.breakStart} onChange={e=>updateCfg('breakStart',e.target.value)}/></label><label>Fim do intervalo<input type="time" value={cfg.breakEnd} onChange={e=>updateCfg('breakEnd',e.target.value)}/></label></div><label>Dias de funcionamento</label><div className="chips">{['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map((d,i)=><label className="chipcheck" key={i}><input type="checkbox" checked={cfg.days.includes(i)} onChange={e=>updateCfg('days',e.target.checked?[...cfg.days,i]:cfg.days.filter(x=>x!==i))}/>{d}</label>)}</div><small className="helper">A configuração vale para os próximos agendamentos. Folgas e bloqueios por data são independentes.</small></div>}</div>
 <div className="grid2"><section className="panel"><div className="panelhead"><h2>Agenda do dia</h2><input type="date" value={date} onChange={e=>setDate(e.target.value)}/></div>{(dayOff||!cfg.days.includes(weekday))&&<div className="notice">Dia marcado como folga — novos agendamentos estão bloqueados.</div>}{list.length===0?<div className="empty">Dia sem agendamentos.</div>:<div className="appointments">{list.map(a=><div className={`appointment ${a.status}`} key={a.id}><div className="time">{a.start}<small>{a.duration} min · até {time(endAt(a))}</small></div><div className="apinfo"><b>{a.clientName}</b><span>{a.service} · {money(a.total)}</span><small>{a.status==='cancelled'?'Cancelado':a.status==='done'?'Finalizado':'Agendado'}</small></div><div className="actions">{a.status==='booked'&&<button className="mini gold" onClick={()=>setData(d=>({...d,appointments:d.appointments.map(x=>x.id===a.id?{...x,status:'done'}:x)}))}>Finalizar</button>}{a.status==='booked'&&<button className="mini" onClick={()=>cancel(a)}>×</button>}</div></div>)}</div>}
 <div className="avail"><b>Janelas livres para os serviços selecionados ({duration} min)</b><div className="chips">{suggestions.slice(0,24).map(x=><button className="slot" key={x} onClick={()=>setStart(x)}>{x}</button>)}{!suggestions.length&&<small className="helper">Selecione serviços para calcular horários disponíveis.</small>}</div></div><hr/><div className="rowfields"><label>Bloquear de<input type="time" value={blockStart} onChange={e=>setBlockStart(e.target.value)}/></label><label>Até<input type="time" value={blockEnd} onChange={e=>setBlockEnd(e.target.value)}/></label></div><div className="inlineform"><input value={blockReason} onChange={e=>setBlockReason(e.target.value)} placeholder="Motivo do bloqueio"/><button className="mini" onClick={addBlock}>Bloquear horário</button><button className="mini" onClick={toggleOff}>{dayOff?'Remover folga':'Marcar folga'}</button></div>{blocks.map(b=><div className="tableitem" key={b.id}><div><b>{b.start}–{b.end}</b><small>{b.reason}</small></div><button className="mini" onClick={()=>setData(d=>({...d,blocks:d.blocks.filter(x=>x.id!==b.id)}))}>Remover</button></div>)}</section>
 <section className="panel"><h2>Novo agendamento</h2><div className="form"><label>Cliente<input value={name} onChange={e=>setName(e.target.value)} placeholder="Nome do cliente"/></label><label>Telefone<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="(85) 9..."/></label><label>Serviços — pode escolher mais de um</label><div className="service-picks">{data.services.map(s=><label key={s.id}><input type="checkbox" checked={services.includes(s.id)} onChange={e=>setServices(e.target.checked?[...services,s.id]:services.filter(x=>x!==s.id))}/><span>{s.name}<small>{s.duration} min · {money(s.price)}</small></span></label>)}</div><div className="summaryline"><span>Duração total</span><b>{duration} min</b><span>Valor total</span><b>{money(total)}</b></div><label>Data<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label><label>Hora de início<select value={start} onChange={e=>setStart(e.target.value)}>{[...new Set([start,...suggestions])].sort((a,b)=>minutes(a)-minutes(b)).map(t=><option key={t} value={t}>{t} — termina {time(minutes(t)+duration)}</option>)}</select></label><button className="primary" onClick={add}>+ Confirmar agendamento</button><small className="helper">O sistema soma a duração dos serviços e impede sobreposição com atendimentos, intervalos e bloqueios.</small></div></section></div></>}
function Stat({label,value}){return <div className="stat"><small>{label}</small><b>{value}</b></div>}
function Clients({data,update}) {
  const [n,setN] = useState('');
 useEffect(() => {
  async function carregarClientes() {
    const { data: clientes, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao carregar clientes:', error);
      return;
    }

    update('clients', clientes.map(c => ({
      id: c.id,
      name: c.full_name,
      phone: c.phone || '',
      notes: ''
    })));
  }

  carregarClientes();
}, []);
  const [carregando,setCarregando] = useState(false);

  async function adicionarCliente() {
    if (!n.trim()) {
      alert('Informe o nome do cliente.');
      return;
    }

    setCarregando(true);

    const { data: clientId, error } = await supabase.rpc(
      'cadastrar_cliente_manual',
      { p_nome: n.trim() }
    );

    setCarregando(false);

    if (error) {
      alert('Erro ao cadastrar: ' + error.message);
      return;
    }

    update('clients', [
      ...data.clients,
      {
        id: clientId,
        name: n.trim(),
        phone: '',
        notes: ''
      }
    ]);

    setN('');
    alert('Cliente cadastrado com sucesso!');
  }

  return (
    <section className="panel">
      <div className="panelhead">
        <h2>Cadastro de clientes</h2>
        <span className="muted">{data.clients.length} cadastrados</span>
      </div>

      <div className="inlineform">
        <input
          placeholder="Nome do cliente"
          value={n}
          onChange={e => setN(e.target.value)}
        />

        <button
          className="primary"
          onClick={adicionarCliente}
          disabled={carregando}
        >
          {carregando ? 'Salvando...' : 'Adicionar cliente'}
        </button>
      </div>

      <div className="tablelist">
        {data.clients.map(c => (
          <div className="tableitem" key={c.id}>
            <div>
              <b>{c.name}</b>
              <small>Cadastro manual</small>
            </div>
            <span>Regular</span>
          </div>
        ))}
      </div>
    </section>
  );
}
function Debts({data,update}){const [name,setName]=useState(''),[phone,setPhone]=useState(''),[desc,setDesc]=useState(''),[value,setValue]=useState(''),[day,setDay]=useState(today());const total=data.debts.reduce((s,d)=>s+d.due,0);function record(){if(!name.trim()||!value||Number(value)<=0)return alert('Preencha nome e valor válido.');update('debts',[...data.debts,{id:crypto.randomUUID(),clientName:name.trim(),phone,description:desc||'Serviço',date:day,due:Number(value),paid:0}]);update('clients',data.clients.some(c=>c.phone===phone)?data.clients:[...data.clients,{id:crypto.randomUUID(),name,phone,notes:''}]);setName('');setPhone('');setDesc('');setValue('');}
 function receive(d){const amount=Number(prompt(`Saldo atual ${money(d.due)}. Quanto recebeu agora?`));if(!amount||amount<=0)return;if(amount>d.due)return alert('Valor maior que o saldo pendente.');update('debts',data.debts.map(x=>x.id===d.id?{...x,due:x.due-amount,paid:x.paid+amount,payments:[...(x.payments||[]),{amount,date:today()}]}:x));}
 return <><div className="stats"><Stat label="Total em aberto" value={money(total)}/><Stat label="Dívidas em registros" value={data.debts.filter(d=>d.due>0).length}/><Stat label="Valores recebidos de dívidas" value={money(data.debts.reduce((s,d)=>s+(d.paid||0),0))}/></div><div className="grid2"><section className="panel"><h2>Quem está devendo</h2>{data.debts.length===0?<div className="empty">Nenhuma dívida registrada ainda.</div>:data.debts.slice().reverse().map(d=><div className="debtrow" key={d.id}><div><b>{d.clientName}</b><small>{d.description} · {new Date(d.date+'T12:00:00').toLocaleDateString('pt-BR')}</small>{d.phone&&<small>{d.phone}</small>}</div><div className="debtamount"><b className={d.due>0?'red':'green'}>{money(d.due)}</b><small>{d.due>0?'Saldo pendente':'Quitado'}</small></div>{d.due>0&&<button className="mini gold" onClick={()=>receive(d)}>Receber</button>}</div>)}</section><section className="panel"><h2>Registrar dívida</h2><div className="form"><label>Cliente<input value={name} onChange={e=>setName(e.target.value)} placeholder="Nome completo"/></label><label>Telefone<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Telefone / WhatsApp"/></label><label>Serviço ou motivo<input value={desc} onChange={e=>setDesc(e.target.value)} placeholder="Ex.: corte degradê"/></label><div className="rowfields"><label>Valor em R$<input type="number" min="0" step="0.01" value={value} onChange={e=>setValue(e.target.value)} placeholder="32,00"/></label><label>Data<input type="date" value={day} onChange={e=>setDay(e.target.value)}/></label></div><button className="primary" onClick={record}>Registrar dívida</button><small className="helper">Recebimentos parciais são abatidos do saldo; a dívida fica no histórico após quitar.</small></div></section></div></>}


function Services({data,update}){
  const [n,setN]=useState('');
  const [pr,setPr]=useState('');
  const [du,setDu]=useState('');

  async function salvarAlteracao(id,campo,valor){
    const coluna = campo === 'duration' ? 'duration_minutes' : campo;

    const {error}=await supabase
      .from('services')
      .update({[coluna]:Number(valor)})
      .eq('id',id);

    if(error){
      alert('Erro ao salvar alteração: '+error.message);
    }
  }

  async function criarServico(){
    if(!n.trim()||!pr||!du){
      alert('Preencha todos os campos.');
      return;
    }

    const {data:novo,error}=await supabase
      .from('services')
      .insert({
        name:n.trim(),
        price:Number(pr),
        duration_minutes:Number(du),
        active:true
      })
      .select()
      .single();

    if(error){
      alert('Erro ao criar serviço: '+error.message);
      return;
    }

    update('services',[
      ...data.services,
      {
        id:novo.id,
        name:novo.name,
        price:Number(novo.price),
        duration:Number(novo.duration_minutes)
      }
    ]);

    setN('');
    setPr('');
    setDu('');
    alert('Serviço criado com sucesso!');
  }

  async function excluirServico(id,nome){
    if(!window.confirm('Deseja realmente excluir o serviço '+nome+'?')) return;

    const {error}=await supabase
      .from('services')
      .update({active:false})
      .eq('id',id);

    if(error){
      alert('Erro ao excluir serviço: '+error.message);
      return;
    }

    update('services',data.services.filter(s=>s.id!==id));
    alert('Serviço excluído com sucesso!');
  }

  return (
    <section className="panel">
      <h2>Serviços e duração</h2>
      <p className="muted">Edite os valores e tempos usados no cálculo dos horários.</p>

      <div className="servicegrid">
        {data.services.map(s=>(
          <div className="servicecard" key={s.id}>
            <b>{s.name}</b>
            <div className="rowfields">
              <label>
                Preço (R$)
                <input
                  type="number"
                  value={s.price}
                  onChange={e=>update('services',data.services.map(x=>x.id===s.id?{...x,price:Number(e.target.value)}:x))}
                  onBlur={e=>salvarAlteracao(s.id,'price',e.target.value)}
                />
              </label>

              <label>
                Duração (min)
                <input
                  type="number"
                  value={s.duration}
                  onChange={e=>update('services',data.services.map(x=>x.id===s.id?{...x,duration:Number(e.target.value)}:x))}
                  onBlur={e=>salvarAlteracao(s.id,'duration',e.target.value)}
                />
              </label>
            </div>

            <button
              type="button"
              onClick={()=>excluirServico(s.id,s.name)}
            >
              Excluir
            </button>
          </div>
        ))}
      </div>

      <hr/>
      <h3>Adicionar serviço</h3>

      <div className="inlineform">
        <input placeholder="Nome do serviço" value={n} onChange={e=>setN(e.target.value)}/>
        <input type="number" placeholder="Preço R$" value={pr} onChange={e=>setPr(e.target.value)}/>
        <input type="number" placeholder="Duração min" value={du} onChange={e=>setDu(e.target.value)}/>
        <button className="primary" onClick={criarServico}>Criar</button>
      </div>
    </section>
  );
}

  const [n,setN]=useState('');
  const [pr,setPr]=useState('');
  const [du,setDu]=useState('');

  async function salvarAlteracao(id,campo,valor){
    const coluna = campo === 'duration' ? 'duration_minutes' : campo;

    const {error}=await supabase
      .from('services')
      .update({[coluna]:Number(valor)})
      .eq('id',id);

    if(error){
      alert('Erro ao salvar alteração: '+error.message);
    }
  }

  async function criarServico(){
    if(!n.trim()||!pr||!du){
      alert('Preencha todos os campos.');
      return;
    }

    const {data:novo,error}=await supabase
      .from('services')
      .insert({
        name:n.trim(),
        price:Number(pr),
        duration_minutes:Number(du),
        active:true
      })
      .select()
      .single();

    if(error){
      alert('Erro ao criar serviço: '+error.message);
      return;
    }

    update('services',[
      ...data.services,
      {
        id:novo.id,
        name:novo.name,
        price:Number(novo.price),
        duration:Number(novo.duration_minutes)
      }
    ]);

    setN('');
    setPr('');
    setDu('');
    alert('Serviço criado com sucesso!');
  }

  return (
    <section className="panel">
      <h2>Serviços e duração</h2>
      <p className="muted">Edite os valores e tempos usados no cálculo dos horários.</p>

      <div className="servicegrid">
        {data.services.map(s=>(
          <div className="servicecard" key={s.id}>
            <b>{s.name}</b>
            <div className="rowfields">
              <label>
                Preço (R$)
                <input
                  type="number"
                  value={s.price}
                  onChange={e=>update('services',data.services.map(x=>x.id===s.id?{...x,price:Number(e.target.value)}:x))}
                  onBlur={e=>salvarAlteracao(s.id,'price',e.target.value)}
                />
              </label>

              <label>
                Duração (min)
                <input
                  type="number"
                  value={s.duration}
                  onChange={e=>update('services',data.services.map(x=>x.id===s.id?{...x,duration:Number(e.target.value)}:x))}
                  onBlur={e=>salvarAlteracao(s.id,'duration',e.target.value)}
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      <hr/>
      <h3>Adicionar serviço</h3>

      <div className="inlineform">
        <input placeholder="Nome do serviço" value={n} onChange={e=>setN(e.target.value)}/>
        <input type="number" placeholder="Preço R$" value={pr} onChange={e=>setPr(e.target.value)}/>
        <input type="number" placeholder="Duração min" value={du} onChange={e=>setDu(e.target.value)}/>
        <button className="primary" onClick={criarServico}>Criar</button>
      </div>
    </section>
  );
}

function Subscriptions({data,update}){const [name,setName]=useState(''),[plan,setPlan]=useState('Plano mensal'),[val,setVal]=useState(''),[end,setEnd]=useState('');return <section className="panel"><div className="panelhead"><h2>Assinaturas</h2><span className="muted">{data.subscriptions.length} registros</span></div><div className="inlineform"><input placeholder="Cliente" value={name} onChange={e=>setName(e.target.value)}/><input placeholder="Plano" value={plan} onChange={e=>setPlan(e.target.value)}/><input type="number" placeholder="Valor mensal R$" value={val} onChange={e=>setVal(e.target.value)}/><input type="date" value={end} onChange={e=>setEnd(e.target.value)}/><button className="primary" onClick={()=>{if(!name||!val)return alert('Cliente e valor são necessários.');update('subscriptions',[...data.subscriptions,{id:crypto.randomUUID(),clientName:name,plan,price:Number(val),expires:end,status:'Ativa'}]);setName('');setVal('');}}>Adicionar</button></div>{data.subscriptions.map(s=><div className="tableitem" key={s.id}><div><b>{s.clientName}</b><small>{s.plan} · {money(s.price)}{s.expires?' · validade '+s.expires:''}</small></div><select value={s.status} onChange={e=>update('subscriptions',data.subscriptions.map(x=>x.id===s.id?{...x,status:e.target.value}:x))}><option>Ativa</option><option>Suspensa</option><option>Cancelada</option><option>Vencida</option></select></div>)}</section>}
function Packages({data,update}){const [n,setN]=useState(''),[items,setItems]=useState(''),[price,setPrice]=useState(''),[valid,setValid]=useState('');return <section className="panel"><h2>Pacotes de serviços</h2><div className="inlineform"><input placeholder="Cliente" value={n} onChange={e=>setN(e.target.value)}/><input placeholder="Serviços e quantidades" value={items} onChange={e=>setItems(e.target.value)}/><input type="number" placeholder="Valor pago R$" value={price} onChange={e=>setPrice(e.target.value)}/><input type="date" value={valid} onChange={e=>setValid(e.target.value)}/><button className="primary" onClick={()=>{if(!n||!items||!price)return alert('Preencha cliente, pacote e valor.');update('packages',[...data.packages,{id:crypto.randomUUID(),clientName:n,items,price:Number(price),expires:valid,remaining:items,status:'Ativo'}]);setN('');setItems('');setPrice('')}}>Cadastrar pacote</button></div>{data.packages.map(p=><div className="tableitem" key={p.id}><div><b>{p.clientName}</b><small>{p.items} · {money(p.price)} · vence {p.expires||'não informado'}</small></div><span className="badge">{p.status}</span></div>)}</section>}
function Finance({data,owed,received}){const paidPlans=data.subscriptions.filter(s=>s.status==='Ativa').reduce((sum,s)=>sum+s.price,0);const pkg=data.packages.reduce((sum,p)=>sum+p.price,0);return <><div className="stats"><Stat label="Recebido registrado (estimado)" value={money(received)}/><Stat label="Assinaturas ativas / mês" value={money(paidPlans)}/><Stat label="Pendências a receber" value={money(owed)}/></div><section className="panel"><h2>Resumo financeiro</h2><div className="finrows"><div><span>Recebimentos registrados de dívidas</span><b>{money(data.debts.reduce((s,d)=>s+(d.paid||0),0))}</b></div><div><span>Valor nominal dos pacotes cadastrados</span><b>{money(pkg)}</b></div><div><span>Assinaturas ativas (recorrência estimada)</span><b>{money(paidPlans)}</b></div><div className="warn"><span>Saldo de dívidas em aberto (não é receita recebida)</span><b>{money(owed)}</b></div></div><p className="helper">Nesta versão, o financeiro é demonstrativo inicial. Vamos separar corretamente caixa, receita por serviço, pagamentos de planos/pacotes e despesas na próxima etapa.</p></section></>}
const caminho = window.location.pathname;

createRoot(document.getElementById('root')).render(
  caminho === '/cliente' ? <Cliente /> : <App />
);
