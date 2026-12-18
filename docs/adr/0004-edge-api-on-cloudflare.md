# 0004. Edge API with Hono on Cloudflare Workers and D1

- Status: accepted
- Date: 2026-12-17

## Context

The client needs authoritative time and search over ~30,000 cities without shipping them all.
Hosting must be free.

## Decision

Hono on Cloudflare Workers, Zod validation, OpenAPI contract, Cloudflare D1 (SQLite) for places.
The web app is served by Cloudflare Pages.

## Consequences

- Zero hosting cost and low latency worldwide.
- Free-tier limits apply; the client degrades to a static mode (host clock, reduced search index).
