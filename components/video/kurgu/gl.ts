/**
 * Geçiş, filtre ve efektler: küçük parça gölgelendiriciler. Aynı kare aynı sonucu verir (rastgelelik yalnız zamandan türer).
 * WebGL yoksa `null` döner; masa o zaman yalnız erime geçişi ve filtresiz görüntüyle çalışır.
 */
import { EFFECT_IDS, FILTERS, JOIN_IDS } from '@/lib/video/kurgu/katalog';
import type { Look } from '@/lib/video/kurgu/proje';

const HEAD = `precision highp float;
varying vec2 v; uniform sampler2D A; uniform sampler2D B; uniform float p; uniform float t; uniform float oran; uniform float beat; uniform float guc;
uniform vec4 tone; uniform vec4 split1; uniform vec4 split2; uniform vec3 boya;
float rnd(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233)))*43758.5453); }
float ease(float x){ return x*x*(3.-2.*x); }
vec2 mir(vec2 c){ return 1.-abs(1.-mod(c,2.)); }
`;
/** Her geçiş `p` 0 → 1 iken A'dan B'ye gider; `v` sol üstten sağ alta. */
const JOIN: Record<string, string> = {
  eritme: 'c=mix(a(v),b(v),ease(p));',
  karart: 'c=p<.5?a(v)*(1.-ease(p*2.)):b(v)*ease(p*2.-1.);c.a=1.;',
  beyaz: 'vec4 w=vec4(1.);c=p<.5?mix(a(v),w,ease(p*2.)):mix(w,b(v),ease(p*2.-1.));',
  silme: 'float k=ease(p)*1.2-.1;float e=v.x+(v.y-.5)*.16;c=e<k?b(v):a(v);c.rgb=mix(boya,c.rgb,step(.012,abs(e-k)));',
  yukari: 'float k=1.-ease(p);c=v.y>k?b(v):a(v);c.rgb=mix(boya,c.rgb,step(.007,abs(v.y-k)));',
  kaydir: 'float k=ease(p);c=v.x<1.-k?a(v+vec2(k,0.)):b(v-vec2(1.-k,0.));',
  dikey: 'float k=ease(p);c=v.y<1.-k?a(v+vec2(0.,k)):b(v-vec2(0.,1.-k));',
  zoom: 'float k=ease(p);vec2 q=v-.5;vec4 x=vec4(0.);for(int i=0;i<8;i++){float s=float(i)/8.*.09*sin(p*3.1416);x+=mix(a(q/(1.+k*1.6+s)+.5),b(mir(q*(1.9-.9*k-s)+.5)),smoothstep(.35,.65,p));}c=x/8.;',
  uzak: 'float k=ease(p);vec2 q=v-.5;float s=1.-.35*sin(p*3.1416);vec2 g=q/s+.5;float in1=step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.);c=mix(vec4(boya,1.),mix(a(g),b(g),step(.5,p)),in1);',
  don: 'float k=ease(p);float h=k<.5?k*2.2:(k-1.)*2.2;vec2 q=(v-.5)*vec2(oran,1.);q=mat2(cos(h),-sin(h),sin(h),cos(h))*q;float s=1.+.8*sin(p*3.1416);q=q/s/vec2(oran,1.)+.5;c=k<.5?a(mir(q)):b(mir(q));',
  daire: 'float d=length((v-.5)*vec2(oran,1.));float r=ease(p)*.75*length(vec2(oran,1.));c=d<r?b(v):a(v);c.rgb=mix(boya,c.rgb,step(.012,abs(d-r)+step(p,.001)));',
  elmas: 'vec2 q=abs((v-.5)*vec2(oran,1.));float r=ease(p)*.55*(oran+1.);float d=q.x+q.y;c=d<r?b(v):a(v);c.rgb=mix(boya,c.rgb,step(.014,abs(d-r)+step(p,.001)));',
  saat: 'float h=atan(v.x-.5,.5-v.y)/6.2832;h=h<0.?h+1.:h;c=h<ease(p)?b(v):a(v);',
  perde: 'float k=ease(p)*.5;float d=abs(v.x-.5);c=d<k?b(v):a(vec2(v.x+(v.x<.5?k:-k),v.y));',
  jaluzi: 'float n=fract(v.y*9.);c=n<ease(p)?b(v):a(v);',
  kareler: 'vec2 g=floor(v*vec2(7.*oran,7.)+.001);float n=rnd(g);c=mix(a(v),b(v),smoothstep(n*.7,n*.7+.3,p));',
  piksel: 'float k=sin(p*3.1416);float n=mix(420.,14.,sqrt(k));vec2 g=(floor(v*vec2(n*oran,n))+.5)/vec2(n*oran,n);vec2 u=k<.02?v:g;c=p<.5?a(u):b(u);',
  dalga: 'float k=sin(p*3.1416)*.05;vec2 u=v+vec2(sin(v.y*18.+p*12.),cos(v.x*14.+p*10.))*k;c=mix(a(mir(u)),b(mir(u)),ease(p));',
  glitch: 'float k=sin(p*3.1416);float s=floor(p*14.);float y=floor(v.y*16.);float o=(rnd(vec2(y,s))-.5)*.35*k*step(.45,rnd(vec2(s,y)));vec2 u=vec2(v.x+o,v.y);float m=step(rnd(vec2(y,s+3.)),p);float q=.02*k;c=mix(vec4(a(mir(u+vec2(q,0.))).r,a(mir(u)).g,a(mir(u-vec2(q,0.))).b,1.),vec4(b(mir(u+vec2(q,0.))).r,b(mir(u)).g,b(mir(u-vec2(q,0.))).b,1.),m);',
  yanik: 'float n=rnd(floor(v*90.))*.1+.5*(sin(v.x*5.+1.3)*cos(v.y*4.+.7))*.5+.5;float k=p*1.5-.2;float e=smoothstep(k-.14,k,n);c=mix(b(v),a(v),e);float g=1.-abs(e*2.-1.);c.rgb+=vec3(1.,.45,.1)*g*g*1.2;',
  bulanik: 'float k=sin(p*3.1416)*.035;vec4 x=vec4(0.);for(int i=0;i<16;i++){float h=float(i)*2.4;vec2 o=vec2(cos(h)/oran,sin(h))*k*sqrt(float(i)/16.);x+=mix(a(mir(v+o)),b(mir(v+o)),ease(p));}c=x/16.;',
  kalp: 'float r=ease(p)*2.6+.0001;vec2 q=(v-vec2(.5,.52))*vec2(oran,-1.)/r*2.6;float x2=q.x*q.x;float y=q.y+.1;float h=x2+pow(y-.62*pow(x2,.333),2.);c=p>=.999||h<.36?b(v):a(v);',
  yildiz: 'vec2 q=(v-.5)*vec2(oran,-1.);float h=atan(q.x,q.y);float s=.5+.5*cos(h*5.);float r=ease(p)*2.4*(.42+.58*pow(s,1.4));c=p>=.999||length(q)<r*.72?b(v):a(v);',
  savur: 'float k=ease(p);vec4 x=vec4(0.);float s=sin(p*3.1416)*.32;for(int i=0;i<14;i++){float o=k+(float(i)/14.-.5)*s;vec2 u=vec2(v.x+o,v.y);x+=u.x<1.?a(vec2(abs(u.x),u.y)):b(vec2(1.-abs(1.-(u.x-1.)),u.y));}c=x/14.;',
  renk: 'float k=p*2.;float e=v.x+(1.-v.y)*.25;float q=ease(min(1.,k))*1.3;float r=ease(max(0.,k-1.))*1.3;c=p<.5?(e<q?vec4(boya,1.):a(v)):(e<r?b(v):vec4(boya,1.));',
};
/** `u` okunacak yer, `c` okunan renk; ilk parça okumadan önce, ikincisi sonra çalışır. `guc` 0…1. */
const EFFECT: Record<string, [string, string]> = {
  yok: ['', ''],
  nabiz: ['u=(u-.5)/(1.+.13*guc*beat)+.5;', ''],
  sarsinti: ['float n=floor(t*24.);u=(u-.5)*(1.-.07*guc)+.5+(vec2(rnd(vec2(n,1.)),rnd(vec2(n,2.)))-.5)*.07*guc*beat;', ''],
  renkkayma: ['', 'float o=(.004+.02*beat)*guc;c.r=s(u+vec2(o,0.)).r;c.b=s(u-vec2(o,0.)).b;'],
  glitch: ['float n=floor(t*12.);float y=floor(u.y*18.);float on=step(.55-.4*beat,rnd(vec2(n,7.)));u.x+=(rnd(vec2(y,n))-.5)*.22*guc*on*step(.72,rnd(vec2(n,y)));', 'float o=.012*guc*on;c.r=s(u+vec2(o,0.)).r;c.b=s(u-vec2(o,0.)).b;'],
  vhs: ['u.x+=sin(u.y*140.+t*9.)*.0012*guc+step(.97,fract(u.y*.7-t*.12))*.02*guc;', 'float o=.005*guc;c.r=s(u+vec2(o,0.)).r;c.b=s(u-vec2(o,0.)).b;c.rgb*=1.-.13*guc*sin(v.y*900.);c.rgb+=(rnd(v+fract(t))-.5)*.12*guc;'],
  film: ['u.y+=(rnd(vec2(floor(t*12.),3.))-.5)*.006*guc;', 'float n=floor(t*12.);c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.3,.59,.11)))*vec3(1.12,.98,.78),.55*guc);c.rgb+=(rnd(v*1.7+n)-.5)*.2*guc;float l=rnd(vec2(n,5.));c.rgb+=.35*guc*(1.-smoothstep(0.,.0016,abs(v.x-l)))*step(.6,rnd(vec2(n,9.)));c.rgb*=1.-.5*guc*pow(length(v-.5)*1.3,3.);'],
  piksel: ['float n=mix(240.,42.,guc);u=(floor(u*vec2(n*oran,n))+.5)/vec2(n*oran,n);', ''],
  ayna: ['u.x=u.x<.5?u.x:1.-u.x;', ''],
  kaleydoskop: ['vec2 q=(u-.5)*vec2(oran,1.);float h=atan(q.y,q.x)+t*.1;float w=3.1416/3.;h=abs(mod(h,2.*w)-w);q=vec2(cos(h),sin(h))*length(q);u=mir(q/vec2(oran,1.)+.5);', ''],
  dalga: ['u+=vec2(sin(u.y*11.+t*2.4),cos(u.x*9.+t*2.))*.014*guc;', ''],
  bulanik: ['', 'vec4 x=vec4(0.);for(int i=0;i<16;i++){float h=float(i)*2.4;x+=s(u+vec2(cos(h)/oran,sin(h))*.022*guc*sqrt(float(i)/16.));}c=mix(c,x/16.,.85);'],
  isilti: ['', 'vec3 x=vec3(0.);for(int i=0;i<18;i++){float h=float(i)*2.4;vec3 y=s(u+vec2(cos(h)/oran,sin(h))*.05*sqrt(float(i)/18.)).rgb;x+=max(vec3(0.),y-.72);}c.rgb+=x/18.*1.5*guc;'],
  sizma: ['', 'float g=smoothstep(.75,0.,distance(v*vec2(1.,.8),vec2(.05+.25*sin(t*.5),.1+.2*cos(t*.37))));float g2=smoothstep(.7,0.,distance(v,vec2(1.05,.8+.2*sin(t*.43))));c.rgb=1.-(1.-c.rgb)*(1.-(vec3(1.,.42,.12)*g+vec3(1.,.2,.35)*g2)*.75*guc);'],
  vinyet: ['', 'c.rgb*=1.-guc*1.15*pow(length(v-.5)*1.25,2.4);'],
  sinema: ['', 'float b1=.11*guc+.02;c.rgb*=step(b1,v.y)*step(v.y,1.-b1);'],
  dortlu: ['u=fract(u*2.);', ''],
  uclu: ['float i=floor(u.y*3.);u=vec2(u.x,.5+(fract(u.y*3.)-.5)/3.);u.x=u.x+(i-1.)*.0;u=(u-.5)*(1.-.18*i*guc)+.5;', ''],
  parla: ['', 'c.rgb+=.42*guc*beat*beat;'],
  tarama: ['', 'c.rgb*=1.-.32*guc*(.5+.5*sin(v.y*520.));c.rgb*=1.+.05*sin(t*22.)*guc;'],
  balik: ['vec2 q=(u-.5)*2.;u=q*(1.-.34*guc*(1.-dot(q,q)*.5))*.5+.5;', ''],
  halka: ['vec2 q=(u-.5)*vec2(oran,1.);float d=length(q);float r=(1.-beat)*.8;float k=exp(-pow((d-r)*13.,2.))*beat;u-=normalize(q+.0001)/vec2(oran,1.)*k*.05*guc;', 'c.rgb+=k*.14*guc;'],
};
const TONE = `{
  vec3 x=c.rgb/max(c.a,.001);x+=tone.x*.34;x=(x-.5)*(1.+tone.y*(tone.y>0.?1.1:.8))+.5;
  x.r+=tone.w*.11;x.g+=tone.w*.02;x.b-=tone.w*.13;
  float l=dot(clamp(x,0.,1.),vec3(.299,.587,.114));x=mix(vec3(l),x,1.+tone.z);x=clamp(x,0.,1.);
  vec3 y=mix(split1.rgb*1.5*l+x*.55,mix(x,split2.rgb,.42)*(.55+.6*l),smoothstep(.12,.8,l));x=mix(x,y,split1.a);
  x=mix(x,x*.72+.17,split2.a);c.rgb=clamp(x,0.,1.)*c.a;}`;

