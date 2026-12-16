const tests = [
  { title: "No category", minPlayers: 2, maxPlayers: 4, playTime: 30 },                                       // missing required
  { title: "Bad category", category: "sports", minPlayers: 2, maxPlayers: 4, playTime: 30 },                 // not in enum
  { title: "Zero time", category: "card", minPlayers: 2, maxPlayers: 4, playTime: 0 },                       // below min
  { title: "Text number", category: "card", minPlayers: 2, maxPlayers: 4, playTime: "abc" },                 // cannot cast
  { title: "String number", category: "card", minPlayers: "2", maxPlayers: "4", playTime: "30" },            // casts to numbers
  { title: "Extra field", category: "card", minPlayers: 2, maxPlayers: 4, playTime: 30, colour: "red" }      // not in the schema
];
for (const t of tests) {
  try {
    const g = await Game.create(t);
    console.log("SAVED:", t.title, "->", g.toObject());
  } catch (err) {
    console.log("REJECTED:", t.title, "->", err.message);
  }
}