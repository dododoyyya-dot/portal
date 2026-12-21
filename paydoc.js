// ══════════ 지도자 수당 서류 (completed.html 전용 · 중앙) ══════════
//   「수당 등 수수료 집행 내역서」 = 국민체육진흥기금 보조금 사용 및 정산 기준 [별첨 1] 서식 그대로.
//   근거: 2026 유소년스포츠기반구축 사업 지침 ② 수당 지급 공통 사항(본인 명의 계좌 · 월 합산 125,000원 이상 원천징수 · 집행 내역서 작성),
//         정산 기준 일반수용비 정산 시 첨부서류(내부결재 · 원천징수영수증 · 집행 내역서 · 이력서/자격증).
//   completed.html 의 APPS·USERS·DB·digits·telFmt·periodOf·xlNeed·xlSave·ymd·filtered 를 그대로 씁니다. 읽기만 하고 아무것도 저장하지 않습니다.
//   주민번호는 서식이 요구하는 앞 6자리만 넣습니다(뒷자리는 읽어도 버림).
var PAY_UNIT=50000,PAY_CAP=24;
function payTaxOf(amt){if(!amt||amt<=125000)return 0;var tax=Math.floor(amt*0.4*0.2/10)*10;return tax+Math.floor(tax*0.1/10)*10}
function payTs(t){try{var d=t&&t.toDate?t.toDate():(t?new Date(t):null);if(!d||isNaN(d))return '';var p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes())}catch(e){return ''}}
function payDow(d){var t=new Date(String(d).slice(0,10)+'T00:00:00');return isNaN(t)?'':['일','월','화','수','목','금','토'][t.getDay()]}
function payMsg(t,keep){var m=document.getElementById('cpMsg');if(!m)return;m.textContent=t;if(!keep)setTimeout(function(){if(m.textContent===t)m.textContent=''},15000)}
function xlsPayIns(i){var I=window.__PAY_INS||[];if(!I[i])return;xlsPay(I[i].schools.map(function(a){return a.id}))}
function xlsPayAll(){var list=filtered();if(list.length>30&&!confirm('지금 보이는 '+list.length+'건 전체의 수당 서류를 한 파일로 만듭니다. 계속할까요?'))return;xlsPay(list.map(function(a){return a.id}))}
// ── 서명 사용 동의 확인 (사무국 기록) — privateInfo/{uid}.paySignConsent {date,how,byUid,byName,at} · 본인과 중앙만 읽히는 곳 ──
//   지도자가 「위촉계약서에 한 서명을 수당 집행 내역서에 써도 된다」고 동의한 날짜·방법을 사무국이 적어 둡니다.
//   기록이 있고 등록 서명이 없는 사람만 계약서 서명이 서류에 들어갑니다. 기록이 없으면 종전대로 빈칸.
var PAYC={};
function payToday(){var d=new Date(),p=function(n){return String(n).padStart(2,'0')};return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())}
function payInsUid(t){return ((t&&t.schools&&t.schools[0])||{}).insUid||''}
function payConsentFill(){var I=window.__PAY_INS||[];I.forEach(function(t,i){var uid=payInsUid(t),el=document.getElementById('psc'+i);if(!el)return;if(!uid){el.textContent='';return}
  var show=function(){var c=PAYC[uid];el.innerHTML='<span style="font-weight:700;color:'+(c?'#0f766e':'#8a919d')+'">'+(c?'서명 동의 '+esc(c.date)+' '+esc(c.how):'서명 동의 기록 없음')+'</span> <a href="#" onclick="payConsentOpen('+i+');return false" style="color:#153A77;font-weight:800;white-space:nowrap">'+(c?'고치기':'적기')+'</a>'+payFixLine(i,uid)};
  if(uid in PAYC){show();return}
  el.textContent='…';DB.collection('privateInfo').doc(uid).get().then(function(d){var pv=d.exists?(d.data()||{}):{};PAYC[uid]=pv.paySignConsent||null;PAYF[uid]=pv.payFix||null;show();payFixAuto(t,uid,pv).then(function(ch){if(ch)show()}).catch(function(){})}).catch(function(){el.textContent=''})})}
function payConsentOpen(i){var t=(window.__PAY_INS||[])[i];if(!t)return;var uid=payInsUid(t);
  if(!(typeof MY!=='undefined'&&MY&&isAdminDoc(MY))){alert('중앙 사무국(중앙 관리자)만 적을 수 있습니다.');return}
  if(!uid){alert('회원에 연결되지 않은 지도자라 적을 수 없습니다.');return}
  var c=PAYC[uid]||{},old=document.getElementById('pscModal');if(old)old.remove();
  var hows=['전화','문자','카카오톡','대면','서면'],inp='width:100%;padding:9px 12px;border:1.5px solid #d8dde6;border-radius:9px;margin:4px 0 10px;font-family:inherit;font-size:13.5px',btn='border:none;border-radius:10px;padding:9px 14px;font-weight:800;cursor:pointer;font-family:inherit';
  var d=document.createElement('div');d.id='pscModal';d.style.cssText='position:fixed;inset:0;background:rgba(17,17,20,.55);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML='<div style="background:#fff;border-radius:16px;max-width:470px;width:100%;padding:20px;font-size:13.5px"><b style="font-size:16px">서명 사용 동의 확인 — '+esc(t.name||'')+'</b>'
    +'<div style="color:#4b5563;line-height:1.7;margin:8px 0 12px">지도자가 「위촉계약서에 한 서명을 수당 집행 내역서에 써도 된다」고 동의한 날짜와 방법을 적습니다. 적어 두면 <b>등록 서명이 없는 분</b>은 수당 서류에 계약서 서명이 들어가고 동의 날짜가 함께 찍힙니다. <b style="color:#C41E2F">본인이 실제로 동의한 경우에만</b> 적어 주세요.</div>'
    +'<label style="font-weight:800;font-size:12px">동의받은 날</label><input type="date" id="pscDate" value="'+esc(c.date||payToday())+'" style="'+inp+'">'
    +'<label style="font-weight:800;font-size:12px">방법</label><select id="pscHow" style="'+inp+'">'+hows.map(function(h){return '<option'+((c.how||'전화')===h?' selected':'')+'>'+h+'</option>'}).join('')+'</select>'
    +(c.date?'<div style="font-size:11.5px;color:#6b7280;margin-bottom:8px">지금 기록: '+esc(c.date)+' '+esc(c.how||'')+(c.byName?' · 적은 사람 '+esc(c.byName):'')+'</div>':'')
    +'<div style="display:flex;gap:8px;align-items:center"><button type="button" style="'+btn+';background:#fdf1f1;color:#8c1622'+(c.date?'':';display:none')+'" onclick="payConsentSave('+i+',true)">기록 지우기</button><span style="flex:1"></span>'
    +'<button type="button" style="'+btn+';background:#eceff4" onclick="document.getElementById(\'pscModal\').remove()">취소</button><button type="button" id="pscSave" style="'+btn+';background:#153A77;color:#fff" onclick="payConsentSave('+i+',false)">저장</button></div><div id="pscMsg" style="font-size:12px;color:#C41E2F;margin-top:8px"></div></div>';
  document.body.appendChild(d)}
