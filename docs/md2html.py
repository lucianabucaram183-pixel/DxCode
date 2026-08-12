import markdown
import re
import html
import sys

# Usage: python md2html.py <SRC.md> <OUT.html> <TITLE> <VERSION> <SCOPE>
SRC = sys.argv[1] if len(sys.argv) > 1 else r"D:\code\AIProject\多鑫创联管理系统\docs\智慧经营与库存全链路需求文档.md"
OUT = sys.argv[2] if len(sys.argv) > 2 else r"D:\code\AIProject\多鑫创联管理系统\docs\智慧经营与库存全链路需求文档.html"
TITLE = sys.argv[3] if len(sys.argv) > 3 else "智慧经营与库存全链路需求规格说明书"
VERSION = sys.argv[4] if len(sys.argv) > 4 else "v2.1"
SCOPE = sys.argv[5] if len(sys.argv) > 5 else "范围：智慧经营管理 / 库存管理 / 运维管理（产品档案·产品档案审核）/ 财务管理（智慧经营退款·商品发票管理）"

with open(SRC, "r", encoding="utf-8") as f:
    md_text = f.read()

md = markdown.Markdown(extensions=["tables", "fenced_code", "toc", "attr_list", "sane_lists", "nl2br"])
body_html = md.convert(md_text)

# Build a manual TOC from headings of level 2/3
toc_items = []
for m in re.finditer(r'^(#{2,3})\s+(.*)$', md_text, re.MULTILINE):
    level = len(m.group(1))
    title = m.group(2).strip()
    anchor = re.sub(r'[^\w\u4e00-\u9fff-]', '', title)
    anchor = anchor or f"h{level}-{len(toc_items)}"
    toc_items.append((level, title, anchor))

# inject anchors into headings in body
def inject_anchors(html_body):
    def repl(match):
        h = match.group(1)
        content = match.group(2)
        text = re.sub(r'<[^>]+>', '', content)
        anchor = re.sub(r'[^\w\u4e00-\u9fff-]', '', text)
        anchor = anchor or "anchor"
        return f'<{h} id="{anchor}">{content}</{h}>'
    return re.sub(r'<(h[1-6])>(.*?)</\1>', repl, html_body, flags=re.DOTALL)

body_with_anchors = inject_anchors(body_html)

toc_html = '<ul class="toc">'
for level, title, anchor in toc_items:
    cls = "toc-sub" if level == 3 else "toc-main"
    toc_html += f'<li class="{cls}"><a href="#{anchor}">{html.escape(title)}</a></li>'
toc_html += '</ul>'

CSS = """
:root{--bg:#0f172a;--panel:#1e293b;--text:#e2e8f0;--muted:#94a3b8;--accent:#38bdf8;--border:#334155;--code:#0b1120;}
*{box-sizing:border-box;}
body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;line-height:1.7;font-size:15px;}
.wrap{max-width:1100px;margin:0 auto;padding:32px 28px 80px;}
header.cover{background:linear-gradient(135deg,#0ea5e9,#6366f1);border-radius:18px;padding:36px 40px;margin-bottom:28px;color:#fff;}
header.cover h1{margin:0 0 8px;font-size:26px;}
header.cover p{margin:4px 0;opacity:.92;}
.toc{background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:18px 24px;margin:24px 0;columns:2;column-gap:36px;}
.toc ul{list-style:none;margin:0;padding:0;}
.toc li{margin:4px 0;}
.toc-main{font-weight:700;}
.toc-sub{font-weight:400;font-size:13px;padding-left:14px;}
.toc a{color:var(--accent);text-decoration:none;}
.toc a:hover{text-decoration:underline;}
h1,h2,h3,h4{color:#f8fafc;scroll-margin-top:20px;}
h2{margin-top:40px;padding-bottom:8px;border-bottom:2px solid var(--accent);font-size:21px;}
h3{margin-top:28px;font-size:17px;color:#7dd3fc;}
table{border-collapse:collapse;width:100%;margin:16px 0;font-size:13.5px;background:var(--panel);border-radius:10px;overflow:hidden;}
th,td{border:1px solid var(--border);padding:8px 11px;text-align:left;vertical-align:top;}
th{background:#0b2740;color:#bae6fd;font-weight:600;}
tr:nth-child(even) td{background:rgba(56,189,248,.05);}
blockquote{border-left:4px solid var(--accent);margin:16px 0;padding:10px 16px;background:var(--panel);border-radius:0 10px 10px 0;color:var(--muted);}
code{background:var(--code);padding:2px 6px;border-radius:5px;font-family:"JetBrains Mono",Consolas,monospace;font-size:13px;color:#a5f3fc;}
pre{background:var(--code);border:1px solid var(--border);border-radius:10px;padding:14px;overflow:auto;}
pre code{background:none;padding:0;color:#e2e8f0;}
hr{border:none;border-top:1px solid var(--border);margin:32px 0;}
a{color:var(--accent);}
ul,ol{padding-left:22px;}
.foot{margin-top:50px;padding-top:18px;border-top:1px solid var(--border);color:var(--muted);font-size:13px;}
@media print{body{background:#fff;color:#111;}.toc{columns:1;background:#f8fafc;}.wrap{max-width:100%;}}
"""

full = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>多鑫创联管理系统 — {TITLE}</title>
<style>{CSS}</style>
</head>
<body>
<div class="wrap">
<header class="cover">
<h1>多鑫创联管理系统</h1>
<p>{TITLE}</p>
<p>版本 {VERSION} · 日期 2026-08-07</p>
<p>{SCOPE}</p>
</header>
{toc_html}
{body_with_anchors}
<div class="foot">本文档基于多鑫创联管理系统前端源码逆向分析生成。</div>
</div>
</body>
</html>"""

with open(OUT, "w", encoding="utf-8") as f:
    f.write(full)

print("HTML written:", OUT)
print("TOC entries:", len(toc_items))
