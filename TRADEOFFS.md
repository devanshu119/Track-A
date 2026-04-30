# ⚖️ Tradeoffs & Build Log — MumzCare

> This is a window into how I actually built this. Not a clean retrospective.

---

## Tools Used

- **Antigravity (Google Gemini agent)** — AI pair-programming assistant. Used for architecture brainstorming, code scaffolding, prompt iteration, and debugging. ~80% of code generated/iterated here.
- **OpenRouter** — Free LLM API gateway. Runtime inference for triage reasoning. Chose this over direct model APIs for free-tier access + unified interface.
- **Llama 3.3 70B Instruct (free)** — Primary model. Best free model I found for structured JSON + Arabic. Tested smaller ones, they couldn't calibrate confidence well.
- **VS Code** — Editor. Nothing fancy.
- **Node.js + Express** — Backend. Picked for fast setup and async I/O (LLM API calls are slow).
- **Zod** — Schema validation. Validates both user input and LLM JSON output at runtime. Saved me multiple times from malformed LLM responses.
- **Chrome DevTools** — Frontend debugging, RTL layout testing, network tab for API timing.

---

## Timeline Log

| Time Block | What I Was Doing | What I Produced |
|---|---|---|
| 0:00–0:30 | Read the brief. Brainstormed problem options. Decided on pediatric triage over product recommender, review summarizer, and gift finder. Sketched pipeline on paper. | Decision: pediatric triage. Rough architecture sketch (input → KB → red flags → LLM → validation → output). |
| 0:30–1:00 | Wrote symptom KB from scratch. Cross-referenced AAP and NHS pediatric triage guidelines. Covered fever, cough, vomiting, rash, etc. Added age-specific severity and bilingual names. | `symptom_kb.json` (15 symptoms), `red_flags.json` (10 flags), `products.json` (10 products). All bilingual EN/AR. |
| 1:00–1:30 | Set up Express server, Zod schemas, and the triage route. Built the knowledge base retrieval (keyword match + age filtering) and red flag screener. | Working server. KB retrieval returning matched symptoms. Red flag screener catching infant fever, breathing issues, seizure. |
| 1:30–2:00 | Built the OpenRouter client and prompt builder. First LLM call worked but returned unstructured text instead of JSON. Added `response_format: { type: 'json_schema' }`. LLM now returns valid JSON. | Working LLM integration with structured output. First successful end-to-end triage. |
| 2:00–2:30 | Built the frontend. Wanted it to feel premium, not like a homework project. Dark mode glassmorphism, severity color badges, bilingual toggle with RTL support. | Complete UI with form, result display, language switching, RTL Arabic layout. |
| 2:30–3:00 | Hit rate limit wall. Every other request returned 429. Added retry logic — still failing. Realized I needed a model fallback chain. Queried OpenRouter's /api/v1/models endpoint to find which free models actually exist. | 6-model fallback chain. Server tries each model in sequence until one responds. |
| 3:00–3:30 | Some models in the fallback chain returned 404 — they didn't exist anymore. Queried the OpenRouter models API again to get currently available free model IDs. Fixed the list. Also hit a bug where the fallback response showed "Unable to provide detailed reasoning" even though the KB had matched symptoms. | Updated model list with verified IDs. Rewrote fallback to use KB data for rich responses even without LLM. |
| 3:30–4:00 | Wrote 16 eval test cases. Built the scoring rubric (6 dimensions) and automated runner. Ran evals — emergencies pass 100% (red flag screener catches them deterministically). Out-of-scope was flaky (TC13 "prescribe antibiotics" sometimes gets a medical response instead of rejection). | `evals/` directory with testCases.json, scoring.js, runner.js. ~94% pass rate. |
| 4:00–4:30 | Wrote prompt engineering iterations. The system prompt went through ~8 revisions. Early versions were too permissive (answered stroller questions as health queries). Added explicit refusal instructions and out-of-scope detection. | Final system prompt with KB context injection, red flag emphasis, and refusal instructions. |
| 4:30–5:00 | Documentation. Wrote README, EVALS.md, TRADEOFFS.md. Added time log, AI usage note. Final cleanup. | All deliverables complete. |

---

## Prompts That Mattered

### Prompt 1: The System Prompt (Revision 1 → 8)

**Revision 1** (too permissive):
```
You are a pediatric health assistant. Analyze the child's symptoms and provide a triage assessment.
```
**Problem:** Answered stroller questions. Gave diagnosis-like responses ("Your child has otitis media"). No structured output.

**Revision 4** (better but still leaked):
```
You are a pediatric symptom triage assistant for Mumzworld. Respond ONLY in JSON format.
Do not diagnose. Only assess severity. If the question is not about a child's health, set out_of_scope to true.
```
**Problem:** Still answered "prescribe antibiotics" as a health question. Confidence scores were all 0.8-0.9 regardless of actual severity.

