const $=id=>document.getElementById(id);let mode='general',controller=null,speaking=true,recognition=null;
const api='https://al-quran-research.mosharroff0000.workers.dev/';
const toastEl=$('toast');function toast(t){toastEl.textContent=t;toastEl.classList.add('show');clearTimeout(window.__toast);window.__toast=setTimeout(()=>toastEl.classList.remove('show'),1800)}
function add(t,c){const x=document.createElement('div');x.className='bubble '+c;x.textContent=t;$('messages').appendChild(x);$('messages').scrollTop=$('messages').scrollHeight}
function say(t){if(!speaking||!window.speechSynthesis)return;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='bn-BD';u.rate=.92;speechSynthesis.speak(u)}
function fallback(){const map={word:'শব্দ গবেষণা মোড সক্রিয়। Root/ধাতু, Lemma, Morphology ও অর্থপরিসর নিয়ে গবেষণার কাঠামো প্রস্তুত।',ayah:'আয়াত বিশ্লেষণ মোড সক্রিয়। ভাষা, শব্দ, ব্যাকরণ ও প্রসঙ্গভিত্তিক গবেষণা করা হবে।',math:'গাণিতিক গবেষণা মোড সক্রিয়। যাচাইকৃত dataset ছাড়া কোনো সংখ্যা অনুমান করা হবে না।',concordance:'একই শব্দ অনুসন্ধান মোড সক্রিয়। শব্দের বিভিন্ন ব্যবহার একত্র করা হবে।',translation:'অনুবাদ গবেষণা মোড সক্রিয়। মূল শব্দ, প্রসঙ্গ ও অনুবাদ তুলনা করা হবে।',tafsir:'তাফসির মোড সক্রিয়। নির্বাচিত তাফসিরের source ও উদ্ধৃতি ধরে গবেষণা করা হবে।',compare:'তুলনামূলক অনুবাদ মোড সক্রিয়। একাধিক অনুবাদ পাশাপাশি বিশ্লেষণ করা হবে।',id:'Research ID মোড সক্রিয়। গবেষণা ফলাফলের স্থায়ী ID তৈরি ও অনুসরণ করা যাবে।'};return map[mode]||'আল-কুরআন গবেষণা সহকারী প্রস্তুত। বাংলায় প্রশ্ন লিখুন অথবা মাইক্রোফোন চাপ দিয়ে বলুন।'}
function buildIntentChoices(raw){
 const clean=raw.replace(/\\s+/g,' ').trim();
 const clipped=clean.length>150?clean.slice(0,147)+'…':clean;
 if(!/(কুরআন|কোরআন|সূরা|সুরা|আয়াত|আয়াত|আরবি|qur['’]?an|surah|ayat|verse|আরবি শব্দ)/i.test(clean))return [
  {label:'আপনি কি কথাটির ব্যাখ্যা চান?',query:'আমার কথার উদ্দেশ্য: “'+clipped+'”। আপনি কি এটি সহজ ভাষায় ব্যাখ্যা করবেন? প্রয়োজনীয় তথ্য না থাকলে অনুমান করবেন না।'},
  {label:'আপনি কি সংক্ষিপ্ত সারাংশ চান?',query:'আমার কথার উদ্দেশ্য: “'+clipped+'”। আপনি কি এই বিষয়টির মূল কথা সংক্ষেপে সাজিয়ে দেবেন?'},
  {label:'আপনি কি করণীয় বা পদ্ধতি জানতে চান?',query:'আমার কথার উদ্দেশ্য: “'+clipped+'”। আপনি কি এ বিষয়ে করণীয় বা ধাপে ধাপে পদ্ধতি বুঝিয়ে দেবেন?'}
 ];
 return [
  {label:'প্রকল্পে সংরক্ষিত তথ্য খুঁজুন',query:'আমার কথার উদ্দেশ্য হলো: “'+clipped+'”। এই বিষয়ে প্রকল্পের ডেটাবেজে সংরক্ষিত গবেষণা বা তথ্য থাকলে শুধু সেটি দেখান। না থাকলে স্পষ্টভাবে বলুন যে রেকর্ড নেই।'},
  {label:'শব্দ, ধাতু ও ব্যাকরণ বিশ্লেষণ',query:'আমার কথার উদ্দেশ্য কি “'+clipped+'” বিষয়ে শব্দার্থ, বাংলা উচ্চারণ, ধাতু, শব্দরূপ ও ব্যাকরণগত বিশ্লেষণ? প্রকল্পের সংরক্ষিত রেকর্ডে যা আছে শুধু তা দেখান; অনুপস্থিত তথ্য অনুমান করবেন না।'},
  {label:'বাংলা অর্থ বা অনুবাদ জানতে চাই',query:'আমার কথার উদ্দেশ্য কি “'+clipped+'” বিষয়ে বাংলা অর্থ বা অনুবাদ জানা? প্রকল্পের ডেটাবেজে সংরক্ষিত অনুবাদ থাকলে শুধু সেটি দেখান; না থাকলে উত্তর দেবেন না।'}
 ];
}
function needsClarification(q){
 const quran=/(কুরআন|কোরআন|সূরা|সুরা|আয়াত|আয়াত|আরবি|qur['’]?an|surah|ayat|verse|আরবি শব্দ)/i.test(q);
 const vagueReference=/(এটা|ওটা|এইটা|ওইটা|এটির|ওটির|এটার|ওটার|সেটা|ওই বিষয়ে|এই বিষয়ে|ওখানে|এখানে)/i.test(q);
 if(!quran)return vagueReference||q.trim().split(/\\s+/).length<3;
 const hasTarget=/(সূরা|সুরা|surah)\\s*[\\p{L}\\p{M}0-9০-৯-]+/iu.test(q)||/(\\d+|[০-৯]+)\\s*(নম্বর|নং|নাম্বার|:|নম্বরের)?\\s*(আয়াত|আয়াত|ayat|verse)/i.test(q)||/\\b[1-9]\\s*:\\s*[1-9]/.test(q);
 const hasTask=/(বিশ্লেষণ|ব্যাকরণ|ধাতু|শব্দরূপ|অনুবাদ|অর্থ|উচ্চারণ|দেখান|বলুন|তুলনা|গবেষণা|খুঁজুন|পড়ুন|পড়ুন|শুনান|প্রতিটি শব্দ|শব্দে শব্দে|meaning|translation|grammar|analysis)/i.test(q);
 return !(hasTarget&&hasTask);
}
function showIntentChoices(raw){
 const panel=$('intentChoices');panel.innerHTML='';
 const title=document.createElement('strong');title.textContent='আপনার কথার তিনটি সম্ভাব্য অর্থ';panel.appendChild(title);
 const note=document.createElement('p');note.textContent='আমি নিশ্চিত নই আপনি কোনটি বোঝাতে চেয়েছেন। সঠিক নমুনাটি টাচ করলে শুধু সেই নির্বাচিত কথাটিই সার্ভারে পাঠানো হবে। কিছু না টাচ করলে কিছুই পাঠানো হবে না।';panel.appendChild(note);
 buildIntentChoices(raw).forEach((choice,index)=>{
  const button=document.createElement('button');button.type='button';button.className='intentChoice';
  const number=document.createElement('span');number.className='intentNumber';number.textContent=String(index+1);
  const label=document.createElement('span');label.textContent=choice.label;
  const sample=document.createElement('small');sample.textContent=choice.query;
  button.append(number,label,sample);button.onclick=()=>{panel.hidden=true;panel.innerHTML='';$('input').value='';send(choice.query);};
  panel.appendChild(button);
 });
 const cancel=document.createElement('button');cancel.type='button';cancel.className='intentCancel';cancel.textContent='কোনোটিই নয় — আমি আবার লিখব';cancel.onclick=()=>{panel.hidden=true;panel.innerHTML='';$('input').focus();};panel.appendChild(cancel);
 panel.hidden=false;panel.scrollIntoView({behavior:'smooth',block:'nearest'});
}
async function send(selectedQuery){
 const raw=$('input').value.trim();const q=String(selectedQuery||raw).trim();if(!q)return;
 if(!selectedQuery&&needsClarification(q)){showIntentChoices(q);$('status').textContent='আপনার ব্যাখ্যার অপেক্ষায়';return;}
 $('input').value='';$('intentChoices').hidden=true;$('intentChoices').innerHTML='';add(selectedQuery?('নির্বাচিত ব্যাখ্যা: '+q):q,'user');$('status').textContent='উত্তর তৈরি হচ্ছে…';controller=new AbortController();const timer=setTimeout(()=>controller.abort(),30000);try{const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:q,mode,language:'bn'}),signal:controller.signal});const d=await r.json();if(!r.ok||!d.answer)throw Error();add(d.answer,'ai');say(d.answer);$('status').textContent='বাংলা AI চ্যাট প্রস্তুত'}catch(e){if(e.name==='AbortError'){$('status').textContent='AI উত্তর থামানো হয়েছে';return}const a='AI সংযোগে সমস্যা হয়েছে। স্থানীয় গবেষণা সহকারী সক্রিয় হয়েছে।\n\n'+fallback();add(a,'ai');say(a);$('status').textContent='স্থানীয় সহকারী সক্রিয়'}finally{clearTimeout(timer);controller=null}}
