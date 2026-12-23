import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    signal,
    viewChild,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NgxResizeObserverDirective } from './ngx-resize-observer.directive';
import { NgxResizeObserverModule } from './ngx-resize-observer.module';
import { NgxResizeObserverService } from './ngx-resize-observer.service';

@Component({
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [NgxResizeObserverDirective],
    template: `
        @if (show()) {
            <div
                #target
                style="width: 100px; height: 20px"
                [resizeBoxModel]="box()"
                (onResize)="handle($event)"
            ></div>
        }
        <output>{{ count }}</output>
    `,
})
class HostComponent {
    box = signal('');
    count = 0; // Not a signal: only the output event marks the view dirty.
    entries: ResizeObserverEntry[] = [];
    show = signal(true);
    target = viewChild<ElementRef<HTMLElement>>('target');

    handle(entry: ResizeObserverEntry) {
        this.count += 1;
        this.entries.push(entry);
    }
}

@Component({
    imports: [NgxResizeObserverModule],
    template: `<div style="width: 50px" (onResize)="count = count + 1"></div>`,
})
class ModuleHostComponent {
    count = 0;
}

const settle = () => new Promise(resolve => setTimeout(resolve, 60));

afterEach(() => {
    vi.restoreAllMocks();
});

describe('NgxResizeObserverDirective', () => {
    let fixture: ComponentFixture<HostComponent>;
    let host: HostComponent;
    let element: HTMLElement;

    // Imports only the directive, so this also covers standalone use.
    beforeEach(async () => {
        fixture = TestBed.createComponent(HostComponent);
        host = fixture.componentInstance;
        await fixture.whenStable();
        element = host.target()!.nativeElement;
        await settle();
        host.entries = [];
    });

    it('emits and refreshes an OnPush, zoneless view', async () => {
        const before = host.count;
        element.style.width = '120px';
        await settle();
        await fixture.whenStable();

        expect(host.entries.map(e => e.contentRect.width)).toEqual([120]);
        expect(
            fixture.nativeElement.querySelector('output').textContent
        ).toBe(String(before + 1));
    });

    it('uses the new box model after it changes', async () => {
        element.style.padding = '5px';
        await settle();
        expect(host.entries).toEqual([]);

        host.box.set('border-box');
        await fixture.whenStable();
        await settle();
        host.entries = [];
        element.style.padding = '10px';
        await settle();

        expect(host.entries.length).toBe(1);
    });

    it('disconnects when destroyed', async () => {
        const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
        host.show.set(false);
        await fixture.whenStable();

        expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('works through the module', async () => {
        const moduleFixture = TestBed.createComponent(ModuleHostComponent);
        await moduleFixture.whenStable();
        await settle();

        expect(moduleFixture.componentInstance.count).toBe(1);
    });
});

describe('NgxResizeObserverService', () => {
    let service: NgxResizeObserverService;
    let elements: HTMLElement[];

    beforeEach(() => {
        TestBed.configureTestingModule({ imports: [NgxResizeObserverModule] });
        service = TestBed.inject(NgxResizeObserverService);
        elements = [0, 1].map(() =>
            document.body.appendChild(document.createElement('div'))
        );
    });

    afterEach(() => {
        elements.forEach(element => element.remove());
    });

    it('shares one observer and keeps it until the last element', async () => {
        const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
        const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
        const second = vi.fn();
        service.observe(elements[0], () => {}, '');
        service.observe(elements[1], second, '');
        expect(new Set(observe.mock.contexts).size).toBe(1);

        service.unobserve(elements[0]);
        service.unobserve(elements[0]);
        expect(disconnect).not.toHaveBeenCalled();
        await settle();
        expect(second).toHaveBeenCalledTimes(1);

        service.unobserve(elements[1]);
        expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('releases an element that was observed twice', async () => {
        const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
        const first = vi.fn();
        const second = vi.fn();
        service.observe(elements[0], first, '');
        service.observe(elements[0], second, 'border-box');
        await settle();
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledTimes(1);

        service.unobserve(elements[0]);
        expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('skips an element released by an earlier callback', async () => {
        const second = vi.fn();
        service.observe(elements[0], () => service.unobserve(elements[1]), '');
        service.observe(elements[1], second, '');
        await settle();

        expect(second).not.toHaveBeenCalled();
    });

    it('disconnects when the injector is destroyed', () => {
        const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
        service.observe(elements[0], () => {}, '');
        TestBed.resetTestingModule();

        expect(disconnect).toHaveBeenCalledTimes(1);
    });

    it('does nothing without ResizeObserver, as on a server', () => {
        vi.stubGlobal('ResizeObserver', undefined);

        try {
            service.observe(elements[0], () => {}, '');
            service.unobserve(elements[0]);
        } finally {
            vi.unstubAllGlobals();
        }
    });
});
