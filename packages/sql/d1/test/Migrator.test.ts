import { assert, describe, it } from "@effect/vitest"
import { Effect } from "effect"
import { Migrator } from "effect/sql"
import { SqlClient } from "effect/sql"
import { D1Miniflare } from "./utils.ts"

describe("Migrator", { concurrent: false, timeout: 30_000 }, () => {
  it.effect("runs without transactions when transactional is false", () =>
    Effect.gen(function*() {
      const client = yield* SqlClient.SqlClient
      const run = Migrator.make({ transactional: false })({
        loader: Migrator.fromRecord({
          "1_create_items": Effect.gen(function*() {
            const sql = yield* SqlClient.SqlClient
            yield* sql`CREATE TABLE items (id INTEGER PRIMARY KEY)`
          })
        }),
        table: "test_migrations"
      })

      assert.deepStrictEqual(yield* run, [[1, "create_items"]])
      assert.deepStrictEqual(
        yield* client`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'items'`,
        [{ name: "items" }]
      )
      assert.deepStrictEqual(
        yield* client`SELECT migration_id, name FROM test_migrations`,
        [{ migration_id: 1, name: "create_items" }]
      )
      assert.deepStrictEqual(yield* run, [])
    }).pipe(Effect.provide(D1Miniflare.layerClient)))
})
