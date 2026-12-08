// 중형 하위 쪽 공통 (시안 mockup/medium/sub.js에서 옮김): 휴대폰 서랍 · 연혁 탭 · 공통 모션
// 휴대폰 메뉴 (홈과 같음)
const btn=document.querySelector('.hd__menu'), drawer=document.getElementById('drawer');
drawer.innerHTML=document.querySelector('.gnb > ul').outerHTML+'<p class="drawer__util">'+document.querySelector('.hd__util').innerHTML+'</p>';
drawer.querySelectorAll(':scope > ul > li > a').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();a.parentElement.classList.toggle('is-open');}));
btn.addEventListener('click',()=>{const on=drawer.hidden;drawer.hidden=!on;btn.setAttribute('aria-expanded',on);btn.classList.toggle('is-open',on);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden){drawer.hidden=true;btn.setAttribute('aria-expanded',false);btn.classList.remove('is-open');btn.focus();}});
// 하위 쪽은 칸마다 주소가 따로라(PRD D-29) 시안의 #이름 쪽 바꾸기는 쓰지 않는다. 지금 칸 표시는 서버가 aria-current로 붙인다
// 연혁 10년 탭
const tabs=[...document.querySelectorAll('.decades button')]; // 없으면 빈 목록
tabs.forEach(b=>b.addEventListener('click',()=>{tabs.forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('.years').forEach(o=>o.hidden=o.dataset.dec!==b.dataset.dec);}));
document.querySelectorAll('.subtabs ul').forEach(ul=>{const a=ul.querySelector('[aria-current]'); if(a) ul.scrollLeft=a.offsetLeft-(ul.clientWidth-a.offsetWidth)/2;});

// ===== 중형 공통 모션 (보고서 42) — 동작 줄이기를 켜면 모두 건너뜀 =====
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// (1) 표어 띠: 줄마다 가림막 안에서 올라옴 (CodePen bosworthco 설명대로 직접 작성)
document.querySelectorAll('.motto__word, .motto__ref').forEach((p, i) => { p.innerHTML = `<span class="ln"><span style="--d:${.15 + i * .12}s">${p.innerHTML}</span></span>`; });
// (2) 왼쪽 메뉴: 지금 쪽 표시가 누른 메뉴로 미끄러짐, 마우스를 올리면 따라감 (CodePen o3owo 설명대로 직접 작성)
document.querySelectorAll('.lnb ul').forEach(ul => {
  const ind = document.createElement('i'); ind.className = 'lnb__ind'; ind.setAttribute('aria-hidden', 'true'); ul.prepend(ind);
  const to = (a, stretch) => {
    if (!a) return; const li = a.parentElement, y = li.offsetTop, h = li.offsetHeight, old = parseFloat(ind.style.getPropertyValue('--y')) || y;
    ind.style.setProperty('--y', y + 'px'); ind.style.setProperty('--h', h + 'px');
    if (stretch && !still && old !== y) ind.animate([{ transform: `translateY(${Math.min(old, y)}px)`, height: `${Math.abs(old - y) + h}px` }, { transform: `translateY(${y}px)`, height: `${h}px` }], { duration: 380, easing: 'cubic-bezier(.3,.7,.2,1)' });
  };
  const cur = () => ul.querySelector('a[aria-current]');
  to(cur()); requestAnimationFrame(() => ul.classList.add('is-ready'));
  ul.querySelectorAll('a').forEach(a => a.addEventListener('mouseenter', () => to(a, true)));
  ul.addEventListener('mouseleave', () => to(cur(), true));
  addEventListener('hashchange', () => to(cur(), true));
});
// (3) 목록 · 카드: 화면에 들어올 때 하나씩 차례로 올라옴 (CodePen mzorn 설명대로 직접 작성)
if (!still && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  const RV = '[data-rv] > *, .nlead, .people > li, .years > li, .pillars > li, .sm > li, .bulletins > li, .wtable > *, .career, .md, .yrs > li, .hf, .vt, .mp, .sg .people > li, .pt__lead, .bk, .ms__row, .ng__rows > li, .box2 > div, .pah, .ptab > .pr, .scp, .stb, .trb';
  const arm = root => root.querySelectorAll(RV).forEach(el => { if (el.closest('[hidden]') || el.classList.contains('rv')) return; const sib = [...el.parentElement.children].filter(x => x.matches(RV)); el.style.setProperty('--i', Math.min(sib.indexOf(el) % 6, 5)); el.classList.add('rv'); io.observe(el); });
  arm(document); addEventListener('hashchange', () => setTimeout(() => arm(document), 0));
  document.querySelectorAll('.decades button').forEach(b => b.addEventListener('click', () => setTimeout(() => arm(document), 0)));
}
