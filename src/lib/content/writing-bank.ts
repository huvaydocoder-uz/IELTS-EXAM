// IELTS Academic Writing topshiriqlari banki. Barcha matnlar va ma'lumotlar asl (original), mashq uchun yozilgan.
// Task 1 — grafik/jadval tavsifi (kamida 150 so'z, 20 daqiqa), Task 2 — esse (kamida 250 so'z, 40 daqiqa).

export type ChartType = "bar" | "line" | "pie" | "table";

export interface ChartSeries {
  name: string;
  values: number[];
}

export interface Task1Prompt {
  id: string;
  task: 1;
  type: ChartType;
  title: string;
  prompt: string;
  unit: string;
  labels: string[]; // X o'qi (bar/line), bo'laklar (pie) yoki jadval ustunlari
  series: ChartSeries[]; // pie uchun bitta seriya
}

export interface Task2Prompt {
  id: string;
  task: 2;
  kind: "opinion" | "discussion" | "problem-solution" | "advantages" | "two-part";
  prompt: string;
}

export type WritingPrompt = Task1Prompt | Task2Prompt;

export const TASK_RULES = {
  1: { minutes: 20, minWords: 150 },
  2: { minutes: 40, minWords: 250 },
} as const;

const T1_TAIL = "Summarise the information by selecting and reporting the main features, and make comparisons where relevant.";

