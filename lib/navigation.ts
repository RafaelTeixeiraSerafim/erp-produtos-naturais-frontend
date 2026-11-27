/** Match complete route segments, preferring the most specific destination. */
export function resolveRoute<T extends { href: string }>(path: string, routes: readonly T[]): T | undefined {
  return routes.filter(route => path === route.href || path.startsWith(route.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
export function routeDetail(path: string, href?: string) {
  if (!href || path === href) return "";
  if (path.endsWith("/editar")) return href === "/produtos" ? " / Editar produto" : " / Editar rascunho";
  if (path.endsWith("/nova") || path.endsWith("/novo")) {
    if (href.endsWith("/devolucoes")) return " / Nova devolução";
    if (href === "/vendas") return " / Nova venda";
    if (href === "/compras") return " / Nova compra";
    if (href === "/estoque/transferencias") return " / Nova transferência";
    if (href === "/estoque/ajustes") return " / Novo ajuste";
    if (href === "/skus") return " / Novo SKU";
    if (href === "/produtos") return " / Novo produto";
    return " / Novo registro";
  }
  return " / Detalhes";
}

export type Breadcrumb = {label:string;href?:string};
export function breadcrumbs(path:string, current:{href:string;label:string}|undefined, section:string):Breadcrumb[] {
  const result:Breadcrumb[]=[{label:section}];
  if(!current)return [...result,{label:"Página"}];
  result.push({label:current.label,...(path!==current.href?{href:current.href}:{})});
  if(path===current.href)return result;
  const rest=path.slice(current.href.length+1).split("/");
  if(rest.length>1 && !["nova","novo"].includes(rest[0]))result.push({label:"Detalhes",href:`${current.href}/${rest[0]}`});
  if(rest[1]==="recebimentos") {
    result.push({label:"Recebimentos",href:`/recebimentos?idCompra=${rest[0]}`});
    result.push({label:rest.at(-1)==="novo"?"Novo recebimento":"Detalhes do recebimento"});
  } else result.push({label:routeDetail(path,current.href).replace(/^ \/ /,"")});
  return result;
}
