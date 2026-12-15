import { createClient } from '@supabase/supabase-js';

const originalCompanies=['Central Truck Service','Arla Tem','Mourão e Filhos Retífica','Real Injetores','Procedência Caminhões','Alvim Reboques','7X Capybara','Capy7'];const statuses=['Planejado','A produzir','Em produção','Em aprovação','Aprovado','Agendado','Publicado'];const templates={
'Central Truck Service':'Crie conteúdo técnico realista de oficina diesel sobre [TEMA], com gancho forte, roteiro de 30 segundos sem apresentador, cenas reais, capa curta, legenda e CTA para diagnóstico. Não invente falhas nem resultados.',
'Arla Tem':'Crie conteúdo comercial sobre [PEÇA] do sistema ARLA/SCR, com demonstração em bancada real, benefícios comprováveis, capa curta, roteiro de 25 segundos e CTA de orçamento. Não invente compatibilidade.',
'Mourão e Filhos Retífica':'Crie conteúdo de retífica diesel sobre [PEÇA OU SERVIÇO], com processo de usinagem real, detalhes técnicos, roteiro de 30 segundos, capa e CTA comercial.',
'Real Injetores':'Crie vídeo técnico sobre [COMPONENTE] de injeção diesel, mostrando testes em bancada e sintomas possíveis, sem diagnóstico absoluto. Gere roteiro, capa, legenda e CTA.',
'Procedência Caminhões':'Crie apresentação comercial de [VEÍCULO], com cenas de exterior, cabine e detalhes; use somente informações verificadas de estoque, preço, ano e quilometragem.',
'Alvim Reboques':'Crie apresentação de [IMPLEMENTO] com imagens reais, aplicações e diferenciais comprovados, roteiro de 30 segundos, capa e CTA de cotação.',
'7X Capybara':'Crie Reel de marketing B2B para transporte sobre [DOR COMERCIAL], com gancho, demonstração visual, roteiro de 35 segundos, capa, legenda e CTA de contato.',
'Capy7':'Crie conteúdo da plataforma Capy7 conectando transportadores a fornecedores sobre [TEMA], mostrando buscas e cadastro reais, roteiro de 25 segundos, capa e CTA.'};
const plan=[['Segunda','07:00',0,'Reel','Diagnóstico técnico'],['Segunda','12:00',1,'Carrossel','Peça em destaque'],['Segunda','18:00',6,'Reel','Como ser encontrado'],['Segunda','19:00',2,'Post estático','Serviço de retífica'],['Terça','07:00',3,'Reel','Teste de injetores'],['Terça','12:00',4,'Carrossel','Caminhão disponível'],['Terça','18:00',7,'Reel','Fornecedor na plataforma'],['Quarta','07:00',0,'Reel','Caso técnico real'],['Quarta','12:00',5,'Reel','Implemento em destaque'],['Quarta','18:00',1,'Reel','Demonstração de peça'],['Quarta','19:00',6,'Carrossel','SEO para transportadoras'],['Quinta','07:00',2,'Reel','Usinagem na prática'],['Quinta','12:00',3,'Carrossel','Sintomas da injeção'],['Quinta','18:00',4,'Reel','Tour do caminhão'],['Sexta','07:00',0,'Reel','Resultado de serviço'],['Sexta','12:00',7,'Carrossel','Como encontrar serviços'],['Sexta','15:00',2,'Carrossel','Peças para venda'],['Sexta','18:00',5,'Reel','Detalhes do reboque']];
const key = '7xpost_tasks_v1';
const monday = (date) => {
  const result = new Date(date);
  result.setHours(12, 0, 0, 0);
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7));
  return result;
};
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const $ = selector => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const optionalFields = ['prompt', 'script', 'cover', 'caption', 'cta', 'asset', 'notes'];
const supabase = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, { auth: { storageKey: '7xpost_session' } })
  : null;
