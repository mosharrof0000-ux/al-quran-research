/* AQR home-v1 loader — prefer the same-origin core; use CDN only as a fallback. */
(function () {
  'use strict';
  var currentScript = document.currentScript;
  var localCore = currentScript && currentScript.src
    ? new URL('./home-v1-core.js', currentScript.src).href
    : 'home-v1-core.js';
  var remoteCore = 'https://cdn.jsdelivr.net/gh/mosharrof0000-ux/al-quran-research@272a7d0d285d5942ca83ccd0a1751bc7a2921d7e/ui/home-v1/home-v1.js';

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
    return code;
  }

  function fetchText(url) {
    return fetch(url, { cache: 'no-store' }).then(function (response) {
      if (!response.ok) throw new Error('core ' + response.status + ' from ' + url);
      return response.text();
    });
  }

  function inject(code, source) {
    var script = document.createElement('script');
    script.textContent = patch(code);
    script.dataset.aqrCoreSource = source;
    document.head.appendChild(script);
    console.info('[AQR] home-v1 core loaded from ' + source);
  }

  fetchText(localCore)
    .then(function (code) {
      inject(code, 'same-origin');
    })
    .catch(function (localError) {
      console.warn('[AQR] local core unavailable; trying CDN fallback', localError);
      return fetchText(remoteCore).then(function (code) {
        inject(code, 'CDN fallback');
      });
    })
    .catch(function (error) {
      console.error('[AQR] failed to load home-v1 core', error);
      var notice = document.createElement('div');
      notice.setAttribute('role', 'alert');
      notice.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483647;padding:12px 14px;border-radius:12px;background:#7f1d1d;color:#fff;font:14px system-ui,sans-serif;box-shadow:0 4px 18px #0005';
      notice.textContent = 'অ্যাপের মূল স্ক্রিপ্ট লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে পৃষ্ঠা আবার খুলুন।';
      document.body.appendChild(notice);
    });
})();
