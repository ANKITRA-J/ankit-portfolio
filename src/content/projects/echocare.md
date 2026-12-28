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
role: "Built and wired the frontend routes, Supabase auth and schema migrations, Edge Functions for Stripe checkout/webhooks and Tavus avatar requests, and simulated Algorand wallet hook."
design: "React 18 + TypeScript + Vite SPA styled with Tailwind CSS, Framer Motion, Recharts, and react-dropzone. Backend relies on Supabase Auth, five SQL migrations, and three Deno Edge Functions (stripe-checkout, stripe-webhook, tavus-avatar), with Algorand wallet/consent NFT flows simulated client-side."
results:
  - label: "Codebase footprint"
    value: "59 files · TypeScript (271 KB)"
  - label: "Backend functions"
    value: "3 Supabase Edge Functions + 5 migrations"
  - label: "App routes"
    value: "12 public & protected SPA pages"
  - label: "Consent wallet"
    value: "Simulated client-side (useAlgorand)"
wouldChange: "Replace the simulated Algorand consent hook with testnet signing and complete production hardening."
---

Deployed at **echocare-pi.vercel.app**. Includes Supabase auth, memory library, voice/avatar setup, and Stripe billing; Algorand consent flows are simulated client-side.