const publications = () => supabase.from('post_publications');
let tasks = [];
let registeredCompanies = [...originalCompanies];
const requestedCompany = new URLSearchParams(location.hash.slice(1)).get('empresa')?.trim().slice(0, 120) || '';
let selectingCompany = false;
let unmatchedCompany = '';
let companyRequest = 0;
let view = 'dashboard';
let editing = null;
let week = monday(new Date(today() + 'T12:00:00'));
let activeUser = null;
let saving = false;
let refreshing = false;

function ownerColor(owner) {
  return owner === 'Marina' || owner === 'Camila' ? owner : '';
}

function ownerBadge(owner) {
  return owner ? `<span class="owner-badge" data-owner="${ownerColor(owner)}">${esc(owner)}</span>` : '';
}

function showOwnerColor() {
  const field = $('#fOwner');
  field.dataset.owner = ownerColor(field.value);
}

function loadOwnerOption(owner) {
  const field = $('#fOwner');
  field.querySelector('[data-legacy]')?.remove();
  if (owner && !Array.from(field.options).some(option => option.value === owner)) {
    const option = new Option(owner, owner);
    option.dataset.legacy = 'true';
    field.add(option);
  }
}

const sorted=()=>[...tasks].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));const badge=t=>`<span class="pill status ${t.status==='Publicado'?'done':''}">${esc(t.status)}</span>`;function table(list){if(!list.length)return '<div class="card empty">Nenhuma publicação encontrada.</div>';return `<div class="tablewrap"><table><thead><tr><th>Data e hora</th><th>Empresa</th><th>Conteúdo</th><th>Formato</th><th>Responsável</th><th>Status</th><th></th></tr></thead><tbody>${list.map(t=>`<tr><td>${esc(t.date)}<br><span class="muted">${esc(t.time.slice(0, 5))}</span></td><td>${esc(t.company)}</td><td><b>${esc(t.title)}</b></td><td>${esc(t.format)}</td><td>${ownerBadge(t.owner) || '—'}</td><td>${badge(t)}</td><td><button class="btn" data-edit="${esc(t.id)}">Abrir</button></td></tr>`).join('')}</tbody></table></div>`}
function render(){let total=tasks.length,done=tasks.filter(t=>t.status==='Publicado').length,waiting=tasks.filter(t=>t.status==='Em aprovação').length,late=tasks.filter(t=>t.date<today()&&t.status!=='Publicado').length;$('#metrics').innerHTML=[['Publicações cadastradas',total],['Publicadas',done],['Aguardando aprovação',waiting],['Pendentes vencidas',late]].map(x=>`<div class="metric"><span class="muted">${x[0]}</span><b>${x[1]}</b></div>`).join('');$('#upcoming').innerHTML=table(sorted().filter(t=>t.date>=today()).slice(0,12));let q=$('#search').value.toLowerCase(),c=$('#companyFilter').value||(selectingCompany?requestedCompany:''),s=$('#statusFilter').value,o=$('#ownerFilter').value;$('#taskTable').innerHTML=table(sorted().filter(t=>(!c||t.company===c)&&(!s||t.status===s)&&(!o||t.owner===o)&&(!q||[t.title,t.company,t.script,t.prompt].join(' ').toLowerCase().includes(q))));$('#lanes').innerHTML=[['Planejado','A produzir'],['Em produção'],['Em aprovação'],['Aprovado','Agendado','Publicado']].map((group,i)=>`<div class="lane" data-lane="${i}"><h3>${['Planejamento','Produção','Aprovação','Concluídos'][i]} <span class="muted">(${tasks.filter(t=>group.includes(t.status)).length})</span></h3><div class="lane-hint">Arraste os cartões para esta coluna</div>${sorted().filter(t=>group.includes(t.status)).map(t=>`<div class="task" draggable="true" data-drag="${esc(t.id)}" data-edit="${esc(t.id)}"><span class="muted small">${esc(t.date)} • ${esc(t.time.slice(0, 5))}</span><b>${esc(t.title)}</b><div class="small">${esc(t.company)}</div><div class="task-details">${ownerBadge(t.owner)}${badge(t)}</div></div>`).join('')}</div>`).join('');let days=['Segunda','Terça','Quarta','Quinta','Sexta'];let end=new Date(week);end.setDate(end.getDate()+4);$('#weekLabel').textContent=`${week.toLocaleDateString('pt-BR')} a ${end.toLocaleDateString('pt-BR')}`;$('#cal').innerHTML=days.map((name,i)=>{let d=new Date(week);d.setDate(d.getDate()+i);let dayTasks=sorted().filter(t=>t.date===iso(d));return `<div class="day"><h3>${name} • ${d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</h3>${dayTasks.length?dayTasks.map(t=>`<div class="slot" data-edit="${esc(t.id)}"><span class="pill">${esc(t.time.slice(0, 5))}</span><strong>${esc(t.company)}</strong><div>${esc(t.title)}</div><span class="muted small">${esc(t.format)} • ${esc(t.status)}</span><div class="task-details">${ownerBadge(t.owner)}</div></div>`).join(''):'<p class="muted">Sem publicações</p>'}</div>`}).join('')}
function switchView(v){view=v;document.querySelectorAll('main section').forEach(x=>x.classList.toggle('hide',x.id!==v));document.querySelectorAll('.nav').forEach(x=>x.classList.toggle('active',x.dataset.view===v));$('#pageTitle').textContent=({dashboard:'Painel master',calendar:'Calendário de postagens',board:'Fluxo de produção',tasks:'Todas as publicações',companies:'Empresas',help:'Como usar o 7XPOST'})[v];render()}
function openTask(id){editing=id ? tasks.find(x=>x.id===id) : null;let t=editing||{company:originalCompanies[0],status:'Planejado',date:today(),time:'07:00',format:'Reel',owner:'',title:'',prompt:templates[originalCompanies[0]],script:'',cover:'',caption:'',cta:'',asset:'',notes:''};$('#modalTitle').textContent=id?'Editar publicação':'Nova publicação';loadOwnerOption(t.owner);for(let el of $('#form').elements){if(el.name)el.value=el.name==='time' ? t.time.slice(0, 5) : t[el.name]||''}showOwnerColor();$('#delete').style.display=id?'':'none';$('#overlay').classList.remove('hide')}
document.querySelectorAll('.nav').forEach(b=>b.onclick=()=>switchView(b.dataset.view));$('#add').onclick=()=>openTask();$('#close').onclick=()=>$('#overlay').classList.add('hide');$('#overlay').onclick=e=>{if(e.target.id==='overlay')$('#overlay').classList.add('hide')};document.addEventListener('click',e=>{let el=e.target.closest('[data-edit]');if(el)openTask(el.dataset.edit)});$('#form').onsubmit = async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  if (!data.title.trim()) return showStatus('Informe o título da publicação.');
  const current = editing;
  await writeTask(async () => {
    const result = current
      ? await publications().update(data).eq('id', current.id).eq('revision', current.revision).select().maybeSingle()
      : await publications().insert({ id: crypto.randomUUID(), ...data }).select().single();
    requireSaved(result);
    $('#overlay').classList.add('hide');
  });
};
$('#delete').onclick = async () => {
  const current = editing;
  if (!current || !confirm('Excluir esta publicação?')) return;
  await writeTask(async () => {
    requireSaved(await publications().delete().eq('id', current.id).eq('revision', current.revision).select('id').maybeSingle());
    $('#overlay').classList.add('hide');
  });
};
$('#copyPrompt').onclick=()=>navigator.clipboard.writeText($('#form').elements.prompt.value).then(()=>alert('Prompt copiado!')).catch(()=>alert('Selecione e copie o prompt manualmente.'));$('#fCompany').onchange=e=>{if(!editing)$('#form').elements.prompt.value=Object.hasOwn(templates,e.target.value) ? templates[e.target.value] : ''};$('#search').oninput=render;$('#companyFilter').onchange=render;$('#statusFilter').onchange=render;$('#ownerFilter').onchange=render;$('#fOwner').onchange=showOwnerColor;$('#prevWeek').onclick=()=>{week.setDate(week.getDate()-7);render()};$('#nextWeek').onclick=()=>{week.setDate(week.getDate()+7);render()};$('#thisWeek').onclick=()=>{week=monday(new Date());render()};$('#export').onclick=()=>{let a=document.createElement('a'),blob=new Blob([JSON.stringify({app:'7XPOST',version:1,tasks},null,2)],{type:'application/json'});a.href=URL.createObjectURL(blob);a.download='7xpost-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)};$('#import').onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    const { tasks: rows } = JSON.parse(await file.text());
    await importRows(rows);
  } catch {
    showStatus('Arquivo de backup inválido.');
  }
};
renderCompanies();$('#fStatus').innerHTML=statuses.map(s=>`<option>${esc(s)}</option>`).join('');$('#statusFilter').innerHTML+=statuses.map(s=>`<option>${esc(s)}</option>`).join('');render();

