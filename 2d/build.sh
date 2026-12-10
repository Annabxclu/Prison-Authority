#!/bin/bash
set -e; cd "$(dirname "$0")"
python3 - <<'PY'
s=open('src/shell.html').read()
css=open('src/style.css').read()
js=''.join(open('src/'+f).read()+'\n' for f in ['data.js','world.js','art.js','render.js','agents.js','life.js','manage.js','ui.js','mui.js','polish.js','save.js','main.js'])
open('index.html','w').write(s.replace('/*CSS*/',css).replace('/*JS*/',js))
PY
node -e "const h=require('fs').readFileSync('index.html','utf8');new Function(h.split('<script>')[1].split('</script>')[0]);console.log('syntax ok',h.length)"
