// First-party session cookies keep desktop and Quest independent of third-party cookie settings.
const service = 'https://crystal-palace-lab-state.cluelessmagoo.chatgpt.site';
const lab = 'https://buildthesimulation.com';
const room = '/simulations/crystal-palace/';
const cookiePath = '/api/palace/';
const sessionCookie = '__Secure-palace-session', proofCookie = '__Secure-palace-login';
const proofPattern = /^[A-Za-z0-9_-]{43}$/;
const base64url = bytes => btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const cookie = (name,value,age) => name+'='+value+'; Path='+cookiePath+'; HttpOnly; Secure; SameSite=Lax; Max-Age='+age;
function cookieValue(request, name) {
  const item = (request.headers.get('Cookie') ?? '').split(';').map(v => v.trim()).find(v => v.startsWith(name+'='));
  const value = item?.slice(name.length+1);
  return proofPattern.test(value ?? '') ? value : null;
}
const reply = (text,status) => Response.json({error:text},{status,headers:{'Cache-Control':'no-store'}});
function redirect(location, cookies = []) {
  const headers = new Headers({Location:location,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'});
  for (const c of cookies) headers.append('Set-Cookie',c);
  return new Response(null,{status:303,headers});
}
export async function onRequest({request,params}) {
  const {action} = params, url = new URL(request.url);
  if (action === 'login' && request.method === 'GET') {
    if (url.origin !== lab) return redirect(lab+'/api/palace/login');
    const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
    const challenge = base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
    return redirect(service+'/authorize?challenge='+challenge,[cookie(proofCookie,verifier,600)]);
  }
  try {
    if (action === 'callback' && request.method === 'GET') {
      const code = url.searchParams.get('code'), verifier = cookieValue(request,proofCookie);
      if (!verifier || !proofPattern.test(code ?? '')) return redirect(room+'?signin=expired');
      const exchange = await fetch(service+'/exchange',{method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,verifier})});
      const token = exchange.ok && (await exchange.json()).token;
      if (!proofPattern.test(token || '')) return redirect(room+'?signin=expired',[cookie(proofCookie,'',0)]);
      return redirect(room,[cookie(proofCookie,'',0),cookie(sessionCookie,token,604800)]);
    }
    if (action !== 'world' && action !== 'logout') return reply('Unknown lab resource.',404);
    if (!(action === 'world' && ['GET','PUT'].includes(request.method)) && !(action === 'logout' && request.method === 'POST')) return reply('Method unavailable.',405);
    if (request.method !== 'GET' && (url.origin !== lab || request.headers.get('Origin') !== lab)) return reply('Open the lab to make changes.',403);
    const token = cookieValue(request,sessionCookie);
    if (request.method === 'PUT' && !token) return reply('Owner sign-in required.',401);
    const headers = new Headers();
    if (token) headers.set('Authorization','Bearer '+token);
    if (request.method === 'PUT') headers.set('Content-Type','application/json');
    const upstream = await fetch(service+'/'+action,{method:request.method,headers,body:request.method === 'PUT' ? request.body : undefined,redirect:'manual'});
    if ((upstream.status>=300 && upstream.status<400) || !upstream.headers.get('content-type')?.includes('application/json')) return reply('Saved lab unavailable.',503);
    const responseHeaders = new Headers({'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    if (action === 'logout' && upstream.ok) responseHeaders.set('Set-Cookie',cookie(sessionCookie,'',0));
    return new Response(upstream.body,{status:upstream.status,headers:responseHeaders});
  } catch { return reply('Saved lab unavailable. Try again shortly.',503); }
}
