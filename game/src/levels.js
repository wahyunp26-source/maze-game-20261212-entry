"use strict";
/* Eight paper-town districts. Each adds one new street hazard or tool. */
window.PP = window.PP || {};

PP.LEVELS = [
  { name: "Sunny Lane",      w: 15, h: 11, seed: 101, loops: 2, parcels: 2, dogs: 0, gates: 0, puddles: 0, coffee: 1, par: 55,
    tip: "Collect every parcel, then ride to the red POST office." },
  { name: "Bakery Row",      w: 17, h: 11, seed: 202, loops: 3, parcels: 3, dogs: 1, gates: 0, puddles: 2, coffee: 1, par: 75,
    tip: "A yard dog patrols here. It steals 5 seconds, not parcels." },
  { name: "Kite Hill",       w: 19, h: 13, seed: 303, loops: 4, parcels: 3, dogs: 1, gates: 1, puddles: 3, coffee: 1, par: 95,
    tip: "Orange fences need the brass key. Keys hide in dead ends." },
  { name: "Market Square",   w: 21, h: 13, seed: 404, loops: 5, parcels: 4, dogs: 2, gates: 1, puddles: 4, coffee: 2, par: 115,
    tip: "Puddles slow your bike. Coffee makes you zoom." },
  { name: "Harbour Steps",   w: 23, h: 15, seed: 505, loops: 6, parcels: 4, dogs: 2, gates: 2, puddles: 5, coffee: 2, par: 140,
    tip: "Two fences, two keys. Plan the round before you pedal." },
  { name: "Clocktower Maze", w: 25, h: 15, seed: 606, loops: 7, parcels: 5, dogs: 3, gates: 2, puddles: 6, coffee: 2, par: 165,
    tip: "Dogs hunt by shortest street. Loops are your escape." },
  { name: "Rainbow Heights", w: 27, h: 17, seed: 707, loops: 8, parcels: 5, dogs: 3, gates: 3, puddles: 7, coffee: 3, par: 195,
    tip: "The map fills in as you ride — trust the streets you know." },
  { name: "Grand Post Round",w: 29, h: 17, seed: 808, loops: 9, parcels: 6, dogs: 4, gates: 3, puddles: 8, coffee: 3, par: 230,
    tip: "The full town round. Every parcel, every fence, one postie." },
];

PP.ROOFS = ["#ff6b5e", "#ffb03a", "#ffd23f", "#7ac74f", "#2ec4b6",
            "#4ea8ff", "#9b7bff", "#ff7bac", "#ff8c42", "#3ecf8e"];
PP.WALLS = ["#fff3d6", "#ffe3e3", "#e3f2ff", "#e6f7df", "#fff0f6", "#fef9c3"];
