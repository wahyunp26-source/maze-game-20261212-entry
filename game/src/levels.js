// The six depths of the drowned ruins. Mechanics arrive one at a time so
// each depth teaches something, then the last combines everything.
export const DEPTHS = [
  {
    name: "Depth I — The Flooded Vestibule",
    cellsWide: 11, cellsHigh: 9, seed: 12012001, braid: 0.10,
    gems: 6, keys: 0, sentries: 0, runePairs: 0, plates: 0,
    darkness: 0.42, lanternRadius: 5.2, parSeconds: 55, parSteps: 150,
    intro: "Chart the vestibule. Gather gems, find the golden portal.",
  },
  {
    name: "Depth II — The Brass Lockworks",
    cellsWide: 13, cellsHigh: 10, seed: 12012002, braid: 0.09,
    gems: 8, keys: 1, sentries: 0, runePairs: 0, plates: 0,
    darkness: 0.48, lanternRadius: 5.0, parSeconds: 80, parSteps: 210,
    intro: "A brass key waits somewhere. Locked doors bar the way down.",
  },
  {
    name: "Depth III — Sentry Hollow",
    cellsWide: 15, cellsHigh: 11, seed: 12012003, braid: 0.12,
    gems: 9, keys: 1, sentries: 2, runePairs: 0, plates: 0,
    darkness: 0.52, lanternRadius: 4.8, parSeconds: 105, parSteps: 260,
    intro: "Coral sentry wisps patrol. Their touch banishes you to the start (+10s).",
  },
  {
    name: "Depth IV — The Rune Galleries",
    cellsWide: 16, cellsHigh: 12, seed: 12012004, braid: 0.13,
    gems: 10, keys: 1, sentries: 2, runePairs: 2, plates: 0,
    darkness: 0.56, lanternRadius: 4.7, parSeconds: 120, parSteps: 300,
    intro: "Violet teleport runes link distant halls. Step in — if you dare.",
  },
  {
    name: "Depth V — The Drowned Dark",
    cellsWide: 18, cellsHigh: 13, seed: 12012005, braid: 0.11,
    gems: 11, keys: 1, sentries: 3, runePairs: 1, plates: 1,
    darkness: 0.72, lanternRadius: 3.9, parSeconds: 145, parSteps: 360,
    intro: "The dark presses close. A pressure plate raises the iron gate.",
  },
  {
    name: "Depth VI — The Cartographer's Tomb",
    cellsWide: 20, cellsHigh: 14, seed: 12012006, braid: 0.14,
    gems: 14, keys: 2, sentries: 4, runePairs: 2, plates: 1,
    darkness: 0.62, lanternRadius: 4.4, parSeconds: 185, parSteps: 470,
    intro: "Everything the ruins have taught you. Chart the tomb, claim the dawn.",
  },
];