async function payConsentSave(i,del){var t=(window.__PAY_INS||[])[i];if(!t)return;var uid=payInsUid(t);if(!uid||!(typeof MY!=='undefined'&&MY&&isAdminDoc(MY)))return;
  var msg=document.getElementById('pscMsg'),ref=DB.collection('privateInfo').doc(uid);
  try{
    if(del){await ref.set({paySignConsent:firebase.firestore.FieldValue.delete()},{merge:true});PAYC[uid]=null}
    else{var date=(document.getElementById('pscDate')||{}).value||'',how=(document.getElementById('pscHow')||{}).value||'';
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){if(msg)msg.textContent='동의받은 날을 골라 주세요.';return}
      if(date>payToday()){if(msg)msg.textContent='오늘보다 뒤 날짜는 적을 수 없습니다.';return}
      var rec={date:date,how:how,byUid:(typeof ME!=='undefined'&&ME&&ME.uid)||'',byName:MY.name||'',at:firebase.firestore.FieldValue.serverTimestamp()};
      await ref.set({paySignConsent:rec},{merge:true});PAYC[uid]={date:date,how:how,byName:rec.byName}}
    var m=document.getElementById('pscModal');if(m)m.remove();payConsentFill();
  }catch(e){if(msg)msg.textContent='저장하지 못했습니다: '+(e.code||e.message||e)}}
// ── [2026-12-11] 수당 이체 전 보완 요청 — privateInfo/{uid}.payFix {items[],at,byUid,byName,done,doneAt,seenAt} ──
//   사무국이 「이체 전에 할 것」을 지도자별로 적어 보내면, 그 지도자가 마이페이지를 열 때 안내창(payDocsNotice)에 뜹니다. 본인이 보면 seenAt 이 찍힙니다.
//   보낼 때 지금 자료로 다시 채워 볼 수 있습니다(담당교사 확인 수·등록 서명·주민등록번호·계좌·자격). 카카오톡으로 보낼 문구도 복사할 수 있습니다.
var PAYF={};
function payFixMD(t){try{var d=t&&t.toDate?t.toDate():(t?new Date(t):null);if(!d||isNaN(d))return '';return (d.getMonth()+1)+'/'+d.getDate()}catch(e){return ''}}
function payFixLine(i,uid){var f=PAYF[uid],a=function(t){return ' <a href="#" onclick="payFixOpen('+i+');return false" style="color:#153A77;font-weight:800;white-space:nowrap">'+t+'</a>'};
  if(!f||!(f.items||[]).length)return '<div>'+a('📨 보완 요청')+'</div>';
  if(f.done)return '<div><span style="font-weight:700;color:#0f766e">보완 완료 '+esc(payFixMD(f.doneAt))+(f.auto?' (자동 확인)':'')+'</span>'+a('다시 요청')+'</div>';
  return '<div><span style="font-weight:800;color:#C41E2F">보완 요청 '+esc(payFixMD(f.at))+' · '+f.items.length+'가지'+((PAYFL[uid]!=null&&PAYFL[uid]<f.items.length)?' 중 '+PAYFL[uid]+'가지 남음':'')+'</span> <span style="color:'+(f.seenAt?'#0f766e':'#8a919d')+'">'+(f.seenAt?'본인 확인 '+esc(payFixMD(f.seenAt)):'아직 안 봄')+'</span>'+a('고치기')+'</div>'}
function payFixText(name,items){return (name||'')+' 선생님, 안녕하세요. 대한민국플라잉디스크연맹 사무국입니다.\n강습 수당 이체 전에 아래 사항을 보완해 주세요.\n'+items.map(function(x){return '· '+x}).join('\n')+'\n연맹 홈페이지(대한민국플라잉디스크연맹.com) 로그인 → 마이페이지를 열면 안내창이 뜹니다. 보완이 끝나면 바로 이체해 드리겠습니다.'}
// ── [2026-12-21] 보완 요청 자동 정리 — 보낸 항목 중 자동 문구(담당교사 확인·등록 서명·주민등록번호·계좌·통장 사본·자격)를 지금 자료로 다시 확인합니다.
//   전부 해결됐으면 [보완 완료로 표시]를 누르지 않아도 완료로 적습니다(payFix.auto=true). 사무국이 직접 쓴 다른 문구가 하나라도 있으면 그대로 둡니다.
//   마이페이지(mypage.html payFixCheck)도 같은 기준으로 본인이 열 때 정리합니다 — 문구 기준을 바꾸면 두 곳을 함께 고칩니다.
var PAYFL={};
async function payFixAuto(t,uid,pv){var f=pv&&pv.payFix;if(!f||f.done||!(f.items||[]).length)return false;
  var u=USERS[uid]||{},lic=null,docOk=!!(u.natCertDoc||(u.qualDocs||[]).length||u.certDoc===true);
  var lics=async function(){if(lic)return lic;try{var q=await DB.collection('licenses').where('uid','==',uid).get();lic=q.docs.map(function(d){return d.data()||{}}).filter(function(l){return l.status!=='이관'&&l.status!=='승급'})}catch(e){lic=[]}return lic};
  var left=0;
  for(var k=0;k<f.items.length;k++){var x=String(f.items[k]||'').trim(),r=null;
    if(/^담당\s*교사\s*확인/.test(x)){var S=(t.schools||[]).filter(function(a){return a.school&&x.indexOf(a.school)>=0&&(!a.type||x.indexOf(a.type)>=0)});if(!S.length)S=(t.schools||[]).filter(function(a){return a.school&&x.indexOf(a.school)>=0});if(!S.length)S=t.schools||[];r=!!S.length&&S.every(function(a){return a.n>0&&a.conf>=a.n})}
    else if(/^(등록\s*)?서명\s*(이\s*)?(없|미등록)/.test(x))r=!!(u.signatureImg||pv.paySignConsent);
    else if(/^주민등록번호/.test(x))r=digits(pv.rrn).length===13;
    else if(/^통장\s*사본/.test(x))r=!!pv.bankbookDoc;
    else if(/^(수당\s*지급\s*)?계좌/.test(x))r=!!(u.bank&&u.accountNum);
    else if(/^자격\s*대장에\s*심판\s*자격만|^지도자\s*자격/.test(x))r=docOk||(await lics()).some(function(l){return /지도/.test(String(l.type||''))});
    else if(/^자격\s*(서류|증|증\s*사본)?\s*(이\s*)?(없|미등록)/.test(x))r=docOk||(await lics()).some(function(l){return /지도/.test(String(l.type||''))});   // 심판 자격만 연결된 경우는 해결로 보지 않음
    if(r!==true)left++}
  PAYFL[uid]=left;if(left>0)return left<f.items.length;
  if(!(typeof MY!=='undefined'&&MY&&isAdminDoc(MY)))return false;
  await DB.collection('privateInfo').doc(uid).set({payFix:{done:true,doneAt:firebase.firestore.FieldValue.serverTimestamp(),doneBy:'자동 확인(사무국 화면)',auto:true}},{merge:true});
  PAYF[uid]=Object.assign({},f,{done:true,doneAt:new Date(),auto:true});return true}
