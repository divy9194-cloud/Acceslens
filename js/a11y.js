// Contrast (WCAG 2.x relative luminance). Colors are #rrggbb.
const lum=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
const ratio=(a,b)=>{const[x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return(x+.05)/(y+.05)};

function issue(b){
  if(b.fg&&ratio(b.fg,'#ffffff')<4.5)return'Contrast '+ratio(b.fg,'#ffffff').toFixed(2)+':1 (needs 4.5:1)';
  if((b.type==='img'||b.type==='formula')&&!b.ok)return'Alt text not approved';
  if(b.fake)return'Looks like a heading but is not tagged';
  if(b.type==='table'&&!b.head)return'Table has no header row';
  return'';
}
function score(blocks){
  let s=100;if(blocks.some(b=>b.fg&&ratio(b.fg,'#ffffff')<4.5))s-=25;
  if(!blocks.some(b=>b.type==='h1'))s-=15;
  blocks.forEach(b=>{if((b.type==='img'||b.type==='formula')&&!b.ok)s-=12;if(b.fake)s-=10;if(b.type==='table'&&!b.head)s-=10});
  return Math.max(0,s);
}

if(typeof module!=='undefined')module.exports={lum,ratio,issue,score};
