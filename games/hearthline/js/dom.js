/* A very small way to keep the page in step with the game: write the panel as text, change only what differs.
   Buttons under a finger survive, bars can glide, and scrolling stays where it was. */
const tpl=document.createElement('template');
export const $=(q,r=document)=>r.querySelector(q);
export function morph(el,html){if(el._h===html)return false;el._h=html;tpl.innerHTML=html;kids(el,tpl.content);return true}
const key=n=>n.nodeType===1?n.getAttribute('data-k')||n.id||'':'',same=(a,b)=>a.nodeType===b.nodeType&&a.nodeName===b.nodeName&&key(a)===key(b);
function kids(a,b){
  let x=a.firstChild,y=b.firstChild;
  while(y){
    const next=y.nextSibling;
    if(!x)a.appendChild(y);
    else if(same(x,y)){sync(x,y);x=x.nextSibling}
    else{const k=key(y);let hit=null;if(k)for(let q=x.nextSibling;q;q=q.nextSibling)if(same(q,y)){hit=q;break}
      if(hit){while(x!==hit){const r=x;x=x.nextSibling;r.remove()}sync(hit,y);x=hit.nextSibling}else a.insertBefore(y,x)}
    y=next;
  }
  while(x){const n=x.nextSibling;x.remove();x=n}
}
function sync(a,b){
  if(a.nodeType!==1){if(a.data!==b.data)a.data=b.data;return}
  if(a.isEqualNode(b))return;
  for(const t of [...a.attributes])if(!b.hasAttribute(t.name))a.removeAttribute(t.name);
  for(const t of b.attributes)if(a.getAttribute(t.name)!==t.value)a.setAttribute(t.name,t.value);
  kids(a,b);
}
