import 'zone.js';
import {
    Component,
    NgZone,
    provideZoneChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgxResizeObserverModule } from './ngx-resize-observer.module';

@Component({
    imports: [NgxResizeObserverModule],
    template: `
        <div (onResize)="handle()"></div>
        <div (onResize)="handle()"></div>
        <div (onResize)="handle()"></div>
    `,
})
class HostComponent {
    zones: boolean[] = [];

    handle() {
        this.zones.push(NgZone.isInAngularZone());
    }
}

it('emits in the Angular zone with one refresh for each batch', async () => {
    TestBed.configureTestingModule({
        providers: [provideZoneChangeDetection()],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    let refreshes = 0;
    TestBed.inject(NgZone).onMicrotaskEmpty.subscribe(() => (refreshes += 1));
    await new Promise(resolve => setTimeout(resolve, 60));

    expect(fixture.componentInstance.zones).toEqual([true, true, true]);
    expect(refreshes).toBe(1);
});
