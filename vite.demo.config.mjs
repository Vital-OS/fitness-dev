import { defineConfig } from 'vite';
import { resolve,dirname,isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import fitnessConfig from './vite.config.js';
const root=dirname(fileURLToPath(import.meta.url));
export default defineConfig(async env=>{
  // Reuse the established solo Session/Logbuch graph, aliases, React plugin,
  // static imports and Rolldown guard. Do not edit the production build.
  const config=await fitnessConfig({...env,mode:'logbuch'});
  const core=resolve(root,'src/lib/db/local/core');
  const firebaseConfig=resolve(root,'firebase.config.js');
  const isolation={
    name:'fitness-product-demo-isolation',enforce:'pre',
    resolveId(source,importer){
      if(!importer||(!source.startsWith('.')&&!isAbsolute(source)))return null;
      const target=isAbsolute(source)?source:resolve(dirname(importer.split('?')[0]),source);
      if(target===core||target===core+'.js')return resolve(root,'demo/core.js');
      if(target===firebaseConfig)return resolve(root,'demo/firebase.config.js');
      return null;
    },
  };
  return {...config,
    plugins:[isolation,...config.plugins],
    resolve:{...config.resolve,alias:{...config.resolve.alias,'@db':resolve(root,'src/lib/db/index.js'),'@firebase-config':resolve(root,'demo/firebase.config.js')}},
    define:{...config.define,'import.meta.env.VITE_SOLO_TAB':JSON.stringify('session'),'import.meta.env.VITE_POSTHOG_KEY':JSON.stringify('')},
    build:{...config.build,outDir:resolve(root,'dist-product-pages/demo/session'),emptyOutDir:true,rollupOptions:{...config.build.rollupOptions,input:resolve(root,'demo-session.html')}},
  };
});
