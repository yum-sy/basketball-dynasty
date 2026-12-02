import {resolve} from 'node:path';
import {defineConfig} from 'vite';
export default defineConfig(({command})=>{
  if (command === 'build' && process.env.BD_PROFILE === 'historical') throw Error('Use npm run dev for the private historical data profile.');
  return {
  base:'./',
  resolve:{alias:process.env.BD_PROFILE === 'historical' ? [{find:/^\.\/profile\.js$/,replacement:resolve('.local-data/profile.js')}] : []},
  plugins:[{
    name:'install-offline-shell',apply:'build',
    transformIndexHtml(){return [{tag:'script',attrs:{src:'./offline.js',defer:true},injectTo:'head'}]}
  }]
};});
