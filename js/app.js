import {bank,topics,formats,skills} from './questions.js';
import {defaults,validate,filterBank,begin,advance,submit,stats,shuffle} from './engine.js';
import {load,save,reset,storageReady} from './storage.js';
import {icon,timeline} from './graphics.js';

const $=sel=>document.querySelector(sel);
const app=$('#app'), modal=$('#modal');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(action,label,cls='secondary',attrs='')=>`<button type="button" class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const iconBtn=(action,name,label)=>button(action,icon(name,21),'icon-btn',`title="${label}" aria-label="${label}"`);
const primary=(action,label,attrs='')=>button(action,label+icon('arrow',22),'primary',attrs);
const mono=n=>String(n).padStart(2,'0');
const formNames={affirmative:'Statements',negative:'Negatives',question:'Questions'};
const tenses=Object.fromEntries(Object.entries(topics).map(([k,value])=>[k,value[0]]));
const names=ids=>ids.map(id=>tenses[id]).join(' · ');
const skillName=q=>skills[q.skill]?.label||'Задание преподавателя';
const invalid=validate(bank);
if(invalid.length) throw Error(invalid.join('\n'));

let profile=load();
profile.custom=profile.custom.filter(q=>{try{return !validate([q]).length;}catch{return false;}});
let items=[...profile.custom,...bank];
const lookup=id=>items.find(q=>q.id===id);
let session=profile.session;
if(session && (!session.primary?.every(lookup)||(!session.done&&!lookup(session.active?.id)))) session=null;
let page=session?(session.done?'profile':'training'):'home';
let pendingStart=null;
let audioContext=null;
function beep(freq=520) {
  if(!profile.sound || !window.AudioContext) return;
  try {
    audioContext??=new AudioContext();
    const t=audioContext.currentTime, tone=audioContext.createOscillator(), gain=audioContext.createGain();
    tone.frequency.value=freq;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.035,t+.014);
    gain.gain.exponentialRampToValueAtTime(.0001,t+.18);
    tone.connect(gain).connect(audioContext.destination);
    tone.start(t);
    tone.stop(t+.2);
  } catch { /* Silent operation is always available. */ }
}
function persist() {
  profile.session=session;
  save(profile);
  $('#notice').hidden=storageReady();
}
function showDialog(title,content,wide=false) {
  modal.className=wide?'wide':'';
  modal.innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2>${iconBtn('close','close','Close')}</div>${content}`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('[data-action="close"]').focus({preventScroll:true});
}
function header() {
  const logo=button('home','<img src="./assets/mark.svg" width="40" height="40" alt="">TIME CONTROL','brand','aria-label="Time Control home"');
  const sound=iconBtn('sound',profile.sound?'sound':'mute',profile.sound?'Mute sound':'Enable sound');
  $('#header').innerHTML=logo+`<nav aria-label="Main">${page==='training'?button('home',icon('pause',18)+'Pause','quiet'):button('guide',icon('book')+'<span>Grammar guide</span>','quiet guide-link','aria-label="Grammar guide"')}
    <span class="divider"></span>${sound}${iconBtn('settings','sliders','Settings')}</nav>`;
  $('#footer').innerHTML=`
    ${button('help',icon('help',18)+'How it works','quiet')}
    <a class="channel" href="https://t.me/cherryladyenglish" target="_blank" rel="noopener noreferrer"
       aria-label="@cherryladyenglish on Telegram (opens in a new tab)">
      ${icon('telegram',19)}@cherryladyenglish
    </a>
    <span class="clock"><i></i>Local time <time></time></span>`;
  tick();
}
function tick() {
  const el=$('time');
  if(el) el.textContent=new Date().toTimeString().slice(0,8);
}
setInterval(tick,1000);

