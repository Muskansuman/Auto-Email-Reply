import {runInbox} from './engine.mjs';
const $=id=>document.getElementById(id);
const labels={all:'All messages',draft_ready:'Draft ready',human_review:'Manual review',escalate:'Escalate',related_review:'Related contact',no_reply:'No reply proposed'};
const filters=['all','draft_ready','escalate','human_review','related_review','no_reply'];
const state={data:null,result:null,filter:'all',selected:null,decisions:{},edits:{},notes:{},verified:{},actions:{}};
const el=(tag,cls,content)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(content!==undefined)node.textContent=content;return node;};
const fmtDate=s=>new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Kolkata'}).format(new Date(s))+' IST';
function pill(r){return el('span','pill '+r.disposition,labels[r.disposition]);}
function getRows(){
  if(!state.result)return [];
  const q=$('search').value.trim().toLowerCase();
  const rows=state.result.results.filter(r=>(state.filter==='all'||r.disposition===state.filter)&&(!q||[r.message_id,r.subject,r.ticket_id,r.team,r.reason].some(x=>String(x??'').toLowerCase().includes(q))));
  const order={urgent:0,high:1,normal:2,low:3};
  if($('sort').value==='priority')rows.sort((a,b)=>order[a.priority]-order[b.priority] || Date.parse(a.received)-Date.parse(b.received));
  return rows;
}
function metrics(){
  const root=$('metrics');root.replaceChildren();
  for(const k of filters){
    const b=el('button','metric '+k);b.setAttribute('aria-pressed',String(state.filter===k));
    b.append(el('strong','',k==='all'?state.result.total:state.result.counts[k]),el('span','',labels[k]));
    b.addEventListener('click',()=>{state.filter=k;render();});root.append(b);
  }
}
function queue(){
  const rows=getRows();if(!rows.some(r=>r.message_id===state.selected))state.selected=rows[0]?.message_id??null;
  $('queue-info').textContent=`${rows.length} shown · ${Object.keys(state.decisions).length} of ${state.result.total} reviewed`;
  $('rows').replaceChildren();
  for(const r of rows){
    const b=el('button','message-row'+(r.message_id===state.selected?' active':''));b.setAttribute('aria-pressed',String(r.message_id===state.selected));
    const meta=el('div','meta',r.message_id.toUpperCase()+' · '+fmtDate(r.received));
    if(state.decisions[r.message_id])meta.append(el('span','small-tag','Reviewed'));
    b.append(meta,pill(r),el('div','subject',r.subject),el('div','meta',r.ticket_id??'No matched ticket reference'),el('div','row-team',r.priority==='urgent'?'URGENT · '+r.team:r.team));
    b.addEventListener('click',()=>{state.selected=r.message_id;queue();detail();});$('rows').append(b);
  }
  if(!rows.length)$('rows').append(el('div','empty','No messages match this filter.'));
}
function datum(grid,label,value){const d=el('div','datum');d.append(el('span','',label),el('strong','',value??'Not recorded'));grid.append(d);}
function detail(){
  const root=$('detail');root.replaceChildren();
  const r=state.result.results.find(x=>x.message_id===state.selected);
  if(!r){root.append(el('div','empty','Select another filter or search.'));return;}
  const inner=el('div','detail-inner');root.append(inner);
  const top=el('div','detail-top');const title=el('div');title.append(el('div','meta',r.message_id.toUpperCase()+' · '+fmtDate(r.received)),el('h2','',r.subject));top.append(title,pill(r));inner.append(top);
  const source=el('div','source-email');source.append(el('h3','','Received email (redacted)'),el('div','',r.message));inner.append(source);
  const d=el('div','decision-box'+(r.disposition==='escalate'?' escalation':''));
  d.append(el('h3','',r.priority==='urgent'?'Urgent · '+r.team:(r.priority==='high'?'High priority · ':'')+r.team),el('p','',r.reason),el('div','muted','Rule: '+r.reason_code));inner.append(d);
  if(r.related_messages.length){const p=el('p','muted','Possible related messages: '+r.related_messages.join(', ')+'. Confirm sender and thread.');inner.append(p);}
  const evidence=el('div','evidence');evidence.append(el('h3','','Ticket evidence'));
  if(r.evidence){const e=r.evidence;const grid=el('div','evidence-grid');datum(grid,'Ticket',e.ticket);datum(grid,'Recorded status',String(e.status??'Not recorded').replaceAll('_',' '));datum(grid,'Visit date',e.visit_date);datum(grid,'Window (IST)',e.slot);evidence.append(grid,el('p','',`Snapshot ${fmtDate(e.exported_at)} · ${e.snapshot_age_hours} hours old at receipt`));}
  else evidence.append(el('div','muted','No unique matched service record. No schedule or payment status inferred.'));
  inner.append(evidence);
  let draft=null;
  if(r.draft){
    const label=el('div','draft-label');label.append(el('h3','','Suggested reply'),el('span','muted','Editable · not sent'));inner.append(label);
    draft=el('textarea','draft');draft.setAttribute('aria-label','Suggested reply');draft.value=state.edits[r.message_id]??r.draft;draft.addEventListener('input',()=>state.edits[r.message_id]=draft.value);inner.append(draft);
  }else inner.append(el('div','muted','No customer reply generated. Follow the recommended route or record a correction.'));
  const review=el('section','review');review.append(el('h3','','Record reviewer decision'));
  const row=el('div','review-actions');const select=el('select');select.setAttribute('aria-label','Reviewer decision');
  const options={route:'Confirm recommended route',manual:'Change to manual review',escalate:'Change to escalation',suppress:'Suppress customer reply'};
  if(r.draft)options.approve='Approve edited draft (simulation)';
  const defaults=r.draft?'approve':'route';
  for(const [v,l] of Object.entries(options)){const opt=el('option','',l);opt.value=v;select.append(opt);}
  select.value=state.actions[r.message_id]??state.decisions[r.message_id]?.decision??defaults;row.append(select);review.append(row);
  const notes=el('textarea','notes');notes.placeholder='Optional correction / reviewer note';notes.setAttribute('aria-label','Reviewer note');notes.value=state.notes[r.message_id]??'';notes.addEventListener('input',()=>state.notes[r.message_id]=notes.value);review.append(notes);
  const check=el('label','check');const box=el('input');box.type='checkbox';box.checked=Boolean(state.verified[r.message_id]);check.append(box,el('span','','Simulate confirming sender identity and live ticket details'));review.append(check);
  const save=el('button','primary','Save decision');const saved=el('div','saved',state.decisions[r.message_id]?'Decision recorded locally. Nothing sent.':'');saved.setAttribute('role','status');
  function sync(){check.hidden=select.value!=='approve';save.disabled=select.value==='approve'&&(!box.checked||!draft?.value.trim());}
  select.addEventListener('change',()=>{state.actions[r.message_id]=select.value;sync();});box.addEventListener('change',()=>{state.verified[r.message_id]=box.checked;sync();});draft?.addEventListener('input',sync);
  save.addEventListener('click',()=>{
    state.decisions[r.message_id]={message_id:r.message_id,suggested_disposition:r.disposition,decision:select.value,reviewer_note:notes.value.trim(),approved_draft:select.value==='approve'?draft.value.trim():null,verification_simulated:select.value==='approve'&&box.checked,send_allowed:false,recorded_at:new Date().toISOString()};
    saved.textContent='Decision recorded locally. Nothing sent.';queue();
  });
  review.append(save,saved);inner.append(review);sync();
}
function render(){metrics();queue();detail();}
function run(){
  if(Object.keys(state.decisions).length||Object.keys(state.edits).length||Object.keys(state.notes).length){if(!confirm('Run again and reset unsaved session review decisions?'))return;}
  state.result=runInbox(state.data);state.filter='all';state.selected=null;state.decisions={};state.edits={};state.notes={};state.verified={};state.actions={};$('search').value='';$('policy').textContent=state.result.policy_version;render();$('download').disabled=false;
}
$('run').addEventListener('click',run);
$('sort').addEventListener('change',()=>{queue();detail();});
$('search').addEventListener('input',()=>{queue();detail();});
$('download').addEventListener('click',()=>{
  const data={...state.result,review_mode:'browser_only_simulation',review_decisions:Object.values(state.decisions)};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='kelvin-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
try{
  const response=await fetch('sample.json');if(!response.ok)throw Error('Sample file unavailable');
  state.data=await response.json();$('run').disabled=false;run();
}catch(error){$('queue-info').textContent='Unable to load sample';$('detail').textContent='Error: '+error.message;}
