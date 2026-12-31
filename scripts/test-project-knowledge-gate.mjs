import assert from 'node:assert/strict';
import { evaluateProjectKnowledgeGate, projectKnowledgeRefusal, extractApprovedEvidenceStrings, validateQuotedAnswer, validateGroundedAnswer, approvedMemoryRecordsForMessage, projectGovernanceAnswer } from '../backend/project-knowledge-gate.js';

const noEvidence=evaluateProjectKnowledgeGate({message:'সূরা আল-ফাতিহা সম্পর্কে বলুন',research:{reference_detected:false,used:false},memory:{records:[]}});
assert.equal(noEvidence.allowed,false);
assert.equal(noEvidence.reason,'NO_APPROVED_PROJECT_EVIDENCE');
assert.match(projectKnowledgeRefusal(noEvidence.reason),/নিজস্ব জ্ঞান/);

const pending={record_id:'RR-Q001001',status:'PENDING_REVIEW',scope:{ayah_id:'S001-A001'},findings:[],source_refs:[{source_file:'data/fatiha-master-v1.json'}]};
const pendingMemory=evaluateProjectKnowledgeGate({message:'সূরা আল-ফাতিহা সম্পর্কে বলুন',research:{reference_detected:false},memory:{records:[pending]}});
assert.equal(pendingMemory.allowed,false,'pending review must never authorize an answer');

const ayahOnly={...pending,status:'VERIFIED',findings:[{text:'approved ayah finding',status:'VERIFIED'}]};
const broadFromAyah=evaluateProjectKnowledgeGate({message:'সূরা আল-ফাতিহা সম্পর্কে বলুন',research:{reference_detected:false},memory:{records:[ayahOnly]}});
assert.equal(broadFromAyah.allowed,false,'an ayah-scoped record cannot answer a whole-surah overview');

const exactAyah=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর আরবি পাঠ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',analysis_status:'PENDING'}},memory:{records:[]}});
assert.equal(exactAyah.allowed,true,'verified source text may answer a text-only ayah request');

const unapprovedAnalysis=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর শব্দ বিশ্লেষণ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',analysis_status:'PENDING'}},memory:{records:[]}});
assert.equal(unapprovedAnalysis.allowed,true,'AI-only language research is allowed from VERIFIED Arabic text without human doctrinal approval');
assert.equal(unapprovedAnalysis.reason,'AI_RESEARCH_ALLOWED_PROVISIONAL');

const approvedAnalysis={...ayahOnly,scope:{ayah_id:'S001-A001'}};
const verified=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর শব্দ বিশ্লেষণ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',analysis_status:'PENDING'}},memory:{records:[approvedAnalysis]}});
assert.equal(verified.allowed,true);
assert.deepEqual(verified.evidence_refs,['RR-Q001001']);

const unapprovedTranslation=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর বাংলা অনুবাদ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',translation_status:'PENDING',analysis_status:'PENDING'}},memory:{records:[]}});
assert.equal(unapprovedTranslation.allowed,true,'AI-only translation research is allowed from VERIFIED Arabic text without human approval');
assert.equal(unapprovedTranslation.reason,'AI_RESEARCH_ALLOWED_PROVISIONAL');

const approvedTranslation=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর বাংলা অনুবাদ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',translation_status:'VERIFIED'}},memory:{records:[]}});
assert.equal(approvedTranslation.allowed,true);

const wholeSurah={record_id:'RR-S001',status:'VERIFIED',scope:{surah_number:1,surah_name_bn:'ফাতিহা'},findings:[{text:'approved surah overview',status:'VERIFIED'}],source_refs:[{source_file:'data/surah-fatiha-research.json'}]};
const approvedSurah=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা সম্পর্কে বলুন',research:{reference_detected:false},memory:{records:[wholeSurah]}});
assert.equal(approvedSurah.allowed,true,'whole-surah questions require whole-surah scoped evidence');

const missingAyah=evaluateProjectKnowledgeGate({message:'সূরা বাকারা আয়াত ৫ সম্পর্কে বলুন',research:{reference_detected:true,used:false,ref:[2,5]},memory:{records:[]}});
assert.equal(missingAyah.allowed,false);
assert.equal(missingAyah.reason,'REQUESTED_AYAH_RECORD_MISSING');

const malformedFinding=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর বিশ্লেষণ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',analysis_status:'PENDING'}},memory:{records:[{...approvedAnalysis,findings:[{text:'unapproved',status:'PENDING_REVIEW'}]}]}});
assert.equal(malformedFinding.allowed,true,'pending memory is not used as evidence; AI may still produce a separately labelled provisional analysis from VERIFIED Arabic text');
assert.equal(malformedFinding.reason,'AI_RESEARCH_ALLOWED_PROVISIONAL');


