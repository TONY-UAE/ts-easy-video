// Invented content for the tests.
const pic = { svg: '<svg viewBox="0 0 10 10"><g id="a"><rect width="10" height="10" fill="url(#g)"/></g></svg>' };
export const SAMPLE = {
  hook: { text: "Your kettle is *lying* to you", sub: "About the last inch of water" }, picture: { title: "Heat rises from the base", text: "So the top warms last", picture: pic },
  steps: { title: "Four easy steps", steps: ["Fill it", "Boil it", "Wait a little", "Pour it slowly"] }, compare: { before: { text: "Full kettle every time", picture: pic }, after: { text: "Only what you need", picture: pic } },
  stat: { number: "1,250", label: "cups in a year", share: 0.4, source: "Invented figure", title: "Minutes to boil", bars: [{ label: "One cup", value: 1, highlight: true }, { label: "Full kettle", value: 4 }] },
  screen: { title: "Set a timer", tap: 1, address: "tea.example", app: { heading: "Timers", rows: [{ text: "Green tea", note: "2 minutes" }, { text: "Black tea", note: "4 minutes" }], button: "Start" } },
  quote: { text: "Boil less. *Drink* sooner.", by: "Nobody famous" }, cta: { text: "Measure your next cup", address: "tea.example", recap: ["Fill less", "Boil once"] },
  chapter: { text: "Why the water gets out", number: 4, count: 9 },
};