export const isPlain = (k: Look) => k.filter === 'yok' && k.effect === 'yok' && !Object.values(k.adjust).some(Boolean);
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

export interface Mixer {
  /** `source`u görünüme göre boyar; sonuç dönen tuvalin sol üstündeki `w`×`h` alandadır. */
  look(source: HTMLCanvasElement, look: Look, t: number, beat: number): HTMLCanvasElement;
  join(a: HTMLCanvasElement, b: HTMLCanvasElement, kind: string, p: number, color: string): HTMLCanvasElement;
  dispose(): void;
}

export function createMixer(): Mixer | null {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
  if (!gl) return null;
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const textures = [0, 1].map((i) => {
    const x = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x);
    ([[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const).forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
    return x;
  });
  const shader = (type: number, code: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, code); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? 'gölgelendirici');
    return s;
  };
  const vertex = shader(gl.VERTEX_SHADER, 'attribute vec2 q;varying vec2 v;void main(){v=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0.,1.);}');
  const programs = new Map<string, { id: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }>();
  const program = (key: string, body: () => string) => {
    let made = programs.get(key);
    if (!made) {
      const id = gl.createProgram()!;
      const fragment = shader(gl.FRAGMENT_SHADER, HEAD + body());
      gl.attachShader(id, vertex); gl.attachShader(id, fragment); gl.bindAttribLocation(id, 0, 'q'); gl.linkProgram(id); gl.deleteShader(fragment);
      made = { id, at: new Map() };
      programs.set(key, made);
    }
    gl.useProgram(made.id);
    const { id, at } = made;
    const where = (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(id, name)); return at.get(name)!; };
    return { one: (n: string, x: number) => gl.uniform1f(where(n), x), four: (n: string, x: number[]) => gl.uniform4fv(where(n), x), three: (n: string, x: number[]) => gl.uniform3fv(where(n), x), tex: (n: string, i: number) => gl.uniform1i(where(n), i) };
  };
  const put = (i: number, source: HTMLCanvasElement) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, textures[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); };
  const size = (s: HTMLCanvasElement) => { if (canvas.width !== s.width || canvas.height !== s.height) { canvas.width = s.width; canvas.height = s.height; } gl.viewport(0, 0, s.width, s.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); };

  return {
    look(source, look, t, beat) {
      size(source); put(0, source);
      const id = (EFFECT_IDS as string[]).includes(look.effect) ? look.effect : 'yok';
      const [before, after] = EFFECT[id];
      const u = program(`e:${id}`, () => `vec4 s(vec2 c){return texture2D(A,c);}void main(){vec2 u=v;${before}vec4 c=s(u);${after}${TONE}gl_FragColor=c;}`);
      const f = FILTERS[look.filter] ?? FILTERS.yok; const { adjust: k, power: w } = look;
      u.tex('A', 0); u.one('t', t); u.one('oran', source.width / source.height); u.one('beat', beat); u.one('guc', look.effectPower);
      u.four('tone', [k.isik + (f.isik ?? 0) * w, k.kontrast + (f.kontrast ?? 0) * w, Math.max(-1, k.doygun + (f.doygun ?? 0) * w), k.sicak + (f.sicak ?? 0) * w]);
      u.four('split1', [...rgb(f.split?.[0] ?? '#000000'), (f.split?.[2] ?? 0) * w]);
      u.four('split2', [...rgb(f.split?.[1] ?? '#FFFFFF'), Math.max(0, Math.min(1, k.soluk + (f.soluk ?? 0) * w))]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    join(a, b, kind, p, color) {
      size(a); put(0, a); put(1, b);
      const id = (JOIN_IDS as string[]).includes(kind) && JOIN[kind] ? kind : 'eritme';
      const u = program(`j:${id}`, () => `vec4 a(vec2 c){return texture2D(A,c);}vec4 b(vec2 c){return texture2D(B,c);}void main(){vec4 c;${JOIN[id]}c.a=1.;gl_FragColor=c;}`);
      u.tex('A', 0); u.tex('B', 1); u.one('p', p); u.one('oran', a.width / a.height); u.three('boya', rgb(color));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return canvas;
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
