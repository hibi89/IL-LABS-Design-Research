import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const lock=JSON.parse(readFileSync('source.lock.json','utf8'))
for(const [path,expected] of Object.entries(lock.files)){
  const body=readFileSync(path,'utf8').replaceAll('\r\n','\n')
  assert.equal(createHash('sha256').update(body).digest('hex'),expected,path)
}
console.log('Source verified',Object.keys(lock.files).length)
