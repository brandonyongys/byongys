---
layout: post
title: "AskAuntieBot: How I Used Claude to Improve My Database"
description: "My database had grown to 9.6 million rows and most of them were duplicates. I used Claude to review the existing design, rethink the schema, and plan a migration without taking the chatbot offline."
tags: [engineering, claude, postgresql, database, chatbot, AskAuntie]
date: 2026-11-21
published: true
---

When I first built my Ask Auntie chatbot, I didn't spend too much time thinking about database design. My main priority was getting the chatbot working and making sure it could answer questions about supermarket prices.

Over time, the scraper continued collecting price data, and the database grew much faster than I expected. Eventually, the price history table reached 9.6 million rows and occupied about 2.2 GB. The interesting part was that most of these rows were duplicates, as the scraper inserted a new record every time it ran, even when the price had not changed.

I knew the database needed some work, but I wasn't sure how much of the original design needed to change. So I asked Claude to review the existing database schema and backend code, identify potential problems, and suggest improvements. I gave it access to a copy of my production database so that it could inspect the actual data without affecting the live system.

The review uncovered several problems beyond the growing table size.

1. There was no proper product entity, so products were identified using their names, brands, market and size. 
    - This made it difficult to maintain consistent product history when names or other attributes changed. 
    - I also found that some price fields had been mapped incorrectly, while promotions were stored as free-text descriptions without any structured information.

2. The ingestion process wasn't particularly efficient either. 
    - Each item required multiple database queries, and database triggers maintained a separate table for the latest prices. 
    - There were also concurrency issues when multiple batches tried to insert the same records.

Rather than fixing these problems individually, I decided to redesign the database.

<hr>

## Redesigning the database

The biggest change was moving away from recording every scrape as a new price history record.

Previously, every scrape created another row, even if the price was exactly the same as the previous scrape. I changed this to a period-based model where each row represents a period during which a product's price remains unchanged.

Each record now has a `valid_from` and `valid_to` timestamp. When a new scrape finds the same price, it simply updates the last-seen timestamp. A new record is only created when the price changes.

I also introduced a clearer separation between products and retailer listings:

- **Product:** Represents the actual product, such as a bottle of Milo.
- **Listing:** Represents how a particular retailer sells that product, including its market and package size.
- **Price history:** Tracks changes in the listing's price over time.
- **Promotions:** Stores structured promotion information, including promotion type, quantity and bundle price.

This also gave me more flexibility to store additional product attributes using PostgreSQL's JSONB support without having to change the schema every time I wanted to introduce a new field.

I also removed the separate latest-price table and replaced it with a database view. This meant I no longer needed triggers to keep two tables in sync.

On the ingestion side, I changed the implementation to use batch SQL operations instead of performing multiple queries for every item. This reduced the ingestion process to three main SQL statements per batch, with database-level conflict handling and advisory locks to prevent concurrent batches from interfering with each other.

<hr>

## Performance improvements

After completing the redesign, I ran both implementations against a copy of my production database to compare the results.

The difference was quite significant.

| Metric | Before | After | Reduction (%) |
|---|---:|---:|---:|
| Price history rows | 9,632,957 | 241,563 | 97.49 |
| Storage | 2,156 MB | 133 MB | 93.83 |
| History query ("yakult", 30 days) | 467 ms | 0.7 ms | 99.85 |
| History query ("milo", all markets) | 337 ms | 3.0 ms | 99.11 |
| History query ("coca cola", 6 months) | 1,897 ms | 2.1 ms | 99.89 |
| Typo search ("yakul") | 488 ms | 13.6 ms | 97.21 |

The price history table was reduced by about 97%, and history queries became significantly faster.

Not everything improved, though. Latest-price lookups became slightly slower, increasing from around 0.4-1.1 ms to 0.8-2.1 ms. I was happy to accept this trade-off because the improvement in historical queries was much more significant.

These measurements were taken against a restored database, not my actual RDS instance, so I still need to monitor performance in production.

<hr>

## Migrating without downtime

Changing the database schema was one thing. Migrating the existing data without breaking the chatbot was another.

I didn't want to replace the entire database in one deployment, so I split the migration into several stages. I used feature flags to control when the application switched to the new tables and kept the old implementation available until I was confident the new one was working correctly.

The general approach was:

1. Create the new database tables.
2. Switch the application to read from the new tables.
3. Enable writes to both the old and new tables.
4. Compare the results over several days.
5. Switch off the old write path and remove the legacy tables.

Before doing this in production, I restored a production snapshot to a temporary RDS instance and rehearsed the entire migration. The initial backfill took around 13-16 minutes.

In production, I deployed the new API with the feature flags disabled, ran the backfill, and performed several nights of shadow runs. Once the results looked correct, I gradually switched the read paths and ran dual writes for another seven nights.

Only after the verification checks passed did I remove the old write path and eventually drop the legacy tables.

There were a few issues along the way, including timestamp differences between the scraper and database, a deployment with missing dependencies, and some false failures in my migration verification scripts. These were fixed before completing the migration.

<hr>

## What I learned

This exercise reminded me that getting something working is not the same as having a good long-term design.

The original database was sufficient when the chatbot was small, but I had never revisited the design as the amount of data grew. By the time I did, there were several problems that had accumulated over time.

Using Claude was particularly helpful for reviewing the existing code and database together. Instead of looking at individual SQL queries or Python functions, I could ask it to examine how the different components interacted and identify problems across the system.

It also helped me work through the redesign and migration plan. I still had to review the proposed changes, test them against production data, and deal with issues that only became apparent during the actual migration.

The migration is complete, and the chatbot is now running on the new schema. There are still things I want to improve, particularly around handling failed ingestion batches and making the product catalog more flexible.

Looking back, I probably should have revisited the database design much earlier. The price history table had grown to almost 10 million rows before I realised how much duplicated data it contained.

At least I now have a much better foundation to build on as I continue adding features to Ask Auntie.