async function payFixSuggest(t,uid){var u=USERS[uid]||{},out=[];
  (t.schools||[]).forEach(function(a){if(a.n&&a.conf<a.n)out.push('담당교사 확인 '+a.conf+'/'+a.n+'회 ('+a.school+' '+a.type+')')});
  var pv={};try{var pd=await DB.collection('privateInfo').doc(uid).get();pv=pd.exists?(pd.data()||{}):{}}catch(e){}
  if(!u.signatureImg&&!pv.paySignConsent)out.push('등록 서명 없음');
  if(digits(pv.rrn).length!==13)out.push('주민등록번호 없음');
  if(!(u.bank&&u.accountNum))out.push('수당 지급 계좌 없음');
  if(!(u.natCertDoc||(u.qualDocs||[]).length||u.certDoc===true)){var L=[];try{var q=await DB.collection('licenses').where('uid','==',uid).get();L=q.docs.map(function(d){return d.data()||{}}).filter(function(l){return l.status!=='이관'&&l.status!=='승급'})}catch(e){}
    if(!L.length)out.push('자격 서류 없음');else if(!L.some(function(l){return /지도/.test(String(l.type||''))}))out.push('자격 대장에 심판 자격만 있음 (지도자 자격 서류 필요)')}
  return out}
function payFixOpen(i){var t=(window.__PAY_INS||[])[i];if(!t)return;var uid=payInsUid(t);
  if(!(typeof MY!=='undefined'&&MY&&isAdminDoc(MY))){alert('중앙 사무국(중앙 관리자)만 보낼 수 있습니다.');return}
  if(!uid){alert('회원에 연결되지 않은 지도자라 보낼 수 없습니다.');return}
  var f=PAYF[uid]||{},pend=!!((f.items||[]).length&&!f.done),old=document.getElementById('pfxModal');if(old)old.remove();
  var btn='border:none;border-radius:10px;padding:9px 13px;font-weight:800;cursor:pointer;font-family:inherit;font-size:13px';
  var d=document.createElement('div');d.id='pfxModal';d.style.cssText='position:fixed;inset:0;background:rgba(17,17,20,.55);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML='<div style="background:#fff;border-radius:16px;max-width:520px;width:100%;padding:20px;font-size:13.5px;max-height:92vh;overflow:auto"><b style="font-size:16px">수당 이체 전 보완 요청 — '+esc(t.name||'')+'</b>'
    +'<div style="color:#4b5563;line-height:1.7;margin:8px 0 10px">아래에 <b>한 줄에 하나씩</b> 적어 보내면, 이 지도자가 마이페이지를 열 때 안내창에 뜹니다. 본인과 중앙 사무국만 볼 수 있습니다.</div>'
    +'<textarea id="pfxItems" rows="6" style="width:100%;padding:10px 12px;border:1.5px solid #d8dde6;border-radius:10px;font-family:inherit;font-size:13.5px;line-height:1.6" placeholder="예) 담당교사 확인 20/24회">'+esc(pend?f.items.join('\n'):'')+'</textarea>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" style="'+btn+';background:#eef3fa;color:#153A77" onclick="payFixRefill('+i+')">지금 자료로 채우기</button><button type="button" style="'+btn+';background:#eef3fa;color:#153A77" onclick="payFixCopy('+i+')">카카오톡용 문구 복사</button></div>'
    +(pend?'<div style="font-size:11.5px;color:#6b7280;margin-top:8px">보낸 날 '+esc(payFixMD(f.at))+(f.byName?' · 보낸 사람 '+esc(f.byName):'')+' · '+(f.seenAt?'본인 확인 '+esc(payFixMD(f.seenAt)):'본인이 아직 안 봄')+'</div>':'')
    +'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px"><button type="button" style="'+btn+';background:#e8f5f1;color:#0f766e'+(pend?'':';display:none')+'" onclick="payFixSave('+i+',\'done\')">보완 완료로 표시</button><button type="button" style="'+btn+';background:#fdf1f1;color:#8c1622'+((f.items||[]).length?'':';display:none')+'" onclick="payFixSave('+i+',\'del\')">지우기</button><span style="flex:1"></span>'
    +'<button type="button" style="'+btn+';background:#eceff4" onclick="document.getElementById(\'pfxModal\').remove()">취소</button><button type="button" style="'+btn+';background:#153A77;color:#fff" onclick="payFixSave('+i+',\'send\')">마이페이지에 보내기</button></div><div id="pfxMsg" style="font-size:12px;color:#C41E2F;margin-top:8px"></div></div>';
  document.body.appendChild(d);if(!pend)payFixRefill(i)}
function payFixItems(){return String((document.getElementById('pfxItems')||{}).value||'').split('\n').map(function(s){return s.replace(/^[\s·\-•*]+/,'').trim()}).filter(Boolean).slice(0,12)}
async function payFixRefill(i){var t=(window.__PAY_INS||[])[i];if(!t)return;var uid=payInsUid(t),ta=document.getElementById('pfxItems'),msg=document.getElementById('pfxMsg');if(!ta||!uid)return;
  if(msg){msg.style.color='#6b7280';msg.textContent='지금 자료를 확인하는 중…'}
  try{var s=await payFixSuggest(t,uid);ta.value=s.join('\n');if(msg)msg.textContent=s.length?'지금 자료 기준 '+s.length+'가지입니다. 고쳐서 보내도 됩니다.':'지금 자료로는 보완할 것이 없습니다.'}catch(e){if(msg){msg.style.color='#C41E2F';msg.textContent='확인하지 못했습니다: '+(e.code||e.message||e)}}}
async function payFixCopy(i){var t=(window.__PAY_INS||[])[i];if(!t)return;var items=payFixItems(),msg=document.getElementById('pfxMsg');if(!items.length){if(msg){msg.style.color='#C41E2F';msg.textContent='보완할 것을 한 줄 이상 적어 주세요.'}return}
  var tx=payFixText(t.name,items);try{await navigator.clipboard.writeText(tx);if(msg){msg.style.color='#0f766e';msg.textContent='문구를 복사했습니다. 카카오톡에 붙여 넣으세요.'}}catch(e){prompt('아래 문구를 복사하세요',tx)}}
