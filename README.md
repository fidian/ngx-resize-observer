# ngx-resize-observer

Angular directive and service that tell you when an element changes size, for any reason. They use [ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver), and elements share observers.

To know when an element scrolls into view, use [ngx-visibility](https://github.com/fidian/ngx-visibility). To know when its attributes or children change, use [ngx-mutation-observer](https://github.com/fidian/ngx-mutation-observer).


## Installation

    npm install ngx-resize-observer

Versions 4 and 5 are for Angular 22. It works with or without zone.js, with `OnPush` components and with server-side rendering, where it does nothing.


## Directive

Import the directive in your component. In an `NgModule`, import `NgxResizeObserverModule` instead.

```ts
import { Component } from '@angular/core';
import { NgxResizeObserverDirective } from 'ngx-resize-observer';

@Component({
    selector: 'app-example',
    imports: [NgxResizeObserverDirective],
    template: `<div (onResize)="handleResize($event)"></div>`,
})
export class ExampleComponent {
    handleResize(entry: ResizeObserverEntry) {
        console.log(entry.contentRect.width, entry.contentRect.height);
    }
}
```

The event also fires once when the element is first observed.

By default the content box is watched. To include padding and borders, set `resizeBoxModel` to `border-box`.

```html
<div (onResize)="handleResize($event)" resizeBoxModel="border-box"></div>
```


## Service

Use the service to watch an element from code. An element can have several callbacks, also together with `(onResize)`, and each has its own box model.

```ts
import { Component, ElementRef, inject, OnDestroy, OnInit } from '@angular/core';
import { NgxResizeObserverService } from 'ngx-resize-observer';

@Component({
    selector: 'app-example',
    template: '',
})
export class ExampleComponent implements OnDestroy, OnInit {
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly resizeObserver = inject(NgxResizeObserverService);

    ngOnInit() {
        this.resizeObserver.observe(
            this.element.nativeElement,
            this.handleResize,
            'content-box' // Optional. Can be 'border-box'.
        );
    }

    ngOnDestroy() {
        this.resizeObserver.unobserve(
            this.element.nativeElement,
            this.handleResize
        );
    }

    private readonly handleResize = (entry: ResizeObserverEntry) => {
        console.log(entry.contentRect.width);
    };
}
```

`unobserve()` without a callback removes every callback of the element, including the one from `(onResize)`.

Before version 5, an element had one callback, and observing it again replaced that callback. Now it adds another one, unless it is the same function.


## "ResizeObserver loop" errors

The browser reports `ResizeObserver loop completed with undelivered notifications` when a handler resizes an observed element right away. It is harmless, because the event arrives in the next frame. To avoid it, make the change inside `requestAnimationFrame()`.


## Development

`npm start` runs the demo in `projects/demo`. `npm test` needs Google Chrome. `npm run build && npm run test:package` checks the built package in a small app.


## License

[MIT](LICENSE.md)