export const TASK1_PROMPTS: Task1Prompt[] = [
  {
    id: "t1-bike-commute",
    task: 1,
    type: "bar",
    title: "Percentage of commuters cycling to work in four cities",
    prompt: `The bar chart shows the percentage of commuters who cycled to work in four cities in 2005, 2015 and 2025. ${T1_TAIL}`,
    unit: "%",
    labels: ["Northport", "Lakeside", "Elmwood", "Granton"],
    series: [
      { name: "2005", values: [4, 11, 7, 2] },
      { name: "2015", values: [9, 14, 8, 5] },
      { name: "2025", values: [17, 15, 6, 12] },
    ],
  },
  {
    id: "t1-energy-mix",
    task: 1,
    type: "pie",
    title: "Electricity generation by source in Country A, 2024",
    prompt: `The pie chart shows the sources of electricity generated in Country A in 2024. ${T1_TAIL}`,
    unit: "%",
    labels: ["Natural gas", "Coal", "Wind", "Solar", "Hydro", "Nuclear"],
    series: [{ name: "2024", values: [34, 18, 16, 12, 11, 9] }],
  },
  {
    id: "t1-museum-visits",
    task: 1,
    type: "line",
    title: "Monthly visitors to three museums (thousands)",
    prompt: `The line graph shows the number of visitors to three museums in a capital city over one year. ${T1_TAIL}`,
    unit: "thousand",
    labels: ["Jan", "Mar", "May", "Jul", "Sep", "Nov"],
    series: [
      { name: "Science Museum", values: [42, 48, 55, 80, 50, 46] },
      { name: "Art Gallery", values: [30, 33, 38, 41, 37, 52] },
      { name: "History Museum", values: [25, 27, 35, 60, 31, 22] },
    ],
  },
  {
    id: "t1-household-spending",
    task: 1,
    type: "table",
    title: "Average weekly household spending (USD)",
    prompt: `The table shows the average weekly spending of households in three countries on four categories in 2023. ${T1_TAIL}`,
    unit: "USD",
    labels: ["Food", "Housing", "Transport", "Leisure"],
    series: [
      { name: "Country X", values: [120, 310, 75, 60] },
      { name: "Country Y", values: [95, 240, 110, 85] },
      { name: "Country Z", values: [140, 190, 55, 40] },
    ],
  },
  {
    id: "t1-internet-age",
    task: 1,
    type: "line",
    title: "Daily internet use by age group (hours)",
    prompt: `The graph shows the average number of hours per day that people in different age groups spent online between 2010 and 2025. ${T1_TAIL}`,
    unit: "hours",
    labels: ["2010", "2013", "2016", "2019", "2022", "2025"],
    series: [
      { name: "16–24", values: [3.1, 4.0, 5.2, 6.1, 6.8, 7.0] },
      { name: "25–44", values: [2.4, 3.0, 3.9, 4.6, 5.3, 5.6] },
      { name: "45–64", values: [1.2, 1.6, 2.2, 2.9, 3.6, 4.1] },
      { name: "65+", values: [0.3, 0.5, 0.8, 1.3, 2.0, 2.6] },
    ],
  },
  {
    id: "t1-water-use",
    task: 1,
    type: "bar",
    title: "Water use by sector in three regions (% of total)",
    prompt: `The chart compares how water was used in three world regions in 2022. ${T1_TAIL}`,
    unit: "%",
    labels: ["Agriculture", "Industry", "Domestic"],
    series: [
      { name: "Region North", values: [38, 47, 15] },
      { name: "Region Central", values: [71, 17, 12] },
      { name: "Region South", values: [84, 6, 10] },
    ],
  },
  {
    id: "t1-student-budget",
    task: 1,
    type: "pie",
    title: "How university students spend their monthly budget",
    prompt: `The pie chart shows how an average university student in one country spends their monthly budget. ${T1_TAIL}`,
    unit: "%",
    labels: ["Rent", "Food", "Books & materials", "Transport", "Entertainment", "Other"],
    series: [{ name: "Budget", values: [41, 22, 9, 8, 13, 7] }],
  },
  {
    id: "t1-car-sales",
    task: 1,
    type: "line",
    title: "New car sales by fuel type (thousands)",
    prompt: `The line graph shows sales of new cars by fuel type in one country from 2016 to 2026. ${T1_TAIL}`,
    unit: "thousand",
    labels: ["2016", "2018", "2020", "2022", "2024", "2026"],
    series: [
      { name: "Petrol", values: [820, 790, 640, 560, 470, 390] },
      { name: "Diesel", values: [610, 480, 330, 240, 170, 110] },
      { name: "Electric", values: [15, 40, 110, 230, 380, 520] },
      { name: "Hybrid", values: [60, 95, 160, 210, 260, 290] },
    ],
  },
  {
    id: "t1-tourism",
    task: 1,
    type: "table",
    title: "International tourist arrivals and spending",
    prompt: `The table gives information about international tourist arrivals and average spending per visit in four countries in 2015 and 2025. ${T1_TAIL}`,
    unit: "",
    labels: ["Arrivals 2015 (m)", "Arrivals 2025 (m)", "Spend 2015 ($)", "Spend 2025 ($)"],
    series: [
      { name: "Aravia", values: [12.4, 18.9, 820, 1040] },
      { name: "Belmont", values: [8.1, 7.6, 1210, 1380] },
      { name: "Corvella", values: [3.2, 9.8, 540, 760] },
      { name: "Dunmore", values: [15.7, 16.2, 690, 650] },
    ],
  },
  {
    id: "t1-library-loans",
    task: 1,
    type: "bar",
    title: "Library loans by format (millions)",
    prompt: `The bar chart shows the number of items borrowed from public libraries in one country, by format, in 2010, 2018 and 2026. ${T1_TAIL}`,
    unit: "million",
    labels: ["Printed books", "E-books", "Audiobooks", "DVDs"],
    series: [
      { name: "2010", values: [310, 4, 12, 45] },
      { name: "2018", values: [240, 38, 25, 21] },
      { name: "2026", values: [190, 92, 61, 3] },
    ],
  },
  {
    id: "t1-employment",
    task: 1,
    type: "pie",
    title: "Employment by sector in Country B, 2025",
    prompt: `The pie chart shows the proportion of workers employed in different sectors in Country B in 2025. ${T1_TAIL}`,
    unit: "%",
    labels: ["Services", "Manufacturing", "Agriculture", "Construction", "Public sector"],
    series: [{ name: "2025", values: [46, 17, 14, 8, 15] }],
  },
  {
    id: "t1-temperatures",
    task: 1,
    type: "line",
    title: "Average monthly temperature in three cities (°C)",
    prompt: `The graph shows the average monthly temperatures in three cities over a year. ${T1_TAIL}`,
    unit: "°C",
    labels: ["Jan", "Mar", "May", "Jul", "Sep", "Nov"],
    series: [
      { name: "Harbourview", values: [6, 9, 14, 19, 16, 9] },
      { name: "Sandmere", values: [18, 24, 32, 36, 31, 22] },
      { name: "Frostdale", values: [-12, -4, 8, 17, 7, -6] },
    ],
  },
];

