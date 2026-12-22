const $=id=>document.getElementById(id), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let blocks=[],sel=-1,zoom=1,title='Document';const cache=new Map();

function html(b,fix){
  const style=!fix&&b.fg?` style="color:${b.fg}"`:'';
  if(b.type==='img')return`<img src="${esc(b.src)}" alt="${esc(b.ok?b.alt:'Description pending review')}">${fix&&b.ok?`<p><em>${esc(b.alt)}</em></p>`:''}`;
  if(b.type==='formula')return`<p role="math" aria-label="${esc(b.ok?b.alt:b.text)}">${esc(b.text)}</p>`;
  if(b.type==='table')return'<table>'+b.rows.map((r,i)=>'<tr>'+r.map(c=>{const t=b.head&&!i?'th':'td';return`<${t}>${esc(c)}</${t}>`}).join('')+'</tr>').join('')+'</table>';
  return`<${b.type}${style}>${esc(b.text)}</${b.type}>`;
}
const label=b=>b.type==='img'?(b.ok?b.alt:'Image, no approved description'):b.type==='formula'?(b.ok?b.alt:b.text):b.type==='table'?'Table, '+b.rows.length+' rows':b.text;

function render(){
  $('work').hidden=false;const hl=$('hl').checked,fix=$('fix').checked;
  $('tree').innerHTML=blocks.map((b,i)=>`<button class="node ${i===sel?'sel':''}" data-i="${i}" style="padding-left:${b.type==='h1'?8:b.type==='h2'?18:28}px">${i+1}. ${b.type.toUpperCase()} <span class="${issue(b)?'fail':'pass'}">${issue(b)?'Fail':'Pass'}</span><br><small>${esc(label(b).slice(0,40))}</small></button>`).join('');
  $('canvas').innerHTML=blocks.map((b,i)=>`<div data-i="${i}" class="${hl&&issue(b)?'flag':''} ${i===sel?'sel':''}">${html(b,fix)}</div>`).join('');
  $('canvas').className='paper'+($('dys').checked?' dys':'');$('canvas').style.zoom=zoom;
  $('canvas').style.filter=$('cvd').value?`url(#${$('cvd').value})`:'';
  const n=score(blocks),bad=blocks.filter(issue).length;
  $('score').innerHTML=`<h2 class="${n>=80?'pass':n>=50?'warn':'fail'}">${n}/100</h2><p>${bad} of ${blocks.length} elements need work</p>`;
  inspect();
}
function inspect(){
  const b=blocks[sel];if(!b){$('inspect').textContent='Select an element to inspect it.';return}
  let h=`<h3>Element ${sel+1}</h3><p class="${issue(b)?'fail':'pass'}">${issue(b)||'Passes these checks'}</p>`;
  if(b.type==='img'||b.type==='formula')h+=`<label>Description<textarea id="alt" rows="5">${esc(b.alt||'')}</textarea></label><p>${b.conf?'AI self-rated confidence: '+b.conf+'%':'No AI rating'}</p><div class="row">${b.type==='img'?'<button data-a="ai">Generate with AI</button>':''}<button data-a="ok">Approve alt text</button></div><p id="ai" role="status"></p>`;
  if(b.fake)h+='<button data-a="tag">Tag as heading</button>';
  if(b.fg)h+='<button data-a="dark">Darken text</button>';
  if(b.type==='table'&&!b.head)h+='<button data-a="head">Use first row as header</button>';
  $('inspect').innerHTML=h;
}
// Gemini vision: streamed, cached, one retry on rate limit, manual fallback.
async function describe(b){
  const out=$('ai'),key=$('key').value.trim(),model=$('model').value.trim(),id=model+b.src;
  const done=t=>{const m=t.match(/CONFIDENCE:\s*(\d+)/i);b.alt=t.replace(/CONFIDENCE:.*$/is,'').trim();b.conf=m?m[1]:0;b.ok=false;render()};
  if(cache.has(id))return done(cache.get(id));
  const[,mime,data]=b.src.match(/^data:(.*?);base64,(.*)$/)||[];
  if(!key){ // no personal key: use the server route
    out.textContent='Describing…';
    try{const r=await fetch('api/describe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mime,data})});
      if(!r.ok)throw 0;const{text}=await r.json();cache.set(id,text);done(text)}
    catch{out.textContent='No AI available. Add a Gemini key, or type a description.'}
    return}
  try{
    let r;for(let n=0;n<2;n++){
      out.textContent='Describing…';
      r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{inline_data:{mime_type:mime,data}},{text:'Write concise alt text for a student. Include key data and labels. End with a line "CONFIDENCE: <0-100>".'}]}]})});
      if(r.status!==429||n)break;out.textContent='Rate limited, retrying…';await new Promise(z=>setTimeout(z,5000));
    }
    if(!r.ok)throw Error('API error '+r.status);
    const rd=r.body.getReader(),dec=new TextDecoder();let buf='',text='';
    for(;;){const{value,done:end}=await rd.read();if(end)break;buf+=dec.decode(value,{stream:true});const lines=buf.split('\n');buf=lines.pop();
      lines.filter(l=>l.startsWith('data:')).forEach(l=>{text+=(JSON.parse(l.slice(5)).candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('')});out.textContent=text}
    if(!text)throw Error('Empty response');cache.set(id,text);done(text);
  }catch(e){out.textContent=e.message+'. You can type the description yourself.'}
}
function chart(){const c=document.createElement('canvas');c.width=360;c.height=180;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,360,180);
  [['Aerobic',140,'#1b7f4b'],['Anaerobic',20,'#c0392b']].forEach(([n,h,col],i)=>{x.fillStyle=col;x.fillRect(70+i*140,150-h,70,h);x.fillStyle='#111';x.fillText(n,75+i*140,168)});return c.toDataURL()}
