import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
assert.deepEqual(readdirSync('web').sort(),['assets','index.html']);
const manifest=JSON.parse(readFileSync('data/fleet.json'));
let assets=0;
for(const entry of Object.values(manifest).flat()){
 const bytes=readFileSync('web/assets/'+entry.path);
 assert.equal(bytes.length,entry.size);assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha);
 assets+=entry.size;
}
assert.equal(readdirSync('web/assets').length,new Set(Object.values(manifest).flat().map(a=>a.path.split('/')[0])).size);
const file=readFileSync('web/index.html','utf8'),size=Buffer.byteLength(file);
assert.ok(size+assets<=150e6);
assert.match(file,/<title>Grip School/);
const head=file.split('<script>')[0];
assert.doesNotMatch(head,/<(?:img|script|video|audio|iframe|source)[^>]+\bsrc\s*=\s*["'](?!data:)/i);
assert.doesNotMatch(head,/<link[^>]+href=["'](?!data:)/i);
assert.doesNotMatch(head,/@import\s|url\(\s*["']?(?:https?:|\/\/)/i);
assert.doesNotMatch(file,/<script[^>]+\bsrc=/i);
assert.match(file,/OpenStreetMap/);
assert.match(file,/MIT License|Permission is hereby granted/);
assert.equal(file.split('</script>').length,2);
console.log('Local desktop package · '+(size+assets).toLocaleString()+' bytes');
