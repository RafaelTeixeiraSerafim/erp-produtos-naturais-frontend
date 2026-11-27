import { Trash2 } from "lucide-react";
import { Button } from "./button";
export function ItemHeading({index,onRemove}:{index:number;onRemove:()=>void}) {
  return <div className="col-span-full flex items-center justify-between gap-3"><h2 className="font-semibold">Item {index+1}</h2><Button type="button" variant="ghost" size="icon" aria-label={`Remover item ${index+1}`} onClick={onRemove}><Trash2 size={16} aria-hidden="true"/></Button></div>;
}
