import {
    afterNextRender,
    Directive,
    ElementRef,
    EventEmitter,
    Input,
    NgZone,
    OnChanges,
    OnDestroy,
    Output,
    SimpleChanges
} from '@angular/core';

import {
    NgxResizeObserverService,
} from './ngx-resize-observer.service';

@Directive({
    selector: '[onResize]'
})
export class NgxResizeObserverDirective
    implements OnChanges, OnDestroy {
    @Input() resizeBoxModel = '';
    @Output() onResize = new EventEmitter<ResizeObserverEntry>();
    private observing = false;
    private readonly callback = (resize: ResizeObserverEntry) => {
        this.ngZone.run(() => {
            this.onResize.emit(resize);
        });
    };

    constructor(
        private readonly elementRef: ElementRef,
        private readonly ngxResizeObserverService: NgxResizeObserverService,
        private readonly ngZone: NgZone
    ) {
        afterNextRender(() => {
            this.observe();
        });
    }

    ngOnChanges(changes: SimpleChanges) {
        if (this.observing && changes['resizeBoxModel']) {
            this.unobserve();
            this.observe();
        }
    }

    ngOnDestroy() {
        this.unobserve();
    }

    private observe() {
        if (!this.observing) {
            this.ngxResizeObserverService.observe(
                this.elementRef.nativeElement,
                this.callback,
                this.resizeBoxModel
            );
            this.observing = true;
        }
    }

    private unobserve() {
        if (this.observing) {
            this.ngxResizeObserverService.unobserve(
                this.elementRef.nativeElement,
                this.callback
            );
            this.observing = false;
        }
    }
}