const sourceContext={context:JSON.stringify({provenance:{text_status:'VERIFIED',translation_status:'PENDING',analysis_status:'PENDING'},record:{ayah_id:'S001-A001',arabic_text:'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',translation_bn:'pending translation',tokens:[{surface_form:'ANALYSIS_ONLY_TOKEN'}]}})};
const textEvidence=extractApprovedEvidenceStrings({research:sourceContext,memory:{records:[pending]},message:'সূরা ফাতিহা আয়াত ১-এর আরবি পাঠ দেখান'});
assert.ok(textEvidence.includes('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'));
assert.ok(!textEvidence.includes('pending translation'),'unapproved translation must not enter the quote corpus');
assert.ok(!textEvidence.includes('ANALYSIS_ONLY_TOKEN'),'pending analysis token must not enter the text-only quote corpus');
assert.equal(validateQuotedAnswer(JSON.stringify({quotes:['بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ']}),textEvidence).ok,true);
assert.equal(validateQuotedAnswer(JSON.stringify({quotes:['আল-ফাতিহা হলো কুরআনের সারসংক্ষেপ']}),textEvidence).ok,false,'paraphrased or invented text must be rejected');

const translationPending=extractApprovedEvidenceStrings({research:sourceContext,memory:{records:[]},message:'সূরা ফাতিহা আয়াত ১-এর বাংলা অনুবাদ'});
assert.deepEqual(translationPending,[],'pending translation fields must not be used as answer evidence');
const translationApproved=extractApprovedEvidenceStrings({research:{context:JSON.stringify({provenance:{translation_status:'VERIFIED'},record:{translation_bn:'অনুমোদিত অনুবাদের বাক্য'}})},memory:{records:[]},message:'বাংলা অনুবাদ দিন'});
assert.deepEqual(translationApproved,['অনুমোদিত অনুবাদের বাক্য']);

const verifiedMemoryEvidence=extractApprovedEvidenceStrings({research:{context:'',reference_detected:true,ref:[1,1]},memory:{records:[pending,approvedAnalysis]},message:'সূরা ফাতিহা আয়াত ১-এর গবেষণা'});
assert.deepEqual(verifiedMemoryEvidence,['approved ayah finding'],'only verified findings may be quoted');

assert.match(projectGovernanceAnswer('এই প্রকল্পের মূল ধারা কি'),/AI নিজেই কুরআনের আরবি ভাষাভিত্তিক গবেষণা/);
assert.match(projectGovernanceAnswer('প্রকল্পের প্রধান নীতি কী?'),/কোনো মানুষের আকিদা/);
assert.equal(projectGovernanceAnswer('সূরা ফাতিহা আয়াত ১-এর অনুবাদ দিন'),null);
console.log('PASS: project knowledge gate blocks missing, pending and out-of-scope evidence; allows AI_RESEARCH_PROVISIONAL language work from VERIFIED Arabic text.');

const scopedOnly=approvedMemoryRecordsForMessage([approvedAnalysis,wholeSurah],'সূরা ফাতিহা আয়াত ১-এর ব্যাখ্যা',[1,1]);
assert.deepEqual(scopedOnly.map(item=>item.record_id),['RR-Q001001'],'memory evidence must match the exact ayah scope');
const grounded=validateGroundedAnswer(JSON.stringify({
  answer:'রেকর্ড অনুযায়ী সংরক্ষিত তথ্যটি হলো approved ayah finding।',
  evidence_quotes:['approved ayah finding'],
  status:'AI_GENERATED_FROM_PROJECT_RECORDS'
}),['approved ayah finding']);
assert.equal(grounded.ok,true);
assert.equal(grounded.status,'AI_GENERATED_FROM_PROJECT_RECORDS');
assert.equal(validateGroundedAnswer(JSON.stringify({
  answer:'বাইরের একটি দাবি',
  evidence_quotes:['এই বাক্য প্রকল্পে নেই'],
  status:'AI_GENERATED_FROM_PROJECT_RECORDS'
}),['approved ayah finding']).ok,false,'all evidence anchors must be exact project-record substrings');
assert.equal(validateGroundedAnswer(JSON.stringify({
  answer:'এই প্রশ্নের জন্য প্রয়োজনীয় তথ্য প্রকল্পে নেই।',
  evidence_quotes:[],
  status:'INSUFFICIENT_PROJECT_EVIDENCE'
}),[]).ok,true);
