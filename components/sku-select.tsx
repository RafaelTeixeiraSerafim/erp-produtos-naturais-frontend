"use client";
import { Children, isValidElement, useEffect, useId, useRef, useState, type ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "./ui/input";

type Props = Omit<ComponentProps<typeof Input>, "value" | "defaultValue" | "onChange"> & {
  value: string;
  onValueChange: (value: string) => void;
};
const normalize = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");

/** A single editable combobox; only choosing an option changes the saved SKU. */
export function SkuSelect({ children, value, onValueChange, id, disabled, required, name, className, ...props }: Props) {
  const generatedId = useId(), listId = `${id || generatedId}-options`;
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false), [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const options = Children.toArray(children).flatMap(child => {
    if (!isValidElement<{value?:string; children?:unknown; disabled?:boolean}>(child) || child.type !== "option" || !child.props.value) return [];
    return [{value: String(child.props.value), label: String(child.props.children ?? ""), disabled: !!child.props.disabled}];
  });
  const selected = options.find(option => option.value === value);
  const filtered = options.filter(option => normalize(option.label).includes(normalize(search)));
  const selectable = filtered.filter(option => !option.disabled);
  const activeOption = selectable[active];
  const activeIndex = filtered.findIndex(option => option.value === activeOption?.value);
  const expanded = open && !disabled;
  useEffect(() => {
    if (expanded && activeIndex >= 0) document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView?.({block:"nearest"});
  }, [expanded, activeIndex, listId]);
  function choose(next: string) {
    if (input.current?.matches(":disabled")) return;
    onValueChange(next); setOpen(false); setSearch("");
  }
  return <div className="relative min-w-0" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) { setOpen(false); setSearch(""); }
  }}>
    {name && <input type="hidden" name={name} value={value} disabled={disabled}/>}
    <Input {...props} ref={input} id={id || generatedId} className={["pr-9", className].filter(Boolean).join(" ")} role="combobox" autoComplete="off" disabled={disabled} required={required}
      aria-expanded={expanded} aria-controls={listId} aria-autocomplete="list"
      aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
      placeholder={props.placeholder || "Selecione ou busque um SKU…"}
      value={expanded ? search : selected?.label || (value ? `Indisponível: ${value} — selecione novamente` : "")}
      onFocus={() => { setOpen(true); setSearch(""); setActive(0); }}
      onClick={() => { if (!open) { setOpen(true); setSearch(""); setActive(0); } }}
      onChange={event => { setSearch(event.target.value); setOpen(true); setActive(0); }}
      onKeyDown={event => {
        if (event.key === "Escape") { if (open) event.stopPropagation(); setOpen(false); setSearch(""); }
        else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); setOpen(true);
          const step = event.key === "ArrowDown" ? 1 : -1;
          setActive(current => !open ? (step === 1 ? 0 : selectable.length - 1) : Math.max(0, Math.min(selectable.length - 1, current + step)));
        } else if (event.key === "Enter" && open) {
          event.preventDefault(); if (activeOption) choose(activeOption.value);
        }
      }}/>
    <ChevronDown size={14} aria-hidden="true" className="pointer-events-none absolute right-3 top-3.5 text-muted"/>
    {expanded && <ul id={listId} role="listbox" aria-label={props["aria-label"] || "SKUs"} className="absolute top-full z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-md border border-border bg-white py-1 shadow-lg">
      {!filtered.length && <li role="presentation" className="px-3 py-2 text-[12px] text-muted">Nenhum SKU encontrado.</li>}
      {filtered.map((option, index) => <li key={option.value} id={`${listId}-${index}`} role="option" data-value={option.value} aria-selected={value === option.value} aria-disabled={option.disabled}
        className={`cursor-pointer px-3 py-2 text-[13px] ${index === activeIndex ? "bg-[#eaf3eb]" : ""} ${option.disabled ? "opacity-50" : "hover:bg-[#eaf3eb]"}`}
        onPointerDown={event => event.preventDefault()} onClick={() => { if (!option.disabled) choose(option.value); }}>{option.label}</li>)}
    </ul>}
  </div>;
}