function home() {
  const resume=session&&!session.done;
  const count=resume?stats(session).main.length:0;
  return `<section class="landing">
    <div class="intro">
      <div class="eyebrow"><i></i>English grammar <b>•</b> A2–B1<i></i></div>
      <h1>The Grammar Timeline</h1>
      <p>Master English tenses through real-life situations.</p>
    </div>
    ${timeline(true)}
    <div class="launch">
      ${primary(resume?'resume':'start',resume?'Resume training':'Start training')}
      <div class="meta">${resume?icon('stack',17)+count+' of '+session.primary.length+' tasks <b>·</b> '+esc(session.mode):icon('shuffle',17)+'Mixed tenses <b>·</b> 20 tasks'}</div>
    </div>
    <div class="modes">
      ${button('focus',icon('focus',23)+'Focus mode','mode')}
      ${button('review',icon('history',23)+'Review mistakes'+(profile.mistakes.length?'<span class="badge">'+profile.mistakes.length+'</span>':''),'mode')}
      ${button('teacher',icon('teacher',24)+'Teacher’s mode','mode')}
    </div>
    ${resume?button('start','Start a new session','link'):session?.done?button('profile','View last profile '+icon('arrow',17),'link'):''}
  </section>`;
}
function navigate(where,focus=true) {
  page=where;
  if(modal.open) modal.close();
  document.body.dataset.page=page;
  header();
  app.innerHTML=page==='home'?home():page==='training'?training():results();
  $('#notice').hidden=storageReady();
  window.scrollTo(0,0);
  if(focus) {
    const target=app.querySelector('h1');
    target.tabIndex=-1;
    target.focus({preventScroll:true});
  }
  if(page==='training' && session.checked) reveal();
}

function start(settings=defaults,mode='Mixed practice',subset=null,confirmed=false) {
  if(!confirmed && session && !session.done && session.history.length) {
    pendingStart=()=>start(settings,mode,subset,true);
    showDialog('Start a new session?',`<p lang="ru">Новая тренировка заменит текущую. Список ошибок и настройки сохранятся.</p><div class="actions">${button('resume','Resume training')}${primary('confirm','Start new')}</div>`);
    return;
  }
  session=begin(items,settings,mode,subset);
  persist();
  navigate('training');
}

function guide(era=null) {
  const groups=[['past-simple','present-perfect'],['present-simple','present-continuous'],['future-simple','going-to']];
  const set=era===null?groups.flat():groups[era];
  const title=era===null?'Grammar guide':['Past','Present','Future'][era];
  const contrast=[
    'Past Simple помещает событие в закончившийся период. Present Perfect показывает, как прошлое связано с настоящим.',
    'Сравните постоянный распорядок и временное изменение. Для состояния вроде know обычно подходит простая форма.',
    'Will часто передаёт решение в момент речи. Be going to подчёркивает заранее сложившийся план или признаки. Иногда допустимы обе формы с разным акцентом.'
  ];
  showDialog(title,`<div class="guide">${set.map((id,i)=>`<section><h3>${topics[id][0]}</h3><p lang="ru">${topics[id][2]}</p><strong>${topics[id][3]}</strong>
    <small>${({ 'present-simple':'V / V-s · do / does + V','present-continuous':'am / is / are + V-ing','future-simple':'will + V','going-to':'am / is / are going to + V','past-simple':'V2 · did + V · was / were','present-perfect':'have / has + V3' })[id]}</small></section>
    ${i%2?`<p class="hint" lang="ru">${contrast[era??Math.floor(i/2)]}</p>`:''}`).join('')}</div>
    <div class="actions">${primary('focus','Focus mode',`data-set="${set.join(',')}"`)}</div>`);
}
function help() {
  showDialog('How it works',`<div class="copy" lang="ru">
    <p>Выберите <strong>Start training</strong> для смешанной сессии из 20 заданий или настройте темы в <strong>Focus mode</strong>. На стартовой шкале можно открыть примеры для каждого периода.</p>
    <p>Отметьте ответ или введите пропущенные слова. В <strong>Fix the mistake</strong> перепишите предложение с одной исправленной ошибкой. Для будущего выбирайте форму, которая точнее передаёт намерение говорящего.</p>
    <p>Нажмите <strong>Check answer</strong>. Шкала покажет смысл времени, а Grammar Insight объяснит выбор. Кнопка <strong>Continue</strong> появится только после проверки.</p>
    <p>Каждый освоенный пример восстанавливает сегмент. После ошибки похожий пример появится через 3–5 других заданий, если хватит вопросов. На один навык даётся до трёх повторов. В профиле точность считается по первым попыткам.</p>
    <p><strong>Tab</strong> перемещает фокус, стрелки меняют вариант, <strong>Enter</strong> проверяет ответ или продолжает занятие. <strong>Esc</strong> закрывает окно.</p>
  </div>${button('close','Got it','primary')}`);
}
function settings() {
  showDialog('Settings',`
    <div class="setting-row">Sound effects ${button('toggle-sound',profile.sound?'On':'Off','segment','role="switch" aria-label="Sound effects" aria-checked="'+profile.sound+'"')}</div>
    <div class="setting-row">Progress <span>${storageReady()?'Saved on this device':'In memory only'}</span></div>
    <p lang="ru">Сброс удалит текущую сессию, ошибки, настройки и ваши задания на этом устройстве.</p>
    ${button('reset','Reset all data','secondary danger')}`);
}