// Boas-vindas: frase consistente por dia, nova frase no dia seguinte.
const dailyQuotes=[
'Grandes ideias começam com a coragem de criar.',
'Hoje é o dia perfeito para transformar ideias em resultados.',
'Cada publicação é uma nova chance de fazer a diferença.',
'Criatividade é transformar o comum em extraordinário.',
'Uma boa história pode abrir grandes oportunidades.',
'O próximo grande resultado começa com uma pequena ação.',
'Consistência faz marcas crescerem todos os dias.',
'Faça hoje um conteúdo que inspire alguém amanhã.',
'O seu talento dá vida às nossas marcas.',
'Boas ideias ganham força quando saem do papel.',
'Crie com propósito. Publique com confiança.',
'Uma equipe alinhada transforma planos em conquistas.',
'Cada detalhe bem-feito constrói uma marca mais forte.',
'Hoje temos mais uma oportunidade de surpreender.',
'O melhor conteúdo nasce de atenção, cuidado e criatividade.',
'Uma marca memorável é construída um post de cada vez.',
'Seu trabalho de hoje pode gerar o cliente de amanhã.',
'Ideias fortes merecem uma execução incrível.',
'Planeje com inteligência. Crie com paixão.',
'O diferencial está em fazer bem o que importa.',
'Comece com uma ideia e termine com orgulho.',
'Um novo dia, novas histórias para contar.',
'Criar também é encontrar soluções.',
'Quando a equipe cresce, todas as marcas crescem.',
'Não espere a inspiração: comece a criar.',
'Cada entrega é uma chance de evoluir.',
'Uma mensagem certa pode alcançar a pessoa certa.',
'Conteúdo com propósito gera conexões reais.',
'Seu olhar criativo faz toda a diferença.',
'Vamos fazer deste dia uma grande criação.',
'Quem constrói com constância chega mais longe.'
];
const localDay=today();const quoteIndex=Math.floor(new Date(localDay+'T12:00:00').getTime()/86400000)%dailyQuotes.length;
$('#dailyQuote').textContent=dailyQuotes[quoteIndex];$('#welcomeDate').textContent=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});

