import {readFileSync} from 'node:fs';
export const phoneModules = [
  'mobile/scope', 'route', 'lessons', 'forces', 'daily', 'road', 'advice',
  'signals', 'adhesion', 'session', 'grades', 'rules', 'step', 'turn-motion',
  'mobile/ride'
];
export function modules(names) {
  return names.map(name=>readFileSync('src/'+name+'.js','utf8')).join('\n');
}
export function phoneSource() {
  const plates=Object.fromEntries(['hill','wide','arch','bay','people'].map(key=>
    [key,'data:image/webp;base64,'+readFileSync('data/mobile/'+key+'.webp').toString('base64')]));
  const files=modules([...phoneModules,'geometry','audio','mobile/lens','kit','topography',
      'mobile/atlas','mobile/blocks','mobile/line','mobile/rolling','mobile/table',
      'mobile/display','mobile/view','mobile/input','mobile/main']);
  return 'async function phoneSchool(){\nconst plates='+JSON.stringify(plates)+';\n'+files+'\n}';
}
