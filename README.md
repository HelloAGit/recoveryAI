# RecoveryAI
Specialised app for drug and alcohol recovery service users. 

# PathwayCare UK — Dual-Sided Drug & Alcohol Recovery Platform

A specialized recovery tracking and public health intelligence web application designed for service users and commissioning clinicians across **Hertfordshire** and **Buckinghamshire**.

## Architecture
- **Frontend:** React, TypeScript, Tailwind CSS (prototyped via Lovable)
- **Database & Auth:** Supabase PostgreSQL with strict Row-Level Security (RLS)
- **AI Engine:**
  - `gemini-2.5-flash`: Low-latency user check-in reflections with deterministic UK crisis escalation guardrails.
  - `gemini-2.5-pro`: Anonymized cohort synthesis and policy brief generation for local authority commissioners.

## Setup Instructions
1. Clone this repository and copy `.env.example` to `.env`.
2. Run `supabase db push` to apply `supabase/migrations/202612070001_initial_schema.sql`.
3. Set your Gemini API key securely in Supabase:
   ```bash
   supabase secrets set GEMINI_API_KEY=your_google_ai_studio_key
