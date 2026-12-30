import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const EDITABLE_OR_ALLOWED_SELECTOR =
  'input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"], [data-allow-copy="true"], .allow-copy';

const PROTECTED_MEDIA_SELECTOR = 'img, picture, canvas, svg, video';

function isNodeEditableOrAllowed(node: EventTarget | Node | null): boolean {
  if (!node) return false;
  const el =
    node instanceof Element
      ? node
      : node instanceof Node
        ? node.parentElement
        : null;
  if (!el) return false;
  return Boolean(el.closest(EDITABLE_OR_ALLOWED_SELECTOR));
}

function isMediaTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(PROTECTED_MEDIA_SELECTOR));
}

function isSelectionAllowed(): boolean {
  if (isNodeEditableOrAllowed(document.activeElement)) {
    return true;
  }
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) return false;
  return (
    isNodeEditableOrAllowed(selection.anchorNode) &&
    isNodeEditableOrAllowed(selection.focusNode)
  );
}

/**
 * Public-route content protection for MobileBoi.
 * Protects branding, covers, banners, rendered reader canvases, and protected text
 * against casual Save Image, right-click, drag-and-drop, and unauthorized copy/save,
 * while keeping inputs, search boxes, authorized copy buttons, accessibility, scrolling,
 * pinch-zoom, and Admin routes fully unrestricted.
 */
export function ContentProtection() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');

  useEffect(() => {
    const root = document.documentElement;
    if (isAdminRoute) {
      root.classList.remove('mb-protected');
      return;
    }

    root.classList.add('mb-protected');

    const handleContextMenu = (event: MouseEvent) => {
      if (isMediaTarget(event.target)) {
        event.preventDefault();
        return;
      }
      if (isNodeEditableOrAllowed(event.target)) {
        return;
      }
      event.preventDefault();
    };

    const handleDragStart = (event: DragEvent) => {
      if (isMediaTarget(event.target)) {
        event.preventDefault();
        return;
      }
      if (isNodeEditableOrAllowed(event.target)) {
        return;
      }
      event.preventDefault();
    };

    const handleCopyOrCut = (event: ClipboardEvent) => {
      if (isSelectionAllowed()) {
        return;
      }
      event.preventDefault();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();

      // Block Save Page shortcut on public routes
      if (key === 's') {
        event.preventDefault();
        return;
      }

      // Allow normal clipboard/select-all shortcuts inside inputs & explicitly allowed elements
      if (key === 'c' || key === 'x' || key === 'a') {
        if (
          isNodeEditableOrAllowed(event.target) ||
          isNodeEditableOrAllowed(document.activeElement) ||
          isSelectionAllowed()
        ) {
          return;
        }
        event.preventDefault();
      }
    };

    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    document.addEventListener('dragstart', handleDragStart, { capture: true });
    document.addEventListener('copy', handleCopyOrCut, { capture: true });
    document.addEventListener('cut', handleCopyOrCut, { capture: true });
    document.addEventListener('keydown', handleKeyDown, { capture: true });

    return () => {
      root.classList.remove('mb-protected');
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      document.removeEventListener('dragstart', handleDragStart, { capture: true });
      document.removeEventListener('copy', handleCopyOrCut, { capture: true });
      document.removeEventListener('cut', handleCopyOrCut, { capture: true });
      document.removeEventListener('keydown', handleKeyDown, { capture: true });
    };
  }, [isAdminRoute]);

  return null;
}
