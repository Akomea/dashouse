import { useLayoutEffect, useRef, type ReactNode } from "react";

export function AdminDialog({ title, onDismiss, children, error }: {
  title: string;
  error?: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog className="admin-dialog" ref={dialog} aria-label={title} onCancel={onDismiss}
      onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}>
      <div className="admin-modal">
        <div className="admin-modal-header">
          <h3>{title}</h3>
          <button type="button" className="admin-modal-close" onClick={onDismiss} aria-label="Close">×</button>
        </div>
        {error && <div className="admin-alert admin-alert-danger" role="alert">{error}</div>}
        {children}
      </div>
    </dialog>
  );
}
