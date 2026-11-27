import { Injectable } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

@Injectable({
  providedIn: 'root'
})
export class GsapMotionService {
  private kitBooted = false;
  // system.js binds the menu of the first header it finds; later route headers are ours to bind
  private systemOwnsNextHeader = false;

  private isReducedMotion(): boolean {
    return typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  bootKit(): void {
    if (this.kitBooted || typeof document === 'undefined') return;
    this.kitBooted = true;
    this.systemOwnsNextHeader = true;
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
    if (this.systemOwnsNextHeader) {
      this.systemOwnsNextHeader = false;
      return () => {};
    }
    const nav = root.querySelector<HTMLElement>('header.nav');
    const toggle = nav?.querySelector<HTMLButtonElement>('.nav__toggle');
    if (!nav || !toggle) return () => {};
    const bars = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 5h14M2 13h14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const cross = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    const setOpen = (open: boolean) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.innerHTML = open ? cross : bars;
      document.body.classList.toggle('nav-locked', open);
    };
    const onToggle = () => setOpen(!nav.classList.contains('is-open'));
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

  // Arms a reveal while its target is still just below the viewport, and plays it once it's in view.
  // Nothing is hidden at rest, so content far down the page stays readable for crawlers, checkers
  // and anyone who never scrolls; a jump straight to a section arms and plays in the same frame.
  private onReveal(ctx: gsap.Context, trigger: Element, build: () => gsap.core.Animation, start = 'top 85%'): void {
    let anim: gsap.core.Animation | undefined;
    const arm = () => {
      if (anim) return;
      ctx.add(() => {
        anim = build();
        anim.pause(0);
      });
    };
    ScrollTrigger.create({ trigger, start: 'top bottom+=10%', once: true, onEnter: arm });
    ScrollTrigger.create({ trigger, start, once: true, onEnter: () => { arm(); anim?.play(); } });
  }

  animateHome(root: HTMLElement): () => void {
    const unbindNav = this.bindMobileNav(root);
    let resizeObserver: ResizeObserver | undefined;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;

    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 80);
    };

    const ctx = gsap.context((self: gsap.Context) => {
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

      const q = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel);
      const qa = <T extends Element = HTMLElement>(sel: string) => Array.from(root.querySelectorAll<T>(sel));

      // 0. The header settles in from above
      gsap.from('header.nav', { yPercent: -100, duration: 0.7, ease: 'power3.out', clearProps: 'transform' });

      // 1. Hero: headline lines rise through masks, the red full stop pops, the lead follows,
      //    then the typewriter notes type themselves out one character at a time
      const heroH1 = q('.hero h1');
      if (heroH1) {
        SplitText.create(heroH1, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: self => gsap.from(self.lines, {
            yPercent: 115,
            duration: 1.05,
            stagger: 0.12,
            ease: 'power4.out',
            delay: 0.15
          })
        });
      }

      gsap.fromTo('.hero__dot',
        { scale: 0 },
        { scale: 1, duration: 1.1, ease: 'elastic.out(1.1, 0.4)', delay: 0.95, clearProps: 'transform' });

