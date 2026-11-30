/* [창 공통 안전장치 2026-11-30] 화면 전체를 덮는 창(팝업)이 휴대폰에서 잘리지 않게 하는 공통 처리
   배경: 창을 페이지마다 따로 만들면서(74곳) 「가운데 정렬 + 스크롤 없음」「아래 붙임」「높이 92vh」처럼 방식이 제각각이라,
        화면보다 긴 창은 윗부분이 화면 밖으로 넘쳐 닿지 않는 일이 반복됐습니다(11/24 대회 신청 창, 11/30 심판 신청 창).
   하는 일: body 바로 아래에 붙는 「position:fixed · 화면 전체 · flex」 창을 찾아
     ① 위에서부터 놓고(align-items:flex-start) 안쪽 판에 margin:auto — 여유가 있으면 종전처럼 가운데(또는 아래), 넘치면 위부터
     ② 바탕을 스크롤 영역으로(overflow-y:auto) — 넘치는 만큼 스크롤
     ③ 안쪽 판의 최대 높이가 vh 면 실제 보이는 높이(dvh)로
   창의 내용·단추·저장 동작은 건드리지 않습니다. 문제가 생기면 이 파일의 script 줄만 빼면 종전으로 돌아갑니다. */
(function(){
  if(window.__KFDF_MODALFIX)return;window.__KFDF_MODALFIX=1;
  var DVH=!!(window.CSS&&CSS.supports&&CSS.supports('height','1dvh'));
  function inner(e){var m=e.firstElementChild;while(m&&(m.tagName==='STYLE'||m.tagName==='SCRIPT'))m=m.nextElementSibling;return m}
  function isOverlay(e){
    if(!e||e.nodeType!==1||e.tagName!=='DIV'||e.id==='kfdfNextBar'||e.id==='__audF')return false;
    var cs=getComputedStyle(e);
    if(cs.position!=='fixed'||cs.display==='none')return false;
    if(cs.display.indexOf('flex')<0)return false;            // flex 가 아닌 창은 손대지 않음
    if(cs.flexDirection.indexOf('column')>=0)return false;   // 세로 방향 flex 는 정렬 축이 달라 제외
    var r=e.getBoundingClientRect();
    if(r.width<innerWidth*0.9||r.height<innerHeight*0.9)return false;   // 화면 전체를 덮는 것만
    return !!inner(e);
  }
  function fixInner(e){
    var m=inner(e);if(!m||m.__kfdfMF)return;m.__kfdfMF=1;
    var how=e.__kfdfAlign||'center';
    if(how==='end'){m.style.setProperty('margin-top','auto','important');m.style.setProperty('margin-bottom','0','important')}
    else if(how!=='start'){m.style.setProperty('margin-top','auto','important');m.style.setProperty('margin-bottom','auto','important')}
    if(DVH){var mh=/^\s*(\d+(?:\.\d+)?)vh\s*$/.exec(m.style.maxHeight||'');if(mh)m.style.maxHeight=mh[1]+'dvh'}
  }
  function fix(e){
    if(!isOverlay(e))return;
    if(!e.__kfdfMF){
      e.__kfdfMF=1;
      var a=String(getComputedStyle(e).alignItems||'');   // 종전 정렬(가운데·아래·위)을 기억 — 브라우저마다 값 표기가 달라(flex-start·start 등) 글자 포함 여부로 판정
      e.__kfdfAlign=/end/.test(a)?'end':/start/.test(a)?'start':'center';
      e.style.setProperty('align-items','flex-start','important');
      e.style.setProperty('overflow-y','auto','important');
      e.style.setProperty('overscroll-behavior','contain');
      e.style.setProperty('-webkit-overflow-scrolling','touch');
      try{new MutationObserver(function(){fixInner(e)}).observe(e,{childList:true})}catch(x){}   // 안쪽 판을 다시 그리는 창
    }
    fixInner(e);
  }
  function scan(){var c=document.body?document.body.children:[];for(var i=0;i<c.length;i++){try{fix(c[i])}catch(x){}}}
  function watchChild(n){
    if(!n||n.nodeType!==1||n.tagName!=='DIV'||n.__kfdfMW)return;n.__kfdfMW=1;
    // 미리 만들어 두고 display 만 바꿔 여는 창
    try{new MutationObserver(function(){try{fix(n)}catch(x){}}).observe(n,{attributes:true,attributeFilter:['style','class']})}catch(x){}
  }
  function start(){
    if(!document.body)return;
    var c=document.body.children;for(var i=0;i<c.length;i++)watchChild(c[i]);
    scan();
    try{new MutationObserver(function(muts){for(var i=0;i<muts.length;i++){var a=muts[i].addedNodes;for(var j=0;j<a.length;j++){watchChild(a[j]);try{fix(a[j])}catch(x){}}}}).observe(document.body,{childList:true})}catch(x){}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
  window.KFDF_MODALFIX={scan:scan,fix:fix};
})();
