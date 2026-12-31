import assert from 'node:assert/strict';
import { evaluateProjectKnowledgeGate, projectKnowledgeRefusal } from '../backend/project-knowledge-gate.js';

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
assert.equal(unapprovedAnalysis.allowed,false);
assert.equal(unapprovedAnalysis.reason,'ANALYSIS_NOT_APPROVED');

const approvedAnalysis={...ayahOnly,scope:{ayah_id:'S001-A001'}};
const verified=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর শব্দ বিশ্লেষণ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',analysis_status:'PENDING'}},memory:{records:[approvedAnalysis]}});
assert.equal(verified.allowed,true);
assert.deepEqual(verified.evidence_refs,['data/fatiha-master-v1.json','RR-Q001001']);

const unapprovedTranslation=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর বাংলা অনুবাদ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',translation_status:'PENDING',analysis_status:'PENDING'}},memory:{records:[]}});
assert.equal(unapprovedTranslation.allowed,false);
assert.equal(unapprovedTranslation.reason,'TRANSLATION_NOT_APPROVED');

const approvedTranslation=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর বাংলা অনুবাদ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',translation_status:'VERIFIED'}},memory:{records:[]}});
assert.equal(approvedTranslation.allowed,true);

const wholeSurah={record_id:'RR-S001',status:'VERIFIED',scope:{surah_number:1,surah_name_bn:'ফাতিহা'},findings:[{text:'approved surah overview',status:'VERIFIED'}],source_refs:[{source_file:'data/surah-fatiha-research.json'}]};
const approvedSurah=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা সম্পর্কে বলুন',research:{reference_detected:false},memory:{records:[wholeSurah]}});
assert.equal(approvedSurah.allowed,true,'whole-surah questions require whole-surah scoped evidence');

const missingAyah=evaluateProjectKnowledgeGate({message:'সূরা বাকারা আয়াত ৫ সম্পর্কে বলুন',research:{reference_detected:true,used:false,ref:[2,5]},memory:{records:[]}});
assert.equal(missingAyah.allowed,false);
assert.equal(missingAyah.reason,'REQUESTED_AYAH_RECORD_MISSING');

const malformedFinding=evaluateProjectKnowledgeGate({message:'সূরা ফাতিহা আয়াত ১-এর বিশ্লেষণ দিন',research:{reference_detected:true,used:true,ref:[1,1],provenance:{text_status:'VERIFIED',analysis_status:'PENDING'}},memory:{records:[{...approvedAnalysis,findings:[{text:'unapproved',status:'PENDING_REVIEW'}]}]}});
assert.equal(malformedFinding.allowed,false,'finding-level approval is required even when record status says VERIFIED');

console.log('PASS: project knowledge gate blocks missing, pending, out-of-scope and unapproved evidence; allows only verified scoped evidence.');