$('#startCreating').onclick=()=>{localStorage.setItem('7xpost_welcome_seen',localDay);$('#welcome').classList.add('hide')};
// Kanban: movimentação por arrastar e soltar, persistindo no mesmo armazenamento.
const destinationStatuses=['A produzir','Em produção','Em aprovação','Aprovado'];
let draggedTask=null;
document.addEventListener('dragstart',e=>{const card=e.target.closest('.task[data-drag]');if(!card)return;draggedTask=card.dataset.drag;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',draggedTask);card.classList.add('dragging')});
document.addEventListener('dragover',e=>{const lane=e.target.closest('.lane[data-lane]');if(!lane||!draggedTask)return;e.preventDefault();e.dataTransfer.dropEffect='move';document.querySelectorAll('.lane').forEach(x=>x.classList.toggle('drag-over',x===lane))});
document.addEventListener('drop', async (event) => {
  const lane = event.target.closest('.lane[data-lane]');
  if (!lane || !draggedTask) return;
  event.preventDefault();
  const current = tasks.find(task => task.id === draggedTask);
  draggedTask = null;
  document.querySelectorAll('.lane').forEach(element => element.classList.remove('drag-over'));
  if (!current) return;
  const status = destinationStatuses[Number(lane.dataset.lane)];
  await writeTask(async () => {
    requireSaved(await publications().update({ status }).eq('id', current.id).eq('revision', current.revision).select('id').maybeSingle());
  });
});
document.addEventListener('dragend',()=>{draggedTask=null;document.querySelectorAll('.lane').forEach(x=>x.classList.remove('drag-over'));document.querySelectorAll('.dragging').forEach(x=>x.classList.remove('dragging'))});

function showStatus(message) {
  $('#workspaceStatus').textContent = message;
  const modalStatus = $('#modalStatus');
  if (modalStatus) modalStatus.textContent = message;
}

function requireSaved({ data, error }) {
  if (error) throw error;
  if (!data) throw new Error('A publicação foi alterada em outro dispositivo. Feche e abra a tarefa para editar a versão atual.');
}

async function refresh() {
  if (!activeUser || refreshing) return;
  refreshing = true;
  const user = activeUser;
  try {
    const loaded = [];
    const pageSize = 250;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await publications().select().order('date').order('time').order('id').range(offset, offset + pageSize - 1);
      if (error) throw error;
      loaded.push(...data);
      if (data.length < pageSize) break;
    }
    if (activeUser !== user || saving) return;
    tasks = loaded;
    renderCompanies();
    $('#firstImport').classList.toggle('hide', tasks.length !== 0);
    $('#importPlan').classList.toggle('hide', tasks.length !== 0);
    render();
  } catch {
    if (activeUser === user) showStatus('Não foi possível sincronizar. Confira sua conexão e tente novamente.');
  } finally {
    refreshing = false;
  }
}

async function writeTask(saveChange) {
  if (!activeUser || saving) return;
  saving = true;
  showStatus('Salvando…');
  try {
    await saveChange();
    showStatus('Dados atualizados.');
  } catch (error) {
    showStatus(error instanceof Error ? error.message : 'Não foi possível salvar. Confira os dados e tente novamente.');
  } finally {
    saving = false;
    await refresh();
  }
}

const publicationKey = row => JSON.stringify([row.company, row.date, row.time.slice(0, 5), row.title]);

async function importRows(rows) {
  if (!Array.isArray(rows) || !rows.length) {
    showStatus('O backup precisa conter pelo menos uma publicação.');
    return;
  }
  const existing = new Set(tasks.map(publicationKey));
  const uniqueIds = new Set(tasks.map(task => task.id));
  const records = [];
  for (const row of rows) {
    if (!row || (typeof row.company !== 'string' || !row.company.trim()) || !statuses.includes(row.status) ||
        typeof row.title !== 'string' || !row.title.trim() ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.date) || !/^\d{2}:\d{2}(:\d{2})?$/.test(row.time) ||
        typeof row.owner !== 'string' || typeof row.format !== 'string') {
      showStatus('O backup contém uma publicação inválida. Nenhum registro foi incluído.');
      return;
    }
    const identity = publicationKey(row);
    if (existing.has(identity) || uniqueIds.has(row.id)) continue;
    const id = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(row.id) ? row.id : crypto.randomUUID();
    const { company, date, time, format, owner, status, title } = row;
    const details = Object.fromEntries(optionalFields.map(field => [field, String(row[field] ?? '')]));
    records.push({ id, company, date, time, format, owner, status, title, ...details });
    uniqueIds.add(id);
    existing.add(identity);
  }
  if (!records.length) {
    showStatus('Essas publicações já estão no painel.');
    return;
  }
  if (!confirm(`Adicionar ${records.length} publicações ao calendário da equipe?`)) return;
  await writeTask(async () => {
    const { error } = await publications().upsert(records, { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw error;
  });
}

function originalPlan() {
  const days = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];
  return Array.from({ length: 4 }, (_, weekIndex) => plan.map(([weekday, time, companyIndex, format, title], index) => {
    const date = new Date(2026, 10, 9 + weekIndex * 7 + days.indexOf(weekday), 12);
    const company = originalCompanies[companyIndex];
    return {
      id: `7f700000-0000-4000-8000-${String(weekIndex * plan.length + index + 1).padStart(12, '0')}`,
      company, date: iso(date), time, format, title,
      owner: 'Planejamento', status: 'Planejado',
      prompt: templates[company].replace('[TEMA]', title),
      script: 'Abertura: apresente a dúvida do público. Desenvolvimento: mostre imagens reais do processo ou produto. Encerre com o contato da empresa.',
      cover: title.toUpperCase(),
      cta: 'Entre em contato para saber mais.'
    };
  })).flat();
}

function localPlan() {
  try {
    const local = JSON.parse(localStorage.getItem(key));
    return Array.isArray(local) ? local : [];
  } catch {
    return [];
  }
}

$('#importLocal').onclick = () => importRows(localPlan());
$('#importPlan').onclick = () => importRows(originalPlan());
$('#importLocal').classList.toggle('hide', !localPlan().length);
$('#logout').onclick = async () => {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) showStatus('Não foi possível sair. Tente novamente.');
};
$('#thisWeek').onclick = () => {
  week = monday(new Date(today() + 'T12:00:00'));
  render();
};

