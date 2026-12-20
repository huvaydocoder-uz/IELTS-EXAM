// IELTS Academic Reading mashqlari: asl (original) matnlar va savollar.
// To'g'ri javoblar faqat serverda ishlatiladi — mijozga publicPassage() orqali javobsiz nusxa yuboriladi.

export type QuestionType = "tfng" | "mcq" | "gap";

export interface ReadingQuestion {
  id: string;
  text: string;
  options?: string[]; // mcq uchun: "A ...", "B ..." tartibida
  answer: string[]; // qabul qilinadigan javoblar (tfng: TRUE/FALSE/NOT GIVEN, mcq: harf, gap: so'zlar)
}

export interface QuestionGroup {
  type: QuestionType;
  instructions: string;
  questions: ReadingQuestion[];
}

export interface ReadingPassage {
  id: string;
  title: string;
  topic: string;
  minutes: number;
  paragraphs: string[];
  groups: QuestionGroup[];
}

export type PublicPassage = Omit<ReadingPassage, "groups"> & {
  groups: (Omit<QuestionGroup, "questions"> & { questions: Omit<ReadingQuestion, "answer">[] })[];
};

const TFNG = `Do the following statements agree with the information given in the passage? Write TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, or NOT GIVEN if there is no information on this.`;
const MCQ = "Choose the correct letter, A, B, C or D.";
const GAP = "Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.";

