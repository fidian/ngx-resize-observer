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

interface SharedObserver {
    callbacks: Map<Element, ResizeObserverServiceCallback>;
    observer: ResizeObserver;
}

@Injectable({ providedIn: 'root' })
export class NgxResizeObserverService implements OnDestroy {
    // An observer watches an element once, so another callback for the same
    // element goes to the next observer. Most pages only need one.
    private shared: SharedObserver[] = [];

    constructor(private readonly ngZone: NgZone) {}

    ngOnDestroy() {
        for (const { observer } of this.shared) {
            observer.disconnect();
        }

        this.shared = [];
    }

    /**
     * An element can have several callbacks. Using the same callback for the
     * same element again only changes its box model. Does nothing on a server.
     */
    observe(
        element: Element,
        callback: ResizeObserverServiceCallback,
        boxModel = ''
    ) {
        if (typeof ResizeObserver === 'undefined') {
            return;
        }

        this.unobserve(element, callback);
        let shared = this.shared.find(item => !item.callbacks.has(element));

        if (!shared) {
            shared = this.createObserver();
            this.shared.push(shared);
        }

        shared.callbacks.set(element, callback);
        shared.observer.observe(element, {
            box: boxModel === 'border-box' ? 'border-box' : 'content-box',
        });
    }

    /**
     * Removes one callback, or every callback of the element when none is
     * given. That includes the ones from `(onResize)`.
     */
    unobserve(element: Element, callback?: ResizeObserverServiceCallback) {
        this.shared = this.shared.filter(({ callbacks, observer }) => {
            const found = callbacks.get(element);

            if (found && (!callback || callback === found)) {
                callbacks.delete(element);
                observer.unobserve(element);
            }

            if (!callbacks.size) {
                observer.disconnect();
            }

            return callbacks.size > 0;
        });
    }

    private createObserver(): SharedObserver {
        const callbacks = new Map<Element, ResizeObserverServiceCallback>();
        const observer = new ResizeObserver(resizes => {
            // Enter the zone once so a batch causes one change detection.
            this.ngZone.run(() => {
                for (const resize of resizes) {
                    callbacks.get(resize.target)?.(resize);
                }
            });
        });

        return { callbacks, observer };
    }
}