function checks(name,labels,selected) {
  return `<div class="chips">${Object.entries(labels).map(([key,label])=>`<label><input type="checkbox" name="${name}" value="${key}" ${selected.includes(key)?'checked':''}><span>${label}</span></label>`).join('')}</div>`;
}
function radios(name,values,selected) {
  return `<div class="chips">${Object.entries(values).map(([key,label])=>`<label><input type="radio" name="${name}" value="${key}" ${String(selected)===key?'checked':''}><span>${label}</span></label>`).join('')}</div>`;
}
function config(teacher,selection) {
  const s=teacher?(profile.settings??defaults):{...defaults,tenses:selection??[]};
  const pairs=[['present-simple','present-continuous'],['past-simple','present-perfect'],['future-simple','going-to']];
  showDialog(teacher?'Teacher’s mode':'Focus mode',`<form id="config" data-mode="${teacher?'teacher':'focus'}">
    <fieldset><legend>${teacher?'Tenses':'Select one or more topics'}</legend>${checks('tenses',tenses,s.tenses)}</fieldset>
    ${teacher?`
      <fieldset><legend>Level</legend>${radios('level',{mixed:'Mixed',A2:'A2',B1:'B1'},s.level)}</fieldset>
      <fieldset><legend>Task types</legend>${checks('types',formats,s.types)}</fieldset>
      <fieldset><legend>Sentence form</legend>${radios('form',{mixed:'Mixed',...formNames},s.form)}</fieldset>
      <label class="toggle"><input type="checkbox" name="repeat" ${s.repeat?'checked':''}>Repeat mistakes</label>
      ${button('custom',icon('plus',18)+'Add a task'+(profile.custom.length?' ('+profile.custom.length+' saved)':''),'link')}
    `:`<fieldset><legend>Compare a pair</legend><div class="pairs">${pairs.map(pair=>button('pair',names(pair)+icon('arrow',17),'quiet',`data-set="${pair.join(',')}"`)).join('')}</div></fieldset>`}
    <fieldset><legend>Number of tasks</legend>${radios('count',{10:10,15:15,20:20,30:30},s.count)}</fieldset>
    <div class="config-bottom"><div id="available" role="status"></div><button type="submit" class="primary">Start training ${icon('arrow')}</button></div>
  </form>`,true);
  updateConfig();
}
function readConfig() {
  const form=$('#config'), values=new FormData(form);
  const teacher=form.dataset.mode==='teacher';
  return {...defaults,tenses:values.getAll('tenses'),count:+values.get('count'),...(teacher?{
    level:values.get('level'),form:values.get('form'),repeat:values.has('repeat'),types:values.getAll('types')
  }:{})};
}
function updateConfig() {
  const s=readConfig(), teacher=$('#config').dataset.mode==='teacher';
  if(teacher) {profile.settings=s;persist();}
  const n=filterBank(items,s).length;
  $('#config [type=submit]').disabled=n<s.count;
  $('#available').innerHTML=!s.tenses.length||!s.types.length?'Select at least one topic and task type.':
    n===0?'No matching tasks. Please widen your selection.':
    n<s.count?`<span lang="ru">Подходит заданий — ${n}. Уменьшите количество или расширьте выбор.</span> ${button('short','Start with '+n,'link')}`:
    n+' tasks available';
  for(const btn of modal.querySelectorAll('[data-action=pair]')) btn.setAttribute('aria-pressed',String(s.tenses.length===2&&btn.dataset.set.split(',').every(t=>s.tenses.includes(t))));
}
function runConfig(short=false) {
  const s=readConfig(), n=filterBank(items,s).length;
  if(short) s.count=n;
  if(n && n>=s.count) start(s,$('#config').dataset.mode==='teacher'?'Teacher’s mode':'Focus mode');
}
function custom() {
  const select=(name,labels)=>`<select name="${name}">${Object.entries(labels).map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>`;
  showDialog('Add a task',`<form id="custom">
    <div class="fields"><label>Topic${select('tense',tenses)}</label><label>Level${select('difficulty',{A2:'A2',B1:'B1'})}</label><label>Form${select('form',formNames)}</label></div>
    <label>Skill for follow-up practice<select name="skill" lang="ru"></select></label>
    <label>Context<input name="context" maxlength="400" required></label>
    <label>Sentence with one ___ gap<input name="prompt" maxlength="400" placeholder="I ___ the last train yesterday." required></label>
    <p>Choose the correct answer and explain each option in Russian.</p>
    ${[0,1,2,3].map(i=>`<div class="custom-option"><input type="radio" name="key" value="${i}" aria-label="Option ${i+1} is correct" ${i===0?'checked':''}><input aria-label="Option ${i+1}" placeholder="Option ${i+1}" name="opt" maxlength="120" required><textarea aria-label="Explanation ${i+1}" lang="ru" name="notes" rows="2" maxlength="900" required placeholder="Объяснение"></textarea></div>`).join('')}
    <p class="warning" role="alert"></p>
    <div class="actions">${button('teacher','Back')}<button class="primary" type="submit">Save task</button></div>
  </form>`,true);
  updateSkills();
}
function updateSkills() {
  const tense=$('#custom [name=tense]').value;
  const ids=new Set(bank.filter(q=>q.tense===tense).map(q=>q.skill));
  $('#custom [name=skill]').innerHTML=[...ids].map(id=>`<option value="${id}">${skills[id].label}</option>`).join('');
}
function saveTask(form) {
  const data=new FormData(form), get=k=>data.get(k).trim();
  const options=data.getAll('opt').map((v,i)=>({id:'abcd'[i],text:v.trim()}));
  const notes=data.getAll('notes').map(n=>n.trim());
  const key=+get('key'), correct=options[key], tense=get('tense'), prompt=get('prompt');
  const skill=get('skill');
  const q={id:'custom-'+Date.now(),type:'choice',custom:true,tense,skill,
    difficulty:get('difficulty'),form:get('form'),context:get('context'),frame:prompt,prompt,options,
    fullSentence:prompt.replace('___',()=>correct.text),correctOptionIds:[correct.id],acceptedAnswers:[correct.text],
    explanationRu:notes[key],wrongFeedbackRu:Object.fromEntries(options.filter(o=>o!==correct).map(o=>[o.id,notes[options.indexOf(o)]])),
    timelineMode:topics[tense][1],formula:''};
  if(validate([q]).length || !q.context || items.some(item=>item.prompt===q.prompt) || /_{4}/.test(prompt)) {
    $('#custom .warning').textContent='Use one ___ gap, a new sentence, four distinct options and a comment for each.';
    return;
  }
  profile.custom.unshift(q);
  items.unshift(q);
  const s=profile.settings??defaults;
  profile.settings={...s,tenses:[...new Set([...s.tenses,tense])],types:[...new Set([...s.types,'choice'])],
    level:s.level===q.difficulty?s.level:'mixed',form:s.form===q.form?s.form:'mixed'};
  persist();
  config(true);
}
function scene(q) {
  const text=(q.fullSentence+' '+q.context).toLowerCase();
  if(/train|station|tram |ticket|platform/.test(text)) return 4;
  if(/city|cities|neighbou?rhood|bike|car |taxi|driver|hotel|van |commute|morning|bus |street|walk |outside|building|road/.test(text)) return 5;
  if(/ride|plane|luggage|trip|travel|airport|flight|fly|abroad|journey|warsaw|rome|japan|portugal|berlin|helicopter|countries/.test(text)) return 1;
  if(/café|rain|grocer|sales?|shop|soup|coffee|restaurant|match|milk|menu|street|bread|waiter|park|store|cash|drink|client/.test(text)) return 2;
  if(/carpet|kitchen|flat|own|home|room|desk|window|building|rent|friend|dog|sofa|book|neighbour|house|apartment|family|washing|door|lamp|shelve/.test(text)) return 3;
  return 0;
}
function training() {
  const q=lookup(session.active.id), summary=stats(session);
  const isFix=q.type==='fix', isDialogue=q.type==='dialogue';
  const label=session.active.retry?'Retry '+(summary.repeats+Number(!session.checked)):'Task '+mono(session.cursor)+' / '+mono(session.primary.length);
  const prompt=esc(q.prompt).replace('___','<span class="blank">___</span>');
  return `<section class="work">
    <article class="exercise">
      <div id="landscape" class="landscape scene${scene(q)}">${session.checked?'':timeline()}</div>
      <div class="exercise-body">
        <div class="exercise-title"><span class="kicker">${label}</span><h1>${formats[q.type]}</h1></div>
        <div class="question">
          ${q.context?`<p class="context">${isDialogue?'<span class="speaker">A</span>':''}${esc(q.context)}</p>`:''}
          <p class="prompt ${q.type}" ${q.type==='situation'?'lang="ru"':''}>${isDialogue?'<span class="speaker">B</span>':''}${prompt} ${!isFix&&q.cue?`<span class="cue">(${esc(q.cue)})</span>`:''}</p>
        </div>
        <form id="answer">
          ${q.options.length?`
            <p class="instruction">Choose the best fit for this context.</p>
            <div class="options" role="radiogroup" aria-label="Answers">
              ${session.active.order.map((id,i)=>{
                const o=q.options.find(x=>x.id===id);
                return `<label class="option"><input type="radio" name="answer" value="${id}" ${session.draft===id?'checked':''}><span><b>${'ABCDEF'[i]}</b>${esc(o.text)}</span></label>`;
              }).join('')}
            </div>`:`
            <label class="instruction" for="entry">${isFix?'Rewrite the sentence with one correction.':'Complete the gap using the words in brackets.'}</label>
            <input id="entry" name="answer" maxlength="500" spellcheck="false" autocomplete="off" autocorrect="off" placeholder="${isFix?'Corrected sentence':'Type your answer'}" value="${esc(session.draft)}">`}
          <div class="submit-row"><button type="submit" class="primary" ${session.draft.trim()?'':'disabled'}>Check answer ${icon('check')}</button></div>
        </form>
        <div id="feedback" aria-live="polite" aria-atomic="true"></div>
      </div>
    </article>
    <aside class="progress">
      <div class="progress-head"><span class="kicker">${esc(session.mode)}</span><strong>${summary.main.length} <small>/ ${session.primary.length}</small></strong></div>
      <div class="segments" role="img" aria-label="${summary.mastered} of ${session.primary.length} segments restored">
        ${session.primary.map((id,i)=>`<i class="${summary.main[i]?.correct||summary.fixed.has(id)?'lit':summary.main[i]?'miss':''}"></i>`).join('')}
      </div>
      <div class="counts"><span>Restored <b>${summary.mastered}</b></span><span>Retries <b>${summary.repeats}</b></span></div>
      ${session.mode==='Focus mode'?'<p class="focus-topics">'+esc(names(session.settings.tenses))+'</p>':''}
      ${button('finish','Finish session','link')}
    </aside>
  </section>`;
}
function reveal() {
  const r=session.history.at(-1),q=lookup(r.id);
  const feedback=$('#feedback');
  feedback.innerHTML=`<section tabindex="-1" class="insight ${r.correct?'correct':'wrong'}">
    <div class="insight-title"><h2>${icon('bulb',21)}Grammar Insight</h2><strong>${icon(r.correct?'check':'info',17)}${r.correct?(r.note?'Accepted':'Correct'):'Needs review'}</strong></div>
    ${!r.correct||r.note?'<p class="your">Your answer <b>'+esc(r.answer)+'</b></p>':''}
    <p class="example">${esc(q.fullSentence)}</p><h3>${topics[q.tense][0]}</h3>
    ${timeline(false,q.timelineMode)}
    <div lang="ru">${r.note?'<p>'+esc(r.note)+'</p>':''}<p>${esc(q.explanationRu)}</p></div>
    ${q.formula?'<div class="formula">'+esc(q.formula)+'</div>':''}
    </section><div class="submit-row">${primary('continue','Continue')}</div>`;
  for(const field of $('#answer').elements) {
    field.disabled=true;
    if(field.type==='radio') {
      if(q.correctOptionIds.includes(field.value)) field.parentNode.classList.add('valid');
      else if(field.checked) field.parentNode.classList.add('invalid');
    }
  }
  $('#answer .submit-row').hidden=true;
  const panel=$('.insight');
  panel.focus({preventScroll:true});
  const rect=feedback.getBoundingClientRect();
  if(rect.bottom>innerHeight-12 || rect.top<0) feedback.scrollIntoView({block:rect.height>innerHeight-32?'start':'end'});
}
function checkAnswer() {
  if(!submit(session,session.draft,items)) return;
  const r=session.history.at(-1);
  if(!r.correct && !r.retry) profile.mistakes=[...new Set([r.id,...profile.mistakes])];
  if(r.correct) profile.mistakes=profile.mistakes.filter(id=>id!==r.origin && id!==r.id);
  persist();
  beep(r.correct?700:310);
  app.innerHTML=training();
  reveal();
}
function results() {
  const data=stats(session);
  const mistakes=session.history.filter(x=>!x.correct);
  const weak=[...new Set(data.errors.map(x=>skillName(lookup(x.id))))];
  return `<section class="summary">
    <div class="report-title"><span class="kicker">${esc(session.mode)}</span><h1>Grammar Profile</h1></div>
    <div class="numbers">
      <strong>${data.accuracy}% <small>First-try accuracy</small></strong>
      <strong>${data.main.length} / ${session.primary.length} <small>Tasks completed</small></strong>
      <strong>${data.fixed.size} <small>Corrected mistakes</small></strong>
      <strong>${data.repeats} <small>Retries</small></strong>
    </div>
    <div class="report-grid">
      <section><h2>First attempts</h2>
      ${data.byTopic.map(({tense,total,right})=>`<div class="bar"><span>${topics[tense][0]}</span><span class="track"><i style="width:${total?100*right/total:0}%"></i></span><span>${total?right+' / '+total:'<span lang="ru">нет данных</span>'}</span></div>`).join('')}
      </section>
      <section><h2>Skills to practise</h2>
      ${weak.length?`<ul lang="ru">${[...new Set(data.errors.map(a=>a.skill))].map(id=>{
        const q=lookup(data.errors.find(a=>a.skill===id).id);
        return `<li>${esc(skillName(q))}<small>${esc(q.formula||tenses[q.tense])}</small></li>`;
      }).join('')}</ul>`:'<p lang="ru">Все основные задания выполнены с первой попытки.</p>'}
      </section>
    </div>
    ${mistakes.length?`<h2>Mistake log</h2>
      ${mistakes.map((r,i)=>{
        const q=lookup(r.id);
        return `<details class="log"><summary><span>${mono(i+1)}</span> ${esc(q.prompt)} ${icon('down',17)}</summary>
          <div>${q.context?'<p>'+esc(q.context)+'</p>':''}
          <p class="your">${r.retry?'Retry':'Your answer'} <b>${esc(r.answer)}</b></p>
          <p class="example">${esc(q.fullSentence)}</p><h3>${tenses[q.tense]}${data.fixed.has(r.origin)?' · Corrected':''}</h3>
          <p lang="ru">${esc(r.note)} ${esc(q.explanationRu)}</p></div></details>`;
      }).join('')}` :''}
    <div class="actions">
      ${button('review-last','Review my mistakes','secondary',mistakes.length?'':'disabled')}
      ${button('weak','Train weak areas','secondary',weak.length?'':'disabled')}
      ${primary('again','Start again')}
    </div>
  </section>`;
}

