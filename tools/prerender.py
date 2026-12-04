# -*- coding: utf-8 -*-
"""검색 로봇이 읽을 수 있게, 공개 목록을 HTML 안에 글자로 미리 넣기.

왜 필요한가
  공지·대회·일정은 페이지가 열린 뒤 스크립트가 불러옵니다. 그래서 스크립트를 돌리지 않는
  검색 로봇이 받은 HTML 에는 목록이 비어 있습니다. 이 도구는 「로그인 없이 누구나 보는 자료」를
  읽어 같은 모양의 목록을 HTML 에 미리 적어 둡니다. 페이지가 열리면 원래 스크립트가 그 자리를
  최신 내용으로 다시 그립니다(방문자가 보는 화면은 종전과 같습니다).

무엇을 넣는가 (모두 로그인 없이 보이는 것만)
  notice.html       공지사항 목록(제목·날짜·본문)             ← 페이지 안 POSTS + siteContent/noticeBoard
  competition.html  대회 공고 목록(대회명·날짜·장소·주최)     ← competitions
  index.html        연맹 소식, 이번 달 대회일정               ← 페이지 안 STATIC_NEWS + licenseNotices + events + competitions
  calendar.html     이번 달 일정(일정명·날짜·장소)            ← events
  sitemap.xml       내용이 바뀐 페이지의 수정일

넣지 않는 것
  · 로그인해야 보이는 자료(참가 공고 상세·심판 모집·회원 정보)는 읽지도 않습니다.
  · 등록자 이름(byName)과 일정 설명 글(desc)은 넣지 않습니다(연락처·이름이 섞이기 쉬움).
  · 관리자가 쓴 공지 본문에서 전화번호·이메일·계좌처럼 보이는 글이 든 줄은 뺍니다(사무국 대표 연락처는 그대로).
  · 「D-3」「N(새 글)」처럼 날마다 바뀌는 표시는 넣지 않습니다(페이지가 열리면 스크립트가 붙입니다).

쓰는 법 (저장소 맨 위에서)
  python tools/prerender.py            # 자료를 읽어 네 페이지를 고침 (바뀐 것이 없으면 그대로 둠)
  python tools/prerender.py --check    # 고치지 않고 무엇이 바뀔지만 보여 줌
  python tools/prerender.py --root <폴더>   # 다른 폴더의 파일을 고침

자동 실행
  .github/workflows/prerender.yml 이 하루 세 번(한국 시간 09:07·13:07·18:07) 돌려서, 내용이 바뀐 날만
  main 에 커밋합니다. GitHub 저장소의 Actions 탭 → 「검색용 목록 미리 넣기」 → Run workflow 로 바로 돌릴 수도 있습니다.

페이지 쪽 약속
  넣을 자리는 <!--PRE:이름--> … <!--/PRE:이름--> 표시 사이입니다. 표시를 지우면 이 도구는 그 파일을 건드리지 않고 멈춥니다.
  목록 모양(줄 하나의 HTML)은 각 페이지 스크립트의 그리기 함수를 그대로 옮긴 것입니다. 페이지에서 모양을 바꾸면
  여기 같은 이름의 함수도 같이 바꿔 주세요(안 바꿔도 화면은 스크립트가 다시 그리므로 깨지지 않습니다).

자료를 못 읽으면(네트워크 오류·대회 0건) 아무 파일도 고치지 않고 끝납니다.
"""
import argparse
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROJECT = 'koreaflyingdiscfederation'   # kfdf.js 의 projectId 와 같음
API = 'https://firestore.googleapis.com/v1/projects/%s/databases/(default)/documents/' % PROJECT
SITE = 'https://xn--3e0bs9hwxbnzdb8dgzd5uq6mgd1dcu4a8tlm1a.com/'
DOW = ['일', '월', '화', '수', '목', '금', '토']


