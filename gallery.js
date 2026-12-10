'use strict';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const dialog = document.querySelector('#lightbox');
const zoomImage = document.querySelector('#zoom-image');
const pad = n => String(n).padStart(2, '0');
let activeGallery = null, zoomIndex = 0, returnFocus = null;
const galleries = [...document.querySelectorAll('[data-carousel]')].map(section => {
  const track = section.querySelector('.track'), slides = [...track.querySelectorAll('.slide')];
  const thumbs = [...section.querySelectorAll('.thumb')], count = section.querySelector('.count');
  const prev = section.querySelector('[data-prev]'), next = section.querySelector('[data-next]');
  const gallery = { track, slides, at: 0, go(n) {
    const i = Math.max(0, Math.min(slides.length - 1, n));
    update(i);
    track.scrollTo({left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: reduce.matches ? 'instant' : 'smooth'});
  }};
  let frame = 0, target = null, timer = null;
  function update(i) {
    gallery.at = i;
    track.style.setProperty('--active-ratio', slides[i].style.getPropertyValue('--frame-ratio'));
    count.textContent = pad(i + 1) + ' / ' + pad(slides.length);
    thumbs.forEach((b,j) => { if(i===j) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); });
    prev.disabled = i === 0;
    next.disabled = i === slides.length - 1;
  }
  function navigate(i) {
    gallery.go(i);
    target = gallery.at;
    clearTimeout(timer);
    timer = setTimeout(() => { target = null; readScroll(); },550);
  }
  function readScroll() {
    const first = slides[0].offsetLeft;
    const i = slides.reduce((best,s,k) => Math.abs(s.offsetLeft-first-track.scrollLeft) < Math.abs(slides[best].offsetLeft-first-track.scrollLeft) ? k : best, 0);
    if(target === null || i === target) update(i);
  }
  track.addEventListener('scroll', () => { if(!frame) frame=requestAnimationFrame(() => {frame=0;readScroll();}); }, {passive:true});
  track.addEventListener('pointerdown', () => { clearTimeout(timer); target=null; }, {passive:true});
  track.addEventListener('keydown', e => {
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
    e.preventDefault(); navigate(e.key==='Home'?0:e.key==='End'?slides.length-1:gallery.at+(e.key==='ArrowRight'?1:-1));
  });
  prev.addEventListener('click',()=>navigate(gallery.at-1));
  next.addEventListener('click',()=>navigate(gallery.at+1));
  thumbs.forEach((b,i)=>b.addEventListener('click',()=>navigate(i)));
  slides.forEach((slide,i)=>slide.querySelector('a').addEventListener('click',e=>{
    if(!dialog?.showModal || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); activeGallery=gallery;returnFocus=e.currentTarget;setZoom(i);dialog.showModal();
  }));
  return gallery;
});
function setZoom(i) {
  if(!activeGallery) return;
  const {slides}=activeGallery;
  zoomIndex=(i+slides.length)%slides.length;
  const a=slides[zoomIndex].querySelector('a'), im=a.querySelector('img');
  zoomImage.src=a.href; zoomImage.alt=im.alt;
  document.querySelector('#zoom-caption').textContent=im.alt;
  document.querySelector('#zoom-count').textContent=pad(zoomIndex+1)+' / '+pad(slides.length);
}
document.querySelector('#close-zoom').addEventListener('click',()=>dialog.close());
document.querySelector('#zoom-prev').addEventListener('click',()=>setZoom(zoomIndex-1));
document.querySelector('#zoom-next').addEventListener('click',()=>setZoom(zoomIndex+1));
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setZoom(zoomIndex+(e.key==='ArrowRight'?1:-1));}});
dialog.addEventListener('close',()=>{returnFocus?.focus({preventScroll:true});});
const form=document.querySelector('.brief'), scope=document.querySelector('#scope');
const draftChat=form.querySelector('[data-chat]'), draftMail=form.querySelector('[data-mail]');
const baseChat=draftChat.href, baseMail=draftMail.href;
const result=form.querySelector('.brief-result'), message=document.querySelector('#message'), status=form.querySelector('[data-status]');
document.querySelectorAll('[data-pick]').forEach(a=>a.addEventListener('click',()=>{scope.value=a.dataset.pick;}));
form.addEventListener('submit',e=>{
  e.preventDefault();
  const fd=new FormData(form), lines=['Здравствуйте, Юлия! Хочу обсудить 3D-визуализацию.'];
  for(const [key,label] of [['scope','Тип проекта'],['details','Задача'],['deadline','Желаемый срок']]){
    const v=String(fd.get(key)||'').trim();if(v)lines.push(label+': '+v);
  }
  lines.push('Подскажите, пожалуйста, какие материалы нужны для расчёта стоимости и сроков?');
  message.value=lines.join('\n');
  const draft=new URL(baseChat);draft.searchParams.set('text',message.value);draftChat.href=draft.href;
  draftMail.href=baseMail+'?subject='+encodeURIComponent('Запрос на 3D-визуализацию')+'&body='+encodeURIComponent(message.value);
  result.hidden=false;status.textContent='';message.focus();
});
form.querySelector('[data-copy]').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(message.value);status.textContent='Текст скопирован.';}
  catch{message.focus();message.select();status.textContent='Текст выделен. Скопируйте его с клавиатуры или через меню.';}
});
