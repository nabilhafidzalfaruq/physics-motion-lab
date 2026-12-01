import { Component, type ReactNode } from "react";

/** Mencegah halaman kosong bila ada kesalahan tak terduga. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="notice" role="alert">
        <p>
          <strong>Halaman ini gagal ditampilkan.</strong> Muat ulang untuk mencoba lagi. Data sesi akan hilang.
        </p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Muat ulang
        </button>
      </div>
    );
  }
}