$('send').onclick=()=>send();$('input').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}};
$('speaker').onclick=()=>{speaking=!speaking;$('speaker').textContent=speaking?'◒':'◌';if(!speaking)window.speechSynthesis?.cancel();toast(speaking?'পাঠ শোনানো চালু':'পাঠ শোনানো বন্ধ')};$('stopSpeak').onclick=()=>{window.speechSynthesis?.cancel();toast('পাঠ থামানো হয়েছে')};$('stop').onclick=()=>{controller?.abort();window.speechSynthesis?.cancel();$('status').textContent='AI উত্তর থামানো হয়েছে'};$('clear').onclick=()=>{$('messages').innerHTML='';$('status').textContent='চ্যাট পরিষ্কার হয়েছে';toast('চ্যাট পরিষ্কার হয়েছে')};
$('menu').onclick=()=>$('drawer').classList.toggle('open');$('more').onclick=()=>$('drawer').classList.toggle('open');$('close').onclick=()=>$('drawer').classList.remove('open');
$('plus').onclick=()=>toast('ফাইল, ছবি, নোট ও গবেষণা context সংযুক্তির জায়গা প্রস্তুত');
$('mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('status').textContent='এই ব্রাউজারে বাংলা voice input নেই';return}if(recognition){recognition.stop();return}recognition=new SR();recognition.lang='bn-BD';recognition.interimResults=false;recognition.maxAlternatives=1;recognition.onstart=()=>{$('status').textContent='শুনছি… বাংলায় বলুন'};recognition.onresult=e=>{$('input').value=e.results[0][0].transcript;send()};recognition.onerror=()=>{$('status').textContent='Voice input বন্ধ হয়েছে';recognition=null};recognition.onend=()=>{recognition=null;if($('status').textContent.startsWith('শুনছি'))$('status').textContent='বাংলা AI চ্যাট প্রস্তুত'};recognition.start()};
function setMode(next,label){mode=next;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===next));$('status').textContent='মোড: '+label;toast(label+' মোড সক্রিয়')}
document.querySelectorAll('.mode[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode,b.textContent.trim()));document.querySelectorAll('.drawer [data-mode]').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode,b.textContent.trim());$('drawer').classList.remove('open')});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{const t=b.dataset.tool;if(t==='arabic'||t==='translation'||t==='root'){sessionStorage.setItem('aqr:tool',t);location.href='../../dynamic-reader.html?tool='+encodeURIComponent(t)}else toast('বাংলা উচ্চারণ গবেষণা টুল প্রস্তুত')});
$('nextMode').onclick=()=>{const modes=['general','word','tafsir','compare'];const i=modes.indexOf(mode);setMode(modes[(i+1)%modes.length],document.querySelector('.mode[data-mode="'+modes[(i+1)%modes.length]+'"]')?.textContent.trim()||'সাধারণ প্রশ্ন')};
document.querySelectorAll('.example').forEach(b=>b.onclick=()=>{$('input').value=b.dataset.q;$('input').focus()});
document.querySelectorAll('.bottom button').forEach(b=>b.onclick=()=>{const tab=b.dataset.tab;const map={file:'ফাইল',image:'ছবি',copy:'কপি',bookmark:'বুকমার্ক',note:'নোট'};if(tab==='ai')return;if(tab==='file'||tab==='image'){toast(map[tab]+' সংযুক্তি প্রস্তুত');return}if(tab==='bookmark'||tab==='note'){toast(map[tab]+' সিস্টেম প্রস্তুত');return}toast(map[tab]+' অপশন')});
document.addEventListener('click',e=>{if(e.target.closest('.drawer')||e.target.closest('#menu')||e.target.closest('#more'))return;const d=$('drawer');if(d.classList.contains('open'))d.classList.remove('open')});
