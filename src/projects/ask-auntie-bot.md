---
layout: page
title: AskAuntie Bot # required
image: /images/2026/product_chatbot/askauntie_chatbot.png # Optional
importance: 1
category: chatbot # chatbot, data analysis, web app, if wrong category, the post won't be posted

published_date: 2025-08-06
# updated_date: 2025-07-22 # Optional field
comments: true
published: true

description: A general RAG pipeline that further extends the capability of the Telegram chatbot. The primary AWS resources are AWS Lambda, Amazon Bedrock and Amazon OpenSearch. 

---

## Overview
[AskAuntie](https://t.me/`AskAuntieBot) is a Telegram-based chatbot that I built as a personal project to experiment with conversational AI and build a useful application. 

It serves as a platform for exploring different approaches to chatbot development, from simple conversational flows to LLM-powered capabilities.

Rather than treating it as a one-off experiment, I intend to continue improving it by adding new features, experimenting with different technologies, and documenting the engineering decisions along the way.

<hr>

## Motivation

As someone who is conscious about spending, I often compare prices across different retailers before making a purchase to get the best deal. I'm sure many others do the same.

I see an opportunity to make this process easier. Sometimes, you want to compare the prices of a product across different retailers. Other times, you may want to track how its price has changed over time or receive an alert when it goes on promotion.

That's what I aim to build: an application that helps Singapore residents make more informed purchasing decisions, find better deals, and manage their cost of living without compromising their quality of life.

<hr>

## Features

Below are the currently available features. 

| Feature | Description |
|---|---|
| **Price Lookup** | Check the current price of a product, with optional filtering by supermarket or market. |
| **Price History** | Retrieve historical prices over a specified period to understand how a product's price has changed over time. |
| **Cross-Market Price Comparison** | Compare the prices of the same product across different markets, with results grouped by market to help identify better deals. |
| **Product Search** | Search for products by name or category, with optional filters for market and halal status. |
| **Conversational Interaction** | Interact naturally without predefined commands. Ask follow-up questions, refer to previously mentioned products, and switch between topics while the chatbot maintains relevant conversational context. |
| **Interactive Results** | Browse matching products through paginated lists, select products for more details, and view information such as pack size, current price, previous price, promotional details, and price validity dates. |

<hr>

## Architecture

AskAuntie is built on a serverless, modular architecture on AWS. The chatbot backend is separated into two main services:

- **telegram-chatbot:** Handles Telegram webhooks, user sessions, intent classification, message routing, and chat logging.
- **products-chatbot-service:** Handles product-related conversations, including intent extraction, follow-up questions, product queries, and response generation.

The products chatbot service retrieves product and pricing information through an independent REST API hosted on ECS Fargate. The API reads from PostgreSQL, while a separate scraper service collects and updates the price data.

### Architecture Diagram

```mermaid
flowchart TD
    U([Telegram User])
    BOT[Telegram Bot API]

    subgraph CHAT["Telegram Chatbot - AWS Lambda"]
        WH[TelegramWebhook]
        HB[HandlerBot]
        SM[SendMessage]
        RL[(DynamoDB<br/>Rate Limit)]
        SS[SessionStateManager]
        SD[(DynamoDB<br/>Session State)]
        LOG[SaveChatlogs]
        S3[(S3<br/>Chat Logs)]

        WH --> HB
        HB --> SM
        HB --> RL
        HB --> SS
        SS <--> SD
        SS ~~~ RL
        HB --> LOG
        LOG --> S3
    end

    subgraph PRODUCT["Products Chatbot Service - AWS Lambda"]
        PD[ProductsDispatcher]
        PQ[ProductsQuery]
        PD --> PQ
    end

    subgraph DATA["Products Data Services"]
        API[Products API<br/>ECS Fargate]
        DB[(RDS PostgreSQL)]
        SCR[Products Scraper]

        API --> DB
        API ~~~ SCR
        SCR -->|Update product prices| API
    end

    BEDROCK{{Amazon Bedrock}}
    SSM[(SSM Parameter Store)]

    U --> BOT
    BOT --> WH
    SM --> BOT
    HB -->|Product query| PD
    HB -->|Classify intent| BEDROCK
    PD <-->|Extract and generate| BEDROCK
    PQ -->|HTTPS API request| API
    SSM -.->|Configuration| CHAT
    SSM -.->|Configuration| PRODUCT
```

### Message Flow

1. Users send messages through Telegram, which are received by API Gateway.
2. The Telegram chatbot backend authenticates requests, checks rate limits, retrieves session state, and classifies user intent using Amazon Bedrock.
3. Product-related queries are routed to the products chatbot service.
4. The products chatbot extracts relevant information, manages follow-up questions, and retrieves product data through the REST API.
5. The response is generated and sent back to the user through Telegram.
6. Conversation history is stored in S3, while session state is maintained in DynamoDB.

### Main Components

| Component | Responsibility |
|---|---|
| Telegram Chatbot | Handles incoming messages, sessions, intent classification, routing, and chat logging. |
| Products Chatbot | Manages product-related conversations, field extraction, follow-ups, and response generation. |
| Products API | Provides access to product and pricing data through REST APIs. |
| Products Scraper | Collects product and pricing information from different markets. |
| PostgreSQL | Stores product information and historical pricing data. |
| DynamoDB | Maintains conversational session state and rate limits. |
| Amazon Bedrock | Powers intent classification, field extraction, and response generation. |
| Amazon S3 | Stores conversation logs. |

### Infrastructure

The infrastructure is provisioned using Terraform and deployed across separate development and production environments.

- AWS Lambda for chatbot processing.
- ECS Fargate for the products API.
- RDS PostgreSQL for product and pricing data.
- DynamoDB for session management.
- S3 for conversation logging.
- AWS Systems Manager Parameter Store for configuration and secrets.

<hr>

## Tech Stack

The current tech stack used:

| Category | Technology |
|---|---|
| Messaging Platform | Telegram Bot API |
| Backend | Python, AWS Lambda |
| API Gateway | Amazon API Gateway (HTTP API) |
| LLM / AI | Amazon Bedrock |
| Application API | Python, AWS ECS Fargate |
| Database | Amazon RDS (PostgreSQL 18) |
| Session Management | Amazon DynamoDB |
| Object Storage | Amazon S3 |
| Service Discovery | AWS Cloud Map |
| Configuration & Secrets | AWS Systems Manager Parameter Store |
| Networking | AWS VPC, Private Subnets, fck-nat |
| Infrastructure as Code | Terraform |
| Logging | Structured JSON Logging, Amazon CloudWatch |

<hr>

## Development Log

| Date | Milestone | Article |
|--- | --- | ---|
| 26 Aug 2025 | Developed initial data scraping pipeline | [Read more](../posts/products-data-scrapping) |
| 19 May 2026 | Added database ingestion using Spring  | [Read more](../posts/extending-products-scraping) | 
| 22 May 2026 | Official launch of AskAuntie | [Read more](../posts/products-chatbot-mvp1) |
| 24 May 2026 | Introduced conversational session state | [Read more](../posts/patching-products-chatbot) |
| 19 Jun 2026 | Expanded product coverage to Sheng Siong | [Read more](../posts/expand-to-ss) | 
| 12 Jul 2026 | Reduced infrastructure and pipeline costs | [Read more](../posts/products-resources-cost-reduction) |
| 31 Oct 2026 | Further reduced infrastructure and pipeline costs | [Read more](../posts/reduce-aws-bill-2026) |
| 21 Nov 2026 | Improved database performance | [Read more](../posts/improve-products-db-2026) | 
| 21 Dec 2026 | Expanded product coverage to Guardian, Cold Storage and RedMan | [Read more](../posts/expand-to-gd-cs-rm)

<hr>

## Roadmap

Below are the list of things I intend to work on:

| Capability | What users get |
|---|---|
| Search other supermarkets | Expanded search capability to other supermarkets (Giant, Cold Storage, Redmart, Redman etc) |
| Price history summary | Lowest, highest and current price. The current history reply shows raw records only. |
| Price alerts | A notification when a price crosses a threshold the user sets. |
| Favourite products | Save products for quick lookup. |
| Shopping lists | Build and view a list of products. |
| Barcode, receipt scanning and OCR | Look up products from a photo or scan. Update database based on user's reported receipts. |

<hr>

## Demo

Use this link to test bot on Telegram: [AskAuntie](https://t.me/`AskAuntieBot) 