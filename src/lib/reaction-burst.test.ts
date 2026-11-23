import { test } from "node:test";
import assert from "node:assert/strict";
import { burstSwarm, pricePerDay } from "./reaction-burst";

test("kiss reaction fills the screen with kisses", () => { assert.ok(burstSwarm("😘")?.includes("💋")); });
test("normal text does not trigger a burst", () => { assert.equal(burstSwarm("hello 😘"), null); });
test("Intimate pass 499k/30 days is 17k per day", () => { assert.equal(pricePerDay(499000, 30), 17000); });
test("Video pass 349k/30 days is 12k per day", () => { assert.equal(pricePerDay(349000, 30), 12000); });
