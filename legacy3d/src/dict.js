// 단어장: 게임 속 대사에 나오는 단어와 표현의 뜻 (대사 맥락에 맞춘 풀이)
//  [품사, 뜻, (덧붙임)]
export const DICT = {
  a: ['관사', '하나의, 어떤'], about: ['전치사', '~에 대해'], again: ['부사', '다시'], ah: ['감탄', '아!'], "ain't": ['구어', "~가 아니다 (isn't / am not의 사투리)", "This ain't over = 이걸로 끝 아니야"],
  all: ['형용사', '모든, 전부'], alone: ['부사', '혼자'], alright: ['감탄', '좋아, 자 (all right)'], always: ['부사', '항상, 늘'], am: ['동사', '~이다 (I와 함께)'], an: ['관사', '하나의 (모음 앞)'], and: ['접속사', '그리고'],
  anyway: ['부사', '아무튼, 어쨌든'], are: ['동사', '~이다, ~있다'], around: ['부사', '주변에, 여기저기'], ask: ['동사', '묻다, 물어보다'], at: ['전치사', '~에서, ~에 (장소·시간)'],
  baby: ['명사', '얘야, 자기 (다정한 호칭)', '남부 어르신들이 젊은이를 부를 때 자주 써요'], back: ['부사', '뒤로, 다시 (돌아)'], bag: ['명사', '가방'], bass: ['명사', '베이스 (악기)', '발음: 베이스'], batiste: ['이름', '바티스트 (성)'], be: ['동사', '~이다, 있다'],
  beautiful: ['형용사', '아름다운'], beignets: ['명사', '베녜 (뉴올리언스의 설탕 뿌린 튀김 도넛)', '발음: 벤예이'], best: ['형용사', '최고의'], better: ['부사', '더 잘'], big: ['형용사', '큰'], blessed: ['형용사', '축복받은'], blocks: ['명사', '블록 (거리 구획)들'],
  blue: ['형용사', '파란'], bons: ['프랑스어', '좋은'], boys: ['명사', '녀석들, 부하들 (구어)'], building: ['명사', '건물'], business: ['명사', '일, 상관할 바'], busy: ['형용사', '바쁜'], but: ['접속사', '하지만'], buy: ['동사', '사다'],
  cab: ['명사', '택시'], 'café': ['명사', '카페'], call: ['동사/명사', '부르다 / 결정', "It's your call = 네가 정해"], can: ['조동사', '~할 수 있다'], "can't": ['조동사', '~할 수 없다 (cannot)'], cash: ['명사', '현금'],
  change: ['명사/동사', '잔돈 / 바꾸다'], check: ['동사', '확인하다', 'check out = 구경하다'], claire: ['이름', '클레어'], "claire's": ['구어', "Claire is (클레어는 ~이다)"], closed: ['형용사', '문 닫은'], come: ['동사', '오다'], complain: ['동사', '불평하다'],
  cool: ['형용사', '멋진'], could: ['조동사', '~할 수 있었다, ~할 수도 있다'], date: ['명사', '데이트'], day: ['명사', '하루, 날'], deaf: ['형용사', '귀가 먹은'], decatur: ['이름', '디케이터 (거리 이름)'], did: ['동사', 'do의 과거'], "didn't": ['조동사', '~하지 않았다'],
  die: ['동사', '죽다'], do: ['동사', '하다 (의문문·부정문 도우미)'], does: ['동사', 'do (3인칭)'], dollars: ['명사', '달러'], "don't": ['조동사', '~하지 마, ~하지 않다'], door: ['명사', '문'], down: ['부사', '아래로, 저쪽으로'], doyun: ['이름', '도윤 (주인공)'],
  driver: ['명사', '운전사'], earl: ['이름', '얼'], easy: ['형용사', '쉬운', 'the Big Easy = 뉴올리언스의 별명'], enjoy: ['동사', '즐기다'], evening: ['명사', '저녁'], eventually: ['부사', '결국에는'], everybody: ['대명사', '모두, 다들'], excuse: ['동사', '용서하다', 'Excuse me = 실례합니다'],
  eyes: ['명사', '눈 (복수)'], fair: ['형용사', '공정한, 그럴 만한'], feel: ['동사', '느끼다'], fifty: ['숫자', '50'], fine: ['형용사', '괜찮은'], first: ['형용사', '처음의, 첫 번째'], 'first-aid': ['형용사', '응급 처치의', 'first-aid kit = 구급상자'], folks: ['명사', '사람들 (친근한 말)'],
  for: ['전치사', '~을 위해, ~동안'], forty: ['숫자', '40'], free: ['형용사', '무료의, 자유로운'], french: ['형용사', '프랑스의'], frenchmen: ['이름', '프렌치먼 (거리 이름)'], friend: ['명사', '친구'], from: ['전치사', '~에서, ~출신'], fun: ['명사/형용사', '재미, 재미있는'],
  generous: ['형용사', '후한, 너그러운'], get: ['동사', '얻다, 데려가다, ~하게 되다'], gets: ['동사', 'get (3인칭)'], give: ['동사', '주다'], go: ['동사', '가다'], going: ['동사', 'go의 -ing', "How's it going? = 잘 지내?"], gonna: ['구어', 'going to (~할 거야)'], good: ['형용사', '좋은'],
  got: ['동사', 'get의 과거, 가지고 있다 (구어)', 'you got his eyes = 그 사람 눈을 닮았네'], gotta: ['구어', 'got to = ~해야 해'], grandbaby: ['명사', '손주 (다정한 말)'], granddaddy: ['명사', '할아버지 (남부식 다정한 말)'], granddaughter: ['명사', '손녀'], "grandfather's": ['명사', '할아버지의 (것)'],
  grandpa: ['명사', '할아버지 (친근한 말)'], "grandpa's": ['명사', '할아버지의'], grandson: ['명사', '손자'], great: ['형용사', '아주 좋은, 훌륭한'], guys: ['명사', '녀석들, 사람들'], ha: ['감탄', '하!'], has: ['동사', '가지고 있다 (3인칭)'], have: ['동사', '가지다, 먹다'], he: ['대명사', '그'],
  help: ['동사', '돕다'], her: ['대명사', '그녀를, 그녀의'], here: ['부사', '여기'], "here's": ['구어', 'here is (여기 ~ 있어요)'], hero: ['명사', '영웅'], heron: ['명사', '왜가리'], hey: ['감탄', '야, 저기요'], hi: ['감탄', '안녕'], him: ['대명사', '그를'], his: ['대명사', '그의'], hm: ['감탄', '흠'],
  honest: ['형용사', '솔직한'], honey: ['명사', '얘야, 자기 (다정한 호칭)'], house: ['명사', '집, 가게', 'on the house = 가게가 내는 공짜'], how: ['부사', '어떻게'], "how's": ['구어', 'how is'], huh: ['감탄', '그치? 응?'], hundred: ['숫자', '100'], hurt: ['동사', '다치다, 아프다 (과거형도 hurt)'],
  i: ['대명사', '나'], "i'd": ['구어', 'I would (~하고 싶다)'], "i'll": ['구어', 'I will (~할게)'], "i'm": ['구어', 'I am'], "i've": ['구어', 'I have'], if: ['접속사', '만약 ~라면'], in: ['전치사', '~안에'], interested: ['형용사', '관심 있는'], is: ['동사', '~이다'], it: ['대명사', '그것'], "it's": ['구어', 'it is'],
  jackson: ['이름', '잭슨 (광장 이름)'], just: ['부사', '그냥, 막, 단지'], keep: ['동사', '가지다, 계속하다', 'Keep the change = 잔돈은 가지세요'], keeps: ['동사', 'keep (3인칭): 계속 ~하다'], kid: ['명사', '꼬마, 애송이'], kill: ['동사', '죽이다', 'time to kill = 남는 시간'],
  "kim's": ['이름', '킴의'], kind: ['형용사', '친절한'], kit: ['명사', '도구 상자'], knew: ['동사', 'know의 과거'], know: ['동사', '알다'], korea: ['이름', '한국'], laissez: ['프랑스어', '~하게 두다'], lasts: ['동사', '계속되다'], later: ['부사', '나중에'], lead: ['동사', '이끌다', 'Lead the way = 앞장서'],
  left: ['명사/부사', '왼쪽 (으로)', 'turn left = 왼쪽으로 돌다'], les: ['프랑스어', '그 (복수 관사)'], let: ['동사', '~하게 하다'], "let's": ['구어', 'let us (~하자)'], like: ['동사/전치사', '좋아하다 / ~처럼'], listen: ['동사', '듣다, 잘 들어'], listening: ['동사', '듣고 있는'], little: ['형용사', '작은, 어린, 조금'],
  live: ['동사', '살다'], look: ['동사', '보다, ~해 보이다'], looking: ['동사', '찾는, 보는', 'looking for = ~를 찾는'], lord: ['명사', '주님', 'Lord! = 세상에! (놀람)'], lost: ['형용사', '길을 잃은'], lot: ['명사', '많음', 'means a lot = 큰 의미가 있다'], love: ['동사', '사랑하다, 아주 좋아하다'], luis: ['이름', '루이스'],
  made: ['동사', 'make의 과거: 만들었다, ~하게 했다'], man: ['명사/감탄', '남자 / 이봐 (친구끼리)'], marchand: ['이름', '마샹 (성)'], maybe: ['부사', '아마, 글쎄'], me: ['대명사', '나를, 나'], mean: ['동사', '의미하다, ~라는 뜻이다'], means: ['동사', 'mean (3인칭)'], meet: ['동사', '만나다'],
  mercy: ['명사', '자비', 'Lord have mercy = 세상에! (놀람)'], mind: ['명사', '마음', 'change your mind = 마음을 바꾸다'], miss: ['동사', '그리워하다'], money: ['명사', '돈'], moonlight: ['명사', '달빛'], mr: ['호칭', '~씨 (남자)'], much: ['부사', '많이'], music: ['명사', '음악'], must: ['조동사', '~임에 틀림없다'],
  my: ['대명사', '나의'], name: ['명사', '이름'], named: ['형용사', '~라는 이름의'], need: ['동사', '필요하다'], neighborhood: ['명사', '동네'], never: ['부사', '결코 ~않다'], new: ['형용사', '새로운'], nice: ['형용사', '좋은, 멋진'], night: ['명사', '밤'], nine: ['숫자', '9'],
  no: ['감탄', '아니요'], not: ['부사', '~아니다'], nothing: ['대명사', '아무것도 아님, 공짜'], now: ['부사', '지금, 자'], of: ['전치사', '~의'], off: ['부사', '떨어져서', 'Back off = 물러서'], offer: ['명사', '제안'], oh: ['감탄', '오, 아'], okay: ['형용사', '괜찮은'], old: ['형용사', '늙은, 오래된'],
  on: ['전치사', '~위에, ~에서', "Claire's on at nine = 클레어는 9시에 무대에 서"], one: ['명사', '하나, 것', 'Have a good one = 좋은 하루 보내요'], open: ['동사', '열다'], orleans: ['이름', '올리언스 (New Orleans)'], other: ['형용사', '다른'], out: ['부사', '밖으로'], over: ['부사/형용사', '저쪽에 / 끝난'],
  peter: ['이름', '피터 (St. Peter = 세인트 피터 거리)'], picked: ['동사', 'pick의 과거: 골랐다'], place: ['명사', '곳, 가게'], plan: ['명사', '약속, 계획'], play: ['동사', '연주하다'], played: ['동사', '연주했다'], please: ['부사', '제발, ~해 주세요'], pleasure: ['명사', '기쁨', 'A pleasure = 반갑습니다'],
  point: ['명사', '요점', 'get to the point = 본론으로 들어가다'], praline: ['명사', '프랄린 (피칸 설탕 과자)', '발음: 프라-린'], pretty: ['부사', '꽤'], problem: ['명사', '문제'], proud: ['형용사', '자랑스러운'], quarter: ['명사', '구역', 'French Quarter = 프렌치 쿼터'],
  rain: ['동사', '비가 오다'], real: ['부사', '정말 (really의 구어)'], really: ['부사', '정말'], record: ['명사', '레코드 (음반)'], records: ['명사', '레코드들'], rich: ['형용사', '부자인'], roll: ['동사', '굴러가다', "Let the good times roll = 즐겁게 살자"], rouler: ['프랑스어', '굴러가다'], royal: ['이름', '로열 (거리 이름)'],
  said: ['동사', 'say의 과거: 말했다'], sale: ['명사', '판매', 'not for sale = 파는 물건 아님'], scared: ['동사', '놀라게 했다'], scratch: ['명사', '긁힌 상처'], see: ['동사', '보다'], seen: ['동사', 'see의 과거분사'], selling: ['동사', '파는'], sending: ['동사', '보내는'], sent: ['동사', 'send의 과거: 보냈다'],
  seoul: ['이름', '서울'], seriously: ['부사', '진심으로? 정말?'], shirt: ['명사', '셔츠'], shop: ['명사', '가게'], shy: ['형용사', '수줍은'], sing: ['동사', '노래하다'], singing: ['동사', '노래하는'], size: ['명사', '크기'], small: ['형용사', '작은', 'Small world = 세상 좁다'], so: ['부사', '정말, 그래서'],
  some: ['형용사', '약간의'], somebody: ['대명사', '누군가'], son: ['명사', '아들, 젊은이 (어른이 부르는 말)'], song: ['명사', '노래'], sonny: ['이름', '써니 (할아버지 별명)'], "sonny's": ['이름', '써니의'], sorry: ['형용사', '미안한, 안타까운'], sounds: ['동사', '~하게 들리다', 'Sounds fun = 재밌겠다'],
  square: ['명사', '광장'], st: ['약어', 'Saint (성인) 또는 Street (거리)'], stop: ['동사', '멈추다, 막다'], store: ['명사', '가게'], straight: ['부사', '곧장', 'get straight to the point = 바로 본론으로'], street: ['명사', '거리'], sugar: ['명사', '설탕 / 얘야 (다정한 호칭)'], sure: ['감탄', '그럼, 물론'], sweet: ['형용사', '다정한, 달콤한'],
  take: ['동사', '가져가다, 받다'], talk: ['동사', '말하다, 수다 떨다'], talks: ['동사', 'talk (3인칭)'], taught: ['동사', 'teach의 과거: 가르쳤다'], tell: ['동사', '말하다, 전하다'], temps: ['프랑스어', '시간'], thank: ['동사', '감사하다'], thanks: ['감탄', '고마워'], that: ['대명사', '그것, 저것'],
  "that'll": ['구어', 'that will (그건 ~일 거예요)'], "that's": ['구어', 'that is'], the: ['관사', '그'], then: ['부사', '그러고 나서, 그럼'], there: ['부사', '거기'], "there's": ['구어', 'there is (~가 있다)'], they: ['대명사', '그들'], thing: ['명사', '것, 물건'], think: ['동사', '생각하다'], thinks: ['동사', 'think (3인칭)'],
  this: ['대명사', '이것'], those: ['대명사', '저 (사람들)'], thousand: ['숫자', '1,000', 'two hundred thousand = 200,000'], time: ['명사', '시간, ~번', 'the time = 지금 시각'], times: ['명사', '시간들, 시절'], to: ['전치사', '~에게, ~로'], together: ['부사', '함께'], tomorrow: ['명사', '내일'], tonight: ['명사', '오늘 밤'],
  too: ['부사', '~도, 역시'], tried: ['동사', 'try의 과거: 먹어 봤다, 해 봤다'], trouble: ['명사', '곤란, 문제', 'in trouble = 곤경에 빠진'], trumpet: ['명사', '트럼펫'], try: ['동사', '먹어 보다, 해 보다'], turn: ['동사', '돌다'], 'twenty-three': ['숫자', '23'], two: ['숫자', '2'],
  ugh: ['감탄', '윽'], uh: ['감탄', '어…'], up: ['부사', '위로, (길을) 따라'], very: ['부사', '아주'], vincent: ['이름', '빈센트'], voice: ['명사', '목소리'], wait: ['동사', '기다리다', 'Wait! = 잠깐!'], walk: ['동사', '걷다'], wanted: ['동사', '원했다'], wants: ['동사', '원하다 (3인칭)'],
  was: ['동사', '~였다'], watch: ['명사', '손목시계'], way: ['명사', '길, 방향', 'the other way around = 반대로'], we: ['대명사', '우리'], "we're": ['구어', 'we are'], weekends: ['명사', '주말'], welcome: ['동사', '환영하다'], well: ['감탄/부사', '음… / 잘'], were: ['동사', '~였다 (복수, you)'],
  what: ['대명사', '무엇'], when: ['접속사', '~할 때'], where: ['부사', '어디'], while: ['접속사', '~하는 동안'], who: ['대명사', '누구'], whole: ['형용사', '전체의', 'the whole time = 내내'], why: ['부사', '왜'], wish: ['동사', '~라면 좋을 텐데'], with: ['전치사', '~와 함께'], work: ['동사', '일하다'],
  world: ['명사', '세상'], worries: ['명사', '걱정', 'No worries = 괜찮아요'], wrong: ['형용사', '잘못된'], "y'all": ['구어', '너희들, 여러분 (남부 사투리 you all)'], yeah: ['감탄', '응, 그래'], years: ['명사', '해, 년'], yes: ['감탄', '네'], yesterday: ['명사', '어제'], yet: ['부사', '아직'],
  you: ['대명사', '너, 당신'], "you'll": ['구어', 'you will'], "you're": ['구어', 'you are'], your: ['대명사', '너의, 당신의'], em: ['구어', "them (그것들을) — 'em"], "'em": ['구어', 'them (그것들을)'],
  pause: ['명사', '잠시 멈춤'],
};
// 여러 단어가 모여 뜻이 달라지는 표현 (누른 단어가 이 안에 있으면 같이 보여 줘요)
export const PHRASES = [
  ['here you go', '여기 있어요 (뭔가를 건넬 때)'], ['keep the change', '잔돈은 가지세요'], ['the big easy', '뉴올리언스의 별명 (느긋한 도시)'], ['let the good times roll', '즐겁게 살자! (뉴올리언스의 구호)'],
  ['laissez les bons temps rouler', '(프랑스어) 즐거운 시간이 굴러가게 하라 = 즐겁게 살자'], ['lord have mercy', '세상에! 맙소사! (놀랄 때)'], ['on the house', '가게가 내는, 공짜'], ['excuse me', '실례합니다'],
  ['that means a lot', '정말 큰 힘이 돼요, 고마워요'], ["i'll be", '이거 참, 놀랍군 (Well, I\'ll be...)'], ['got his eyes', '그의 눈을 닮았다'], ["it's your call", '네가 결정할 일이야'], ['your call', '네 결정'], ['take your time', '천천히 해'],
  ['go on', '어서 가 봐, 계속해'], ["don't be shy", '부끄러워하지 마'], ['the whole time', '내내, 처음부터 계속'], ['seen you around', '이 근처에서 본 적 있다'], ['all the time', '맨날, 항상'], ['back off', '물러서, 꺼져'],
  ["ain't over", '아직 끝나지 않았다'], ['gets what he wants', '원하는 건 손에 넣는다'], ['first-aid kit', '구급상자'], ['lead the way', '앞장서 줘'], ['straight to the point', '바로 본론으로'], ['not for sale', '팔 물건이 아니다'],
  ['change your mind', '마음을 바꾸다'], ['while you can', '할 수 있을 때'], ["it's a date", '데이트 약속이야'], ['small world', '세상 참 좁다'], ['good to see you again', '다시 만나서 반가워'], ['time to kill', '남는 시간'], ['check out', '구경하다, 살펴보다'],
  ["how's it going", '잘 지내? 어때?'], ['pretty good', '꽤 좋아'], ['how about you', '너는 어때?'], ["can't complain", '그럭저럭 괜찮아 (불평할 게 없어)'], ['have a good one', '좋은 하루 보내요'], ['do you have the time', '지금 몇 시예요?'],
  ['no worries', '괜찮아요, 걱정 마요'], ['thanks anyway', '아무튼 고마워요'], ['from around here', '이 동네 출신인'], ['not yet', '아직 아니에요'], ['looking around', '둘러보는 중'], ['have a blessed day', '좋은 하루 되세요 (축복을 빌며)'],
  ['what does that mean', '그게 무슨 뜻이에요?'], ["didn't have to", '그럴 필요 없었는데'], ['just a scratch', '그냥 긁힌 거예요'], ['sounds fun', '재밌겠다'], ['if you feel like it', '마음 내키면'], ['in trouble', '곤란한 상황인'],
  ['come back', '다시 오다'], ['turn left', '왼쪽으로 돌다'], ['walk up', '(길을) 따라 올라가다'], ['the other way around', '반대로'], ['nice to meet you', '만나서 반가워요'], ['call me', '~라고 불러'], ['everybody does', '다들 그래'],
  ["gotta be honest", '솔직히 말할게'], ['first time', '처음'], ['looking for', '~를 찾는'], ['made an old man real proud', '늙은이를 정말 뿌듯하게 했다'], ['on at nine', '9시에 무대에 오르는'], ['stop him', '저 사람 막아 줘'],
];
// 단어 찾기: 소문자, 앞뒤 문장부호 떼기
export const norm = (w) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z0-9à-ÿ']+|[^a-z0-9à-ÿ']+$/g, '').replace(/^'(?!em$)|'$/g, '');
export function lookup(w) {
  const k = norm(w); if (DICT[k]) return [k, DICT[k]];
  for (const [s, r] of [["'s", ''], ['s', ''], ['es', ''], ['ed', ''], ['ed', 'e'], ['ing', ''], ['ing', 'e']]) if (k.endsWith(s) && DICT[k.slice(0, -s.length) + r]) return [k.slice(0, -s.length) + r, DICT[k.slice(0, -s.length) + r]];
  return [k, null];
}
