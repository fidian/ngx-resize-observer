import { Injectable, NgZone, OnDestroy } from '@angular/core';

export interface ResizeObserverBoxSize {
    blockSize: number; // height if horizontal writing mode, width otherwise
    inlineSize: number; // width if horizontal writing mode, height otherwise
}

export type ResizeObserverCallback = (resizes: ResizeObserverEntry[], observer: ResizeObserver) => void;

export interface ResizeObserverConfig {
    box?: 'content-box' | 'border-box';
}

export type ResizeObserverServiceCallback = (resize: ResizeObserverEntry) => void;

@Injectable({ providedIn: 'root' })
export class NgxResizeObserverService implements OnDestroy {
    private elementMap = new Map<Element, ResizeObserverServiceCallback>();
    private observer: ResizeObserver | null = null;

    constructor(private readonly ngZone: NgZone) {}

    ngOnDestroy() {
        this.clearObserver();
    }

    /**
     * Each element has one callback. Observing an element again replaces its
     * callback and box model. Does nothing on a server.
     */
    observe(
        element: Element,
        callback: ResizeObserverServiceCallback,
        boxModel = ''
    ) {
        if (typeof ResizeObserver === 'undefined') {
            return;
        }

        this.observer ??= new ResizeObserver(resizes => {
            // Enter the zone once so a batch causes one change detection.
            this.ngZone.run(() => {
                for (const resize of resizes) {
                    this.elementMap.get(resize.target)?.(resize);
                }
            });
        });
        this.elementMap.set(element, callback);
        this.observer.observe(element, {
            box: boxModel === 'border-box' ? 'border-box' : 'content-box',
        });
    }

    unobserve(element: Element) {
        if (this.elementMap.delete(element)) {
            this.observer?.unobserve(element);

            if (!this.elementMap.size) {
                this.clearObserver();
            }
        }
    }

    private clearObserver() {
        this.observer?.disconnect();
        this.observer = null;
        this.elementMap.clear();
    }
}
