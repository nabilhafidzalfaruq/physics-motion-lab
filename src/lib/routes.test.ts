import { describe, expect, it } from "vitest";
import { FLOW, href, parseRoute } from "./routes";

describe("routing", () => {
  it("setiap halaman alur dapat dicapai dari tautannya", () => {
    for (const { id } of FLOW) expect(parseRoute(href(id))).toBe(id);
  });
  it("alamat kosong atau tak dikenal kembali ke beranda", () => {
    for (const hash of ["", "#/", "#/tidak-ada"]) expect(parseRoute(hash)).toBe("beranda");
  });
});
