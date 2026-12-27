// Bundle this dependency-free static application into one local HTML file.
import {readFileSync,writeFileSync} from 'node:fs';
const read=path=>readFileSync(path,'utf8');
const dataURL=(name,mime='image/webp')=>'data:'+mime+';base64,'+readFileSync('assets/'+name).toString('base64');
const script=['questions','storage','engine','graphics','app'].map(name=>
  read('js/'+name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n').replaceAll('./assets/mark.svg',dataURL('mark.svg','image/svg+xml'));
const pictures=['city','places','journeys'];
const css=':root{'+pictures.map(name=>'--'+name+':url('+dataURL(name+'.webp')+')').join(';')+'}\n'+
  read('css/styles.css').replace(/url\(\.\.\/assets\/(\w+)\.webp\)/g,'var(--$1)');
const html=read('index.html').replace(/<script>[\s\S]*?<\/script>/,'')
  .replace('./assets/mark.svg',dataURL('mark.svg','image/svg+xml'))
  .replace('<link rel="stylesheet" href="./css/styles.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./js/app.js"></script>',()=>'<script type="module">'+script+'</script>');
writeFileSync('Time Control.html',html);
