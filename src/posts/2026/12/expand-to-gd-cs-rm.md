---
layout: post
title: "AskAuntieBot: Now Covers Guardian, Cold Storage and Redman"
description: "Adding a pharmacy and two supermarkets to AskAuntieBot's nightly data pipeline, and why users are the next priority."

date: 2026-12-21
tags: [askauntie, data-pipeline, scraping]
published: true
---

## Why Guardian

When I travel overseas, I want to know whether my facial wash and acne cream are cheaper there than in Singapore. Sometimes they are. But I had no efficient way to check, short of searching the Guardian and Watsons websites by hand.

So I added Guardian to AskAuntieBot's data, built with Claude. The data comes from Guardian's public GraphQL API, and the pipeline has been live for over a week. It runs every night, when traffic on the Singapore site is low.

<hr>

## More supermarkets

FairPrice and Sheng Siong were already covered. In June I wrote that Cold Storage did not expose its product data in a way that was straightforward to scrape. It is now in, collected with Puppeteer, which renders the pages in a headless browser. Redman is the other addition, collected from its Shopify product feed. Both run on the same nightly schedule, for the same reason: off-peak, so I don't add load while real shoppers are on the sites.

<hr>

## What is next

The database is richer than it was a month ago. What it lacks is users. The next step is getting people to actually use AskAuntieBot, because their feedback will tell me which products and stores matter more than anything I can guess.
