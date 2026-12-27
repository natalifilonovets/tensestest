import { topics, formats, skills } from './questions.js';

export const defaults = {
  tenses:Object.keys(topics), types:Object.keys(formats), count:20,
  level:'mixed', form:'mixed', repeat:true
};
export function shuffle(values) {
  const copy = [...values];
  for (let i=copy.length-1;i>0;i--) {
    const j = Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function validate(items) {
  const seen = new Set(), errors=[];
  for(const q of items) {
    const fail = why => errors.push(q.id+' — '+why);
    if(!q.id || seen.has(q.id)) fail('duplicate or empty ID');
    seen.add(q.id);
    if(!Object.hasOwn(topics,q.tense) || !Object.hasOwn(formats,q.type) ||
      !['A2','B1'].includes(q.difficulty) || !['affirmative','negative','question'].includes(q.form) ||
      (!q.custom && !skills[q.skill]) || q.timelineMode!==topics[q.tense]?.[1]) fail('metadata');
    if(!q.prompt?.trim() || !q.fullSentence?.trim() || !q.explanationRu?.trim() || !q.acceptedAnswers?.[0]?.trim()) fail('missing content');
    if(q.type!=='situation' && (q.frame.split('___').length!==2 || q.frame.replace('___',()=>q.acceptedAnswers[0])!==q.fullSentence)) fail('answer does not fit');
    const n=q.type==='choice'?4:q.type==='situation'?6:0;
    if(q.options.length!==n || new Set(q.options.map(o=>o.id)).size!==n ||
      new Set(q.options.map(o=>o.text.trim().toLowerCase())).size!==n) fail('options');
    if(n && (!q.correctOptionIds.length || !q.correctOptionIds.every(id=>q.options.some(o=>o.id===id && q.acceptedAnswers.includes(o.text))))) fail('key');
    for(const o of q.options) if(!o.text.trim() || (!q.correctOptionIds.includes(o.id) && !q.wrongFeedbackRu[o.id]?.trim())) fail('missing feedback '+o.id);
  }
  return errors;
}

export function filterBank(items, settings) {
  return items.filter(q=>settings.tenses.includes(q.tense) && settings.types.includes(q.type) &&
    (settings.level==='mixed'||settings.level===q.difficulty) &&
    (settings.form==='mixed'||settings.form===q.form));
}

// Randomly place corrections with five other tasks in between when the pool permits.
function spaceCorrections(ordered) {
  const fixes=ordered.filter(q=>q.type==='fix');
  if(fixes.length<2) return ordered;
  const rest=ordered.filter(q=>q.type!=='fix');
  const gap=Math.min(5,Math.floor(rest.length/(fixes.length-1)));
  if(!gap) return ordered;
  // Choose positions in a shorter list, then insert the reserved gaps.
  const slots=ordered.length-gap*(fixes.length-1);
  const positions=shuffle(Array.from({length:slots},(_,i)=>i)).slice(0,fixes.length).sort((a,b)=>a-b);
  fixes.forEach((q,i)=>rest.splice(positions[i]+i*gap,0,q));
  return rest;
}

// Draw one per topic in random rounds, then shuffle the entire sample.
export function sample(items, count, preferCustom=false, limitFix=true) {
  if(items.length<count) throw new RangeError('Not enough matching tasks');
  const buckets = {};
  for(const q of shuffle(items)) (buckets[q.tense]??=[]).push(q);
  if(preferCustom) for(const list of Object.values(buckets)) list.sort((a,b)=>Number(!!a.custom)-Number(!!b.custom));
  const result=[], uses=new Map();
  const useCount=value=>uses.get(value)??0;
  const fixLimit=limitFix?Math.max(1,Math.floor(count/10)):count;
  const score=q=>q.type==='fix' && useCount('fix')>=fixLimit
    ? Infinity : useCount(q.type)*4+useCount(q.form)+useCount(q.skill)*2;
  while(result.length<count) {
    const lists=shuffle(Object.values(buckets).filter(list=>list.length));
    if(preferCustom) lists.sort((a,b)=>Number(!!b.at(-1).custom)-Number(!!a.at(-1).custom));
    for(const list of lists) {
      // Start from the shuffled order and favour less common formats, forms and skills.
      const priority=preferCustom&&list.at(-1).custom;
      const best=list.reduce((a,b)=>priority && !b.custom?a:score(b)<score(a)?b:a,list.at(-1));
      list.splice(list.indexOf(best),1);
      result.push(best);
      for(const field of [best.type,best.form,best.skill]) uses.set(field,useCount(field)+1);
      if(result.length===count) break;
    }
  }
  const ordered=shuffle(result);
  for(let i=2;i<ordered.length;i++) {
    const same=q=>['form','tense','type'].some(k=>q[k]===ordered[i-1][k] && q[k]===ordered[i-2][k]);
    if(!same(ordered[i])) continue;
    const j=ordered.findIndex((q,index)=>index>i && !same(q));
    if(j>=0) [ordered[i],ordered[j]]=[ordered[j],ordered[i]];
  }
  return spaceCorrections(ordered);
}

function limitCorrections(mode,settings) {
  return mode!=='Review mistakes' && settings.types.length===Object.keys(formats).length;
}

export function begin(items, settings=defaults, mode='Mixed practice', subset=null) {
  const pool = filterBank(items,settings);
  const primary = sample(subset??pool,settings.count,mode==="Teacher’s mode",limitCorrections(mode,settings));
  const session={mode,settings,primary:primary.map(q=>q.id),pool:pool.map(q=>q.id),
    cursor:0,history:[],pending:[],active:null,checked:false,draft:'',done:false};
  advance(session,items);
  return session;
}

export function advance(s,items) {
  if(s.done || (s.active && !s.checked)) return;
  const next=s.pending.find(p=>p.due===s.history.length);
  if(next) s.pending.splice(s.pending.indexOf(next),1);
  const id=next?.id ?? s.primary[s.cursor++];
  s.active=null;
  s.checked=false;
  s.draft='';
  if(!id) {s.done=true; s.cursor=s.primary.length; s.pending=[]; return;}
  const q=items.find(item=>item.id===id);
  s.active={id,origin:next?.origin??id,retry:!!next,order:shuffle(q.options.map(o=>o.id))};
}

function schedule(s,q,items) {
  const retries=[...s.history.filter(a=>a.retry),...s.pending];
  if(!s.settings.repeat || retries.filter(a=>a.skill===q.skill).length>=3) return;
  const used=new Set([...s.primary,...retries.map(a=>a.id)]);
  const avoidFix=limitCorrections(s.mode,s.settings);
  const options=shuffle(items.filter(x=>x.skill===q.skill && s.pool.includes(x.id) && !used.has(x.id)
    && (!avoidFix || x.type!=='fix')));
  if(!options.length) return;
  // Reserve a free slot after 3–5 intervening answers. Never force an early retry.
  const possible=shuffle([3,4,5]).map(gap=>s.history.length+gap)
    .filter(n=>n<=s.history.length+s.primary.length-s.cursor+s.pending.length && !s.pending.some(p=>p.due===n));
  if(!possible.length) return;
  const task=options.find(x=>x.type===q.type && x.difficulty===q.difficulty) ??
    options.find(x=>x.type===q.type) ?? options.find(x=>x.difficulty===q.difficulty) ?? options[0];
  s.pending.push({id:task.id,skill:q.skill,origin:s.active.origin,due:possible[0]});
}

export function submit(s,answer,items) {
  if(s.done || s.checked || !answer?.trim()) return false;
  const q=items.find(x=>x.id===s.active.id);
  if(q.options.length && !s.active.order.includes(answer)) return false;
  const result=grade(q,answer);
  s.checked=true;
  s.draft=answer;
  s.history.push({id:q.id,skill:q.skill,tense:q.tense,origin:s.active.origin,retry:s.active.retry,...result});
  if(!result.correct) schedule(s,q,items);
  return true;
}

export function stats(s) {
  const main=s.history.filter(a=>!a.retry);
  const right=main.filter(a=>a.correct).length;
  const fixed=new Set(s.history.filter(a=>a.retry && a.correct).map(a=>a.origin));
  const errors=main.filter(a=>!a.correct);
  const accuracy=main.length?Math.round(right*100/main.length):0;
  const byTopic=Object.keys(topics).map(tense=>{
    const attempts=main.filter(a=>a.tense===tense);
    return {tense,total:attempts.length,right:attempts.filter(a=>a.correct).length};
  });
  return {main,right,errors,fixed,accuracy,repeats:s.history.length-main.length,byTopic,
    mastered:right+fixed.size,remaining:errors.filter(a=>!fixed.has(a.id))};
}

function clean(s) {
  return s.toLowerCase().trim().replace(/[’‘ʼ`´]/g,"'").replace(/\s*'\s*/g,"'")
    .replace(/[,.!?“”"]/g,' ').replace(/\s+/g,' ').trim();
}

function expand(s,key='') {
  return clean(s).replace(/\bwon't\b/g,'will not').replace(/\bcan't\b/g,'cannot')
    .replace(/\b(are|is|was|were|has|have|did|does|do|could|would)n't\b/g,'$1 not')
    .replace(/'ll\b/g,' will').replace(/'re\b/g,' are').replace(/'ve\b/g,' have')
    .replace(/'m\b/g,' am').replace(/'s\b/g,/\bhas\b/.test(key)?' has':' is').trim();
}

const variants={
  'pc-017':['are testing','В британском английском team может согласовываться с глаголом во множественном числе, когда речь о членах команды.'],
  'pp-031':['have owned','В британском английском family можно согласовать с глаголом во множественном числе, имея в виду членов семьи.'],
  'pp-015':['broke'], 'pp-017':['did not make'], 'pp-020':['leaked'], 'pp-021':['did not upload'], 'pp-022':['put'],
};

function alternatives(q,key) {
  const entries=[];
  const alt=variants[q.id];
  if(alt?.length) entries.push([alt[0],alt[1]??'В разговорном американском английском здесь возможен Past Simple. В образце Present Perfect выделяет связь результата с настоящим.']);
  if(['decision','opinion'].includes(q.skill) && q.type!=='fix') {
    const start=q.frame.split('___')[0].trim();
    const be=/\bI$/.test(start)?'am':/\b(it|team)$/.test(start)?'is':'are';
    const value=key.startsWith('will prices')?'are prices going to fall':
      key.replace('will not',be+' not going to').replace('will ',be+' going to ');
    entries.push([value,'Форма с going to возможна. Она сильнее выделяет намерение или основания прогноза. Для акцента из условия обычно выбирают will.']);
  }
  if(['evidence','intention','plan-question'].includes(q.skill) && q.type!=='fix') {
    const value=key.replace(/^(am|is|are) not going to /,'will not ').replace(/^(am|is|are) (.*?)going to /,'will $2');
    entries.push([value,'Will здесь тоже возможно, с оттенком решения или нейтрального прогноза. Образец с going to точнее подчёркивает уже сложившийся план или наблюдаемый признак.']);
  }
  return entries;
}

function fragment(q,value,key) {
  const [before,after]=q.frame.split('___').map(x=>expand(x,key));
  let words=expand(value,key);
  const subject=before.split(' ').at(-1);
  if(before && words.startsWith(before+' ')) words=words.slice(before.length+1);
  else if(subject && words.startsWith(subject+' ') && !key.startsWith(subject+' ')) words=words.slice(subject.length+1);
  if(after && words.endsWith(' '+after)) words=words.slice(0,-after.length-1);
  return words.trim();
}

function typo(a,b) {
  if(a===b || Math.abs(a.length-b.length)>1 || b.length<3) return false;
  let i=0;
  while(a[i]===b[i]) i++;
  if(a.length!==b.length) return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length));
  return a.slice(i+1)===b.slice(i+1) || (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}

const aux=/^(do|does|did|am|is|are|has|have|was|were|will)$/;
function diagnose(q,typed,key) {
  const actual=typed.split(' '), target=key.split(' ');
  const a=actual[0], b=target[0], last=actual.at(-1), verb=target.at(-1);
  const sameSize=target.length===actual.length;
  const off=target.map((w,i)=>w===actual[i]?null:i).filter(i=>i!==null);
  if(sameSize && [...actual].sort().join(' ')===[...target].sort().join(' '))
    return 'Проверьте порядок слов. Нужная последовательность — «'+q.acceptedAnswers[0]+'».';
  if(aux.test(a)&&aux.test(b)&&a!==b)
    return 'Вместо «'+a+'» здесь нужно «'+b+'». Проверьте согласование с подлежащим и время действия.';
  if(aux.test(b)&&typed===target.slice(1).join(' '))
    return 'Пропущен вспомогательный глагол «'+b+'». Он ставится перед «'+target[1]+'».';
  if(typed===key.replace(/\bnot /,'') && target.includes('not')) return 'В условии нужно отрицание. Поставьте not после «'+b+'».';
  if(target.length===1 && (verb===last+'s'||verb===last+'es'||verb===last.replace(/y$/,'ies')) && q.tense==='present-simple')
    return 'Проверьте форму третьего лица единственного числа. В этом предложении нужно «'+verb+'».';
  if(q.tense==='present-simple' && target.length===1 && (last===verb+'s'||last===verb+'es'))
    return 'Здесь окончание третьего лица лишнее. Нужна форма «'+verb+'».';
  if(a===b && (b==='do'||b==='does'||b==='did'||b==='will'||key.includes('going to ')) &&
     ['s','es','ed','ing'].some(end=>last===verb+end))
    return 'В этой конструкции у смыслового глагола нет окончания. Нужна начальная форма «'+verb+'».';
  if(a===b && (b==='have'||b==='has') && q.tense==='present-perfect' && last!==verb &&
    (verb===last+'d'||verb===last+'ed'||verb===last+'n'||verb===last+'en'))
    return 'После '+b+' нужна третья форма (V3) — «'+verb+'».';
  if(sameSize && off.length===1 && (typo(actual[off[0]],target[off[0]]) ||
     actual[off[0]].replace(/(.)\1/g,'$1')===target[off[0]].replace(/(.)\1/g,'$1')) &&
     !['went','saw','wrote','flew','led','did','had','was','were','knew','took','bought','sent','made','gone','broke'].includes(last))
    return 'Возможная опечатка в «'+actual[off[0]]+'». Проверьте написание «'+target[off[0]]+'». По одной опечатке нельзя судить о выборе времени.';
  if(a===b && last!==verb && (sameSize || q.type==='fix')) {
    if(b==='did') return 'Прошедшее время уже выражено в did. После него нужна начальная форма «'+verb+'» вместо «'+last+'».';
    if(b==='does'||b==='do') return 'После '+b+' нужна начальная форма «'+verb+'» без окончания -s.';
    if((b==='have'||b==='has') && q.tense==='present-perfect') return 'После '+b+' требуется третья форма глагола (V3). Здесь это «'+verb+'».';
    if(b==='will' || key.includes('going to ')) return 'Проверьте форму смыслового глагола. Нужен инфинитив «'+verb+'» без окончания.';
    if(q.tense==='present-continuous') return 'Действие в процессе требует формы на -ing. Здесь нужно «'+verb+'».';
  }
  if(q.tense==='past-simple' && aux.test(a) && ['have','has'].includes(a))
    return 'Have или has с причастием связывает событие с настоящим. В условии задан завершённый момент прошлого.';
  if(q.tense==='present-perfect' && /^(did|was|were)$/.test(a))
    return 'Эта форма уводит событие в закончившийся период. В образце важна связь с настоящим.';
  return 'Сверьте ответ с образцом. В этом контексте нужна форма «'+q.acceptedAnswers[0]+'».';
}

export function grade(q,raw) {
  if(q.options.length) {
    const selected=q.options.find(o=>o.id===raw);
    return {answer:selected?.text??raw,correct:q.correctOptionIds.includes(raw),note:q.wrongFeedbackRu[raw]||''};
  }
  const key=clean(q.acceptedAnswers[0]), typed=fragment(q,raw,key);
  const correct=q.acceptedAnswers.some(x=>expand(x,key)===typed);
  if(correct) return {answer:raw,correct,note:''};
  const alternative=alternatives(q,key).find(([value])=>value===typed);
  return {answer:raw,correct:!!alternative,note:alternative?.[1]??diagnose(q,typed,key)};
}
