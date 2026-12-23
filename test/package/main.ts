import '@angular/compiler';
import {
    Component,
    ElementRef,
    inject,
    NgModule,
    OnDestroy,
    OnInit,
} from '@angular/core';
import {
    BootstrapContext,
    bootstrapApplication,
} from '@angular/platform-browser';
import {
    provideServerRendering,
    renderApplication,
} from '@angular/platform-server';
import {
    NgxResizeObserverDirective,
    NgxResizeObserverModule,
    NgxResizeObserverService,
} from 'ngx-resize-observer';

@Component({
    selector: 'app-legacy',
    standalone: false,
    template: `<p (onResize)="handle($event)">module</p>`,
})
class LegacyComponent {
    handle(entry: ResizeObserverEntry) {
        console.log(entry.contentRect.width);
    }
}

@NgModule({
    declarations: [LegacyComponent],
    exports: [LegacyComponent],
    imports: [NgxResizeObserverModule],
})
class LegacyModule {}

@Component({
    selector: 'app-root',
    imports: [LegacyModule, NgxResizeObserverDirective],
    template: `
        <p (onResize)="handle($event)" resizeBoxModel="border-box">
            standalone
        </p>
        <app-legacy />
    `,
})
class AppComponent implements OnDestroy, OnInit {
    private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    private readonly resizeObserver = inject(NgxResizeObserverService);

    // Runs on the server too.
    ngOnInit() {
        this.resizeObserver.observe(this.element.nativeElement, entry =>
            this.handle(entry)
        );
    }

    ngOnDestroy() {
        this.resizeObserver.unobserve(this.element.nativeElement);
    }

    handle(entry: ResizeObserverEntry) {
        console.log(entry.contentRect.width);
    }
}

const html = await renderApplication(
    (context: BootstrapContext) =>
        bootstrapApplication(
            AppComponent,
            { providers: [provideServerRendering()] },
            context
        ),
    { document: '<app-root></app-root>', url: '/' }
);

for (const text of ['standalone', 'module']) {
    if (!html.includes(text)) {
        throw new Error(`Server render is missing "${text}": ${html}`);
    }
}

console.log('Package installs, compiles and renders on the server.');
