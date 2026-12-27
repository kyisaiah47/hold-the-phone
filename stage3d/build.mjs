import {build} from 'esbuild'
import {readdir, mkdir, writeFile} from 'node:fs/promises'
const files=(await readdir('repairs')).filter(x=>x.endsWith('.js')).sort()
await mkdir('dist',{recursive:true})
const {metafile}=await build({entryPoints:['stage.js'],outdir:'dist',bundle:true,format:'esm',splitting:true,minify:true,metafile:true,target:'es2020',chunkNames:'[name]-[hash]'})
await writeFile('dist/repairs.json',JSON.stringify(files.map(x=>x.slice(0,-3))))
for(const [name,out] of Object.entries(metafile.outputs)) console.log(name,out.bytes)
