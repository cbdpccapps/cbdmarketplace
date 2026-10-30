export function managerNames(...values:unknown[]):string[]{
 const names=new Map<string,string>();
 for(const value of values)for(const part of String(value||'').split(/[;\n]+/)){
  const name=part.trim().replace(/\s+/g,' ');
  if(name)names.set(name.toLocaleLowerCase(),name);
 }
 return [...names.values()];
}
export function hasManager(value:unknown,name:string){return managerNames(value).some(n=>n.toLocaleLowerCase()===name.trim().toLocaleLowerCase());}
