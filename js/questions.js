export const topics = {
  'present-simple':     ['Present Simple', 'habit', 'Регулярные действия, факты и состояния', 'I work from home on Fridays.'],
  'present-continuous': ['Present Continuous', 'process', 'Действие в процессе или временная ситуация', 'I am working from home this week.'],
  'future-simple':      ['Future Simple (will)', 'will', 'Решение в момент речи, обещание или мнение о будущем', 'I’ll call a taxi for you.'],
  'going-to':           ['Be going to', 'plan', 'Уже принятое решение или прогноз по видимым признакам', 'Look at those clouds. It’s going to rain.'],
  'past-simple':        ['Past Simple', 'past', 'Событие или состояние в завершённом прошлом', 'We moved here in May.'],
  'present-perfect':    ['Present Perfect', 'link', 'Опыт, результат к настоящему моменту или связь с ним', 'We have lived here for five years.']
};
export const formats = {
  choice: 'Choose the correct form', complete: 'Complete the sentence',
  situation: 'Read the situation', fix: 'Fix the mistake', dialogue: 'Mini-dialogue'
};
export const skills = {};
export const bank = [];
const codes = {c:'choice', w:'complete', s:'situation', f:'fix', d:'dialogue'};
const meanings = {
  'present-simple':'Present Simple передаёт обычный порядок вещей или факт.',
  'present-continuous':'Present Continuous показывает действие в процессе или временную ситуацию.',
  'future-simple':'Will часто выражает обещание, мгновенное решение или личный прогноз.',
  'going-to':'Be going to подчёркивает прежнее намерение или признаки будущего события.',
  'past-simple':'Past Simple помещает событие в закончившийся период прошлого.',
  'present-perfect':'Present Perfect связывает предшествующий опыт или результат с настоящим.'
};
const counts = {};
const contrast = {
  routine:'Условие спрашивает о том, что постоянно повторяется.',
  'do-does':'Нужно уточнить или отрицать обычный порядок вещей.',
  states:'Здесь интересует состояние или свойство в настоящем.',
  'in-progress':'В условии действие уже началось и сейчас продолжается.',
  temporary:'В этой ситуации важно подчеркнуть временный характер изменений.',
  inversion:'Условие касается того, идёт ли процесс прямо сейчас.',
  decision:'Решение здесь возникает непосредственно в ответ на новую ситуацию.',
  promise:'Здесь собеседник ждёт именно обещания.',
  opinion:'Нужен нейтральный прогноз, основанный на личном мнении.',
  intention:'По условию говорящий уже всё обдумал и сообщает о своём намерении.',
  evidence:'Здесь важно связать прогноз с тем, что уже можно наблюдать.',
  'plan-question':'В этом примере нужно подчеркнуть наличие или отсутствие намерения.',
  'past-event':'В условии указан уже завершившийся период.',
  did:'Здесь уточняют или отрицают действие в конкретном прошлом.',
  'was-were':'Здесь речь о состоянии в определённый момент прошлого.',
  experience:'Условие касается накопленного к настоящему моменту опыта.',
  result:'По условию нужно выделить результат, важный именно сейчас.',
  duration:'Здесь нужно охватить период от начала состояния до сегодняшнего дня.'
};
// Each line is an authored item. The brackets mark the answer and the cue (or the original error).
function group(tense, prefix, skill, label, formula, rows) {
  skills[skill] = {label, formula};
  for (const row of rows.trim().split('\n')) {
    const [code, context, marked, explanationRu, ...pairs] = row.split('|');
    const type = codes[code[0]];
    const [match, answer, cue=''] = marked.match(/\[([^\]:]+)(?::([^\]]+))?\]/);
    const fullSentence = marked.replace(match, answer);
    const prompt = type === 'situation' ? context : marked.replace(match, type === 'fix' ? cue : '___');
    const form = fullSentence.endsWith('?') ? 'question' :
      /\b(not|never|no longer)\b/i.test(fullSentence) ? 'negative' : 'affirmative';
    const options = [], wrongFeedbackRu = {};
    if (type === 'choice') {
      options.push({id:'a', text:answer});
      for (let i=0; i<pairs.length; i+=2) {
        const id = 'bcd'[i/2];
        options.push({id, text:pairs[i]});
        wrongFeedbackRu[id] = pairs[i+1];
      }
    }
    if (type === 'situation') {
      for (const [id,[text]] of Object.entries(topics)) {
        options.push({id, text});
        if (id !== tense) wrongFeedbackRu[id] = meanings[id] + ' ' + contrast[skill];
      }
    }
    counts[prefix] = (counts[prefix] || 0) + 1;
    bank.push({
      id: prefix+'-'+String(counts[prefix]).padStart(3,'0'), tense, skill,
      difficulty: code[1]==='a'?'A2':'B1', type, form, context:type==='situation'?'':context,
      prompt, cue, options, correctOptionIds:type==='situation'?[tense]:type==='choice'?['a']:[],
      acceptedAnswers:type==='situation'?[topics[tense][0]]:[answer], fullSentence,
      explanationRu, wrongFeedbackRu, timelineMode:topics[tense][1], formula,
      frame:marked.replace(match,'___')
    });
  }
}

