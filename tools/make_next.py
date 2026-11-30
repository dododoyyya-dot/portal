# -*- coding: utf-8 -*-
"""시험용 화면(/next/) 만들기.

실제 사이트(저장소 맨 위 파일)를 건드리지 않고 고친 화면을 먼저 확인하기 위한 복사본을 만듭니다.
  · 같은 도메인의 /next/ 아래에 올라가므로 로그인·자료는 실제 사이트와 같습니다(저장하면 실제 자료가 바뀝니다).
  · 큰 파일(files/·로고 그림)은 복사하지 않고 ../ 로 실제 사이트 것을 그대로 씁니다.
  · 검색 로봇이 수집하지 않도록 noindex 를 넣고, 화면 아래에 「시험용 화면」 띠를 붙입니다.

쓰는 법 (저장소 맨 위에서):
  python tools/make_next.py                 # 지금 작업 폴더의 파일로 next/ 를 다시 만듦
  python tools/make_next.py --from <폴더>    # 다른 폴더(예: 시험 중인 가지를 풀어 둔 곳)의 파일로 만듦
  python tools/make_next.py --only staff.html theme.css   # 일부 파일만 덮어씀
"""
import argparse
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = ('.html', '.js', '.css')
EXTRA = ('schools_min.json', 'build.txt')
SKIP_DIRS = {'next', 'tools', 'files', '.git'}
ROOT_IMAGES = ('kfdf_logo.png', 'kfdf_wordmark.png', 'grass.jpg')

BANNER = (
    '<script>(function(){try{var d=document.createElement("div");'
    'd.id="kfdfNextBar";'
    'd.style.cssText="position:fixed;left:8px;bottom:8px;z-index:2147483000;background:#8c1622;color:#fff;'
    'font:700 11.5px/1.4 sans-serif;padding:5px 10px;border-radius:999px;opacity:.88;pointer-events:none";'
    'd.textContent="\\uc2dc\\ud5d8\\uc6a9 \\ud654\\uba74 \\u00b7 \\uc800\\uc7a5\\ud558\\uba74 \\uc2e4\\uc81c \\uc790\\ub8cc\\uac00 \\ubc14\\ub01d\\ub2c8\\ub2e4";'
    'document.body.appendChild(d)}catch(e){}})();</script>'
)


def rewrite(name, data):
    """data: bytes → bytes. 줄바꿈(CRLF/LF)은 그대로 둡니다."""
    s = data.decode('utf-8')
    # files/ → ../files/  (따옴표·괄호·= 바로 뒤에 오는 상대 경로만)
    s = re.sub(r'''(["'(=])(?:\./)?files/''', r'\1../files/', s)
    # 맨 위 폴더의 그림
    for img in ROOT_IMAGES:
        s = re.sub(r'''(["'(=])(?:\./)?''' + re.escape(img), r'\1../' + img, s)
    if name.endswith('.html'):
        if 'name="robots"' not in s:
            s = re.sub(r'(<head[^>]*>)', r'\1<meta name="robots" content="noindex,nofollow">', s, count=1, flags=re.I)
        else:
            s = re.sub(r'<meta name="robots"[^>]*>', '<meta name="robots" content="noindex,nofollow">', s, count=1, flags=re.I)
        i = s.lower().rfind('</body>')
        if i >= 0:
            s = s[:i] + BANNER + s[i:]
    return s.encode('utf-8')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--from', dest='src', default=ROOT)
    ap.add_argument('--only', nargs='*')
    a = ap.parse_args()
    src = os.path.abspath(a.src)
    dst = os.path.join(ROOT, 'next')
    os.makedirs(dst, exist_ok=True)
    names = [n for n in sorted(os.listdir(src))
             if os.path.isfile(os.path.join(src, n)) and (n.endswith(EXT) or n in EXTRA)]
    if a.only:
        miss = [n for n in a.only if n not in names]
        if miss:
            sys.exit('없는 파일: ' + ', '.join(miss))
        names = a.only
    else:
        # 전체를 다시 만들 때는 원본에서 없어진 파일을 next/ 에서도 지웁니다
        for n in os.listdir(dst):
            if n not in names and os.path.isfile(os.path.join(dst, n)):
                os.remove(os.path.join(dst, n))
    n_out = 0
    for n in names:
        with open(os.path.join(src, n), 'rb') as f:
            data = f.read()
        out = rewrite(n, data) if n.endswith(EXT) else data
        with open(os.path.join(dst, n), 'wb') as f:
            f.write(out)
        n_out += 1
    print('next/ 에 %d개 파일을 만들었습니다 (원본: %s)' % (n_out, src))


if __name__ == '__main__':
    main()
