---
"@effect/sql-d1": patch
---

Fix the `D1Client.layer` error type. A concrete `D1ClientConfig` cannot fail
with a `ConfigError`; only `D1Client.layerConfig` can.