# ───────────────────────── 자료 읽기 (공개 읽기 · 로그인·열쇠 없음) ─────────────────────────
def _val(v):
    if 'stringValue' in v:
        return v['stringValue']
    if 'integerValue' in v:
        return int(v['integerValue'])
    if 'doubleValue' in v:
        return v['doubleValue']
    if 'booleanValue' in v:
        return v['booleanValue']
    if 'timestampValue' in v:
        return v['timestampValue']
    if 'arrayValue' in v:
        return [_val(x) for x in v['arrayValue'].get('values', [])]
    if 'mapValue' in v:
        return {k: _val(x) for k, x in v['mapValue'].get('fields', {}).items()}
    return None


def _doc(d):
    o = {k: _val(v) for k, v in d.get('fields', {}).items()}
    o['_id'] = d['name'].rsplit('/', 1)[-1]
    return o


def _get(path):
    last = None
    for wait in (0, 3, 10):          # 잠깐 끊긴 경우를 위해 세 번까지
        if wait:
            time.sleep(wait)
        try:
            with urllib.request.urlopen(API + path, timeout=40) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code < 500:         # 없음(404)·권한(403)은 다시 해도 같음
                raise
            last = e
        except Exception as e:
            last = e
    raise last


def fetch_all(col):
    """컬렉션 전체(문서 ID 순). 못 읽으면 예외."""
    out, token = [], ''
    while True:
        q = '?pageSize=300' + ('&pageToken=' + urllib.parse.quote(token) if token else '')
        r = _get(col + q)
        out += [_doc(d) for d in r.get('documents', [])]
        token = r.get('nextPageToken') or ''
        if not token:
            return out


def fetch_doc(path):
    """문서 하나. 없으면 {}."""
    try:
        return _doc(_get(path))
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return {}
        raise


