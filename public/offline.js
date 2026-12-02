if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const status = document.getElementById('offline');
      navigator.serviceWorker.addEventListener('message', event => {
        if(status && event.data?.type==='offline-progress') status.textContent='오프라인 준비 '+event.data.loaded+' / '+event.data.total;
      });
      const registration = await navigator.serviceWorker.register('./sw.js');
      if(navigator.onLine) registration.update().catch(()=>{});
      await navigator.serviceWorker.ready;
      document.documentElement.dataset.offline = 'ready';
      window.dispatchEvent(new Event('offline-ready'));

    } catch {
      document.documentElement.dataset.offline = 'unavailable';
    }
  });
}
