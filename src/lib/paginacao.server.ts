/** Exportações limitadas ao período: nunca devolver silenciosamente apenas 1.000 linhas. */
export async function lerPaginas<T>(pagina:(de:number,ate:number)=>PromiseLike<{data:T[]|null;error:{message:string}|null}>) {
  const data:T[]=[];
  for(let de=0;;de+=500) {
    const r=await pagina(de,de+499);
    if(r.error) throw new Error(r.error.message);
    const linhas=r.data??[];
    data.push(...linhas);
    if(data.length>20000) throw new Error("Período muito grande para detalhar. Escolha um intervalo menor; os totais continuam completos.");
    if(linhas.length<500) return {data,error:null as {message:string}|null};
  }
}
export async function lerPorIds<T>(ids:string[],pagina:(ids:string[],de:number,ate:number)=>PromiseLike<{data:T[]|null;error:{message:string}|null}>) {
  const data:T[]=[];
  for(let i=0;i<ids.length;i+=150) {
    const lote=ids.slice(i,i+150);
    const r=await lerPaginas((de,ate)=>pagina(lote,de,ate));
    data.push(...r.data);
    if(data.length>20000) throw new Error("Período muito grande para detalhar. Escolha um intervalo menor; os totais continuam completos.");
  }
  return {data,error:null as {message:string}|null};
}
