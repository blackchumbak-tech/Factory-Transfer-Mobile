// node tests/score.cjs : the loading score against the worked example in the PRD. Needs only Node.js.
const fs=require('fs'),path=require('path');global.window={};eval(fs.readFileSync(path.join(__dirname,'..','js','logic.js'),'utf8'));const{scoreOf}=window.Rules;let bad=0;
const S={pre:20,fast:600,medium:300,slow:400},is=(n,got,want)=>{const ok=got===want;console.log((ok?'ok   ':'FAIL ')+n+' = '+got+(ok?'':' (expected '+want+')'));if(!ok)bad++};
is('20 pre-booked + 80 fast',scoreOf({pre:20,fast:80},S).got,100);is('70 fast + 30 slow',scoreOf({fast:70,slow:30},S).got,71);is('100 medium',scoreOf({medium:100},S).got,58);is('20 pre-booked + 30 fast + 50 slow',scoreOf({pre:20,fast:30,slow:50},S).got,55);is('100 slow',scoreOf({slow:100},S).got,8);
is('only slow at the factory',scoreOf({slow:100},{slow:400}).got,100);is('no cartons, no score',scoreOf({},S).got,null);is('one pre-booked carton',scoreOf({pre:1},S).got,100);
const N={fast:500,medium:500,slow:500};is('medium truck, fast is next',scoreOf({fast:100},N,'medium').got,60);is('medium truck, slow is last',scoreOf({slow:100},N,'medium').got,10);is('slow truck, fast is next',scoreOf({fast:100},N,'slow').got,60);is('slow truck, medium is last',scoreOf({medium:100},N,'slow').got,10);
console.log('failures',bad);process.exit(bad?1:0);
