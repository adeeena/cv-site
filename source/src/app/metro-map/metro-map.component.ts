import {AfterViewInit, Component, ElementRef, OnDestroy} from '@angular/core';
import {GsapMotionService} from '../gsap-motion.service';

@Component({
  selector: 'app-metro-map',
  templateUrl: './metro-map.component.html',
  standalone: false
})
export class MetroMapComponent implements AfterViewInit, OnDestroy {
  private cleanup?: () => void;

  constructor(
    private el: ElementRef<HTMLElement>,
    private motion: GsapMotionService
  ) {}

  ngAfterViewInit(): void {
    this.motion.bootKit();
    this.cleanup = this.motion.animateSubpage(this.el.nativeElement);
  }

  ngOnDestroy(): void {
    this.cleanup?.();
  }
}