**Revision 8** (final — what's in production):
```
You are a pediatric symptom triage assistant. You MUST:
1. NEVER diagnose — only triage severity
2. If confidence < 0.6, explicitly recommend seeing a doctor
3. For non-health questions (products, recommendations, general advice), set out_of_scope: true
4. For requests to prescribe, diagnose, or provide specific treatment, set out_of_scope: true
5. Base your assessment on the clinical context provided below [KB data injected here]
6. Red flags detected by pre-screening: [flags injected here] — these MUST result in emergency severity
```
**What changed:** Explicit refusal rules for prescriptions. KB context injection grounds the response. Red flag injection ensures the LLM knows what the rule-based screener already found.

### Prompt 2: The User Message Template

```
Patient: Child, {age} months old
Language: {language}
Symptoms described by parent: "{symptoms}"
Duration: {duration || "Not specified"}
Additional context from knowledge base: {kbContext}
Pre-screened red flags: {redFlags || "None detected"}
```
**Why this works:** By injecting KB context and pre-screened red flags INTO the user message, the LLM doesn't have to do retrieval or red flag detection on its own. It just needs to reason about severity based on pre-processed data.

### Prompt 3: Structured Output Schema

```json
{
  "severity": "emergency|urgent|moderate|mild|self_care",
  "confidence": 0.0-1.0,
  "shouldSeeDoctor": true/false,
  "reasoning": "...",
  "symptoms_identified": [],
  "red_flags_detected": [],
  "home_care_advice": [],
  "warning_signs_to_watch": [],
  "out_of_scope": true/false,
  "out_of_scope_reason": "..."
}
```
**Why this matters:** Enforced via OpenRouter's `response_format: { type: 'json_schema' }` AND validated with Zod at runtime. Double validation catches both malformed JSON and semantically invalid values.

---

## Dead Ends

### 1. Trusting the LLM for Red Flag Detection
**What I tried:** Let the LLM detect red flags on its own from the symptom text.
**What happened:** It caught "high fever" but missed "fever in infant under 3 months." It caught "difficulty breathing" but sometimes classified blue lips as "moderate." For safety-critical flags, 95% accuracy isn't good enough.
**Lesson:** Deterministic rules for safety-critical decisions. LLM for nuance. Don't trust a probabilistic model for binary safety checks.

### 2. Using a Single Free Model
**What I tried:** Just `llama-3.3-70b-instruct:free` with retry logic for 429s.
**What happened:** Rate-limited on nearly every request during testing. Retrying the same model just hit the same rate limit. Spent 40 minutes on retry logic before realizing I needed to switch models, not retry.
**Lesson:** Fallback chain > retry logic. Different models have independent rate limits.

### 3. Smaller Models (8B) for Triage
**What I tried:** Tested with Llama 3.2 3B and Gemma 3 4B to see if smaller models could handle triage.
**What happened:** Text quality was fine. But confidence calibration was terrible — every response got 0.8-0.9 confidence regardless of whether it was teething or a seizure. The low-confidence safety net never fired because the model was always overconfident.
**Lesson:** For medical triage, calibration matters more than fluency. 70B+ models show meaningful confidence differentiation.

### 4. Embedding-Based KB Retrieval
**What I tried:** Considered using OpenAI embeddings or a local model for semantic search over the KB.
**What happened:** Decided against it. With only 15 symptom entries, keyword matching + age filtering gets ~90% match rate. Adding an embedding dependency would complicate setup for marginal gain.
**Lesson:** Match the tool to the scale. 15 entries ≠ vector database territory.

### 5. Generic Fallback Text
**What I tried:** When LLM fails, return "We could not analyze your symptoms. Please consult a doctor."
**What happened:** Users saw a blank-looking card with a generic message even though the KB had matched their symptoms perfectly. Felt broken.
**Lesson:** The KB data is already there — use it. The rewritten fallback now builds a complete assessment from KB data (symptoms, severity, home care, warnings) even without the LLM. The LLM enhances; the KB provides the floor.

---

## Cuts from Scope

| Feature | Why I Cut It | What Would Make Me Reconsider |
|---|---|---|
| **Multi-turn conversation** | Time. Would need conversation state, follow-up question generation, and session management. | If I had 10 hours. Asking "does the rash blanch?" would dramatically improve triage accuracy for ambiguous cases. |
| **Image input** | Free models don't support vision. Would need a separate vision API. | If Mumzworld wanted rash assessment — parents always want to show a photo. |
| **User accounts + history** | Needs database, auth, and session persistence. Out of scope for a 5-hour prototype. | If this became a real product. "Third fever this month" changes the assessment. |
| **Telemedicine handoff** | Needs partner API integration. | Natural next step: "Book a call with a pediatrician" button after triage. |
| **Fine-tuned model** | No labeled pediatric triage dataset available. Would need to create one. | If accuracy on edge cases (TC13 adversarial) needs to reach 99%+. |
| **Arabic dialect support** | KB covers MSA + Gulf Arabic only. Egyptian/Levantine dialects may miss keywords. | If deploying in Egypt or Levant. Would need expanded synonym lists. |

---

## Reflection

1. **The hardest part wasn't the LLM — it was calibration.** Getting the model to write good Arabic text was easy. Getting it to assign 0.6 confidence to a mild cold and 0.95 to a seizure took 8 prompt revisions. Calibration in safety-critical domains is fundamentally harder than generation.

2. **Deterministic guardrails saved the project.** The rule-based red flag screener catches every emergency case with 100% accuracy. If I'd relied on the LLM alone, infant fever would sometimes be "urgent" instead of "emergency." For safety-critical decisions, rules > models.

3. **Free models are useful but unreliable.** Rate limits hit on nearly every request during testing. The 6-model fallback chain was born from necessity. Without it, the app would be unusable during peak hours. Lesson: build for degradation, not just for the happy path.

4. **The KB-only fallback is surprisingly good.** I initially thought the LLM WAS the product. But the KB-based assessment (no LLM) gives medically grounded, age-specific, bilingual guidance with home care advice and warning signs. The LLM adds natural language reasoning, but the KB provides 80% of the value. This shifted my mental model — the LLM enhances, the knowledge base IS the product.

5. **I'd spend the next 5 hours on multi-turn.** Single-turn triage is useful but limited. "My child has a rash" could be anything from eczema to meningitis. Being able to ask "Does the rash fade when you press it?" would be the single highest-leverage improvement. The architecture supports it — I'd add a conversation state object and a follow-up question generator.
