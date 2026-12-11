// 이야기: 1장 '로열 스트리트의 이방인' + 2장 입구. 모든 대사는 영어(원어민 음성), 한국어는 도움말.
//  s = 말하는 사람, e = 표정, hide = 듣기 문제(글자 가림), q = 듣기 확인, ch = 내 대답 고르기
const SHOP_OFF = (G, dx, dz) => { const [x, z] = G.spot('fq', 'shopDoor'); return [x + dx, z + dz]; };

export const STEPS = [
  // 0. 도착
  { id: 'arrive', ch: '1장 · 로열 스트리트의 이방인', obj: '뉴올리언스 도착', sub: '',
    spawn: [55.5, 100.6, -Math.PI / 2],
    setup(G) { G.prop('taxi', 'taxi', 51.5, 101, Math.PI / 2); G.npc('luis', 'luis', 52.5, 99.2, Math.PI); G.prop('cart', 'cart', 37, 95.6, 0); G.npc('odette', 'odette', 38.6, 96.6, Math.PI); },
    auto: true, at: () => null,
    async run(G) {
      G.face('luis');
      await G.say([
        { nar: '서울에서 열네 시간을 날아왔어요. 할아버지가 남긴 건 낡은 레코드 가게 하나, 그리고 편지 한 장.' },
        { nar: "편지엔 이렇게 적혀 있었죠. 'Moonlight Records, Royal Street, New Orleans.' …영어는 거의 못 하는데." },
        { s: 'luis', e: 'smile', en: 'Alright, my friend. French Quarter, Decatur Street.', ko: '자, 친구. 프렌치 쿼터, 디케이터 스트리트예요.' },
        { s: 'luis', en: "That'll be twenty-three fifty.", ko: '23달러 50센트입니다.', hide: true },
        { q: '택시비는 얼마일까요?', who: 'luis', ch: [['$23.50', true], ['$20.50', false, "twenty-three fifty = 23.50. 가격은 이렇게 두 덩어리로 읽어요."], ['$32.15', false, 'twenty-three = 23, fifty = 50. 다시 들어 봐요 🔊']] },
        { ch: [
          { en: 'Here you go. Keep the change.', ko: '여기요. 잔돈은 괜찮아요.', ok: true },
          { en: 'Give me money.', ko: '돈 주세요.', why: "택시비는 내가 내야죠! 뭔가를 건넬 땐 'Here you go'.", re: { s: 'luis', e: 'surprised', en: "Uh... I think it's the other way around, man.", ko: '어… 반대인 것 같은데요.' } }] },
        { s: 'luis', e: 'laugh', en: 'Thanks, man! First time in New Orleans?', ko: '고마워요! 뉴올리언스는 처음이에요?' },
        { ch: [
          { en: "Yes, it's my first time.", ko: '네, 처음이에요.', ok: true },
          { en: 'Yes, I am first.', ko: '네, 제가 첫 번째예요.', why: "'I am first'는 '내가 1등'이라는 뜻이 돼요. 'It's my first time'을 통째로 기억해요." }] },
        { s: 'luis', e: 'happy', en: 'Welcome to the Big Easy! Let the good times roll!', ko: "'빅 이지'(뉴올리언스 별명)에 온 걸 환영해요! 즐겁게 지내요!" },
        { s: 'luis', en: 'If you get lost, just ask somebody. Folks around here love to talk.', ko: '길을 잃으면 아무한테나 물어봐요. 여기 사람들은 수다 떠는 걸 좋아하거든요.' },
        { nar: '목적지는 로열 스트리트. 하지만 어디가 어딘지 전혀 모르겠어요. 옆에서 프랄린을 파는 아주머니에게 길을 물어보자.' },
      ]);
      G.walkAway('luis', 51.5, 101, true);
    } },

  // 1. 길 묻기
  { id: 'ask', obj: '길을 물어보자', sub: '프랄린 파는 아주머니에게 말 걸기 (💬)',
    setup(G) { G.prop('cart', 'cart', 37, 95.6, 0); G.npc('odette', 'odette', 38.6, 96.6, Math.PI); },
    talk: 'odette',
    async run(G) {
      G.face('odette');
      await G.say([
        { p: 'odette', ch: [
          { en: 'Excuse me. Can you help me?', ko: '실례합니다. 좀 도와주실 수 있나요?', ok: true },
          { en: 'Hey! You! Help!', ko: '이봐요! 당신! 도와줘!', why: "모르는 사람에겐 'Excuse me'로 시작해요. 소리치면 놀라요.", re: { s: 'odette', e: 'surprised', en: 'Lord have mercy! You scared me, baby.', ko: '세상에! 깜짝 놀랐잖니, 얘.' } }] },
        { s: 'odette', e: 'smile', en: 'Sure, sugar. What do you need?', ko: '그럼, 얘야. 뭐가 필요하니?' },
        { ch: [
          { en: 'Where is Royal Street?', ko: '로열 스트리트가 어디예요?', ok: true },
          { en: 'Where Royal Street go?', ko: '로열 스트리트 어디 가?', why: "길을 물을 땐 'Where is ___?' 순서예요." }] },
        { s: 'odette', en: "Royal Street? Oh, that's easy, honey.", ko: '로열 스트리트? 아, 쉬워.' },
        { s: 'odette', e: 'smile2', en: 'Walk up St. Peter Street, two blocks. Then turn left on Royal.', ko: '세인트 피터 거리로 두 블록 올라가서, 로열에서 왼쪽으로 돌아.', hide: true },
        { q: '어떻게 가라고 했나요?', who: 'odette', ch: [['두 블록 가서 왼쪽', true], ['두 블록 가서 오른쪽', false, "'turn left' = 왼쪽으로 돌아요."], ['세 블록 가서 왼쪽', false, "'two blocks' = 두 블록."]] },
        { s: 'odette', en: 'What are you looking for over there?', ko: '거기서 뭘 찾는데?' },
        { ch: [
          { en: "Moonlight Records. It was my grandfather's shop.", ko: '문라이트 레코드요. 할아버지 가게였어요.', ok: true },
          { en: 'I look record.', ko: '나 레코드 봐.', why: "'I'm looking for ___' (___를 찾고 있어요)를 쓰면 좋아요. 여기선 가게 이름을 말해 봐요." }] },
        { s: 'odette', e: 'surprised', en: "Moonlight Records? You're Sonny Kim's grandbaby?", ko: '문라이트 레코드? 네가 써니 킴의 손주라고?' },
        { s: 'odette', e: 'sad', en: "Oh, honey... I'm so sorry about your granddaddy. He was a good man.", ko: '아이고… 할아버지 일은 정말 안됐구나. 좋은 분이셨는데.' },
        { ch: [
          { en: 'Thank you. That means a lot.', ko: '감사합니다. 정말 힘이 돼요.', ok: true },
          { en: "It's okay. No problem.", ko: '괜찮아요. 문제없어요.', why: "위로를 받을 땐 'No problem'이 어색해요. 'Thank you'라고 해요." }] },
        { s: 'odette', e: 'smile', en: 'Here, take a praline. On the house.', ko: '자, 프랄린 하나 가져가. 서비스야.' },
        { ch: [
          { en: "That's so kind of you. Thank you!", ko: '정말 친절하시네요. 감사합니다!', ok: true },
          { en: 'How much?', ko: '얼마예요?', ok: true, then: [{ s: 'odette', e: 'laugh', en: "Nothing, baby! 'On the house' means it's free.", ko: "공짜야! 'On the house'는 무료라는 뜻이야." }] }] },
        { nar: '달콤한 피칸 사탕을 받았어요. 세인트 피터 거리로 두 블록 ↑, 그리고 로열에서 왼쪽 ←!' },
      ]);
    } },

  // 2. 가게 찾기 → 얼 아저씨
  { id: 'shop', obj: '레코드 가게를 찾아가자', sub: '세인트 피터로 두 블록 ↑ → 로열에서 왼쪽 ←',
    setup(G) { G.prop('cart', 'cart', 37, 95.6, 0); G.npc('odette', 'odette', 38.6, 96.6, Math.PI); const [x, z] = SHOP_OFF(G, 2.4, 0.4); G.npc('earl', 'earl', x, z, 0, 'cross'); },
    at: (G) => G.spot('fq', 'shopDoor'), r: 4, auto: true,
    async run(G) {
      G.face('earl');
      await G.say([
        { nar: "보라색 건물에 'MOONLIGHT RECORDS' 간판. 문 앞에 중절모를 쓴 노인이 팔짱을 끼고 서 있어요." },
        { s: 'earl', e: 'neutral', en: "We're closed, son. Come back tomorrow.", ko: '문 닫았네, 젊은이. 내일 오게.' },
        { ch: [
          { en: "I'm Sonny Kim's grandson. My name is {me}.", ko: '전 써니 킴의 손자예요. 제 이름은 {me}예요.', ok: true, aff: { earl: 1 } },
          { en: 'Open the door.', ko: '문 열어.', why: '명령처럼 들려요. 먼저 내가 누군지 소개해요.', re: { s: 'earl', e: 'angry', en: 'Excuse me? Who do you think you are?', ko: '뭐라고? 자네가 뭔데?' } }] },
        { s: 'earl', e: 'surprised', en: "Sonny's grandson? Well, I'll be...", ko: '써니의 손자라고? 이거 참…' },
        { s: 'earl', e: 'smile', en: "Lord, you got his eyes. I'm Earl. Earl Batiste.", ko: '세상에, 눈이 꼭 닮았구먼. 난 얼이야. 얼 바티스트.' },
        { s: 'earl', en: 'Me and your granddaddy played music together for forty years. Best trumpet on Frenchmen Street.', ko: '자네 할아버지랑 40년을 같이 연주했지. 프렌치먼 스트리트 최고의 트럼펫이었어.' },
        { ch: [
          { en: 'Nice to meet you, Mr. Batiste.', ko: '만나서 반가워요, 바티스트 씨.', ok: true },
          { en: 'You are old man.', ko: '당신은 늙은 남자예요.', why: '무례하게 들려요! 처음 만나면 "Nice to meet you".', re: { s: 'earl', e: 'angry', en: "Hey now. I'm old, not deaf.", ko: '이봐. 늙었지, 귀먹진 않았어.' } }] },
        { s: 'earl', e: 'laugh', en: 'Call me Earl. Everybody does.', ko: '얼이라고 불러. 다들 그래.' },
        { s: 'earl', e: 'worried', en: "Listen, son. I gotta be honest with you. This shop is in trouble.", ko: '잘 들어. 솔직히 말할게. 이 가게가 곤란한 상황이야.' },
        { s: 'earl', e: 'angry', en: "A man named Vincent Marchand wants this building. He keeps sending his boys around.", ko: '빈센트 마샹이란 자가 이 건물을 노려. 부하들을 계속 보내지.' },
        { s: 'earl', en: "Your granddaddy always said no. Now it's your call.", ko: '자네 할아버지는 늘 거절했어. 이제 자네가 결정할 차례야.', hide: true },
        { q: '얼 아저씨가 마지막에 한 말은?', who: 'earl', ch: [['이제 네가 결정할 차례다', true], ['이제 네가 전화해라', false, "'It's your call'은 '네가 정해'라는 관용 표현이에요. 전화 얘기가 아니에요!"], ['할아버지가 전화했다', false, "call = 결정. 'your call' = 네 결정."]] },
        { ch: [
          { en: "I'm not selling. This was Grandpa's place.", ko: '안 팔 거예요. 할아버지의 가게였잖아요.', ok: true, aff: { earl: 1 } },
          { en: "I don't know yet. I need some time.", ko: '아직 모르겠어요. 시간이 좀 필요해요.', ok: true, then: [{ s: 'earl', e: 'smile', en: "That's fair. Take your time, son.", ko: '그럴 만하지. 천천히 생각해.' }] }] },
        { s: 'earl', e: 'smile', en: "Now go on down to Jackson Square. My granddaughter Claire is singing there tonight.", ko: '이제 잭슨 광장에 가 보게. 내 손녀 클레어가 오늘 밤 거기서 노래하거든.' },
        { s: 'earl', e: 'laugh', en: "Tell her Earl sent you. And hey — don't be shy.", ko: '얼이 보냈다고 해. 그리고 — 수줍어하지 말고.' },
        { nar: '잭슨 광장으로 돌아가요. 화면의 ★ 표시를 따라가세요.' },
      ]);
    } },

  // 3. 클레어 → 날치기
  { id: 'square', obj: '잭슨 광장에서 클레어 만나기', sub: '노래하는 사람에게 말 걸기 (💬)',
    setup(G) { const [x, z] = SHOP_OFF(G, 2.4, 0.4); G.npc('earl', 'earl', x, z, 0, 'cross'); G.npc('claire', 'claire', 50, 79, 0, 'sing'); G.crowd([[46, 84], [54, 84.5], [43, 81], [57, 81.5]], 50, 79); },
    talk: 'claire',
    async run(G) {
      G.face('claire'); G.anim('claire', 'sing');
      await G.say([
        { nar: '광장에 노랫소리가 울려 퍼져요. 맑고 깊은 목소리…' },
        { s: 'claire', e: 'smile2', en: '♪ Moonlight on Royal Street... you never walk alone... ♪', ko: '♪ 로열 스트리트의 달빛… 넌 결코 혼자 걷지 않아… ♪', learn: false },
        { fn: (G) => G.anim('claire', 'idle') },
        { s: 'claire', e: 'surprised', en: 'Oh! Hi. Were you listening the whole time?', ko: '어머! 안녕하세요. 계속 듣고 있었어요?' },
        { who: 'claire', ch: [
          { en: 'Yes. You have a beautiful voice.', ko: '네. 목소리가 정말 아름다워요.', ok: true, aff: { claire: 2 } },
          { en: 'Yes. You sing very good.', ko: '네. 노래 아주 좋게 해요.', ok: true, aff: { claire: 1 }, then: [{ s: 'claire', e: 'laugh', en: "Ha! You mean 'very well'? Thanks anyway.", ko: "하! 'very well' 말하는 거죠? 아무튼 고마워요." }] },
          { en: "No. I'm busy.", ko: '아니요. 바빠요.', why: '듣고 있었잖아요! 솔직하게 칭찬해 봐요.', re: { s: 'claire', e: 'sad', en: 'Oh... okay then.', ko: '아… 그렇군요.' } }] },
        { s: 'claire', e: 'blush', en: "Thank you. That's really sweet.", ko: '고마워요. 정말 다정하네요.' },
        { s: 'claire', e: 'smile', en: "I'm Claire. I don't think I've seen you around here.", ko: '전 클레어예요. 이 근처에서 본 적 없는 것 같은데요.' },
        { who: 'claire', ch: [
          { en: "I'm {me}. Earl sent me. I'm Sonny Kim's grandson.", ko: '전 {me}예요. 얼 아저씨가 보냈어요. 써니 킴의 손자예요.', ok: true, aff: { claire: 1 } },
          { en: 'My name {me}. I from Korea.', ko: '내 이름 {me}. 나 한국에서.', why: "'My name is {me}. I'm from Korea.' — is와 I'm이 빠지면 안 돼요." }] },
        { s: 'claire', e: 'surprised', en: "Wait — Sonny's grandson? Grandpa Earl talks about Sonny all the time!", ko: '잠깐 — 써니 할아버지 손자요? 우리 할아버지가 맨날 그분 얘기하는데!' },
        { s: 'claire', e: 'sad', en: 'He taught me my first song when I was little. I really miss him.', ko: '어릴 때 제 첫 노래를 가르쳐 주셨어요. 정말 보고 싶어요.' },
        { who: 'claire', ch: [
          { en: 'Me too. I wish I knew him better.', ko: '저도요. 할아버지를 더 잘 알았으면 좋았을 텐데.', ok: true, aff: { claire: 1 } },
          { en: 'Why?', ko: '왜요?', why: '상대가 슬픔을 말할 땐 공감해 주세요. "Me too"로 시작해 봐요.' }] },
        { s: 'claire', e: 'smile', en: "Well... welcome to New Orleans, {me}. You're gonna love it here.", ko: '음… 뉴올리언스에 온 걸 환영해요. 여기 정말 좋아하게 될 거예요.' },
        { fn: (G) => G.snatch() },
        { nar: '그때— 후드를 쓴 남자가 클레어의 가방을 낚아채 달아났어요!' },
        { s: 'claire', e: 'angry', en: 'Hey! My bag! Somebody stop him!', ko: '저기요! 내 가방! 누가 좀 잡아 줘요!' },
        { nar: '🏃 달리기를 켜고 쫓아가요! (PC: Shift 키)  멀어지면 놓쳐요.' },
      ]);
      await G.chase();
      await G.say([
        { s: 'thug', p: 'thug', name: 'Hooded Guy', e: 'angry', en: "Back off, man! This ain't your business!", ko: '꺼져! 네가 상관할 일 아니야!' },
        { s: 'thug', p: 'thug', name: 'Big Guy', e: 'smirk', en: 'You picked the wrong night to be a hero, kid.', ko: '영웅 놀이 하기엔 오늘 밤은 잘못 골랐어, 꼬마야.' },
        { nar: '👊 주먹, 🦵 발차기로 싸워요. 상대 발밑이 빨갛게 빛나면 💨 회피! (PC: J · K · L)' },
      ]);
      await G.fight();
      await G.say([
        { s: 'thug', p: 'thug', name: 'Big Guy', e: 'angry', en: "Ugh... This ain't over. Mr. Marchand always gets what he wants.", ko: '윽… 이걸로 끝 아니야. 마샹 사장님은 원하는 건 꼭 가져.' },
        { nar: '건달들이 비틀거리며 도망쳤어요. 손에는 클레어의 가방이 남았어요.' },
      ]);
    } },

  // 4. 클레어와 다시
  { id: 'claire2', obj: '클레어에게 가방을 돌려주자', sub: '클레어에게 말 걸기 (💬)',
    setup(G) { const p = G.player; G.npc('claire', 'claire', p.x + 3, p.z + 2, 0); G.walkTo('claire', p.x + 1.4, p.z + 0.6); },
    talk: 'claire',
    async run(G) {
      G.face('claire');
      await G.say([
        { s: 'claire', e: 'worried', en: '{me}! Are you okay? You got hurt!', ko: '{me}! 괜찮아요? 다쳤잖아요!' },
        { who: 'claire', ch: [
          { en: "I'm okay. Here's your bag.", ko: '괜찮아요. 여기 가방이요.', ok: true, aff: { claire: 2 } },
          { en: "I'm fine. It's just a scratch.", ko: '괜찮아요. 그냥 긁힌 거예요.', ok: true, aff: { claire: 2 } },
          { en: 'I am die.', ko: '나 죽다.', why: "문법이 틀렸어요. 아프다면 'It hurts', 괜찮다면 'I'm okay'." }] },
        { s: 'claire', e: 'blush', en: "You didn't have to do that... but thank you. Really.", ko: '그렇게까지 안 해도 됐는데… 고마워요. 진심으로.' },
        { s: 'claire', e: 'worried', en: 'Those guys work for Vincent Marchand. He wants Grandpa\'s shop.', ko: '저 사람들, 빈센트 마샹 밑에서 일해요. 할아버지 가게를 노리고 있어요.' },
        { s: 'claire', e: 'angry', en: 'He thinks he can buy the whole French Quarter.', ko: '프렌치 쿼터를 통째로 살 수 있다고 생각하나 봐요.' },
        { s: 'claire', e: 'smile', en: "Come on. Let's get you back to the shop. Grandpa has a first-aid kit.", ko: '가요. 가게로 돌아가요. 할아버지한테 구급상자가 있어요.' },
        { who: 'claire', ch: [
          { en: "Okay. Let's go together.", ko: '좋아요. 같이 가요.', ok: true, aff: { claire: 1 } },
          { en: 'Lead the way.', ko: '앞장서세요.', ok: true, aff: { claire: 1 } }] },
        { nar: '클레어와 함께 레코드 가게로 돌아가요. (★ 표시)' },
      ]);
      G.follow('claire');
    } },

  // 5. 가게 앞의 빈센트
  { id: 'vincent', obj: '클레어와 가게로 돌아가기', sub: '로열 스트리트의 문라이트 레코드',
    setup(G) { if (!G.npcs.claire) { const p = G.player; G.npc('claire', 'claire', p.x + 1.5, p.z + 1, 0); } G.follow('claire');
      const [x, z] = SHOP_OFF(G, 2.4, 0.4); G.npc('earl', 'earl', x, z, 0, 'cross'); const [vx, vz] = SHOP_OFF(G, -1.4, 1.4); G.npc('vincent', 'vincent', vx, vz, Math.PI / 2); const [tx, tz] = SHOP_OFF(G, -9, 6.5); G.npc('thugA', 'thug2', tx, tz, 0, 'cross'); },
    at: (G) => G.spot('fq', 'shopDoor'), r: 6, auto: true,
    async run(G) {
      G.follow(null); G.face('vincent');
      await G.say([
        { nar: '가게 앞에 검은 정장을 입은 남자가 서 있어요. 얼 아저씨의 표정이 굳어 있어요.' },
        { s: 'vincent', e: 'smirk', en: 'Ah. You must be the grandson. Vincent Marchand. A pleasure.', ko: '아. 손자분이시군. 빈센트 마샹이오. 반갑소.' },
        { s: 'vincent', en: "I'll get straight to the point. I'd like to buy this building. Two hundred thousand dollars. Cash.", ko: '단도직입적으로 말하죠. 이 건물을 사고 싶소. 20만 달러. 현금으로.', hide: true },
        { q: '빈센트가 제시한 금액은?', who: 'vincent', ch: [['20만 달러', true], ['2만 달러', false, 'two hundred thousand = 200,000 = 20만.'], ['200만 달러', false, '200만은 two million이에요.']] },
        { s: 'vincent', e: 'smile', en: 'A very generous offer. You could go back to Korea a rich man.', ko: '아주 후한 제안이지. 부자가 되어 한국으로 돌아갈 수 있소.' },
        { ch: [
          { en: "No, thank you. It's not for sale.", ko: '아니요, 괜찮습니다. 팔 물건이 아니에요.', ok: true, aff: { earl: 1, claire: 1 } },
          { en: "Sorry, I'm not interested.", ko: '죄송하지만 관심 없어요.', ok: true, aff: { earl: 1, claire: 1 } },
          { en: 'Yes! Money, please!', ko: '네! 돈 주세요!', aff: { claire: -1 }, why: '정말요? 할아버지의 가게인데… 다시 생각해 봐요.', re: { s: 'claire', e: 'sad', en: '{me}... seriously?', ko: '{me}… 진심이에요?' } }] },
        { s: 'vincent', e: 'angry', en: "Hm. You'll change your mind. Everybody does, eventually.", ko: '흠. 생각이 바뀔 거요. 결국엔 다들 그러니까.' },
        { s: 'vincent', e: 'smirk', en: 'Enjoy New Orleans... while you can.', ko: '뉴올리언스를 즐기시오… 즐길 수 있을 때.' },
        { fn: (G) => { G.walkAway('vincent', -60, -10); G.walkAway('thugA', -60, -12); } },
        { s: 'earl', e: 'smile', en: 'Son, you just made an old man real proud.', ko: '자네 덕에 이 늙은이가 아주 뿌듯하구먼.' },
        { s: 'claire', e: 'smile', en: "Hey, {me}. I'm singing at the Blue Heron on Frenchmen Street. Come tomorrow night?", ko: '저기, {me}. 프렌치먼 스트리트의 블루 헤론에서 노래해요. 내일 밤 올래요?' },
        { who: 'claire', ch: [
          { en: "I'd love to. I'll be there.", ko: '정말 가고 싶어요. 꼭 갈게요.', ok: true, aff: { claire: 2 } },
          { en: 'Sure, sounds fun.', ko: '좋아요, 재밌겠네요.', ok: true, aff: { claire: 1 } },
          { en: "Maybe. I don't know.", ko: '글쎄요. 모르겠어요.', ok: true, aff: { claire: -1 }, then: [{ s: 'claire', e: 'sad', en: 'Oh. Well... if you feel like it.', ko: '아. 음… 마음 내키면요.' }] }] },
        { s: 'claire', e: 'blush', en: "Great! It's a date— I mean, it's a plan!", ko: '좋아요! 데이트— 아니, 약속이에요!' },
        { nar: "📖 1장 끝 · '로열 스트리트의 이방인'\n동쪽 에스플러네이드 대로를 건너면 마리니 지역이에요. 프렌치먼 스트리트의 블루 헤론으로 가 보세요." },
      ]);
      G.chapterCard('1장 완료!', '로열 스트리트의 이방인');
    } },

  // 6. 2장 입구: 마리니
  { id: 'heron', ch: '2장 · 프렌치먼 스트리트', obj: '블루 헤론을 찾아가자', sub: '동쪽 에스플러네이드 대로를 건너 마리니로 →',
    setup(G) { const [x, z] = G.spot('mar', 'heron'); G.npc('luis', 'luis', x + 0.5, z + 2.2, -Math.PI / 2); },
    at: (G) => G.spot('mar', 'heron'), r: 5, auto: true,
    async run(G) {
      G.face('luis');
      await G.say([
        { nar: '푸른 네온의 THE BLUE HERON. 안에서 색소폰 소리가 새어 나와요.' },
        { s: 'luis', e: 'happy', en: "{me}! Hey, it's me, Luis — the cab driver!", ko: '{me}! 나야, 루이스 — 택시 기사!' },
        { s: 'luis', e: 'smile', en: 'I play bass here on weekends. Small world, huh?', ko: '주말엔 여기서 베이스를 쳐. 세상 좁지?' },
        { ch: [
          { en: 'Small world! Good to see you again.', ko: '세상 좁네요! 다시 만나서 반가워요.', ok: true },
          { en: 'The world is small size.', ko: '세상은 작은 사이즈예요.', why: "'Small world!' 자체가 '세상 참 좁다'는 관용 표현이에요." }] },
        { s: 'luis', en: "Claire's on at nine. You got some time to kill. Go check out the neighborhood!", ko: '클레어 공연은 9시야. 시간 좀 남았네. 동네 구경 좀 해 봐!' },
        { nar: '🎷 2장(스쿠터 추격전, 클럽 무대, 클레어와의 밤 산책)은 다음 업데이트에서 이어져요!\n지금은 자유롭게 돌아다니며 사람들에게 말을 걸어 보세요 (💬).' },
      ]);
    } },

  { id: 'free', obj: '자유 탐험', sub: '지나가는 사람에게 말 걸어 보기 (💬)', setup(G) { const [x, z] = G.spot('mar', 'heron'); G.npc('luis', 'luis', x + 0.5, z + 2.2, -Math.PI / 2); }, at: () => null },
];

