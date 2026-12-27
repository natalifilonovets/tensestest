import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bank,topics,formats,skills} from '../js/questions.js';
import {validate,filterBank,begin,advance,submit,stats,grade,defaults,shuffle} from '../js/engine.js';
import {load,save,reset} from '../js/storage.js';

const byId=id=>bank.find(x=>x.id===id);
const correct=q=>q.correctOptionIds[0]??q.acceptedAnswers[0];
const wrong=q=>q.options.find(x=>!q.correctOptionIds.includes(x.id))?.id??'???';
test('complete bank, six topics, five formats, distinct examples and feedback',()=>{
  assert.deepEqual(validate(bank),[]);
  assert.equal(bank.length,216);
  for(const field of ['fullSentence','prompt','explanationRu']) assert.equal(new Set(bank.map(q=>q[field])).size,bank.length,field);
  for(const tense of Object.keys(topics)){
    const set=bank.filter(q=>q.tense===tense);
    assert.ok(set.length>=30);
    assert.equal(new Set(set.map(q=>q.type)).size,Object.keys(formats).length);
    assert.equal(new Set(set.map(q=>q.form)).size,3);
  }
  for(const q of bank) {
    assert.ok(skills[q.skill]);
    assert.match(q.explanationRu,/[а-я]/i);
    if(q.type==='fix')assert.equal(grade(q,q.prompt).correct,false,q.id);
    if(!q.options.length) {
      for(const value of [q.fullSentence,q.acceptedAnswers[0],q.fullSentence.toUpperCase().replaceAll(' ','  ')])
        assert.equal(grade(q,value).correct,true,q.id+' '+value);
      assert.equal(grade(q,'?').correct,false);
    } else for(const o of shuffle(q.options)){
      const answer=grade(q,o.id);
      if(q.correctOptionIds.includes(o.id)) assert.equal(answer.correct,true);
      else {
        assert.equal(answer.correct,false);
        assert.equal(answer.note,q.wrongFeedbackRu[o.id]);
        assert.match(answer.note,/[а-я]/i);
      }
    }
  }
  assert.ok(validate([bank[0],bank[0]]).length);
  assert.ok(validate([{...bank[0],wrongFeedbackRu:{}}]).length);
});
test('contractions, full sentences, word order, verb form and spelling',()=>{
  for(const [id,value] of [
    ['pc-003','I’m wearing'],['pc-032',"Sure, I'm not using it right now."],['pc-029',"isn't charging"],
    ['pa-017','DIDN’T    SEE'],['fs-003',"'ll get"],['fs-020','won’t forget'],['gt-034',"I’m not going to sign it."],
    ['pp-015',"Someone’s broken the window."],['pp-003',"I’ve never flown"],['pp-017','hasn’t made'],
    ['gt-020','we will miss'],['fs-027','are going to rise'],['pc-017','are testing'],['pp-020','leaked']
  ]) assert.equal(grade(byId(id),value).correct,true,id+value);
  for(const [id,value,pattern] of [
    ['pa-018','Did he flew to Warsaw last month?',/начальная/],
    ['pp-007','Have you ever wrote',/третья/],['ps-004','check',/третьего лица/],
    ['pc-005','is instaling',/опечатка/],['pc-027','you are waiting',/порядок/],
    ['pc-003','is wearing',/согласование/],['pa-005','unknown answer',/образцом/]
  ]) assert.match(grade(byId(id),value).note,pattern);
});
test('balanced randomized sessions, unique tasks, spacing and limits, restore on every step',()=>{
  for(let n=0;n<100;n++){
    let s=begin(bank);
    assert.equal(new Set(s.primary).size,20);
    const dist=Object.keys(topics).map(t=>s.primary.filter(id=>byId(id).tense===t).length);
    assert.ok(Math.max(...dist)-Math.min(...dist)<=1);
    while(!s.done) {
      const q=byId(s.active.id), id=q.id;
      advance(s,bank);
      assert.equal(s.active.id,id);
      assert.ok(!submit(s,'',bank));
      const shouldFail=s.active.retry?n%2===0:s.cursor%3===1;
      assert.ok(submit(s,shouldFail?wrong(q):correct(q),bank));
      assert.ok(!submit(s,correct(q),bank));
      s=JSON.parse(JSON.stringify(s));
      advance(s,bank);
      assert.ok(s.history.length<70);
    }
    const report=stats(s);
    assert.equal(report.main.length,20);
    assert.equal(report.right,13);
    assert.equal(report.accuracy,65);
    assert.equal(report.mastered,13+report.fixed.size);
    assert.equal(new Set(s.history.map(r=>r.id)).size,s.history.length);
    assert.ok(report.repeats>0);
    const seen={};
    s.history.forEach((r,i)=>{
      if(!r.retry)return;
      seen[r.skill]=(seen[r.skill]||0)+1;
      assert.ok(seen[r.skill]<=3);
      const prev=s.history.slice(0,i).findLastIndex(a=>a.origin===r.origin);
      assert.ok(i-prev>=4&&i-prev<=6);
      assert.equal(s.history[prev].skill,r.skill);
      assert.ok(!s.history[prev].correct);
    });
  }
});
test('corrections stay rare and spaced, including after wrong answers',()=>{
  for(const tenses of [defaults.tenses,['present-simple'],['past-simple','present-perfect']]){
    for(const count of [10,15,20,30]) for(let n=0;n<25;n++){
      const s=begin(bank,{...defaults,tenses,count},tenses===defaults.tenses?'Mixed practice':'Focus mode');
      const main=s.primary.map(byId);
      assert.equal(new Set(main.map(q=>q.type)).size,5);
      assert.ok(main.filter(q=>q.type==='fix').length<=Math.floor(count/10));
      let prev=-Infinity;
      while(!s.done){
        const q=byId(s.active.id);
        if(q.type==='fix'){
          assert.ok(!s.active.retry);
          assert.ok(s.history.length-prev>=6);
          prev=s.history.length;
        }
        submit(s,wrong(q),bank);
        advance(s,bank);
      }
    }
  }
});
test('explicit correction practice and exact mistake review stay available',()=>{
  const fixes=bank.filter(q=>q.type==='fix');
  const teacher=begin(bank,{...defaults,types:['fix'],count:10},'Teacher’s mode');
  assert.ok(teacher.primary.every(id=>byId(id).type==='fix'));
  const subset=fixes.slice(0,5);
  const review=begin(bank,{...defaults,count:subset.length},'Review mistakes',subset);
  assert.deepEqual(new Set(review.primary),new Set(subset.map(q=>q.id)));
});
test('focus, custom settings, lack of tasks, first attempts and no retries',()=>{
  const config={...defaults,tenses:['past-simple'],count:30,repeat:false};
  const s=begin(bank,config);
  while(!s.done){
    const q=byId(s.active.id);
    assert.equal(q.tense,'past-simple');
    submit(s,wrong(q),bank);advance(s,bank);
  }
  assert.equal(stats(s).repeats,0);
  assert.equal(stats(s).byTopic.filter(t=>!t.total).length,5);
  const sparse={...config,types:['fix'],form:'negative',level:'B1'};
  assert.ok(filterBank(bank,sparse).every(q=>q.type==='fix'&&q.form==='negative'&&q.difficulty==='B1'));
  assert.throws(()=>begin(bank,sparse),RangeError);
  assert.equal(filterBank(bank,{...defaults,types:[]}).length,0);
  const custom={...bank[0],id:'custom',custom:true};
  assert.ok(begin([...bank,custom],defaults,'Teacher’s mode').primary.includes('custom'));
});
test('versioned storage survives reload and can fall back to memory',()=>{
  let raw='';
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>raw,setItem:(k,v)=>{raw=v;}}});
  const p=load();
  p.session=begin(bank);
  assert.ok(save(p));assert.deepEqual(load(),p);
  reset();assert.equal(load().session,null);
  raw='{"version":0}';assert.equal(load().version,1);
  raw='{invalid';assert.equal(load().session,null);
  Object.defineProperty(globalThis,'localStorage',{get:()=>{throw new Error('unavailable')}});
  assert.equal(save(p),false);assert.equal(load().session,null);
});
