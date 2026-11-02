import {
  calculateLuckStatistics,
  getLuckRankings,
  MIN_GAMES_FOR_LUCK_RANKING,
} from "./giveawayLuck";

function game(id, participants, winner, participantCount) {
  const winners = Array.isArray(winner) ? winner : winner ? [winner] : [];
  return {
    id,
    participantCount,
    participants: participants.map((displayName) => ({ displayName })),
    results: winners.map((participantName) => ({ participantName })),
  };
}

test("calculates positive, negative, and exactly expected luck scores", () => {
  const games = [
    game(1, ["Alice", "Bob"], "Alice"),
    game(2, ["Alice", "Bob"], "Alice"),
    game(3, ["Alice", "Bob"], "Bob"),
    game(4, ["Alice", "Bob"], "Bob"),
    game(5, ["Alice", "Bob"], "Alice"),
  ];
  const stats = calculateLuckStatistics(games);

  expect(stats.find((row) => row.name === "Alice")).toMatchObject({
    gamesParticipated: 5,
    actualWins: 3,
    expectedWins: 2.5,
  });
  expect(stats.find((row) => row.name === "Alice").luckScore).toBeGreaterThan(0);
  expect(stats.find((row) => row.name === "Bob").luckScore).toBeLessThan(0);

  const exact = calculateLuckStatistics([
    game(6, ["Cara", "Drew"], "Cara"),
    game(7, ["Cara", "Drew"], "Drew"),
  ]).find((row) => row.name === "Cara");
  expect(exact.luckScore).toBe(0);
});

test("uses each giveaway's eligible participant count and excludes special outcomes", () => {
  const games = [
    ...Array.from({ length: 5 }, (_, index) => game(index, ["Alice", "Bob"], "Alice")),
    game(10, ["Alice"], "Alice"),
    game(11, ["Alice", "Bob", "Spin Again"], "Bob"),
  ];
  const alice = calculateLuckStatistics(games).find((row) => row.name === "Alice");

  expect(alice.gamesParticipated).toBe(7);
  expect(alice.actualWins).toBe(6);
  expect(alice.expectedWins).toBeCloseTo(2.5 + 1 + 1 / 2);
});

test("uses one probability for multiple unique winners and counts each participant once", () => {
  const stats = calculateLuckStatistics([
    game("multiple", ["Alice", "Bob", "Cara", "Drew"], ["Alice", "Bob", "Alice", "Spin Again"]),
  ]);

  expect(stats).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: "Alice", actualWins: 1, expectedWins: 0.5, variance: 0.25 }),
    expect.objectContaining({ name: "Bob", actualWins: 1, expectedWins: 0.5, variance: 0.25 }),
    expect.objectContaining({ name: "Cara", actualWins: 0, expectedWins: 0.5, variance: 0.25 }),
  ]));
});

test("handles different winner counts and a participant winning multiple giveaways", () => {
  const stats = calculateLuckStatistics([
    game("one-winner", ["Alice", "Bob", "Cara", "Drew"], "Alice"),
    game("two-winners", ["Alice", "Bob", "Cara", "Drew"], ["Alice", "Bob"]),
    game("three-winners", ["Alice", "Bob", "Cara", "Drew"], ["Alice", "Bob", "Cara"]),
  ]);
  const alice = stats.find((row) => row.name === "Alice");

  expect(alice).toMatchObject({
    gamesParticipated: 3,
    actualWins: 3,
    expectedWins: 1.5,
    variance: 0.625,
  });
});

test("handles no valid winners and all winners", () => {
  const stats = calculateLuckStatistics([
    game("no-winners", ["Alice", "Bob"], ["Spin Again", "Unknown"]),
    game("all-winners", ["Cara", "Drew"], ["Cara", "Drew"]),
  ]);

  expect(stats.find((row) => row.name === "Alice")).toMatchObject({
    gamesParticipated: 1,
    actualWins: 0,
    expectedWins: 0,
    variance: 0,
  });
  expect(stats.find((row) => row.name === "Cara")).toMatchObject({
    actualWins: 1,
    expectedWins: 1,
    variance: 0,
    luckScore: 0,
  });
});

test("does not count duplicate or unknown winner records above eligible participants", () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const stats = calculateLuckStatistics([
    game("bounded-winners", ["Alice", "Bob", "Cara"], ["Alice", "Bob", "Cara", "Alice", "Drew"]),
  ]);

  expect(stats).toHaveLength(3);
  expect(stats.every((row) => row.expectedWins === 1)).toBe(true);
  expect(warn).not.toHaveBeenCalled();
  warn.mockRestore();
});

test("handles zero wins, one participant variance, invalid data, and duplicate records", () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const oneParticipant = game("single", ["Alice"], "Alice", 0);
  const duplicate = game("duplicate", ["Bob", "Cara"], "Cara", "invalid");
  const stats = calculateLuckStatistics([
    oneParticipant,
    oneParticipant,
    duplicate,
    duplicate,
    { id: "invalid", participants: [{ displayName: "Drew" }], results: [] },
    null,
  ]);

  expect(stats.find((row) => row.name === "Alice")).toMatchObject({
    gamesParticipated: 1,
    actualWins: 1,
    expectedWins: 1,
    luckScore: 0,
  });
  expect(stats.find((row) => row.name === "Bob")).toMatchObject({
    gamesParticipated: 1,
    actualWins: 0,
    expectedWins: 0.5,
  });
  expect(stats.find((row) => row.name === "Drew")).toBeUndefined();
  warn.mockRestore();
});

test("only ranks qualifying participants and resolves ties deterministically", () => {
  const stats = [
    { key: "b", name: "Beta", gamesParticipated: MIN_GAMES_FOR_LUCK_RANKING, luckScore: 1 },
    { key: "a", name: "Alpha", gamesParticipated: MIN_GAMES_FOR_LUCK_RANKING, luckScore: 1 },
    { key: "negative", name: "Negative", gamesParticipated: MIN_GAMES_FOR_LUCK_RANKING, luckScore: -2 },
    { key: "short", name: "Short", gamesParticipated: 4, luckScore: 99 },
  ];
  const rankings = getLuckRankings(stats);

  expect(rankings.luckiest.map((row) => row.name)).toEqual(["Alpha", "Beta", "Negative"]);
  expect(rankings.unluckiest.map((row) => row.name)).toEqual(["Negative", "Alpha", "Beta"]);
});

test("normalizes Set exclusions and skips a one-participant giveaway without a winner", () => {
  const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
  const stats = calculateLuckStatistics(
    [
      game("missing-winner", [" Alice "], null),
      game("excluded", ["Bob", "Cara"], "Cara"),
    ],
    new Set(["  BOB  "]),
  );

  expect(stats).toEqual([
    expect.objectContaining({ name: "Cara", gamesParticipated: 1, actualWins: 1 }),
  ]);
  expect(warn).toHaveBeenCalledWith(
    "Skipping giveaway missing-winner: it has one eligible participant but no recorded eligible winner.",
  );
  warn.mockRestore();
});
