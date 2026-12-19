/**
 * In-app replacements for window.confirm / window.alert. Browsers ignore those
 * popups when the app runs inside a sandboxed frame (for example when it is
 * hosted as an embedded page), which made "delete" buttons silently do nothing.
 * These draw a small dialog in the page instead and work everywhere.
 */

function dialog(message: string, buttons: { label: string; value: boolean; primary?: boolean }[]): Promise<boolean> {
  return new Promise((resolve) => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const overlay = document.createElement('div');
    overlay.setAttribute('role', 'presentation');
    Object.assign(overlay.style, {
      position: 'fixed', inset: '0', zIndex: '9999', display: 'grid', placeItems: 'center',
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', padding: '16px',
    });

    const box = document.createElement('div');
    box.setAttribute('role', 'alertdialog');
    box.setAttribute('aria-modal', 'true');
    Object.assign(box.style, {
      width: '100%', maxWidth: '380px', background: '#16161d', color: '#ececf1',
      border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', padding: '20px',
      boxShadow: '0 20px 60px rgba(0,0,0,0.5)', font: '14px/1.5 Inter, system-ui, sans-serif',
    });

    const text = document.createElement('p');
    text.textContent = message;
    text.id = 'lifeos-dialog-text';
    box.setAttribute('aria-describedby', text.id);
    Object.assign(text.style, { margin: '0 0 18px' });
    box.appendChild(text);

    const row = document.createElement('div');
    Object.assign(row.style, { display: 'flex', justifyContent: 'flex-end', gap: '8px' });

    const close = (value: boolean) => {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      prevFocus?.focus?.();
      resolve(value);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); }
    };

    let primaryBtn: HTMLButtonElement | null = null;
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.label;
      Object.assign(btn.style, {
        minHeight: '38px', padding: '0 14px', borderRadius: '10px', cursor: 'pointer',
        font: '600 13px Inter, system-ui, sans-serif',
        border: b.primary ? '0' : '1px solid rgba(255,255,255,0.14)',
        background: b.primary ? '#8b5cf6' : 'transparent', color: '#fff',
      });
      btn.addEventListener('click', () => close(b.value));
      row.appendChild(btn);
      if (b.primary) primaryBtn = btn;
    }
    box.appendChild(row);
    overlay.appendChild(box);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(false); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(overlay);
    (primaryBtn ?? row.querySelector('button'))?.focus();
  });
}

export function askConfirm(message: string, confirmLabel = 'Yes'): Promise<boolean> {
  return dialog(message, [
    { label: 'Cancel', value: false },
    { label: confirmLabel, value: true, primary: true },
  ]);
}

export function showNotice(message: string): Promise<void> {
  return dialog(message, [{ label: 'OK', value: true, primary: true }]).then(() => undefined);
}
