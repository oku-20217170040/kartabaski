/** @jest-environment jsdom */
import { act, render, screen } from '@testing-library/react';
import WhatsAppFloat from '@/components/WhatsAppFloat';

let yol = '/';
jest.mock('next/navigation', () => ({ usePathname: () => yol }));

const kaydir = () => {
  Object.defineProperty(window, 'scrollY', { value: 900, configurable: true });
  act(() => { window.dispatchEvent(new Event('scroll')); });
};
const dugme = () => screen.queryByRole('link', { name: 'WhatsApp üzerinden yazın' });

describe('yüzen WhatsApp düğmesi', () => {
  it.each(['/', '/blog', '/hakkimizda'])('%s sayfasında aşağı inince görünür', (p) => {
    yol = p;
    render(<WhatsAppFloat />);
    kaydir();
    expect(dugme()).not.toBeNull();
  });

  it.each(['/sepet', '/urun/luks-kupa', '/tasarla/luks-kupa', '/siparis-takip', '/admin'])('%s sayfasında form ve düğmelerin üstüne gelmez', (p) => {
    yol = p;
    render(<WhatsAppFloat />);
    kaydir();
    expect(dugme()).toBeNull();
  });
});
