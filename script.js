
(() => {
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
  const menu=$('#menu'), links=$('#navlinks');
  menu?.addEventListener('click',()=>{const open=links.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
  links?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{links.classList.remove('open');menu?.setAttribute('aria-expanded','false');}));
  $('#year').textContent=new Date().getFullYear();

  // Scroll reveals, progress and active section navigation.
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('show');revealObserver.unobserve(e.target);}}),{threshold:.12});
  $$('.reveal').forEach(el=>revealObserver.observe(el));
  const heroArt=$('.hero-art');
  if(heroArt){const artObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){heroArt.classList.add('in-view');artObserver.unobserve(heroArt);}}),{threshold:.28});artObserver.observe(heroArt);}
  const sections=$$('main section[id]'), navAnchors=$$('#navlinks a');
  const sectionObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){navAnchors.forEach(a=>a.classList.toggle('current',a.getAttribute('href')==='#'+e.target.id));}}),{rootMargin:'-35% 0px -55% 0px'});
  sections.forEach(s=>sectionObserver.observe(s));
  const progress=$('#scrollProgress'),backTop=$('#backTop');
  const onScroll=()=>{const max=document.documentElement.scrollHeight-innerHeight;progress.style.width=(max>0?scrollY/max*100:0)+'%';backTop.classList.toggle('visible',scrollY>500);};
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  backTop.addEventListener('click',()=>scrollTo({top:0,behavior:reduced?'auto':'smooth'}));

  // Search, category filters and sorting for the project explorer.
  const grid=$('#projectGrid'), search=$('#projectSearch'), sort=$('#projectSort'), count=$('#projectCount');
  const filters=$$('.filter'), original=[...$$('.project',grid)];
  let activeCategory='all', activeQuery='';
  const normalize=s=>(s||'').toLowerCase().normalize('NFKD');
  function renderProjects(){
    const q=normalize(activeQuery);let visible=0;
    original.forEach(card=>{const categoryOK=activeCategory==='all'||card.dataset.category===activeCategory;const textOK=!q||normalize(card.innerText).includes(q);const show=categoryOK&&textOK;card.hidden=!show;if(show)visible++;});
    const ordered=[...original];if(sort.value==='az')ordered.sort((a,b)=>$('h3',a).innerText.localeCompare($('h3',b).innerText));if(sort.value==='za')ordered.sort((a,b)=>$('h3',b).innerText.localeCompare($('h3',a).innerText));ordered.forEach(card=>grid.appendChild(card));
    count.textContent=`Showing ${visible} of ${original.length} projects`;
    filters.forEach(b=>b.classList.toggle('active',b.dataset.filter===activeCategory));
  }
  filters.forEach(button=>button.addEventListener('click',()=>{activeCategory=button.dataset.filter;renderProjects();}));
  search.addEventListener('input',()=>{activeQuery=search.value.trim();renderProjects();});sort.addEventListener('change',renderProjects);
  $('#clearProjectFilters').addEventListener('click',()=>{activeCategory='all';activeQuery='';search.value='';sort.value='featured';renderProjects();});

  // Accessible project detail modal with previous/next navigation.
  const modal=$('#projectModal'), modalTitle=$('#modalTitle'), modalDesc=$('#modalDescription'), modalTags=$('#modalTags'), modalCategory=$('#modalCategory'), modalIndex=$('#modalIndex');
  let currentIndex=0,lastFocus=null;
  const categoryNames={embedded:'EMBEDDED SYSTEMS & IoT',rf:'RF & ANTENNA DESIGN',electronics:'ELECTRONICS & VLSI',software:'SOFTWARE & PRODUCT DEVELOPMENT'};
  function showProject(index){currentIndex=(index+original.length)%original.length;const card=original[currentIndex];modalTitle.textContent=$('h3',card).innerText;modalDesc.textContent=$('p',card).innerText;modalCategory.textContent=categoryNames[card.dataset.category]||'ENGINEERING PROJECT';modalTags.replaceChildren(...$$('.tag',card).map(tag=>{const el=document.createElement('span');el.className='tag';el.textContent=tag.textContent;return el;}));modalIndex.textContent=`PROJECT ${String(currentIndex+1).padStart(2,'0')} / ${original.length}`;$('#modalPrev').disabled=currentIndex===0;$('#modalNext').disabled=currentIndex===original.length-1;}
  function openModal(card){lastFocus=document.activeElement;showProject(original.indexOf(card));modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('modal-open');$('#modalClose').focus();}
  function closeModal(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');document.body.classList.remove('modal-open');lastFocus?.focus();}
  $$('.project-open',grid).forEach(button=>button.addEventListener('click',()=>openModal(button.closest('.project'))));
  $('#modalClose').addEventListener('click',closeModal);$$('[data-close-modal]').forEach(el=>el.addEventListener('click',closeModal));
  $('#modalPrev').addEventListener('click',()=>showProject(Math.max(0,currentIndex-1)));$('#modalNext').addEventListener('click',()=>showProject(Math.min(original.length-1,currentIndex+1)));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))closeModal();if(modal.classList.contains('open')&&e.key==='ArrowRight')showProject(Math.min(original.length-1,currentIndex+1));if(modal.classList.contains('open')&&e.key==='ArrowLeft')showProject(Math.max(0,currentIndex-1));});
  renderProjects();
})();

