"""Събира модулите от src/ в един самостоятелен dist/index.html.  Пускане: python build.py

Модулите споделят общ обхват в крайния файл, затова имената на най-горно ниво трябва да са уникални.
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
IMPORT = re.compile(r"^import\s+(?:\{[^}]*\}\s+from\s+)?'([^']+)';[ \t]*$", re.M)
EXPORT = re.compile(r"^export (?=(?:const|let|function|class|async)\b)", re.M)
TOP = re.compile(r"^(?:const|let|class|async function|function)\s+([A-Za-z_$][\w$]*)", re.M)

seen, parts, names = set(), [], {}


def visit(file):
    if file in seen:
        return
    seen.add(file)
    src = file.read_text(encoding='utf-8')
    for dep in IMPORT.findall(src):
        visit((file.parent / dep).resolve())
    body = EXPORT.sub('', IMPORT.sub('', src)).strip()
    if re.search(r'^\s*(import|export)\b', body, re.M):
        sys.exit(f'Неподдържан import/export в {file}')
    rel = file.relative_to(ROOT).as_posix()
    for name in TOP.findall(body):
        if name in names:
            sys.exit(f'Името "{name}" се повтаря в {names[name]} и {rel}')
        names[name] = rel
    parts.append(f'// ---- {rel}\n{body}\n')


visit(ROOT / 'src/main.js')
js = "(() => {\n'use strict';\n" + '\n'.join(parts) + '\n})();'
page = (ROOT / 'src/index.html').read_text(encoding='utf-8')
page = page.replace('/*BUNDLE*/', js.replace('</script', '<\\/script'))


def write(path, text):
    f = ROOT / path
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(text, encoding='utf-8', newline='\n')


# dist: един файл за двоен клик; web/igra.html: инсталируемата версия (и съдържанието на APK файла)
HEAD = '''<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="theme-color" content="#120c18">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Стоян">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<script>if (location.protocol === 'https:' && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');</script>
'''
write('dist/index.html', page.replace('<!--APP-->\n', ''))
app = page.replace('<!--APP-->\n', HEAD)
write('web/igra.html', app)
# Нов ключ на кеша при всяка промяна, за да стига обновената игра до телефоните
stamp = hashlib.sha256((app + (ROOT / 'src/web/index.html').read_text(encoding='utf-8')).encode()).hexdigest()[:10]
write('web/sw.js', (ROOT / 'src/web/sw.js').read_text(encoding='utf-8').replace('STAMP', stamp))
for name in ('index.html', 'manifest.webmanifest'):
    write(f'web/{name}', (ROOT / 'src/web' / name).read_text(encoding='utf-8'))
sys.stdout.reconfigure(encoding='utf-8')
print(f'dist/index.html и web/: {len(seen)} модула, {len(page) // 1024} KB')
