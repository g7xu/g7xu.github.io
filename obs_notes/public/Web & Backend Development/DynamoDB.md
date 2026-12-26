**Summary**: DynamoDB deep dive — the table/item/attribute data model, partition and sort keys, GSIs vs. LSIs, hashing and replication, consistency modes, DAX caching, DynamoDB Streams, and when not to use it.

**Sources**: Rewritten from Hello Interview, [System Design in a Hurry — Key Technologies](https://www.hellointerview.com/learn/system-design/in-a-hurry/key-technologies).

**Last updated**: 2026-12-25

---

# Data model

- **Tables** — collections of related data
- **Items** — individual records
- **Attributes** — the actual data fields within each item

# Primary keys

- **Partition key** — hashed to pick the partition that stores the item. Unique per item only when the table has no sort key
- **Sort key** — secondary attribute that enables ordering and range queries among items that share a partition key
- Primary key = partition key alone, or partition key + sort key; the whole primary key must be unique
- Example: partition key `Artist`, sort key `SongTitle`. Many items share one `Artist`, are stored together sorted by `SongTitle`, and one query returns all of an artist's songs or a range of titles

# Secondary indexes

- **Global Secondary Index (GSI)** — a different partition key from the table, to query by any attribute
- **Local Secondary Index (LSI)** — the same partition key as the table but a different sort key, for alternate sorting

# Distribution and consistency

- **Hashing** — the hash of the partition key spreads items across partitions, so a key with few distinct values, or one very popular value, creates a hot partition
- **Fault tolerance** — each partition has three replicas in different Availability Zones. A write is acknowledged once two of the three have persisted it to their logs
- Two read modes:
  - **Eventually consistent** (default) — any replica can answer, so it may miss a very recent write; half the cost
  - **Strongly consistent** — the leader replica answers, so it reflects every earlier successful write. Works on tables and LSIs; reads from a GSI are always eventually consistent

# DAX

In-memory caching layer that provides microsecond response times for read-heavy workloads, with automatic read-through and write-through caching.

# DynamoDB Streams

Real-time change tracking of table modifications, used to trigger downstream processing such as Lambda functions, replication, or analytics.

# When not to use it

- **Complex query patterns** — there are no joins, and efficient reads need a key or an index, so ad-hoc filters and aggregations turn into full scans
- **Large transactions** — `TransactWriteItems` is all-or-nothing across tables, but capped at 100 items and 4 MB, within one account and Region
- **Unknown access patterns** — keys and indexes are designed around the queries, so a query added later may need a new GSI or a data migration

## Related pages

- [[Distributed System]] — replication, consistency, and fault tolerance across machines
