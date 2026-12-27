---
order: 8
slot: "CART 08"
title: "EchoCare — AI Memory Companion Prototype"
shortTitle: "EchoCare"
codename: "ECHO-AI"
area: "AI"
type: "web"
oneLineResult: "React + Supabase dementia-care prototype with voice, avatar & Stripe flows"
tags: ["TypeScript", "React", "Supabase", "Stripe", "Prototype"]
shellColor: "#2f5d62"
labelAccent: "#f6f4ef"
labelInk: "#1f1e1c"
artVariant: "neurons"
repoUrl: "https://github.com/ANKITRA-J/echocare"
liveUrl: "https://echocare-pi.vercel.app"
updatedAt: "2026-11-02"
problem: "Explore a full-stack web application prototype combining memory library management, guided onboarding, voice setup, avatar video generation, and subscription billing in a single React + Supabase workflow."
role: "Built and wired the frontend routes, Supabase auth and schema migrations, Edge Functions for Stripe checkout/webhooks and Tavus avatar requests, and client-side prototype hooks."
design: "React 18 + TypeScript + Vite SPA styled with Tailwind CSS, Framer Motion, Recharts, and react-dropzone. Backend relies on Supabase Auth, five SQL migrations, and three Deno Edge Functions (stripe-checkout, stripe-webhook, tavus-avatar), while Algorand wallet/consent NFT flows are mocked client-side."
results:
  - label: "Codebase footprint"
    value: "59 files · TypeScript (271 KB)"
  - label: "Backend functions"
    value: "3 Supabase Edge Functions + 5 migrations"
  - label: "App routes"
    value: "12 public & protected SPA pages"
  - label: "Consent wallet status"
    value: "Simulated client-side mock (useAlgorand)"
wouldChange: "Move all third-party API credentials strictly into Supabase secrets, replace the simulated Algorand consent hook with real testnet signing, and complete production environment hardening."
---

Full-stack web prototype deployed at **echocare-pi.vercel.app**. Source includes Supabase auth, memory-library UI, voice/avatar setup pages, and Stripe subscription wiring — with blockchain consent flows intentionally noted as client-side mocks.
