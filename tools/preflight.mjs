import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,mkdtempSync,cpSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const src=fileURLToPath(new URL('../starter/',import.meta.url))
const tmp=mkdtempSync(join(tmpdir(),'orbit-check-'))
const run=(cwd,...args)=>execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
try{
 const lock=JSON.parse(readFileSync(join(src,'source.lock.json'),'utf8'))
 for(const file of ['source.lock.json',...Object.keys(lock.files)]){
  if(!/^[a-zA-Z0-9_-]+\.(md|html|lock\.json|json|mjs|test\.mjs)$/.test(file))throw Error('unexpected path')
  cpSync(join(src,file),join(tmp,file))
 }
 console.log(process.platform,process.version)
 run(tmp,'verify.mjs');run(tmp,'build.mjs');run(tmp,'--test','check.test.mjs')
 run(fileURLToPath(new URL('../',import.meta.url)),'--test','tools/orbit.test.mjs')
}finally{rmSync(tmp,{recursive:true,force:true})}
const local=['vite','react','react-dom','typescript','tailwindcss','@tailwindcss/vite','recharts','@xyflow/react','motion','playwright']
const missing=local.filter(pkg=>!existsSync(join(src,'node_modules',pkg,'package.json')))
console.log('missing local packages:',missing.join(', ')||'none')
const locked=existsSync(join(src,'package-lock.json'))
console.log('npm lock present:',locked)
const windows=process.platform==='win32'
const browser=!!(windows&&['PROGRAMFILES','PROGRAMFILES(X86)','LOCALAPPDATA'].some(k=>process.env[k]&&['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe'].some(b=>existsSync(join(process.env[k],b)))))
console.log('Windows browser file detected:',browser)
if(!windows||missing.length||!locked||!browser){console.log('HOLD: local environment incomplete');process.exitCode=2}
else console.log('Inventory only. Verify versions, build and browser separately.')
