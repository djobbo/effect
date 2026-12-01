/**
 * The DevTools control protocol between a host (an app's renderer) and the
 * server. A host connects to `/control`, advertises its sessions, and answers
 * requests such as dispatching a message or describing an instance's message
 * schema.
 *
 * @stability unstable
 * @since 4.2.0
 */
export * from "./internal/control.ts"