function authScreen(mode, message = '') {
  const titles = { loading: 'Acesse o 7X Post', login: 'Acesse o 7X Post', activate: 'Primeiro acesso' };
  activeUser = null;
  selectingCompany = false;
  unmatchedCompany = '';
  tasks = [];
  registeredCompanies = [...originalCompanies];
  $('#companyStatus').textContent = '';
  renderCompanies();
  for (const selector of ['#reminderList', '#finishedReminderList', '#reminderCount', '#reminderStatus']) $(selector).textContent = '';
  editing = null;
  for (const selector of ['#workspace', '#welcome', '#overlay']) $(selector).classList.add('hide');
  $('#authScreen').classList.remove('hide');
  $('#authTitle').textContent = titles[mode];
  $('#authMessage').textContent = message;
  $('#loginForm').classList.toggle('hide', mode !== 'login');
  $('#activateForm').classList.toggle('hide', mode !== 'activate');
  $('#leaveAuth').classList.toggle('hide', mode !== 'activate');
}

async function openWorkspace(session) {
  if (!session) {
    authScreen('login');
    return;
  }
  const { data: allowed, error } = await supabase.rpc('post_has_access');
  if (!allowed || error) {
    await supabase.auth.signOut({ scope: 'local' });
    authScreen('login', error ? 'Não foi possível verificar seu acesso. Tente novamente.' : 'Essa conta ainda não tem acesso ao 7X Post.');
    return;
  }
  activeUser = session.user.id;
  $('#authScreen').classList.add('hide');
  $('#workspace').classList.remove('hide');
  if (localStorage.getItem('7xpost_welcome_seen') !== localDay) $('#welcome').classList.remove('hide');
  selectingCompany = Boolean(requestedCompany);
  switchView(requestedCompany ? 'tasks' : 'dashboard');
  await refreshWorkspace();
  if (requestedCompany && activeUser === session.user.id) selectRequestedCompany();
}

