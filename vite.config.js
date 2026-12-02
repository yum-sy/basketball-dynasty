import {resolve} from 'node:path';
import {defineConfig} from 'vite';
export default defineConfig({
  base:'./',
  resolve:{alias:process.env.BD_PROFILE === 'historical' ? [{find:/^\.\/profile\.js$/,replacement:resolve('.local-data/profile.js')}] : []},
  plugins:[{
    name:'install-offline-shell',
    transformIndexHtml(){return [{tag:'script',attrs:{src:'./offline.js',defer:true},injectTo:'head'}]}
  }]
});
