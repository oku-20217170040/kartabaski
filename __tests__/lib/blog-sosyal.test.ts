/** Blog yazıları yalnız sitede yayınlanır: hiçbir sosyal paylaşım modülü yazı okumamalı ve göndermemeli. */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const MODULES = [
  'facebook-auto.ts',
  'threads-auto.ts',
  'telegram-channel.ts',
  'pinterest-auto.ts',
  'instagram-auto.ts',
  'instagram-posts.ts',
  'tiktok-auto.ts',
  'social-run.ts',
  'social-broadcast.ts',
  'paylasim/tur.ts',
  'paylasim/yayin.ts',
];

describe('blog yazıları sosyal hesaplara gönderilmez', () => {
  it.each(MODULES)('%s blog yazısı okumaz ve paylaşmaz', (file) => {
    const code = readFileSync(path.join(process.cwd(), 'lib', file), 'utf8');
    expect(code).not.toMatch(/listPublishedPosts|getSocialPosts|pickBlogToShare|pickNewBlog|buildBlogDraft|ensureBlogDraft|blogCaption/);
  });

  it('Instagram eski blog taslağını yayınlamaz', () => {
    const code = readFileSync(path.join(process.cwd(), 'lib', 'instagram-posts.ts'), 'utf8');
    expect(code).toContain("if (p.kind === 'blog')");
    expect(code).toContain("p.kind !== 'blog'");
  });
});
