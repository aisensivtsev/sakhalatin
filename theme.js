// Apply the preference before CSS paints; unavailable storage is harmless.
(() => {
    let theme;
    try { theme = localStorage.getItem('theme'); } catch { /* Private browsing may deny storage. */ }
    if (theme !== 'light' && theme !== 'dark') {
        theme = window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.documentElement.dataset.theme = theme;
})();
