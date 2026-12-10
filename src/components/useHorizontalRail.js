import { useCallback, useRef } from 'react';

/**
 * Trilho estritamente horizontal:
 * - No touch (celular/tablet), o CSS (`touch-action: pan-x` + `overflow-y: hidden`)
 *   trava o arraste apenas para esquerda/direita, sem deixar a barra ou a página
 *   se moverem para cima e para baixo.
 * - No mouse (desktop), bloqueia o arraste nativo do fantasma de link `<a>` e
 *   permite deslizar o trilho apenas na horizontal mesmo se o cursor subir/descer.
 */
export function useHorizontalRail() {
    const ref = useRef(null);
    const drag = useRef({ active: false, pointerId: null, startX: 0, scrollLeft: 0, moved: false });

    const onPointerDown = useCallback(e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        const el = ref.current;
        if (!el) return;
        drag.current = {
            active: true,
            pointerId: e.pointerId,
            startX: e.clientX,
            scrollLeft: el.scrollLeft,
            moved: false,
        };
    }, []);

    const onPointerMove = useCallback(e => {
        const state = drag.current;
        if (!state.active) return;
        const el = ref.current;
        if (!el) return;
        const dx = e.clientX - state.startX;
        if (!state.moved && Math.abs(dx) > 5) {
            state.moved = true;
            el.classList.add('is-dragging');
            try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        }
        if (state.moved) {
            el.scrollLeft = state.scrollLeft - dx;
        }
    }, []);

    const endDrag = useCallback(e => {
        const state = drag.current;
        if (!state.active) return;
        state.active = false;
        const el = ref.current;
        if (el) {
            el.classList.remove('is-dragging');
            if (e && e.pointerId != null) {
                try {
                    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
                } catch { /* ignore */ }
            }
        }
    }, []);

    const onClickCapture = useCallback(e => {
        if (drag.current.moved) {
            e.preventDefault();
            e.stopPropagation();
            drag.current.moved = false;
        }
    }, []);

    const onDragStart = useCallback(e => {
        e.preventDefault();
    }, []);

    return {
        ref,
        onPointerDown,
        onPointerMove,
        onPointerUp: endDrag,
        onPointerCancel: endDrag,
        onClickCapture,
        onDragStart,
    };
}
