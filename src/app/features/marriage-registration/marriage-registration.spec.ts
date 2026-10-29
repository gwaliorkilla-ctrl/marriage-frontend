import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarriageRegistration } from './marriage-registration';

describe('MarriageRegistration', () => {
  let component: MarriageRegistration;
  let fixture: ComponentFixture<MarriageRegistration>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarriageRegistration],
    }).compileComponents();

    fixture = TestBed.createComponent(MarriageRegistration);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
