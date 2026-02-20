
window.openFullScreenImage = (src) => {
    if (!src) return;
    const overlay = document.createElement('div');
    overlay.id = 'fullscreen-image-overlay';
    overlay.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.95); z-index:10000; display:flex; align-items:center; justify-content:center; cursor:zoom-out; animation: fadeIn 0.2s;';

    // Check if it is a data URL or simple path. If text, we can't show it.

    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'max-width:98%; max-height:98%; object-fit:contain; border-radius:4px; transition: transform 0.3s ease;';

    // Zoom/Pan support could be added here, but for now simple full screen

    overlay.appendChild(img);

    overlay.onclick = (e) => {
        overlay.remove();
    };

    // Close on escape
    const escHandler = (e) => {
        if (e.key === 'Escape') {
            overlay.remove();
            document.removeEventListener('keydown', escHandler);
        }
    };
    document.addEventListener('keydown', escHandler);

    document.body.appendChild(overlay);
};
