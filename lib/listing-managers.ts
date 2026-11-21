export function managerNames(...values:unknown[]):string[]{
 const names=new Map<string,string>();
 for(const value of values)for(const part of String(value||'').split(/[;\n]+/)){
  const name=part.trim().replace(/\s+/g,' ');
  if(name)names.set(name.toLocaleLowerCase(),name);
 }
 return [...names.values()];
}
export function hasManager(value:unknown,name:string){return managerNames(value).some(n=>n.toLocaleLowerCase()===name.trim().toLocaleLowerCase());}

/* One spelling per person: "Zyra Libiran", "cbd zyra libiran" and "Zyra Marie Libiran" all show as the complete name. */
const nameKey=(s:string)=>s.normalize('NFKC').toLocaleLowerCase().replace(/^cbd\s+/,'').replace(/[^a-z\u00c0-\u024f ]+/g,' ').replace(/\s+/g,' ').trim();
const near=(a:string,b:string)=>{if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,miss=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue;}if(++miss>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}}return miss+(a.length-i)+(b.length-j)<=1;};
/** pool: every manager name in use, with how often it appears. Returns the complete spelling for one name. */
export function completeManagerName(name:string,pool:Map<string,number>):string{
 const k=nameKey(name);if(!k)return name.trim();const t=k.split(' ');if(t.length<2)return titleName(name);
 let best='',bestScore=-1;
 for(const [cand,count] of pool){const c=nameKey(cand).split(' ');if(c.length<2||c[c.length-1]!==t[t.length-1]||!near(c[0],t[0]))continue;
  // same surname, same (or one-letter-off) first name, and every other word of the short name is in the long one
  if(!t.slice(1,-1).every(w=>c.includes(w)))continue;const score=c.length*1000+count;if(score>bestScore){best=cand;bestScore=score;}}
 return titleName(best||name);
}
const titleName=(s:string)=>{const v=s.trim().replace(/^cbd\s+/i,'').replace(/\s+/g,' ');return v===v.toLowerCase()?v.replace(/(^|[\s'-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()):v;};
export function managerPool(values:unknown[]){const pool=new Map<string,number>();for(const v of values)for(const n of managerNames(v))if(!/^cbd\s/i.test(n))pool.set(n,(pool.get(n)||0)+1);return pool;}
export function completeManagers(value:unknown,pool:Map<string,number>):string{return managerNames(...managerNames(value).map(n=>completeManagerName(n,pool))).join('; ');}
