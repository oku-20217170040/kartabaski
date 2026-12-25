import { allowedHost, isSoundType, soundLink } from '@/lib/video/ses-baglanti';

const ok = (t: string) => { const l = soundLink(t); return l.ok ? l.url : l.error; };

describe('bağlantıyla müzik', () => {
  it('ses dosyası ve paylaşım bağlantıları', () => {
    expect(soundLink(' https://assets.mixkit.co/music/738/738.mp3 ')).toEqual({ ok: true, url: 'https://assets.mixkit.co/music/738/738.mp3', name: 'İnternetten müzik' });
    expect(ok('https://drive.google.com/file/d/AbC_1-x/view?usp=sharing')).toBe('https://drive.google.com/uc?export=download&id=AbC_1-x');
    expect(ok('https://www.dropbox.com/scl/fi/x/ney.mp3?rlkey=1&dl=0')).toBe('https://www.dropbox.com/scl/fi/x/ney.mp3?rlkey=1&dl=1');
    expect(soundLink('https://commons.wikimedia.org/wiki/File:Light_Rain.wav')).toEqual({ ok: true, url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Light_Rain.wav', name: 'Light Rain' });
  });
  it.each(['https://www.youtube.com/watch?v=1', 'https://youtu.be/1', 'https://en.ssyoutube.com/1ab/', 'https://tr.savefrom.net/256Pa/', 'https://open.spotify.com/track/1'])('%s telif uyarısı verir', (t) => expect(ok(t)).toMatch(/telifli/));
  it.each(['http://localhost/a.mp3', 'https://127.0.0.1/a.mp3', 'https://169.254.169.254/latest', 'https://evil.com/a.mp3', 'https://assets.mixkit.co.evil.com/a.mp3', 'https://evilarchive.org/a.mp3',
    'https://assets.mixkit.co:8443/a.mp3', 'https://a:b@assets.mixkit.co/a.mp3', 'file:///etc/passwd', 'merhaba', ''])('%s alınmaz', (t) => expect(soundLink(t).ok).toBe(false));
  it('yönlendirme durakları ve dosya türü', () => {
    expect(allowedHost(new URL('https://ia800.us.archive.org/1/x.mp3'))).toBe(true);
    expect(allowedHost(new URL('http://archive.org/x.mp3'))).toBe(false);
    expect([isSoundType('audio/mpeg'), isSoundType('application/ogg'), isSoundType('text/html; charset=utf-8'), isSoundType(null)]).toEqual([true, true, false, false]);
  });
});
