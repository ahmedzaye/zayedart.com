import {validatePublicWritings} from '../../shared/writings.mjs';

const PATH='data/writings.json';
const SHA=/^[a-f0-9]{40}$/;
const MAX_CATALOG_BYTES=4*1024*1024;

export function makeSnapshot(row) {
    return validatePublicWritings({version:1,writings:[{
        id:row.id,revision:row.revision,publishedAt:row.published_at || row.pending_at,
        title:row.title,slug:row.slug,content:row.content,excerpt:row.excerpt,category:row.category,
        tags:JSON.parse(row.tags_json),language:row.language,coverImage:row.cover_image,writtenDate:row.written_date
    } ]})[0];
}
export function sameSnapshot(left,right) {
    return Boolean(left&&right)&&JSON.stringify(left)===JSON.stringify(right);
}
export function changeCatalog(current,row,action) {
    const old=validatePublicWritings(current);
    const previous=old.find(w=>w.id===row.id);
    const snapshot=action==='publish'?makeSnapshot(row):null;
    if(action==='unpublish')return {changed:Boolean(previous),catalog:{version:1,writings:old.filter(w=>w.id!==row.id)},snapshot:null};
    if(previous&&sameSnapshot(previous,snapshot))return {changed:false,catalog:{version:1,writings:old},snapshot};
    const next={version:1,writings:[...old.filter(w=>w.id!==row.id),snapshot]};
    validatePublicWritings(next);
    return {changed:true,catalog:next,snapshot};
}
const jsonPost=body=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
export async function commitWriting(env,row,action,{gh,ghJson,HttpError,assertPending}) {
    if(env.WRITINGS_PUBLISH_ENABLED!=='1')throw new HttpError(503,'Writing publication is not enabled');
    const branch=env.GITHUB_BRANCH||'main',refPath='/git/ref/heads/'+branch.split('/').map(encodeURIComponent).join('/');
    const updatePath=refPath.replace('/git/ref/','/git/refs/');
    for(let attempt=0;attempt<3;attempt++){
        const head=(await ghJson(env,refPath)).object.sha;
        if(!SHA.test(head))throw new Error('Invalid repository head');
        const response=await gh(env,'/contents/'+PATH+'?ref='+head,{headers:{Accept:'application/vnd.github.raw+json'}});
        const raw=await response.text();
        if(new TextEncoder().encode(raw).byteLength>MAX_CATALOG_BYTES)throw new HttpError(409,'Public catalog is too large');
        let result;
        try {result=changeCatalog(JSON.parse(raw),row,action);}
        catch {throw new HttpError(409,'Public catalog or approved snapshot is invalid; inspect before retrying');}
        if(result.snapshot?.coverImage){
            const coverPath=result.snapshot.coverImage.slice(1).split('/').map(encodeURIComponent).join('/');
            let cover;
            try{cover=await ghJson(env,'/contents/'+coverPath+'?ref='+head);}
            catch(err){if(err.status===404)throw new HttpError(409,'Cover image does not exist in the publication branch');throw err;}
            if(cover.type!=='file')throw new HttpError(409,'Cover image is not a file');
        }
        if(!result.changed){await assertPending();return {commit:head,snapshot:result.snapshot};}
        const content=JSON.stringify(result.catalog,null,2)+'\n';
        if(new TextEncoder().encode(content).byteLength>MAX_CATALOG_BYTES)throw new HttpError(409,'Public catalog size limit reached');
        const commitInfo=await ghJson(env,'/git/commits/'+head);
        const blob=await ghJson(env,'/git/blobs',jsonPost({content,encoding:'utf-8'}));
        const tree=await ghJson(env,'/git/trees',jsonPost({base_tree:commitInfo.tree.sha,tree:[{path:PATH,mode:'100644',type:'blob',sha:blob.sha}]}));
        const commit=await ghJson(env,'/git/commits',jsonPost({message:'writings: '+action+' '+row.id,tree:tree.sha,parents:[head]}));
        // Verify the durable operation after reading the head and before a non-forced ref update.
        await assertPending();
        try{
            await gh(env,updatePath,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({sha:commit.sha,force:false})});
            return {commit:commit.sha,snapshot:result.snapshot};
        }catch(error){
            if(![409,422].includes(error.status))throw error;
            const latest=(await ghJson(env,refPath)).object.sha;
            if(latest===head)throw error;
            if(attempt===2)throw new HttpError(409,'Repository changed; retry the same pending action');
        }
    }
}
export async function verifyWritingPublication(env,row,{ghJson,HttpError,fetcher=fetch}) {
    if(row.pending_action||!SHA.test(row.publication_commit||''))return {status:row.pending_action?'pending':'private'};
    const origin=new URL(env.SITE_ORIGIN||'https://zayedart.com');
    if(origin.protocol!=='https:')throw new HttpError(503,'Public site must use HTTPS');
    const get=path=>fetcher(new URL(path+(path.includes('?')?'&':'?')+'t='+Date.now(),origin),{headers:{'Cache-Control':'no-cache'},cache:'no-store',redirect:'follow'});
    const version=async()=>{const r=await get('/_site/version.json');return r.ok?(await r.json()).commit:null;};
    try{
        const live=await version();
        if(!SHA.test(live||''))return {status:'pending'};
        if(live!==row.publication_commit){
            const c=await ghJson(env,'/compare/'+row.publication_commit+'...'+live);
            if(!['ahead','identical'].includes(c.status))return {status:'pending'};
        }
        const res=await get('/data/writings.json');
        if(!res.ok)return {status:'pending'};
        const catalog=validatePublicWritings(await res.json());
        const item=catalog.find(w=>w.id===row.id);
        const slug=row.publication_slug;
        if(!slug||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)||slug==='index')return {status:'pending'};
        const article=await get('/writings/'+encodeURIComponent(slug));
        if(row.status==='published'){
            const expected=validatePublicWritings({version:1,writings:[JSON.parse(row.published_snapshot)]})[0];
            if(!sameSnapshot(item,expected)||!article.ok)return {status:'pending'};
            const html=await article.text();
            if(!html.includes('<meta name="zayedart-writing" content="'+expected.id+':'+expected.revision+'">'))return {status:'pending'};
        }else{
            if(item||![404,410].includes(article.status))return {status:'pending'};
        }
        if(await version()!==live)return {status:'pending'};
        return {status:row.status==='published'?'published':'unpublished',commit:live,revision:row.published_revision,url:row.status==='published'?new URL('/writings/'+slug,origin).href:null};
    }catch{return {status:'pending'};}
}