async function payFixSave(i,mode){var t=(window.__PAY_INS||[])[i];if(!t)return;var uid=payInsUid(t);if(!uid||!(typeof MY!=='undefined'&&MY&&isAdminDoc(MY)))return;
  var msg=document.getElementById('pfxMsg'),ref=DB.collection('privateInfo').doc(uid),ts=firebase.firestore.FieldValue.serverTimestamp(),who={byUid:(typeof ME!=='undefined'&&ME&&ME.uid)||'',byName:MY.name||''};
  try{
    if(mode==='del'){if(!confirm('이 보완 요청을 지울까요? 지도자 안내창에서도 사라집니다.'))return;await ref.set({payFix:firebase.firestore.FieldValue.delete()},{merge:true});PAYF[uid]=null}
    else if(mode==='done'){await ref.set({payFix:{done:true,doneAt:ts,doneBy:who.byName,auto:false}},{merge:true});PAYF[uid]=Object.assign({},PAYF[uid]||{},{done:true,doneAt:new Date(),auto:false})}
    else{var items=payFixItems();if(!items.length){if(msg){msg.style.color='#C41E2F';msg.textContent='보완할 것을 한 줄 이상 적어 주세요.'}return}
      var rec={items:items,at:ts,byUid:who.byUid,byName:who.byName,done:false,name:t.name||''};
      await ref.set({payFix:rec},{mergeFields:['payFix']});PAYF[uid]={items:items,at:new Date(),byName:who.byName,done:false};delete PAYFL[uid]}
    var m=document.getElementById('pfxModal');if(m)m.remove();payConsentFill();
  }catch(e){if(msg){msg.style.color='#C41E2F';msg.textContent='저장하지 못했습니다: '+(e.code||e.message||e)}}}
// ── 운영일지 보고서(홈페이지 양식 · logbook.js) — 수당 서류와 함께 엽니다. 창은 클릭 직후에 열어야 팝업 차단에 걸리지 않습니다 ──
var PAY_LOG_MAX=2;   // 한 번에 여는 운영일지 창 수(브라우저 팝업 제한)
function payLogOpen(){try{var w=window.open('','_blank');if(!w)return null;
  w.document.write('<!doctype html><meta charset="utf-8"><title>운영일지 준비 중…</title><body style="margin:0;font-family:Pretendard,\'Malgun Gothic\',sans-serif;display:flex;align-items:center;justify-content:center;height:90vh;color:#555;font-size:15px">운영일지를 만드는 중입니다… (수당 서류 엑셀이 먼저 내려받아집니다)</body>');return w}catch(e){return null}}
async function payLogRender(w,a,p){
  if(!w||!window.KFDF_LOGBOOK)return false;
  try{var u=p.u||{},ag=(p.contracts||{})[a.id]||{},ins={name:p.name||a.instructor||'',sign:'',signSrc:''};
    if(ag.sign){ins.sign=ag.sign;ins.signSrc='contract'}else if(u.signatureImg){ins.sign=u.signatureImg;ins.signSrc='profile'}
    var deleted=[];try{var ds=await DB.collection('sessionLogArchive').where('appId','==',a.id).get();deleted=ds.docs.map(function(d){return Object.assign({_id:d.id},d.data())}).filter(function(x){return !x.restoredAt})}catch(e){}
    KFDF_LOGBOOK.render(w,{app:a.s||{},appId:a.id,logs:(a._logsFull||[]).slice(),deleted:deleted,instructor:ins,printedBy:(typeof MY!=='undefined'&&MY&&MY.name)||'',printedRole:'사무국'});return true
  }catch(e){try{KFDF_LOGBOOK.fail(w,e)}catch(_){}return false}}
async function paySigLoad(src){var sr=await fetch(src),sb=await sr.blob(),bm=await createImageBitmap(sb);
  var b64=await new Promise(function(ok,no){var fr=new FileReader();fr.onload=function(){ok(fr.result)};fr.onerror=no;fr.readAsDataURL(sb)});
  return {b64:b64,w:bm.width,h:bm.height,ext:/jpe?g/.test(sb.type)?'jpeg':'png'}}
