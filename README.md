# recoveryAI
Specialised app for drug and alcohol recovery service users. 

pathwaycare-mvp/
├── .github/
│   └── workflows/
│       └── ci.yml                             # Automated TypeScript & security checks
├── supabase/
│   ├── migrations/
│   │   └── 202612070001_initial_schema.sql    # Database tables, RLS policies & seed data
│   └── functions/
│       ├── gemini-recovery-companion/
│       │   └── index.ts                       # Gemini 2.5 Flash + crisis guardrail
│       └── gemini-policy-insights/
│           └── index.ts                       # Gemini 2.5 Pro anonymized synthesis
├── src/
│   ├── lib/
│   │   └── supabase.ts                        # Typed Supabase client
│   └── components/
│       ├── CrisisBanner.tsx                   # Persistent UK NHS/Samaritans safety modal
│       ├── ServiceUserDashboard.tsx           # Check-in form, AI companion & appointment tracker
│       └── ClinicianDashboard.tsx             # Regional KPIs, barrier charts & policy brief export
├── .env.example                               # Environment variable template
├── .gitignore                                 # Prevents leaking secrets/keys
└── README.md                                  # Architecture, setup & clinical safety docs
