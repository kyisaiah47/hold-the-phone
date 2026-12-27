import {build} from 'esbuild';
import {copyFileSync} from 'node:fs';
await build({entryPoints:['point.js'],bundle:true,format:'esm',minify:true,outfile:'public/engine/find.js',legalComments:'linked'});
for(const ext of ['mjs','wasm']){
 const file='ort-wasm-simd-threaded.jsep.'+ext;
 copyFileSync('node_modules/onnxruntime-web/dist/'+file,'public/engine/'+file);
}
copyFileSync('node_modules/@huggingface/transformers/LICENSE','public/engine/transformers-license.txt');
await build({entryPoints:['close.js'],bundle:true,format:'esm',minify:true,outfile:'public/engine/close.js',legalComments:'linked'});
await build({entryPoints:['qr.js'],bundle:true,format:'esm',minify:true,outfile:'public/engine/qr.js'});
