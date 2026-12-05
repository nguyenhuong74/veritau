# VeriTau demo video — narration script

**Video:** `veritau-demo.mp4` (~2:30, 1280x720, English voiceover)
**Footage:** real screenshots of the running VeriTau prototype (Node 24, no
dependencies), captured 2026-12-05 from `http://localhost:8080`, plus title
cards. The two demo questions were run through the live `POST /api/evidence`
endpoint; the full JSON reports are in `assets/demo-reports/`.
**Honesty note (also spoken in beat 4):** the prototype runs in labelled
mock mode — no API keys are configured, so the LLM planner/reasoner/verifier
steps on SN 64 Chutes and the search steps on SN 22 Desearch / SN 13 Data
Universe run as labelled mocks or fallbacks. The primary-source fetches
(Node.js release index, Pegelonline gauge, Numinous DKG rounds) are live.

## Beat 1 — Intro / the problem (0:00–0:20)

Prediction markets run on evidence, not opinions. But most AI agents answer
with a news article, or a confident guess with no source you can check.
VeriTau is different. Paste in a market question, and it finds the primary
official record that decides it, does the arithmetic, and gives you a verdict
you can verify. Every step runs on a different Bittensor subnet. Let me show
you.

## Beat 2 — Question 1: Node.js v26.14.0 (0:20–1:10)

First question: has Node.js version 26.14.0 been released? VeriTau plans the
question on subnet 64, Chutes, and lines up search on subnet 22, Desearch,
social leads on subnet 13, Data Universe, and a forecast cross-check on
subnet 6, Numinous. The official Node.js release index lists version
26.14.0, released on November 30th, 2026. The record itself settles the
question, so the verdict is YES, with confidence 0.95. Four distinct subnets
were used, which earns the plus-8 multi-subnet bonus. And the calculation is
checked deterministically, in plain code, so you don't have to trust the
model.

## Beat 3 — Question 2: Rhine at Kaub (1:10–2:10)

Second question: will the Rhine water level at Kaub be below 85 centimetres
on December 7th? This time the answer is honest. The live Pegelonline gauge,
the official German waterway record, reads 98 centimetres, 13 above the
threshold, down 8 over the last 24 hours. A forecast is not the settled
record, and the level is still moving, so VeriTau says unclear, with the gap
shown in numbers, instead of guessing. That's the point: when the record
doesn't settle the question, it tells you exactly what is still missing.

## Beat 4 — Closing / honest state (2:10–2:30)

Every report carries its sources, fetch times, and confidence. One honest
note: this prototype runs in labelled mock mode, because the API keys for the
language model and search subnets aren't added yet. The primary-source
fetches you just saw are live. Add the keys, and the same pipeline calls the
live subnets with no code changes. VeriTau. Evidence you can check. Find it
on GitHub, in Track 3 of the Bittensor Global Hackathon.