      const heroLead = q('.hero__lead');
      if (heroLead) {
        SplitText.create(heroLead, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: self => gsap.from(self.lines, {
            yPercent: 105,
            duration: 0.85,
            stagger: 0.07,
            ease: 'power3.out',
            delay: 0.5
          })
        });
      }

      gsap.from('.hero .btn-row > *', {
        y: 18,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        delay: 0.8,
        clearProps: 'transform,opacity'
      });

      // Monospace lines: a stepped clip reveals one character per step, so the text and its links
      // stay whole in the DOM (screen readers and keyboard focus are untouched)
      let typeAt = 1.15;
      qa('.hero__floor .prompt li').forEach(li => {
        const chars = Math.max(8, (li.textContent || '').trim().length + 3);
        const duration = Math.min(1.6, chars * 0.018);
        gsap.fromTo(li,
          { clipPath: 'inset(0 100% 0 0)' },
          { clipPath: 'inset(0 0% 0 0)', duration, ease: `steps(${chars})`, delay: typeAt, clearProps: 'clipPath' });
        typeAt += duration + 0.12;
      });

      // 2. Every section heading rises word by word as it enters
      qa('main section:not(.hero) h2, #contact h2').forEach(h2 => {
        SplitText.create(h2, {
          type: 'words',
          mask: 'words',
          autoSplit: true,
          onSplit: self => gsap.from(self.words, {
            yPercent: 110,
            duration: 0.9,
            stagger: 0.06,
            ease: 'power4.out',
            scrollTrigger: { trigger: h2, start: 'top 85%', once: true }
          })
        });
      });

      qa('.section-head > :not(h2), .mo-ph__head > :not(h2)').forEach(el => {
        this.onReveal(self, el, () => gsap.from(el, {
          y: 20,
          opacity: 0,
          duration: 0.7,
          delay: 0.2,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }), 'top 88%');
      });

      // 3. Experience: rows stagger in and the years count up
      const rows = q('#experience .rows');
      if (rows) {
        this.onReveal(self, rows, () => gsap.from(qa('#experience .rows li'), {
          y: 26,
          opacity: 0,
          duration: 0.7,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }), 'top 84%');
      }

      const years = qa('#experience .rows__value').find(el => /years/.test(el.textContent || ''));
      if (years) {
        const final = years.textContent || '';
        const counter = { v: 0 };
        this.onReveal(self, years, () => gsap.to(counter, {
          v: 15,
          duration: 1.6,
          ease: 'power2.out',
          onStart: () => { years.textContent = '0+ years'; },
          onUpdate: () => { years.textContent = `${Math.round(counter.v)}+ years`; },
          onComplete: () => { years.textContent = final; }
        }), 'top 90%');
      }

      const bio = q('#experience .exp__bio');
      if (bio) {
        this.onReveal(self, bio, () => gsap.from(qa('#experience .exp__block, #experience .exp__actions'), {
          y: 24,
          opacity: 0,
          duration: 0.7,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }), 'top 84%');
      }

      // 4. Community: cards rise while each screenshot wipes open and settles from a zoom
      const grid = q('#community .pub__grid');
      if (grid) {
        this.onReveal(self, grid, () => gsap.timeline()
          .from(qa('#community .pub'), {
            y: 44,
            opacity: 0,
            duration: 0.8,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,opacity'
          })
          .from(qa('#community .pub__media'), {
            clipPath: 'inset(0 0 100% 0)',
            duration: 0.95,
            stagger: 0.12,
            ease: 'power3.inOut',
            clearProps: 'clipPath'
          }, 0.12)
          .from(qa('#community .pub__media img'), {
            scale: 1.18,
            duration: 1.3,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform'
          }, 0.12), 'top 82%');
      }

      // 5. Close: the giant name rises letter by letter, then the red dot pops
      const word = q('.close__word');
      if (word) {
        this.onReveal(self, word, () => {
          const split = SplitText.create(word, { type: 'chars', aria: 'none' });
          return gsap.timeline()
            .from(split.chars, {
              yPercent: 80,
              opacity: 0,
              duration: 0.9,
              stagger: 0.07,
              ease: 'power4.out'
            })
            .fromTo(q('.close__word-dot'),
              { scale: 0 },
              { scale: 1, duration: 1, ease: 'elastic.out(1.1, 0.4)', clearProps: 'transform' }, '-=0.35');
        }, 'top 88%');
      }

      const contact = q('#contact');
      if (contact) {
        this.onReveal(self, contact, () => gsap.from(qa('#contact .section-head--split .close__direct > *, #contact .section-head--split > .btn'), {
          y: 18,
          opacity: 0,
          duration: 0.6,
          stagger: 0.07,
          delay: 0.25,
          ease: 'power3.out',
          clearProps: 'transform,opacity'
        }), 'top 84%');
      }

      const links = q('#contact .closing__links');
      if (links) {
        this.onReveal(self, links, () => gsap.from(qa('#contact .closing__links .grid > *'), {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity'
        }), 'top 90%');
      }
    }, root);

    // The logo's red dot springs when the logo is hovered or focused
    const logoCleanup = this.bindDotSpring(root);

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
      logoCleanup();
      unbindNav();
      ctx.revert();
    };
  }

  private bindDotSpring(root: HTMLElement): () => void {
    if (this.isReducedMotion()) return () => {};
    const logo = root.querySelector<HTMLElement>('header .nav__logo');
    const dot = logo?.querySelector<HTMLElement>('.brand-dot');
    if (!logo || !dot) return () => {};
    const grow = () => gsap.to(dot, { scale: 1.8, duration: 0.6, ease: 'elastic.out(1, 0.35)', overwrite: 'auto' });
    const rest = () => gsap.to(dot, { scale: 1, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
    logo.addEventListener('mouseenter', grow);
    logo.addEventListener('focus', grow);
    logo.addEventListener('mouseleave', rest);
    logo.addEventListener('blur', rest);
    return () => {
      logo.removeEventListener('mouseenter', grow);
      logo.removeEventListener('focus', grow);
      logo.removeEventListener('mouseleave', rest);
      logo.removeEventListener('blur', rest);
      gsap.killTweensOf(dot);
    };
  }

  animateSubpage(root: HTMLElement): () => void {
    const unbindNav = this.bindMobileNav(root);
    const ctx = gsap.context(() => {
      if (this.isReducedMotion()) return;

      gsap.from('header.nav', { yPercent: -100, duration: 0.7, ease: 'power3.out', clearProps: 'transform' });

      const h1 = root.querySelector<HTMLElement>('.section-head h1');
      if (h1) {
        SplitText.create(h1, {
          type: 'lines',
          mask: 'lines',
          autoSplit: true,
          onSplit: self => gsap.from(self.lines, { yPercent: 115, duration: 1, stagger: 0.12, ease: 'power4.out', delay: 0.1 })
        });
      }

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.4 });
      tl.from('.section-head .t-lead', { y: 18, opacity: 0, duration: 0.65, clearProps: 'transform,opacity' })
        .from('.btn-row > *', { y: 14, opacity: 0, duration: 0.52, stagger: 0.08, clearProps: 'transform,opacity' }, '-=0.4')
        .from('.subpage__reveal', { y: 28, opacity: 0, duration: 0.7, stagger: 0.1, clearProps: 'transform,opacity' }, '-=0.3');
    }, root);
    const logoCleanup = this.bindDotSpring(root);

    return () => {
      logoCleanup();
      unbindNav();
      ctx.revert();
    };
  }
}
