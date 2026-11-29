import { expect, test } from "@playwright/test";
import { CASES, validateResponse } from "../cases";
import { ERROR_SERVERS } from "./servers";

const PATH = "/api/accounts/acct_test_maria_bakery/payout-state";
const origin = (port: number) => `http://127.0.0.1:${port}`;
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

for (const { name, port, expected } of CASES) {
  test.describe(`${name} (simulated data)`, () => {
    test("the endpoint response satisfies the schema", async ({ request }) => {
      const reply = await request.get(origin(port) + PATH);
      expect(reply.status()).toBe(200);
      expect(reply.headers()["cache-control"]).toBe("no-store");
      const body = await reply.json();
      validateResponse(body);
      expect(validateResponse.errors).toBeNull();
      expect(body).toEqual(expected);
    });

    test("Home shows only what the response holds", async ({ request }) => {
      const html = await (await request.get(origin(port))).text();
      const shown = text(html.split("<main>")[1].split("</main>")[0]);

      const next =
        expected.next_payout_amount !== null
          ? "$4,200.00 Arrives Nov 18"
          : expected.state === "negative_after_refund"
            ? "Canceled"
            : "No upcoming payouts";
      const dollars = (cents: number) =>
        new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

      expect(shown).toBe(
        `Home Balance Available ${dollars(expected.available_balance)} ` +
          `Pending ${dollars(expected.pending_balance)} Next payout ${next} ${expected.message}`,
      );
    });

    test("another account is not found", async ({ request }) => {
      const reply = await request.get(`${origin(port)}/api/accounts/acct_other/payout-state`);
      expect(reply.status()).toBe(404);
      expect(await reply.json()).toEqual({ error: "account_not_found" });
    });
  });
}

for (const { port, status, error } of ERROR_SERVERS) {
  test.describe(error, () => {
    test("the endpoint returns the error and no figures", async ({ request }) => {
      const reply = await request.get(origin(port) + PATH);
      expect(reply.status()).toBe(status);
      expect(await reply.json()).toEqual({ error });
    });

    test("Home shows no figures", async ({ request }) => {
      const html = await (await request.get(origin(port))).text();
      const shown = text(html.split("<main>")[1].split("</main>")[0]);
      expect(shown).toBe("Home Balance information is unavailable right now.");
    });
  });
}