const loginForm = $('#loginForm');
loginForm.onsubmit = async event => {
  event.preventDefault();
  const data = new FormData(loginForm);
  const submit = loginForm.querySelector('[type=submit]');
  submit.disabled = true;
  try {
    const { data: result, error } = await supabase.auth.signInWithPassword({
      email: String(data.get('email')).trim(),
      password: data.get('password')
    });
    loginForm.elements.password.value = '';
    if (error) {
      $('#authMessage').textContent = error.code === 'email_not_confirmed'
        ? 'Confirme o e-mail do primeiro acesso e tente novamente.'
        : 'Não foi possível entrar. Confira o e-mail e a senha.';
      return;
    }
    await openWorkspace(result.session);
  } finally {
    submit.disabled = false;
  }
};
$('#activate').onclick = () => {
  $('#activateForm').elements.email.value = loginForm.elements.email.value;
  authScreen('activate', 'Use o e-mail autorizado e crie uma senha de pelo menos 12 caracteres.');
};
$('#activateForm').onsubmit = async event => {
  event.preventDefault();
  const form = event.target;
  const submit = form.querySelector('[type=submit]');
  const data = new FormData(form);
  submit.disabled = true;
  try {
    const { data: result, error } = await supabase.auth.signUp({
      email: String(data.get('email')).trim().toLowerCase(),
      password: data.get('password'),
      options: { emailRedirectTo: location.origin + '/' }
    });
    form.elements.password.value = '';
    if (error) {
      $('#authMessage').textContent = 'Não foi possível enviar a confirmação. Confira o e-mail autorizado e tente novamente.';
      return;
    }
    if (result.session) {
      await openWorkspace(result.session);
      return;
    }
    authScreen('login', 'Confirme o cadastro pelo link do e-mail e volte a 7xpost.vercel.app para entrar com a senha criada.');
  } finally {
    submit.disabled = false;
  }
};
$('#leaveAuth').onclick = () => authScreen('login');

