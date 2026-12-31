#!/usr/bin/env bash
# 逃出生天：丧尸余烬 —— 单文件构建脚本
# 用法：bash build/build.sh（或 cd build && bash build.sh）
# 把 p1.js … p31a.js + tail.js 按顺序拼成仓库根目录的 index.html，并做一次 JS 语法检查。
set -e
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUT="$DIR/../index.html"

NODE="${NODE:-$(command -v node || true)}"
if [ -z "$NODE" ] && [ -x /opt/nodejs/22/bin/node ]; then NODE=/opt/nodejs/22/bin/node; fi

cd "$DIR"
cat p1.js p2.js p3.js p4.js p5.js p6.js p7.js p8.js p9.js p9b.js p10a.js p10b.js p10c.js p10d.js p11a.js p11b.js p11c.js p11d.js p11e.js p12a.js p12b.js p12c.js p13a.js p13b.js p13c.js p14a.js p14b.js p14c.js p15a.js p15b.js p15c.js p16a.js p16b.js p16c.js p17a.js p17b.js p17c.js p18a.js p18b.js p18c.js p19a.js p19b.js p19c.js p20a.js p20b.js p20c.js p21a.js p21b.js p21c.js p22a.js p23a.js p24a.js p25a.js p25b.js p25c.js p26a.js p26b.js p26c.js p27a.js p28a.js p29a.js p30a.js p31a.js p32a.js p33a.js p34a.js p35a.js p36a.js tail.js > "$OUT"

if [ -n "$NODE" ]; then
  TMP="$(mktemp /tmp/uc_check.XXXXXX.js)"
  python3 - "$OUT" "$TMP" <<'PY'
import sys
s = open(sys.argv[1], encoding='utf-8').read()
i = s.index('<script>'); j = s.rindex('</script>')
open(sys.argv[2], 'w', encoding='utf-8').write(s[i + 8:j])
PY
  "$NODE" --check "$TMP" && echo "SYNTAX_OK $(stat -c%s "$OUT" 2>/dev/null || wc -c < "$OUT")"
  rm -f "$TMP"
else
  echo "BUILD_OK (未找到 node，跳过语法检查) $(wc -c < "$OUT") bytes"
fi
