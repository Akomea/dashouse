"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navigation } from "./navigation";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    drawer.current?.close();
    const desktop = window.matchMedia("(min-width: 901px)");
    const close = () => drawer.current?.close();
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, [pathname]);

  if (pathname === "/admin") return <div className="admin-login-wrap">{children}</div>;

  function sidebar(mobile: boolean) {
    const compact = !mobile && collapsed;
    const toggle = mobile ? "Close navigation" : compact ? "Expand navigation" : "Collapse navigation";
    return (
      <div className="admin-sidebar">
        <div className="admin-brand">
          <span>Das House</span>
          <button type="button" aria-label={toggle} title={toggle}
            onClick={() => mobile ? drawer.current?.close() : setCollapsed(!collapsed)}>
            <i className={mobile ? "icon-line-cross" : "icon-line-sidebar"} aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Admin">
          {navigation.map(({ group, items }) => (
            <section key={group} aria-label={group}>
              <div className="admin-group">{group}</div>
              {items.map(({ slug, label, icon }) => (
                <Link key={slug} href={`/admin/${slug}`} aria-label={label} title={compact ? label : undefined}
                  onClick={() => drawer.current?.close()}
                  aria-current={pathname === `/admin/${slug}` ? "page" : undefined}>
                  <i className={`icon-line-${icon}`} aria-hidden="true" /><span>{label}</span>
                </Link>
              ))}
            </section>
          ))}
        </nav>
        <button className="admin-logout" type="button" aria-label="Logout" title="Logout"
          onClick={async () => {
            await fetch("/api/admin/logout", { method: "POST" });
            router.push("/admin");
          }}>
          <i className="icon-line-log-out" aria-hidden="true" /><span>Logout</span>
        </button>
      </div>
    );
  }

  return (
    <div className="admin-root" data-compact={collapsed}>
      <aside className="admin-desktop">{sidebar(false)}</aside>
      <header className="admin-mobile">
        <button type="button" aria-label="Open navigation" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()}>
          <i className="icon-line-menu" aria-hidden="true" />
        </button>
        Das House
      </header>
      <dialog className="admin-drawer" ref={drawer} aria-label="Admin navigation"
        onClick={event => { if (event.target === event.currentTarget) drawer.current?.close(); }}>
        {sidebar(true)}
      </dialog>
      <main className="admin-main">
        <div className="admin-main-content">{children}</div>
      </main>
    </div>
  );
}
