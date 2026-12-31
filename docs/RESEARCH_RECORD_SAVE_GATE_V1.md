# Research Record Save Gate v1

উদ্দেশ্য: AI-এর গবেষণা-ফলকে সরাসরি master dataset-এ না লিখে, অনুমোদিত হলে নতুন immutable versioned research record হিসেবে সংরক্ষণ করা।

## নিরাপত্তা ও অখণ্ডতা
- AI নিজে থেকে GitHub research data লিখবে না।
- পুরোনো record overwrite/delete করা যাবে না।
- প্রতিটি নতুন সংরক্ষণ একটি নতুন `record_id`/`version` হবে এবং প্রয়োজনে `supersedes`-এ আগের record উল্লেখ করবে।
- `VERIFIED` status AI একা দিতে পারবে না; human review প্রয়োজন।
- save request-এ source refs, dataset version, scope, status ও provenance থাকতে হবে।
- approval token/secret ছাড়া write operation হবে না।
- write gate master dataset (`data/fatiha-master-v1.json`) পরিবর্তন করবে না; research record আলাদা থাকবে।
- ব্যর্থ/অসম্পূর্ণ save-এ কোনো partial write গ্রহণযোগ্য নয়।

## ধাপ
`AI গবেষণা → সংরক্ষণযোগ্য record প্রস্তাব → মানব অনুমোদন → নতুন versioned record → backup/test → পরবর্তী গবেষণায় read-only retrieval`

## বর্তমান অবস্থা
V1-এ read-only memory ও record schema চালু। Save gate-এর write অংশ আলাদা approval credential নির্ভর; credential না থাকলে system নিরাপদভাবে read-only থাকবে।

## Approval validation hardening — 2026-11-17
- Every source reference must explicitly match the proposal's canonical ayah scope.
- Source files are limited to existing regular files under `data/` or `docs/`; traversal, symlink paths and paths escaping the repository are rejected.
- Referenced research records must already be `VERIFIED` and match the same ayah scope.
- Findings must be non-empty `PENDING_REVIEW` items before approval; the human-approved workflow promotes the reviewed findings and record together.
- The workflow validates index entry shape and rejects reserved or malformed filenames before creating the next immutable version.


---

## Final governance amendment — AI_RESEARCH save path (2026-12-31)

চূড়ান্ত প্রকল্পনীতি অনুযায়ী AI নিজেই ভাষাভিত্তিক গবেষণা করবে এবং মানুষের অনুমোদনের অপেক্ষা না করে তা AI_RESEARCH হিসেবে সংরক্ষণ ও ব্যবহার করতে পারবে।

- AI_RESEARCH-এর জন্য আলাদা, versioned, append-only save path থাকতে হবে; এটি master raw Quran text overwrite করবে না।
- AI_RESEARCH record-এ scope, ayah/token IDs, research question, linguistic findings, source/provenance, confidence, uncertainty, model/method metadata, created_at এবং version/supersedes থাকতে হবে।
- AI_RESEARCH তৈরি/আপডেট করতে human doctrinal approval বা human research approval লাগবে না।
- Human review হলে তা পৃথক review record/status হিসেবে সংরক্ষিত হবে; মূল AI_RESEARCH history অপরিবর্তিত থাকবে।
- AI_RESEARCH-কে VERIFIED বা human-reviewed-এ উন্নীত করা যাবে না শুধু AI-এর নিজের ঘোষণায়।
- GitHub/repository write credentials, path validation, append-only integrity, backup, privacy ও destructive-action safeguards বহাল থাকবে। এই প্রযুক্তিগত নিরাপত্তা-নিয়ম মানব আকিদা বা গবেষণা-অনুমোদন নয়।
- পুরোনো approval workflow কেবল human-reviewed status বা protected master-data changes-এর জন্য প্রযোজ্য থাকবে; এটি AI_RESEARCH সংরক্ষণ বা chat retrieval আটকাতে পারবে না।

Runtime/schema বাস্তবায়ন না হওয়া পর্যন্ত এই policy-কে live feature বলে দাবি করা যাবে না।
