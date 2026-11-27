"use client";
import { useRef, type ComponentProps } from "react";
import { Input } from "./input";

export function DecimalInput({ scale = 2, maxIntegerDigits = 14 - scale, allowGrouping = true, onChange, onFocus, onClick, ...props }: ComponentProps<typeof Input> & { scale?: number; maxIntegerDigits?: number; allowGrouping?: boolean }) {
  const previous = useRef(String(props.value ?? props.defaultValue ?? ""));
  return <Input {...props} inputMode="decimal" onFocus={event => {
    previous.current = event.currentTarget.value;
    if (event.currentTarget.value === "0") event.currentTarget.select();
    onFocus?.(event);
  }} onClick={event => {
    if (event.currentTarget.value === "0") event.currentTarget.select();
    onClick?.(event);
  }} onChange={event => {
    const next = allowGrouping ? event.currentTarget.value : event.currentTarget.value.replace(".", ",");
    // Keep Brazilian grouping and partially typed decimals; submission still validates the complete value.
    if (next.split(",")[0].replaceAll(".", "").replace(/^0+(?=\d)/, "").length > maxIntegerDigits || !new RegExp(`^[\\d.]*(?:,\\d{0,${scale}})?$`).test(next)) {
      event.currentTarget.value = String(props.value ?? previous.current);
      return;
    }
    event.currentTarget.value = next.replace(/^0+(?=\d)/, "");
    previous.current = event.currentTarget.value;
    onChange?.(event);
  }}/>;
}