group('present-simple','ps','routine','Регулярные действия','I / you / we / they + V · he / she / it + V-s',`
ca|This is his normal working day.|Omar [starts] work at nine.|Описан постоянный график Омара. Подлежащее можно заменить на he, поэтому к start добавляем -s.|start|С одним человеком в третьем лице нужна форма starts.|is starting|Эта форма выделила бы процесс или временное изменение графика.|started|Started отнесло бы начало работы в прошлое. Здесь график действует сейчас.
cb|The backup runs automatically. This is a permanent setting.|The app [copies] my files every night.|Так работает приложение по умолчанию. В copy после согласной меняем y на i и добавляем -es.|copy|The app заменяется на it. Нужна форма третьего лица.|is copying|Так можно описать копирование в процессе. Здесь описана постоянная функция.|copied|Copied описывает прошлую работу программы, а настройка действует и сейчас.
wa|This is our regular route.|We [take:take] the tram to the office.|Мы ездим так постоянно. После we начальная форма take остаётся без окончания.
wa|It is part of her job.|Ana [checks:check] every order before lunch.|Проверка заказов входит в обязанности Аны. С Ana глагол получает -s.
wb|This is the standard cleaning routine.|The machine [washes:wash] the cups twice a day.|У машины постоянный цикл. После -sh в третьем лице добавляется -es.
fa|Describe the usual service.|The hotel [offers:offer] free parking to guests.|Отель предоставляет эту услугу постоянно. В единственном числе the hotel требует offers.
fb|This is a permanent shift pattern.|My colleagues [finish:finishes] at six on Fridays.|Речь о повторяющихся пятницах. Colleagues во множественном числе, поэтому у finish нет окончания -es.
da|How do you normally get to the station?|I [walk:walk] there.|Ответ описывает обычный маршрут. С I используем walk без -s.
db|What does Leo do after every sales call?|He [writes:write] a short report.|Написание отчёта повторяется после каждого звонка. В ответе с he показатель третьего лица стоит на writes.
db|How often do the buses run on a normal weekday?|They [run:run] every ten minutes.|Интервал движения — часть расписания. Подлежащему they соответствует run.
sa|Расскажите о своей обычной привычке заказывать продукты каждую субботу.|I [order] groceries every Saturday.|Заказ повторяется каждую неделю. Мы описываем привычку без привязки к отдельной субботе.
sb|Объясните постоянный порядок работы бюро. Менеджер лично встречает каждого клиента.|Our manager [greets] every client in person.|Встреча клиентов — стандартная обязанность. Our manager соответствует he или she, поэтому greets.
`);
group('present-simple','ps','do-does','Вопросы и отрицания в обычных ситуациях','Do / Does + subject + V? · do / does not + V',`
ca|You want to know the shop’s usual policy.|[Does] this shop accept cash?|Спрашиваем о постоянном правиле магазина. С this shop вопрос начинается с does, а accept остаётся в начальной форме.|Do|Do подходит для they или you. This shop — единственное число.|Is|После is нельзя поставить accept в начальной форме в таком вопросе.|Did|Did относит правило к прошлому, а покупателя интересует действующее правило.
cb|It is a fixed rule at this company.|We [do not share] passwords.|Правило относится ко всем сотрудникам. Для отрицания с we используем do not и начальную форму share.|does not share|Does согласуется с he, she или it, а здесь we.|are not sharing|Эта форма подчёркивала бы временное поведение, а речь о постоянной политике.|did not share|Так можно рассказать, что произошло раньше. Правило действует сейчас.
wa|Ask about a regular habit.|[Do you travel:you / travel] for work every month?|В вопросе о частоте поездок ставим do перед you. У travel нет окончания.
wb|Ask about his normal commute.|How [does Ben get:Ben / get] to work?|После how следует does, затем Ben и начальная форма get. Третье лицо уже выражено в does.
wa|This is her usual preference.|Nora [does not drink:not / drink] coffee.|Привычный отказ от кофе передаём через does not. В drink второе окончание не нужно.
fa|Ask about the usual opening time.|[Does this branch open:Do this branch open] at eight on weekdays?|This branch обозначает одно отделение. Ставим does перед подлежащим и оставляем open без -s.
fb|This is the standard delivery area.|The store [does not deliver:does not delivers] outside the city.|В отрицании за согласование отвечает does. У deliver после него нет -s.
da|Do your neighbours own a car?|No, they [do not own:not / own] a car.|Для отрицания владения с they нужны do и not перед own.
db|I usually pay online.|[Does your partner pay:your partner / pay] online too?|Интересуемся такой же привычкой у одного человека. Does ставится перед your partner, pay идёт после него.
db|Is delivery included as a rule?|No, the price [does not include:not / include] delivery.|Обсуждается состав цены. The price требует does, затем идут not и include.
sa|Спросите, берёт ли коллега обычно обед из дома.|[Do you bring] lunch from home most days?|Вопрос касается обычного поведения. Для you выносим do в начало.
sb|Расскажите о постоянном ограничении сервиса. Он не принимает карты иностранных банков.|The service [does not accept] cards from foreign banks.|Это действующее условие. После does not используем accept без -s.
`);
group('present-simple','ps','states','Факты и состояния','I / you / we / they + V · he / she / it + V-s',`
ca|Talk about the current owner.|This flat [belongs] to my aunt.|Belong выражает принадлежность. Для текущего состояния квартиры нужна простая форма с -s.|is belonging|Принадлежность обычно не описывают как разворачивающееся действие.|belong|This flat соответствует it, поэтому требуется -s.|belonged|Так говорят о прежнем владельце. Вопрос о том, кому квартира принадлежит сейчас.
cb|Tell me the current price on the menu.|The soup [costs] eight euros.|Цена блюда — факт. С существительным soup используем costs.|is costing|Указанная в меню цена не является процессом с меняющимися расходами.|cost|С единственным числом в настоящем нужна форма costs. Cost также может обозначать прошлую цену.|will cost|Это цена в будущем. Мы читаем действующее меню.
wa|Here is a fact about the building.|It [has:have] two lifts.|Количество лифтов — характеристика здания. Особая форма have с it — has.
wb|Describe your current opinion.|I [agree:agree] with your suggestion.|Agree здесь передаёт позицию говорящего. Мнение выражено простой формой agree.
wb|It is a fact about my current role.|My job [involves:involve] a lot of travel.|Поездки — часть работы. Подлежащее my job в единственном числе, поэтому нужно involves.
fa|Describe what you know right now.|I [know:am knowing] the Wi-Fi password.|Знание пароля — состояние. У know в этом значении обычно нет длительной формы.
fb|This is a fact about our building.|The rooms [have:has] large windows.|Окна — постоянная характеристика комнат. Во множественном числе нужна форма have.
da|Can I help you with the map?|Thanks, I [need:need] directions to the airport.|Need означает текущую потребность. В этом значении достаточно простой формы.
db|Why is the office so quiet?|Everyone [prefers:prefer] to work in silence.|Речь об общем предпочтении. Хотя людей много, everyone требует глагола в единственном числе.
da|Is Mia a local?|Yes, she [knows:know] this area well.|Это знание местности, а не действие в процессе. С she к know добавляем -s.
sa|Скажите, что сейчас понимаете смысл инструкции. Передайте именно состояние понимания.|I [understand] the instructions.|Understand обозначает состояние ума, даже когда речь идёт о настоящем моменте.
sb|Спросите, принадлежит ли этот чемодан собеседнику. Вас интересует сам факт владения.|[Does this suitcase belong] to you?|Принадлежность выражаем глаголом состояния belong. Вопрос с this suitcase требует does.
`);
group('present-continuous','pc','in-progress','Действие в процессе','am / is / are + V-ing',`
ca|Please be quiet. The call is in progress.|Sam [is speaking] to a client right now.|Разговор уже начался и ещё продолжается. С Sam ставим is перед speaking.|speaks|Speaks описывает привычку или умение, а нам важен текущий звонок.|spoke|Spoke представило бы разговор как закончившийся.|are speaking|Для одного человека по имени Sam нужно is.
cb|The live map shows the van on the move.|The driver [is approaching] our street as we speak.|На карте видно движение в этот момент. The driver требует is, а approaching передаёт приближение.|approaches|Простая форма подходит для регулярного маршрута. Мы следим за движением вживую.|approached|Подъезд к улице показан как событие прошлого, хотя машина ещё в пути.|is approach|После is процесс выражается формой approaching.
wa|You can see me on the video call.|I [am wearing:wear] my new glasses right now.|Описываем вид собеседника на экране в данный момент. Для I нужна связка am.
wa|Look through the window.|Two men [are carrying:carry] a sofa upstairs.|Мужчины сейчас поднимают диван. Two men требует are, а в carrying сохраняем y.
wb|The progress bar is at 60%.|The system [is installing:install] an update.|Установка идёт и ещё не завершена. После the system ставим is и форму installing.
fa|Listen to the sound outside.|Someone [is knocking:knocking] on the door.|Стук слышен сейчас. Форме knocking нужен вспомогательный is, потому что someone согласуется с единственным числом.
fb|Watch the live feed from the warehouse.|The workers [are loading:is loading] the truck.|Погрузка в процессе. Workers — несколько людей, поэтому выбираем are.
da|Can you talk right now?|Sorry, I [am driving:drive].|Человек занят в момент звонка. В drive перед -ing убираем конечную e.
db|Why is the kitchen so noisy?|The chef [is cutting:cut] vegetables right now.|Звук связан с текущим действием повара. В cutting конечная t удваивается.
db|Where are the guests now?|They [are sitting:sit] on the terrace.|Ответ показывает, чем гости заняты в данный момент. После they нужно are, в sitting пишем две t.
sa|Опишите то, что видите из окна прямо сейчас. Курьер ставит велосипед у входа.|The courier [is parking] his bike by the entrance.|Действие происходит на глазах у говорящего. Is parking показывает его в процессе.
sb|Вы следите за трансляцией и сообщаете, что пассажиры прямо сейчас заходят на борт.|The passengers [are boarding] the plane.|Посадка ещё идёт. У passengers множественное число, поэтому перед boarding ставим are.
`);
group('present-continuous','pc','temporary','Временная ситуация','am / is / are + V-ing',`
ca|Our flat is under repair. This is only for a few days.|We [are staying] with friends for now.|Проживание у друзей ограничено временем ремонта. Формой are staying подчёркиваем временность.|stay|Stay без указания процесса звучало бы как обычное место остановки.|stayed|Stayed описывает уже завершённое пребывание.|am staying|Am согласуется с I. Для we требуется are.
cb|He normally works in sales. This month is an exception.|Luis [is helping] the support team for a few weeks.|Луис временно сменил обязанности. Длительная форма охватывает несколько недель, даже если в эту минуту он на перерыве.|helps|Простая форма представила бы помощь как обычную обязанность.|helped|Помощь отнесена к прошлому, хотя подмена ещё продолжается.|is help|Для временной работы после is нужно helping.
wa|The lift is broken this week.|We [are using:use] the stairs for the time being.|Лестница — временная замена лифту. Перед -ing в use убираем e.
wb|My office is closed for repairs this month.|I [am working:work] from a café until it reopens.|У работы из кафе есть временная граница — открытие офиса. С I ставим am working.
wb|We are halfway through a two-week trial.|Our team [is testing:test] a new payment system.|Испытание системы продолжается в течение пробного периода. Команду здесь рассматриваем как единое целое.
fa|My car is in the garage this week.|I [am taking:am take] the bus for now.|Поездки на автобусе — временная мера. К основе tak- после am добавляем -ing.
fb|Ali is away for a month.|His assistant [is running:are running] the office in his absence.|Помощник временно руководит офисом. Подлежащее his assistant в единственном числе, поэтому перед running ставим is.
da|Is that a new laptop?|No, I [am using:use] a loaner while mine is under repair.|Пользование чужим ноутбуком ограничено сроком ремонта. С I выбираем am using.
db|Why is Eva in Berlin this month?|She [is attending:attend] a short course there at the moment.|Курс идёт сейчас и скоро закончится. Используем is attending для текущего периода.
da|Is this your permanent address?|No, we [are renting:rent] this place just for the summer.|Аренда ограничена одним летом. С we длительную форму образуем через are.
sa|Вы обычно работаете в центре. Подчеркните, что только на этой неделе работаете дома.|I [am working] at home this week.|Обычный режим изменился на короткий срок. Длительная форма подчёркивает границы этого периода.
sb|Компания временно сокращает расходы, пока идёт ремонт. Опишите эту действующую сейчас меру.|The company [is cutting] costs during the renovation.|Мера действует в течение ремонта. Is cutting позволяет показать временный характер изменений.
`);
group('present-continuous','pc','inversion','Вопросы и отрицания о текущем процессе','Am / Is / Are + subject + V-ing? · am / is / are not + V-ing',`
ca|Look at the frozen screen.|The video [is not playing] right now.|Кадр застыл, воспроизведение сейчас не идёт. Для отрицания ставим not после is.|does not play|Такая форма описывала бы постоянную неполадку. Здесь оцениваем происходящее на экране.|did not play|Did относит сбой к прошлому. Кадр застыл сейчас.|are not playing|Подлежащее the video в единственном числе требует is.
cb|Ask about the noise you can hear now.|What [are they building] next door?|Нужно узнать, какое строительство идёт. После what ставим are перед they, затем building.|they are building|Таков порядок слов внутри косвенного вопроса. В прямом вопросе are идёт перед they.|do they build|Это вопрос о том, что там строят обычно.|did they build|Это вопрос о результате уже прошедшей стройки.
wa|I see you at the bus stop.|[Are you waiting:you / wait] for the bus right now?|Уточняем действие человека у остановки. Are выносим перед you, затем добавляем waiting.
wb|The camera is live.|Why [is Tom leaving:Tom / leave] the room now?|Вопрос о том, что видно на камере. После why идёт is, затем Tom и leaving.
wa|My phone is plugged in, but the battery is still at 1%.|It [is not charging:not / charge] at the moment.|Ожидаемый процесс зарядки сейчас не идёт. После it используем is not charging.
fa|Ask about the current call.|[Is Nina talking:Does Nina talking] to a customer now?|Talking уже обозначает процесс, поэтому перед Nina требуется is. Does сочетается с начальной формой.
fb|We can see the meeting room on screen.|The directors [are not listening:are not listen] to the speaker right now.|Сейчас внимание директоров отвлечено. После are not сохраняем форму listening.
da|Can I use your charger?|Sure, I [am not using:not / use] it right now.|Зарядка свободна в эту минуту. Для I ставим am, затем not и using.
db|I can hear music in the background.|[Are you watching:you / watch] a film right now?|По звуку спрашиваем о действии в момент разговора. Выносим are перед you.
db|The connection is very slow.|[Is anyone downloading:anyone / download] a large file right now?|Ищем процесс, который сейчас занимает канал. С anyone вопрос начинается с is.
sa|Спросите по телефону, печатает ли принтер документы в эту минуту.|[Is the printer printing] the documents right now?|Нужно проверить ход печати. Перед подлежащим the printer ставим is.
sb|Вы смотрите на экран и видите, что сейчас данные не передаются. Сообщите об отсутствии процесса.|The device [is not sending] any data right now.|Отрицаем передачу именно в момент наблюдения. Вспомогательный is принимает отрицание not.
`);
group('future-simple','fs','decision','Спонтанное решение','will + V',`
ca|A colleague asks for help. You decide on the spot.|I [will help] you.|Вы принимаете решение в ответ на просьбу. Для спонтанного предложения помощи здесь лучше всего подходит will help.|am going to help|Так обычно сообщают об уже сложившемся намерении. В ответе важно показать момент решения.|helped|Помощь ещё не оказана. Helped описало бы прошлое событие.|have helped|Have helped указывает на уже оказанную помощь, а здесь её только предлагают.
cb|The waiter asks for your order. You make up your mind now.|I [will have] the mushroom soup, please.|Вы выбираете блюдо в момент заказа. Вежливое I'll have передаёт этот выбор.|had|Had относится к уже съеденному блюду.|have had|Так сообщают о результате или опыте, хотя заказ только делают.|will to have|После will ставим have без частицы to.
wa|You just heard the doorbell. Offer to go.|I [will get:get] the door.|Звонок вызывает мгновенную реакцию. В выражении get the door после will сохраняем get.
wb|The printer has just stopped. You volunteer immediately.|I [will check:check] the paper tray.|Решение проверить лоток возникло из-за сбоя. Для предложения помощи выбираем will check.
wa|You change your mind at the ticket counter. Decide now.|Actually, I [will take:take] a return ticket.|Новое решение звучит прямо у кассы. После will глагол take не меняется.
fa|Someone needs a pen. You offer yours.|I [will lend:will to lend] you mine.|Предложение появляется в разговоре. Между will и lend частица to лишняя.
fb|The phone rings. You decide to answer.|I [will answer:will answering] it.|Ответ на звонок — мгновенное решение. После will нужна основа answer без -ing.
da|These bags are heavy!|Here, I [will carry:carry] one for you.|Реплика Here показывает готовность тут же помочь. Для предложения берём will carry.
db|We need someone to take notes. Any volunteers?|All right, I [will do:do] it.|Говорящий берёт задачу прямо на встрече. Для такого согласия естественно I'll do it.
db|There’s no milk left.|Oh, in that case I [will buy:buy] some on my way home.|Покупка стала решением только после новости. Слова in that case вводят реакцию на услышанное.
sa|Друг мёрзнет. Вы только что это заметили и тут же предлагаете закрыть окно.|I [will close] the window.|Предложение закрыть окно возникает в момент разговора. Обычно такую реакцию оформляют с will.
sb|Вам только что сказали, что поезд отменён. Объявите принятое в эту секунду решение взять такси.|I [will take] a taxi, then.|Then здесь означает «в таком случае». Выбор транспорта стал ответом на новую информацию.
`);
group('future-simple','fs','promise','Обещания и заверения','will / will not + V · Will + subject + V?',`
ca|Reassure your friend with a promise.|I [will not tell] anyone, I promise.|Говорящий берёт на себя обязательство молчать. Отрицательная форма обещания — will not tell или won't tell.|did not tell|Отрицание в прошлом говорит о том, что вы уже сохранили тайну.|do not tell|Так можно описать своё обычное поведение. Собеседник ждёт обещания на будущее.|will not told|После will not требуется начальная форма tell.
cb|Ask your colleague for a firm commitment before the trip.|[Will you call] me when you land?|Вас интересует готовность коллеги выполнить просьбу. В прямом вопросе will идёт перед you.|You will call|Это порядок слов в утверждении. Для нейтрального прямого вопроса нужна инверсия.|Did you call|Коллега ещё не улетел. Вопрос в прошлом здесь не передаёт просьбу.|Have you called|Вопрос о совершённом звонке не подходит до поездки.
wa|Make a promise about the money.|I [will pay:pay] you back tomorrow, I promise.|Речь о личном обязательстве вернуть деньги. После will ставим pay, а back остаётся на месте.
wb|Your client needs a guarantee.|We [will not charge:not / charge] you any extra fees. You have our word.|Компания даёт гарантию на будущее. В отрицании not идёт сразу после will.
wa|Ask for a promise in a direct question.|[Will you keep:you / keep] this a secret?|Уточняем готовность хранить тайну. Выносим will перед you, затем используем keep.
fa|He gives you his word.|He [will be:will is] there on time.|Обещание относится к будущему. После will даже с he нужна форма be.
fb|Give a clear promise about the keys.|We [will not lose:will not lost] the keys again.|Отрицательное обещание строим с will not и основой lose. Lost выражает прошлое.
da|Please don’t forget my appointment.|I promise I [will not forget:not / forget].|В ответ собеседник обещает помнить. Для отрицательного обещания естественно won't forget.
db|Can I count on you to send the files?|Absolutely. I [will send:send] them before noon. You have my word.|Фраза You have my word подчёркивает обязательство. Отправка состоится после разговора.
db|What do you need me to promise?|[Will you promise:you / promise] to look after the flat?|Спрашиваем о готовности дать слово. Will ставим в начало вопроса, promise оставляем без окончания.
sa|Пообещайте другу, что больше не опоздаете. Подчеркните личное обязательство.|I [will not be] late again, I promise.|Фраза I promise делает реплику обещанием. В отрицании перед be ставятся will и not.
sb|Заверьте покупателя от имени магазина, что вы замените товар бесплатно. Дайте твёрдое обещание.|We [will replace] it free of charge. You have our word.|Обещание продавца естественно выразить через will. За ним идёт начальная форма replace.
`);
group('future-simple','fs','opinion','Прогноз на основе мнения','will / will not + V · Will + subject + V?',`
ca|Just a personal guess about the distant future.|I think people [will travel] less for work in 2050.|Говорящий предполагает, как изменятся поездки к 2050 году. Нейтральный прогноз после I think удобно выразить через will.|travelled|Форма travelled относится к прошлому, хотя речь о будущем.|have travelled|Эта форма подводит итог к настоящему, а 2050 год ещё впереди.|will travels|У глагола после will нет окончания -s.
cb|Nobody has seen the design yet. Give your personal prediction.|I suppose the clients [will like] it.|О реакции клиентов пока можно только догадываться. Личное предположение выражаем через will like.|liked|Нельзя описывать прошлую реакцию клиентов на то, что им ещё не показали.|have liked|Результата знакомства с дизайном пока нет.|will liking|В простом прогнозе после will ставим like без -ing.
wa|Give a personal forecast about next year.|I think sales [will rise:rise] next year.|Рост продаж — мнение о следующем годе. В прогнозе после will используем rise.
wb|This is only my opinion about life in 2040.|I suspect most shops [will not accept:not / accept] cash by then.|Предполагаем, что в будущем наличные принимать перестанут. Will not стоит перед accept.
wb|Ask for a neutral prediction, with no evidence either way.|[Will prices fall:prices / fall] next winter, in your opinion?|Запрашиваем мнение о будущих ценах. Вопрос начинается с will, за prices следует fall.
fa|Make a guess about next summer.|I think the hotel [will cost:will costs] more next summer.|Стоимость предполагается в будущем. Will уже выполняет роль вспомогательного глагола, окончание -s не нужно.
fb|Give your opinion about the next decade.|[Will robots replace:Will robots to replace] more workers in the next ten years?|Это вопрос о возможном будущем. После подлежащего robots нужен голый инфинитив replace.
da|What’s your guess about tomorrow’s match?|I think our team [will win:win].|Победа — прогноз болельщика. После will остаётся начальная форма win.
db|Do you think we’ll need a bigger office in five years?|My guess is that we [will not need:not / need] one.|Собеседник даёт отрицательный прогноз. Для will not need возможна краткая форма won't need.
da|How do you imagine the city in 2050?|I think it [will be:be] much greener.|Говорящий представляет город будущего. Для предполагаемого состояния используем will be.
sa|Выскажите догадку, что через двадцать лет перелёты станут дешевле. Это только ваше мнение.|I think flights [will get] cheaper in twenty years.|Говорящий даёт субъективный прогноз без опоры на наблюдаемые сейчас данные. Здесь естественно will get.
sb|Спросите мнение собеседника, исчезнут ли бумажные книги когда-нибудь. Конкретных признаков этого нет.|[Will paper books disappear] one day, do you think?|Запрашиваем предположение о далёком будущем. В нейтральном вопросе перед paper books ставим will.
`);
group('going-to','gt','intention','Заранее принятое решение','am / is / are going to + V',`
ca|I made the decision last month. Emphasise my existing intention.|I [am going to learn] Italian this year.|Намерение появилось ещё в прошлом месяце. Am going to learn выделяет именно заранее принятое решение.|is going to learn|С I нужна форма am, даже если план касается только одного человека.|learned|Learned описывает прошлое обучение, а реализация плана ещё впереди.|am going learn|В конструкции намерения перед learn пропущено to.
cb|The team has already approved the plan. Report the intention.|We [are going to open] a second office.|Открытие офиса уже одобрено. Для сообщения об этом намерении с we используем are going to open.|opened|Opened означало бы, что новый офис уже открыли.|have opened|Have opened подчёркивает достигнутый результат. Пока есть только план.|are going to opening|После going to нужна начальная форма open.
wa|She decided last winter. Stress the plan.|She [is going to buy:buy] a bike in May.|Майская покупка задумана зимой. С she перед going to buy ставим is.
wb|I have a clear plan and a list of materials.|I [am going to build:build] a desk myself.|Материалы уже подобраны. О своём намерении говорим с am going to и основой build.
wa|They saved up for this. Describe their intention.|They [are going to replace:replace] the kitchen table.|Пара заранее откладывала деньги на стол. Намерение с they передаём через are going to replace.
fa|This is my plan for the new year.|I [am going to join:going to join] a gym.|Намерение вступить в клуб требует полной связки. Между I и going пропущено am.
fb|The decision is final.|The owner [is going to sell:is going to sells] the shop.|План владельца выражен через is going to. Показатель третьего лица уже есть в is, у sell окончания нет.
da|What have you decided to do with the spare room?|We [are going to turn:turn] it into an office.|Отвечаем о готовом решении. После we берём are going to, затем turn без окончания.
db|What’s Mia’s plan for her savings?|She [is going to start:start] a small business.|У Мии уже есть план для накоплений. Чтобы подчеркнуть намерение, используем is going to start.
db|Have you made a decision about the old sofa?|Yes, I [am going to donate:donate] it.|Yes подтверждает, что решение принято раньше. Для I используется am going to donate.
sa|Вы давно решили изучать испанский и уже выбрали учебник. Расскажите именно о своём намерении.|I [am going to study] Spanish.|Выбор учебника показывает, что план сложился заранее. Эту мысль передаёт am going to study.
sb|Коллеги утвердили план обновления сайта. Сообщите о намерении команды без указания даты.|We [are going to redesign] our website.|Речь о решении, которое команда уже приняла. С we конструкция начинается с are.
`);
group('going-to','gt','evidence','Прогноз по видимым признакам','am / is / are going to + V',`
ca|Look at those black clouds. Predict what is about to happen from what you see.|It [is going to rain].|Тучи уже видны. Для прогноза по наблюдаемым признакам особенно естественно is going to rain.|rained|Дождь ещё не пошёл, а rained рассказывает о прошедшем дожде.|has rained|Have или has с причастием указывает на уже случившийся дождь.|is going rain|В прогнозе между going и rain требуется to.
cb|The glass is sliding off the edge. Warn your friend before it drops.|That glass [is going to fall]!|Стакан движется к краю. Видимый признак позволяет предсказать падение до того, как оно случится.|fell|Fell указывает на уже случившееся падение.|has fallen|Стакан пока на столе. Результата падения ещё нет.|is going to falling|В конструкции прогноза после to нужно fall, без -ing.
wa|The battery is at 1%. Predict the immediate result.|My phone [is going to die:die].|Показатель заряда даёт основание для прогноза. У my phone единственное число, поэтому is.
wb|The shelves are bending under the weight. Make a prediction based on that.|They [are going to break:break].|Прогиб полок указывает на опасность. Для нескольких полок ставим are перед going to break.
wa|The cup is already full and you’re still pouring. Give a warning.|It [is going to overflow:overflow]!|Край чашки уже рядом с уровнем воды. Предупреждение опирается на то, что видно сейчас.
fa|Look at that cracked branch above the car.|It [is going to snap:is going to snapped]!|Трещина — признак того, что ветка вот-вот сломается. После going to ставим snap.
fb|The two cyclists are heading straight for each other.|They [are going to crash:is going to crash]!|Направление движения позволяет предвидеть столкновение. С they конструкция требует are.
da|Look at the time and the queue!|Oh no, we [are going to miss:miss] our train!|Длина очереди и время на часах указывают на риск опоздания. Для we нужна форма are.
db|Why are you moving that laptop?|Look at the water! It [is going to reach:reach] the cable!|Вода подбирается к кабелю. Прогноз основан на видимом движении воды и объясняет срочность.
db|You look very pale. Are you all right?|No, I feel dizzy. I [am going to faint:faint].|Головокружение — физический признак возможного обморока. С I начинаем прогноз с am.
sa|Пакет рвётся прямо у вас в руках. Предупредите, что продукты вот-вот выпадут, опираясь на этот признак.|The groceries [are going to fall] out!|Прогноз следует из того, что пакет уже рвётся. Groceries требует are.
sb|Вы видите, как молоко в кастрюле поднимается до самого края. Предскажите по этому признаку, что молоко убежит.|The milk [is going to boil] over!|Пена у края подсказывает ближайший результат. После is going to используем boil, частица over остаётся в конце.
`);
group('going-to','gt','plan-question','Вопросы и отрицания о планах','Am / Is / Are + subject + going to + V? · be + not + going to + V',`
ca|Ask about their existing plans for the holidays.|[Are they going to travel] abroad?|Мы уточняем уже имеющийся план. Перед they ставим are, а после going to — travel.|Do they travel|Так спрашивают о привычных поездках, а нас интересует конкретный план.|Did they travel|Праздники ещё впереди. Did относит поездку к прошлому.|Are they going travel|Перед travel в конструкции намерения нужно to.
cb|She has made up her mind. State her intention.|Rita [is not going to renew] her membership next year.|Рита уже решила отказаться от продления. Ставим not сразу после is, перед going to.|does not renew|Так можно описать обычное поведение Риты. Речь об одном принятом решении.|did not renew|Did not отсылает к прошлому сроку, а следующий год ещё впереди.|is not going to renewed|После going to требуется renew, без -ed.
wa|Ask about a decision already made.|[Are you going to keep:you / keep] the car?|Хотим узнать, решил ли собеседник оставить машину. Для you выносим are в начало.
wb|The partners have decided against it.|They [are not going to invest:not / invest] in the project.|Партнёры отказались от идеи заранее. Отрицание намерения с they начинается с are not.
wb|Ask about her plans for the grant.|How [is she going to spend:she / spend] the money?|После how следует is, затем she и going to spend. Так уточняем способ использования средств.
fa|Ask about his plans after graduation.|[Is he going to apply:Does he going to apply] for the job?|В вопросе с going to выносим is перед he. Вспомогательный does здесь лишний.
fb|We made this decision last week.|We [are not going to move:do not going to move] this year.|В отрицании намерения с we используем are not. Вспомогательный do здесь не требуется.
da|Has Jo made a decision about the course?|Yes. She [is not going to take:not / take] it.|План уже определён, и курс в него не входит. После she ставим is not going to take.
db|We’ve decided to change the menu.|What [are you going to add:you / add] to it?|Решение принято. Спрашиваем о деталях плана, ставя are между what и you.
db|What have you decided about the contract?|I [am not going to sign:not / sign] it.|Отказ от подписи — принятое решение. После I нужна отрицательная форма am not.
sa|Узнайте, намерен ли ваш знакомый продавать квартиру. Спросите именно о его уже сложившихся планах.|[Are you going to sell] your flat?|Интересуемся намерением собеседника. В вопросе are предшествует you.
sb|Вы обдумали предложение и решили, что не собираетесь менять работу. Передайте отсутствие такого намерения.|I [am not going to change] jobs.|Решение принято до разговора. Отрицательную конструкцию с I начинаем с am not.
`);
group('past-simple','pa','past-event','Завершённое событие в прошлом','subject + V2 · regular verbs + -ed',`
ca|We are talking about a finished business trip.|I [met] the new manager in Rome last May.|Встреча произошла в конкретном прошедшем месяце. Вторая форма неправильного глагола meet — met.|have met|Last May помещает встречу в закрытый период. Present Perfect здесь не сочетается с такой датой.|meet|Meet с I описывало бы обычные встречи, а здесь была одна поездка.|am meeting|Поездка закончилась. Форма процесса в настоящем ей не соответствует.
cb|The move is over. Tell me the date.|The company [moved] here in 2019.|Переезд привязан к закончившемуся 2019 году. К move добавляем только -d.|has moved|При указании конкретного прошедшего года выбираем форму прошедшего времени.|moves|Moves подходит для регулярного действия, а переезд был однократным.|is moving|Is moving показывает процесс, хотя переезд уже завершён в известном году.
wa|The journey ended yesterday.|We [took:take] the last bus home last night.|Поездка осталась во вчерашнем вечере. Вторая форма take — took.
wb|The conference was last week.|Mia [gave:give] a presentation on Friday.|Пятница относится к прошедшей конференции. Для разового выступления берём gave, вторую форму give.
wa|This happened on my way home yesterday.|I [bought:buy] bread at the station.|Покупка совершена вчера. У buy особая прошедшая форма bought.
fa|Talk about yesterday’s trip.|They [went:goed] to the airport by train yesterday.|У go нет стандартного окончания -ed в прошедшем времени. Для завершённой поездки нужен went.
fb|The conversation took place last night.|He [told:has told] me the news last night.|Время разговора прямо задано как прошлый вечер. Здесь нужна вторая форма tell — told, без has.
da|When did you get the parcel?|It [arrived:arrive] two days ago.|В ответе указано, когда завершилась доставка. У arrive прошедшая форма arrived.
db|How did you get into the building yesterday?|The guard [let:let] me in.|Разовое действие охранника произошло вчера. У let вторая форма совпадает с начальной.
db|What happened to the screen last weekend?|I [dropped:drop] my phone on the pavement.|Падение — конкретное происшествие в прошедшие выходные. Перед -ed в dropped удваиваем p.
sa|Расскажите о разовой покупке билета, совершённой вчера вечером.|I [bought] a ticket yesterday evening.|Покупка относится к завершённому вечеру. При таком указании времени нужна форма bought.
sb|Укажите год, когда вы впервые выступили перед большой аудиторией. Это было в 2022 году.|I first [spoke] to a large audience in 2022.|В центре внимания дата конкретного выступления. Для speak берём вторую форму spoke.
`);
group('past-simple','pa','did','Вопросы и отрицания о прошлом','Did + subject + V? · did not + V',`
ca|Ask about yesterday’s journey.|[Did you go] there yesterday?|Прошедшее время уже выражено в did. После подлежащего you нужна начальная форма go.|Did you went|После did используем начальную форму. Went дублирует показатель прошлого.|Have you gone|Yesterday обозначает завершённый период, поэтому вопрос с have здесь не подходит.|Do you go|Do задаёт вопрос об обычных поездках, а нас интересует вчерашняя.
cb|The sale ended on Sunday. I left empty-handed.|I [did not buy] anything in the sale last week.|Распродажа закончилась, покупок не было. Отрицание в прошлом образуем через did not и buy.|did not bought|Прошедшее время уже передано did. Bought нужно заменить на buy.|have not bought|Прошлая неделя закончилась, поэтому для её итога здесь нужна форма прошлого.|do not buy|Do not описывает привычку. Здесь одна прошедшая распродажа.
wa|Ask about last night’s call.|[Did she answer:she / answer] the phone last night?|Вопрос о прошлом начинается с did. У answer после she нет ни -ed, ни -s.
wb|Yesterday’s meeting ended early.|Why [did they leave:they / leave] so soon yesterday?|После why ставим did, затем they и leave. Форма left в таком вопросе не требуется.
wa|The concert was last Saturday.|We [did not see:not / see] our friends there that night.|Отрицаем встречу в конкретный вечер. После did not ставим see вместо saw.
fa|Ask about the business trip last month.|[Did he fly:Did he flew] to Warsaw last month?|Вспомогательный did уже указывает на прошлое. Вместо flew после he используем fly.
fb|The payment failed yesterday.|The bank [did not send:did not sent] a receipt yesterday.|Письма не было в закончившийся день. Отрицание did not требует начальной формы send.
da|The delivery was yesterday.|[Did you sign:you / sign] for it?|Доставка уже состоялась. Вопрос о подписи строится с did перед you и основой sign.
db|What did you think of the hotel last weekend?|I [did not like:not / like] the room.|Впечатление относится к завершённому визиту. Отрицание did not ставим перед like без окончания.
db|We drove home after the show last night.|How long [did the drive take:the drive / take]?|Спрашиваем о длительности конкретной поездки. За how long следуют did, подлежащее и take.
sa|Спросите, получил ли клиент письмо именно в прошлый понедельник.|[Did the client receive] the email last Monday?|Понедельник уже прошёл. Вопрос о доставке в тот день требует did и receive.
sb|Скажите, что в завершившуюся командировку вы ни разу не воспользовались такси.|I [did not take] a taxi during that trip.|Поездка целиком в прошлом. Отсутствие поездок на такси передаём через did not take.
`);
group('past-simple','pa','was-were','Состояния в прошлом','I / he / she / it + was · you / we / they + were',`
ca|Describe the office during yesterday’s power cut.|The lights [were] off for two hours yesterday.|Речь о состоянии ламп в закончившийся период. С lights во множественном числе берём were.|was|Was согласуется с одной лампой, а lights стоит во множественном числе.|are|Are говорит о текущем состоянии, а отключение было вчера.|have been|Интервал явно отнесён ко вчерашнему дню. Здесь нужен were.
cb|The event ended a week ago.|[Was] the venue easy to find last Friday?|Вопрос о месте прошедшего события. С the venue нужна форма was перед подлежащим.|Were|The venue — одно место, поэтому требуется was.|Is|Вопрос с is был бы о настоящем. Мы вспоминаем прошлую пятницу.|Did|У be в прошедшем времени собственная вопросительная форма. Здесь did не нужен.
wa|The flight landed last night.|I [was:be] very tired after the flight.|Усталость относится к вчерашнему прилёту. С I в прошлом ставим was.
wb|Ask about the old building.|[Were there:there / be] any lifts in the old office in 2018?|Спрашиваем о наличии нескольких лифтов в прошлом. В обороте there were выносим were перед there.
wa|We moved out last year.|The rooms [were not:not / be] very bright in our old flat.|Описываем прежнее жильё. Множественное rooms требует were, отрицание ставим после него.
fa|Think back to the conference last year.|[Were you:Was you] at the opening ceremony last year?|Вопрос относится к прошлому мероприятию. С you всегда ставим were, даже при обращении к одному человеку.
fb|The shop reopened today.|It [was not:did not be] open yesterday.|Вчера магазин был закрыт. У be отрицание в прошедшем образуем без did — was not.
da|How was your train ride yesterday?|The seats [were:be] very comfortable.|Оцениваем сиденья во вчерашней поездке. Множественное число seats согласуется с were.
db|I waited for you here yesterday evening.|Where [were you:you / be] at six?|Уточняем местонахождение в конкретный прошлый момент. После where выносим were перед you.
da|Was the café busy when you arrived?|No, it [was not:not / be] busy at all.|Отрицаем состояние кафе при приезде. С it используем was not или wasn't.
sa|Сообщите, что вчера в полдень вы находились дома.|I [was] at home at noon yesterday.|Местонахождение дано в конкретный момент прошлого. Прошедшая форма be с I — was.
sb|Спросите, были ли свободны все переговорные в момент вчерашнего визита.|[Were all the meeting rooms] free when you visited yesterday?|Состояние комнат привязано ко вчерашнему визиту. В вопросе множественному rooms соответствует were.
`);
group('present-perfect','pp','experience','Жизненный опыт к настоящему моменту','have / has + V3 · Have / Has + subject + V3?',`
ca|Ask about experience at any time up to now, without naming a trip.|[Have you ever been] to Portugal?|Важен сам опыт посещения страны за всю жизнь до настоящего момента. В вопросе используем have, затем you ever и been.|Have you ever went|Went — вторая форма go. Для опыта посещения после have you ever нужно been.|Are you going|Так можно спросить о поездке, но не о том, доводилось ли бывать в стране.|Do you ever go|Так спрашивают о повторяющихся поездках, а нас интересует наличие опыта.
cb|She is still a reporter. Count her interviews over her career so far.|She [has interviewed] three presidents so far.|Карьера продолжается. Подводим промежуточный итог к настоящему с помощью has и причастия interviewed.|have interviewed|С подлежащим she выбираем has.|interviews|Простая форма описывает обычную работу. Здесь нужен итог за всю карьеру к этому моменту.|is interviewing|Так описывают интервью в процессе, а три беседы уже состоялись.
wa|Describe your lifetime experience up to now.|I [have never flown:never / fly] in a helicopter.|За всю жизнь до сегодняшнего дня такого опыта не было. Never ставим между have и flown.
wb|Ask about experience up to the present.|[Has Eva ever led:Eva / ever / lead] a team?|Интересуемся опытом руководства без даты. С Eva выносим has в начало, третья форма lead — led.
wb|Count all the visits in my life so far.|I [have visited:visit] Rome four times so far.|Четыре посещения — накопленный к настоящему результат. С I ставим have перед visited.
fa|Talk about experience in your life so far.|I [have never seen:have never saw] a whale in the wild.|Saw — форма для прошедшего времени. После have never нужна третья форма see — seen.
fb|Ask about work experience up to now.|[Have you ever written:Have you ever wrote] a business plan?|В вопросе об опыте после have you ever нужна третья форма write — written. Wrote является второй.
da|Is this your first time on a night train?|Yes, I [have never taken:never / take] one before.|Первый раз означает отсутствие такого опыта до сих пор. После have never выбираем taken.
db|How many countries have you worked in so far?|I [have worked:work] in six so far.|Считаем страны за всю карьеру до настоящего времени. Работу в прошлом связываем с итогом сейчас.
da|I’m nervous about my first job interview.|[Have you ever had:you / ever / have] a practice interview?|Уточняем, есть ли опыт пробного собеседования. Первое have вспомогательное, а had — третья форма смыслового глагола.
sa|Узнайте, доводилось ли собеседнику когда-нибудь ездить в Японию. Дата не важна, нужен опыт за всю жизнь до сих пор.|[Have you ever been] to Japan?|Спрашиваем о посещении страны хотя бы раз к сегодняшнему дню. Для этого подходит have been to.
sb|Вы по-прежнему работаете переводчиком. Подведите итог, сколько книг вы перевели за карьеру к настоящему моменту.|I [have translated] twelve books so far.|Профессиональный путь продолжается. Число переводов — результат, накопленный к текущему моменту.
`);
group('present-perfect','pp','result','Результат к настоящему моменту','I / you / we / they + have + V3 · he / she / it + has + V3',`
ca|I need to get in now. Focus on the present result.|I [have lost] my keys, so I can’t open the door.|Ключей всё ещё нет, и это мешает войти. Связь между потерей и нынешней проблемой передаём через have lost.|lose|Lose с I описывало бы привычку терять ключи. Сейчас важен единичный результат.|am losing|Здесь потеря уже произошла. Длительная форма представляла бы её как процесс.|has lost|С I употребляется have. Has подходит третьему лицу единственного числа.
cb|The report is ready to read now. Highlight the completed result.|Lena [has finished] the report, so you can read it now.|Отчёт завершён и поэтому доступен сейчас. С Lena ставим has и третью форму finished.|is finishing|Эта форма показывает последние минуты работы. Отчёт уже готов.|has finish|После has нужна третья форма finished, с окончанием -ed.|finishes|Finishes описывает обычный порядок действий. Здесь важна готовность конкретного отчёта.
wa|The window is in pieces. Explain the current result.|Someone [has broken:break] the window.|Сейчас видно разбитое окно. С someone берём has и третью форму break — broken.
wb|Give an update on the number of orders up to this moment.|We [have received:receive] fifty orders so far today.|День ещё продолжается. С помощью have received подводим промежуточный итог полученных заказов.
wb|The application is still pending. Give a progress update.|The bank [has not made:not / make] a decision yet.|Результата нет до сих пор. С the bank отрицание начинается с has not, третья форма make — made.
fa|The new price is on the screen now.|The price [has gone:has went] up again.|Повышение уже отражено на экране. После has нужна третья форма go — gone, тогда как went является второй.
fb|Show what is ready as of now.|We [have done:has done] all the paperwork, so we can leave.|Документы готовы и позволяют уйти сейчас. С we нужно have, а третья форма done уже верна.
da|Why is the kitchen floor still wet?|The washing machine [has leaked:leak] again. The leak has stopped, though.|Мокрый пол — видимое сейчас последствие протечки. С единственным числом ставим has leaked.
db|Can I see the latest version now?|Sorry, I [have not uploaded:not / upload] it yet.|Файл до сих пор недоступен. Отрицание have not и третья форма uploaded связывают это с текущим моментом.
da|Where is my ticket? It’s not in the folder.|I [have put:put] it in your bag. Check there now.|Важен результат перемещения — билет сейчас в сумке. У put третья форма совпадает с начальной.
sa|Ноутбук теперь работает. Сообщите, что вы его починили, подчеркнув результат к настоящему моменту без даты ремонта.|I [have fixed] the laptop. It works now.|Ремонт завершён, а его результат виден сейчас. Эту связь подчёркивает have fixed.
sb|Подведите промежуточный итог текущей недели. К этому моменту команда закрыла девять заявок.|We [have closed] nine tickets so far this week.|Текущая неделя ещё идёт. Have closed показывает результат от её начала до настоящего момента.
`);
group('present-perfect','pp','duration','Состояние, которое продолжается до сих пор','have / has + V3 · since + starting point · for + duration',`
ca|She still owns the car.|She [has had] this car since 2020.|Машина у неё с 2020 года и по сей день. Has — вспомогательный глагол, had — третья форма have.|had|Простая прошедшая форма представляла бы владение как прошлое, а оно продолжается.|has|Has без причастия описывает владение сейчас, но не передаёт длительность с 2020 года.|have had|С she вспомогательный глагол принимает форму has.
cb|They are still close friends.|They [have known] each other for fifteen years.|Знакомство длится пятнадцать лет до настоящего момента. У know третья форма known.|knew|Knew поместило бы всё знакомство в прошлое. Друзья по-прежнему общаются.|know|Одна форма know не выражает период от прошлого до сих пор с for fifteen years.|have knew|После have нужна третья форма known. Knew — вторая форма.
wa|We still live here.|We [have been:be] neighbours since 2018.|Соседство началось в 2018 году и сохраняется. С we берём have been.
wb|The café is still closed.|It [has been:be] closed for three weeks.|Состояние закрытого кафе длится три недели и сохраняется сейчас. С it используем has been.
wa|I still use the same phone.|I [have had:have] this phone for two years.|Телефон остаётся у говорящего. Первое have образует время, had означает владение.
fa|We are still in the same team.|I [have known:know] my manager since January.|Знакомство продолжается с января. Чтобы показать весь этот отрезок, нужны have и known.
fb|The two shops still belong to the family.|The family [has owned:has own] both shops since 1995.|Владение началось в прошлом и не прекратилось. После has у правильного глагола own нужна форма owned.
da|Do you still have your old bike?|Yes. I [have owned:own] it for ten years.|Ответ подтверждает, что владение продолжается. Период до настоящего выражаем через have owned.
db|Your office is still in the same building!|Yes. How long [have you been:you / be] in yours?|Спрашиваем о сроке, который длится до сих пор. После how long выносим have перед you и добавляем been.
db|Is he still afraid of flying?|Yes, he [has been:be] afraid of it since childhood.|Страх возник в детстве и сохраняется. Has been связывает начало этого состояния с настоящим.
sa|Скажите, что вы знакомы с соседкой уже восемь лет и до сих пор общаетесь.|I [have known] my neighbour for eight years.|Знакомство продолжается. For вводит длительность, а have known связывает все восемь лет с сегодняшним днём.
sb|Спросите владельца, как давно ему принадлежит кафе, которым он по-прежнему управляет.|How long [have you owned] this café?|Вопрос охватывает весь срок владения вплоть до момента речи. За how long идут have, you и owned.
`);
