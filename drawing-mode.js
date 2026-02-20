
// --- 드로잉 모드 토글 함수 ---
// NOTE: 이 파일의 toggleDiaryDrawing 은 script.js 의 더 상세한 버전을 덮어쓰지 않도록 비활성화되었습니다.
// script.js 에 있는 window.toggleDiaryDrawing 를 사용하세요.
/*
window.toggleDiaryDrawing = () => {
    const drawingTools = document.getElementById('diary-drawing-tools');
    const editorContainer = document.getElementById('editor-container');
    const drawingWrapper = document.getElementById('diary-drawing-scroll-wrapper');
    const modalContent = document.querySelector('.modal-content');

    if (!drawingTools || !editorContainer || !drawingWrapper) return;

    // 드로잉 모드 토글
    const isDrawingMode = !drawingTools.classList.contains('hidden');

    if (isDrawingMode) {
        // 드로잉 모드 비활성화
        drawingTools.classList.add('hidden');
        editorContainer.classList.remove('hidden');
        drawingWrapper.classList.add('hidden');
        if (modalContent) {
            modalContent.classList.remove('diary-drawing-mode-active');
        }
    } else {
        // 드로잉 모드 활성화
        drawingTools.classList.remove('hidden');
        editorContainer.classList.add('hidden');
        drawingWrapper.classList.remove('hidden');
        if (modalContent) {
            modalContent.classList.add('diary-drawing-mode-active');
        }

        // 캔버스 초기화
        setTimeout(() => {
            if (window.initDiaryCanvas) {
                window.initDiaryCanvas();
            }
        }, 100);
    }
};
*/
