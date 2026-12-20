/* 九九アプリ(Androidの専用アプリ=WebView)には speechSynthesis が無いので、アプリ側の読み上げ(KidsTTS)で代用する。
   ふつうのブラウザ(Chromeなど)では speechSynthesis がもともとあるので、このブロックは何もしない。 */
(function(){
  if("speechSynthesis" in window || !window.KidsTTS) return;
  try{ if(!window.KidsTTS.available()) return; }catch(e){ return; }
  let seq=0; const pending={};
  window.SpeechSynthesisUtterance=function(text){ this.text=text; this.lang="ja-JP"; this.rate=1; this.voice=null; this.onend=null; this.onerror=null; };
  window.__kidsTtsEnd=function(id){ const u=pending[id]; delete pending[id]; if(u&&u.onend) u.onend({}); };
  window.speechSynthesis={
    speak(u){ const id=++seq; pending[id]=u; window.KidsTTS.speak(id,String(u.text).slice(0,200),+u.rate||1); },
    cancel(){ for(const k in pending) delete pending[k]; window.KidsTTS.stop(); },
    resume(){}, getVoices(){ return []; }, addEventListener(){}
  };
})();
