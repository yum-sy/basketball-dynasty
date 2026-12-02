if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const status = document.getElementById('offline');
      navigator.serviceWorker.addEventListener('message', event => {
        if(status && event.data?.type==='offline-progress') status.textContent='오프라인 준비 '+event.data.loaded+' / '+event.data.total;
      });
      const registration = await navigator.serviceWorker.register('./sw.js');
      const notifyUpdate = () => {
        if (status && registration.waiting && navigator.serviceWorker.controller)
          status.textContent = '업데이트 준비 완료 · 모든 게임 창을 닫은 후 적용';
      };
      registration.addEventListener('updatefound', () => {
        registration.installing?.addEventListener('statechange',notifyUpdate);
      });
      await navigator.serviceWorker.ready;
      document.documentElement.dataset.offline = 'ready';
      window.dispatchEvent(new Event('offline-ready'));
      notifyUpdate();
    } catch {
      document.documentElement.dataset.offline = 'unavailable';
    }
  });
}
