import { assertEquals } from "jsr:@std/assert@1";
import { usuariosVisiveis } from "./visibilidade.ts";
// Dados fictícios: nenhuma consulta a pessoas reais.
const users = [{ id: "eu" }, { id: "colegaA" }, { id: "outraB" }, { id: "multi" }];
const base = {
  solicitanteId: "eu",
  unidades: new Map([["eu", ["A"]], ["colegaA", ["A"]], ["outraB", ["B"]], ["multi", ["A", "B"]]]),
  papeis: new Map(), telefones: new Map([["colegaA", "81999990000"]]), notas: new Map([["colegaA", "nota"]]),
};
Deno.test("não admin vê só colegas da própria unidade", () => {
  const r = usuariosVisiveis(users, { ...base, isAdmin: false });
  assertEquals(r.map(u => u.id), ["eu", "colegaA", "multi"]);
});
Deno.test("não admin não recebe telefone, notas nem unidades alheias", () => {
  const r = usuariosVisiveis(users, { ...base, isAdmin: false }) as any[];
  assertEquals(r.find(u => u.id === "colegaA").telefone, undefined);
  assertEquals(r.find(u => u.id === "colegaA").admin_notes, undefined);
  assertEquals(r.find(u => u.id === "multi").unidade_ids, ["A"]);
});
Deno.test("admin vê todos com dados completos", () => {
  const r = usuariosVisiveis(users, { ...base, isAdmin: true }) as any[];
  assertEquals(r.length, 4);
  assertEquals(r.find(u => u.id === "colegaA").telefone, "81999990000");
});
