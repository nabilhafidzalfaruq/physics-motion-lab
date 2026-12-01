import type { ReactNode } from "react";
import { FLOW, href, type RouteId } from "../lib/routes";

export function Layout({ route, children }: { route: RouteId; children: ReactNode }) {
  return (
    <>
      <a
        className="skip"
        href="#isi"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("isi")?.focus();
        }}
      >
        Lewati ke isi
      </a>
      <header className="topbar">
        <div className="topbar__inner">
          <a className="brand" href={href("beranda")} aria-current={route === "beranda" ? "page" : undefined}>
            <span className="brand__mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            Physics Motion Lab
          </a>
          <nav aria-label="Alur pembelajaran">
            <ol className="flownav">
              {FLOW.map((step, i) => (
                <li key={step.id}>
                  <a href={href(step.id)} aria-current={route === step.id ? "page" : undefined}>
                    <span className="flownav__num">{i + 1}</span>
                    {step.name}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      </header>
      <main id="isi" tabIndex={-1}>
        {children}
      </main>
      <footer className="footer">
        Kamera, bila dipakai, diproses di perangkat ini. Tidak ada video atau data pribadi yang dikirim ke server.
      </footer>
    </>
  );
}
