import { Injectable } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

@Injectable({
  providedIn: 'root'
})
export class GsapMotionService {
  private kitBooted = false;

  private isReducedMotion(): boolean {
    return typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  bootKit(): void {
    if (this.kitBooted || typeof document === 'undefined') return;
    this.kitBooted = true;
    const scripts = [
      'assets/system.js',
      'assets/motion/motion.js',
      'assets/layout/layout.js'
    ];
    const loadNext = (index: number) => {
      if (index >= scripts.length) {
        setTimeout(() => ScrollTrigger.refresh(), 120);
        return;
      }
      const s = document.createElement('script');
      s.type = 'module';
      s.src = scripts[index];
      s.onload = () => loadNext(index + 1);
      document.body.appendChild(s);
    };
    loadNext(0);
  }

  private bindMobileNav(root: HTMLElement): () => void {
    const nav = root.querySelector<HTMLElement>('header.nav');
    const toggle = nav?.querySelector<HTMLButtonElement>('.nav__toggle');
    if (!nav || !toggle || toggle.dataset['bound']) return () => {};
    // system.js binds the initial header; bind any route-swapped header that system.js didn't touch
    const setOpen = (open: boolean) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('nav-locked', open);
    };
    const onToggle = () => {
      // Avoid double-toggling if system.js already handled this header
      if (nav.dataset['sysNav']) return;
      setOpen(!nav.classList.contains('is-open'));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    };
    const onLinkClick = (e: Event) => {
      if (nav.classList.contains('is-open') && (e.target as HTMLElement).closest('a[href]')) {
        setOpen(false);
      }
    };
    toggle.dataset['bound'] = '1';
    toggle.addEventListener('click', onToggle);
    nav.addEventListener('click', onLinkClick);
    document.addEventListener('keydown', onKey);
    return () => {
      toggle.removeEventListener('click', onToggle);
      nav.removeEventListener('click', onLinkClick);
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('nav-locked');
    };
  }

  animateHome(root: HTMLElement): () => void {
    const unbindNav = this.bindMobileNav(root);
    let resizeObserver: ResizeObserver | undefined;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 80);
    };

    const ctx = gsap.context(() => {
      // Subtle scroll-progress bar along the header bottom
      const progressBar = root.querySelector<HTMLElement>('.nav__progress');
      if (progressBar) {
        gsap.set(progressBar, { scaleX: 0, transformOrigin: 'left center' });
        gsap.to(progressBar, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: root.querySelector('main') || document.body,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.15
          }
        });
      }

      // Active nav link indicator as the visitor scrolls between sections
      const sectionIds = ['experience', 'maps', 'community', 'contact'];
      const navLinks = new Map<string, HTMLAnchorElement>();
      sectionIds.forEach(id => {
        const link = root.querySelector<HTMLAnchorElement>(`.nav__links a[href="#${id}"]`);
        if (link) navLinks.set(id, link);
      });
      const setActive = (activeId: string | null) => {
        navLinks.forEach((link, id) => {
          if (id === activeId) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      };
      sectionIds.forEach(id => {
        const sec = root.querySelector<HTMLElement>(`#${id}`);
        if (!sec) return;
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 45%',
          end: 'bottom 45%',
          onEnter: () => setActive(id),
          onEnterBack: () => setActive(id),
          onLeaveBack: () => {
            if (id === 'experience') setActive(null);
          }
        });
      });

      if (this.isReducedMotion()) return;

      // 1. Hero entrance choreography
      const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      heroTl
        .from('.hero h1', {
          y: 36,
          opacity: 0,
          duration: 0.85,
          clearProps: 'transform,opacity'
        })
        .from('.hero__lead', {
          y: 22,
          opacity: 0,
          duration: 0.72,
          clearProps: 'transform,opacity'
        }, '-=0.58')
        .from('.hero .btn-row > *', {
          y: 16,
          opacity: 0,
          duration: 0.58,
          stagger: 0.08,
          clearProps: 'transform,opacity'
        }, '-=0.48')
        .from('.hero__projects', {
          y: 14,
          opacity: 0,
          duration: 0.6,
          clearProps: 'transform,opacity'
        }, '-=0.42')
        .from('.hero__facts > div', {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }, '-=0.38');

      // 2. Experience section
      gsap.from('#experience .section-head > *', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#experience', start: 'top 80%', once: true }
      });

      gsap.from('#experience .rows li', {
        y: 22,
        opacity: 0,
        duration: 0.62,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#experience .rows', start: 'top 84%', once: true }
      });

      gsap.from('#experience .exp__block, #experience .exp__actions', {
        y: 22,
        opacity: 0,
        duration: 0.65,
        stagger: 0.11,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#experience .exp__bio', start: 'top 84%', once: true }
      });

      // 3. Home projects (#maps) heading (photo-chapters handles its own sticky wipe)
      gsap.from('#maps .mo-ph__head > *', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#maps', start: 'top 80%', once: true }
      });

      // 4. Community resources 2x2 showcase
      gsap.from('#community .section-head > *', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#community', start: 'top 80%', once: true }
      });

      gsap.from('#community .pub', {
        y: 28,
        scale: 0.985,
        opacity: 0,
        duration: 0.68,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#community .pub__grid', start: 'top 84%', once: true }
      });

      // 5. Closing CTA & footer columns
      gsap.from('#contact .closing__cta .section-head > *, #contact .close__actions', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        stagger: 0.09,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#contact', start: 'top 84%', once: true }
      });

      gsap.from('#contact .closing__links .grid > *', {
        y: 18,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '#contact .closing__links', start: 'top 90%', once: true }
      });
    }, root);

    // Refresh ScrollTrigger whenever photo-chapters or web fonts change document height
    const mainEl = root.querySelector('main');
    if (mainEl && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleRefresh);
      resizeObserver.observe(mainEl);
    }
    if (document.fonts?.ready) {
      document.fonts.ready.then(scheduleRefresh);
    }

    return () => {
      clearTimeout(refreshTimer);
      resizeObserver?.disconnect();
      unbindNav();
      ctx.revert();
    };
  }

  animateSubpage(root: HTMLElement): () => void {
    const unbindNav = this.bindMobileNav(root);
    const ctx = gsap.context(() => {
      if (this.isReducedMotion()) return;

      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } });
      tl.from('.section-head h1', { y: 30, opacity: 0, duration: 0.75, clearProps: 'transform,opacity' })
        .from('.section-head .t-lead', { y: 18, opacity: 0, duration: 0.65, clearProps: 'transform,opacity' }, '-=0.5')
        .from('.btn-row > *', { y: 14, opacity: 0, duration: 0.52, stagger: 0.08, clearProps: 'transform,opacity' }, '-=0.42')
        .from('.subpage__reveal', { y: 24, opacity: 0, duration: 0.65, stagger: 0.09, ease: 'power3.out', clearProps: 'transform,opacity' }, '-=0.35');
    }, root);

    return () => {
      unbindNav();
      ctx.revert();
    };
  }
}
