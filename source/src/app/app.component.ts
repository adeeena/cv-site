import {Component, ElementRef, HostListener, OnInit, ViewChild} from '@angular/core';
import {NavigationEnd, Router} from '@angular/router';
import gsap from 'gsap';
import {SplitText} from 'gsap/SplitText';

gsap.registerPlugin(SplitText);

const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: false
})
export class AppComponent implements OnInit {
  @ViewChild('nerd', { static: true }) nerdRef!: ElementRef<HTMLElement>;

  currentRoute: string = '';

  private konamiStep = 0;
  private nerdOpen = false;
  private returnFocus: HTMLElement | null = null;
  private nerdTl?: gsap.core.Timeline;
  private nerdSplit?: SplitText;

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.currentRoute = event.urlAfterRedirects;
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
  }

  getClassForCurrentRoute(): string {
    return this.currentRoute.replace('/', '');
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(e: KeyboardEvent): void {
    if (this.nerdOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeNerd();
      } else if (e.key === 'Tab') {
        // the overlay is a modal: focus stays on it
        e.preventDefault();
        this.nerdRef.nativeElement.focus();
      }
      return;
    }

    const key = e.key.toLowerCase();
    if (key === KONAMI[this.konamiStep]) {
      this.konamiStep++;
      if (this.konamiStep === KONAMI.length) {
        this.konamiStep = 0;
        this.openNerd();
      }
    } else {
      this.konamiStep = key === KONAMI[0] ? 1 : 0;
    }
  }

  private reduced(): boolean {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  private openNerd(): void {
    const el = this.nerdRef.nativeElement;
    this.nerdOpen = true;
    this.returnFocus = document.activeElement as HTMLElement | null;
    el.hidden = false;
    document.body.classList.add('nerd-locked');
    el.focus();

    this.nerdTl?.kill();
    this.nerdSplit?.revert();
    if (this.reduced()) return;

    const word = el.querySelector<HTMLElement>('.nerd__word');
    this.nerdSplit = word ? SplitText.create(word, { type: 'chars', mask: 'chars', charsClass: 'nerd__c', aria: 'none' }) : undefined;
    this.nerdTl = gsap.timeline()
      .fromTo(el, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 0.7, ease: 'power4.inOut' })
      .from(this.nerdSplit?.chars ?? [], { yPercent: 105, duration: 0.9, stagger: 0.07, ease: 'power4.out' }, 0.35)
      .fromTo(el.querySelector('.nerd__dot'), { scale: 0 }, { scale: 1, duration: 1, ease: 'elastic.out(1.1, 0.4)' }, '-=0.45')
      .from(el.querySelector('.nerd__hint'), { opacity: 0, y: 12, duration: 0.5, ease: 'power2.out' }, '-=0.6');
  }

  private closeNerd(): void {
    const el = this.nerdRef.nativeElement;
    const done = () => {
      el.hidden = true;
      this.nerdOpen = false;
      document.body.classList.remove('nerd-locked');
      gsap.set(el, { clearProps: 'clipPath' });
      this.nerdSplit?.revert();
      this.nerdSplit = undefined;
      this.returnFocus?.focus?.();
    };

    this.nerdTl?.kill();
    if (this.reduced()) {
      done();
      return;
    }
    this.nerdTl = gsap.timeline({ onComplete: done })
      .to(el, { clipPath: 'inset(0 0 100% 0)', duration: 0.55, ease: 'power3.in' });
  }
}
