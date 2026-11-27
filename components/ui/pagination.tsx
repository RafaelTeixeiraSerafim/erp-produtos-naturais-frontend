import { Button } from "./button";
export function Pagination({page,pages,count,onPageChange}:{page:number;pages:number;count:number;onPageChange:(page:number)=>void}) {
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-5 text-[12px] text-muted">
    <span>{count} registros</span><div className="flex items-center gap-3"><Button variant="outline" disabled={page<=1} onClick={()=>onPageChange(page-1)}>Anterior</Button><span>Página {page} de {pages}</span><Button variant="outline" disabled={page>=pages} onClick={()=>onPageChange(page+1)}>Próxima</Button></div>
  </div>;
}
