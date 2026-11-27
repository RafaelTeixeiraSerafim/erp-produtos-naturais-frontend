import {test,expect,type Page} from "./auth-fixture";
import {waitForRecovery} from "./controls";
const id=(n:number)=>`00000000-0000-4000-8000-${String(n).padStart(12,"0")}`;
async function fixture(page:Page){
  const stores=[{id:id(1),nomeFantasia:"Centro"},{id:id(2),nomeFantasia:"Bairro"}];
  const products=Array.from({length:12},(_,index)=>({id:id(100+index),nome:`Produto ${String(index).padStart(2,"0")}`,status:"ATIVO",idCategoria:id(1)}));
  const source=(index:number,sale:boolean)=>({id:id(200+index),idLoja:id(1),nomeLoja:"Centro",status:sale?"CONCLUIDA":"RECEBIDA",legado:false,dataVenda:"2026-11-01T12:00:00Z",dataCompra:"2026-11-01T12:00:00Z",valorTotal:10,itens:[{id:id(300),idProdutoSku:id(100),nomeProduto:"Aveia",quantidade:5,quantidadeRecebida:5,quantidadeDevolvivel:5}]});
  await page.route("**/api/**",route=>{
    const [resource,key]=new URL(route.request().url()).pathname.slice(5).split("/");if(resource==="auth")return route.fallback();
    const rows:Record<string,unknown[]>={produtos:products,"produtos-sku":products.map(product=>({...product,idProduto:product.id,nomeProduto:product.nome,sku:"SKU",descricaoApresentacao:"Pacote"})),lojas:stores,categorias:[{id:id(1),nome:"Categoria"}],fornecedores:[{id:id(1),nomeFantasia:"Fornecedor"}],clientes:[{id:id(1),nome:"Cliente"}],vendas:Array.from({length:12},(_,i)=>source(i,true)),compras:Array.from({length:12},(_,i)=>source(i,false)),"recebimentos-compras":Array.from({length:12},(_,i)=>({id:id(400+i),idCompra:id(200),status:i===0?"RASCUNHO":"CONCLUIDO",dataRecebimento:"2026-11-01T12:00:00Z"}))};
    return route.fulfill({json:key?(rows[resource] as {id?:string}[]||[]).find(row=>row.id===key)||{}:rows[resource]||[]});
  });
}
test("breadcrumbs are separate levels and the product form fills the available width",async({page})=>{
  await fixture(page);await page.goto("/produtos/novo");
  const trail=page.getByRole("navigation",{name:"Caminho de navegação"});await expect(trail.locator("li")).toHaveText(["Catálogo","Produtos","Novo produto"]);
  await expect(trail.getByRole("link",{name:"Produtos",exact:true})).toHaveAttribute("href","/produtos");
  const width=await page.locator("main").evaluate(main=>main.getBoundingClientRect().width-parseFloat(getComputedStyle(main).paddingLeft)-parseFloat(getComputedStyle(main).paddingRight));
  const form=page.locator("main form");await expect(form).toBeVisible();expect(Math.abs((await form.boundingBox())!.width-width)).toBeLessThan(5);
  await page.goto("/vendas/nova");await expect(trail.locator("li")).toHaveText(["Vendas","Registros","Nova venda"]);
});
test("catalog and return-origin tables paginate ten rows and receipt tables use the shared card",async({page},info)=>{
  await fixture(page);
  for(const path of ["/produtos","/vendas/devolucoes/nova","/compras/devolucoes/nova","/recebimentos"]){
    await page.goto(path);await expect(page.locator("tbody tr")).toHaveCount(10);await page.getByRole("button",{name:"Próxima",exact:true}).click();await expect(page.locator("tbody tr")).toHaveCount(2);await expect(page.getByText("Página 2 de 2",{exact:true})).toBeVisible();
    if(path.includes("devolucoes")){await page.getByLabel("Buscar origem").fill(id(200));await expect(page.locator("tbody tr")).toHaveCount(1);await expect(page.getByText("Página 1 de 1",{exact:true})).toBeVisible();}
  }
  const table=page.locator("table");expect(await table.evaluate(node=>!!node.closest(".bg-white"))).toBe(true);
  await page.getByLabel("Status do recebimento").selectOption("RASCUNHO");await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.screenshot({path:info.outputPath("receipts-card.png"),fullPage:true});
  await page.goto("/fornecedores");const purchases=page.getByRole("link",{name:"Ver compras de Fornecedor"});await expect(purchases).toHaveAttribute("data-slot","button");await expect(purchases.locator("svg")).toHaveCount(1);
});
test("purchase, adjustment and transfer editors share item headings and compact removal with input limits",async({page},info)=>{
  await fixture(page);
  for(const path of ["/compras/nova","/estoque/ajustes/novo","/estoque/transferencias/nova"]){
    await page.goto(path);await expect(page.getByRole("heading",{name:"Item 1",exact:true})).toBeVisible();await expect(page.getByText(/^Operador:/)).toHaveCount(0);
    const quantity=page.getByLabel("Quantidade *",{exact:true});await quantity.fill("99999999999");await quantity.press("End");await quantity.pressSequentially("9");await expect(quantity).toHaveValue("99999999999");
    await quantity.fill("1,234");await quantity.press("End");await quantity.pressSequentially("5");await expect(quantity).toHaveValue("1,234");
    const trash=page.getByRole("button",{name:"Remover item 1"});await expect(trash).toHaveText("");await expect(trash.locator("svg")).toHaveCount(1);
    await page.getByRole("button",{name:"Adicionar item",exact:true}).click();await expect(page.getByRole("heading",{name:"Item 2",exact:true})).toBeVisible();await page.getByRole("button",{name:"Remover item 2"}).click();await expect(page.getByRole("heading",{name:"Item 2",exact:true})).toHaveCount(0);
    const back=page.getByRole("link",{name:"Voltar",exact:true}),save=page.getByRole("button",{name:"Salvar rascunho",exact:true});const a=await back.boundingBox(),b=await save.boundingBox();expect(a!.x+a!.width).toBeLessThanOrEqual(b!.x);
    await page.screenshot({path:info.outputPath(path.includes("ajustes")?"adjustment-items.png":path.includes("transferencias")?"transfer-items.png":"purchase-items.png"),fullPage:true});
    // A fresh context below still checks normal navigation guards through the explicit return action.
    await back.click();await page.getByRole("button",{name:"Descartar e sair"}).click();
  }
});
test("offered recovery actions have a gap without a permanent discard button",async({page})=>{
  await fixture(page);await page.goto("/compras/nova");await expect(page.getByRole("button",{name:"Descartar alterações",exact:true})).toHaveCount(0);
  await page.getByLabel("Observação",{exact:true}).fill("Cópia para recuperar");await waitForRecovery(page);await page.reload();
  const restore=page.getByRole("button",{name:"Restaurar",exact:true}),discard=page.getByRole("button",{name:"Descartar",exact:true});await expect(restore).toBeVisible();const a=await restore.boundingBox(),b=await discard.boundingBox();expect(b!.x-(a!.x+a!.width)).toBeGreaterThanOrEqual(8);
  await discard.click();await expect(page.getByLabel("Observação",{exact:true})).toHaveValue("");
});
