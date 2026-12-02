---
"effect": minor
---

Allow `Migrator.make` to override whether migrations run inside a transaction.
Set `transactional: false` for clients that use a transactional dialect but do
not support transactions, such as Cloudflare D1.
