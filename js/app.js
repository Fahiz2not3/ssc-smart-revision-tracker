(function (global) {
  'use strict';

  function boot() {
    var store = global.SSCStoreFactory.createStore();
    var ui = global.SSCUIFactory.createUI(store);
    ui.init();

    // Expose handle for debugging/testing if needed
    global.__SSC_APP__ = {
      store: store,
      ui: ui
    };

    // Register Service Worker when served over http/https for full offline PWA support
    if (
      'serviceWorker' in navigator &&
      (location.protocol === 'https:' || location.protocol === 'http:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(function () {
        // Ignore registration failures in restricted environments
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
