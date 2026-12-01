/**
 * The devtools presentation model: labels, rows, statuses, trees, chains and
 * diffs derived from Wire frames. It has no UI and no Layer.
 *
 * **Details**
 *
 * A viewer reads a session from `Inspector` and uses these helpers to render
 * it. They are host-agnostic, so the same labels and trees feed the browser
 * overlay, a terminal view, or any other renderer.
 *
 * @stability unstable
 * @since 4.2.0
 */
export * from "./internal/read.ts"
