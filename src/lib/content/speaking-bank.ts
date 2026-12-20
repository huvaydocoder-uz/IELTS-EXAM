import type { CueCard } from "../types";

// IELTS Speaking savollar banki (original, IELTS uslubidagi).
// Har bir imtihonda tasodifiy: 2 ta Part 1 mavzusi, 1 ta Cue Card va unga bog'liq Part 3 savollari.

export interface Part1Topic {
  id: string;
  name: string;
  questions: string[];
}

export interface SpeakingCard extends CueCard {
  id: string;
  part3: string[];
}

export const PART1_TOPICS: Part1Topic[] = [
  { id: "work-study", name: "Work or studies", questions: ["Do you work or are you a student?", "What do you like most about your job or studies?", "Is there anything you would like to change about it?", "Do you think you will do the same kind of work in the future?"] },
  { id: "hometown", name: "Hometown", questions: ["Where is your hometown?", "What do you like most about living there?", "Has your hometown changed much in recent years?", "Would you like to live there in the future?"] },
  { id: "home", name: "Your home", questions: ["Do you live in a house or an apartment?", "Which room do you spend the most time in?", "What would you like to change about your home?", "Do you plan to live there for a long time?"] },
  { id: "food", name: "Food and cooking", questions: ["What kind of food do you like to eat?", "Do you enjoy cooking? Why or why not?", "Is there any food you disliked as a child but like now?", "Do people in your country often eat out?"] },
  { id: "music", name: "Music", questions: ["What kind of music do you usually listen to?", "When do you listen to music most?", "Did you learn to play an instrument as a child?", "Is live music popular where you live?"] },
  { id: "weather", name: "Weather and seasons", questions: ["What is the weather usually like in your country?", "Which season do you like best? Why?", "Does the weather affect your mood?", "Do you check the weather forecast often?"] },
  { id: "sport", name: "Sport and exercise", questions: ["Do you play any sports?", "How do you usually keep fit?", "Which sport is the most popular in your country?", "Did you do much sport at school?"] },
  { id: "reading", name: "Reading", questions: ["Do you like reading?", "What kind of books do you prefer?", "Do you read more on paper or on a screen?", "Did your parents read to you when you were a child?"] },
  { id: "phone", name: "Mobile phones", questions: ["How often do you use your phone?", "What do you mostly use it for?", "Could you live without a smartphone for a week?", "How old were you when you got your first phone?"] },
  { id: "friends", name: "Friends", questions: ["Do you have many close friends?", "What do you usually do together?", "Is it easy for you to make new friends?", "Do you prefer meeting friends at home or outside?"] },
  { id: "shopping", name: "Shopping", questions: ["Do you enjoy shopping?", "Do you prefer shopping online or in stores?", "What was the last thing you bought?", "Are there many markets in your city?"] },
  { id: "transport", name: "Transport", questions: ["How do you usually travel around your city?", "Is public transport good where you live?", "Do you like travelling by train?", "How could transport in your city be improved?"] },
  { id: "morning", name: "Daily routine", questions: ["Are you a morning person or a night person?", "What is the first thing you do after waking up?", "Has your daily routine changed recently?", "Do you prefer a fixed routine or a flexible day?"] },
  { id: "weekends", name: "Weekends", questions: ["What do you usually do at the weekend?", "Did you do anything special last weekend?", "Do you prefer to relax or be busy at weekends?", "Are weekends different now from when you were a child?"] },
  { id: "photos", name: "Photographs", questions: ["Do you like taking photos?", "What do you usually take photos of?", "Do you print your photos or keep them on your phone?", "Do you like being in photos yourself?"] },
  { id: "films", name: "Films and TV", questions: ["What kind of films do you enjoy?", "Do you prefer watching films at home or at the cinema?", "Is there a film you have watched more than once?", "Do you watch TV series?"] },
  { id: "names", name: "Names", questions: ["Does your name have a special meaning?", "Who chose your name?", "Do people in your country usually have long names?", "Would you ever like to change your name?"] },
  { id: "colours", name: "Colours", questions: ["What is your favourite colour?", "Are there colours you never wear?", "Do colours have special meanings in your culture?", "What colour would you paint your bedroom?"] },
  { id: "parks", name: "Parks and nature", questions: ["Are there many parks near where you live?", "How often do you spend time in nature?", "What do people do in parks in your city?", "Did you play outside a lot as a child?"] },
  { id: "internet", name: "The internet", questions: ["How much time do you spend online every day?", "What websites or apps do you use most?", "Do you think you spend too much time online?", "How did you first learn to use the internet?"] },
  { id: "travel", name: "Travel and holidays", questions: ["Do you like travelling?", "Where did you go on your last holiday?", "Do you prefer travelling alone or with others?", "Is there a place you would really like to visit?"] },
  { id: "learning", name: "Learning languages", questions: ["How long have you been learning English?", "What is the most difficult part of learning English for you?", "Would you like to learn another language?", "How do you practise English outside class?"] },
  { id: "gifts", name: "Gifts", questions: ["Do you enjoy giving gifts?", "What was the last gift you received?", "Is it difficult for you to choose gifts for people?", "Do people in your country give gifts on special days?"] },
  { id: "tea-coffee", name: "Tea and coffee", questions: ["Do you prefer tea or coffee?", "How many cups do you drink a day?", "Is tea important in your culture?", "Do you like going to cafés?"] },
  { id: "noise", name: "Noise", questions: ["Is the area where you live quiet or noisy?", "Are you bothered by noise?", "Do you prefer studying in silence or with some sound?", "What kinds of noise do you find relaxing?"] },
  { id: "handwriting", name: "Handwriting", questions: ["Do you write by hand much these days?", "Is your handwriting easy to read?", "Do you think children should still learn handwriting?", "When did you last write a letter by hand?"] },
];

