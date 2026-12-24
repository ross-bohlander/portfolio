import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { Home } from './home';

describe('Home', () => {
  let fixture: ComponentFixture<Home>;
  let http: HttpTestingController;
  const text = () => (fixture.nativeElement as HTMLElement).textContent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
  });

  it("shows the reading's own day, not today", async () => {
    const twoDaysAgo = new Date();
    twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);
    const pad = (n: number) => String(n).padStart(2, '0');
    http
      .expectOne('/data/mart_max_aqi.json')
      .flush([{ aqi_category: 'MODERATE', max_value: 59, main_pollutant: 'pm25' }]);
    http.expectOne('/data/mart_openaq_meta.json').flush({
      generated_at: new Date().toISOString(),
      reading_date: `${twoDaysAgo.getFullYear()}-${pad(twoDaysAgo.getMonth() + 1)}-${pad(twoDaysAgo.getDate())}`,
    });
    await fixture.whenStable();
    expect(text()).toContain('Indianapolis AQI, 2 days ago');
    expect(text()).toContain('Moderate');
  });

  it('keeps the page up when the AQI data fails to load', async () => {
    vi.spyOn(console, 'error').mockReturnValue(undefined);
    http.expectOne('/data/mart_max_aqi.json').flush('', { status: 500, statusText: 'Server Error' });
    http.expectOne('/data/mart_openaq_meta.json').flush('', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(text()).toContain("isn't available right now");
    expect(text()).toContain('View projects');
  });

  it('does not load forever when the export is empty', async () => {
    http.expectOne('/data/mart_max_aqi.json').flush([]);
    await fixture.whenStable();
    expect(text()).toContain("isn't available right now");
  });
});
