import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = file => fs.readFileSync(file, 'utf8');
const site = JSON.parse(read('data.js').replace(/^\s*window\.SITE_DATA\s*=\s*/, '').trim().replace(/;$/, ''));
for (const dir of ['assets/images', 'assets/fonts', 'assets/music']) fs.mkdirSync(dir, { recursive: true });

function run(...args) {
  execFileSync('ffmpeg', ['-hide_banner','-loglevel','error','-y',...args], { stdio: 'inherit' });
}
function webp(src, name, width, quality) {
  const dest = 'assets/images/' + name + '.webp';
  run('-i', src, '-frames:v','1','-vf','scale=min(iw\\,' + width + '):-2:flags=lanczos', '-c:v','libwebp','-quality',String(quality),'-compression_level','6',dest);
  return dest;
}
webp('Hero/1.png','dusk',1024,92);
webp('Hero/1.png','dusk-small',768,85);
webp('Image/Avatar/Avatar.png','portrait',720,83);
const defaults = {
  '未拆封的情书':'Image/Songs/未拆封的情书 专辑封面.png',
  'End Of The Journey（候鸟）':'Image/Songs/End of the Journey.png',
  'On The Sunny Side Of The Street':'Image/Songs/街道阳面.png'
};
const images = {}, audio = {};
const key = src => createHash('sha256').update(src).digest('hex').slice(0,12);
for (const entry of [...site.works,...site.picks]) {
  const path = entry.cover || defaults[entry.title];
  if (path && fs.existsSync(path)) {
    images[entry.cover || entry.title] = webp(path,key(path),entry.title ? 600 : 384,81);
  }
  if (/\.wav$/i.test(entry.src) && fs.existsSync(entry.src)) {
    const dest = 'assets/music/' + key(entry.src) + '.mp3';
    run('-i',entry.src,'-vn','-codec:a','libmp3lame','-q:a','1',dest);
    audio[entry.src] = dest;
  }
}
fs.writeFileSync('assets/media.js', 'window.SITE_MEDIA = ' + JSON.stringify({images,audio},null,2) + ';\n');

// Static headings use the subset. Unknown characters in new tracks fall back to system fonts.
const sources = ['index.html','data.js', ...fs.readdirSync('js').filter(x=>x.endsWith('.js')).map(x=>'js/'+x)];
const chars = Array.from(new Set(sources.filter(x=>fs.existsSync(x)).map(read).join('')+'一二三四五六七八九零〇年月日')).join('');
for (const [from,to,extra] of [['NotoSerifSC-Light.ttf','serif',['--text='+chars]],['Inter-Regular.woff2','inter',[]]]) {
  execFileSync(process.env.PYTHON || 'python',['-m','fontTools.subset','Fonts/'+from,'--flavor=woff2','--output-file=assets/fonts/'+to+'.woff2','--unicodes=U+0020-007E,U+00A0-00FF,U+2000-206F','--no-hinting',...extra],{stdio:'inherit'});
}