type CardRow = [id: string, topic: string, bullets: string[], closing: string, part3: string[]];

const CARD_ROWS: CardRow[] = [
  ["book", "Describe a book that you have recently read.", ["what the book is", "who wrote it", "what it is about"], "and explain why you would recommend it to others.", ["Do people read less than they used to?", "Are printed books going to disappear?", "Why do some people prefer non-fiction to novels?", "Should schools make reading compulsory?"]],
  ["place-impression", "Describe a place you visited that left a strong impression on you.", ["where it is", "when you went there", "what you did there"], "and explain why it made such an impression on you.", ["Why do people like to visit famous places?", "Does tourism do more good or harm to a local area?", "How has travel changed in the last few decades?", "Should historic places limit the number of visitors?"]],
  ["skill", "Describe a skill you learned that you think is useful.", ["what the skill is", "how you learned it", "how long it took"], "and explain why you think it is useful.", ["Which skills are most important for young people today?", "Is it better to learn skills at school or at work?", "Do older people find it hard to learn new skills?", "Will machines replace skilled workers?"]],
  ["influential-person", "Describe a person who has influenced you a lot.", ["who this person is", "how you know them", "what they are like"], "and explain how they have influenced you.", ["Who has more influence on children: parents or teachers?", "Can celebrities be good role models?", "How do friends influence teenagers?", "Is it good to copy someone you admire?"]],
  ["technology", "Describe a piece of technology you use every day.", ["what it is", "when you started using it", "what you use it for"], "and explain how your life would be different without it.", ["Has technology made people's lives easier or more stressful?", "Do older people find new technology difficult?", "Should children's screen time be limited?", "What technology will change our lives in the future?"]],
  ["festival", "Describe a festival or celebration that is important in your country.", ["what it is called", "when it takes place", "what people do"], "and explain why it is important.", ["Why are traditional festivals important?", "Are festivals becoming too commercial?", "How have celebrations changed compared to the past?", "Should children learn about other countries' festivals?"]],
  ["childhood-memory", "Describe a happy memory from your childhood.", ["what happened", "where and when it happened", "who you were with"], "and explain why you still remember it.", ["Is childhood today happier than in the past?", "Why do people remember some events better than others?", "Do children today have enough free time?", "How important are family traditions?"]],
  ["helpful-act", "Describe a time when you helped someone.", ["who you helped", "what the situation was", "how you helped"], "and explain how you felt about it.", ["Are people less willing to help strangers nowadays?", "Should schools teach children to volunteer?", "Why do some people prefer to help anonymously?", "Who should help poor people: the government or individuals?"]],
  ["journey", "Describe a long journey you have made.", ["where you went", "how you travelled", "who you travelled with"], "and explain what you remember most about it.", ["What are the advantages of travelling by plane rather than by train?", "Why do some people dislike long journeys?", "How will transport change in the future?", "Is it better to travel in your own country or abroad?"]],
  ["goal", "Describe a goal you would like to achieve in the future.", ["what the goal is", "when you set it", "what you need to do to achieve it"], "and explain why this goal is important to you.", ["Is it important to set long-term goals?", "Why do many people give up on their goals?", "Do young people today have different goals from their parents?", "Should success be measured by money?"]],
  ["restaurant", "Describe a restaurant you enjoyed going to.", ["where it is", "what kind of food it serves", "who you went with"], "and explain why you enjoyed it.", ["Why do people eat out more often than before?", "Is fast food bad for society?", "Should restaurants show calorie information?", "How has the food people eat changed in your country?"]],
  ["advice", "Describe a piece of advice you received that was useful.", ["who gave you the advice", "what the advice was", "when you received it"], "and explain why it was useful.", ["Who do young people usually ask for advice?", "Is advice from the internet reliable?", "Why do some people refuse to take advice?", "Do professionals give better advice than friends?"]],
  ["building", "Describe a building that you find interesting.", ["where it is", "what it looks like", "what it is used for"], "and explain why you find it interesting.", ["Should old buildings be preserved or replaced?", "What makes a city attractive?", "Do modern buildings look too similar?", "Who should pay for protecting historic buildings?"]],
  ["teacher", "Describe a teacher who you remember well.", ["who the teacher was", "what subject they taught", "what they were like"], "and explain why you remember them.", ["What makes a good teacher?", "Will online learning replace classroom teachers?", "Should teachers be paid more?", "Is discipline in schools better or worse than before?"]],
  ["website", "Describe a website or app that you find useful.", ["what it is", "how you found out about it", "how often you use it"], "and explain why you find it useful.", ["Do people rely too much on apps?", "How can people protect their privacy online?", "Should social media companies be more controlled?", "How has the internet changed the way people shop?"]],
  ["difficult-decision", "Describe a difficult decision you made.", ["what the decision was", "when you made it", "what options you had"], "and explain how you felt after making it.", ["Do young people make decisions too quickly?", "Should parents make important decisions for their children?", "Why do some people find it hard to make decisions?", "Is it better to decide alone or in a group?"]],
  ["sport-event", "Describe a sporting event you watched or took part in.", ["what the event was", "where and when it happened", "who you were with"], "and explain why it was memorable.", ["Why do people enjoy watching sport?", "Are professional athletes paid too much?", "Should governments spend money on hosting big sports events?", "How can people be encouraged to exercise more?"]],
  ["park-garden", "Describe a park or garden you like to visit.", ["where it is", "what it looks like", "what people do there"], "and explain why you like it.", ["Why are green spaces important in cities?", "Should building on parkland ever be allowed?", "Do children spend enough time outdoors?", "How can cities become more environmentally friendly?"]],
  ["gift", "Describe a gift you gave to someone.", ["what the gift was", "who you gave it to", "why you chose it"], "and explain how the person reacted.", ["Is it better to give money or a present?", "Do people spend too much on gifts?", "How have gift-giving customs changed?", "Are handmade gifts more valuable than bought ones?"]],
  ["film", "Describe a film that you enjoyed watching.", ["what the film was", "when you watched it", "what it was about"], "and explain why you enjoyed it.", ["Why are films from some countries popular around the world?", "Will cinemas survive streaming services?", "Should films be used in education?", "Do violent films affect young people?"]],
  ["proud-moment", "Describe a time when you felt proud of yourself.", ["what you did", "when it happened", "who was there"], "and explain why you felt proud.", ["Should parents praise children often?", "Is competition good for children?", "Why do some people find it hard to accept praise?", "What achievements are most valued in your society?"]],
  ["neighbour", "Describe a neighbour you know well.", ["who they are", "how long you have known them", "what they are like"], "and explain why you get on well with them.", ["Are relationships between neighbours weaker than before?", "How can communities become closer?", "Is it better to live in a city or a village?", "What problems can neighbours cause?"]],
  ["object-value", "Describe an object that has special value for you.", ["what it is", "where you got it", "how long you have had it"], "and explain why it is valuable to you.", ["Why do people keep things they no longer use?", "Are people too materialistic nowadays?", "Should museums return objects to their countries of origin?", "Do young people value possessions differently from older people?"]],
  ["change", "Describe a change that improved your life.", ["what the change was", "when it happened", "how it happened"], "and explain how it improved your life.", ["Why are some people afraid of change?", "What changes have happened in your city recently?", "Is it better to change jobs often or stay in one?", "How can older people adapt to a changing world?"]],
  ["environment", "Describe something you do to help the environment.", ["what you do", "when you started doing it", "how often you do it"], "and explain why you think it is important.", ["Who is more responsible for protecting the environment: individuals or governments?", "Should plastic bags be banned?", "How can schools teach children about the environment?", "Will electric cars solve pollution problems?"]],
  ["hobby", "Describe a hobby you enjoy.", ["what the hobby is", "when you started it", "how much time you spend on it"], "and explain why you enjoy it.", ["Why is it important to have hobbies?", "Do people have less free time than before?", "Can a hobby become a career?", "Which hobbies are popular among young people in your country?"]],
  ["party", "Describe a party or gathering you attended.", ["what the occasion was", "where it took place", "who was there"], "and explain whether you enjoyed it.", ["Why do people like to celebrate with others?", "Are big weddings a waste of money?", "How have family gatherings changed?", "Do young people prefer online or real-life socialising?"]],
  ["lost-item", "Describe a time when you lost something important.", ["what you lost", "where and when you lost it", "what you did to find it"], "and explain how you felt.", ["Why do people lose things more easily when they are busy?", "Should people who find lost property get a reward?", "Is technology helping people keep track of things?", "Are people today more careless than before?"]],
  ["city-visit", "Describe a city you would like to visit.", ["which city it is", "how you know about it", "what you would do there"], "and explain why you would like to visit it.", ["What attracts tourists to big cities?", "Should tourists learn the local language?", "Is international travel good for understanding other cultures?", "What problems do very popular cities face?"]],
  ["online-course", "Describe something you learned online.", ["what you learned", "which website or platform you used", "how long it took"], "and explain how useful it was.", ["What are the advantages of online learning?", "Can online degrees be as good as traditional ones?", "Why do many people not finish online courses?", "How will education change in the next 20 years?"]],
  ["family-member", "Describe a family member you spend a lot of time with.", ["who this person is", "what you do together", "how often you see them"], "and explain why you enjoy their company.", ["Are families today smaller than in the past?", "Should elderly parents live with their children?", "How do families spend time together in your country?", "Is it important for children to know their grandparents?"]],
  ["advertisement", "Describe an advertisement you remember.", ["where you saw it", "what product it was for", "what it showed"], "and explain why you remember it.", ["Do advertisements influence what people buy?", "Should advertising aimed at children be banned?", "Is there too much advertising online?", "What makes an advertisement effective?"]],
  ["rule", "Describe a rule at school or work that you agreed with.", ["what the rule was", "where it was", "why it existed"], "and explain why you agreed with it.", ["Why do some young people break rules?", "Should school uniforms be compulsory?", "Are there too many rules in modern life?", "How should rule-breakers be treated?"]],
  ["invention", "Describe an invention that changed the world.", ["what it is", "who invented it", "how it is used"], "and explain how it changed the world.", ["What inventions do we need most today?", "Should governments fund scientific research?", "Do all inventions make life better?", "Why do some countries produce more inventions than others?"]],
  ["busy-day", "Describe a day when you were very busy.", ["when it was", "what you had to do", "how you managed your time"], "and explain how you felt at the end of the day.", ["Why are people so busy nowadays?", "Is it possible to have a good work-life balance?", "Should the working week be shorter?", "How does stress affect people's health?"]],
  ["traditional-food", "Describe a traditional dish from your country.", ["what it is", "how it is made", "when people eat it"], "and explain why it is popular.", ["Are traditional dishes losing popularity?", "Should children learn to cook at school?", "How has globalisation affected what people eat?", "Is home cooking healthier than eating out?"]],
  ["quiet-place", "Describe a quiet place you like to go to.", ["where it is", "how often you go there", "what you do there"], "and explain why you like going there.", ["Why do people need quiet time?", "Is noise pollution a serious problem in cities?", "Do young people find it hard to be alone?", "Should there be more quiet areas in public places?"]],
  ["mistake", "Describe a mistake you made and what you learned from it.", ["what the mistake was", "when it happened", "what the result was"], "and explain what you learned from it.", ["Is it good for children to make mistakes?", "Why do some people find it hard to admit mistakes?", "Should employees be punished for mistakes at work?", "Can society learn from mistakes in history?"]],
  ["future-job", "Describe a job you would like to do in the future.", ["what the job is", "what qualifications it needs", "what the work involves"], "and explain why you would like to do it.", ["What jobs will be popular in the future?", "Is job satisfaction more important than salary?", "Should students choose subjects based on future jobs?", "Will artificial intelligence create or destroy jobs?"]],
  ["river-lake-sea", "Describe a river, lake or sea you have visited.", ["where it is", "when you went there", "what you did there"], "and explain how you felt about the place.", ["Why do people like living near water?", "How can we reduce water pollution?", "Is water a resource that people waste?", "Should beaches be free for everyone?"]],
  ["song", "Describe a song that has special meaning for you.", ["what the song is", "when you first heard it", "what it is about"], "and explain why it is special to you.", ["Why do people of different ages like different music?", "Should music be a compulsory school subject?", "How has technology changed the music industry?", "Can music bring people from different cultures together?"]],
  ["exciting-news", "Describe a piece of good news you received.", ["what the news was", "how you heard about it", "who you shared it with"], "and explain why it was good news for you.", ["How do most people get news nowadays?", "Is there too much negative news in the media?", "Can people trust news on social media?", "Should children watch the news?"]],
];

