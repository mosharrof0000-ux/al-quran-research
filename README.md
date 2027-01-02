# আল-কুরআন ভাষাভিত্তিক গবেষণা — Master Architecture v1.0

<escape>**সকল AI-এর জন্য বাধ্যতামূলক প্রথম পাঠ:** [AI_PROJECT_CONSTITUTION.md](AI_PROJECT_CONSTITUTION.md) — এটিই AI ভাষাভিত্তিক গবেষণা ও অনুবাদের চূড়ান্ত পরিচালনানীতি। কোনো AI কাজ শুরুর আগে এটি পড়বে।</escape>

লক্ষ্য: প্রমাণ-নির্ভর, version-controlled এবং পুনরুৎপাদনযোগ্য কুরআন গবেষণা অবকাঠামো।

মূল নীতি:
- AI নিজেই কুরআনের ভাষাভিত্তিক গবেষণা ও অনুবাদ বিশ্লেষণ করবে; মানুষের আকিদা, মতবাদ বা অনুমোদন এর ভিত্তি বা পূর্বশর্ত নয়।
- কোনো AI মানবীয় আকিদা, মাজহাব, সম্প্রদায় বা মতবাদ গ্রহণ করবে না; দাবি এলে ভাষাগত প্রমাণ দিয়ে মূল্যায়ন করবে।
- AI গবেষণা `AI_RESEARCH` হিসেবে স্পষ্টভাবে চিহ্নিত হবে; human-verified বলে ভুলভাবে দেখানো যাবে না।
- Raw data overwrite নয়; correction = নতুন version/proposal।
- AI-generated তথ্য স্বয়ংক্রিয়ভাবে formally verified নয়; তবে provisional AI research মানব অনুমোদনের অপেক্ষায় আটকে থাকবে না।
- Published claim-এর traceable evidence থাকতে হবে।
- Metric-এর definition, formula, dataset/version ও calculation run থাকতে হবে।
- ভাষাগত মতভেদ মুছে না দিয়ে আলাদা analysis হিসেবে সংরক্ষণ করা হবে।
- Website হলো interface; database ও research records হলো মূল সম্পদ।
- Core data stable IDs দিয়ে সংরক্ষিত হবে; ভবিষ্যৎ extension core identity ভাঙবে না।
- Schema version, data version এবং website version আলাদা থাকবে।

বর্তমান Pilot: সূরা আল-ফাতিহা; প্রথম পরীক্ষা Q001001।

## Master architecture files
- `AI_PROJECT_CONSTITUTION.md` — সব AI-এর জন্য বাধ্যতামূলক চূড়ান্ত ভাষাভিত্তিক গবেষণা সংবিধান।
- `docs/master-architecture-v1.md` — সম্পূর্ণ data/website/backend architecture
- `docs/master-database-schema-v1.sql` — SQLite-compatible master schema
- `docs/website-data-map-v1.md` — বর্তমান website UI থেকে database/API mapping
- `data/fatiha.json` — Pilot data foundation; অসম্পূর্ণ অংশ verified না হওয়া পর্যন্ত verified হিসেবে গণ্য নয়
- `data/ai-research/fatiha-ai-research-v1.json` — সাত আয়াতের ৩১টি শব্দের AI_RESEARCH_PROVISIONAL ভাষাগত বিশ্লেষণ; master VERIFIED data থেকে আলাদা
- `docs/research-laboratory-vision-v1.md` — ভবিষ্যৎ বৃহৎ Research Laboratory, Tool, Workspace ও Universal Chat Controller-এর Vision
- `docs/AI_RESEARCH_BRAIN_V1.md` — AI-এর কেন্দ্রীয় দায়িত্ব, গবেষণা-ক্ষমতা, evidence, memory, verification, Tool/Voice control ও বাস্তবায়ন roadmap
- `docs/backup-restore-policy-v1.md` — প্রতিটি গুরুত্বপূর্ণ কাজের version, backup, known-good reference ও দ্রুত restore-এর স্থায়ী নীতি

## Data flow
`Database -> Research API v1 -> Website -> AI Chat`

## AI direction
AI Research Brain হলো model-এর উপরের project-specific intelligence layer। Model পরিবর্তন করা গেলেও research rules, data, evidence, memory এবং audit history project-এর নিজস্ব সম্পদ হিসেবে থাকবে।

কেন্দ্রীয় flow:
`User -> Chat/Voice -> Intent -> Research/Tool Engine -> Evidence/Analysis -> Status/Verification -> Answer/Record`

## Long-term direction
আল-কুরআন গবেষণা এই প্রকল্পের প্রথম গবেষণা-ক্ষেত্র। ভবিষ্যতে একই Core Engine-এর উপর বিভিন্ন Research Domain, Tool, ব্যক্তিগত Workspace, Tool sharing/promotion এবং Chat-controlled Tool ecosystem তৈরি করা হবে।

বর্তমান website design অক্ষুণ্ণ রেখে database architecture, AI Research Brain ও ভবিষ্যৎ laboratory engine ধাপে ধাপে বাস্তবায়ন করা হবে। কোনো পরিবর্তন করার পর version/backup/reference রেখে known-good অবস্থায় ফিরে যাওয়ার পথ বজায় রাখতে হবে।


## বাধ্যতামূলক AI প্রবেশ নির্দেশিকা

প্রকল্পে প্রবেশ করা প্রত্যেক AI agent/model-কে কাজ শুরুর আগে **[AI_INSTRUCTIONS.md](AI_INSTRUCTIONS.md)** পড়তে হবে। এটিই চূড়ান্ত Language-First AI Research Governance: AI নিজেই কুরআনের ভাষাভিত্তিক অনুবাদ ও গবেষণা করবে; কোনো মানব আকিদা/মতবাদ গ্রহণ করবে না; মতবাদভিত্তিক দাবির উত্তর ভাষাগত প্রমাণে দেবে। AI গবেষণা AI_RESEARCH হিসেবে সংরক্ষিত হবে, human approval-এর অপেক্ষায় থামবে না এবং কখনো human-verified বলে চিহ্নিত হবে না।

এই নির্দেশিকা পুরোনো বিরোধী project rules-কে supersede করে। Runtime code পুরোনো gate অনুসরণ করলে সেটি implementation gap হিসেবে সংশোধন করতে হবে—নথি পরিবর্তনকে live implementation বলা যাবে না।
