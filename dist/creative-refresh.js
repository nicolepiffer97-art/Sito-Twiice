/* A restrained entrance on actual visibility, with motion preferences respected. */
(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window)||!Element.prototype.animate)return;
 const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){
     if(!entry.isIntersecting)continue;
     entry.target.animate([{translate:'0 14px',opacity:.8},{translate:'0 0',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.7,.25,1)'});
     observer.unobserve(entry.target);
   }
 },{threshold:.16});
 document.querySelectorAll('.universe-door,.featured-heading,.people-card').forEach(el=>observer.observe(el));
})();