function practise(mode) {
  const data=session?stats(session):null;
  let pool;
  if(mode==='review') pool=profile.mistakes.map(lookup).filter(Boolean);
  if(mode==='review-last') pool=session.history.filter(a=>!a.correct).map(a=>lookup(a.id));
  if(mode==='weak') {
    const ids=new Set(data.errors.map(a=>a.skill));
    const unseen=items.filter(q=>ids.has(q.skill)&&!session.history.some(a=>a.id===q.id));
    pool=unseen.length?unseen:data.errors.map(a=>lookup(a.id));
  }
  if(!pool.length) {
    showDialog('Review mistakes',`<p lang="ru">Пока нет ошибок для повторения. Здесь появятся задания, с которыми возникли трудности.</p>${primary('start','Start training')}`);
    return;
  }
  const count=mode==='weak'?Math.min(20,pool.length):pool.length;
  start({...defaults,count},mode==='weak'?'Weak areas':'Review mistakes',pool);
}

function finish() {
  if(!session.history.length) {navigate('home');return;}
  showDialog('Finish session?',`<p lang="ru">В профиль войдут только выполненные задания. Продолжить эту сессию после завершения будет нельзя.</p><div class="actions">${button('close','Keep training')}${primary('end','View profile')}</div>`);
}
const actions={
  home:()=>navigate('home'), resume:()=>navigate('training'),profile:()=>navigate('profile'),
  start:()=>start(),confirm:()=>pendingStart?.(),close:()=>modal.close(),
  sound:()=>{profile.sound=!profile.sound;persist();header();$('#header [data-action=sound]').focus();beep();},
  'toggle-sound':()=>{profile.sound=!profile.sound;persist();header();settings();beep();},
  settings,help,guide:()=>guide(),era:btn=>guide(+btn.dataset.id),
  focus:btn=>config(false,btn.dataset.set?.split(',')),teacher:()=>config(true),
  pair:btn=>{for(const box of modal.querySelectorAll('[name=tenses]')) box.checked=btn.dataset.set.split(',').includes(box.value);updateConfig();},
  short:()=>runConfig(true),custom,review:()=>practise('review'),'review-last':()=>practise('review-last'),weak:()=>practise('weak'),
  again:()=>start(session.settings,session.mode,['Weak areas','Review mistakes'].includes(session.mode)?session.primary.map(lookup):null),
  continue:()=>{if(!session.checked)return;advance(session,items);persist();navigate(session.done?'profile':'training');},
  finish,end:()=>{session.done=true;session.active=null;session.checked=false;session.pending=[];persist();navigate('profile');},
  reset:()=>showDialog('Reset all data?',`<p lang="ru">Все данные тренажёра на этом устройстве, включая ваши задания, будут удалены без возможности восстановления.</p><div class="actions">${button('close','Cancel')}${button('erase','Reset all data','secondary danger')}</div>`),
  erase:()=>{profile=reset();session=null;items=[...bank];navigate('home');}
};
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-action]');
  if(btn&&!btn.disabled) actions[btn.dataset.action]?.(btn);
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='config') runConfig();
  if(e.target.id==='custom') saveTask(e.target);
  if(e.target.id==='answer') checkAnswer();
});
document.addEventListener('input',e=>{
  if(e.target.form?.id==='config') updateConfig();
  if(e.target.form?.id==='custom' && e.target.name==='tense') updateSkills();
  if(e.target.form?.id==='answer' && !session.checked) {
    session.draft=e.target.value;
    $('#answer [type=submit]').disabled=!session.draft.trim();
    persist();
  }
});
document.addEventListener('keydown',e=>{
  if(modal.open || page!=='training' || e.isComposing || e.repeat || e.key!=='Enter' || e.target.closest('button')) return;
  e.preventDefault();
  if(session.checked) actions.continue();
  else if(session.draft.trim()) checkAnswer();
});
modal.addEventListener('click',e=>{
  if(e.target===modal) {
    const rect=modal.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) modal.close();
  }
});
persist();
navigate(page,false);