if (supabase) {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' && activeUser) authScreen('login');
    if (event === 'INITIAL_SESSION') {
      setTimeout(() => openWorkspace(session), 0);
    }
  });
  setInterval(() => { if (!document.hidden) refreshWorkspace(); }, 15000);
  window.addEventListener('focus', refreshWorkspace);
} else {
  authScreen('loading', 'Conexão com o Supabase ainda não configurada.');
}


let reminderRequest = 0;
let reminderSaving = false;

function refreshWorkspace() {
  return Promise.all([refresh(), refreshReminders(), refreshCompanies()]);
}

async function refreshReminders() {
  if (!activeUser || reminderSaving) return;
  const request = ++reminderRequest;
  const user = activeUser;
  const { data, error } = await supabase.from('post_reminders').select()
    .order('created_at', { ascending: false });
  if (activeUser !== user || request !== reminderRequest || reminderSaving) return;
  if (error) {
    $('#reminderStatus').textContent = 'Não foi possível carregar os lembretes.';
    return;
  }
  const pending = data.filter(reminder => !reminder.completed_at);
  const completed = data.filter(reminder => reminder.completed_at);
  renderReminders($('#reminderList'), pending);
  renderReminders($('#finishedReminderList'), completed);
  $('#reminderCount').textContent = pending.length
    ? `${pending.length} ${pending.length === 1 ? 'pendente' : 'pendentes'}`
    : 'Nenhum lembrete pendente.';
  $('#doneReminders').classList.toggle('hide', completed.length === 0);
}

function renderReminders(list, reminders) {
  list.replaceChildren(...reminders.map(reminder => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = Boolean(reminder.completed_at);
    checkbox.onchange = () => {
      const completedAt = checkbox.checked ? new Date().toISOString() : null;
      checkbox.checked = Boolean(reminder.completed_at);
      return writeReminder(() => supabase.from('post_reminders')
        .update({ completed_at: completedAt }).eq('id', reminder.id).select('id').maybeSingle(), true);
    };
    label.append(checkbox, document.createTextNode(reminder.title));
    item.append(label);
    return item;
  }));
}

async function writeReminder(change, requireRow = false) {
  if (!activeUser || reminderSaving) return false;
  reminderSaving = true;
  const submit = $('#reminderForm').querySelector('[type=submit]');
  submit.disabled = true;
  try {
    const result = await change();
    if (result.error || (requireRow && !result.data)) throw new Error('Reminder write failed');
    $('#reminderStatus').textContent = '';
    return true;
  } catch {
    $('#reminderStatus').textContent = 'Não foi possível salvar este lembrete. Tente novamente.';
    return false;
  } finally {
    submit.disabled = false;
    reminderSaving = false;
    await refreshReminders();
  }
}

