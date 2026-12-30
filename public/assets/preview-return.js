/**
 * "Kembali ke katalog" goes back to the catalog tab that opened this preview, exactly as the customer left it,
 * and closes the preview tab. Without that tab (closed, moved elsewhere, or a shared link) the link opens the catalog as usual.
 */
document.querySelectorAll('[data-catalog-return]').forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) { return; }
    const catalogTab = window.opener;
    try {
        if (!catalogTab || catalogTab.closed || catalogTab.location.pathname !== new URL(link.href).pathname) { return; }
    } catch { return; /* The opening tab has moved to another website. */ }
    event.preventDefault();
    catalogTab.focus();
    window.close();
    // A browser that refuses to close the tab still gets the customer to the catalog.
    window.setTimeout(() => { if (!window.closed) { window.location.assign(link.href); } }, 600);
}));
