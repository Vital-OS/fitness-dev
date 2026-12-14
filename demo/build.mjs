// Run from the fitness-dev root after the regular Fitness dependency/KB setup.
import { cpSync, mkdirSync, rmSync, renameSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const out='dist-product-pages';
rmSync(out,{recursive:true,force:true});
mkdirSync(out,{recursive:true});
cpSync('docs',out,{recursive:true});
writeFileSync(out+'/index.html','<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fitness Centre</title></head><body><main><h1>Fitness Centre</h1><p><a href="product/index.html">Produktpage</a></p><p><a href="demo/index.html">Demo &amp; Übungsatlas</a></p><p><a href="https://github.com/Vital-OS/fitness-dev">Repository &amp; Dokumentation</a></p></main></body></html>');
const result=spawnSync('pnpm',['exec','vite','build','--mode','product-demo','--config','vite.demo.config.mjs'],{stdio:'inherit'});
if(result.status!==0)process.exit(result.status||1);
const fix=spawnSync(process.execPath,['scripts/fix-vite-preload-markers.mjs',out+'/demo/session'],{stdio:'inherit'});
if(fix.status!==0)process.exit(fix.status||1);
renameSync(out+'/demo/session/demo-session.html',out+'/demo/session/index.html');
console.log('Pages preview: '+out+'/demo/session/index.html');
