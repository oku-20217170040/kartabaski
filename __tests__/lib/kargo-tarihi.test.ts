import { nearOccasion, shipEstimate } from '@/lib/kargo-tarihi';

const at = (s: string) => new Date(`${s}+03:00`);

describe('kargo tarihi', () => {
  it('hafta içi saat 17’den önce bugün sayılır', () => {
    expect(shipEstimate(at('2026-12-07T10:00:00'), 3)).toEqual({ when: 'Bugün', date: '10 Aralık Perşembe' });
  });

  it('17’den sonra yarın; hafta sonu atlanır', () => {
    expect(shipEstimate(at('2026-12-07T18:00:00'), 3)).toEqual({ when: 'Yarın', date: '11 Aralık Cuma' });
    expect(shipEstimate(at('2026-12-11T18:00:00'), 3)).toEqual({ when: 'Pazartesi', date: '17 Aralık Perşembe' });
  });

  it('resmî tatil iş günü sayılmaz', () => {
    expect(shipEstimate(at('2026-12-31T09:00:00'), 1).date).toBe('4 Ocak Pazartesi');
  });

  it('yalnız 30 gün içindeki hediye günü; yılbaşı yok', () => {
    expect(nearOccasion(at('2026-12-07T10:00:00'))).toBeNull();
    expect(nearOccasion(at('2027-02-01T10:00:00'))).toEqual({ name: 'Sevgililer Günü', days: 13 });
    expect(nearOccasion(at('2027-04-20T10:00:00'))).toEqual({ name: 'Anneler Günü', days: 19 });
  });
});
