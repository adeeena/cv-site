import {AfterViewInit, Component, ElementRef, OnDestroy} from '@angular/core';
import {GsapMotionService} from '../gsap-motion.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  standalone: false
})
export class HomeComponent implements AfterViewInit, OnDestroy {
  private cleanup?: () => void;

  constructor(
    private el: ElementRef<HTMLElement>,
    private motion: GsapMotionService
  ) {}

  ngAfterViewInit(): void {
    this.motion.bootKit();
    this.cleanup = this.motion.animateHome(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.cleanup?.();
  }

  jump(event: Event, id: string): void {
    event.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