export const SPEAKING_CARDS: SpeakingCard[] = CARD_ROWS.map(([id, topic, bullets, closing, part3]) => ({
  id,
  topic,
  bullets,
  closing,
  part3,
}));

/** Bitta imtihon uchun savollar rejasi (client'da saqlanadi va har turda serverga qaytariladi) */
export interface SpeakingPlan {
  part1: { topic: string; questions: string[] }[];
  cardId: string;
  cueCard: CueCard;
  part3: string[];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Tasodifiy reja. avoidCardIds — foydalanuvchi yaqinda ko'rgan Cue Card'lar (takrorlanmasligi uchun). */
export function createSpeakingPlan(avoidCardIds: string[] = []): SpeakingPlan {
  const topics = shuffle(PART1_TOPICS.filter((t) => t.id !== "work-study" && t.id !== "hometown")).slice(0, 2);
  // Birinchi mavzu: ish/o'qish yoki tug'ilgan shahar (haqiqiy imtihondagidek), keyin 2 ta tasodifiy mavzu
  const opener = Math.random() < 0.5 ? PART1_TOPICS[0]! : PART1_TOPICS[1]!;
  // Har mavzudan 2 ta savol: kirish savoli + qolganlaridan bittasi
  const part1 = [opener, ...topics].map((t) => ({
    topic: t.name,
    questions: [t.questions[0]!, shuffle(t.questions.slice(1))[0]!],
  }));
  const pool = SPEAKING_CARDS.filter((c) => !avoidCardIds.includes(c.id));
  const card = shuffle(pool.length ? pool : SPEAKING_CARDS)[0]!;
  return {
    part1,
    cardId: card.id,
    cueCard: { topic: card.topic, bullets: card.bullets, closing: card.closing },
    part3: shuffle(card.part3),
  };
}

/** Part 1 savollarini tartib bilan tekis ro'yxatga aylantirish */
export function flatPart1(plan: SpeakingPlan): string[] {
  return plan.part1.flatMap((t) => t.questions);
}

/**
 * Rejadan keyingi "skript" savolni topadi (null — bu bosqichda tayyor savol yo'q).
 * stage/asked — hozirgi bosqich va unda berilgan savollar soni (planTurn bilan bir xil).
 */
export function scriptedQuestion(
  plan: SpeakingPlan | null | undefined,
  stage: string,
  asked: number,
  nextStage: string,
): { question: string; newTopic: string | null } | null {
  if (!plan) return null;
  if (nextStage === "PART_1" && stage === "PART_1") {
    const flat = flatPart1(plan);
    const i = asked - 1;
    if (i < 0 || i >= flat.length) return null;
    let n = 0;
    for (const t of plan.part1) {
      if (i === n) return { question: flat[i]!, newTopic: t.topic };
      n += t.questions.length;
    }
    return { question: flat[i]!, newTopic: null };
  }
  if (stage === "PART_2_SPEAK" && nextStage === "PART_3") return plan.part3[0] ? { question: plan.part3[0], newTopic: null } : null;
  if (stage === "PART_3" && nextStage === "PART_3") return plan.part3[asked] ? { question: plan.part3[asked]!, newTopic: null } : null;
  return null;
}
