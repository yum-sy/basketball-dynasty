if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      document.documentElement.dataset.offline = 'ready';
      window.dispatchEvent(new Event('offline-ready'));
    } catch {
      document.documentElement.dataset.offline = 'unavailable';
    }
  });
}