export const READING_PASSAGES: ReadingPassage[] = [
  {
    id: "rd-aral-sea",
    title: "The Shrinking of the Aral Sea",
    topic: "Environment",
    minutes: 20,
    paragraphs: [
      "Until the middle of the twentieth century, the Aral Sea, lying between present-day Kazakhstan and Uzbekistan, was one of the largest inland bodies of water in the world. Fed by two great rivers, the Amu Darya from the south and the Syr Darya from the north-east, it supported a thriving fishing industry and moderated the harsh continental climate of the surrounding region. Port towns such as Moynaq were busy centres where thousands of people worked in fishing and fish processing.",
      "The decline began in the 1960s, when large-scale irrigation schemes were introduced to turn the surrounding deserts into farmland. Vast quantities of river water were diverted through canals to grow cotton, a crop that requires a great deal of water. Many of these canals were unlined, so a large share of the water soaked into the sand or evaporated before it ever reached the fields. As less and less water flowed into the sea, its surface level started to fall steadily.",
      "The consequences were dramatic. Over the following decades the sea lost most of its volume and eventually split into separate northern and southern parts. Salinity rose so sharply that most native fish species disappeared, and the fishing industry collapsed. Former harbours were left many kilometres from the water, and abandoned ships lying on the sand became a symbol of the disaster. The exposed seabed formed a new desert, often called the Aralkum.",
      "The environmental damage did not stop at the shoreline. Strong winds pick up salt and dust from the dry seabed, which in the past was contaminated by fertilisers and pesticides washed down from farms, and carry it over towns and fields. Local people have reported higher rates of respiratory illness, and the salty dust has reduced crop yields across a wide area. Without the moderating effect of a large body of water, summers in the region have become hotter and winters colder.",
      "Efforts to reverse the damage have had mixed results. In the north, Kazakhstan completed a dam in 2005 that separates the smaller northern sea from the southern basin. Water levels behind the dam rose more quickly than many experts had predicted, salinity fell, and fish returned, allowing a modest revival of local fishing. The larger southern sea, however, has continued to shrink, and its eastern basin has at times dried up almost completely.",
      "On the exposed seabed, foresters have planted millions of saxaul shrubs, a hardy desert plant whose roots help to hold the soil in place and reduce dust storms. Scientists argue that the long-term future of the region depends on using irrigation water far more efficiently, for example by lining canals and adopting modern watering techniques. The Aral Sea is now studied around the world as a warning of how quickly human activity can transform an entire landscape.",
    ],
    groups: [
      {
        type: "tfng",
        instructions: TFNG,
        questions: [
          { id: "q1", text: "The Aral Sea was once among the world's largest inland bodies of water.", answer: ["TRUE"] },
          { id: "q2", text: "Cotton was chosen because it needs very little water.", answer: ["FALSE"] },
          { id: "q3", text: "Much of the diverted water was lost before reaching the fields.", answer: ["TRUE"] },
          { id: "q4", text: "Tourism to see the abandoned ships has become the main income in Moynaq.", answer: ["NOT GIVEN"] },
          { id: "q5", text: "The northern sea recovered more slowly than experts expected after the dam was built.", answer: ["FALSE"] },
        ],
      },
      {
        type: "mcq",
        instructions: MCQ,
        questions: [
          {
            id: "q6",
            text: "According to the passage, the dust from the dry seabed is harmful because it",
            options: ["A blocks sunlight for several months", "B contains salt and farm chemicals", "C pollutes the rivers that feed the sea", "D makes the winters warmer"],
            answer: ["B"],
          },
          {
            id: "q7",
            text: "What happened to the climate of the region as the sea shrank?",
            options: ["A It became more humid.", "B It became milder all year.", "C Temperature extremes increased.", "D Rainfall increased in summer."],
            answer: ["C"],
          },
          {
            id: "q8",
            text: "Saxaul shrubs are planted mainly to",
            options: ["A provide food for livestock", "B produce wood for local people", "C stabilise the soil and reduce dust", "D lower the salinity of the water"],
            answer: ["C"],
          },
        ],
      },
      {
        type: "gap",
        instructions: GAP,
        questions: [
          { id: "q9", text: "The Aral Sea was fed by the Amu Darya and the ________.", answer: ["Syr Darya", "the Syr Darya"] },
          { id: "q10", text: "Many irrigation canals were ________, which caused water to be lost.", answer: ["unlined"] },
          { id: "q11", text: "The new desert on the former seabed is often called the ________.", answer: ["Aralkum", "the Aralkum"] },
          { id: "q12", text: "Scientists recommend lining canals and adopting modern ________.", answer: ["watering techniques"] },
        ],
      },
    ],
  },
  {
    id: "rd-teen-sleep",
    title: "Why Teenagers Sleep Late",
    topic: "Health",
    minutes: 20,
    paragraphs: [
      "Parents have long complained that teenagers stay up late and are impossible to wake in the morning. For many years this behaviour was blamed on laziness or the attractions of television and, more recently, smartphones. Research carried out over the past few decades, however, suggests that the explanation is at least partly biological.",
      "Every human has an internal body clock, known as the circadian rhythm, which controls when we feel alert and when we feel sleepy. One of the key signals in this system is melatonin, a hormone released in the evening that prepares the body for sleep. Studies have shown that during adolescence the release of melatonin shifts later in the evening, often by one to two hours. As a result, many teenagers simply do not feel tired at the time when younger children and adults do.",
      "At the same time, teenagers still need a great deal of sleep, typically between eight and ten hours a night according to most sleep specialists. When a teenager who cannot fall asleep before midnight has to get up at half past six for school, the result is a chronic shortage of sleep. Researchers have linked this shortage to poorer concentration, lower exam results, irritability and even an increased risk of road accidents among young drivers.",
      "Screens make the problem worse. The blue light given off by phones and tablets can delay the release of melatonin even further, and the stimulating content of games and social media keeps the brain active. Sleep experts therefore advise families to switch off devices at least an hour before bed, although they admit that this advice is often ignored.",
      "Some schools have responded by starting the day later. In several trials, moving the start time from around eight o'clock to nine or later led to students sleeping longer, attending more regularly and achieving slightly better grades. Critics point out that later start times can be difficult for working parents and for organising after-school sports, and the evidence on academic results is not yet conclusive.",
      "Most researchers agree that the solution is not simply to tell teenagers to go to bed earlier. Instead, they recommend a combination of measures: consistent sleep and wake times, even at weekends, plenty of daylight in the morning, which helps to reset the body clock, and school timetables that take adolescent biology into account.",
    ],
    groups: [
      {
        type: "tfng",
        instructions: TFNG,
        questions: [
          { id: "q1", text: "Research suggests teenage sleep patterns are partly caused by biology.", answer: ["TRUE"] },
          { id: "q2", text: "During adolescence melatonin is released earlier in the evening.", answer: ["FALSE"] },
          { id: "q3", text: "Girls are affected by the sleep shift more than boys.", answer: ["NOT GIVEN"] },
          { id: "q4", text: "Lack of sleep has been linked to a higher risk of road accidents among young drivers.", answer: ["TRUE"] },
          { id: "q5", text: "Most families follow the advice to switch off devices before bed.", answer: ["FALSE"] },
        ],
      },
      {
        type: "mcq",
        instructions: MCQ,
        questions: [
          {
            id: "q6",
            text: "How many hours of sleep do most specialists say teenagers need?",
            options: ["A six to seven", "B seven to eight", "C eight to ten", "D ten to twelve"],
            answer: ["C"],
          },
          {
            id: "q7",
            text: "What does the passage say about later school start times?",
            options: ["A They have been rejected by most schools.", "B They clearly improve exam results.", "C They helped students sleep longer in trials.", "D They make sports easier to organise."],
            answer: ["C"],
          },
          {
            id: "q8",
            text: "Morning daylight is recommended because it",
            options: ["A helps to reset the body clock", "B increases melatonin in the morning", "C reduces the need for sleep", "D improves eyesight"],
            answer: ["A"],
          },
        ],
      },
      {
        type: "gap",
        instructions: GAP,
        questions: [
          { id: "q9", text: "The internal body clock is also called the ________.", answer: ["circadian rhythm", "the circadian rhythm"] },
          { id: "q10", text: "Melatonin is a ________ that prepares the body for sleep.", answer: ["hormone"] },
          { id: "q11", text: "The ________ from phones and tablets can delay melatonin release.", answer: ["blue light"] },
          { id: "q12", text: "Researchers recommend keeping sleep times consistent, even at ________.", answer: ["weekends"] },
        ],
      },
    ],
  },
  {
    id: "rd-desalination",
    title: "Turning Seawater into Drinking Water",
    topic: "Technology",
    minutes: 20,
    paragraphs: [
      "Although water covers most of the Earth's surface, only a tiny fraction of it is fresh water that people can drink. As populations grow and droughts become more frequent, many countries are turning to desalination, the process of removing salt from seawater, to secure their water supply.",
      "The oldest method is thermal distillation. Seawater is heated until it turns into steam, leaving the salt behind, and the steam is then cooled and collected as fresh water. This approach is reliable but uses enormous amounts of energy, which is why it was traditionally found in places where fuel was cheap and plentiful, such as parts of the Middle East.",
      "Today, the most widely used technology is reverse osmosis. Instead of boiling the water, powerful pumps push seawater through extremely fine membranes. Water molecules can pass through these membranes, but salt and most other impurities cannot. Improvements in membrane design and in devices that recover energy from the high-pressure waste stream have cut the energy needed for reverse osmosis dramatically over the past thirty years.",
      "Despite these advances, desalination faces serious criticism. Plants still consume much more energy than conventional water treatment, and if that energy comes from fossil fuels, desalination adds to greenhouse gas emissions. A second concern is brine, the very salty liquid left over after fresh water has been extracted. For every litre of drinking water produced, a plant typically creates more than a litre of brine, which is usually pumped back into the sea. If it is not properly diluted, the brine can harm marine life on the seabed near the outlet.",
      "Engineers are working on solutions to both problems. Several new plants are powered partly or entirely by solar and wind energy, and some researchers are exploring ways to extract valuable minerals, such as magnesium and lithium, from brine so that it becomes a resource rather than waste. Better outlet designs that spread the brine over a wider area can also reduce its impact.",
      "Experts generally agree that desalination should not be the first option. Reducing leaks in existing pipes, recycling wastewater and using water more efficiently in agriculture are usually cheaper. Nevertheless, for dry coastal cities with few alternatives, desalination is likely to play an increasingly important role.",
    ],
    groups: [
      {
        type: "tfng",
        instructions: TFNG,
        questions: [
          { id: "q1", text: "Most of the water on Earth is suitable for drinking.", answer: ["FALSE"] },
          { id: "q2", text: "Thermal distillation was traditionally used where fuel was cheap.", answer: ["TRUE"] },
          { id: "q3", text: "The energy needed for reverse osmosis has fallen greatly in recent decades.", answer: ["TRUE"] },
          { id: "q4", text: "Desalinated water is more expensive for households than bottled water.", answer: ["NOT GIVEN"] },
          { id: "q5", text: "Desalination plants produce less brine than drinking water.", answer: ["FALSE"] },
        ],
      },
      {
        type: "mcq",
        instructions: MCQ,
        questions: [
          {
            id: "q6",
            text: "In reverse osmosis, salt is removed by",
            options: ["A boiling the seawater", "B adding chemicals", "C forcing water through membranes", "D freezing the water"],
            answer: ["C"],
          },
          {
            id: "q7",
            text: "Why can brine be a problem?",
            options: ["A It can harm sea life near the outlet.", "B It blocks the membranes.", "C It increases air pollution.", "D It makes drinking water salty."],
            answer: ["A"],
          },
          {
            id: "q8",
            text: "According to experts, desalination should be",
            options: ["A used before other solutions", "B considered after cheaper options", "C banned in coastal cities", "D limited to the Middle East"],
            answer: ["B"],
          },
        ],
      },
      {
        type: "gap",
        instructions: GAP,
        questions: [
          { id: "q9", text: "In thermal distillation, seawater is heated until it becomes ________.", answer: ["steam"] },
          { id: "q10", text: "The salty liquid left after extraction is called ________.", answer: ["brine"] },
          { id: "q11", text: "Some new plants are powered by solar and ________.", answer: ["wind energy", "wind"] },
          { id: "q12", text: "Researchers hope to extract minerals such as magnesium and ________ from brine.", answer: ["lithium"] },
        ],
      },
    ],
  },
  {
    id: "rd-mycelium",
    title: "Building with Fungi",
    topic: "Science",
    minutes: 20,
    paragraphs: [
      "When most people think of fungi, they picture mushrooms. Yet the mushroom is only the fruit of a much larger organism. Beneath the surface lies the mycelium, a dense network of thread-like structures called hyphae that can spread through soil and wood over remarkable distances. In recent years, designers and engineers have begun to see this network as a potential building material.",
      "The basic process is surprisingly simple. Agricultural waste such as straw, sawdust or corn husks is mixed with fungal spores and packed into a mould. Over several days, the mycelium grows through the material, digesting part of it and binding the loose particles together into a solid mass. The block is then heated or dried, which stops the growth and leaves a light, firm material that takes the shape of the mould.",
      "Mycelium-based materials have several attractive properties. They are lightweight, provide good thermal and acoustic insulation and are naturally resistant to fire because they char rather than burn easily. Most importantly for their supporters, they can be composted at the end of their life, unlike many plastics and foams that remain in landfill for centuries. Production also requires relatively little energy, since the fungus does most of the work at room temperature.",
      "The first commercial uses have been in packaging. Several companies now produce protective packaging for electronics and furniture made from mycelium as an alternative to polystyrene. Architects have also experimented with larger structures; in one widely reported project, a temporary tower was built from thousands of mycelium bricks and later composted.",
      "Significant challenges remain before fungi can replace conventional building materials. Mycelium blocks are much weaker than concrete or steel and cannot yet be used for load-bearing walls in permanent buildings. They can also absorb moisture, which may weaken them or allow other organisms to grow, so they usually need protective coatings. Building regulations, which are designed around traditional materials, present another obstacle.",
      "Researchers are now combining mycelium with other materials and adjusting growing conditions to improve strength and water resistance. Few expect fungal buildings to replace concrete in the near future, but many believe that mycelium could soon be common in insulation panels, interior walls and furniture.",
    ],
    groups: [
      {
        type: "tfng",
        instructions: TFNG,
        questions: [
          { id: "q1", text: "The mushroom is only a small part of the fungal organism.", answer: ["TRUE"] },
          { id: "q2", text: "Mycelium materials require high temperatures to grow.", answer: ["FALSE"] },
          { id: "q3", text: "Mycelium materials can be composted after use.", answer: ["TRUE"] },
          { id: "q4", text: "Mycelium packaging is now cheaper than polystyrene.", answer: ["NOT GIVEN"] },
          { id: "q5", text: "Mycelium blocks are already used for load-bearing walls in permanent buildings.", answer: ["FALSE"] },
        ],
      },
      {
        type: "mcq",
        instructions: MCQ,
        questions: [
          {
            id: "q6",
            text: "What is the purpose of heating or drying the block?",
            options: ["A to kill harmful bacteria", "B to stop the fungus growing", "C to make it heavier", "D to change its colour"],
            answer: ["B"],
          },
          {
            id: "q7",
            text: "Why are mycelium materials considered fire resistant?",
            options: ["A They contain water.", "B They are coated with chemicals.", "C They char rather than burn easily.", "D They are mixed with concrete."],
            answer: ["C"],
          },
          {
            id: "q8",
            text: "What does the writer say about the future of mycelium?",
            options: ["A It will soon replace concrete.", "B It may become common in insulation and furniture.", "C It will be banned by regulations.", "D It is only suitable for packaging."],
            answer: ["B"],
          },
        ],
      },
      {
        type: "gap",
        instructions: GAP,
        questions: [
          { id: "q9", text: "The thread-like structures of mycelium are called ________.", answer: ["hyphae"] },
          { id: "q10", text: "Agricultural waste is mixed with fungal ________ and packed into a mould.", answer: ["spores"] },
          { id: "q11", text: "Mycelium packaging is an alternative to ________.", answer: ["polystyrene"] },
          { id: "q12", text: "Because they absorb moisture, blocks usually need protective ________.", answer: ["coatings"] },
        ],
      },
    ],
  },
  {
    id: "rd-silk-road-maps",
    title: "Mapping the Ancient Trade Routes",
    topic: "History",
    minutes: 20,
    paragraphs: [
      "For more than a thousand years, a network of trade routes linked China with the Mediterranean, passing through the cities of Central Asia. Known today as the Silk Road, a name popularised by a German geographer in the nineteenth century, it carried not only silk but also spices, paper, glass, horses and ideas. Cities such as Samarkand and Bukhara grew wealthy as meeting points for merchants from many cultures.",
      "Travellers on these routes faced enormous distances, deserts and mountain passes, yet surprisingly few detailed maps survive from the period. Most merchants did not travel the entire route. Instead, goods passed from one trader to another along a chain of markets, and each merchant needed to know only a limited section of the journey. Practical knowledge was often passed on by word of mouth rather than written down.",
      "Where written guides did exist, they frequently took the form of itineraries rather than maps. These were lists of stopping places, with the number of days required to travel between them, and notes on water sources and dangers. For a caravan crossing a desert, knowing where the next well was located mattered far more than an accurate picture of the landscape.",
      "Scholars in the region nonetheless made important contributions to geography. Astronomers in Central Asian cities calculated the latitude and longitude of many places with impressive accuracy, and their tables were later copied and used by mapmakers in other parts of the world. Some geographers also produced world maps that placed their own region at the centre.",
      "Modern researchers face a difficult task in reconstructing the routes. Rivers have changed course, cities have been abandoned and sand has buried ancient settlements. To overcome these problems, historians now combine written sources with archaeology and satellite imagery. Satellite photographs can reveal the outlines of buried walls and old roads that are invisible from the ground.",
      "One recent approach uses computer models that calculate the easiest paths across difficult terrain, taking into account slope, altitude and the availability of water. When researchers compared the results with the locations of known archaeological sites, many of the predicted paths matched closely. Such studies suggest that the Silk Road was not a single road at all, but a constantly shifting web of routes.",
    ],
    groups: [
      {
        type: "tfng",
        instructions: TFNG,
        questions: [
          { id: "q1", text: "The name 'Silk Road' was first used by ancient Chinese merchants.", answer: ["FALSE"] },
          { id: "q2", text: "Most merchants travelled the entire length of the route.", answer: ["FALSE"] },
          { id: "q3", text: "Itineraries often included information about water sources.", answer: ["TRUE"] },
          { id: "q4", text: "Central Asian astronomers' tables were used by mapmakers elsewhere.", answer: ["TRUE"] },
          { id: "q5", text: "Silk was the most profitable product carried on the routes.", answer: ["NOT GIVEN"] },
        ],
      },
      {
        type: "mcq",
        instructions: MCQ,
        questions: [
          {
            id: "q6",
            text: "Why do few detailed maps survive from the period?",
            options: ["A Maps were destroyed in wars.", "B Knowledge was often shared orally.", "C Paper was not available.", "D Rulers kept maps secret."],
            answer: ["B"],
          },
          {
            id: "q7",
            text: "How do satellite images help researchers?",
            options: ["A They show where rivers will flow.", "B They reveal buried walls and roads.", "C They date ancient objects.", "D They translate old documents."],
            answer: ["B"],
          },
          {
            id: "q8",
            text: "What do the computer-model studies suggest?",
            options: ["A The Silk Road followed one fixed road.", "B Archaeological sites are poorly located.", "C The routes formed a changing network.", "D Water was rarely important."],
            answer: ["C"],
          },
        ],
      },
      {
        type: "gap",
        instructions: GAP,
        questions: [
          { id: "q9", text: "Samarkand and Bukhara were meeting points for ________ from many cultures.", answer: ["merchants"] },
          { id: "q10", text: "Written guides were often ________ rather than maps.", answer: ["itineraries"] },
          { id: "q11", text: "Astronomers calculated latitude and ________ with great accuracy.", answer: ["longitude"] },
          { id: "q12", text: "Computer models consider slope, ________ and water availability.", answer: ["altitude"] },
        ],
      },
    ],
  },
  {
    id: "rd-language-learning",
    title: "How Children Learn Two Languages",
    topic: "Education",
    minutes: 20,
    paragraphs: [
      "In much of the world, growing up with two or more languages is normal rather than exceptional. Yet until the second half of the twentieth century, many educators believed that bilingualism confused children and slowed their development. Parents were sometimes advised to speak only one language at home to avoid harming their children's progress at school.",
      "Later research painted a very different picture. Early studies that had found negative effects often compared children from very different social backgrounds, which made the results unreliable. When researchers began to compare groups more carefully, they found that bilingual children performed as well as, and in some tasks better than, their monolingual classmates.",
      "One widely discussed finding concerns executive function, the set of mental skills that allow us to focus attention, ignore distractions and switch between tasks. Because bilingual speakers constantly have to select one language while suppressing the other, some psychologists have argued that this practice strengthens executive function. However, more recent large-scale studies have produced mixed results, and the size of any such advantage remains a subject of debate.",
      "What is clearer is that young children are remarkably good at separating languages. Even infants can distinguish between the sounds of different languages, and toddlers quickly learn which language to use with which person. Mixing words from two languages in one sentence, which parents sometimes worry about, is a normal stage and often shows skill rather than confusion.",
      "Bilingual children may know fewer words in each individual language than monolingual children of the same age, but when the vocabulary of both languages is counted together, the total is usually similar or larger. These differences in single-language vocabulary tend to shrink as children grow older and receive more exposure to each language.",
      "Experts emphasise that the quantity and quality of exposure matter most. Children need regular, meaningful interaction in a language, such as conversation, stories and play, rather than passive listening to television. Families are therefore encouraged to maintain their home language while children learn the language of school, since losing the home language can weaken links with grandparents and cultural heritage.",
    ],
    groups: [
      {
        type: "tfng",
        instructions: TFNG,
        questions: [
          { id: "q1", text: "Some parents were once advised to use only one language at home.", answer: ["TRUE"] },
          { id: "q2", text: "Early studies showing negative effects compared children from similar backgrounds.", answer: ["FALSE"] },
          { id: "q3", text: "All recent studies confirm a large executive-function advantage for bilinguals.", answer: ["FALSE"] },
          { id: "q4", text: "Bilingual children start school earlier than monolingual children.", answer: ["NOT GIVEN"] },
          { id: "q5", text: "Mixing two languages in one sentence is a normal stage of development.", answer: ["TRUE"] },
        ],
      },
      {
        type: "mcq",
        instructions: MCQ,
        questions: [
          {
            id: "q6",
            text: "Executive function includes the ability to",
            options: ["A memorise long lists of words", "B focus attention and switch tasks", "C pronounce sounds accurately", "D read faster"],
            answer: ["B"],
          },
          {
            id: "q7",
            text: "When both languages are counted, bilingual children's vocabulary is usually",
            options: ["A much smaller", "B similar or larger", "C impossible to measure", "D limited to one language"],
            answer: ["B"],
          },
          {
            id: "q8",
            text: "Which kind of exposure do experts recommend?",
            options: ["A watching television in both languages", "B formal grammar lessons only", "C regular meaningful interaction", "D using only the school language"],
            answer: ["C"],
          },
        ],
      },
      {
        type: "gap",
        instructions: GAP,
        questions: [
          { id: "q9", text: "Bilingual speakers must select one language while ________ the other.", answer: ["suppressing"] },
          { id: "q10", text: "Even ________ can tell the sounds of different languages apart.", answer: ["infants"] },
          { id: "q11", text: "Single-language vocabulary differences tend to ________ with age.", answer: ["shrink"] },
          { id: "q12", text: "Losing the home language can weaken links with grandparents and ________.", answer: ["cultural heritage"] },
        ],
      },
    ],
  },
];

