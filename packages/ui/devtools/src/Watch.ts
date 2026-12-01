/**
 * A client for a DevTools server's `/watch` stream.
 *
 * **Details**
 *
 * `make` connects to `server`, replays the sessions the server holds, and
 * feeds live Wire frames into an `Inspector`. `changes` publishes once per
 * batch that changed the inspector, so a view can redraw on its own schedule.
 *
 * The client keeps the last `size` entries of each session (1,000 by
 * default). A lost connection is retried every second. `makeWebSocket` takes
 * a `Socket.WebSocketConstructor` for hosts without a global `WebSocket`,
 * such as JavaScriptCore or QuickJS.
 *
 * **Example** (Reading a server's timeline)
 *
 * ```ts
 * import { Watch } from "@effect/ui-devtools"
 * import { Effect, Stream } from "effect"
 *
 * const follow = Effect.gen(function*() {
 *   const watch = yield* Watch.make({ server: "http://127.0.0.1:4774" })
 *   yield* watch.changes.pipe(
 *     Stream.runForEach(() =>
 *       Effect.sync(() => {
 *         for (const session of watch.inspector.sessions()) {
 *           console.log(session.id, session.entries().length)
 *         }
 *       })
 *     )
 *   )
 * })
 * ```
 *
 * @stability unstable
 * @since 4.2.0
 */
import * as Effect from "effect/Effect"
import * as PubSub from "effect/PubSub"
import * as Schedule from "effect/Schedule"
import type * as Scope from "effect/Scope"
import * as Socket from "effect/socket/Socket"
import * as Stream from "effect/Stream"
import * as Inspector from "./Inspector.ts"
import * as Control from "./internal/control.ts"

/**
 * Options for a `Watch`.
 *
 * @stability unstable
 * @category models
 * @since 4.2.0
 */
export interface Options {
  /** The DevTools server, such as `http://127.0.0.1:4774`. */
  readonly server: string
  /** The entries kept per session, 1,000 by default. */
  readonly size?: number | undefined
}

/**
 * A live view of a DevTools server's sessions.
 *
 * @stability unstable
 * @category models
 * @since 4.2.0
 */
export interface Watch {
  /** The sessions the server holds, fed from its `/watch` stream. */
  readonly inspector: Inspector.Inspector
  /** The `at` of the first frame seen for a session, for ordering. */
  readonly origin: (session: string) => number | undefined
  /** Publishes once per received batch that changed the inspector. */
  readonly changes: Stream.Stream<void>
}

const run = (
  options: Options
): Effect.Effect<Watch, never, Scope.Scope | Socket.WebSocketConstructor> =>
  Effect.gen(function*() {
    const inspector = Inspector.make({ size: options.size })
    const origins = new Map<string, number>()
    const changes = yield* PubSub.sliding<void>(1)
    const watch = Effect.gen(function*() {
      const socket = yield* Socket.makeWebSocket(
        Control.socketUrl(options.server, "/watch")
      )
      const pull = yield* Socket.readerString(socket)
      return yield* Effect.forever(Effect.flatMap(pull, (chunks) => {
        let changed = false
        for (const chunk of chunks) {
          const decoded = Control.decodeWatched(chunk)
          if (decoded._tag === "None" || decoded.value._tag === "Hello") {
            continue
          }
          const frame = decoded.value
          changed = true
          if (frame._tag === "Held") {
            const held = new Set(frame.sessions)
            for (const session of inspector.sessions()) {
              if (held.has(session.id)) continue
              inspector.remove(session.id)
              origins.delete(session.id)
            }
            continue
          }
          if (!origins.has(frame.session)) origins.set(frame.session, frame.at)
          inspector.ingest([frame])
        }
        return changed ? PubSub.publish(changes, undefined) : Effect.void
      }))
    }).pipe(Effect.scoped)
    yield* watch.pipe(
      Effect.retry(Schedule.spaced("1 second")),
      Effect.forkScoped
    )
    return {
      inspector,
      origin: (session) => origins.get(session),
      changes: Stream.fromPubSub(changes)
    }
  })

/**
 * Connects to a DevTools server using the global `WebSocket`.
 *
 * @stability unstable
 * @category constructors
 * @since 4.2.0
 */
export const make = (
  options: Options
): Effect.Effect<Watch, never, Scope.Scope> =>
  run(options).pipe(
    Effect.provide(Socket.layerWebSocketConstructorGlobal)
  )

/**
 * Connects to a DevTools server using a provided `Socket.WebSocketConstructor`.
 *
 * @stability unstable
 * @category constructors
 * @since 4.2.0
 */
export const makeWebSocket = run
