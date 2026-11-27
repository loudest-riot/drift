import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import vm from 'node:vm';
const app=readFileSync('public/app.js','utf8');
const html=readFileSync('public/index.html','utf8');
const elements=new Map();let focused=null;const saved=new Map();
function element(id){
  if(!elements.has(id))elements.set(id,{id,open:false,isConnected:true,style:{},hidden:false,classList:{toggle(){}},getBoundingClientRect:()=>({left:20,top:30,width:90,height:44}),showModal(){this.open=true;},close(){this.open=false;},focus(){focused=id;}});
  return elements.get(id);
}
let view=null;
const context=vm.createContext({document:{getElementById:element,activeElement:element('helpBtn'),body:{}},localStorage:{setItem:(k,v)=>saved.set(k,v)},TOUR_KEY:'tour',showView:id=>view=id});
vm.runInContext(app.slice(app.indexOf('const tourSteps='),app.indexOf("window.addEventListener('resize',positionTour)")),context);
context.toggleHelp(true);
assert.equal(view,'fieldView');assert.equal(element('quickStart').open,true);
assert.equal(element('mapOptions').open,false);assert.equal(focused,'quickStartTitle');
assert.match(element('tourDescription').textContent,/does not need location/);
vm.runInContext('tourStep=1;renderTour()',context);
assert.equal(element('tourProgress').textContent,'STEP 2 OF 3');
assert.match(element('tourDescription').textContent,/NFC cards are optional/);
assert.equal(element('tourBackBtn').hidden,false);
vm.runInContext('tourStep=2;renderTour()',context);
assert.equal(element('gotItBtn').textContent,'LET’S EXPLORE');
context.toggleHelp(false);assert.equal(saved.get('tour'),'1');assert.equal(focused,'helpBtn');
context.toggleHelp(true);assert.equal(element('tourProgress').textContent,'STEP 1 OF 3');
vm.runInContext('localStorage.setItem=()=>{throw Error("blocked")}',context);
assert.doesNotThrow(()=>context.toggleHelp(false));assert.equal(element('quickStart').open,false);
assert.match(app,/signalLayer=L.layerGroup\(\).addTo\(map\)/);
assert.match(app,/\['signal','place','suggest_place'\].some/);
assert.equal((html.match(/id="signalsToggle"/g)||[]).length,1);
assert.ok(html.indexOf('id="signalsToggle"')<html.indexOf('id="mapOptions"'));
assert.ok(html.includes('id="journalTab"'));assert.ok(html.includes('<dialog id="quickStart"'));
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
for(const file of readdirSync('public').filter(f=>f.endsWith('.html'))){assert.doesNotMatch(readFileSync('public/'+file,'utf8'),/\?v=27\b/);}
assert.match(readFileSync('public/sw.js','utf8'),/const CACHE='drift-v28'/);
console.log('PASS tour steps, replay, focus, blocked storage, visible finds, deep links, unique IDs, and release cache consistency');