export function getPassage(id: string): ReadingPassage | undefined {
  return READING_PASSAGES.find((p) => p.id === id);
}

/** Javoblarsiz nusxa — mijozga faqat shu yuboriladi */
export function publicPassage(p: ReadingPassage): PublicPassage {
  return { ...p, groups: p.groups.map((g) => ({ ...g, questions: g.questions.map(({ answer: _answer, ...q }) => q) })) };
}

export function passageList() {
  return READING_PASSAGES.map((p) => ({
    id: p.id,
    title: p.title,
    topic: p.topic,
    minutes: p.minutes,
    questions: p.groups.reduce((n, g) => n + g.questions.length, 0),
  }));
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’'`".,;:!?()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export interface QuestionResult {
  id: string;
  given: string;
  correct: boolean;
  answer: string;
}

/** Javoblarni tekshirish. tfng va mcq — aniq moslik, gap — artikl/registrni hisobga olmay */
export function gradePassage(p: Pick<ReadingPassage, "groups">, answers: Record<string, string>): { results: QuestionResult[]; correct: number; total: number } {
  const results: QuestionResult[] = [];
  for (const g of p.groups) {
    for (const q of g.questions) {
      const given = (answers[q.id] ?? "").slice(0, 80);
      const n = normalize(given);
      const ok =
        n.length > 0 &&
        q.answer.some((a) => {
          const target = normalize(a);
          if (g.type === "gap") return n === target || n.replace(/^(the|a|an) /, "") === target.replace(/^(the|a|an) /, "");
          if (g.type === "mcq") return n.charAt(0) === target.charAt(0);
          return n === target || (target === "not given" && n === "ng") || n === target.charAt(0);
        });
      results.push({ id: q.id, given, correct: ok, answer: q.answer[0] ?? "" });
    }
  }
  const correct = results.filter((r) => r.correct).length;
  return { results, correct, total: results.length };
}

/** IELTS Academic Reading jadvali (40 savolga) — natija 40 ga masshtablanadi */
export function readingBand(correct: number, total: number): number {
  if (!total) return 0;
  const raw = Math.round((correct / total) * 40);
  const table: [number, number][] = [
    [39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5], [2, 2], [1, 1],
  ];
  return table.find(([min]) => raw >= min)?.[1] ?? 0;
}
