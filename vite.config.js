import {resolve} from 'node:path';
import {defineConfig} from 'vite';

export default defineConfig(({command,mode})=>{
  const privateBuild=mode==='historical-local';
  const historical=privateBuild || process.env.BD_PROFILE==='historical';
  if(command==='build' && historical && !privateBuild) throw Error('Use npm run build:historical to write the private offline package.');
  return {
    base:'./',
    resolve:{alias:historical?[{find:/^\.\/profile\.js$/,replacement:resolve('.local-data/profile.js')}]:[]},
    build:{outDir:privateBuild?'.local-data/app':'dist',minify:!privateBuild},
    plugins:[{
      name:'install-offline-shell',apply:'build',
      transformIndexHtml(){return [{tag:'script',attrs:{src:'./offline.js',defer:true},injectTo:'head'}];}
    }]
  };
});
