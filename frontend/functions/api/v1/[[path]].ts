interface Env { DB: D1Database; JWT_SECRET: string }
type Ctx = { request: Request; env: Env };
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (detail: string, status: number) => json({ detail }, status);
const enc = (v: Uint8Array) => btoa(String.fromCharCode(...v)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const dec = (v: string) => Uint8Array.from(atob(v.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-v.length%4)%4)), c=>c.charCodeAt(0));
const utf8 = new TextEncoder();
const random = (n:number) => crypto.getRandomValues(new Uint8Array(n));
async function passwordHash(password:string, salt=random(16)) {
  const key=await crypto.subtle.importKey("raw",utf8.encode(password),"PBKDF2",false,["deriveBits"]);
  const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:100000,hash:"SHA-256"},key,256);
  return {salt:enc(salt),hash:enc(new Uint8Array(bits))};
}
async function passwordMatches(password:string,salt:string,expected:string) {
  const got=await passwordHash(password,dec(salt));
  const a=dec(got.hash),b=dec(expected); if(a.length!==b.length)return false;
  let diff=0; for(let i=0;i<a.length;i++)diff|=a[i]^b[i]; return diff===0;
}
async function signToken(userId:number,secret:string) {
  const head=enc(utf8.encode(JSON.stringify({alg:"HS256",typ:"JWT"})));
  const body=enc(utf8.encode(JSON.stringify({sub:String(userId),exp:Math.floor(Date.now()/1000)+1800})));
  const input=head+"."+body;
  const key=await crypto.subtle.importKey("raw",utf8.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,utf8.encode(input));
  return input+"."+enc(new Uint8Array(sig));
}
async function readToken(request:Request,secret:string) {
  const token=request.headers.get("Authorization")?.replace(/^Bearer\s+/i,"");
  if(!token) return null;
  try {
    const [h,p,s]=token.split("."); if(!h||!p||!s)return null;
    const key=await crypto.subtle.importKey("raw",utf8.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
    const valid=await crypto.subtle.verify("HMAC",key,dec(s),utf8.encode(h+"."+p)); if(!valid)return null;
    const claims=JSON.parse(new TextDecoder().decode(dec(p)));
    if(!claims.sub||claims.exp<=Math.floor(Date.now()/1000))return null;
    return Number(claims.sub);
  } catch { return null; }
}
async function body(request:Request) { try { return await request.json() as Record<string,unknown>; } catch { return null; } }
async function userRow(db:D1Database,id:number) {
  return db.prepare("SELECT id,email,full_name FROM users WHERE id=? AND is_active=1").bind(id).first<{id:number,email:string,full_name:string}>();
}
async function handleRequest({request,env}:Ctx):Promise<Response> {
  if(request.method==="OPTIONS") return new Response(null,{status:204,headers:{"Allow":"GET,POST,OPTIONS"}});
  if(!env.DB) return fail("Database binding DB is not configured.",503);
  if(!env.JWT_SECRET || env.JWT_SECRET.length<32) return fail("API secret is not configured.",503);
  const path=new URL(request.url).pathname;
  if(path==="/api/v1/health" && request.method==="GET") return json({status:"ok",service:"my-software-api"});
  if(path==="/api/v1/auth/signup" && request.method==="POST") {
    let signupStage = "reading request";
    try {
      const data=await body(request); if(!data)return fail("Invalid JSON body",400);
      signupStage = "validating fields";
      const email=String(data.email??"").trim().toLowerCase(), name=String(data.full_name??"").trim(), password=String(data.password??"");
      if(email.length<5||email.length>320||!/^\S+@\S+\.\S+$/.test(email))return fail("Enter a valid email address",422);
      if(name.length<2||name.length>120)return fail("Full name must be 2 to 120 characters",422);
      if(password.length<10||password.length>128)return fail("Password must be 10 to 128 characters",422);
      signupStage = "checking existing account";
      const existing=await env.DB.prepare("SELECT id FROM users WHERE email=?").bind(email).first();
      if(existing)return fail("An account with this email already exists",409);
      signupStage = "creating password hash";
      const hashed=await passwordHash(password);
      signupStage = "saving account in database";
      try {
        const result=await env.DB.prepare("INSERT INTO users(email,full_name,password_salt,password_hash,is_active,created_at) VALUES(?,?,?,?,1,datetime('now'))").bind(email,name,hashed.salt,hashed.hash).run();
        return json({id:Number(result.meta.last_row_id),email,full_name:name},201);
      } catch (error) { console.error("Signup database insert failed", error); return fail("Could not create account. Please try again.",500); }
    } catch (error) {
      console.error("Signup failed during " + signupStage, error);
      const reason = error instanceof Error ? error.name + ": " + error.message.slice(0,160) : "Unknown runtime error";
      return fail("Signup failed during: " + signupStage + " (" + reason + ").",500);
    }
  }
  if(path==="/api/v1/auth/login" && request.method==="POST") {
    const data=await body(request); if(!data)return fail("Invalid JSON body",400);
    const email=String(data.email??"").trim().toLowerCase(),password=String(data.password??"");
    const row=await env.DB.prepare("SELECT id,email,full_name,password_salt,password_hash,is_active FROM users WHERE email=?").bind(email).first<{id:number,email:string,full_name:string,password_salt:string,password_hash:string,is_active:number}>();
    if(!row||!row.is_active||!await passwordMatches(password,row.password_salt,row.password_hash))return fail("Incorrect email or password",401);
    return json({access_token:await signToken(row.id,env.JWT_SECRET),token_type:"bearer",expires_in:1800,user:{id:row.id,email:row.email,full_name:row.full_name}});
  }
  if(path==="/api/v1/auth/me" && request.method==="GET") {
    const id=await readToken(request,env.JWT_SECRET); if(!id)return fail("Not authenticated",401);
    const user=await userRow(env.DB,id); return user?json(user):fail("Not authenticated",401);
  }
  if(path==="/api/v1/businesses" && (request.method==="GET"||request.method==="POST")) {
    const id=await readToken(request,env.JWT_SECRET); if(!id)return fail("Not authenticated",401);
    if(request.method==="GET") {
      const result=await env.DB.prepare("SELECT b.id,b.name,b.business_type,m.role FROM businesses b JOIN memberships m ON m.business_id=b.id WHERE m.user_id=? ORDER BY b.id DESC").bind(id).all();
      return json(result.results);
    }
    const data=await body(request); if(!data)return fail("Invalid JSON body",400);
    const name=String(data.name??"").trim(),type=String(data.business_type??"general").trim().toLowerCase();
    if(name.length<2||name.length>160)return fail("Business name must be 2 to 160 characters",422);
    if(type.length<2||type.length>40)return fail("Invalid business type",422);
    const created=await env.DB.prepare("INSERT INTO businesses(name,business_type,created_at) VALUES(?,?,datetime('now'))").bind(name,type).run();
    const businessId=Number(created.meta.last_row_id);
    await env.DB.prepare("INSERT INTO memberships(user_id,business_id,role,created_at) VALUES(?,?,'owner',datetime('now'))").bind(id,businessId).run();
    return json({id:businessId,name,business_type:type,role:"owner"},201);
  }
  return fail("Not found",404);
}


export async function onRequest(context: Ctx): Promise<Response> {
  try {
    return await handleRequest(context);
  } catch (error) {
    console.error("Unhandled API request error", error);
    return fail("The server encountered an unexpected error. Please try again.", 500);
  }
}
