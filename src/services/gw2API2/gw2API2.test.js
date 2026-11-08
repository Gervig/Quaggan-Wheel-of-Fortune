import { enrichItemsWithTradingPostPrices } from "./gw2API2";

const originalFetch = global.fetch;

afterEach(() => {
  global.fetch = originalFetch;
});

test("assigns Coin items a fixed value without requesting Trading Post prices", async () => {
  global.fetch = jest.fn();

  const [gold] = await enrichItemsWithTradingPostPrices([
    { id: 999, name: "Gold", type: "Coin", tp_buy_price: 500, tp_sell_price: 600 },
  ]);

  expect(global.fetch).not.toHaveBeenCalled();
  expect(gold).toMatchObject({
    tp_buy_price: 10000,
    tp_sell_price: 10000,
  });
});

test("excludes Coin IDs from Trading Post requests in a mixed batch", async () => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => [{
      id: 123,
      whitelisted: true,
      buys: { unit_price: 200, quantity: 3 },
      sells: { unit_price: 250, quantity: 4 },
    }],
  });

  const [gold, item] = await enrichItemsWithTradingPostPrices([
    { id: 999, name: "Gold", type: "Coin" },
    { id: 123, name: "Test item", type: "Weapon" },
  ]);

  expect(global.fetch).toHaveBeenCalledTimes(1);
  expect(global.fetch.mock.calls[0][0]).toContain("ids=123");
  expect(global.fetch.mock.calls[0][0]).not.toContain("999");
  expect(gold).toMatchObject({ tp_buy_price: 10000, tp_sell_price: 10000 });
  expect(item).toMatchObject({ tp_buy_price: 200, tp_sell_price: 250 });
});