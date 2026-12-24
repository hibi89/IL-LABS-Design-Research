import {mkdirSync,copyFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
mkdirSync('dist',{recursive:true})
for(const file of ['index.html','main.mjs','core.mjs','baseline.json']){
  if(file.endsWith('.mjs')) execFileSync(process.execPath,['--check',file])
  copyFileSync(file,'dist/'+file)
}
await import('./dist/main.mjs')
