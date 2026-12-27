// Copies the 3D sources in and bundles them, one file per repair.
import {cpSync,mkdirSync,rmSync,existsSync} from 'node:fs';import {build} from 'esbuild';
const R='..';if(existsSync(R+'/stage3d/stage.js')){rmSync('stage',{recursive:true,force:true});mkdirSync('stage/repairs',{recursive:true});cpSync(R+'/stage3d/stage.js','stage/stage.js');cpSync(R+'/stage3d/lib','stage/lib',{recursive:true});
 for(const [d,r] of [['stage3d','toilet'],['stage3d-cabinet','cabinet'],['stage3d-sewing','sewing']]){cpSync(`${R}/${d}/repairs/${r}.js`,`stage/repairs/${r}.js`);cpSync(`${R}/${d}/lib`,'stage/lib',{recursive:true,filter:f=>!/\.js$/.test(f)||f.split('/').pop().startsWith(r+'-')})}}
rmSync('public/stage',{recursive:true,force:true});
const {metafile}=await build({entryPoints:['stage/stage.js'],outdir:'public/stage',bundle:true,format:'esm',splitting:true,minify:true,metafile:true,target:'es2022',chunkNames:'[name]-[hash]',legalComments:'linked'});
for(const [n,o] of Object.entries(metafile.outputs))console.log(n,Math.round(o.bytes/1024)+' KB');
