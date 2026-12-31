/* AQR home-v1 loader — loads known-good core then applies scroll fix */
(function () {
  var loaderScript = document.currentScript;
  var CORE = new URL('./home-v1-core-clarification.js', loaderScript && loaderScript.src ? loaderScript.src : location.href).href;
  var sendButton = document.getElementById('sendBtn');
  if (sendButton) { sendButton.disabled = true; sendButton.title = 'চ্যাট প্রস্তুত হচ্ছে…'; }
  function patch(code) {
    code = code.replace(
      /if\(type\.includes\('user'\)\)\{\s*const targetTop=Math\.max\(0,el\.offsetTop-78\);\s*box\.scrollTop=targetTop;\s*\}else\{\s*box\.scrollTop=box\.scrollHeight;\s*\}\s*return el\s*\}/,
      "if(box){box.classList.add('has-messages');var nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<120;if(type.includes('user')||nearBottom||type.includes('pending')){requestAnimationFrame(function(){box.scrollTop=box.scrollHeight;});}return el}}"
    );
    code = code.replace(
      /function boxScrollForStreaming\(body\)\{const box=document\.getElementById\('messages'\);if\(box\)box\.scrollTop=box\.scrollHeight\}/,
      "function boxScrollForStreaming(body){var box=document.getElementById('messages');if(!box)return;var nearBottom=box.scrollHeight-box.scrollTop-box.clientHeight<160;if(nearBottom)box.scrollTop=box.scrollHeight;}"
    );

    code = code.replace(
      /const b=document\.createElement\('button'\);b\.type='button';b\.textContent='খুলুন';\s*b\.onclick=\(\)=>\{selectedPrivateSource=s\.source_id;privateUnlock\.hidden=false;privatePin\.focus\(\);privateStatus\.textContent='এই Source-এর server-side PIN দিন।'\};/,
      "const b=document.createElement('button');b.type='button';b.textContent=s.installed?'খুলুন':'ইনস্টল বাকি';b.disabled=!s.installed;b.onclick=()=>{if(!s.installed){privateStatus.textContent='এই Private Source এখনো ইনস্টল হয়নি; অনুমতি ও উৎস যাচাই বাকি।';return}selectedPrivateSource=s.source_id;privateUnlock.hidden=false;privatePin.focus();privateStatus.textContent='এই Source-এর server-side PIN দিন।'};"
    );
    code = code.replace(
      /toast\('Private Source খোলা হয়েছে'\);\s*privateStatus\.textContent='Access granted — গবেষণা context সক্রিয়।';\s*privateUnlock\.hidden=true;privatePin\.value='';/,
      "if(!data.access_token||data.token_type!=='Bearer'||Number(data.expires_in_seconds)!==900){toast('Private Research session যাচাই হয়নি।');privateStatus.textContent='Session তৈরি হয়নি; Chat context নিষ্ক্রিয়।';return}toast('Private Research session তৈরি হয়েছে');privateStatus.textContent='Session চালু; Private Source-এর Chat retrieval এখনো সংযুক্ত নয়।';privateUnlock.hidden=true;privatePin.value='';"
    );

    const tableRenderer = String.raw`function markdownToSafeHtml(text){
     const escaped=escapeHtml(text);
     const lines=escaped.split(/\n/);
     let html='',inList=false;
     const inline=s=>s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
     const cells=line=>{let s=line.trim();if(s.startsWith('|'))s=s.slice(1);if(s.endsWith('|'))s=s.slice(0,-1);return s.split('|').map(x=>x.trim())};
     const separator=line=>/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
     const closeList=()=>{if(inList){html+='</ul>';inList=false}};
     for(let i=0;i<lines.length;){
      const line=lines[i];
      if(line.includes('|')&&i+1<lines.length&&separator(lines[i+1])){
       closeList();
       const heads=cells(line),rows=[];i+=2;
       while(i<lines.length&&lines[i].includes('|')&&lines[i].trim()){rows.push(cells(lines[i]));i++}
       const count=Math.max(1,heads.length);
       html+='<div class="aqr-table-wrap" role="region" aria-label="গবেষণার তথ্যের টেবিল" tabindex="0"><table class="aqr-research-table"><thead><tr>';
       for(let c=0;c<count;c++)html+='<th scope="col">'+inline(heads[c]||'')+'</th>';
       html+='</tr></thead><tbody>';
       for(const row of rows){html+='<tr>';for(let c=0;c<count;c++)html+='<td>'+inline(row[c]||'')+'</td>';html+='</tr>'}
       html+='</tbody></table></div>';
       continue;
      }
      if(/^###\s+/.test(line)){closeList();html+='<h3>'+line.replace(/^###\s+/,'')+'</h3>';i++;continue}
      if(/^##\s+/.test(line)){closeList();html+='<h2>'+line.replace(/^##\s+/,'')+'</h2>';i++;continue}
      if(/^#\s+/.test(line)){closeList();html+='<h1>'+line.replace(/^#\s+/,'')+'</h1>';i++;continue}
      if(/^[-*]\s+/.test(line)){if(!inList){html+='<ul>';inList=true}html+='<li>'+inline(line.replace(/^[-*]\s+/,''))+'</li>';i++;continue}
      if(/^\d+[.)]\s+/.test(line)){closeList();html+='<p><strong>'+line.match(/^\d+[.)]/)[0]+'</strong> '+inline(line.replace(/^\d+[.)]\s+/,''))+'</p>';i++;continue}
      if(/^>\s+/.test(line)){closeList();html+='<blockquote>'+inline(line.replace(/^>\s+/,''))+'</blockquote>';i++;continue}
      if(!line.trim()){closeList();i++;continue}
      closeList();html+='<p>'+inline(line)+'</p>';i++;
     }
     closeList();return html;
    }
    function addMessage`;
    code = code.replace(/function markdownToSafeHtml\(text\)\{[\s\S]*?\n\}\nfunction addMessage/, tableRenderer);
    return code;
  }
  fetch(CORE, { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('core ' + r.status); return r.text(); })
    .then(function (code) {
      var s = document.createElement('script');
      s.textContent = patch(code);
      document.head.appendChild(s);
      if (sendButton) { sendButton.disabled = false; sendButton.title = 'পাঠান'; }
      console.log('[AQR] same-origin home-v1 core loaded with bidirectional scroll fix');
    })
    .catch(function (e) {
      if (sendButton) { sendButton.disabled = true; sendButton.title = 'চ্যাট লোড হয়নি — পৃষ্ঠা রিফ্রেশ করুন'; sendButton.setAttribute('aria-label', 'চ্যাট লোড হয়নি'); }
      console.error('[AQR] failed to load same-origin home-v1 core', e);
    });
})();
