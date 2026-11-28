---
layout: post
title: "AskAuntieBot: Cutting My AWS Bill From $26 a Day to Under $5"
description: "My scraping pipeline handles about 770 URLs a day, but my AWS bill was costing $26 a day. I used Claude to identify the biggest sources of unnecessary spending and reduce the monthly bill to under $150."
tags: [engineering, aws, cost, infrastructure, chatbot, AskAuntie]
date: 2026-10-31
published: true
---

When I first built AskAuntieBot, I didn't pay much attention to how much the infrastructure would cost to run. The pipeline itself is fairly small. It scrapes about 770 URLs a day, runs a couple of Step Functions workflows and several Lambda functions, and has an API and database for each environment.

Yet, my AWS bill was costing around $26 a day, or almost $800 a month.

I knew there were probably ways to reduce the cost, but I wanted to understand exactly where the money was going before making any changes. So I asked Claude to review my AWS account, using Cost Explorer and a read-only inventory of the resources that were running.

The findings were quite surprising. Most of the cost wasn't coming from the chatbot or its scraping pipeline. It was coming from the infrastructure supporting it, including resources that I no longer needed.

<hr>

## Finding out where the money went

The biggest expense was Kubernetes.

I was running an EKS cluster for both development and production, even though the API itself was just a single service. Between the control plane, an outdated Kubernetes version that incurred extended support charges, the load balancer and monitoring services, Kubernetes was costing close to $17 a day.

There were also several resources left behind from an unrelated project, including an EC2 instance, a tunnel instance, an SSM endpoint and public IP addresses. These were costing money even though I was no longer using them.

On top of that, I was paying for NAT gateways in both environments.

It became clear that I had been paying for much more infrastructure than the application actually needed.

<hr>

## What I changed

I made a few changes to reduce the infrastructure cost.

**Moving from EKS to ECS Fargate**

The first thing I did was move the API from EKS to ECS Fargate.

Since the API only needed to run as a single task, maintaining an entire Kubernetes cluster for it was unnecessary. I moved both development and production over, removed the EKS clusters and load balancer, and used AWS Cloud Map for service discovery so that my Lambda functions could communicate with the API through private DNS.

This removed around $15 a day in EKS and load balancer costs, with additional savings from reduced logging and monitoring.

**Removing unused AWS resources**

Next, I cleaned up resources from my older projects.

There was an EC2 instance, a tunnel instance and an SSM endpoint that I no longer needed. I also removed some associated networking resources.

One of the more interesting findings was that an old EC2 instance alone was costing more than the actual scraping pipeline.

**Reducing smaller infrastructure costs**

I also made a few smaller changes.

I added S3 gateway endpoints to both VPCs to reduce traffic going through NAT gateways. I adjusted CloudWatch log retention periods, removed old log groups and configured ECR to automatically clean up older container images.

These changes didn't save a huge amount individually, but they helped reduce unnecessary spending and storage.

**Replacing NAT gateways**

The last major change was replacing the NAT gateways.

AWS NAT gateways are convenient, but having one in each environment was adding unnecessary cost for my relatively small workload.

I replaced them with `fck-nat`, which uses small EC2 instances to provide NAT functionality. Development uses a `t4g.nano`, while production uses a `t4g.small`.

I didn't want to simply replace the existing gateways and hope everything worked. I staged the migration so that the old and new NAT paths could run side by side, with a way to switch back if anything went wrong.

I tested the approach in development first, including a rollback test, before applying it to production.

This change saved around $3.10 a day, making it one of the biggest cost reductions after moving away from EKS.

<hr>

## The results

After completing the changes, my daily AWS bill dropped from $26.37 to around $4.80.

| | Daily cost |
|---|---:|
| Before the migration | About $42 |
| 19 October | $26.37 |
| After moving away from EKS | About $8.00 |
| After all changes | About $4.80 |

The initial $42 figure was before I started the earlier migration, while $26.37 was the actual daily cost I used as the baseline for this round of optimisation.

The final daily cost settled between $4.55 and $4.86, which works out to roughly $145 a month.

After all the changes, RDS became the largest remaining expense, accounting for about 70% of the daily bill at $3.35.

The rest was relatively small, including public IP addresses, Bedrock, S3 storage and other AWS services.

<hr>

## Did the changes affect the chatbot?

Reducing infrastructure costs is only useful if the application continues to work.

I monitored the production pipeline after each change. Between 26 and 30 October, all 10 production pipeline executions completed successfully, based on the average execution rate over the longer monitoring period. None of the NAT monitoring alarms were triggered during this period either.

I also checked the scraping runs after introducing the S3 gateway endpoints. Their execution times were still within the usual range, although I didn't collect enough data to establish whether the failure rate had changed.

So far, the changes have reduced the bill without any noticeable impact on the chatbot.

<hr>

## What I decided not to change

Not every potential saving was worth pursuing.

I considered several other optimisations, including moving older S3 data to cheaper storage, changing the scraper implementation, using Fargate Spot and removing NAT altogether.

Some of these could save a little money, but the savings were either too small or came with additional risks.

For example, changing the scraper code could save less than a dollar a day, but it would mean touching code that was already working reliably. Similarly, introducing S3 Intelligent-Tiering wasn't worthwhile because the monitoring charges for my large number of objects would offset the savings.

I also decided to keep the development environment running rather than trying to shut it down when not in use.

At this point, I would rather keep the infrastructure simple and predictable than spend more time chasing small savings.

<hr>


## What I learned

One thing I learned from this exercise is that infrastructure costs can easily become disproportionate to the application itself.

My scraping pipeline was only handling a few hundred URLs a day, but I was maintaining Kubernetes clusters and other infrastructure that were far beyond what the application needed.

Using Claude to review the AWS account helped me identify these costs much faster. Instead of guessing which services were expensive, I could look at the actual resources, compare them against the billing data and work through possible changes.

The other lesson is that not every cost reduction is worth pursuing. Moving away from EKS and removing unused resources made a significant difference. On the other hand, spending hours changing working application code to save a few cents a day didn't make much sense.

My AWS bill is now under $5 a day, compared to more than $26 before this round of changes.

For a personal project, that's a much more reasonable amount to pay to keep everything running.