const samples=[()=>[{type:'p',text:'CELL RESPIRATION',fake:true,fg:'#aaaaaa'},{type:'p',text:'Cells break down glucose to release energy stored as ATP.',fg:'#aaaaaa'},{type:'img',src:chart()},{type:'table',rows:[['Process','ATP'],['Aerobic','about 30'],['Anaerobic','2']]}],
 ()=>[{type:'h1',text:'Motion'},{type:'h2',text:'Second law'},{type:'formula',text:'F = ma'},{type:'p',text:'Net force equals mass times acceleration.',fg:'#999999'}]];
const load=(list,name)=>{blocks=list;title=name;sel=0;render();$('work').scrollIntoView()};
const url=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
const xml=s=>new DOMParser().parseFromString(s,'text/xml');

async function parse(f){
  const ext=f.name.split('.').pop().toLowerCase(),out=[];
  if(f.type.startsWith('image/'))return[{type:'img',src:await url(f)}];
  if(ext==='txt'||ext==='md')return(await f.text()).split(/\n+/).filter(Boolean).map(l=>{const m=l.match(/^(#{1,2}) (.*)/);return m?{type:'h'+m[1].length,text:m[2]}:{type:'p',text:l}});
  if(ext==='docx'){const{value}=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()});
    new DOMParser().parseFromString(value,'text/html').body.querySelectorAll('h1,h2,h3,p,li,table,img').forEach(e=>{const t=e.tagName.toLowerCase();
      if(t==='img')out.push({type:'img',src:e.src});else if(t==='table')out.push({type:'table',head:!!e.querySelector('th'),rows:[...e.rows].map(r=>[...r.cells].map(c=>c.textContent))});
      else if(!e.closest('table')&&e.textContent.trim())out.push({type:t==='h1'?'h1':t[0]==='h'?'h2':'p',text:e.textContent})});return out}
  if(ext==='pptx'){const z=await JSZip.loadAsync(f);const slides=Object.keys(z.files).filter(n=>/slides\/slide\d+\.xml$/.test(n)).sort((a,b)=>a.match(/\d+/)-b.match(/\d+/));
    for(const n of slides)[...xml(await z.file(n).async('string')).getElementsByTagName('a:p')].map(p=>p.textContent.trim()).filter(Boolean).forEach((text,i)=>out.push({type:i?'p':'h2',text}));
    for(const n of Object.keys(z.files).filter(n=>/ppt\/media\/.*\.(png|jpe?g)$/i.test(n)))out.push({type:'img',src:`data:image/${/png$/i.test(n)?'png':'jpeg'};base64,`+await z.file(n).async('base64')});return out}
  if(ext==='pdf'){pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const doc=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;
    for(let n=1;n<=Math.min(doc.numPages,20);n++){$('status').textContent='Reading page '+n;const pg=await doc.getPage(n),items=(await pg.getTextContent()).items.filter(i=>i.str.trim());
      if(!items.length){const v=pg.getViewport({scale:1.3}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;out.push({type:'img',src:c.toDataURL()});continue}
      const med=items.map(i=>i.height).sort((a,b)=>a-b)[items.length>>1];let para='';
      const flush=()=>{if(para)out.push({type:'p',text:para});para=''};
      items.forEach(i=>{if(i.height>med*1.3){flush();out.push({type:'p',text:i.str,fake:true})}else{para+=i.str+' ';if(/[.!?]$/.test(i.str))flush()}});flush()}
    return out}
  throw Error('That file type is not supported');
}
async function open(f){if(!f)return;$('status').textContent='Reading '+f.name;try{const l=await parse(f);if(!l.length)throw Error('No readable content found');load(l,f.name);$('status').textContent='Loaded '+f.name+(f.name.endsWith('.pdf')?' (first 20 pages at most)':'')}catch(e){$('status').textContent='Could not read the file: '+e.message}}
$('file').onchange=e=>open(e.target.files[0]);
$('drop').ondragover=e=>e.preventDefault();$('drop').ondrop=e=>{e.preventDefault();open(e.dataTransfer.files[0])};
$('launch').onclick=()=>load(samples[0](),'Biology notes');
document.querySelectorAll('[data-s]').forEach(x=>x.onclick=()=>load(samples[x.dataset.s](),x.textContent.slice(4)));
['tree','canvas'].forEach(id=>$(id).onclick=e=>{const n=e.target.closest('[data-i]');if(n){sel=+n.dataset.i;render()}});
['hl','dys','fix','cvd'].forEach(id=>$(id).onchange=()=>blocks.length&&render());
$('zi').onclick=()=>{zoom=Math.min(2,zoom+.1);render()};$('zo').onclick=()=>{zoom=Math.max(.6,zoom-.1);render()};
$('inspect').onclick=e=>{const a=e.target.dataset.a,b=blocks[sel];if(!a)return;
  if(a==='ai')return describe(b);
  if(a==='ok'){const v=$('alt').value.trim();if(!v){$('ai').textContent='Write a description first.';return}b.alt=v;b.ok=true}
  if(a==='tag'){b.type=blocks.some(x=>x.type==='h1')?'h2':'h1';b.fake=false}
  if(a==='dark')delete b.fg;if(a==='head')b.head=true;render()};
$('inspect').oninput=e=>{const b=blocks[sel];if(e.target.id==='alt'){b.alt=e.target.value;b.ok=false}};
$('say').onclick=()=>{const t=blocks.map(b=>(b.type[0]==='h'?'Heading level '+b.type[1]+'. ':'')+label(b)).join('. ');$('sr').textContent=t;if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}};
$('stop').onclick=()=>window.speechSynthesis?.cancel();
$('export').onclick=()=>{const doc=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><style>body{max-width:42em;margin:auto;padding:1em;font:1.15em/1.8 sans-serif;color:#111;background:#fff}img{max-width:100%}td,th{border:1px solid;padding:4px}</style><main>${blocks.map(b=>html(b,true)).join('')}</main></html>`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([doc],{type:'text/html'}));a.download='accessible.html';a.click()};
