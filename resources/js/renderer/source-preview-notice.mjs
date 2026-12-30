export function isOriginalThemeImageFailure(target) {
    if (target?.tagName !== 'IMG') return false;
    try {
        return new URL(target.currentSrc || target.src).origin === 'https://assets-themes.contoh.io';
    } catch {
        return false;
    }
}
