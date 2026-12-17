#!/bin/bash
set -e; cd "$(dirname "$0")"
python3 - <<'PY'
s=open('src/shell.html').read()
css=open('src/style.css').read()
js=''.join(open('src/'+f).read()+'\n' for f in ['data.js','world.js','art.js','people.js','render.js','agents.js','life.js','manage.js','ui.js','mui.js','polish.js','tpl.js','plan.js','jobs.js','posts.js','reclass.js','morgue.js','doors.js','security.js','save.js','main.js'])
import datetime
build=datetime.datetime.utcnow().strftime('%b %d %H:%M UTC')
open('index.html','w').write(s.replace('/*CSS*/',css).replace('/*JS*/',js).replace('__BUILD__',build))
PY
node -e "const h=require('fs').readFileSync('index.html','utf8');new Function(h.split('<script>')[1].split('</script>')[0]);console.log('syntax ok',h.length)"
