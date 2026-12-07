import { PRESENCE_MS, touchViewer } from '@/lib/izleyici';
import { cutoffLeft } from '@/lib/kargo-tarihi';

describe('ürüne bakanlar', () => {
  it('kendisi sayılmaz, aynı kişi iki kez sayılmaz, susan düşer', () => {
    expect(touchViewer('kupa-a', 'ziyaretci1', 0)).toBe(0);
    expect(touchViewer('kupa-a', 'ziyaretci1', 10)).toBe(0);
    expect(touchViewer('kupa-a', 'ziyaretci2', 20)).toBe(1);
    expect(touchViewer('kupa-b', 'ziyaretci3', 20)).toBe(0);
    expect(touchViewer('kupa-a', 'ziyaretci2', PRESENCE_MS + 15)).toBe(0);
  });
});

describe('onay saatine kalan süre', () => {
  it('iş gününde 17:00 İstanbul’a kadardır; sonra ve hafta sonu yoktur', () => {
    expect(cutoffLeft(new Date('2026-12-08T11:30:00Z'))).toBe(150);
    expect(cutoffLeft(new Date('2026-12-08T14:00:00Z'))).toBeNull();
    expect(cutoffLeft(new Date('2026-12-12T08:00:00Z'))).toBeNull();
  });
});
