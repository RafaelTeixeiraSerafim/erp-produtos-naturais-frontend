// @vitest-environment jsdom
import "./setup";
import { useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SkuSelect } from "@/components/sku-select";
import { DecimalInput } from "@/components/ui/decimal-input";
import { uuid } from "@/lib/validation";
import { draftValues, salePayload } from "@/lib/sales";
import { saleDraftSchema } from "@/lib/recovery";

function Numeric({scale=2, initial=""}:{scale?:number;initial?:string}) {
  const [value,setValue]=useState(initial);
  return <DecimalInput aria-label="Valor" scale={scale} value={value} onChange={e=>setValue(e.target.value)}/>;
}
it.each([2,3,4])("blocks extra decimal places while preserving editing and grouping (%s)",scale=>{
  render(<Numeric scale={scale}/>);const input=screen.getByLabelText("Valor");
  const value="1.234,"+"5".repeat(scale);
  fireEvent.change(input,{target:{value}});expect(input).toHaveValue(value);
  fireEvent.change(input,{target:{value:value+"6"}});expect(input).toHaveValue(value);
  fireEvent.change(input,{target:{value:"-1"}});expect(input).toHaveValue(value);
  fireEvent.change(input,{target:{value:"1,"}});expect(input).toHaveValue("1,");
  fireEvent.change(input,{target:{value:""}});expect(input).toHaveValue("");
});
it("replaces an old zero on focus/click and does not produce a leading zero",()=>{
  render(<Numeric initial="0"/>);const input=screen.getByLabelText("Valor") as HTMLInputElement;
  fireEvent.focus(input);fireEvent.click(input);expect(input.selectionStart).toBe(0);expect(input.selectionEnd).toBe(1);
  fireEvent.change(input,{target:{value:"01"}});expect(input).toHaveValue("1");
  fireEvent.change(input,{target:{value:"0,25"}});expect(input).toHaveValue("0,25");
});
it("searches SKU labels in one control, selects with keyboard and preserves the selection on unmatched text",()=>{
  const onChange=vi.fn();
  function Editor(){const [value,setValue]=useState("a");return <SkuSelect aria-label="SKU" value={value} onValueChange={next=>{setValue(next);onChange(next);}}><option value="">Selecione</option><option value="a">Açúcar · Pacote · A1</option><option value="b">Chá · Granel · B2</option></SkuSelect>;}
  render(<Editor/>);const input=screen.getByRole("combobox",{name:"SKU"});
  expect(input).toHaveValue("Açúcar · Pacote · A1");expect(screen.getAllByRole("combobox")).toHaveLength(1);
  fireEvent.focus(input);fireEvent.change(input,{target:{value:"cha"}});
  expect(within(screen.getByRole("listbox")).getAllByRole("option")).toHaveLength(1);
  fireEvent.keyDown(input,{key:"Enter"});expect(onChange).toHaveBeenLastCalledWith("b");expect(input).toHaveValue("Chá · Granel · B2");
  fireEvent.change(input,{target:{value:"missing"}});expect(screen.getByText("Nenhum SKU encontrado.")).toBeVisible();
  fireEvent.keyDown(input,{key:"Escape"});expect(input).toHaveValue("Chá · Granel · B2");expect(onChange).toHaveBeenCalledTimes(1);
});
it("preserves a missing selected SKU and updates its label when the catalog is refreshed",()=>{
  const change=vi.fn();const {rerender}=render(<SkuSelect aria-label="SKU" value="b" onValueChange={change}/>);
  expect(screen.getByRole("combobox")).toHaveValue("Indisponível: b — selecione novamente");
  rerender(<SkuSelect aria-label="SKU" value="b" onValueChange={change}><option value="b">Atualizado</option></SkuSelect>);
  expect(screen.getByRole("combobox")).toHaveValue("Atualizado");expect(change).not.toHaveBeenCalled();
});
it("accepts canonical legacy UUIDs in sale payloads and their saved retry copy",()=>{
  const id="12345678-1234-1234-1234-123456789012";
  expect(uuid.safeParse(id).success).toBe(true);
  for(const invalid of ["", "not-an-id",id+"0"])expect(uuid.safeParse(invalid).success).toBe(false);
  const draft={...draftValues(),idCliente:id,idUsuario:id,idLoja:id,itens:[{idProdutoSku:id,quantidade:"1",precoUnitario:"5",desconto:""}]};
  const body=salePayload(draft);expect(body).toMatchObject({idCliente:id,itens:[{desconto:0}]});
  expect(saleDraftSchema.safeParse({...draft,pending:{key:crypto.randomUUID(),body}}).success).toBe(true);
});
it("enforces precision on uncontrolled registered inputs too",()=>{
  const change=vi.fn();render(<DecimalInput aria-label="Preço" defaultValue="12,50" onChange={change}/>);
  const input=screen.getByLabelText("Preço");fireEvent.focus(input);
  fireEvent.change(input,{target:{value:"12,501"}});expect(input).toHaveValue("12,50");expect(change).not.toHaveBeenCalled();
  fireEvent.change(input,{target:{value:"12,51"}});expect(input).toHaveValue("12,51");expect(change).toHaveBeenCalledTimes(1);
});
it("blocks integer overflow and excess dot decimals in stock inputs",()=>{
  render(<DecimalInput aria-label="Quantidade" scale={3} allowGrouping={false}/>);
  const input=screen.getByLabelText("Quantidade");
  fireEvent.change(input,{target:{value:"99999999999"}});expect(input).toHaveValue("99999999999");
  fireEvent.change(input,{target:{value:"999999999999"}});expect(input).toHaveValue("99999999999");
  fireEvent.change(input,{target:{value:"1.234"}});expect(input).toHaveValue("1,234");
  fireEvent.change(input,{target:{value:"1.2345"}});expect(input).toHaveValue("1,234");
});