// 지나가는 사람과 짧은 대화 (하면 할수록 표현 노트가 늘어요)
export const SMALLTALK = [
  [{ en: "Hey there! How's it going?", ko: '안녕하세요! 어떻게 지내요?' },
   { ch: [{ en: 'Pretty good. How about you?', ko: '꽤 좋아요. 당신은요?', ok: true }, { en: 'I go there.', ko: '나 저기 가.', why: "'How's it going?'은 '잘 지내?'예요. 'Pretty good'으로 답해요." }] },
   { en: "Can't complain. Have a good one!", ko: '그럭저럭요. 좋은 하루 보내요!' }],
  [{ en: 'Beautiful evening, huh?', ko: '멋진 저녁이죠?' },
   { ch: [{ en: "Yeah, it's really nice.", ko: '네, 정말 좋네요.', ok: true }, { en: 'Yes, I am beautiful.', ko: '네, 저는 아름다워요.', why: '날씨·풍경 얘기예요. "it\'s nice"로 받아요.' }] },
   { en: "Enjoy it while it lasts. It's gonna rain later.", ko: '즐길 수 있을 때 즐겨요. 이따 비 온대요.' }],
  [{ en: "Excuse me, do you have the time?", ko: '실례지만, 지금 몇 시예요?' },
   { ch: [{ en: "Sorry, I don't have a watch.", ko: '죄송해요, 시계가 없어요.', ok: true }, { en: 'Yes, I have a lot of time.', ko: '네, 시간 많아요.', why: "'Do you have the time?'은 '몇 시예요?'라는 뜻이에요. 'the'가 핵심!" }] },
   { en: 'No worries. Thanks anyway!', ko: '괜찮아요. 아무튼 고마워요!' }],
  [{ en: "You're not from around here, are you?", ko: '이 동네 사람 아니죠?' },
   { ch: [{ en: "No, I'm from Korea.", ko: '네, 한국에서 왔어요.', ok: true }, { en: 'Yes, I am not.', ko: '네, 아니에요.', why: "부가의문문엔 사실대로: 이 동네 사람이 아니면 'No, I'm from ___'." }] },
   { en: 'Korea! Welcome to New Orleans, man!', ko: '한국! 뉴올리언스에 온 걸 환영해요!' }],
  [{ en: 'Have you tried beignets yet?', ko: '베녜(튀긴 도넛) 먹어 봤어요?' },
   { ch: [{ en: 'Not yet. Are they good?', ko: '아직요. 맛있어요?', ok: true }, { en: 'I am beignets.', ko: '내가 베녜예요.', why: "'Not yet'(아직요)은 정말 자주 써요." }] },
   { en: "Oh, you gotta try 'em! There's a great café on Decatur.", ko: '꼭 먹어 봐요! 디케이터에 맛있는 카페가 있어요.' }],
  [{ en: 'You look a little lost, honey. Need help?', ko: '길 잃은 것 같은데, 도와줄까요?' },
   { ch: [{ en: "I'm okay, thanks. Just looking around.", ko: '괜찮아요, 고마워요. 그냥 둘러보는 중이에요.', ok: true }, { en: 'Lost! I am lost thing!', ko: '잃어버린! 나는 잃어버린 물건!', why: "'Just looking around'(그냥 둘러보는 중)는 가게에서도 자주 써요." }] },
   { en: 'Alright. Y\'all have a blessed day!', ko: '그래요. 좋은 하루 보내요!' }],
  [{ en: 'Nice shirt! Where did you get it?', ko: '셔츠 멋지네요! 어디서 샀어요?' },
   { ch: [{ en: 'Thanks! I got it in Seoul.', ko: '고마워요! 서울에서 샀어요.', ok: true }, { en: 'I get it yesterday store.', ko: '나 어제 가게 그거 사.', why: "과거엔 'got'. 'I got it in ___'(___에서 샀어요)." }] },
   { en: 'Seoul? Cool! I always wanted to go there.', ko: '서울? 멋지다! 늘 가 보고 싶었어요.' }],
  [{ en: 'Laissez les bons temps rouler!', ko: '(프랑스어) 즐거운 시간을 굴려라!' },
   { ch: [{ en: 'Sorry, what does that mean?', ko: '죄송한데, 그게 무슨 뜻이에요?', ok: true }, { en: 'Yes.', ko: '네.', why: "모르는 말은 'What does that mean?'으로 물어봐요. 정말 유용해요!" }] },
   { en: "It means 'Let the good times roll!' That's how we live down here.", ko: "'즐겁게 살자!'라는 뜻이에요. 여기 사람들은 그렇게 살죠." }],
];
