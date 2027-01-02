/* 말씀 카드 그림 (sermon.html). 색종이에 테이프로 붙인 흰 쪽지 한 가지 모양이고 색만 고른다. 글씨는 반듯한 글꼴로 canvas에 그린다
   D 말씀, M 받는 학생과 인사, O 모양과 글씨. 같은 글이면 늘 같은 모양이 나온다. 학생 이름은 이 화면에서만 쓰고 어디에도 보내거나 남기지 않는다 */
window.SermonCard = (function () {
const W=1080,H=1350,D={date:'',title:'',ref:'',sub:'',verse:'',body:''},M={who:0,name:'',greet:'보고 싶었어',my:'',from:''};
// 부르는 말: 받침이 있으면 아, 없으면 야
const call=g=>{g=String(g||'').trim();if(!g)return'';const k=g.charCodeAt(g.length-1)-44032;return k>=0&&k<11172?g+(k%28?'아':'야'):g},hi=()=>[call(M.name),M.greet.trim()].filter(Boolean).join(', ');
// 쓰는 동안의 안내: on이면 빈 칸 자리에 이름을 흐리게 적고, at 칸의 자리를 칠한다. BOX는 칸마다 그려진 높이(눌러서 그 칸으로 갈 때)
const G={on:0,at:''},BOX={},NM={title:'말씀 제목',ref:'성경 본문',sub:'서브타이틀',verse:'말씀 구절',body:'요약'},tx=k=>D[k].trim()?D[k]:G.on?NM[k]:'',tc=(k,c)=>G.on&&!D[k].trim()?'#98A3AB':c;
function mark(c,L,b,y,s,ex){if(!G.on)return;L.forEach((x,k)=>{if(k)y+=(x.i.gap||0)*s+ex;const q=x.i.k;if(q)BOX[q]=[BOX[q]?BOX[q][0]:y,y+x.h];y+=x.h});if(!L.some(x=>x.i.k===G.at))return;const[a,z]=BOX[G.at];c.fillStyle='#FFE58A';c.beginPath();c.roundRect(b.x-22,a-8,b.w+44,z-a+16,18);c.fill();c.strokeStyle='#D99A00';c.lineWidth=5;c.stroke()}
const O={look:'letter',col:0,font:'g',size:1};
const F={g:['고딕',"'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', sans-serif",1]};
// 글씨: 흔들거나 기울이지 않는다. 자간만 조금 좁힌다
const TR=-.028,ft=(c,s,w=500)=>{c.font=`${w} ${(s*F[O.font][2]).toFixed(1)}px ${F[O.font][1]}`;c.TS=s},tw=(c,t)=>c.measureText(t).width+TR*c.TS*[...t].length;
function type(c,t,x,y,s,col,w){ft(c,s,w);c.fillStyle=col;c.textAlign='left';c.textBaseline='middle';for(const ch of t){c.fillText(ch,x,y);x+=tw(c,ch)}}
function flow(c,items,b){const s0=[1,1.13,1.26][O.size];let s=b.up?s0*1.24:s0,L,h;items=items.filter(i=>i.t);for(;;s*=.97){L=items.map(i=>{ft(c,i.s*s,i.w);const ww=b.w-(i.in||0),l0=wrap0(c,i.t,ww),li=i.long&&tw(c,l0[l0.length-1])>ww*.3?l0:wrap(c,i.t,ww),lh=i.s*s*(i.lh||1.4);return{i,li,lh,h:li.length*lh}});h=L.reduce((a,x,k)=>a+x.h+(k?(x.i.gap||0)*s:0),0);const cut=s>.55&&items.some(i=>(ft(c,i.s*s,i.w),i.t.split(/\s+/).some(q=>tw(c,q)>b.w-(i.in||0))));if((h<=(s>s0?b.h*.76:b.h)&&!cut)||s<.36)break}const ex=Math.min(b.ex||0,Math.max(0,b.h-h)/items.length);let y=b.y+(b.mid?Math.max(0,b.h-h)/2:0);mark(c,L,b,y,s,ex);L.forEach((x,k)=>{const i=x.i;if(k)y+=(i.gap||0)*s+ex;ft(c,i.s*s,i.w);const ws=x.li.map(l=>tw(c,l));if(i.pre)i.pre(c,b.x+(i.in||0),y,x,ws);x.li.forEach((l,n)=>type(c,l,b.x+(i.in||0),y+x.lh*(n+.5),i.s*s,i.c,i.w));if(i.post)i.post(c,b.x+(i.in||0),y,x,ws);y+=x.h});return y}
const INK='#20262e',kid=()=>!M.who,sign=()=>kid()?M.from:'내수동교회 고등부';
// 인사(또는 제목, 성경 본문, 서브타이틀) / 점선 / 말씀 제목, 그 밑에 성경 본문, 서브타이틀, 구절, 요약. 요약은 쓴 줄바꿈 그대로 나온다
const head=m=>kid()?[{t:hi(),s:92,w:800,c:m,lh:1.22},{t:M.my,s:42,w:600,c:INK,lh:1.42,gap:14}]:[{k:'title',t:tx('title'),s:92,w:800,c:tc('title',m),lh:1.22},{k:'ref',t:tx('ref'),s:40,w:600,c:tc('ref',m),lh:1.4,gap:10},{k:'sub',t:tx('sub'),s:46,w:700,c:tc('sub',INK),lh:1.42,gap:20}];
const word=(m,bg)=>{const o=[{t:kid()?D.title:'',s:44,w:800,c:m,lh:1.3},{t:kid()?D.ref:'',s:34,w:600,c:m,lh:1.4,gap:4},{t:kid()?D.sub:'',s:44,w:700,c:INK,lh:1.42,gap:16},{k:'verse',t:tx('verse'),s:40,w:500,c:tc('verse',INK),lh:1.5,gap:22,in:30,pre:bar(bg)}];let g=26;for(const l of tx('body').split('\n')){const t=l.trim();if(!t){g=30;continue}const k=t.match(/^[-–•·]\s*(.+)$/);o.push({k:'body',t:k?k[1]:t,s:40,w:500,c:tc('body',INK),lh:1.5,gap:g,long:1,...(k?{in:30,pre:dot(m)}:{})});g=12}return o};
// 말씀 구절 앞에 세우는 줄
const bar=k=>(c,x,y,l)=>{c.fillStyle=k;c.fillRect(x-30,y+l.lh*.14,8,l.h-l.lh*.28)};
const dot=m=>(c,x,y,l)=>{c.fillStyle=m;c.beginPath();c.arc(x-21,y+l.lh*.5,l.lh*.085,0,7);c.fill()};
function wrap(c,t,w){let a=wrap0(c,t,w);if(a.length<2)return a;const m=t.match(/^([^,\s]{1,11},) (.+)$/);if(m&&a.length===2&&tw(c,m[2])<=w)return[m[1],m[2]];const mw=Math.max(...t.split(/\s+/).map(q=>tw(c,q)));for(let k=.97;k>.5&&w*k>mw;k-=.03){const b=wrap0(c,t,w*k);if(b.length>a.length)break;a=b}return a}
function wrap0(c,t,w){const out=[];let l='';for(const a of t.split(/\s+/)){const n=l?l+' '+a:a;if(tw(c,n)<=w){l=n;continue}if(l)out.push(l);l=a;while(tw(c,l)>w){let k=l.length;while(k>1&&tw(c,l.slice(0,k))>w)k--;out.push(l.slice(0,k));l=l.slice(k)}}if(l)out.push(l);return out}
const K={
letter:{n:'쪽지',cols:[['#F7B5C4','#CB3A65'],['#A9CDE8','#1F5F98'],['#BFDDA6','#35722A'],['#FFD978','#A64B00'],['#CFC2EC','#63429F']],d(c,[bg,m]){const z=c.canvas.width/W;c.fillStyle=bg;c.fillRect(0,0,W,H);c.save();c.translate(W/2,H/2);c.rotate(.012);c.translate(-W/2,-H/2);c.shadowColor='#0003';c.shadowBlur=30*z;c.shadowOffsetY=12*z;c.fillStyle='#fff';c.fillRect(74,92,932,1166);c.shadowColor='transparent';
c.save();c.translate(540,92);c.rotate(-.03);c.globalAlpha=.55;c.fillStyle=m;c.fillRect(-130,-34,260,68);c.restore();
const y=Math.max(372,flow(c,head(m),{x:134,y:166,w:812,h:330})+44);c.strokeStyle=m;c.lineWidth=4;c.lineCap='round';c.setLineDash([.1,14]);c.beginPath();c.moveTo(136,y);c.lineTo(944,y);c.stroke();c.setLineDash([]);
flow(c,word(m,bg),{x:134,y:y+38,w:812,h:1152-y-38,up:1});ft(c,38,700);type(c,sign(),944-tw(c,sign()),1202,38,INK,700);c.restore()}}};
function paint(cv,look,col){const c=cv.getContext('2d'),o=O.look;c.setTransform(cv.width/W,0,0,cv.width/W,0,0);c.clearRect(0,0,W,H);O.look=look;for(const k in BOX)delete BOX[k];K[look].d(c,K[look].cols[col]||K[look].cols[0]);O.look=o}

/* 카드에 쓰는 글자가 들어 있는 글씨체를 먼저 받는다 */
const load=()=>{const t=[D.date,D.title,D.ref,D.sub,D.verse,D.body,hi(),M.my,M.from,...Object.values(NM),'내수동교회 고등부0123456789'].join(''),n="'Pretendard Variable'";return Promise.race([Promise.all([500,600,700,800].map(w=>document.fonts.load(w+' 40px '+n,t))),new Promise(r=>setTimeout(r,5000))]).catch(()=>{})};
return {W,H,D,M,O,G,BOX,K,F,call,hi,load,paint};
})();