$('#reminderForm').onsubmit = async event => {
  event.preventDefault();
  const input = $('#reminderTitle');
  const title = input.value.trim();
  if (!title) {
    $('#reminderStatus').textContent = 'Escreva o lembrete antes de adicionar.';
    return;
  }
  const saved = await writeReminder(() => supabase.from('post_reminders').insert({ title }));
  if (saved && input.value.trim() === title) input.value = '';
};


function normalizeCompanyName(name) {
  return name.normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase().replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();
}

function selectRequestedCompany() {
  const filter = $('#companyFilter');
  const names = Array.from(filter.options, option => option.value).filter(Boolean);
  const requested = normalizeCompanyName(requestedCompany);
  const matchingNames = names.filter(name => normalizeCompanyName(name) === requested);
  const company = names.find(name => name === requestedCompany)
    || (matchingNames.length === 1 ? matchingNames[0] : '');
  selectingCompany = false;
  unmatchedCompany = company ? '' : requestedCompany;
  if (unmatchedCompany) renderCompanies();
  filter.value = company || unmatchedCompany;
  render();
  if (unmatchedCompany) showStatus('Empresa sem cadastro no 7X Post.');
}

function renderCompanies() {
  const names = [...new Set([...registeredCompanies, ...tasks.map(task => task.company)])]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const options = names.map(name => `<option>${esc(name)}</option>`).join('');
  for (const [selector, firstOption] of [
    ['#fCompany', ''],
    ['#companyFilter', '<option value="">Todas as empresas</option>']
  ]) {
    const select = $(selector);
    const previous = select.value;
    select.innerHTML = firstOption + options;
    if (selector === '#companyFilter' && unmatchedCompany && !names.includes(unmatchedCompany)) {
      select.add(new Option(unmatchedCompany, unmatchedCompany));
    }
    const hasPrevious = Array.from(select.options).some(option => option.value === previous);
    if (hasPrevious || firstOption) select.value = hasPrevious ? previous : '';
  }
  $('#companyCount').textContent = `${names.length} empresas`;
  $('#companyList').innerHTML = names.map(name => `<li>${esc(name)}</li>`).join('');
}

async function refreshCompanies() {
  if (!activeUser) return;
  const request = ++companyRequest;
  const user = activeUser;
  const names = [];
  const pageSize = 250;
  for (let start = 0; ; start += pageSize) {
    const { data, error } = await supabase.from('post_companies').select('name').order('name').range(start, start + pageSize - 1);
    if (activeUser !== user || companyRequest !== request) return;
    if (error) {
      $('#companyStatus').textContent = 'Não foi possível carregar o cadastro de empresas. Tente novamente.';
      return;
    }
    names.push(...data.map(company => company.name));
    if (data.length < pageSize) break;
  }
  registeredCompanies = names;
  renderCompanies();
  render();
}

$('#companyForm').onsubmit = async event => {
  event.preventDefault();
  const input = event.target.elements.name;
  const name = input.value.trim();
  const status = $('#companyStatus');
  const submit = event.target.querySelector('[type=submit]');
  if (!name) {
    status.textContent = 'Informe o nome da empresa.';
    input.focus();
    return;
  }
  if (!activeUser || submit.disabled) return;
  const user = activeUser;
  submit.disabled = true;
  try {
    const { error } = await supabase.from('post_companies').insert({ name });
    if (activeUser !== user) return;
    if (error) {
      status.textContent = error.code === '23505'
        ? 'Já existe uma empresa com esse nome.'
        : 'Não foi possível cadastrar a empresa. Tente novamente.';
      return;
    }
    companyRequest++;
    registeredCompanies = [...new Set([...registeredCompanies, name])];
    renderCompanies();
    if (input.value.trim() === name) input.value = '';
    status.textContent = `${name} foi cadastrada e já pode ser usada em publicações.`;
  } finally {
    submit.disabled = false;
  }
};