/* Premium interaction layer: pointer spotlight, card tilt, keyboard shortcuts and accessible modal focus. */
(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cards = [...document.querySelectorAll('.project')];
  const toast = document.getElementById('interactionToast');
  let toastTimer;
  const announce = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
  };

  // Pointer-following ambient light inside cards (no layout or paint-heavy animation).
  if (finePointer && !reduced) {
    cards.forEach(card => {
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--pointer-x', `${event.clientX - rect.left}px`);
        card.style.setProperty('--pointer-y', `${event.clientY - rect.top}px`);
        const x = (event.clientX - rect.left) / rect.width - .5;
        const y = (event.clientY - rect.top) / rect.height - .5;
        card.style.setProperty('--tilt-x', `${(-y * 2.2).toFixed(2)}deg`);
        card.style.setProperty('--tilt-y', `${(x * 2.8).toFixed(2)}deg`);
      }, { passive: true });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      }, { passive: true });
    });
  }

  // Stagger cards and skill tiles as they enter the viewport.
  if (!reduced && 'IntersectionObserver' in window) {
    const groups = [
      ...document.querySelectorAll('.project'),
      ...document.querySelectorAll('.skill'),
      ...document.querySelectorAll('.fact')
    ];
    const staggerObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const siblings = [...entry.target.parentElement.children];
        entry.target.style.setProperty('--stagger-delay', `${Math.min(siblings.indexOf(entry.target) * 75, 450)}ms`);
        entry.target.classList.add('entered');
        staggerObserver.unobserve(entry.target);
      });
    }, { threshold: .12 });
    groups.forEach(item => staggerObserver.observe(item));
  }

  // Keyboard shortcut: Ctrl/Cmd + K focuses project search.
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      const search = document.getElementById('projectSearch');
      if (search) {
        event.preventDefault();
        document.getElementById('projects')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
        setTimeout(() => search.focus(), reduced ? 0 : 350);
        announce('Project search ready');
      }
    }
  });

  // Keep keyboard focus inside the project dialog while it is open.
  const modal = document.getElementById('projectModal');
  modal?.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || !modal.classList.contains('open')) return;
    const focusables = [...modal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])')];
    if (!focusables.length) return;
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });

  // Add a one-click email copy affordance without changing the visible contact layout.
  const emailLink = document.querySelector('.contactlinks a[href^="mailto:"]');
  if (emailLink && navigator.clipboard) {
    emailLink.addEventListener('click', async event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      try {
        await navigator.clipboard.writeText(emailLink.href.replace(/^mailto:/, '').split('?')[0]);
        announce('Email address copied');
      } catch (_) { /* Mailto remains available when clipboard access is blocked. */ }
    });
  }

  // Close mobile navigation with Escape and reflect its state for assistive technology.
  const menu = document.getElementById('menu');
  const nav = document.getElementById('navlinks');
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav?.classList.contains('open')) {
      nav.classList.remove('open');
      menu?.setAttribute('aria-expanded', 'false');
      menu?.focus();
    }
  });
})();