async function xlsPay(ids){
  // 중앙 사무국(중앙 관리자) 전용 — 계좌·주민번호 앞자리가 들어가므로 화면 권한과 별개로 한 번 더 확인합니다(주민번호는 보안 규칙에서도 중앙·본인만 읽힘).
  if(!(typeof MY!=='undefined'&&MY&&typeof isAdminDoc==='function'&&isAdminDoc(MY))){alert('수당 서류는 중앙 사무국(중앙 관리자)만 만들 수 있습니다.');return}
  if(!xlNeed())return;
  var list=APPS.filter(function(a){return ids.indexOf(a.id)>=0});
  if(!list.length){alert('수당 서류를 만들 학교가 없습니다.');return}
  var LOGW={},logNote='';
  if(window.KFDF_LOGBOOK){if(list.length<=PAY_LOG_MAX){list.forEach(function(a){LOGW[a.id]=payLogOpen()});var blocked=list.filter(function(a){return !LOGW[a.id]}).length;
      logNote=blocked?' · 운영일지 창 '+blocked+'개가 팝업 차단으로 열리지 않았습니다(주소창의 팝업 차단을 풀거나 학교 줄 [일지]에서 여세요)':' · 운영일지 창 '+list.length+'개를 열었습니다 — 인쇄 창에서 「PDF로 저장」'}
    else logNote=' · 운영일지는 학교 줄의 [수당]을 누르면 함께 열립니다'}
  payMsg('수당 서류를 만드는 중… (일지 · 계좌 정보를 읽고 있습니다)',true);
  try{
    // 1) 지도자별로 묶기
    var G={};list.forEach(function(a){var k=a.insUid||('name:'+a.instructor);(G[k]=G[k]||{uid:a.insUid||'',name:a.instructor||'',apps:[]}).apps.push(a)});
    var P=Object.keys(G).map(function(k){return G[k]}).sort(function(x,y){return String(x.name).localeCompare(String(y.name),'ko')});
    for(var pi=0;pi<P.length;pi++){var p=P[pi],u=USERS[p.uid]||{};
      p.name=u.name||p.name;p.phone=u.phone||'';p.bank=u.bank||'';p.acct=u.accountNum||'';p.holder=u.accountHolder||'';p.contracts=u.contracts||{};
      var id6='';
      try{if(p.uid){var pd=await DB.collection('privateInfo').doc(p.uid).get();if(pd.exists){id6=digits((pd.data()||{}).rrn).slice(0,6);p.bankbook=(pd.data()||{}).bankbookDoc||'';p.consent=(pd.data()||{}).paySignConsent||null;PAYC[p.uid]=p.consent}}}catch(e){}
      if(id6.length<6&&u.birth){var b=digits(u.birth);id6=b.length>=8?b.slice(2,8):b.slice(0,6)}
      p.id6=id6.length===6?id6:'';
      // 이력·자격 — 홈페이지에 등록된 것만(자격 대장은 회원에 연결된 것, 이관·승급된 옛 번호 제외). 없으면 없는 대로 둡니다.
      p.u=u;p.lics=[];p.career=[];
      try{if(p.uid){var lq=await DB.collection('licenses').where('uid','==',p.uid).get();p.lics=lq.docs.map(function(d){return Object.assign({no:d.id},d.data()||{})}).filter(function(l){return l.status!=='이관'&&l.status!=='승급'})
        .sort(function(x,y){return String(x.type||'').localeCompare(String(y.type||''),'ko')||String(x.grade||'').localeCompare(String(y.grade||''),'ko')})}}catch(e){}
      try{if(p.uid){var cq=await DB.collection('staffCareer').where('uid','==',p.uid).limit(500).get();p.career=cq.docs.map(function(d){return d.data()||{}}).sort(function(x,y){return String(y.date||'').localeCompare(String(x.date||''))})}}catch(e){}
      var qz=u.quals||{};p.selfQual=[qz.leader?'지도자 '+qz.leader:'',qz.referee?'심판 '+qz.referee:'',qz.youth?'유소년스포츠지도사':''].filter(Boolean);
      p.qualDocs=(u.qualDocs||[]).filter(function(x){return /^https?:/.test(String(x))});
      // 서명 — 본인이 마이페이지에 등록한 서명만 씁니다(등록 화면 안내: 「수당 신청서·계약서에 자동으로 들어갑니다」). 위촉계약서 서명 등 다른 문서의 서명은 옮겨 쓰지 않습니다. 없으면 빈칸.
      //   [동의 확인] 등록 서명이 없는 사람은, 본인 동의를 사무국이 적어 둔 경우(paySignConsent)에만 이번 강습 위촉계약서의 서명을 씁니다.
      p.sig=null;p.sigSrc='';
      if(u.signatureImg){try{p.sig=await paySigLoad(u.signatureImg);p.sigSrc='profile'}catch(e){p.sig=null}}
      if(!p.sig&&p.consent){var cs='';p.apps.some(function(a){var c=p.contracts[a.id]||{};if(c.sign){cs=c.sign;return true}return false});
        if(cs){try{p.sig=await paySigLoad(cs);p.sigSrc='contract'}catch(e){p.sig=null}}}
      p.apps.sort(function(x,y){return String(x.school).localeCompare(String(y.school),'ko')||String(x.type).localeCompare(String(y.type),'ko')});
      for(var ai=0;ai<p.apps.length;ai++){var a=p.apps[ai];
        var q=await DB.collection('sessionLogs').where('appId','==',a.id).get();
        a._logsFull=q.docs.map(function(d){return Object.assign({_id:d.id},d.data()||{})});
        a._logs=q.docs.map(function(d){return d.data()||{}}).filter(function(l){return /^\d{4}-\d{2}-\d{2}/.test(String(l.date||''))})
          .sort(function(x,y){return (+x.session||0)-(+y.session||0)||String(x.date).localeCompare(String(y.date))});
        a._pay=Math.min(a.done,PAY_CAP);a._amt=a._pay*PAY_UNIT;
        var c=p.contracts[a.id]||{};a._contract=c.sign?'서명 완료':(c.agreedAt?'동의(서명 없음)':'없음')}
      p.sess=p.apps.reduce(function(n,a){return n+a._pay},0);p.amt=p.sess*PAY_UNIT;p.tax=payTaxOf(p.amt)}
    // 2) 엑셀
    var wb=new ExcelJS.Workbook();wb.creator='대한민국플라잉디스크연맹';
    var F='맑은 고딕',thin={style:'thin',color:{argb:'FF000000'}},bAll={top:thin,left:thin,bottom:thin,right:thin},NUM='#,##0';
    var cellSet=function(c,v,o){o=o||{};c.value=v;c.font={name:F,size:o.size||10,bold:!!o.bold,color:o.color?{argb:o.color}:undefined};
      c.alignment={horizontal:o.h||'center',vertical:'middle',wrapText:true};if(o.border!==false)c.border=bAll;if(o.fill)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}};if(o.fmt)c.numFmt=o.fmt};
    var today=(function(){var d=new Date();return d.getFullYear()+'. '+(d.getMonth()+1)+'. '+d.getDate()+'.'})();
    var totalSess=P.reduce(function(n,p){return n+p.sess},0);
    var subject=P.length===1?(P[0].apps.map(function(a){return a.school+' '+a.type+' '+a._pay+'회'}).join(' · ')+' 지도자 수당')
      :('학교 강습·방과후 지도자 수당 '+P.length+'명 · '+list.length+'건 · '+totalSess+'회');
    // ── ① 수당 등 수수료 집행 내역서 [별첨 1] ──
    var ws=wb.addWorksheet('수당 집행 내역서',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:0.5,right:0.5,top:0.6,bottom:0.6,header:0.2,footer:0.2}}});
    ws.columns=[6,12,14,17,36,15,15,15,16].map(function(w){return {width:w}});
    ws.mergeCells('A1:I1');cellSet(ws.getCell('A1'),'수당 등 수수료 집행 내역서',{size:16,bold:true,border:false});ws.getRow(1).height=34;
    ws.mergeCells('A2:I2');cellSet(ws.getCell('A2'),'사업명: 2026 유소년 스포츠 기반구축사업 (유형3·5 학교 강습·방과후 지도자 수당 · 1회 '+PAY_UNIT.toLocaleString()+'원)',{h:'left',border:false});
    ws.mergeCells('A3:I3');cellSet(ws.getCell('A3'),'집행 내용: '+subject,{h:'left',border:false});
    ws.mergeCells('A4:I4');cellSet(ws.getCell('A4'),'지급일: 2026.      .      .                                작성일: '+today,{h:'left',border:false});
    ['A','B','C','D','E','I'].forEach(function(col){ws.mergeCells(col+'5:'+col+'6')});ws.mergeCells('F5:H5');
    [['A5','순번'],['B5','이름'],['C5','주민번호\n(앞6자리)'],['D5','전화번호'],['E5','통장계좌'],['F5','수당 등 지급액'],['I5','서명'],['F6','지급액\n(A)'],['G6','원천징수액\n(B)'],['H6','차인지급액\n(A-B)']]
      .forEach(function(h){cellSet(ws.getCell(h[0]),h[1],{bold:true,fill:'FFEDEDED'})});
    ['A6','B6','C6','D6','E6','G5','H5','I6'].forEach(function(k){ws.getCell(k).border=bAll});
    ws.getRow(5).height=22;ws.getRow(6).height=30;
    var r0=7;
    P.forEach(function(p,i){var r=r0+i,row=ws.getRow(r);row.height=30;
      cellSet(row.getCell(1),i+1);cellSet(row.getCell(2),p.name);cellSet(row.getCell(3),p.id6);cellSet(row.getCell(4),telFmt(p.phone));
      cellSet(row.getCell(5),p.bank?(p.bank+' '+p.acct+(p.holder&&p.holder!==p.name?' (예금주 '+p.holder+')':'')):'',{h:'left'});
      cellSet(row.getCell(6),p.amt,{fmt:NUM,h:'right'});cellSet(row.getCell(7),p.tax,{fmt:NUM,h:'right'});
      cellSet(row.getCell(8),{formula:'F'+r+'-G'+r,result:p.amt-p.tax},{fmt:NUM,h:'right'});cellSet(row.getCell(9),'');
      if(p.sig){row.height=38;var bw=108,bh=42,k=Math.min(bw/p.sig.w,bh/p.sig.h),iw=Math.max(8,Math.round(p.sig.w*k)),ih=Math.max(8,Math.round(p.sig.h*k));
        ws.addImage(wb.addImage({base64:p.sig.b64,extension:p.sig.ext}),{tl:{col:8+Math.max(0,(117-iw)/2)/117,row:(r-1)+Math.max(0.04,(50-ih)/2/50)},ext:{width:iw,height:ih}})}});
    var rT=r0+P.length,rowT=ws.getRow(rT),rL=rT-1;rowT.height=26;ws.mergeCells('A'+rT+':E'+rT);cellSet(rowT.getCell(1),'합  계',{bold:true,fill:'FFEDEDED'});
    var sumA=P.reduce(function(n,p){return n+p.amt},0),sumB=P.reduce(function(n,p){return n+p.tax},0);
    cellSet(rowT.getCell(6),{formula:'SUM(F'+r0+':F'+rL+')',result:sumA},{fmt:NUM,h:'right',bold:true});cellSet(rowT.getCell(7),{formula:'SUM(G'+r0+':G'+rL+')',result:sumB},{fmt:NUM,h:'right',bold:true});
    cellSet(rowT.getCell(8),{formula:'SUM(H'+r0+':H'+rL+')',result:sumA-sumB},{fmt:NUM,h:'right',bold:true});cellSet(rowT.getCell(9),'');
    ['※ 예탁계좌에서 보조금 계좌로 통합 이체 후 다수의 대상자에게 지출된 건인 경우 계좌이체 확인증 필수 첨부',
     '※ 원천징수(기타소득): 필요경비 60% → 소득세 20% + 지방소득세 10% = 지급액의 8.8%. 한 달 합산 지급액 125,000원 이하는 0원(사업 지침 ② 수당 지급 공통 사항)',
     '※ 지급액 = 운영일지 회차(같은 회차 중복 제외, 프로그램당 '+PAY_CAP+'회까지) × '+PAY_UNIT.toLocaleString()+'원 — 산출은 「산출 내역」 시트, 회차별 수업일은 「강습 실시 내역」 시트',
     '※ 서명 칸의 서명은 지도자 본인이 홈페이지(마이페이지)에 등록한 서명입니다. 등록 서명이 없는 사람은, 본인 동의를 사무국이 확인해 적어 둔 경우에만 위촉계약서 서명을 넣습니다(동의일·방법은 「붙임 서류 점검」 시트). 그 밖에는 빈칸이니 직접 서명을 받으세요.']
      .forEach(function(t,i){var r=rT+1+i;ws.mergeCells('A'+r+':I'+r);cellSet(ws.getCell('A'+r),t,{h:'left',size:9,border:false,color:'FF444444'})});
    // ── ② 산출 내역 ──
    var w2=wb.addWorksheet('산출 내역',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
    var H2=[['순번',6],['지도자',11],['시도',8],['학교',20],['유형',12],['기간',17],['요일·시간',16],['일지 회차',9],['지급 회차',9],['단가',10],['금액',13],['담당교사 확인',12],['위촉계약서',13],['비고',22]];
    w2.columns=H2.map(function(h){return {width:h[1]}});w2.mergeCells('A1:N1');cellSet(w2.getCell('A1'),'지도자 수당 산출 내역 — '+subject,{size:13,bold:true,border:false});w2.getRow(1).height=28;
    H2.forEach(function(h,i){cellSet(w2.getRow(2).getCell(i+1),h[0],{bold:true,fill:'FFEDEDED'})});w2.getRow(2).height=26;
    var r2=3,n2=0;P.forEach(function(p){p.apps.forEach(function(a){n2++;var row=w2.getRow(r2);
      var note=[a.selfTeach?'본인 지도(담당교사가 직접 지도)':'',a.done>PAY_CAP?'일지 '+a.done+'회 중 '+PAY_CAP+'회만 지급':'',a.conf<a.n?'담당교사 확인 '+(a.n-a.conf)+'회 없음':''].filter(Boolean).join(' · ');
      [n2,p.name,a.sido,a.school,a.type,periodOf(a),(a.dows.length?a.dows.join('·'):'')+(a.ctime?' '+a.ctime:''),a.done,a._pay,PAY_UNIT,{formula:'I'+r2+'*J'+r2,result:a._amt},a.conf+' / '+a.n,a._contract,note]
        .forEach(function(v,i){cellSet(row.getCell(i+1),v,{h:(i===3||i===13)?'left':(i>=9&&i<=10?'right':'center'),fmt:(i>=9&&i<=10)?NUM:undefined})});r2++})});
    w2.mergeCells('A'+r2+':H'+r2);cellSet(w2.getCell('A'+r2),'합  계',{bold:true,fill:'FFEDEDED'});cellSet(w2.getCell('I'+r2),{formula:'SUM(I3:I'+(r2-1)+')',result:totalSess},{bold:true});cellSet(w2.getCell('J'+r2),'');
    cellSet(w2.getCell('K'+r2),{formula:'SUM(K3:K'+(r2-1)+')',result:sumA},{bold:true,fmt:NUM,h:'right'});['L','M','N'].forEach(function(c){cellSet(w2.getCell(c+r2),'')});
    // ── ③ 강습 실시 내역 (운영일지) ──
    var w3=wb.addWorksheet('강습 실시 내역',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0},views:[{state:'frozen',ySplit:2}]});
    var H3=[['지도자',10],['학교',18],['유형',12],['회차',6],['수업일',12],['요일',6],['교시',12],['참여 인원',9],['수업 내용',46],['담당교사 확인',13],['확인 일시',17],['비고',14]];
    w3.columns=H3.map(function(h){return {width:h[1]}});w3.mergeCells('A1:L1');cellSet(w3.getCell('A1'),'강습 실시 내역 — 홈페이지 운영일지 ('+today+' 기준)',{size:13,bold:true,border:false});w3.getRow(1).height=28;
    H3.forEach(function(h,i){cellSet(w3.getRow(2).getCell(i+1),h[0],{bold:true,fill:'FFEDEDED'})});w3.getRow(2).height=24;
    var r3=3;P.forEach(function(p){p.apps.forEach(function(a){a._logs.forEach(function(l){var tc=l.teacherConfirm||null,row=w3.getRow(r3++);
      [p.name,a.school,a.type,+l.session||'',String(l.date).slice(0,10),payDow(l.date),l.classTime||'',+l.count||'',String(l.content||'').replace(/\s+/g,' ').slice(0,120),tc?(tc.name||tc.byName||'확인'):'미확인',tc?payTs(tc.at):'',tc&&tc.via==='self'?'본인 서명':'']
        .forEach(function(v,i){cellSet(row.getCell(i+1),v,{h:i===8?'left':'center',size:9,color:(i===9&&!tc)?'FFC41E2F':undefined})})})})});
    w3.pageSetup.printTitlesRow='2:2';
    // ── ④ 붙임 서류 점검 ──
    var w4=wb.addWorksheet('붙임 서류 점검',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
    w4.columns=[5,34,44,40,10].map(function(w){return {width:w}});w4.mergeCells('A1:E1');cellSet(w4.getCell('A1'),'수당 이체 붙임 서류 점검 — '+subject,{size:13,bold:true,border:false});w4.getRow(1).height=28;
    ['번호','붙일 서류','근거','지금 상태 (홈페이지 기준)','확인'].forEach(function(h,i){cellSet(w4.getRow(2).getCell(i+1),h,{bold:true,fill:'FFEDEDED'})});
    var st=function(fn){return P.map(function(p){return p.name+': '+fn(p)}).join('\n')};
    var CK=[['내부결재문서 (수당 지급 결재)','정산 기준 운영비 공통 제출서류 1','직접 작성'],
      ['수당 등 수수료 집행 내역서 — 이 파일 첫 시트, 본인 서명','사업 지침 ② · 정산 기준 [별첨 1]',st(function(p){return (p.id6?'':'주민번호 앞자리 없음 · ')+(p.phone?'':'전화 없음 · ')+(p.sigSrc==='profile'?'홈페이지 등록 서명 넣음':p.sigSrc==='contract'?'위촉계약서 서명 넣음 — 본인 동의 '+p.consent.date+' '+(p.consent.how||'')+(p.consent.byName?' (확인 '+p.consent.byName+')':''):'등록 서명 없음 — 직접 서명 받기'+(p.consent?' (동의 기록은 있으나 계약서 서명이 없음)':''))+(p.sigSrc==='profile'&&p.consent?' · 서명 사용 동의 '+p.consent.date+' '+(p.consent.how||''):'')})],
      ['본인 명의 통장 사본','사업 지침 ② 본인 명의 계좌이체 원칙',st(function(p){return !p.bank?'계좌 미등록':(p.holder&&p.holder!==p.name?'예금주가 다름('+p.holder+') — 본인 계좌로':'계좌 등록됨(예금주 '+(p.holder||'미기재')+')')+' · '+(p.bankbook?'통장 사본 등록됨(아래 링크)':'통장 사본 없음 — 마이페이지 「수당 지급 계좌」에서 올리거나 사본 받기')})],
      ['원천징수영수증 또는 원천징수이행상황신고서','정산 기준 일반수용비 정산 시 첨부서류 3',st(function(p){return p.tax?'원천징수 '+p.tax.toLocaleString()+'원 — 지급 다음 달 10일까지 신고·납부':'원천징수 없음(125,000원 이하)'})],
      ['이력서 · 자격증 등 자격 확인 서류','정산 기준 일반수용비 첨부서류 3 · 사업 지침 ③ 강사 자격 요건',st(function(p){var a=[];a.push(p.lics.length?'연맹 자격 '+p.lics.map(function(l){return (l.type||'')+' '+(l.grade||'')}).join(', '):'연맹 자격 대장 없음');
        if(p.selfQual.length)a.push('본인 신고 '+p.selfQual.join(', '));a.push(p.qualDocs.length?'자격증 파일 '+p.qualDocs.length+'장':'자격증 파일 없음');
        a.push(p.u.degree?'학위 '+p.u.degree+(p.u.degreeDoc?(p.u.degreeApproved?'(증빙 확인)':'(증빙 확인 대기)'):'(증빙 없음)'):'학위 미등록');return a.join(' · ')})+'\n→ 「이력·자격」 시트. 없는 것은 본인에게 받아 붙이기'],
      ['강습 실시 확인 — 운영일지(이 파일 「강습 실시 내역」)','사업 지침 ⑦ 강습 실시·출결 현장점검',st(function(p){return p.apps.map(function(a){return a.school+' '+a.type+' 일지 '+a.done+'회 · 담당교사 확인 '+a.conf+'/'+a.n+(a.selfTeach?' · 본인 지도':'')}).join(' / ')})],
      ['강사 위촉계약서','연맹 자체 서류 (지침에 이름은 없음)',st(function(p){return p.apps.map(function(a){return a.school+' '+a.type+' '+a._contract}).join(' / ')})],
      ['계좌이체 확인증 (개인별)','정산 기준 [별첨 1] ※','이체 후 첨부']];
    CK.forEach(function(c,i){var row=w4.getRow(3+i);[i+1,c[0],c[1],c[2],'□'].forEach(function(v,j){cellSet(row.getCell(j+1),v,{h:(j===0||j===4)?'center':'left'})});row.height=Math.max(24,16*String(c[2]).split('\n').length+8)});
    var rB=3+CK.length;P.forEach(function(p){if(!p.bankbook)return;var row=w4.getRow(rB);cellSet(row.getCell(1),'');cellSet(row.getCell(2),'통장 사본 — '+p.name,{h:'left'});cellSet(row.getCell(3),'본인이 홈페이지에 올린 파일(본인·중앙 사무국만 열람)',{h:'left'});
      cellSet(row.getCell(4),{text:'올린 파일 열기',hyperlink:p.bankbook},{h:'left',color:'FF153A77'});cellSet(row.getCell(5),'');rB++});
    var rN=rB+1;w4.mergeCells('A'+rN+':E'+rN);cellSet(w4.getCell('A'+rN),'※ 주관단체(연맹) 소속 임직원에게는 수당을 지급할 수 없습니다(사업 지침 ④ · 정산 기준 일반수용비 부당집행 사례 4). 지급 전에 대상자가 연맹 임직원이 아닌지 확인하세요.',{h:'left',size:9,border:false,color:'FFC41E2F'});
    // ── ⑤ 이력·자격 (홈페이지 회원정보 · 자격 대장 · 활동 이력) ──
    var w5=wb.addWorksheet('이력·자격',{pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:0.5,right:0.5,top:0.6,bottom:0.6,header:0.2,footer:0.2}}});
    w5.columns=[14,20,18,14,14,12].map(function(w){return {width:w}});
    var r5=1,NONE='등록된 내용 없음',td=new Date().toISOString().slice(0,10);
    var lab=function(r,c,t){cellSet(w5.getRow(r).getCell(c),t,{bold:true,fill:'FFEDEDED'})};
    var val=function(r,c1,c2,v,o){if(c2>c1)w5.mergeCells(r,c1,r,c2);cellSet(w5.getRow(r).getCell(c1),v,Object.assign({h:'left'},o||{}));for(var c=c1+1;c<=c2;c++)w5.getRow(r).getCell(c).border=bAll};
    var link=function(text,url){return {text:text,hyperlink:url}};
    P.forEach(function(p,pi){var u=p.u||{};
      if(pi)r5+=2;
      w5.mergeCells(r5,1,r5,6);cellSet(w5.getRow(r5).getCell(1),'지도자 이력 · 자격 확인서',{size:15,bold:true,border:false});w5.getRow(r5).height=30;r5++;
      w5.mergeCells(r5,1,r5,6);cellSet(w5.getRow(r5).getCell(1),'홈페이지 회원정보 · 자격 대장 · 활동 이력 ('+today+' 기준) — 빈 곳은 등록된 자료가 없는 것입니다',{h:'right',size:9,border:false,color:'FF555555'});r5++;
      lab(r5,1,'성명');val(r5,2,3,p.name);lab(r5,4,'활동 지역');val(r5,5,6,[u.region,u.baseCity].filter(Boolean).join(' · '));r5++;
      lab(r5,1,'소속');val(r5,2,3,[].concat(u.affiliation||[],u.org||[],u.orgTitle||[]).filter(Boolean).join(' · '));lab(r5,4,'2026 연수');val(r5,5,6,u.edu2026?'이수':'이수 기록 없음');r5++;
      lab(r5,1,'학력(학위)');val(r5,2,3,u.degree?(u.degree+(u.degreeDoc?(u.degreeApproved?' — 사무국 확인 완료':' — 사무국 확인 대기'):' — 증빙 없음')):NONE);lab(r5,4,'학위 증빙');
      val(r5,5,6,u.degreeDoc?link('첨부 파일 열기',u.degreeDoc):'없음',u.degreeDoc?{h:'left',color:'FF153A77'}:{h:'left'});r5++;
      r5++;w5.mergeCells(r5,1,r5,6);cellSet(w5.getRow(r5).getCell(1),'■ 자격',{h:'left',bold:true,border:false});r5++;
      ['구분','종류 · 급수','자격번호','발급일','유효기간','상태'].forEach(function(h,i){lab(r5,i+1,h)});r5++;
      if(p.lics.length)p.lics.forEach(function(l){var ex=(l.status==='만료')||(l.expireAt?String(l.expireAt)<td:false);
        ['연맹 자격 대장',(l.type||'')+' '+(l.grade||''),l.no,String(l.issuedAt||'').slice(0,10),l.expireAt?'~ '+l.expireAt:'',ex?'만료':(l.status||'유효')].forEach(function(v,i){cellSet(w5.getRow(r5).getCell(i+1),v,{color:(i===5&&ex)?'FFC41E2F':undefined})});r5++});
      else{cellSet(w5.getRow(r5).getCell(1),'연맹 자격 대장');val(r5,2,6,'회원에 연결된 연맹 자격 없음');r5++}
      cellSet(w5.getRow(r5).getCell(1),'본인 신고');val(r5,2,6,p.selfQual.length?p.selfQual.join(' · ')+' (본인 신고 · 자격증으로 확인 필요)':NONE);r5++;
      cellSet(w5.getRow(r5).getCell(1),'자격증 파일');
      if(p.qualDocs.length){p.qualDocs.slice(0,5).forEach(function(x,i){cellSet(w5.getRow(r5).getCell(2+i),link('자격증 '+(i+1)+' 열기',x),{color:'FF153A77'})});for(var c=2+Math.min(5,p.qualDocs.length);c<=6;c++)cellSet(w5.getRow(r5).getCell(c),'')}
      else val(r5,2,6,'홈페이지에 올린 자격증 파일 없음 — 본인에게 사본 받기');r5++;
      r5++;w5.mergeCells(r5,1,r5,6);cellSet(w5.getRow(r5).getCell(1),'■ 경력',{h:'left',bold:true,border:false});r5++;
      lab(r5,1,'본인 기재');val(r5,2,6,String(u.career||'').trim()||NONE);w5.getRow(r5).height=Math.max(22,15*Math.ceil(String(u.career||'').length/40)+8);r5++;
      lab(r5,1,'2026 강습');val(r5,2,6,p.apps.map(function(a){return a.school+' '+a.type+' '+a.done+'회 ('+periodOf(a)+')'}).join('\n'));w5.getRow(r5).height=Math.max(22,16*p.apps.length+8);r5++;
      ['일자','대회 · 행사','','역할','구분','비고'].forEach(function(h,i){lab(r5,i+1,h)});w5.mergeCells(r5,2,r5,3);r5++;
      if(p.career.length){p.career.slice(0,20).forEach(function(k){w5.mergeCells(r5,2,r5,3);
        [String(k.date||'').slice(0,10),k.competitionName||'','',k.role||'',k.group||k.kind||'',k.result||k.team||''].forEach(function(v,i){if(i!==2)cellSet(w5.getRow(r5).getCell(i+1),v,{h:i===1?'left':'center',size:9})});w5.getRow(r5).getCell(3).border=bAll;r5++});
        if(p.career.length>20){val(r5,1,6,'… 활동 이력 모두 '+p.career.length+'건 중 최근 20건만 표시',{h:'left',size:9});r5++}}
      else{val(r5,1,6,'홈페이지 활동 이력(대회 심판·운영·입상) '+NONE,{h:'center'});r5++}
    });
    await xlSave(wb,'지도자수당_집행내역서_'+(P.length===1?P[0].name+'_':'')+ymd()+'.xlsx');
    for(var li=0;li<P.length;li++){for(var lj=0;lj<P[li].apps.length;lj++){var la=P[li].apps[lj];if(LOGW[la.id])await payLogRender(LOGW[la.id],la,P[li])}}
    // 3) 화면 안내
    var warn=[];P.forEach(function(p){if(!p.bank)warn.push(p.name+' 계좌 미등록');else if(p.holder&&p.holder!==p.name)warn.push(p.name+' 예금주 다름');if(!p.id6)warn.push(p.name+' 주민번호 앞자리 없음');if(!p.sig)warn.push(p.name+' 등록 서명 없음');
      p.apps.forEach(function(a){if(a.conf<a.n)warn.push(a.school+' '+a.type+' 담당교사 확인 '+(a.n-a.conf)+'회 없음');if(a._contract!=='서명 완료')warn.push(a.school+' '+a.type+' 위촉계약서 '+a._contract)})});
    payMsg('수당 서류: '+P.length+'명 · '+totalSess+'회 · '+sumA.toLocaleString()+'원 (원천징수 '+sumB.toLocaleString()+'원)'+(warn.length?' — 확인: '+warn.join(', '):'')+logNote);
  }catch(e){payMsg('');try{Object.keys(LOGW).forEach(function(k){if(LOGW[k]&&!LOGW[k].closed)LOGW[k].close()})}catch(_){}alert('수당 서류를 만들지 못했습니다: '+(e.code||e.message||e))}
}
