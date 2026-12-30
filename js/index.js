// Homepage only. Native anchors and readable content work without JavaScript.
(() => {
    const nav = document.getElementById('nav');
    const button = document.getElementById('menuBtn');
    const menu = document.getElementById('mobileMenu');
    const language = document.getElementById('home-language');
    const backTop = document.getElementById('home-back-top');
    const goo = document.getElementById('home-goo');
    const gooToggle = document.getElementById('home-goo-toggle');
    const gooLinks = document.getElementById('home-goo-links');
    const gooLanguage = document.getElementById('home-goo-language');
    const mobile = window.matchMedia('(max-width: 900px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const ar = () => document.documentElement.lang === 'ar';
    const navLinks = [...document.querySelectorAll('#nav .za-nav-link, #mobileMenu .za-nav-link, #home-goo-links a')];
    const sections = [...document.querySelectorAll('main section[id]')];
    const stage = document.querySelector('.home-hero-stage');
    const counterGroups = [...document.querySelectorAll('[data-story-count]')].map(el => ({
        trigger: el,
        counters: [{el, target:Number(el.dataset.storyCount), format:value=>String(Math.floor(value)).padStart(2,'0')}]
    }));
    const metrics = [...document.querySelectorAll('[data-story-target]')].map(el=>{
        const decimals = Number(el.dataset.storyDecimals||0);
        const format = new Intl.NumberFormat('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals});
        return {el, target:Number(el.dataset.storyTarget), format:value=>format.format(value)};
    });
    if (metrics.length) counterGroups.push({trigger:document.querySelector('.home-story-kpis'), counters:metrics});
    const process = document.querySelector('.home-process-list');
    const steps = [...process.children];
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

    // Pointer depth only changes decorative media; text, links and scrolling stay stable.
    const resetPointer = () => { stage.style.setProperty('--mx','0px'); stage.style.setProperty('--my','0px'); };
    stage.addEventListener('pointermove', event => {
        if (!fine.matches || reduce.matches) return;
        const rect = stage.getBoundingClientRect();
        stage.style.setProperty('--mx', ((event.clientX - rect.left) / rect.width - .5) * 16 + 'px');
        stage.style.setProperty('--my', ((event.clientY - rect.top) / rect.height - .5) * 16 + 'px');
    }, {passive:true});
    stage.addEventListener('pointerleave', resetPointer);
    reduce.addEventListener('change', resetPointer);
    fine.addEventListener('change', resetPointer);

    const localize = () => {
        language.textContent = ar() ? 'English' : 'العربية';
        gooLanguage.textContent = language.textContent;
        gooLanguage.setAttribute('aria-label', ar() ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic');
        gooLinks.setAttribute('aria-label', ar() ? 'التنقل السريع' : 'Quick navigation');
        document.getElementById('services').setAttribute('aria-label', ar() ? 'خبراتنا' : 'Our expertise');
        const gooOpen = gooToggle.getAttribute('aria-expanded') === 'true';
        gooToggle.setAttribute('aria-label', ar() ? (gooOpen ? 'إغلاق التنقل' : 'فتح التنقل') : (gooOpen ? 'Close navigation' : 'Open navigation'));
        backTop.setAttribute('aria-label', ar() ? 'العودة إلى أعلى الصفحة' : 'Back to top');
        language.setAttribute('aria-label', ar() ? 'التبديل إلى الإنجليزية' : 'Switch to Arabic');
        button.setAttribute('aria-label', ar() ? (menu.classList.contains('open') ? 'إغلاق القائمة' : 'فتح القائمة') : (menu.classList.contains('open') ? 'Close menu' : 'Open menu'));
        nav.setAttribute('aria-label', ar() ? 'التنقل الرئيسي' : 'Main navigation');
        document.querySelector('.home-footer-links').setAttribute('aria-label', ar() ? 'روابط التذييل' : 'Footer navigation');
        document.querySelectorAll('[data-home-en][data-home-ar]').forEach(el => {
            el.textContent = ar() ? el.dataset.homeAr : el.dataset.homeEn;
        });
    };
    const closeMenu = (returnFocus = false) => {
        if (!menu.classList.contains('open')) return;
        menu.classList.remove('open');
        menu.inert = true;
        button.setAttribute('aria-expanded','false');
        localize();
        if (returnFocus) button.focus({preventScroll:true});
    };
    button.addEventListener('click', () => {
        if (menu.classList.contains('open')) { closeMenu(true); return; }
        menu.inert = false;
        menu.classList.add('open');
        button.setAttribute('aria-expanded','true');
        localize();
    });
    language.addEventListener('click', () => { setLanguage(ar() ? 'en' : 'ar'); });
    const setGoo = (open, returnFocus = false) => {
        goo.classList.toggle('is-open', open);
        gooLinks.inert = !open;
        gooToggle.setAttribute('aria-expanded', String(open));
        localize();
        if (returnFocus) gooToggle.focus({preventScroll:true});
    };
    gooToggle.addEventListener('click', () => setGoo(gooToggle.getAttribute('aria-expanded') !== 'true'));
    gooLanguage.addEventListener('click', () => setLanguage(ar() ? 'en' : 'ar'));
    gooLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
        setGoo(false);
        const target = link.getAttribute('href')?.startsWith('#') && link.hash ? document.getElementById(link.hash.slice(1)) : null;
        if (target) { target.tabIndex = -1; target.focus({preventScroll:true}); }
    }));
    goo.addEventListener('focusout', event => {
        if (event.relatedTarget && !goo.contains(event.relatedTarget)) setGoo(false);
    });
    new MutationObserver(localize).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
    document.addEventListener('keydown', event => { if (event.key === 'Escape') { if (goo.classList.contains('is-open')) setGoo(false, true); else closeMenu(true); } });
    document.addEventListener('pointerdown', event => {
        if (!goo.contains(event.target)) setGoo(false);
        if (!nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
    });
    mobile.addEventListener('change', () => closeMenu());
    menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
        closeMenu();
        const target = link.getAttribute('href')?.startsWith('#') && link.hash ? document.getElementById(link.hash.slice(1)) : null;
        if (target) { target.tabIndex = -1; target.focus({preventScroll:true}); }
    }));
    backTop.addEventListener('click', () => {
        document.getElementById('home').focus({preventScroll:true});
        window.scrollTo({top:0, behavior:reduce.matches ? 'instant' : 'smooth'});
    });
    // One intro per counter group, triggered once by visibility and driven only by time.
    // Keep the final HTML values for no-JS and reduced-motion visitors.
    const renderCounters = (group, progress) => {
        const eased = 1-Math.pow(1-progress,3);
        for (const {el,target,format} of group.counters) el.textContent = format(progress === 1 ? target : target*eased);
    };
    const finishCounters = group => {
        group.started = true;
        group.done = true;
        renderCounters(group,1);
    };
    const startCounters = group => {
        if (group.started) return;
        group.started = true;
        if (reduce.matches) { finishCounters(group); return; }
        const start = performance.now();
        const tick = now => {
            if (group.done) return;
            const progress = Math.min(1,Math.max(0,(now-start)/1200));
            if (reduce.matches || progress === 1) { finishCounters(group); return; }
            renderCounters(group,progress);
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    let counterObserver;
    if (reduce.matches) counterGroups.forEach(finishCounters);
    else {
        counterGroups.forEach(group=>renderCounters(group,0));
        if ('IntersectionObserver' in window) {
            const groupsByTrigger = new Map(counterGroups.map(group=>[group.trigger,group]));
            counterObserver = new IntersectionObserver(entries => {
                for (const entry of entries) if (entry.isIntersecting) {
                    counterObserver.unobserve(entry.target);
                    startCounters(groupsByTrigger.get(entry.target));
                }
            },{threshold:0});
            counterGroups.forEach(group=>counterObserver.observe(group.trigger));
        } else counterGroups.forEach(startCounters);
    }
    reduce.addEventListener('change', () => {
        if (!reduce.matches) return;
        counterObserver?.disconnect();
        counterGroups.forEach(finishCounters);
    });

    // Section awareness is updated once per animation frame; native scrolling is unchanged.
    let frame = false;
    const update = () => {
        frame = false;
        const compact = goo.classList.contains('is-visible') ? window.scrollY > 24 : window.scrollY > 72;
        if (compact !== goo.classList.contains('is-visible')) {
            const focusInHeader = nav.contains(document.activeElement) || menu.contains(document.activeElement);
            const focusInGoo = goo.contains(document.activeElement);
            closeMenu();
            setGoo(false);
            goo.classList.toggle('is-visible', compact);
            nav.classList.toggle('home-nav-away', compact);
            nav.inert = compact;
            goo.inert = !compact;
            if (compact && focusInHeader) gooToggle.focus({preventScroll:true});
            if (!compact && focusInGoo) language.focus({preventScroll:true});
        }
        backTop.hidden = window.scrollY < Math.max(320, window.innerHeight * 0.5);
        const current = sections.filter(section => section.getBoundingClientRect().top <= nav.offsetHeight + 42).at(-1);
        const heroRect = sections[0].getBoundingClientRect();
        const fade = Math.min(1, Math.max(0, -heroRect.top / Math.max(1, heroRect.height)));
        stage.style.setProperty('--departure', reduce.matches ? '0px' : (fade * 42) + 'px');
        stage.style.setProperty('--departure-o', '1');
        const processRect = process.getBoundingClientRect();
        const progress = reduce.matches ? 1 : Math.min(1, Math.max(0,(window.innerHeight * .8 - processRect.top) / Math.max(140, processRect.height)));
        process.style.setProperty('--process', progress);
        steps.forEach((step,index) => step.classList.toggle('is-current', progress >= index / Math.max(1,steps.length-1)));
        for (const link of navLinks) {
            const active = link.hash === '#' + (current?.id || 'home');
            link.classList.toggle('active',active);
            if (active) link.setAttribute('aria-current','location');
            else link.removeAttribute('aria-current');
        }
    };
    const schedule = () => { if (!frame) { frame = true; requestAnimationFrame(update); } };
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule,{passive:true});
    reduce.addEventListener('change',schedule);
    // A reveal triggers only when the element reaches the viewport. It never gates readability.
    if ('IntersectionObserver' in window && !reduce.matches) {
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        },{threshold:.16,rootMargin:'0px 0px -8% 0px'});
        document.querySelectorAll('.za-reveal').forEach(el => observer.observe(el));
    }
    goo.hidden = false;
    document.body.classList.add('home-ready');
    localize();
    update();
})();

