// @vitest-environment jsdom
import "./setup";
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { formatDocument } from "@/lib/documents";
import { resolveRoute, routeDetail } from "@/lib/navigation";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BackLink } from "@/components/ui/back-link";
afterEach(cleanup);
it("formats documents for display without losing zeros or letters", () => {
  for (const [value, expected] of [["01234567890","012.345.678-90"],["04.252.011/0001-10","04.252.011/0001-10"],["04252011000110","04.252.011/0001-10"],["12abc34501de35","12.ABC.345/01DE-35"],["12.abc.345/01de-35","12.ABC.345/01DE-35"],[null,"—"],[undefined,"—"],["","—"],["  ","—"]]) expect(formatDocument(value)).toBe(expected);
});
it("resolves only the longest complete route segment for lists, new forms, details and edits", () => {
  const routes = ["/vendas", "/compras", "/vendas/devolucoes", "/compras/devolucoes", "/estoque", "/estoque/transferencias"].map(href=>({href}));
  for (const prefix of ["/vendas", "/compras"]) {
    for (const suffix of ["", "/nova", "/123", "/123/editar"]) {
      expect(resolveRoute(prefix+suffix,routes)?.href).toBe(prefix);
      expect(resolveRoute(prefix+"/devolucoes"+suffix,routes)?.href).toBe(prefix+"/devolucoes");
    }
    expect(resolveRoute(prefix+"-outra",routes)).toBeUndefined();
    expect(routeDetail(prefix+"/devolucoes",prefix+"/devolucoes")).toBe("");
    expect(routeDetail(prefix+"/devolucoes/nova",prefix+"/devolucoes")).toBe(" / Nova devolução");
  }
  expect(resolveRoute("/estoque/transferencias/123",routes)?.href).toBe("/estoque/transferencias");
});
it("keeps actions separate from the associated label and feedback below the input", () => {
  render(<Field label="Nome" actions={<button>Atualizar</button>}><Input/><small role="status">Carregando…</small></Field>);
  const input=screen.getByLabelText("Nome");
  expect(input.tagName).toBe("INPUT");
  expect(screen.getByRole("button").closest("label")).toBeNull();
  expect(screen.getByRole("status").closest("[data-field-header]")).toBeNull();
  expect(input.nextElementSibling).toBe(screen.getByRole("status"));
});
it("back navigation remains an accessible link styled as an outline button", () => {
  render(<BackLink href="/compras">Voltar aos pedidos</BackLink>);
  const link=screen.getByRole("link",{name:"Voltar aos pedidos"});
  expect(link).toHaveAttribute("href","/compras");
  expect(link).toHaveAttribute("data-slot","button");
  expect(link.querySelector("svg")).not.toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});
it("builds separate linked breadcrumb levels, including nested receiving creation",async()=>{
  const {breadcrumbs}=await import("@/lib/navigation");
  expect(breadcrumbs("/vendas/nova",{href:"/vendas",label:"Registros"},"Vendas")).toEqual([{label:"Vendas"},{label:"Registros",href:"/vendas"},{label:"Nova venda"}]);
  expect(breadcrumbs("/compras/123/recebimentos/novo",{href:"/compras",label:"Pedidos"},"Compras")).toEqual([{label:"Compras"},{label:"Pedidos",href:"/compras"},{label:"Detalhes",href:"/compras/123"},{label:"Recebimentos",href:"/recebimentos?idCompra=123"},{label:"Novo recebimento"}]);
});
it("paginates ten rows, preserves the last partial page and clamps invalid pages",async()=>{
  const {paginate}=await import("@/lib/pagination");const rows=Array.from({length:12},(_,index)=>index);
  expect(paginate(rows,1)).toEqual({page:1,pages:2,rows:rows.slice(0,10)});
  expect(paginate(rows,2).rows).toEqual([10,11]);
  expect(paginate(rows,99).page).toBe(2);expect(paginate(rows,-2).page).toBe(1);
  expect(paginate([],null)).toEqual({page:1,pages:1,rows:[]});
});