# ───────────────────────── 공통 ─────────────────────────
def esc(s):
    """페이지의 cesc·xesc·esc 와 같음"""
    return (str('' if s is None else s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
            .replace('"', '&quot;').replace("'", '&#39;'))


def S(x):
    return '' if x is None else str(x)


def dot(s):
    return S(s).replace('-', '.')


def ymd(s):
    m = re.match(r'^(\d{4})-(\d{2})-(\d{2})$', S(s))
    if not m:
        return None
    try:
        return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    except ValueError:
        return None


def dow(d):
    return DOW[(d.weekday() + 1) % 7]


PRIVATE = re.compile(r'\d{2,6}\s*[-.)]\s*\d{2,6}\s*[-.]\s*\d{2,8}|@|\d{9,}')
DATE_LIKE = re.compile(r'^(19|20)\d{2}\s*[-.]\s*\d{1,2}\s*[-.]\s*\d{1,2}$')
OFFICE = ('031-984-3248', 'kfdf60@hanmail.net')      # 모든 페이지 바닥글에 적힌 사무국 대표 연락처


def drop_private_lines(s):
    """전화·계좌·이메일처럼 보이는 글이 든 줄은 뺌(사무국 대표 연락처·날짜는 그대로)"""
    keep = []
    for line in S(s).split('\n'):
        t = line
        for o in OFFICE:
            t = t.replace(o, '')
        if any(not DATE_LIKE.match(m.group(0)) for m in PRIVATE.finditer(t)):
            continue
        keep.append(line)
    return '\n'.join(keep)


def safe_href(u):
    u = S(u).strip()
    if re.match(r'^https?://', u) or re.match(r'^[A-Za-z0-9_\-]+\.html([?#][^\s"<>]*)?$', u):
        return u
    return ''


def js_types(src, default):
    """페이지 스크립트의 TYPES={'대회':'#068081',…} 색 표를 읽음(없으면 기본값)"""
    m = re.search(r"const TYPES=\{([^}]*)\}", src)
    if not m:
        return default
    got = dict(re.findall(r"'([^']+)'\s*:\s*'([^']+)'", m.group(1)))
    return got or default


def replace_block(src, name, inner):
    """<!--PRE:name-->…<!--/PRE:name--> 사이를 바꿈. 표시가 정확히 한 쌍이어야 함."""
    a, b = '<!--PRE:%s-->' % name, '<!--/PRE:%s-->' % name
    if src.count(a) != 1 or src.count(b) != 1 or src.index(a) > src.index(b):
        raise ValueError('표시 %s 를 찾지 못했습니다(한 쌍이어야 합니다)' % a)
    i, j = src.index(a) + len(a), src.index(b)
    return src[:i] + inner + src[j:]


# ───────────────────────── notice.html — 공지사항 목록 ─────────────────────────
POST_RE = re.compile(
    r'\{pin:(true|false),\s*cat:"([^"]*)",\s*date:"([^"]*)",\s*title:"([^"]*)",\s*body:`([^`]*)`\}')


def notice_posts(src):
    m = re.search(r'const POSTS = \[(.*?)\n\];', src, re.S)
    if not m:
        raise ValueError('notice.html 에서 POSTS 를 찾지 못했습니다')
    block = m.group(1)
    posts = [{'pin': p == 'true', 'cat': c, 'date': d, 'title': t, 'body': b.replace('\\n', '\n'), 'base': True}
             for p, c, d, t, b in POST_RE.findall(block)]
    if len(posts) != len(re.findall(r'\btitle:"', block)):
        raise ValueError('notice.html 의 POSTS 형식이 달라 일부를 읽지 못했습니다')
    return posts


def esc_h(s):   # notice.html escH
    return S(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;')


def body_h(s):  # notice.html bodyH
    return re.sub(r'(https?://[^\s<]+)',
                  r'<a href="\1" target="_blank" rel="noopener" style="color:var(--blue);font-weight:700;text-decoration:underline">\1</a>',
                  esc_h(s))


def build_notice(src, board):
    hidden = [S(x) for x in (board.get('hidden') or [])]
    rows = [dict(p, idx=i) for i, p in enumerate(notice_posts(src)) if p['title'] not in hidden]
    for p in (board.get('posts') or []):
        if not isinstance(p, dict) or not p.get('title'):
            continue
        rows.append({'pin': bool(p.get('pin')), 'cat': esc_h(p.get('cat')), 'date': S(p.get('date')),
                     'title': esc_h(p.get('title')), 'body': body_h(drop_private_lines(p.get('body'))), 'idx': esc_h(p.get('id')), 'base': False})
    rows.sort(key=lambda p: p['date'], reverse=True)          # 날짜 최신순
    rows.sort(key=lambda p: 0 if p['pin'] else 1)             # 고정 글 먼저 (안정 정렬)
    n = len(rows)
    out = []
    for i, p in enumerate(rows):
        out.append(
            '\n    <div class="brow" data-i="%s" onclick="this.classList.toggle(\'open\')">'
            '\n      <div class="head">'
            '\n        <div class="no %s">%s</div>'
            '\n        <div class="tt">%s</div>'
            '\n        <div class="cat">%s</div>'
            '\n        <div class="dt">%s</div>'
            '\n      </div>'
            '\n      <div class="body">%s</div>'
            '\n    </div>' % (p['idx'], 'pin' if p['pin'] else '', '공지' if p['pin'] else n - i,
                             p['title'], p['cat'], esc_h(p['date'].replace('-', '.')), p['body']))
    return replace_block(src, 'board', ''.join(out)), n


# ───────────────────────── competition.html — 대회 공고 목록 ─────────────────────────
def comp_row(c, today):
    """competition.html compRow(로그인 전 모습). 날마다 바뀌는 D-n 표시는 넣지 않음."""
    sid = S((c.get('slotIds') or [''])[0]) if c.get('slotIds') else ''
    date = S(c.get('dateStart'))
    end = S(c.get('dateEnd') or c.get('dateStart'))
    deadline = S(c.get('deadline'))
    past = bool(end and end < today)
    closed = bool(deadline and deadline < today)
    is_open = not past and not closed
    d = ymd(date)
    badge = '<div class="cdate"><b>%s</b><span>%s</span></div>' % (
        ('%d.%02d' % (d.month, d.day)) if d else '-', dow(d) if d else '')
    chips = '<span class="chip kc">참가 모집</span>'
    if past:
        chips += '<span class="chip closed">종료</span>'
    elif closed:
        chips += '<span class="chip closed">마감</span>'
    else:
        dl = ymd(deadline)
        t = ymd(today)
        if not (dl and t and (dl - t).days <= 7):          # 마감 7일 안(D-n)은 스크립트가 붙임
            chips += '<span class="chip open">접수중</span>'
    if c.get('teamTypes'):
        chips += '<span class="chip team">단체전</span>'
    meta = ' · '.join([x for x in [S(c.get('place')), S(c.get('host'))] if x])
    href = ('competition.html?slot=' + urllib.parse.quote(sid, safe='')) if sid else ''
    tag = 'a' if href else 'div'
    html = ('<%s class="crow%s%s"%s>%s<div class="cbody"><div class="ctitle">%s</div>%s</div>'
            '<div class="cchips">%s</div>%s</%s>') % (
        tag, ' past' if past else '', '' if href else ' static', (' href="%s"' % href) if href else '', badge,
        esc(c.get('title')), ('<div class="cmeta">%s</div>' % esc(meta)) if meta else '',
        chips, '<span class="cgo">›</span>' if href else '', tag)
    return {'html': html, 'date': date, 'end': end, 'open': is_open}


def build_competition(src, comps, today):
    # 페이지: orderBy('dateStart','desc').limit(100)
    cs = [c for c in comps if c.get('dateStart')]
    cs.sort(key=lambda c: (S(c.get('dateStart')), c['_id']), reverse=True)
    rows = [comp_row(c, today) for c in cs[:100]]
    act = [r for r in rows if not r['end'] or r['end'] >= today]
    act.sort(key=lambda r: (0 if r['open'] else 1, r['date']))
    past = [r for r in rows if r['end'] and r['end'] < today]
    past.sort(key=lambda r: r['date'], reverse=True)
    live = ''.join(r['html'] for r in act) if act else \
        '<div class="bempty">진행 중인 공고가 없습니다. 공고가 올라오면 이곳에 실시간 게시됩니다.</div>'
    src = replace_block(src, 'liveComps', live)
    src = replace_block(src, 'liveClosedList', ''.join(r['html'] for r in past[:30]))
    src = replace_block(src, 'liveClosedN', ('%d건' % len(past)) if past else '')
    src, k = re.subn(r'<details id="liveClosed"(?: style="display:none")?>',
                     '<details id="liveClosed">' if past else '<details id="liveClosed" style="display:none">', src)
    if k != 1:
        raise ValueError('competition.html 에서 <details id="liveClosed"> 를 찾지 못했습니다')
    return src, len(act), len(past)


# ───────────────────────── index.html — 연맹 소식 · 대회일정 ─────────────────────────
NEWS_RE = re.compile(r"\{t:'([^']*)',cat:'([^']*)',title:'([^']*)',date:'([^']*)',href:'([^']*)'\}")
CATC_DEFAULT = {'모집공고': '#1f5fb2', '공고': '#1f5fb2', '접수': '#d99a1e', '대회': '#068081', '심판': '#7c3aed',
                '사업소식': '#3e9e5f', '자격검정': '#7c3aed', '연수': '#d99a1e'}
TYPES_INDEX = {'대회': '#068081', '자격검정': '#7c3aed', '연수': '#d99a1e', '행사': '#1f5fb2', '회의': '#8a919d'}
TYPES_CAL = {'대회': '#0f766e', '자격검정': '#7c3aed', '연수': '#b8860b', '행사': '#1F4E9C', '회의': '#8a919d'}


def nt(t):
    return re.sub(r'\s+', '', re.sub(r'^🏆\s*', '', S(t)))


def home_events(events, comps):
    """index.html load() 의 로그인 전 일정 목록(EV)"""
    ev = [dict(e) for e in events if e.get('start')]
    ev.sort(key=lambda e: (S(e.get('start')), e['_id']))
    ev = [dict(e, id=e['_id']) for e in ev[:400]]
    cmap = {}
    for c in comps[:150]:
        sid = S((c.get('slotIds') or [''])[0]) if c.get('slotIds') else ''
        if not sid:
            continue
        cmap[nt(c.get('title')) + '|' + S(c.get('dateStart'))] = sid
        cmap.setdefault(nt(c.get('title')), sid)
        if not any(nt(v.get('title')) == nt(c.get('title')) and S(v.get('start')) == S(c.get('dateStart')) for v in ev):
            ev.append({'title': S(c.get('title')), 'type': '대회', 'start': S(c.get('dateStart')),
                       'end': S(c.get('dateEnd') or c.get('dateStart')), 'sido': S(c.get('sido')),
                       'place': S(c.get('place')), 'href': 'competition.html?slot=' + urllib.parse.quote(sid, safe='')})
    for e in ev:
        if e.get('href'):
            continue
        sid = ''
        if e.get('type') == '대회':
            link = S(e.get('link'))
            sid = (S(e.get('slotId')) or (link.split('slot=')[1].split('&')[0] if 'slot=' in link else '')
                   or cmap.get(nt(e.get('title')) + '|' + S(e.get('start'))) or cmap.get(nt(e.get('title'))) or '')
        if sid:
            e['href'] = 'competition.html?slot=' + urllib.parse.quote(sid, safe='')
        elif e.get('id'):
            e['href'] = 'calendar.html?id=' + urllib.parse.quote(e['id'], safe='')
    return ev


def scard(e, today, types):
    start, end = S(e.get('start')), S(e.get('end') or e.get('start'))
    d = ymd(start) or ymd(today)
    if end and end < today:
        st = '<span class="st done">종료</span>'
    elif start and start <= today <= end:
        st = '<span class="st live">진행 중</span>'
    else:
        st = ''                                             # D-n 은 스크립트가 붙임
    where = ' '.join([x for x in [S(e.get('sido')), S(e.get('place'))] if x])
    return ('<a class="scard" href="%s"><div class="day"><b>%d</b><span>%d월 %s</span></div><div class="b">'
            '<span class="ty" style="background:%s">%s</span><h4>%s</h4><div class="m">%s%s%s</div>%s</div></a>') % (
        esc(e.get('href') or 'calendar.html'), d.day, d.month, dow(d),
        types.get(e.get('type'), '#153A77'), esc(e.get('type') or '행사'), esc(e.get('title')),
        esc(dot(start)), (' ~ ' + esc(dot(end)[5:])) if (e.get('end') and e.get('end') != e.get('start')) else '',
        (' · ' + esc(where)) if where else '', st)


def build_index(src, events, comps, notices, today, now_kst):
    # ── 연맹 소식(로그인 전): 페이지 안 STATIC_NEWS + 접수 중인 자격 공고 ──
    m = re.search(r'const STATIC_NEWS=\[(.*?)\];', src, re.S)
    if not m:
        raise ValueError('index.html 에서 STATIC_NEWS 를 찾지 못했습니다')
    news = [{'t': t, 'cat': c, 'title': ti, 'date': d, 'href': h} for t, c, ti, d, h in NEWS_RE.findall(m.group(1))]
    if len(news) != len(re.findall(r"\{t:'", m.group(1))):
        raise ValueError('index.html 의 STATIC_NEWS 형식이 달라 일부를 읽지 못했습니다')
    ns = sorted([n for n in notices if n.get('createdAt')], key=lambda n: (S(n.get('createdAt')), n['_id']), reverse=True)[:12]
    for n in ns:
        if n.get('approval') in (None, '승인') and n.get('status') == '접수중':
            news.append({'t': 'recruit', 'cat': '접수' if '갱신' in S(n.get('type')) else '공고', 'title': S(n.get('title')),
                         'date': S(n.get('date')), 'href': 'license.html?id=' + urllib.parse.quote(n['_id'], safe='')})
    news.sort(key=lambda x: x['date'], reverse=True)
    mc = re.search(r"const CATC=\{([^}]*)\}", src)
    catc = dict(re.findall(r"'([^']+)'\s*:\s*'([^']+)'", mc.group(1))) if mc else CATC_DEFAULT
    nw = ''.join('<a class="nrow" href="%s"><span class="c" style="background:%s">%s</span><span class="t">%s</span>'
                 '<span class="dt">%s</span></a>' % (esc(x['href'] or 'notice.html'), catc.get(x['cat'], '#153A77'),
                                                     esc(x['cat']), esc(x['title']), esc(dot(x['date'])))
                 for x in news[:8])
    src = replace_block(src, 'nwList', nw)

    # ── 대회일정(이번 달) ──
    types = js_types(src, TYPES_INDEX)
    ev = home_events(events, comps)
    sm, mm = now_kst.month, '%04d-%02d' % (now_kst.year, now_kst.month)
    lst = [e for e in ev if S(e.get('start'))[:7] <= mm <= S(e.get('end') or e.get('start'))[:7]]
    lst.sort(key=lambda e: S(e.get('start')))
    if lst:
        grid = ''.join(scard(e, today, types) for e in lst[:9])
    else:
        up = sorted([e for e in ev if S(e.get('end') or e.get('start')) >= today], key=lambda e: S(e.get('start')))[:6]
        grid = ('<div class="bempty" style="grid-column:1/-1">%d월에 등록된 일정이 없습니다.%s</div>' % (
            sm, ' 다가오는 일정을 보여드립니다.' if up else '')) + ''.join(scard(e, today, types) for e in up)
    src = replace_block(src, 'schGrid', grid)
    src = replace_block(src, 'schMonths', ''.join(
        '<button class="%s" onclick="schMonth(%d)">%d월</button>' % ('on' if i == sm else '', i, i) for i in range(1, 13)))
    src = replace_block(src, 'schTypes', ''.join(
        '<button class="%s" onclick="schType(\'%s\')">%s%s</button>' % (
            'on' if t == '' else '', t,
            ('<i style="width:8px;height:8px;border-radius:50%%;background:%s;display:inline-block"></i>' % types.get(t, '')) if t else '',
            t or '전체') for t in ['', '대회', '자격검정', '연수', '행사']))
    return src, min(len(news), 8), len(lst)


# ───────────────────────── calendar.html — 이번 달 일정 ─────────────────────────
def build_calendar(src, events, now_kst):
    types = js_types(src, TYPES_CAL)
    first = datetime.date(now_kst.year, now_kst.month, 1)
    nxt = datetime.date(now_kst.year + (now_kst.month == 12), now_kst.month % 12 + 1, 1)
    ms, me = first.isoformat(), (nxt - datetime.timedelta(days=1)).isoformat()
    ev = [e for e in events if e.get('start')]
    ev.sort(key=lambda e: (S(e.get('start')), e['_id']))
    mon = [e for e in ev[:500] if S(e.get('start')) <= me and S(e.get('end') or e.get('start')) >= ms]
    out = []
    for e in mon:
        start, end = S(e.get('start')), S(e.get('end'))
        sido, place = S(e.get('sido')), S(e.get('place'))
        link = safe_href(e.get('link'))      # 설명 글(desc)은 연락처·이름이 섞이기 쉬워 넣지 않음
        out.append(
            '<div class="evrow"><div class="ed">%s%s</div>'
            '<div style="flex:1" class="evb"><div class="evtags"><span class="tbadge" style="background:%s">%s</span></div>'
            '<span class="et">%s</span>%s%s</div></div>' % (
                esc(start[5:].replace('-', '.')),
                ('<br>~' + esc(end[5:].replace('-', '.'))) if (end and end != start) else '',
                types.get(e.get('type'), '#153A77'), esc(e.get('type')), esc(e.get('title')),
                ('<div class="em evwhere">%s%s%s</div>' % (esc(sido), ' · ' if (sido and place) else '', esc(place)))
                if (sido or place) else '',
                ('<a class="evgo" href="%s">바로가기 →</a>' % esc(link)) if link else ''))
    body = ''.join(out) if out else '<div class="bempty" style="padding:20px;color:#8a919d">이번 달 등록된 일정이 없습니다.</div>'
    src = replace_block(src, 'monList', body)
    src = replace_block(src, 'monTitle', '%d년 %d월' % (now_kst.year, now_kst.month))
    return src, len(mon)


# ───────────────────────── 실행 ─────────────────────────
def hangul(b):
    """스크립트·스타일을 뺀 본문 한글 글자 수(검색 로봇이 읽는 양의 어림)"""
    s = b.decode('utf-8', 'replace')
    s = re.sub(r'(?is)<script\b.*?</script>', '', s)
    s = re.sub(r'(?is)<style\b.*?</style>', '', s)
    s = re.sub(r'(?s)<!--.*?-->', '', s)
    s = re.sub(r'(?s)<[^>]+>', '', s)
    return len(re.findall(r'[가-힣]', s))


def main():
    ap = argparse.ArgumentParser(description='공개 목록을 HTML 안에 글자로 미리 넣기')
    ap.add_argument('--root', default=ROOT, help='고칠 파일이 있는 폴더(기본: 저장소 맨 위)')
    ap.add_argument('--check', action='store_true', help='고치지 않고 바뀔 내용만 확인')
    a = ap.parse_args()
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    root = os.path.abspath(a.root)
    now_utc = datetime.datetime.now(datetime.timezone.utc)
    now_kst = now_utc + datetime.timedelta(hours=9)
    today = now_utc.strftime('%Y-%m-%d')        # 페이지 스크립트의 today(toISOString) 와 같은 기준

    try:
        comps = fetch_all('competitions')
        events = fetch_all('events')
        notices = fetch_all('licenseNotices')
        board = fetch_doc('siteContent/noticeBoard')
    except Exception as e:      # 네트워크·권한 오류 → 아무것도 고치지 않음
        sys.exit('자료를 읽지 못해 아무것도 고치지 않았습니다: %s' % e)
    if not comps or not events:
        sys.exit('대회 %d건 · 일정 %d건 — 비어 있어 이상하므로 아무것도 고치지 않았습니다.' % (len(comps), len(events)))
    print('읽은 자료: 대회 %d건 · 일정 %d건 · 자격 공고 %d건 · 관리자 공지 %d건' % (
        len(comps), len(events), len(notices), len(board.get('posts') or [])))

    jobs = [
        ('notice.html', lambda s: build_notice(s, board), '공지 %d건'),
        ('competition.html', lambda s: build_competition(s, comps, today), '진행 %d건 · 종료 %d건'),
        ('index.html', lambda s: build_index(s, events, comps, notices, today, now_kst), '소식 %d건 · 이번 달 일정 %d건'),
        ('calendar.html', lambda s: build_calendar(s, events, now_kst), '이번 달 일정 %d건'),
    ]
    changed, failed = [], []
    for name, fn, label in jobs:
        path = os.path.join(root, name)
        try:
            with open(path, 'rb') as f:
                old = f.read()
            src = old.decode('utf-8')
            crlf = '\r\n' in src
            res = fn(src.replace('\r\n', '\n'))
            new = res[0].replace('\r\n', '\n')
            if crlf:
                new = new.replace('\n', '\r\n')
            newb = new.encode('utf-8')
        except Exception as e:
            failed.append(name)
            print('✗ %s — 건너뜀: %s' % (name, e))
            continue
        same = newb == old
        print('%s %s — %s · 본문 한글 %d자 → %d자%s' % (
            '·' if same else '✓', name, label % res[1:], hangul(old), hangul(newb), ' (변화 없음)' if same else ''))
        if not same:
            changed.append(name)
            if not a.check:
                with open(path, 'wb') as f:
                    f.write(newb)

    # sitemap.xml — 바뀐 페이지의 수정일
    sm_path = os.path.join(root, 'sitemap.xml')
    if changed and os.path.isfile(sm_path):
        with open(sm_path, 'rb') as f:
            old = f.read()
        s = old.decode('utf-8')
        day = now_kst.strftime('%Y-%m-%d')
        for name in changed:
            loc = SITE + ('' if name == 'index.html' else name)
            s = re.sub(r'(<loc>' + re.escape(loc) + r'</loc><lastmod>)[^<]*(</lastmod>)', r'\g<1>' + day + r'\g<2>', s)
        if s.encode('utf-8') != old:
            print('✓ sitemap.xml — 수정일 %s (%s)' % (day, ', '.join(changed)))
            if not a.check:
                with open(sm_path, 'wb') as f:
                    f.write(s.encode('utf-8'))
    if a.check:
        print('확인만 했습니다(파일은 그대로). 바뀔 파일: %s' % (', '.join(changed) or '없음'))
    else:
        print('고친 파일: %s' % (', '.join(changed) or '없음'))
    if failed:
        sys.exit(1)


if __name__ == '__main__':
    main()
