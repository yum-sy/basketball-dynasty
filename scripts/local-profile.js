// Node 24 import hook for headless simulations on the locally generated catalog.
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
registerHooks({resolve(specifier,context,next){
  if (specifier==='./profile.js' && context.parentURL?.endsWith('/src/data.js')) {
    return {url:pathToFileURL(resolve('.local-data/profile.js')).href,shortCircuit:true};
  }
  return next(specifier,context);
}});
