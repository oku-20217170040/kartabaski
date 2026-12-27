import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import YoneticiPaylas from '@/components/video/YoneticiPaylas';

const push = jest.fn();
const saveVideo = jest.fn();
jest.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
jest.mock('@/app/admin/sosyal-medya/paylas/video-yukle', () => ({ uploadVideoFile: jest.fn(async () => ({ publicId: 'v', duration: 12 })) }));
jest.mock('@/lib/actions-social-broadcast', () => ({ createVideoUploadAction: jest.fn(async () => ({})) }));
jest.mock('@/lib/actions-video', () => ({ saveVideoAction: (...a: unknown[]) => saveVideo(...a) }));

jest.mock('@/lib/actions-paylasim', () => ({ havuzUrunleriAction: jest.fn(async () => []), havuzKaydetAction: jest.fn() }));

const recording = { blob: new Blob(['x']), type: 'video/mp4', width: 720, height: 1280, seconds: 12 } as never;
beforeEach(() => { push.mockReset(); saveVideo.mockReset().mockResolvedValue({ token: 'TOKEN' }); });

it('tek düğme videoyu kaydedip Hızlı Paylaşım’a hazır götürür', async () => {
  render(<YoneticiPaylas recording={recording} title="Kupa" />);
  fireEvent.click(screen.getByRole('button', { name: /Hızlı Paylaşım’a gönder/ }));
  await waitFor(() => expect(push).toHaveBeenCalledWith('/admin/sosyal-medya/paylas?video=TOKEN'));
  expect(saveVideo).toHaveBeenCalledTimes(1);
});
it('önce kaydedilen video ikinci kez yüklenmeden gönderilir', async () => {
  render(<YoneticiPaylas recording={recording} title="Kupa" />);
  fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
  await screen.findByText(/Kaydedildi/);
  expect(push).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: /Hızlı Paylaşım’a gönder/ }));
  expect(push).toHaveBeenCalledTimes(1);
  expect(saveVideo).toHaveBeenCalledTimes(1);
});
it('müşterinin tasarımı izin sorulmadan paylaşıma gitmez', () => {
  const ask = jest.spyOn(window, 'confirm').mockReturnValue(false);
  render(<YoneticiPaylas recording={recording} title="Kupa" order="siparis" />);
  fireEvent.click(screen.getByRole('button', { name: /Hızlı Paylaşım’a gönder/ }));
  expect(ask).toHaveBeenCalled();
  expect(saveVideo).not.toHaveBeenCalled();
});
it('kayıt başarısızsa yerinde kalır ve nedenini söyler', async () => {
  saveVideo.mockRejectedValue(new Error('Bağlantı kesildi.'));
  render(<YoneticiPaylas recording={recording} title="Kupa" />);
  fireEvent.click(screen.getByRole('button', { name: /Hızlı Paylaşım’a gönder/ }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Bağlantı kesildi.');
  expect(push).not.toHaveBeenCalled();
});
