"use client";
// CBD Studio workspace: one-pager, property report, listing compilation,
// client requirement poster and listing poster generators.
// The tool itself is static and lives in public/cbd-studio/ (runs fully in the browser).
export default function CbdStudioWorkspace(){
 return <section className="cbd-studio-workspace" style={{display:'flex',flexDirection:'column',gap:8}}>
  <iframe
   src="/cbd-studio/index.html"
   title="CBD Studio"
   allow="clipboard-write; clipboard-read"
   style={{width:'100%',height:'calc(100vh - 150px)',minHeight:720,border:'1px solid #E6E8EE',borderRadius:16,background:'#F4F5F8'}}
  />
  <p style={{margin:0,fontSize:12,color:'#7F8498'}}>
   <a href="/cbd-studio/index.html" target="_blank" rel="noopener noreferrer">Open CBD Studio in a full tab</a> for more space.
  </p>
 </section>;
}
