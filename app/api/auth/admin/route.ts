import {openAdminAccount,createProfileSession} from '@/lib/auth';
export async function POST(request:Request){
 try {
  if(request.headers.get('origin') && request.headers.get('origin')!==new URL(request.url).origin) return Response.json({error:'Invalid origin.'},{status:403});
  const body=await request.json();
  if(typeof body.code!=='string'||body.code.length>128)return Response.json({error:'Invalid admin code.'},{status:400});
  const profile=await openAdminAccount(body.code);
  if(!profile)return Response.json({error:'Incorrect admin code.'},{status:401});
  const session=await createProfileSession(profile.id);
  return Response.json({profile},{headers:{'set-cookie':session.cookie,'cache-control':'no-store'}});
 } catch { return Response.json({error:'Unable to open admin account.'},{status:500}); }
}