export const TASK2_PROMPTS: Task2Prompt[] = [
  { id: "t2-remote-work", task: 2, kind: "advantages", prompt: "More and more people are working from home instead of going to an office. Do the advantages of this development outweigh the disadvantages?" },
  { id: "t2-uni-free", task: 2, kind: "opinion", prompt: "Some people believe that university education should be free for all students. To what extent do you agree or disagree?" },
  { id: "t2-city-traffic", task: 2, kind: "problem-solution", prompt: "Traffic congestion is becoming a serious problem in many cities. What are the causes of this problem, and what measures could be taken to reduce it?" },
  { id: "t2-ai-jobs", task: 2, kind: "discussion", prompt: "Some people think artificial intelligence will create more jobs than it destroys, while others believe it will lead to widespread unemployment. Discuss both views and give your own opinion." },
  { id: "t2-children-phones", task: 2, kind: "opinion", prompt: "Children should not be allowed to own a smartphone until they are 16 years old. To what extent do you agree or disagree?" },
  { id: "t2-ageing", task: 2, kind: "problem-solution", prompt: "In many countries the proportion of older people is steadily increasing. What problems does this cause, and how can they be solved?" },
  { id: "t2-tourism", task: 2, kind: "advantages", prompt: "International tourism has grown rapidly in recent decades. Do the benefits for local communities outweigh the drawbacks?" },
  { id: "t2-sport-salary", task: 2, kind: "opinion", prompt: "Top athletes earn far more money than doctors, teachers or nurses. Some people think this is unfair. To what extent do you agree or disagree?" },
  { id: "t2-online-learning", task: 2, kind: "discussion", prompt: "Some people believe that online courses are as effective as traditional classroom learning, while others disagree. Discuss both views and give your opinion." },
  { id: "t2-environment-individual", task: 2, kind: "discussion", prompt: "Some people say that protecting the environment is the responsibility of governments, while others think individuals should take action. Discuss both views and give your own opinion." },
  { id: "t2-fast-food", task: 2, kind: "problem-solution", prompt: "Rates of obesity among young people are rising in many countries. What are the reasons for this, and what can be done about it?" },
  { id: "t2-museums-free", task: 2, kind: "opinion", prompt: "Museums and art galleries should be free for everyone to visit. To what extent do you agree or disagree?" },
  { id: "t2-languages", task: 2, kind: "two-part", prompt: "Many minority languages are disappearing. Why is this happening? Is it a positive or negative development?" },
  { id: "t2-gap-year", task: 2, kind: "advantages", prompt: "Some students take a year off between finishing school and starting university to work or travel. Do the advantages of this outweigh the disadvantages?" },
  { id: "t2-space", task: 2, kind: "opinion", prompt: "Governments spend large amounts of money on space exploration. Some people think this money should be spent on solving problems on Earth. To what extent do you agree or disagree?" },
  { id: "t2-advertising-kids", task: 2, kind: "opinion", prompt: "Advertising aimed at children should be banned. To what extent do you agree or disagree?" },
  { id: "t2-crime-prison", task: 2, kind: "discussion", prompt: "Some people believe that the best way to reduce crime is longer prison sentences, while others think there are better ways. Discuss both views and give your own opinion." },
  { id: "t2-social-media", task: 2, kind: "two-part", prompt: "Many people now get their news from social media rather than newspapers or television. Why is this? Is this a positive or negative development?" },
  { id: "t2-housing", task: 2, kind: "problem-solution", prompt: "In many big cities, young people cannot afford to buy or rent a home. What are the causes of this problem, and what solutions can you suggest?" },
  { id: "t2-homework", task: 2, kind: "opinion", prompt: "Primary school children should not be given homework. To what extent do you agree or disagree?" },
  { id: "t2-cashless", task: 2, kind: "advantages", prompt: "In some countries cash is rarely used and most payments are made electronically. Do the advantages of a cashless society outweigh the disadvantages?" },
  { id: "t2-arts-science", task: 2, kind: "discussion", prompt: "Some people think schools should focus on science and technology subjects, while others believe art, music and literature are equally important. Discuss both views and give your opinion." },
  { id: "t2-family-size", task: 2, kind: "two-part", prompt: "In many countries families are becoming smaller. What are the reasons for this, and what effects does it have on society?" },
  { id: "t2-volunteering", task: 2, kind: "opinion", prompt: "All high school students should be required to do unpaid community work as part of their studies. To what extent do you agree or disagree?" },
  { id: "t2-plastic", task: 2, kind: "problem-solution", prompt: "Plastic waste is polluting oceans and harming wildlife. What are the main causes of this, and what can be done to solve the problem?" },
  { id: "t2-old-buildings", task: 2, kind: "discussion", prompt: "Some people think old buildings should be preserved, while others believe they should be replaced with modern ones. Discuss both views and give your opinion." },
  { id: "t2-competition", task: 2, kind: "discussion", prompt: "Some people believe children should be taught to compete, while others think they should be taught to cooperate. Discuss both views and give your own opinion." },
  { id: "t2-four-day-week", task: 2, kind: "advantages", prompt: "Some companies are introducing a four-day working week. Do the advantages of this outweigh the disadvantages?" },
  { id: "t2-celebrities", task: 2, kind: "two-part", prompt: "Young people today are strongly influenced by celebrities. Why is this the case? Is it a positive or negative influence?" },
  { id: "t2-public-transport", task: 2, kind: "opinion", prompt: "Public transport in cities should be completely free. To what extent do you agree or disagree?" },
  { id: "t2-mother-tongue", task: 2, kind: "opinion", prompt: "Children should learn a foreign language from the first year of primary school. To what extent do you agree or disagree?" },
  { id: "t2-genetic-food", task: 2, kind: "discussion", prompt: "Some people think genetically modified food can solve world hunger, while others think it is dangerous. Discuss both views and give your own opinion." },
];

export function getWritingPrompt(id: string): WritingPrompt | undefined {
  return [...TASK1_PROMPTS, ...TASK2_PROMPTS].find((p) => p.id === id);
}

/** Tasodifiy topshiriq; avoid ro'yxatidagilar (yaqinda tushganlar) iloji boricha chetlab o'tiladi */
export function randomWritingPrompt(task: 1 | 2, avoid: string[] = []): WritingPrompt {
  const list: WritingPrompt[] = task === 1 ? TASK1_PROMPTS : TASK2_PROMPTS;
  const fresh = list.filter((p) => !avoid.includes(p.id));
  const pool = fresh.length ? fresh : list;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

/** Grafik ma'lumotlarini AI uchun matn ko'rinishiga keltiradi */
export function describeChartData(p: Task1Prompt): string {
  if (p.type === "pie") return p.labels.map((l, i) => `${l}: ${p.series[0]?.values[i]}${p.unit}`).join("; ");
  return p.series.map((s) => `${s.name} — ${p.labels.map((l, i) => `${l}: ${s.values[i]}${p.unit ? " " + p.unit : ""}`).join(", ")}`).join("\n");
}
