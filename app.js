const pagesBackend=document.body.dataset.backend||"";
const ownerView=!pagesBackend&&document.body.dataset.owner==="true";
let siteBanners=[],mobileBanners=[],presentation={welcome:null,bgm:null,tracks:[]},bannerIndex=-1,bannerSwap=0,wallpaperRoute="",welcomeTimer=0,welcomeStarted=false,bannerRequest=0,welcomePlayer=null,welcomeAbort=null;
const bannerMount=document.querySelector("#site-banner"),music=document.querySelector("#site-bgm"),musicToggle=document.querySelector("#bgm-toggle"),welcome=document.querySelector("#welcome-screen");

const wrenchIcon='<svg class="wrench-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.7-3.7a6 6 0 0 1-8 8L5.8 21.2a2.1 2.1 0 0 1-3-3l7.6-7.6a6 6 0 0 1 8-8z"/></svg>';
let achievements=[],news={title:"個人網站啟程",body:"這是一個全新的空間。之後會慢慢填入作品、文章，以及屬於我的故事。"};
let achievementIndex=0,achievementTimer=0,visitCount=null;
let posts=[],friendSites=[],experiences=[],thanksCards=[],cmsLoaded=false,cmsError="",cmsOwner=false;
let works=[];let siteLinks=[],canManageLinks=false;let hardwareItems=[],hardwareGroups=[];let portfolioError="";let syncStatus=null;let loaded=false;
let kinds={models:{label:"3D 建模",description:"模型渲染圖、建模截圖與細節",icon:"cube",requiresImage:true},photos:{label:"攝影",description:"照片與影像紀錄",icon:"camera",requiresImage:true},coding:{label:"程式開發",description:"程式專案、工具與原始碼",icon:"code",requiresImage:false},videos:{label:"YouTube 影片",description:"創作影片、技術紀錄與生活片段",icon:"play",requiresImage:false}};
let categoryRedirects={};
function applyCategories(data){if(Array.isArray(data.categories)&&data.categories.length)kinds=Object.fromEntries(data.categories.map(c=>[c.id,c]));categoryRedirects=data.categoryRedirects||data.redirects||{}}
function resolvedKind(id){return Object.hasOwn(kinds,id)?id:Object.hasOwn(kinds,categoryRedirects[id])?categoryRedirects[id]:Object.keys(kinds)[0]}
function isVideo(w){return w.mediaType==="video"||(!w.mediaType&&w.kind==="videos")}
const channel="https://www.youtube.com/@Rueith";
const content=document.querySelector("#content"),dialog=document.querySelector("#detail");
function esc(s){return String(s??'').replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]))}
function thumb(p){if(p.images?.length)return '<div class="thumb post-photo"><img src="'+esc(p.images[0])+'" alt="" loading="lazy"></div>';return '<div class="thumb '+(["t1","t2","t3"].includes(p.style)?p.style:"t1")+'" aria-hidden="true"><span>'+esc(p.icon||"✦")+'</span></div>'}
function postCard(p){return '<button class="post" data-post="'+esc(p.id)+'">'+thumb(p)+'<div><div class="meta">'+esc(postMeta(p))+'</div><div class="post-title">'+esc(p.title)+'</div>'+(p.description?'<p>'+esc(p.description)+'</p>':"")+'</div></button>'}
function head(en,zh,desc){return '<div class="page-head"><p class="eyebrow">'+en+'</p><h1>'+zh+'</h1><p>'+desc+'</p></div>'}
function linkDomain(url){try{return new URL(url).hostname}catch{return ""}}
function otherProfileLinks(){return siteLinks.filter(row=>String(row.url||"").replace(/\/$/,"").toLowerCase()!=="https://github.com/thomastai1006")}
function profileLinkMarkup(){
 return otherProfileLinks().map(link=>'<a class="profile-link extra-link" href="'+esc(link.url)+'" target="_blank" rel="noopener noreferrer"><span class="link-glyph" aria-hidden="true"></span><span class="extra-link-name">'+esc(link.name)+'</span><span class="extra-link-domain">'+esc(linkDomain(link.url))+'</span></a>').join("")+(canManageLinks?'<a class="profile-manage" href="/admin#site-links">＋ 管理網站連結</a>':'');
}
function aboutLinkMarkup(){const links=otherProfileLinks();return links.length?'<div class="about-links">'+links.map(link=>'<a class="secondary" href="'+esc(link.url)+'" target="_blank" rel="noopener noreferrer">'+esc(link.name)+'</a>').join("")+'</div>':''}
function updatePublicLinks(){const profile=document.querySelector("#profile-extra-links"),about=document.querySelector("#about-extra-links");if(profile)profile.innerHTML=profileLinkMarkup();if(about)about.innerHTML=aboutLinkMarkup()}
const profileIntro="一個喜歡各種事情除了讀書的高三生\n";
const aboutBio="你好！這裡是我的個人網站\n要學測了 哭啊 前frc 8584結構最c擔當\n來自嘉義\n喜歡：追vt (D2,restia)\nfps遊戲(特別是apex)\nvocaloid(DECO*27)\n電腦零組件 是個華碩校園組裝王\n建模（SW2026,autocad 2026)\nCoding(C++)\n最近在學做歌 vocaloid";
// A lightweight card wheel: only adjacent cards are visible, no perpetual animation loop.
function wheelOffset(index,selected,total,loop=false){
 let diff=index-selected;if(loop&&total>1){if(diff>total/2)diff-=total;if(diff< -total/2)diff+=total}return diff;
}
function wheelAttributes(index,selected,total,loop){
 const offset=wheelOffset(index,selected,total,loop),depth=Math.abs(offset);
 return 'data-wheel-index="'+index+'" data-active="'+String(depth===0)+'" data-neighbor="'+String(depth===1)+'" aria-hidden="'+String(depth!==0)+'" style="--wheel-y:'+offset+';--wheel-scale:'+(depth===0?1:.91)+';--wheel-z:'+(depth===0?3:depth===1?2:0)+'"';
}
function wheelMarkup(items,selected,loop,kind,renderItem){
 if(!items.length)return "";
 return '<div class="stack-wheel '+kind+'-wheel" data-wheel="'+kind+'" data-wheel-multiple="'+String(items.length>1)+'" data-wheel-loop="'+loop+'" data-wheel-current="'+selected+'" role="region" aria-label="'+(kind==="article"?"最新文章卡片，上下或左右滑動、滾輪或方向鍵切換":"成就輪播")+'" tabindex="0">'+items.map((item,i)=>'<div class="wheel-item" '+wheelAttributes(i,selected,items.length,loop)+'>'+renderItem(item,i,selected)+'</div>').join("")+'</div>';
}
function setWheelIndex(root,index){
 const items=[...root.querySelectorAll(".wheel-item")],total=items.length,loop=root.dataset.wheelLoop==="true";
 if(!total)return false;
 const selected=loop?(index%total+total)%total:Math.max(0,Math.min(total-1,index));
 if(selected===Number(root.dataset.wheelCurrent))return false;
 root.dataset.wheelCurrent=String(selected);
 items.forEach((item,i)=>{
  const offset=wheelOffset(i,selected,total,loop),depth=Math.abs(offset);
  item.dataset.active=String(depth===0);item.dataset.neighbor=String(depth===1);
  item.setAttribute("aria-hidden",String(depth!==0));item.style.setProperty("--wheel-y",offset);item.style.setProperty("--wheel-scale",depth===0?1:.91);item.style.setProperty("--wheel-z",depth===0?3:depth===1?2:0);
  const action=item.querySelector("button");if(action)action.tabIndex=depth===0?0:-1;
 });
 return true;
}
function bindWheel(root){
 if(!root||root.dataset.bound)return;root.dataset.bound="true";
 const step=dir=>setWheelIndex(root,Number(root.dataset.wheelCurrent)+dir);
 let lastWheel=0,touch=null,suppressClickUntil=0;
 root.addEventListener("wheel",e=>{
  if(root.dataset.wheel==="achievement"||e.ctrlKey||Math.abs(e.deltaY)<8)return;
  const current=Number(root.dataset.wheelCurrent),total=root.children.length,dir=Math.sign(e.deltaY);
  if(root.dataset.wheelLoop!=="true"&&(current+dir<0||current+dir>=total))return;
  if(total<2)return;e.preventDefault();if(performance.now()-lastWheel<260)return;lastWheel=performance.now();step(dir);
 },{passive:false});
 root.addEventListener("keydown",e=>{const dir=["ArrowDown","ArrowRight"].includes(e.key)?1:["ArrowUp","ArrowLeft"].includes(e.key)?-1:0;if(dir&&step(dir)){e.preventDefault();root.focus({preventScroll:true})}});
 const swipeDirection=(dx,dy)=>{const horizontal=Math.abs(dx)>=Math.abs(dy),distance=horizontal?dx:dy;return Math.abs(distance)>=30?(distance<0?1:-1):0};
 const isArticle=root.dataset.wheel==="article";
 root.addEventListener("touchstart",e=>{if(root.children.length<2||e.touches.length!==1){touch=null;return}const t=e.changedTouches[0];touch={id:t.identifier,x:t.clientX,y:t.clientY}},{passive:true});
 root.addEventListener("touchmove",e=>{if(!touch||e.touches.length!==1){touch=null;return}const t=[...e.changedTouches].find(t=>t.identifier===touch.id);if(!t)return;const dx=t.clientX-touch.x,dy=t.clientY-touch.y;if(isArticle&&Math.max(Math.abs(dx),Math.abs(dy))>10&&e.cancelable)e.preventDefault()},{passive:false});
 root.addEventListener("touchend",e=>{if(!touch)return;const t=[...e.changedTouches].find(t=>t.identifier===touch.id);if(!t)return;const dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;const dir=isArticle?swipeDirection(dx,dy):Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3?(dx<0?1:-1):0;if(dir){if(e.cancelable)e.preventDefault();suppressClickUntil=performance.now()+400;step(dir)}},{passive:false});
 root.addEventListener("touchcancel",()=>{touch=null},{passive:true});
 root.addEventListener("click",e=>{if(performance.now()<suppressClickUntil){e.preventDefault();e.stopImmediatePropagation();return}const item=e.target.closest(".wheel-item");if(item&&item.dataset.active!=="true"){e.preventDefault();e.stopPropagation();setWheelIndex(root,Number(item.dataset.wheelIndex));root.focus({preventScroll:true})}},true);

}
function articleWheel(){
 const list=posts.slice(0,5);if(!list.length)return postList(list);
 return wheelMarkup(list,0,false,"article",(item,i)=>postCard(item).replace('<button class="post"', '<button tabindex="'+(i===0?0:-1)+'" class="post"'))+(list.length>1?'<p class="article-swipe-hint">上下或左右滑動切換文章</p>':"");
}
function achievementMarkup(){
 return achievements.length?wheelMarkup(achievements,achievementIndex,true,"achievement",item=>'<article class="achievement-slide"><h3>'+esc(item.title)+'</h3>'+(item.body?'<p>'+esc(item.body)+'</p>':'')+'</article>'):'<p class="muted-note">'+esc(cmsError||(!cmsLoaded?"載入中…":"尚未新增成就"))+'</p>';
}
function achievementsPanel(){
 return '<section class="panel achievement-panel" id="home-achievements" aria-labelledby="achievement-heading"><h2 id="achievement-heading">成就</h2><div class="achievement-display" id="achievement-display" aria-live="off">'+achievementMarkup()+'</div></section>';
}
function visitPanel(){return '<section class="panel visit-panel" aria-labelledby="visit-heading" title="每次瀏覽工作階段計一次"><div><h2 id="visit-heading">累計造訪</h2></div><strong id="visit-count" aria-live="polite">'+(visitCount===null?"—":visitCount.toLocaleString("zh-TW"))+'<span> 次</span></strong></section>'}
function updateVisitPanel(){const el=document.querySelector("#visit-count");if(el)el.innerHTML=(visitCount===null?"—":visitCount.toLocaleString("zh-TW"))+'<span> 次</span>'}
function newsPanel(){return '<section class="panel news-panel" id="home-news" aria-labelledby="news-heading"><h2 class="status" id="news-heading">近期目標</h2><h3>'+esc(news.title)+'</h3><p>'+esc(news.body)+'</p></section>'}
function nextAchievementIndex(index,total){return total>0?(index+1)%total:0}
function stopAchievements(){clearInterval(achievementTimer);achievementTimer=0}
function scheduleAchievements(){
 stopAchievements();if(document.hidden||achievements.length<2||!document.querySelector("#home-achievements"))return;
 achievementTimer=setInterval(()=>{
  const wheel=document.querySelector(".achievement-wheel");
  if(!wheel){stopAchievements();return}
  achievementIndex=nextAchievementIndex(Number(wheel.dataset.wheelCurrent),achievements.length);
  setWheelIndex(wheel,achievementIndex);
 },3000);
}
function mountAchievements(){
 bindWheel(document.querySelector(".achievement-wheel"));
 scheduleAchievements();
}
function mountArticleWheel(){bindWheel(document.querySelector(".article-wheel"))}
function refreshHomeCards(){
 const achievementsMount=document.querySelector("#home-achievements"),newsMount=document.querySelector("#home-news");
 achievementIndex=0;
 if(achievementsMount)achievementsMount.outerHTML=achievementsPanel();
 if(newsMount)newsMount.outerHTML=newsPanel();
 mountAchievements();
}
document.addEventListener("visibilitychange",scheduleAchievements);
function home(){return '<section class="hero"><div class="hero-text"><p class="eyebrow typewriter"><span class="typewriter-reader">HELLO, WORLD.</span><span class="prompt" aria-hidden="true">&gt;_</span><span class="typed-line" aria-hidden="true"><span class="typed-text">HELLO, WORLD.</span><span class="typewriter-caret"></span></span></p><h1>Hi, I&#39;m <span>Rueith.</span></h1><p class="hero-slogan">比賽，就應該全心全意投入</p><p class="intro">從一個想法開始，嘗試把它變成現實。</p><div class="holiday-home-greeting">Merry Christmas!</div></div><div class="tech-art"><div class="board"><div class="radar-ring radar-outer"></div><div class="radar-ring radar-inner"></div><div class="trace trace-a"></div><div class="trace trace-b"></div><div class="trace trace-c"></div><div class="trace trace-d"></div><div class="trace trace-e"></div><div class="trace trace-f"></div><div class="trace trace-g"></div><div class="trace trace-h"></div><div class="chip-dock"></div><div class="chip-carrier"><a class="chip skill-entry" href="#skills" aria-label="開啟技能樹 Skill Tree" title="開啟技能樹"><div class="chip-frame avatar-chip-frame"><img src="/avatar.webp" alt="Rueith 的頭像" width="108" height="108"><span class="chip-scan"></span></div><span>SKILL TREE<span class="chip-light"></span></span></a></div><div class="board-dot dot-a"></div><div class="board-dot dot-b"></div><div class="board-dot dot-c"></div><div class="board-dot dot-d"></div></div></div></section><div class="dashboard"><section class="home-main-column">'+homePortfolio()+'<div class="section-head home-blog-heading"><div><p class="section-kicker">BLOG</p><h2>最新文章</h2></div><a class="link-more" href="#blog">查看所有文章</a></div><div class="posts" id="home-posts">'+articleWheel()+'</div>'+visitPanel()+'</section><aside class="sidebar">'+newsPanel()+achievementsPanel()+'<section class="panel contact-panel" aria-labelledby="contact-heading"><h2 id="contact-heading">Contact</h2><div class="contact-links"><a class="profile-link contact-link" href="https://github.com/thomastai1006" target="_blank" rel="noopener noreferrer"><span class="contact-glyph" aria-hidden="true">&gt;_</span><strong>GitHub</strong><span class="contact-handle">Rueith</span></a><a class="profile-link contact-link" href="https://www.youtube.com/@Rueith" target="_blank" rel="noopener noreferrer"><span class="contact-glyph" aria-hidden="true">▶</span><strong>YouTube</strong><span class="contact-handle">@Rueith</span></a><div id="profile-extra-links">'+profileLinkMarkup()+'</div></div></section></aside></div>'}
function about(){return head("ABOUT","關於我","一個記錄興趣、作品與成長的地方。")+'<div class="about-grid"><section class="panel about-copy"><div class="profile-row"><img class="avatar" src="./avatar.webp" alt="Rueith 的頭像"><div><h2 style="margin:0">Rueith</h2><p class="profile-intro">'+esc(profileIntro)+'</p></div></div><p class="about-bio">'+esc(aboutBio)+'</p><div class="tags"><span class="tag">#3D建模</span><span class="tag">#攝影</span><span class="tag">#程式開發</span><span class="tag">#影片</span></div></section><section class="panel about-copy"><h2>聯絡與社群</h2><p><a class="secondary" href="https://github.com/thomastai1006" target="_blank" rel="noopener noreferrer">GitHub · Rueith</a></p><p><a class="secondary youtube-button" href="https://www.youtube.com/@Rueith" target="_blank" rel="noopener noreferrer">YouTube · Rueith 叡靈</a></p><div id="about-extra-links">'+aboutLinkMarkup()+'</div><a class="secondary" href="#projects">瀏覽作品</a></section></div>'}
function kindIcon(kind){const icon=kinds[kind]?.icon||"folder";return '<span class="kind-icon '+esc(icon)+'" aria-hidden="true">'+(icon==="code"?'<span class="code-glyph">&lt;/&gt;</span>':'<i></i>')+'</span>'}
function count(kind){return works.filter(w=>w.kind===kind).length}
function homePortfolio(){return '<section class="home-portfolio"><div class="section-head"><h2>探索作品</h2></div><div class="category-grid">'+Object.entries(kinds).map(([id,k])=>'<a href="#projects/'+esc(id)+'" class="category-card" aria-label="'+esc(k.label)+'，瀏覽作品">'+kindIcon(id)+'<span class="category-compact-label" aria-hidden="true">'+esc(k.label)+'</span><div class="category-info"><h3>'+esc(k.label)+'</h3>'+(k.description?'<p>'+esc(k.description)+'</p>':'')+'</div><span class="category-count" data-kind="'+esc(id)+'">'+(loaded?count(id)+' 件':'—')+'</span></a>').join("")+'</div></section>'}
function codeStack(w){return w.stack?'<div class="project-stack"><span>'+esc(w.stack)+'</span></div>':""}
function codeArt(w){return '<div class="code-cover" aria-hidden="true">'+(kinds[w.kind]?.icon==="code"?'<span>&lt;/&gt;</span>':kindIcon(w.kind))+'</div>'}
function galleryCard(w){
 const video=isVideo(w),i=works.indexOf(w),cover=video?"https://i.ytimg.com/vi/"+w.id+"/hqdefault.jpg":w.src;
 return '<button class="gallery-card" data-work="'+i+'" aria-label="開啟 '+esc(w.title)+'"><div class="gallery-image">'+(cover?'<img src="'+esc(cover)+'" alt="'+esc(w.title)+'" loading="lazy">':codeArt(w))+(video?'<span class="video-play" aria-hidden="true">▶</span>'+(w.duration?'<span class="video-time">'+esc(w.duration)+'</span>':''):cover?'<span class="photo-open" aria-hidden="true">⤢</span>':'')+'</div><div class="gallery-text"><div class="meta">'+esc(kinds[w.kind]?.label||"作品")+'</div><h3>'+esc(w.title)+'</h3>'+codeStack(w)+(w.repoUrl?'<span class="source-badge">開源連結</span>':'')+(w.description?'<p>'+esc(w.description)+'</p>':'')+'</div></button>'
}
function continuationCard(kind){return '<article class="gallery-card continuation-card" aria-label="更多'+esc(kinds[kind].label)+'作品待續"><div class="continuation-art"><span>…</span><b>To be continued…</b></div></article>'}
function galleryBody(kind){return '<div class="media-grid">'+continuationCard(kind)+works.filter(w=>w.kind===kind).map(galleryCard).join("")+'</div>'}
function projectPage(kind){
 kind=resolvedKind(kind);if(!loaded)return head("PORTFOLIO","作品集","讀取作品中…");
 const category=kinds[kind];
 return head("PORTFOLIO","作品集","記錄不同形式的創作。")+'<div class="toolbar gallery-toolbar" aria-label="作品分類">'+Object.entries(kinds).map(([id,k])=>'<a class="filter '+(kind===id?"selected":"")+'" href="#projects/'+esc(id)+'" '+(kind===id?'aria-current="page"':'')+'>'+kindIcon(id)+'<span class="category-tab-label">'+esc(k.label)+'</span><span class="category-tab-count">'+count(id)+'</span></a>').join("")+'</div><div id="gallery-content">'+(portfolioError?'<p class="error-banner">'+esc(portfolioError)+'</p>':'')+(category.repoUrl?'<div class="category-source"><a class="secondary" href="'+esc(category.repoUrl)+'" target="_blank" rel="noopener noreferrer">分類開源網址</a></div>':'')+galleryBody(kind)+'</div>';
}
function workLinks(w){return (w.repoUrl||w.demoUrl)?'<div class="code-links">'+(w.repoUrl?'<a class="secondary" href="'+esc(w.repoUrl)+'" target="_blank" rel="noopener noreferrer">查看原始碼／開源資料</a>':'')+(w.demoUrl?'<a class="secondary" href="'+esc(w.demoUrl)+'" target="_blank" rel="noopener noreferrer">開啟展示</a>':'')+'</div>':''}
function showWork(w){
 if(!w)return;
 const target=document.querySelector("#detail-content");dialog.classList.add("media-dialog");const label=esc(kinds[w.kind]?.label||"作品");
 if(isVideo(w))target.innerHTML='<article class="article-content"><div class="video-frame"><iframe title="'+esc(w.title)+'" src="https://www.youtube-nocookie.com/embed/'+esc(w.id)+'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div><p class="meta">'+label+(w.duration?' · '+esc(w.duration):'')+'</p><h2>'+esc(w.title)+'</h2><a class="secondary youtube-button" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v='+esc(w.id)+'">在 YouTube 觀看</a>'+workLinks(w)+'</article>';
 else{const shots=[w.src,...(w.images||[])].filter(Boolean);target.innerHTML='<article class="article-content coding-detail"><p class="eyebrow">'+label+'</p><h2>'+esc(w.title)+'</h2>'+codeStack(w)+(w.description?'<p class="work-description">'+esc(w.description)+'</p>':'')+workLinks(w)+(shots.length?'<div class="lightbox-images">'+shots.map(src=>'<img src="'+esc(src)+'" alt="'+esc(w.title)+'" loading="lazy">').join("")+'</div>':'')+(w.snippet?'<section class="code-snippet"><h3>程式碼片段</h3><pre><code>'+esc(w.snippet)+'</code></pre></section>':'')+'</article>'}
 dialog.showModal()
}
function applyCms(data){if(Array.isArray(data.skills))skillBranches=data.skills;siteBanners=Array.isArray(data.banners)?data.banners:data.banner?[data.banner]:[];mobileBanners=Array.isArray(data.mobileBanners)?data.mobileBanners:[];presentation=data.presentation||{welcome:null,bgm:null,tracks:[]};renderSiteBanner();configurePresentation();posts=[...(data.posts||[])].sort((a,b)=>(b.date||"").localeCompare(a.date||""));friendSites=data.friends||[];experiences=data.experiences||[];thanksCards=data.thanks||[];achievements=data.achievements||[];achievementIndex=0;if(data.news)news=data.news;cmsOwner=ownerView&&data.canManage===true;cmsLoaded=true;cmsError="";if(Array.isArray(data.phrases)&&data.phrases.length)setTerminalPhrases(data.phrases)}
function isHome(){return !location.pathname.startsWith("/admin")&&((location.hash.slice(1)||"home").split("/")[0]==="home")}
// One fixed wallpaper, selected once per public route. Moving forward slides
// in from the right; moving back slides in from the left.
function canShowWallpaper(path=location.pathname){return !path.startsWith("/admin")}
const mobileWallpaperPreference=window.matchMedia("(max-width: 640px), (pointer: coarse) and (max-width: 950px)");
function wallpaperPool(mobile=mobileWallpaperPreference.matches){return mobile&&mobileBanners.length?mobileBanners:siteBanners}
mobileWallpaperPreference.addEventListener("change",renderSiteBanner);
const wallpaperPages=["home","about","skills","experience","projects","hardware","blog","friends","thanks","guestbook"];
function wallpaperRouteKey(hash=location.hash){return String(hash||"").replace(/^#/,"")||"home"}
function wallpaperDirection(previous,next){const a=wallpaperPages.indexOf(previous.split("/")[0]),b=wallpaperPages.indexOf(next.split("/")[0]);return a!==b&&a>=0&&b>=0?(b>a?1:-1):next.localeCompare(previous)>=0?1:-1}
function stopBanner(){clearTimeout(bannerSwap);bannerSwap=0;bannerMount.querySelectorAll("img:not(.banner-current)").forEach(img=>img.remove());const current=bannerMount.querySelector(".banner-current");if(current){current.style.transition="none";void current.offsetWidth;current.style.removeProperty("transition")}}
function randomBanner(rows){if(rows.length<2)return 0;const choices=rows.map((_,i)=>i).filter(i=>i!==bannerIndex);return choices[Math.floor(Math.random()*choices.length)]}
function pickBanner(initial,direction=1){
 const rows=wallpaperPool();
 if(bannerMount.hidden||!rows.length)return;
 const request=++bannerRequest,next=randomBanner(rows),row=rows[next],img=new Image();
 img.alt="";img.className="banner-photo";img.decoding="async";
 const show=()=>{
  if(request!==bannerRequest||bannerMount.hidden||!canShowWallpaper()||!wallpaperPool().some(b=>b.src===row.src))return;
  bannerIndex=wallpaperPool().findIndex(b=>b.src===row.src);
  const old=bannerMount.querySelector(".banner-current");
  if(initial||!old||!motionOn||document.hidden){bannerMount.replaceChildren(img);img.classList.add("banner-current")}
  else{
   stopBanner();bannerMount.style.setProperty("--wallpaper-enter",direction>0?"100%":"-100%");bannerMount.style.setProperty("--wallpaper-exit",direction>0?"-100%":"100%");
   img.classList.add("banner-enter");bannerMount.append(img);void img.offsetWidth;
   old.classList.add("banner-outgoing");old.classList.remove("banner-current");img.classList.remove("banner-enter");img.classList.add("banner-current");
   bannerSwap=setTimeout(()=>{bannerMount.querySelectorAll("img:not(.banner-current)").forEach(node=>node.remove())},820)
  }
  document.body.classList.add("wallpaper-active");
 };
 img.onload=show;img.src=row.src;
 if(img.complete&&img.naturalWidth){img.onload=null;show()}
}
function renderSiteBanner(){
 const rows=wallpaperPool(),publicPage=canShowWallpaper(),visible=publicPage&&rows.length>0,route=wallpaperRouteKey();
 document.body.classList.toggle("wallpaper-public",publicPage);
 document.body.classList.toggle("wallpaper-home",publicPage&&isHome());
 if(!visible){++bannerRequest;stopBanner();bannerMount.hidden=true;bannerMount.replaceChildren();bannerIndex=-1;wallpaperRoute="";document.body.classList.remove("wallpaper-active");return}
 const current=bannerMount.querySelector(".banner-current");
 if(!bannerMount.hidden&&current&&rows.some(row=>row.src===current.getAttribute("src"))){
  bannerIndex=rows.findIndex(row=>row.src===current.getAttribute("src"));
  if(wallpaperRoute===route)return;
  const direction=wallpaperDirection(wallpaperRoute||route,route);wallpaperRoute=route;
  if(rows.length<2)return;
  const request=++bannerRequest;
  const change=()=>{if(request===bannerRequest&&wallpaperRouteKey()===route)pickBanner(false,direction)};
  // Finish the page's own view-transition first, so its root snapshot cannot
  // obscure the independent wallpaper slide. Fast subsequent routes cancel it.
  if(currentPageTransition)currentPageTransition.finished.catch(()=>{}).finally(change);else change();
  return
 }
 ++bannerRequest;stopBanner();bannerMount.hidden=false;bannerMount.replaceChildren();bannerIndex=-1;wallpaperRoute=route;document.body.classList.remove("wallpaper-active");pickBanner(true);
}
const player=document.querySelector("#bgm-player"),musicTitle=document.querySelector("#bgm-title"),musicStatus=document.querySelector("#bgm-status"),musicVolume=document.querySelector("#bgm-volume"),volumeValue=document.querySelector("#bgm-volume-value"),prevSong=document.querySelector("#bgm-prev"),nextSong=document.querySelector("#bgm-next"),minimizePlayer=document.querySelector("#bgm-minimize");
const playShape='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l12 7-12 7z"/></svg>',pauseShape='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14m8-14v14"/></svg>';
let musicTracks=[],musicQueue=[],musicHistory=[],musicCursor=-1,musicNotice="",musicContext=null,musicGain=null,musicSrc="",musicAttempt=0,musicNeedsGesture=false,musicIntroPlayed=false;
const HOLIDAY_TRACK={src:"/holiday-theme.mp3",name:"PADORU PADORU"};
let holidayMusicState="idle",holidayMusicTimer=0;
function holidayMusicLocked(){return holidayMusicState==="pending"||holidayMusicState==="active"}
const iosAudio=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function musicPreference(){try{return localStorage.getItem("orbit-bgm")||""}catch{return ""}}
function setMusicPreference(value){try{localStorage.setItem("orbit-bgm",value)}catch{}}
function getMusicVolume(){try{const v=localStorage.getItem("orbit-bgm-volume");return v===null?35:Math.min(100,Math.max(0,Number(v)||0))}catch{return 35}}
function applyMusicVolume(userGesture=false){
 const value=Number(musicVolume.value)/100;volumeValue.textContent=musicVolume.value+"%";
 try{music.muted=false;music.volume=iosAudio&&musicGain?1:value}catch{}
 if(iosAudio&&userGesture&&!musicGain){
  try{const AudioContext=window.AudioContext||window.webkitAudioContext;if(AudioContext){const context=new AudioContext(),gain=context.createGain();gain.gain.value=value;gain.connect(context.destination);const source=context.createMediaElementSource(music);source.connect(gain);musicContext=context;musicGain=gain;music.volume=1}}catch{musicGain=null;musicContext=null}
 }
 if(musicGain){musicGain.gain.value=value;if(userGesture&&musicContext.state!=="running")musicContext.resume().catch(()=>{})}
}
musicVolume.value=String(getMusicVolume());applyMusicVolume();
function songName(row){return String(row?.name||"").replace(/\.(mp3|m4a)$/i,"")||"BGM"}
function getTracks(){return Array.isArray(presentation.tracks)?presentation.tracks:presentation.bgm?.src?[presentation.bgm]:[]}
function syncMusicButton(){
 const locked=holidayMusicLocked(),row=locked?HOLIDAY_TRACK:musicTracks.find(t=>t.src===musicSrc),empty=!locked&&!musicTracks.length,playing=!music.paused&&!music.ended&&!empty;
 player.hidden=location.pathname.startsWith("/admin");
 player.dataset.holidayMusic=locked?holidayMusicState:"off";
 player.classList.toggle("bgm-playing",playing);
 const needsFocus=!player.hidden&&!empty&&!playing&&!musicIntroPlayed&&holidayMusicState!=="pending";
 player.classList.toggle("bgm-first-play",needsFocus);
 musicTitle.textContent=row?songName(row):"尚未設定歌曲";musicTitle.title=musicTitle.textContent;
 musicToggle.innerHTML=playing?pauseShape:playShape;musicToggle.setAttribute("aria-label",playing?"暫停背景音樂":"播放背景音樂");musicToggle.title=playing?"暫停背景音樂":"播放背景音樂";musicToggle.setAttribute("aria-pressed",String(playing));
 musicStatus.textContent=empty?"尚無歌曲":musicNotice||(needsFocus?"點此播放":holidayMusicState==="pending"?"聖誕限定 · 等待開場":locked?(playing?"padoru~padoru~":"聖誕限定 · 已暫停"):(playing?(Number(musicVolume.value)===0?"音量 0%":"隨機播放中"):"已暫停"));
 musicToggle.disabled=empty||holidayMusicState==="pending";prevSong.disabled=nextSong.disabled=locked||musicTracks.length<2;musicVolume.disabled=empty;
}
function refillQueue(){musicQueue=musicTracks.map(t=>t.src);for(let i=musicQueue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[musicQueue[i],musicQueue[j]]=[musicQueue[j],musicQueue[i]]}if(musicQueue.length>1&&musicQueue[0]===musicSrc)[musicQueue[0],musicQueue[1]]=[musicQueue[1],musicQueue[0]]}
function playMusic(gesture=false){
 if(!musicSrc||(holidayMusicLocked()&&(holidayMusicState!=="active"||musicSrc!==HOLIDAY_TRACK.src)))return;
 const attempt=++musicAttempt;musicNeedsGesture=false;applyMusicVolume(gesture);musicNotice="";
 // Calling play directly during the gesture preserves Safari user activation.
 music.play().catch(error=>{if(attempt!==musicAttempt)return;musicNeedsGesture=error?.name==="NotAllowedError";musicNotice=musicNeedsGesture?"點擊播放":"無法播放，請檢查音檔網址及 CORS";syncMusicButton()});
 syncMusicButton();
}
function resumeMusicOnFirstGesture(event){
 if(!event.isTrusted||!musicNeedsGesture||musicPreference()==="off"||!musicSrc||location.pathname.startsWith("/admin"))return;
 if(event.target.closest?.("#bgm-player"))return;
 // Browsers can block autoplay until the first click/tap on the document.
 playMusic(true);
}
document.addEventListener("click",resumeMusicOnFirstGesture,true);
document.addEventListener("touchend",resumeMusicOnFirstGesture,{capture:true,passive:true});
document.addEventListener("keydown",resumeMusicOnFirstGesture,true);

function selectSong(src,autoplay=false,gesture=false){if(!src||(holidayMusicLocked()&&src!==HOLIDAY_TRACK.src))return;musicNotice="";if(musicSrc!==src){++musicAttempt;musicSrc=src;music.crossOrigin="anonymous";music.src=src}else{try{music.currentTime=0}catch{}}music.loop=false;syncMusicButton();if(autoplay)playMusic(gesture)}
function stepMusic(direction=1,gesture=false,autoplay=true){
 if(holidayMusicLocked()||!musicTracks.length)return;
 if(direction<0&&musicCursor>0){selectSong(musicHistory[--musicCursor],autoplay,gesture);return}
 if(direction>0&&musicCursor+1<musicHistory.length){selectSong(musicHistory[++musicCursor],autoplay,gesture);return}
 if(!musicQueue.length)refillQueue();
 if(musicQueue.length>1&&musicQueue[0]===musicSrc)[musicQueue[0],musicQueue[1]]=[musicQueue[1],musicQueue[0]];
 const src=musicQueue.shift();if(!src)return;
 musicHistory=musicHistory.slice(0,musicCursor+1);musicHistory.push(src);if(musicHistory.length>100)musicHistory.shift();musicCursor=musicHistory.length-1;selectSong(src,autoplay,gesture);
}
// Reserve the special song before the CMS can select an ordinary BGM.
function reserveHolidayMusic(){
 if(holidayMusicState!=="idle"||!holidayActive()||!motionOn||location.pathname.startsWith("/admin"))return;
 holidayMusicState="pending";selectSong(HOLIDAY_TRACK.src,false);syncMusicButton();
 holidayMusicTimer=setTimeout(finishHolidayMusic,Math.max(0,HOLIDAY_END-Date.now()));
}
function beginHolidayMusic(){
 if(holidayMusicState!=="pending")return;
 if(!holidayActive()){finishHolidayMusic();return}
 holidayMusicState="active";syncMusicButton();
 if(musicPreference()!=="off")playMusic(false);
}
function finishHolidayMusic(gesture=false){
 if(!holidayMusicLocked())return;
 clearTimeout(holidayMusicTimer);holidayMusicTimer=0;holidayMusicState="done";
 ++musicAttempt;musicNeedsGesture=false;musicNotice="";music.pause();musicSrc="";music.removeAttribute("src");music.load();
 musicQueue=[];musicHistory=[];musicCursor=-1;
 if(musicTracks.length)stepMusic(1,gesture===true,musicPreference()!=="off");
 else syncMusicButton();
}
function cancelPendingHolidayMusic(){if(holidayMusicState==="pending")finishHolidayMusic()}
function musicTrackEnded(){
 if(holidayMusicLocked()){if(holidayMusicState==="active"&&musicSrc===HOLIDAY_TRACK.src&&music.ended){finishHolidayMusic();if(typeof exitHolidayNow==="function")exitHolidayNow()}return}
 stepMusic(1);
}
function configurePresentation(){
 if(location.pathname.startsWith("/admin"))return;
 const next=getTracks(),changed=JSON.stringify(next)!==JSON.stringify(musicTracks);
 if(changed){musicTracks=next;musicQueue=[];musicHistory=[];musicCursor=-1;
  if(holidayMusicLocked()){syncMusicButton();return}
  if(!musicTracks.length){++musicAttempt;music.pause();musicSrc="";music.removeAttribute("src");music.load()}
  else if(!musicTracks.some(row=>row.src===musicSrc)){stepMusic(1,false,musicPreference()!=="off")}
  else{musicHistory=[musicSrc];musicCursor=0;refillQueue();musicQueue=musicQueue.filter(src=>src!==musicSrc)}
 }
 syncMusicButton();
}
function stopWelcomeMedia(){welcomePlayer?.stop();welcomePlayer=null;welcomeAbort?.abort();welcomeAbort=null}
function closeWelcome(immediate=false){
 clearTimeout(welcomeTimer);stopWelcomeMedia();if(welcome.hidden)return;
 const finish=()=>{welcome.hidden=true;welcome.classList.remove("welcome-leaving");document.body.classList.remove("welcome-open");document.querySelector("#welcome-visual").replaceChildren();syncVisualActivity()};
 if(immediate===true){finish();return}
 if(welcome.classList.contains("welcome-leaving"))return;
 welcome.classList.add("welcome-leaving");setTimeout(finish,motionOn?340:0)
}
function dismissWelcomeForNavigation(){welcomeStarted=true;closeWelcome(true)}
function showWelcome({preview=false}={}){
 // Normal navigation plays once per document. The admin can explicitly replay.
 if(!welcome.hidden||(!preview&&(welcomeStarted||location.pathname.startsWith("/admin"))))return;
 if(!preview){welcomeStarted=true;if(!motionOn)return}
 welcome.hidden=false;document.body.classList.add("welcome-open");syncVisualActivity();
 const visual=document.querySelector("#welcome-visual"),file=presentation.welcome;
 visual.innerHTML='<div class="welcome-chip" aria-hidden="true"><i></i><span>R</span></div>';
 const report=text=>{if(preview){const status=document.querySelector("#presentation-status-welcome");if(status)status.textContent=text}};
 const fallback=message=>{
  if(welcome.hidden||welcome.classList.contains("welcome-leaving"))return;
  clearTimeout(welcomeTimer);stopWelcomeMedia();
  visual.innerHTML='<div class="welcome-chip" aria-hidden="true"><i></i><span>R</span></div>';
  report(message);welcomeTimer=setTimeout(closeWelcome,2600);
 };
 if(!file?.src){fallback("尚未上傳 GIF，正在播放備用動畫。");return}
 const controller=new AbortController();welcomeAbort=controller;
 const active=()=>!controller.signal.aborted&&!welcome.hidden&&!welcome.classList.contains("welcome-leaving");
 welcomeTimer=setTimeout(()=>fallback("GIF 載入逾時，請確認檔案及網路。"),15000);
 // Load the original bytes, decode static frames and draw them ourselves.
 // This works even when the browser suppresses native animated GIF autoplay.
 (async()=>{
  try{
   const response=await fetch(file.src,{signal:controller.signal,cache:"force-cache"});
   if(!response.ok)throw new Error("GIF 檔案無法讀取");
   const gif=WelcomeGif.parse(await response.arrayBuffer());if(!active())return;
   if(gif.frames.length<2){fallback("這個 GIF 只有 1 幀，是靜態圖片；請上傳真正的動態 GIF。");return}
   const canvas=document.createElement("canvas");canvas.className="welcome-gif";canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Welcome GIF 動畫");
   // Attach the canvas before drawing; the first real frame replaces the boot chip.
   let first=true;
   welcomePlayer=WelcomeGif.player(gif,canvas,{
    onFrame(){
     if(!active()||!first)return;first=false;clearTimeout(welcomeTimer);visual.replaceChildren(canvas);
     report("GIF 已解碼："+gif.frames.length+" 幀，單輪約 "+(gif.duration/1000).toFixed(1)+" 秒。");
     const ms=Math.max(2,Math.min(10,Number(file.duration)||4))*1000;
     // If the first frame has an unusually long hold, leave time to show motion.
     welcomeTimer=setTimeout(closeWelcome,Math.max(ms,Math.min(12000,gif.frames[0].duration+400)));
    },
    onError(){if(active())fallback("GIF 畫格解碼失敗，請重新上傳有效的動態 GIF。")}
   });
  }catch(err){if(active())fallback("GIF 無法播放："+err.message)}
 })();
}
musicToggle.addEventListener("click",()=>{if(music.paused){setMusicPreference("on");playMusic(true)}else if(holidayMusicState==="active"){setMusicPreference("off");exitHolidayNow();finishHolidayMusic()}else{++musicAttempt;setMusicPreference("off");musicNeedsGesture=false;musicNotice="";music.pause();syncMusicButton()}});
prevSong.addEventListener("click",()=>{setMusicPreference("on");stepMusic(-1,true)});
nextSong.addEventListener("click",()=>{setMusicPreference("on");stepMusic(1,true)});
musicVolume.addEventListener("input",()=>{try{localStorage.setItem("orbit-bgm-volume",musicVolume.value)}catch{}applyMusicVolume(true);syncMusicButton()});
minimizePlayer.addEventListener("click",()=>{const collapsed=player.classList.toggle("bgm-collapsed");minimizePlayer.setAttribute("aria-expanded",String(!collapsed));minimizePlayer.setAttribute("aria-label",collapsed?"展開播放器":"收合播放器");minimizePlayer.title=collapsed?"展開播放器":"收合播放器";minimizePlayer.firstElementChild.textContent=collapsed?"+":"−"});
music.addEventListener("playing",()=>{musicIntroPlayed=true;musicNeedsGesture=false;musicNotice="";syncMusicButton()});music.addEventListener("play",syncMusicButton);music.addEventListener("pause",syncMusicButton);music.addEventListener("ended",musicTrackEnded);music.addEventListener("error",()=>{if(!musicSrc)return;musicNotice=holidayMusicLocked()?"聖誕歌曲無法播放，請重新整理":"無法播放此歌曲";syncMusicButton()});

const musicSeek=document.querySelector("#bgm-seek"),musicElapsed=document.querySelector("#bgm-elapsed"),musicDuration=document.querySelector("#bgm-duration");
function musicClock(seconds){if(!Number.isFinite(seconds)||seconds<0)return "0:00";const whole=Math.floor(seconds);return Math.floor(whole/60)+":"+String(whole%60).padStart(2,"0")}
function syncMusicProgress(){
 const ready=!!musicSrc&&Number.isFinite(music.duration)&&music.duration>0,elapsed=ready?Math.max(0,Math.min(music.duration,music.currentTime||0)):0;
 musicSeek.disabled=!ready;musicSeek.max=ready?String(music.duration):"1";musicSeek.value=String(elapsed);
 musicSeek.style.setProperty("--music-progress",ready?(elapsed/music.duration*100)+"%":"0%");
 musicElapsed.textContent=musicClock(elapsed);musicDuration.textContent=ready?musicClock(music.duration):"—";
 musicSeek.setAttribute("aria-valuetext",musicClock(elapsed)+" / "+(ready?musicClock(music.duration):"未知"));
}
musicSeek.addEventListener("input",()=>{if(musicSeek.disabled)return;try{music.currentTime=Number(musicSeek.value)}catch{}syncMusicProgress()});
for(const event of ["loadedmetadata","durationchange","timeupdate","seeking","emptied","ended"])music.addEventListener(event,syncMusicProgress);
syncMusicProgress();

// Limited Christmas event: expiry is absolute Taipei time, not per visitor.
const HOLIDAY_END=Date.parse("2026-12-26T00:00:00+08:00"),HOLIDAY_DURATION=30000,HOLIDAY_SOUND_CHANCE=.035,HOLIDAY_SPLIT_CHANCE=.085,HOLIDAY_SPLIT_COOLDOWN=1400;
function holidayActive(now=Date.now()){return now<HOLIDAY_END}
function holidayDecorEligible(now=Date.now(),path=location.pathname){return holidayActive(now)&&!path.startsWith("/admin")}
function mountHolidayDecorations(){
 if(!holidayDecorEligible())return;
 const body=document.body,header=document.querySelector("header"),panel=welcome.querySelector(".welcome-panel");
 if(!header||!panel)return;
 body.classList.add("holiday-season");
 const makeLights=(name,count)=>{
  const garland=document.createElement("div");garland.className="holiday-garland "+name;garland.setAttribute("aria-hidden","true");
  for(let i=0;i<count;i++){const bulb=document.createElement("i");bulb.style.setProperty("--lamp-delay",(-i*.24)+"s");garland.append(bulb)}
  return garland;
 };
 const headerLights=makeLights("holiday-header-lights",22),loadingLights=makeLights("holiday-loading-lights",26);
 header.append(headerLights);welcome.prepend(loadingLights);
 const greeting=document.createElement("p");greeting.className="holiday-loading-greeting";greeting.textContent="Merry Christmas!";
 panel.insertBefore(greeting,panel.querySelector(".welcome-progress"));
 const snow=document.createElement("div");snow.className="holiday-snow";snow.setAttribute("aria-hidden","true");
 for(let i=0;i<16;i++){
  const flake=document.createElement("i");flake.textContent=i%3===0?"❄":"•";flake.style.setProperty("--snow-x",((i*37+7)%97)+"%");flake.style.setProperty("--snow-y",((i*23+11)%95)+"%");flake.style.setProperty("--snow-size",(i%3===0?13+i%4*2:8+i%3*2)+"px");flake.style.setProperty("--snow-delay",(-i*1.73)+"s");flake.style.setProperty("--snow-duration",(13+i%5*2.1)+"s");flake.style.setProperty("--snow-drift",((i%2===0?1:-1)*(24+i%4*15))+"px");snow.append(flake)
 }
 body.append(snow);
 let cutoff=0;
 const cleanup=()=>{body.classList.remove("holiday-season","holiday-snow-paused");headerLights.remove();loadingLights.remove();greeting.remove();snow.remove();clearTimeout(cutoff);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("pageshow",refresh)};
 function refresh(){if(!holidayDecorEligible()){cleanup();return}body.classList.toggle("holiday-snow-paused",document.hidden)}
 document.addEventListener("visibilitychange",refresh);window.addEventListener("pageshow",refresh);
 cutoff=setTimeout(cleanup,Math.max(0,HOLIDAY_END-Date.now()));refresh();
}
function holidayBounceAxis(position,velocity,limit,dt){
 if(limit<=0)return [0,velocity];
 let next=position+velocity*dt;
 while(next<0||next>limit){if(next<0){next=-next;velocity=Math.abs(velocity)}else{next=2*limit-next;velocity=-Math.abs(velocity)}}
 return [next,velocity];
}
// Alternate sides, spread the starting heights, and stagger the launch without extra timers.
function holidayPlaceEntry(c,index,count,maxX,maxY,spriteWidth,roll=Math.random()){
 const direction=index%2===0?1:-1;
 c.entering=direction;c.entryWait=1.4*index/Math.max(1,count-1)+roll*.07;
 c.x=direction>0?-spriteWidth-4:maxX+spriteWidth+4;
 c.y=maxY*(.08+.78*((Math.floor(index/2)*.381966+roll*.16)%1));
 c.vx=direction*Math.abs(c.vx);c.vy=-65-roll*235;
 return c;
}
// Gravity and elastic screen-edge collisions only; sprites can pass through each other.
function holidayGravity(maxY){return Math.max(850,Math.min(1800,maxY*1.8))}
function holidayPhysics(characters,maxX,maxY,gravity,dt,exiting=false,onWall=null){
 const steps=Math.max(1,Math.ceil(dt*120)),step=dt/steps;let impacts=0;
 for(let k=0;k<steps;k++)for(const c of characters){
  const wasEntering=!!c.entering;
  if(wasEntering){
   // While approaching from outside, that side is open. Do not reflect or split
   // at the entrance until the whole sprite has passed inside the viewport.
   if(!exiting&&c.entryWait>0){c.entryWait=Math.max(0,c.entryWait-step);continue}
   c.x+=c.vx*step;
   if((c.entering>0&&c.x>=0)||(c.entering<0&&c.x<=maxX)){
    c.x=Math.min(maxX,Math.max(0,c.x));c.entering=0;
   }
  }else{
   const before=c.vx;[c.x,c.vx]=holidayBounceAxis(c.x,c.vx,maxX,step);if(maxX>0&&before*c.vx<0){impacts++;if(!exiting)onWall?.(c)}
  }
  if(!exiting&&maxY<=0){c.y=0;c.vy=0;continue}
  c.y+=c.vy*step+.5*gravity*step*step;c.vy+=gravity*step;
  if(exiting)continue; // The floor is gone: fall completely outside the screen.
  if(c.y<0){c.y=0;c.vy=Math.abs(c.vy)*.9;if(!wasEntering){impacts++;onWall?.(c)}}
  if(c.y>=maxY){
   c.y=maxY;if(!wasEntering)impacts++;
   // Maintain a playful minimum bounce height rather than eventually settling.
   const rebound=Math.sqrt(2*gravity*maxY*c.bounceHeight);
   c.vy=-Math.max(Math.abs(c.vy)*.82,rebound);
  }
 }
 return impacts;
}
// Split only on side/ceiling impacts, with a per-character cooldown and a hard cap.
function holidayCanSplit(c,now,count,limit,roll=Math.random()){
 return count<limit&&now-(c.splitAt??-Infinity)>=HOLIDAY_SPLIT_COOLDOWN&&roll<HOLIDAY_SPLIT_CHANCE;
}
function holidaySplitLimit(count,compact){return Math.min(compact?20:44,Math.max(count+4,Math.ceil(count*1.65)))}
function holidaySplitChild(c,child,now,maxX,maxY,diameter,roll=Math.random()){
 c.splitAt=child.splitAt=now;
 const direction=c.vx<0?-1:1;
 child.x=Math.min(maxX,Math.max(0,c.x+direction*diameter*.35));
 child.y=Math.min(maxY,Math.max(0,c.y+(c.y<maxY*.5?1:-1)*diameter*.24));
 child.vx=c.vx*(.78+roll*.46);child.vy=c.vy*.72+(roll<.5?-1:1)*180;
 return child;
}
function holidayTransform(c){return "translate3d("+c.x+"px,"+c.y+"px,0) scaleX("+(c.vx<0?-1:1)+")"}
// Independent chance per actual wall or floor impact; simultaneous hits are batched.
function holidaySoundChance(impacts,roll=Math.random()){return impacts>0&&roll<1-Math.pow(1-HOLIDAY_SOUND_CHANCE,impacts)}
function createHolidaySound(){
 // Source: https://www.myinstants.com/en/instant/padoru-padoruu-28168/
 // The original MP3 is hosted with the site so it doesn't depend on third-party playback.
 const AudioContext=window.AudioContext||window.webkitAudioContext;
 if(!AudioContext)return null;
 let context,gain;
 try{context=new AudioContext();gain=context.createGain();gain.connect(context.destination)}catch{return null}
 let buffer=null,voice=null,stopped=false,lastSound=-Infinity;
 const abort=new AbortController();
 function updateVolume(){gain.gain.value=Math.min(.7,Math.max(0,Number(musicVolume.value)/100)*.72)}
 updateVolume();
 function unlock(event){if(!stopped&&event.isTrusted&&context.state!=="running")context.resume().catch(()=>{})}
 const gestureEvents=["pointerup","touchend","click","keydown"];
 for(const event of gestureEvents)document.addEventListener(event,unlock,{capture:true,passive:true});
 musicVolume.addEventListener("input",updateVolume);
 fetch("/holiday-padoru.mp3",{signal:abort.signal}).then(r=>{if(!r.ok)throw new Error("Sound unavailable");return r.arrayBuffer()}).then(bytes=>context.decodeAudioData(bytes)).then(decoded=>{if(!stopped)buffer=decoded}).catch(()=>{});
 function hit(impacts,now){
  if(stopped||!buffer||context.state!=="running"||gain.gain.value<=0||voice||now-lastSound<1800||!holidaySoundChance(impacts))return;
  try{
   const source=context.createBufferSource();source.buffer=buffer;source.connect(gain);voice=source;lastSound=now;
   source.onended=()=>{if(voice===source)voice=null;source.disconnect()};source.start();return true;
  }catch{voice=null}
 }
 function stop(){
  if(stopped)return;stopped=true;abort.abort();
  for(const event of gestureEvents)document.removeEventListener(event,unlock,true);
  musicVolume.removeEventListener("input",updateVolume);
  if(voice){try{voice.stop()}catch{}voice=null}
  context.close().catch(()=>{});
 }
 return {hit,stop};
}
let holidayQueued=false,holidayObserver=null,holidayCleanup=null,holidayWaitingCleanup=null,holidayDropNow=null;
function exitHolidayNow(){holidayWaitingCleanup?.();holidayDropNow?.()}
function queueHoliday(){
 if(holidayQueued)return;
 if(!holidayActive()||!motionOn||location.pathname.startsWith("/admin")){cancelPendingHolidayMusic();return}
 holidayQueued=true;const holidaySound=createHolidaySound();
 let confirmedPlaying=false,deadline=0;
 function disconnect(){holidayObserver?.disconnect();holidayObserver=null;document.removeEventListener("visibilitychange",ready);music.removeEventListener("playing",onPlaying);music.removeEventListener("ended",ready);clearTimeout(deadline);holidayWaitingCleanup=null}
 function cancel(){disconnect();holidaySound?.stop();cancelPendingHolidayMusic()}
 function ready(){
  if(!holidayActive()||!motionOn||holidayMusicState==="done"){cancel();return}
  if(document.hidden||!welcome.hidden)return;
  if(holidayMusicState==="pending")beginHolidayMusic();
  // Autoplay may be rejected or the track may still be buffering. Wait for
  // actual media playback, rather than starting the animation on play().
  if(!confirmedPlaying||holidayMusicState!=="active"||musicSrc!==HOLIDAY_TRACK.src||music.paused||music.ended)return;
  disconnect();launchHoliday(holidaySound);
 }
 function onPlaying(){if(holidayMusicState==="active"&&musicSrc===HOLIDAY_TRACK.src){confirmedPlaying=true;ready()}}
 holidayWaitingCleanup=cancel;
 holidayObserver=new MutationObserver(ready);holidayObserver.observe(welcome,{attributes:true,attributeFilter:["hidden"]});
 music.addEventListener("playing",onPlaying);music.addEventListener("ended",ready);
 document.addEventListener("visibilitychange",ready);deadline=setTimeout(cancel,Math.max(0,HOLIDAY_END-Date.now()));ready();
}
function stopHoliday(){holidayWaitingCleanup?.();holidayCleanup?.()}
function launchHoliday(holidaySound){
 if(!holidayActive()||!motionOn){holidaySound?.stop();return}
 const source=new Image();let frame=0,timer=0,layer=null,stopped=false,last=0,start=0,maxX=0,maxY=0,diameter=0,spriteWidth=0,screenHeight=0,gravity=1000,exiting=false,characters=[],splitLimit=0,makeCharacter=null;
 const finish=()=>{
  if(stopped)return;stopped=true;cancelAnimationFrame(frame);clearTimeout(timer);holidaySound?.stop();
  window.removeEventListener("resize",measure);window.visualViewport?.removeEventListener("resize",measure);
  document.removeEventListener("visibilitychange",visibility);source.onload=source.onerror=null;layer?.remove();holidayCleanup=null;holidayDropNow=null;
 };
 holidayCleanup=finish;
 function drop(){if(stopped||exiting)return;if(!layer){finish();return}exiting=true;layer.dataset.phase="exit";holidaySound?.stop()}
 holidayDropNow=drop;
 function visibility(){if(document.hidden)finish()}
 function measure(){
  if(!layer||!characters.length)return;
  const bounds=layer.getBoundingClientRect(),size=characters[0].el.getBoundingClientRect(),oldMaxX=maxX,oldWidth=spriteWidth;
  screenHeight=bounds.height;spriteWidth=size.width;maxX=Math.max(0,bounds.width-spriteWidth);maxY=Math.max(0,screenHeight-size.height);diameter=Math.min(size.width,size.height)*.96;gravity=holidayGravity(maxY);
  for(const c of characters){
   if(c.entering>0)c.x+=oldWidth-spriteWidth;
   else if(c.entering<0)c.x+=maxX+spriteWidth-oldMaxX-oldWidth;
   else c.x=Math.min(maxX,Math.max(0,c.x));
   if(!exiting)c.y=Math.min(maxY,Math.max(0,c.y));c.el.style.transform=holidayTransform(c);
  }
 }
 function tick(now){
  if(stopped)return;
  if(!motionOn||!holidayActive()){finish();return}
  if(!exiting&&now-start>=HOLIDAY_DURATION)drop() // No change to velocity: gravity alone carries the characters out.
  // Limit movement updates to about 30 fps, with no layout reads in this loop.
  if(now-last>=30){
   const dt=Math.min(.08,(now-last)/1000);last=now;
   const wallHits=!exiting&&characters.length<splitLimit?new Set():null;
   const impacts=holidayPhysics(characters,maxX,maxY,gravity,dt,exiting,wallHits?c=>wallHits.add(c):null);
   if(layer.dataset.phase==="enter"&&characters.every(c=>!c.entering))layer.dataset.phase="bounce";
   if(wallHits)for(const c of wallHits){
    if(!holidayCanSplit(c,now,characters.length,splitLimit))continue;
    const child=holidaySplitChild(c,makeCharacter(),now,maxX,maxY,diameter);
    characters.push(child);layer.dataset.splits=String(Number(layer.dataset.splits||0)+1);
   }
   if(!exiting&&impacts&&holidaySound?.hit(impacts,now))layer.dataset.soundHits=String(Number(layer.dataset.soundHits||0)+1);
   for(const c of characters)c.el.style.transform=holidayTransform(c);
   if(exiting){characters=characters.filter(c=>{if(c.y>=screenHeight){c.el.remove();return false}return true});if(!characters.length){finish();return}}
  }
  frame=requestAnimationFrame(tick);
 }
 source.onerror=finish;
 source.onload=()=>{
  clearTimeout(timer);
  if(stopped||document.hidden||!holidayActive()||!motionOn){finish();return}
  layer=document.createElement("div");layer.id="holiday-bounce";layer.dataset.phase="enter";layer.setAttribute("aria-hidden","true");
  const compact=liteMotion||window.innerWidth<650;
  makeCharacter=()=>{
   const el=source.cloneNode(false);el.alt="";el.draggable=false;el.className="holiday-character";layer.append(el);
   const speed=(compact?215:310)+Math.random()*(compact?185:240);
   return {el,x:0,y:0,vx:(Math.random()<.5?-1:1)*speed,vy:(Math.random()-.5)*650,bounceHeight:.34+Math.random()*.38};
  };
  characters.push(makeCharacter());document.body.append(layer);measure();
  // Retain the original counts on normal screens and reduce density in tiny viewports.
  const rect=layer.getBoundingClientRect(),count=Math.max(2,Math.min(compact?14:30,Math.floor(rect.width*rect.height*.32/Math.max(1,diameter*diameter))));
  splitLimit=holidaySplitLimit(count,compact);
  while(characters.length<count)characters.push(makeCharacter());
  // All sprites start fully offscreen and fly in from alternating sides.
  characters.forEach((c,index)=>{holidayPlaceEntry(c,index,count,maxX,maxY,spriteWidth);c.el.style.transform=holidayTransform(c)});
  window.addEventListener("resize",measure,{passive:true});window.visualViewport?.addEventListener("resize",measure,{passive:true});
  document.addEventListener("visibilitychange",visibility);
  start=last=performance.now();timer=setTimeout(finish,Math.min(HOLIDAY_DURATION+8000,HOLIDAY_END-Date.now()));
  frame=requestAnimationFrame(tick);
 };
 timer=setTimeout(finish,10000);source.src="/holiday-santa.png";
}

function cmsEmpty(message){return '<div class="panel empty"><p>'+esc(cmsError||(!cmsLoaded?"載入中…":message))+'</p></div>'}
function postMeta(p){return [p.category,p.sample?"示範文章":p.date].filter(Boolean).join(" · ")}
function postList(list){return list.length?list.map(postCard).join(""):cmsEmpty("尚未發布文章")}
function cmsManageLink(kind,label){return cmsOwner?'<div class="cms-page-actions"><a class="secondary" href="/admin#cms-'+kind+'">＋ 管理'+label+'</a></div>':""}
function blog(){return head("BLOG","文章","用文字記錄生活、學習與每一次創作。")+cmsManageLink("posts","文章")+(posts.length?'<div class="toolbar" aria-label="文章分類"><button class="filter selected" data-filter="">全部</button>'+[...new Set(posts.map(p=>p.category))].map(x=>'<button class="filter" data-filter="'+esc(x)+'">'+esc(x)+'</button>').join("")+'</div>':"")+'<div id="blog-posts" class="posts">'+postList(posts)+'</div>'}
const friendApplicationTemplate="站點名稱：\n站點描述：\n站點連結：\n頭像連結：";
function friendApplication(){return '<section class="friend-application" aria-label="友站申請與規範"><div class="panel friend-apply"><h2>申請友站</h2><ol class="friend-steps"><li><strong>聯絡我</strong><p>透過首頁 Contact 與我聯絡，或在<a href="#guestbook">留言區</a>提出友站申請。</p></li><li><strong>提供網站資料</strong><p>複製以下範本，填寫你的站點資訊及公開頭像網址。</p><div class="friend-template"><label class="sr-only" for="friend-template">友站申請範本</label><textarea id="friend-template" readonly rows="4">'+esc(friendApplicationTemplate)+'</textarea><div class="friend-template-actions"><button type="button" class="secondary" id="copy-friend-template">複製範本</button><span id="friend-copy-status" role="status"></span></div></div></li><li><strong>等待確認</strong><p>確認資料與網站內容後，會將你的網站加入友站清單。</p></li></ol></div><div class="panel friend-rules"><h2>友站規範</h2><ul><li><strong>網站可正常瀏覽</strong><p>提供有效的網站及圖片連結，網站內容應可供訪客查看。</p></li><li><strong>尊重合法與安全</strong><p>不接受違法、侵權、惡意程式、色情或仇恨內容。</p></li><li><strong>友站連結維護</strong><p>若長期無法訪問、連結失效或內容違反規範，可能移除友站。</p></li><li><strong>歡迎互相連結</strong><p>也歡迎把 Rueith&#39;s Personal Website 加入你的友站清單。</p></li></ul></div></section>'}
async function copyFriendTemplate(){const field=document.querySelector("#friend-template"),status=document.querySelector("#friend-copy-status");if(!field||!status)return;try{await navigator.clipboard.writeText(field.value);status.textContent="已複製"}catch{field.focus();field.select();field.setSelectionRange(0,field.value.length);status.textContent="已選取，請手動複製"}}
function friends(){return head("FRIENDS","友站連結","收藏值得探索的個人網站，與更多創作者相遇。")+cmsManageLink("friends","友站")+'<h2 class="friend-list-heading">友站清單</h2>'+(friendSites.length?'<div class="friends-grid">'+friendSites.map(f=>'<a class="panel friend-card" href="'+esc(f.url)+'" target="_blank" rel="noopener noreferrer">'+(f.image?'<div class="friend-cover"><img src="'+esc(f.image)+'" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-friend-image></div>':'')+'<div><h2>'+esc(f.name)+'</h2><p class="meta">'+esc(linkDomain(f.url))+'</p></div><span class="friend-arrow" aria-hidden="true">↗</span>'+(f.description?'<p class="friend-description">'+esc(f.description)+'</p>':"")+'</a>').join("")+'</div>':cmsEmpty("目前沒有友站"))+friendApplication()}
function experience(){return head("EXPERIENCE","經歷","記錄我的參賽、活動、獲獎與學習歷程。")+cmsManageLink("experiences","經歷")+(experiences.length?'<div class="experience-list">'+experiences.map(item=>'<article class="panel experience-entry"><div class="experience-meta">'+(item.period?'<span class="experience-period">'+esc(item.period)+'</span>':"")+(item.category?'<span class="tag">'+esc(item.category)+'</span>':"")+'</div><h2>'+esc(item.title)+'</h2>'+(item.details?'<p class="experience-details">'+esc(item.details)+'</p>':"")+'</article>').join("")+'</div>':cmsEmpty("尚未新增經歷"))}
async function loadCms(){reserveHolidayMusic();try{applyCms(await api("/api/content"))}catch{cmsLoaded=true;cmsError="暫時無法載入內容，請稍後重新整理。"}if(location.pathname==="/admin")return;showWelcome();queueHoliday();const page=(location.hash.slice(1)||"home").split("/")[0];if(page==="home"){const el=document.querySelector("#home-posts");if(el){el.innerHTML=articleWheel();mountArticleWheel();refreshHomeCards();observeReveals()}}else if(["blog","friends","experience","skills","thanks"].includes(page)){if(page==="skills"&&(currentPageTransition||currentSkillFlight)){const pending=currentPageTransition?.finished||currentSkillFlight?.flight.finished;pending?.catch(()=>{}).finally(()=>{if((location.hash.slice(1)||"home").split("/")[0]==="skills")render(true)})}else render(true)}}
function thanks(){return '<div class="page-head"><p class="eyebrow">SPECIAL THANKS</p><h1>特別感謝</h1></div>'+cmsManageLink("thanks","特別感謝")+(thanksCards.length?'<div class="thanks-grid">'+thanksCards.map(item=>'<article class="panel thanks-card">'+(item.image?'<div class="thanks-photo"><img src="'+esc(item.image)+'" alt="'+esc(item.title)+'" loading="lazy" decoding="async"></div>':"")+'<div class="thanks-copy"><h2>'+esc(item.title)+'</h2><p>'+esc(item.body)+'</p></div></article>').join("")+'</div>':"")}
function guestbook(){return head("GUESTBOOK","留言區","想打聲招呼、分享想法或交流作品？歡迎在這裡留言。")+'<div id="guestbook-content" aria-live="polite"><div class="panel empty"><p>正在載入留言…</p></div></div>'}
function commentList(comments){return comments.length?comments.map(row=>'<article class="panel guest-comment"><div class="guest-comment-head"><strong><span class="comment-avatar" aria-hidden="true">'+esc(Array.from(row.name)[0]||"?")+'</span>'+esc(row.name)+'</strong><time datetime="'+esc(row.createdAt)+'">'+esc(formatTime(row.createdAt))+'</time></div><p>'+esc(row.message)+'</p></article>').join(""):'<div class="panel empty"><p>目前還沒有留言，歡迎成為第一位留言的人。</p></div>'}
async function loadGuestbook(){
 const mount=document.querySelector("#guestbook-content");if(!mount)return;
 try{
  const data=await api("/api/guestbook");if(!mount.isConnected)return;
  mount.innerHTML=(ownerView&&data.canManage?'<div class="cms-page-actions"><a class="secondary" href="/admin#comment-admin">管理留言</a></div>':"")+'<div class="guestbook-grid"><section class="panel guest-form-panel"><h2>留下訊息</h2>'+'<form id="guest-form" class="guest-form"><label for="guest-name">暱稱</label><input id="guest-name" name="name" maxlength="40" required placeholder="顯示於網站的名稱"><label for="guest-message">留言</label><textarea id="guest-message" name="message" maxlength="1000" rows="5" required placeholder="想說些什麼？"></textarea><p class="muted-note">不需登入。留言經管理員審核後公開，請勿填寫私人聯絡資料。</p><button class="primary" type="submit" id="guest-submit">送出留言</button><p class="form-message" id="guest-message-status" role="status"></p></form>'+'</section><section><div class="section-head"><h2>訪客留言 <span class="meta">'+data.comments.length+' 則</span></h2></div><div class="guest-comment-list">'+commentList(data.comments)+'</div></section></div>';
  const form=mount.querySelector("#guest-form");if(form)form.addEventListener("submit",async event=>{
   event.preventDefault();const btn=form.querySelector("#guest-submit"),msg=form.querySelector("#guest-message-status");btn.disabled=true;msg.classList.remove("error-banner");msg.textContent="正在送出…";
   try{await api("/api/guestbook",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});form.reset();msg.textContent="留言已送出，等待管理員審核。謝謝你的留言！"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner")}finally{btn.disabled=false}
  });
 }catch(e){if(mount.isConnected)mount.innerHTML='<div class="panel error-banner">'+esc(e.message)+'</div>'}
}
let phraseDraft=[],adminComments=[];
function phraseRows(){return phraseDraft.map((phrase,i)=>'<div class="phrase-row"><label for="phrase-'+i+'" class="phrase-order">短語 '+(i+1)+'</label><input id="phrase-'+i+'" type="text" value="'+esc(phrase)+'" data-phrase-input="'+i+'" maxlength="64" required placeholder="輸入短語（最多 32 字）"><div class="phrase-actions"><button class="secondary" type="button" data-phrase-action="up" data-index="'+i+'"'+(i===0?" disabled":"")+'>上移</button><button class="secondary" type="button" data-phrase-action="down" data-index="'+i+'"'+(i===phraseDraft.length-1?" disabled":"")+'>下移</button><button class="danger" type="button" data-phrase-action="remove" data-index="'+i+'"'+(phraseDraft.length===1?" disabled":"")+'>移除</button></div></div>').join("")}
function phraseManager(){return '<section id="phrase-admin" class="panel admin-panel"><div class="section-head"><div><h2>首頁短語管理</h2><p>依下方順序輪播，支援中英文。每句最多 32 字，至少保留一句。</p></div><a class="link-more" href="/#home">查看首頁</a></div><form id="phrase-form"><div id="phrase-rows">'+phraseRows()+'</div><div class="phrase-form-actions"><button class="secondary" type="button" id="phrase-add"'+(phraseDraft.length>=30?" disabled":"")+'>＋ 新增短語</button><button type="submit" class="primary" id="phrase-save">儲存短語</button></div><p class="form-message" id="phrase-status" role="status"></p></form></section>'}
function refreshPhraseRows(){document.querySelector("#phrase-rows").innerHTML=phraseRows();document.querySelector("#phrase-add").disabled=phraseDraft.length>=30}
function mountPhraseManager(){
 const form=document.querySelector("#phrase-form");
 form.addEventListener("input",event=>{const input=event.target.closest("[data-phrase-input]");if(input)phraseDraft[Number(input.dataset.phraseInput)]=input.value});
 form.addEventListener("click",event=>{const btn=event.target.closest("button");if(!btn)return;if(btn.id==="phrase-add"){if(phraseDraft.length<30){phraseDraft.push("");refreshPhraseRows();document.querySelector("#phrase-"+(phraseDraft.length-1)).focus()}return}const i=Number(btn.dataset.index),action=btn.dataset.phraseAction;if(action==="remove"&&phraseDraft.length>1)phraseDraft.splice(i,1);else if(action==="up"&&i>0)[phraseDraft[i-1],phraseDraft[i]]=[phraseDraft[i],phraseDraft[i-1]];else if(action==="down"&&i<phraseDraft.length-1)[phraseDraft[i+1],phraseDraft[i]]=[phraseDraft[i],phraseDraft[i+1]];else return;refreshPhraseRows()});
 form.addEventListener("submit",async event=>{
  event.preventDefault();const btn=document.querySelector("#phrase-save"),msg=document.querySelector("#phrase-status");
  if(phraseDraft.some(line=>!line.trim()||Array.from(line.trim()).length>32)){msg.textContent="請確認每句短語有 1 至 32 個字。";msg.classList.add("error-banner");return}
  const controls=[...form.querySelectorAll("input,button")],disabled=controls.map(el=>el.disabled);controls.forEach(el=>el.disabled=true);msg.classList.remove("error-banner");msg.textContent="儲存中…";
  try{const data=await api("/api/admin/phrases",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({phrases:phraseDraft})});setTerminalPhrases(data.phrases);phraseDraft=[...data.phrases];msg.textContent="已儲存，首頁輪播已更新。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner")}finally{controls.forEach((el,i)=>el.disabled=disabled[i]);refreshPhraseRows()}
 });
}
const commentStatus={pending:"待審核",approved:"已顯示",hidden:"已隱藏"};
function commentAdminList(){const rows=[...adminComments].sort((a,b)=>Number(b.status==="pending")-Number(a.status==="pending")||b.createdAt.localeCompare(a.createdAt));return rows.length?rows.map(row=>'<article class="comment-admin-row"><div class="guest-comment-head"><strong>'+esc(row.name)+'</strong><time>'+esc(formatTime(row.createdAt))+'</time><span class="comment-status '+esc(row.status)+'">'+esc(commentStatus[row.status]||"未知狀態")+'</span></div><p>'+esc(row.message)+'</p><div class="admin-row-actions">'+(row.status!=="approved"?'<button class="secondary" type="button" data-comment-action="approved" data-comment-id="'+esc(row.id)+'">核准顯示</button>':'')+(row.status!=="hidden"?'<button class="secondary" type="button" data-comment-action="hidden" data-comment-id="'+esc(row.id)+'">隱藏</button>':'')+'<button class="danger" type="button" data-comment-action="delete" data-comment-id="'+esc(row.id)+'">刪除</button></div></article>').join(""):'<p class="muted-note">尚無留言。</p>'}
function commentManager(){return '<section id="comment-admin" class="panel admin-panel"><div class="section-head"><div><h2>留言管理 <span id="pending-count" class="meta">'+adminComments.filter(c=>c.status==="pending").length+' 則待審核</span></h2><p>核准留言後會顯示於留言區，亦可隱藏或刪除。</p></div><a class="link-more" href="/#guestbook">查看留言區</a></div><p class="form-message" id="comment-admin-status" role="status"></p><div id="comment-admin-list">'+commentAdminList()+'</div></section>'}
function mountCommentManager(){
 const list=document.querySelector("#comment-admin-list");list.addEventListener("click",async event=>{
  const btn=event.target.closest("button[data-comment-action]");if(!btn)return;
  const id=btn.dataset.commentId,action=btn.dataset.commentAction,row=adminComments.find(c=>c.id===id);if(!row)return;
  if(action==="delete"&&!confirm("確定刪除這則留言？"))return;
  const msg=document.querySelector("#comment-admin-status"),controls=[...list.querySelectorAll("button")];controls.forEach(b=>b.disabled=true);msg.classList.remove("error-banner");
  try{const path="/api/admin/comments/"+id;if(action==="delete"){await api(path,{method:"DELETE"});adminComments=adminComments.filter(c=>c.id!==id)}else{const {comment}=await api(path,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({status:action})});adminComments=adminComments.map(c=>c.id===id?comment:c)}list.innerHTML=commentAdminList();document.querySelector("#pending-count").textContent=adminComments.filter(c=>c.status==="pending").length+" 則待審核";msg.textContent=action==="delete"?"留言已刪除。":"留言狀態已更新。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner");controls.forEach(b=>b.disabled=false)}
 });
}
function mountAdditionalAdmin(){mountPhraseManager();mountCommentManager();if(["#phrase-admin","#comment-admin"].includes(location.hash))document.querySelector(location.hash).scrollIntoView({block:"start",behavior:"instant"})}

let skillDraft=[],skillOpen=new Set(),postImageDraft=[],postPreviewUrls=[];
const imageAccept="image/jpeg,image/png,image/webp,image/gif";
function postImageFields(){return '<div class="cms-field-wide"><label for="post-image-files">文章圖片（選填）</label><div class="file-area"><div id="post-existing-images" class="post-image-draft"></div><input type="file" name="images" id="post-image-files" accept="'+imageAccept+'" multiple><p>最多 6 張，單張 6 MB，新上傳總計 20 MB。第一張為文章封面。</p><div id="post-new-images" class="upload-previews"></div></div></div>'}
function renderPostImageDraft(){const mount=document.querySelector("#post-existing-images");if(!mount)return;mount.innerHTML=postImageDraft.map((src,i)=>'<div class="post-image-edit"><img src="'+esc(src)+'" alt="已上傳圖片 '+(i+1)+'"><span>'+ (i===0?"封面":"圖片 "+(i+1))+'</span><button class="danger" type="button" data-post-image-remove="'+i+'" aria-label="移除圖片 '+(i+1)+'">移除</button></div>').join("")}
function clearPostPreviews(){for(const url of postPreviewUrls)URL.revokeObjectURL(url);postPreviewUrls=[];const mount=document.querySelector("#post-new-images");if(mount)mount.innerHTML=""}
function previewPostFiles(){clearPostPreviews();const input=document.querySelector("#post-image-files"),mount=document.querySelector("#post-new-images");for(const file of [...input.files].slice(0,6)){const url=URL.createObjectURL(file);postPreviewUrls.push(url);const img=document.createElement("img");img.src=url;img.alt=file.name;mount.append(img)}}
function postFormData(form){const files=[...form.elements.images.files];if(postImageDraft.length+files.length>6)throw new Error("最多保留與新增共 6 張圖片。");if(files.some(f=>f.size>6*1024*1024)||files.reduce((n,f)=>n+f.size,0)>20*1024*1024)throw new Error("單張上限 6 MB，新圖片總計 20 MB。");const data=new FormData(form);data.delete("images");for(const file of files)data.append("images",file);for(const src of postImageDraft)data.append("keepImages",src);return data}
let friendImageDraft="",friendPreviewUrl="";
function friendImageFields(){return '<div class="cms-field-wide"><label for="friend-image-file">友站圖片（選填）</label><div class="file-area"><label for="friend-image-url">圖片網址（選填）</label><input id="friend-image-url" name="imageUrl" type="url" maxlength="2048" placeholder="https://example.com/logo.webp"><p>支援公開 HTTPS 圖片直連，包括 WebP、PNG、JPG、GIF、SVG。也可直接上傳（上傳優先）。</p><div id="friend-existing-image" class="post-image-draft"></div><input type="file" name="image" id="friend-image-file" accept="'+imageAccept+'"><p>可上傳網站橫幅、Logo 或代表圖片；單張 6 MB 以內。</p><div id="friend-new-image" class="upload-previews"></div></div></div>'}
function clearFriendPreview(){if(friendPreviewUrl)URL.revokeObjectURL(friendPreviewUrl);friendPreviewUrl="";const mount=document.querySelector("#friend-new-image");if(mount)mount.replaceChildren()}
function renderFriendImageDraft(){const mount=document.querySelector("#friend-existing-image");if(!mount)return;mount.innerHTML=friendImageDraft?'<div class="post-image-edit"><img src="'+esc(friendImageDraft)+'" alt="目前友站圖片" referrerpolicy="no-referrer" data-friend-image><span>目前圖片</span><button class="danger" type="button" id="friend-image-remove">移除</button></div>':""}
function previewFriendFile(){clearFriendPreview();const file=document.querySelector("#friend-image-file")?.files[0],mount=document.querySelector("#friend-new-image");if(!file||!mount)return;friendPreviewUrl=URL.createObjectURL(file);const img=document.createElement("img");img.src=friendPreviewUrl;img.alt=file.name;mount.append(img)}
function friendFormData(form){const file=form.elements.image.files[0];if(file&&file.size>6*1024*1024)throw new Error("友站圖片單張上限 6 MB。");const data=new FormData(form);data.delete("image");if(file)data.append("image",file);data.append("removeImage",String(!friendImageDraft||(friendImageDraft.startsWith("https://")&&!form.elements.imageUrl.value.trim())));return data}
function skillField(group,node,key,label,max,area=false){const item=node||group,id="skill-"+item.id+"-"+key,attrs=' id="'+esc(id)+'" data-skill-edit-field="'+key+'" data-group-id="'+esc(group.id)+'"'+(node?' data-node-id="'+esc(node.id)+'"':'')+' maxlength="'+max+'"';return '<div'+(area?' class="skill-edit-wide"':'')+'><label for="'+esc(id)+'">'+label+'</label>'+(area?'<textarea rows="2"'+attrs+'>'+esc(item[key]||"")+'</textarea>':'<input type="text"'+attrs+' value="'+esc(item[key]||"")+'">')+'</div>'}
function skillDraftRows(){return skillDraft.length?skillDraft.map(group=>'<details class="skill-edit-group" data-group-id="'+esc(group.id)+'"'+(skillOpen.has(group.id)?" open":"")+'><summary><span class="skill-edit-summary"><span class="neuron-dot"></span><strong>'+esc(group.name||"新分支")+'</strong><span class="meta">'+group.skills.length+' 個節點</span></span></summary><div class="skill-edit-group-body"><div class="skill-edit-fields">'+skillField(group,null,"name","分支名稱",40)+skillField(group,null,"en","英文名稱（選填）",40)+skillField(group,null,"description","分支說明",1200,true)+'</div><div class="skill-edit-actions"><button class="secondary" type="button" data-skill-action="add-node" data-group-id="'+esc(group.id)+'">＋ 新增節點</button><button class="danger" type="button" data-skill-action="remove-group" data-group-id="'+esc(group.id)+'">刪除分支</button></div><div class="skill-edit-nodes">'+group.skills.map(node=>'<div class="skill-edit-node"><div class="skill-edit-node-head"><strong>'+esc(node.name||"新節點")+'</strong><button class="danger" type="button" data-skill-action="remove-node" data-group-id="'+esc(group.id)+'" data-node-id="'+esc(node.id)+'">刪除節點</button></div><div class="skill-edit-fields">'+skillField(group,node,"name","技能名稱",40)+ '<label class="skill-learning-control"><input type="checkbox" data-skill-edit-field="learning" data-group-id="'+esc(group.id)+'" data-node-id="'+esc(node.id)+'"'+(node.learning?" checked":"")+'> 學習中</label>'+skillField(group,node,"detail","技能說明",1200,true)+'</div></div>').join("")+'</div></div></details>').join(""):'<p class="muted-note">目前沒有技能分支。按新增分支開始建立。</p>'}
function skillManager(){return '<section class="panel admin-panel" id="skill-admin"><div class="section-head"><div><h2>技能樹管理</h2><p>編輯分支及旗下技能節點，儲存後會自動重新排列神經網路。</p></div><a class="link-more" href="/#skills">查看技能樹</a></div><form id="skill-edit-form"><div id="skill-edit-rows"></div><div class="skill-edit-actions"><button class="secondary" type="button" data-skill-action="add-group">＋ 新增分支</button><button class="primary" id="skill-save" type="submit">儲存技能樹</button></div><p class="form-message" role="status" id="skill-edit-status"></p></form></section>'}
function skillStatus(text,error=false){const el=document.querySelector("#skill-edit-status");el.textContent=text;el.classList.toggle("error-banner",error)}
function refreshSkillDraft(){const mount=document.querySelector("#skill-edit-rows");mount.innerHTML=skillDraftRows();mount.querySelectorAll("details").forEach(el=>el.addEventListener("toggle",()=>{if(!el.isConnected)return;if(el.open)skillOpen.add(el.dataset.groupId);else skillOpen.delete(el.dataset.groupId)}))}
function mountSkillManager(){
 skillDraft=structuredClone(skillBranches);skillOpen=new Set(skillDraft[0]?[skillDraft[0].id]:[]);refreshSkillDraft();
 const form=document.querySelector("#skill-edit-form");
 form.addEventListener("input",e=>{
  const el=e.target.closest("[data-skill-edit-field]");if(!el)return;const group=skillDraft.find(g=>g.id===el.dataset.groupId),item=el.dataset.nodeId?group?.skills.find(n=>n.id===el.dataset.nodeId):group;if(!item)return;
  item[el.dataset.skillEditField]=el.type==="checkbox"?el.checked:el.value;
  if(el.dataset.skillEditField==="name"){const title=el.dataset.nodeId?el.closest(".skill-edit-node").querySelector(".skill-edit-node-head strong"):el.closest("details").querySelector("summary strong");title.textContent=el.value||"未命名"}
  skillStatus("尚未儲存變更。");
 });
 form.addEventListener("click",e=>{
  const btn=e.target.closest("[data-skill-action]");if(!btn)return;
  const action=btn.dataset.skillAction,group=skillDraft.find(g=>g.id===btn.dataset.groupId);
  // Snapshot open rows before replacing any DOM.
  skillOpen=new Set([...form.querySelectorAll("details[open]")].map(el=>el.dataset.groupId));
  if(action==="add-group"){if(skillDraft.length>=24){skillStatus("最多 24 個分支。",true);return}const id=crypto.randomUUID();skillDraft.push({id,name:"",en:"",description:"",skills:[]});skillOpen.add(id);refreshSkillDraft();document.getElementById("skill-"+id+"-name").focus()}
  else if(action==="add-node"&&group){if(group.skills.length>=20||skillDraft.reduce((sum,g)=>sum+g.skills.length,0)>=120){skillStatus("每個分支最多 20 個、全站最多 120 個節點。",true);return}const id=crypto.randomUUID();group.skills.push({id,name:"",detail:"",learning:false});skillOpen.add(group.id);refreshSkillDraft();document.getElementById("skill-"+id+"-name").focus()}
  else if(action==="remove-group"&&group){if(!confirm("確定從草稿移除「"+(group.name||"新分支")+"」及旗下 "+group.skills.length+" 個節點？儲存後才會更新網站。"))return;skillDraft=skillDraft.filter(g=>g!==group);skillOpen.delete(group.id);refreshSkillDraft()}
  else if(action==="remove-node"&&group){group.skills=group.skills.filter(n=>n.id!==btn.dataset.nodeId);refreshSkillDraft()}
  else return;
  skillStatus("尚未儲存變更。");
 });
 form.addEventListener("submit",async e=>{
  e.preventDefault();for(const group of skillDraft){const missing=!group.name.trim()?group:group.skills.find(n=>!n.name.trim());if(missing){skillOpen.add(group.id);refreshSkillDraft();document.getElementById("skill-"+missing.id+"-name").focus();skillStatus("請填寫所有分支及節點的名稱。",true);return}}
  const controls=[...form.querySelectorAll("input,textarea,button")];controls.forEach(el=>el.disabled=true);skillStatus("儲存中…");
  try{const data=await api("/api/admin/skills",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({skills:skillDraft})});skillBranches=data.skills;skillDraft=structuredClone(data.skills);refreshSkillDraft();skillStatus("已儲存，技能樹已更新。")}
  catch(err){skillStatus(err.message,true)}finally{controls.forEach(el=>el.disabled=false)}
 });
 if(location.hash==="#skill-admin")document.querySelector("#skill-admin").scrollIntoView({block:"start",behavior:"instant"});
}
function bannerRows(rows){return rows.length?rows.map((row,i)=>'<div class="banner-admin-card"><img src="'+esc(row.src)+'" alt="'+esc(row.alt||"背景照片 "+(i+1))+'" loading="lazy"><span>'+esc(row.alt||"背景照片 "+(i+1))+'</span><button type="button" class="danger" data-banner-remove="'+i+'">移除照片</button></div>').join(""):'<p class="muted-note">尚未設定背景照片。</p>'}
function bannerManager(){
 const group=(device,title,description,rows)=>'<section class="banner-device-group" data-banner-device="'+device+'"><h3>'+title+' <span class="meta" data-banner-count>'+rows.length+' / 12</span></h3><p>'+description+'</p><div class="banner-admin-grid" data-banner-preview>'+bannerRows(rows)+'</div><form data-banner-form><label for="banner-file-'+device+'">新增照片（可多選）</label><div class="file-area"><input id="banner-file-'+device+'" type="file" name="images" accept="'+imageAccept+'" multiple required><p>JPG、PNG、WEBP、GIF；每次最多 6 張，單張 6 MB，合計 20 MB。</p></div><label for="banner-alt-'+device+'">照片說明（選填）</label><input id="banner-alt-'+device+'" name="alt" maxlength="120"><button type="submit" class="primary" data-banner-save>新增背景</button><p class="form-message" data-banner-status role="status"></p></form></section>';
 return '<section class="panel admin-panel" id="banner-admin"><div class="section-head"><div><h2>全頁背景圖片</h2><p>桌機與手機獨立管理，每次跨頁時左右滑動換圖，停留在同一頁不換圖。</p></div><a class="link-more" href="/#home">查看首頁</a></div>'+group("desktop","桌機背景","建議使用橫向照片（16:9）。",siteBanners)+group("mobile","手機背景","建議使用直向照片（9:16）。未上傳時，手機使用桌機背景。",mobileBanners)+'</section>';
}
function mountBannerManager(){
 document.querySelectorAll("[data-banner-device]").forEach(section=>{
  const mobile=section.dataset.bannerDevice==="mobile",path=mobile?"/api/admin/mobile-banners":"/api/admin/banners",rows=()=>mobile?mobileBanners:siteBanners;
  const form=section.querySelector("[data-banner-form]"),save=section.querySelector("[data-banner-save]"),msg=section.querySelector("[data-banner-status]"),grid=section.querySelector("[data-banner-preview]");
  const status=(text,error=false)=>{msg.textContent=text;msg.classList.toggle("error-banner",error)};
  const update=data=>{if(mobile)mobileBanners=data.banners;else siteBanners=data.banners;grid.innerHTML=bannerRows(rows());section.querySelector("[data-banner-count]").textContent=rows().length+" / 12"};
  form.addEventListener("submit",async e=>{e.preventDefault();const files=[...form.elements.images.files];if(!files.length||files.length>6||files.length+rows().length>12||files.some(f=>f.size>6*1024*1024)||files.reduce((n,f)=>n+f.size,0)>20*1024*1024){status("請選擇符合數量及檔案大小限制的照片。",true);return}save.disabled=true;status("正在上傳…");try{update(await api(path,{method:"POST",body:new FormData(form)}));form.reset();status("已新增背景照片。")}catch(err){status(err.message,true)}finally{save.disabled=false}});
  grid.addEventListener("click",async e=>{const button=e.target.closest("[data-banner-remove]");if(!button||save.disabled)return;const row=rows()[Number(button.dataset.bannerRemove)];if(!row||!confirm("確定移除此背景照片？"))return;save.disabled=button.disabled=true;try{update(await api(path,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({src:row.src})}));status("已移除照片。")}catch(err){status(err.message,true);button.disabled=false}finally{save.disabled=false}});
 });
 if(location.hash==="#banner-admin")document.querySelector("#banner-admin").scrollIntoView({block:"start",behavior:"instant"});
}
function presentationPreview(kind){
 if(kind==="bgm"){
  const tracks=getTracks();
  return tracks.length?'<div class="bgm-admin-list">'+tracks.map(row=>'<div class="bgm-admin-track"><div class="bgm-admin-track-head"><strong title="'+esc(row.name)+'">'+esc(songName(row))+'</strong><div class="bgm-admin-actions">'+(row.source==="url"?'<button class="secondary" type="button" data-bgm-edit="'+esc(row.src)+'">編輯</button>':'')+'<button class="danger" type="button" data-bgm-remove="'+esc(row.src)+'" aria-label="移除歌曲 '+esc(songName(row))+'">移除</button></div></div><p class="track-source">'+(row.source==="url"?esc(row.src):"既有上傳檔案（保留）")+'</p><audio controls preload="none" crossorigin="anonymous" src="'+esc(row.src)+'" aria-label="'+esc(songName(row))+' 預覽"></audio></div>').join("")+'</div>':'<p class="muted-note">尚未新增歌曲。</p>';

 }
 const row=presentation.welcome;
 return row?'<p class="meta">'+esc(row.name)+(row.frames?' · '+row.frames+' 幀 · '+(row.animationMs/1000).toFixed(1)+' 秒／輪':'')+'</p><img class="welcome-admin-preview" src="'+esc(row.src)+'" alt="Welcome GIF 預覽"><p><button class="secondary" type="button" id="welcome-preview-play">實際播放測試</button></p>':'<p class="muted-note">尚未上傳 GIF。</p>';
}
function presentationManager(){return '<section class="panel admin-panel" id="presentation-admin"><div class="section-head"><div><h2>Welcome 動畫與 BGM</h2><p>管理網站開場動畫及隨機播放歌單。</p></div></div><div class="presentation-admin-grid"><div class="presentation-admin-block"><h3>Welcome GIF</h3><div id="presentation-preview-welcome">'+presentationPreview("welcome")+'</div><form data-presentation-form="welcome"><label for="presentation-file-welcome">上傳 GIF 動畫</label><div class="file-area"><input type="file" name="file" id="presentation-file-welcome" accept="image/gif" required><p>動態 GIF，單檔 6 MB 以內。上傳後可使用「實際播放測試」確認每幀播放。</p></div><label for="welcome-duration">播放秒數（2–10 秒）</label><input type="number" name="duration" id="welcome-duration" min="2" max="10" step="0.5" value="'+esc(presentation.welcome?.duration||4)+'"><div class="skill-edit-actions"><button class="primary" type="submit">上傳並套用</button><button class="danger" type="button" id="welcome-remove"'+(presentation.welcome?"":" hidden")+'>移除素材</button></div><p class="form-message" id="presentation-status-welcome" role="status"></p></form></div><div class="presentation-admin-block"><div class="bgm-admin-heading"><h3>背景音樂 BGM</h3><span id="bgm-admin-count" class="meta">'+getTracks().length+' / 30 首</span></div><p>歌曲會隨機播放，每首播完自動切換至下一首。</p><div id="presentation-preview-bgm">'+presentationPreview("bgm")+'</div><form data-presentation-form="bgm"><label for="bgm-track-name">歌曲名稱</label><input id="bgm-track-name" name="name" maxlength="100" required placeholder="歌曲名稱"><label for="bgm-track-url">音檔網址</label><input id="bgm-track-url" name="url" type="url" maxlength="2048" required placeholder="https://example.com/music.mp3"><p>請使用你有權公開播放的 HTTPS 音檔直連（MP3、M4A 等），不要填 YouTube 或其他影片頁面。音檔主機須允許跨來源播放（CORS）。最多 30 首。</p><div class="cms-form-actions"><button class="primary" type="submit">新增到歌單</button><button class="secondary" id="bgm-edit-cancel" type="button" hidden>取消編輯</button></div><p class="form-message" id="presentation-status-bgm" role="status"></p></form></div></div></section>'}
function mountPresentationManager(){
 const gifForm=document.querySelector('[data-presentation-form="welcome"]'),gifPreview=document.querySelector("#presentation-preview-welcome"),remove=document.querySelector("#welcome-remove"),gifSave=gifForm.querySelector('button[type="submit"]'),gifMsg=document.querySelector("#presentation-status-welcome");
 const status=(node,text,error=false)=>{node.textContent=text;node.classList.toggle("error-banner",error)};
 const renderGif=()=>{gifPreview.innerHTML=presentationPreview("welcome");remove.hidden=!presentation.welcome};
 gifPreview.addEventListener("click",e=>{if(e.target.closest("#welcome-preview-play"))showWelcome({preview:true})});
 gifForm.addEventListener("submit",async e=>{e.preventDefault();const file=gifForm.elements.file.files[0];if(!file||file.size>6*1024*1024){status(gifMsg,"請選擇 6 MB 以內的 GIF。",true);return}gifSave.disabled=remove.disabled=true;status(gifMsg,"正在上傳…");try{const d=await api("/api/admin/presentation/welcome",{method:"PUT",body:new FormData(gifForm)});presentation=d.presentation;gifForm.elements.file.value="";renderGif();status(gifMsg,"已上傳並套用。")}catch(err){status(gifMsg,err.message,true)}finally{gifSave.disabled=remove.disabled=false}});
 remove.addEventListener("click",async()=>{if(!confirm("確定移除 Welcome GIF？"))return;gifSave.disabled=remove.disabled=true;try{const d=await api("/api/admin/presentation/welcome",{method:"DELETE"});presentation=d.presentation;renderGif();status(gifMsg,"已移除素材。")}catch(err){status(gifMsg,err.message,true)}finally{gifSave.disabled=remove.disabled=false}});
 const form=document.querySelector('[data-presentation-form="bgm"]'),preview=document.querySelector("#presentation-preview-bgm"),msg=document.querySelector("#presentation-status-bgm"),save=form.querySelector('button[type="submit"]'),count=document.querySelector("#bgm-admin-count");
 const renderTracks=()=>{preview.innerHTML=presentationPreview("bgm");count.textContent=getTracks().length+" / 30 首"};
 // Both managers share one persisted record. Serialize operations in this tab.
 let busy=false,editingSrc="";
 const cancel=document.querySelector("#bgm-edit-cancel");
 const resetTrack=()=>{editingSrc="";form.reset();save.textContent="新增到歌單";cancel.hidden=true};
 const lock=value=>{busy=value;save.disabled=gifSave.disabled=remove.disabled=cancel.disabled=value;preview.querySelectorAll("[data-bgm-remove],[data-bgm-edit]").forEach(b=>b.disabled=value)};
 cancel.addEventListener("click",()=>{resetTrack();status(msg,"")});
 form.addEventListener("submit",async e=>{
  e.preventDefault();if(busy||gifSave.disabled)return;
  const name=form.elements.name.value.trim(),url=form.elements.url.value.trim();
  if(!name||!/^https:\/\//i.test(url)){status(msg,"請填寫歌曲名稱與公開 HTTPS 音檔直連。",true);return}
  if(!editingSrc&&getTracks().length>=30){status(msg,"歌單最多保留 30 首歌曲。",true);return}
  lock(true);status(msg,"儲存網址中…");
  try{const d=await api("/api/admin/presentation/bgm",{method:editingSrc?"PUT":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,url,previousSrc:editingSrc})});presentation=d.presentation;resetTrack();renderTracks();status(msg,"已儲存音檔網址，可以播放預覽。")}
  catch(err){status(msg,err.message,true)}finally{lock(false)}
 });
 preview.addEventListener("click",async e=>{
  if(busy||gifSave.disabled)return;
  const edit=e.target.closest("[data-bgm-edit]");
  if(edit){const row=getTracks().find(t=>t.src===edit.dataset.bgmEdit&&t.source==="url");if(!row)return;editingSrc=row.src;form.elements.name.value=row.name;form.elements.url.value=row.src;save.textContent="儲存變更";cancel.hidden=false;status(msg,"正在編輯「"+songName(row)+"」");form.elements.name.focus();return}
  const button=e.target.closest("[data-bgm-remove]");if(!button)return;const src=button.dataset.bgmRemove,row=getTracks().find(t=>t.src===src);if(!row||!confirm("確定移除「"+songName(row)+"」？"))return;
  lock(true);try{const d=await api("/api/admin/presentation/bgm",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({src})});presentation=d.presentation;if(editingSrc===src)resetTrack();renderTracks();status(msg,"已移除歌曲。")}catch(err){status(msg,err.message,true)}finally{lock(false)}
 });
 preview.addEventListener("error",e=>{if(e.target.tagName==="AUDIO")status(msg,"此音檔無法播放，請確認直連與音檔主機 CORS 設定。",true)},true);
 if(location.hash==="#presentation-admin")document.querySelector("#presentation-admin").scrollIntoView({block:"start",behavior:"instant"});
}

const cmsConfig={
 achievements:{label:"成就",title:"成就管理",page:"home",name:"title",description:"新增、編輯或刪除首頁每 3 秒輪播的成就。",fields:[["title","成就名稱",80,"text",true],["body","成就說明（選填）",300,"textarea",false]]},
 thanks:{label:"特別感謝",title:"特別感謝管理",page:"thanks",name:"title",description:"新增、編輯或刪除感謝卡片，每張卡片可上傳一張照片。",fields:[["title","標題",120,"text",true],["body","內文",5000,"textarea",true]]},
 posts:{label:"文章",title:"Blog 文章管理",page:"blog",name:"title",description:"新增或編輯 Blog 文章，發佈後會顯示在文章頁與首頁的最新文章。",fields:[["title","文章標題",120,"text",true],["category","分類",40,"text",true],["date","發布日期",10,"date",false],["description","摘要（選填）",300,"textarea",false],["body","文章內容",15000,"textarea",true]]},
 friends:{label:"友站",title:"友站管理",page:"friends",name:"name",description:"管理友站名稱、網址、介紹及圖片網址或上傳檔案。",fields:[["name","網站名稱",80,"text",true],["url","網站網址",2048,"url",true],["description","網站介紹（選填）",500,"textarea",false]]},
 experiences:{label:"經歷",title:"經歷管理",page:"experience",name:"title",description:"新增參賽、活動、社團、獲獎及其他個人經歷。最新新增的項目顯示在最前面。",fields:[["title","經歷名稱",120,"text",true],["category","類型（選填）",60,"text",false],["period","時間（選填）",80,"text",false],["details","經歷說明（選填）",2000,"textarea",false]]}
};
const cmsEditing={};
function cmsRows(kind){return kind==="posts"?posts:kind==="friends"?friendSites:kind==="thanks"?thanksCards:kind==="achievements"?achievements:experiences}
function setCmsRows(kind,rows){if(kind==="posts")posts=rows.sort((a,b)=>(b.date||"").localeCompare(a.date||""));else if(kind==="friends")friendSites=rows;else if(kind==="thanks")thanksCards=rows;else if(kind==="achievements")achievements=rows;else experiences=rows}
function cmsAdminList(kind){const cfg=cmsConfig[kind],rows=cmsRows(kind);return rows.length?rows.map(item=>'<article class="admin-link-row">'+(["friends","thanks"].includes(kind)&&item.image?'<img class="friend-admin-thumb" src="'+esc(item.image)+'" alt="" loading="lazy" referrerpolicy="no-referrer" data-friend-image>':"")+'<div class="admin-link-info"><strong>'+esc(item[cfg.name])+'</strong><span class="meta">'+esc(kind==="posts"?postMeta(item):kind==="friends"?item.url:kind==="achievements"?item.body:[item.period,item.category].filter(Boolean).join(" · "))+'</span></div><div class="admin-row-actions"><button class="secondary" type="button" data-cms-kind="'+kind+'" data-cms-edit="'+item.id+'">編輯</button><button class="danger" type="button" data-cms-kind="'+kind+'" data-cms-delete="'+item.id+'">刪除</button></div></article>').join(""):'<p class="muted-note">尚未新增'+cfg.label+'。</p>'}
function cmsManager(kind){const cfg=cmsConfig[kind];return '<section class="panel admin-panel" id="cms-'+kind+'"><div class="section-head"><div><h2>'+cfg.title+'</h2><p>'+cfg.description+'</p></div><a class="link-more" href="/#'+cfg.page+'">查看'+cfg.label+'</a></div><form class="cms-form" id="cms-form-'+kind+'">'+cfg.fields.map(([key,label,max,type,required])=>{const id="cms-"+kind+"-"+key,attrs=' id="'+id+'" name="'+key+'" maxlength="'+max+'"'+(required?" required":"")+(key==="url"?' placeholder="https://example.com"':key==="period"?' placeholder="例如 2025–2026"':"");return '<div class="cms-field'+(type==="textarea"?" cms-field-wide":"")+'"><label for="'+id+'">'+label+(key==="date"?"（預設今天）":"")+'</label>'+(type==="textarea"?'<textarea'+attrs+' rows="'+(key==="body"?9:key==="details"?5:3)+'"></textarea>':'<input type="'+type+'"'+attrs+'>')+'</div>'}).join("")+(kind==="posts"?postImageFields():kind==="friends"?friendImageFields():kind==="thanks"?thanksImageFields():"")+'<div class="cms-field-wide cms-form-actions"><button class="primary" id="cms-submit-'+kind+'" type="submit">新增'+cfg.label+'</button><button class="secondary" type="button" id="cms-cancel-'+kind+'" hidden>取消編輯</button></div></form><p class="form-message" role="status" id="cms-message-'+kind+'"></p><div id="cms-list-'+kind+'">'+cmsAdminList(kind)+'</div></section>'}
function thanksImageFields(){return '<div class="cms-field-wide"><label for="thanks-image-file">照片（選填）</label><div class="file-area"><div id="thanks-existing-image" class="post-image-draft"></div><input type="file" id="thanks-image-file" name="image" accept="'+imageAccept+'"><p>上傳 JPG、PNG、WebP 或 GIF，單張最多 6 MB。</p><label><input type="checkbox" name="removeImage" value="true"> 移除原照片（若沒有選擇新照片）</label></div></div>'}
function renderThanksImage(item){const mount=document.querySelector("#thanks-existing-image");if(mount)mount.innerHTML=item?.image?'<div class="post-image-edit"><img src="'+esc(item.image)+'" alt="目前照片"><span>目前照片</span></div>':""}
function thanksFormData(form){const data=new FormData(form),file=form.elements.image.files[0];data.delete("image");if(file){if(file.size>6*1024*1024)throw new Error("照片單張上限 6 MB。");data.append("image",file)}return data}
function cmsMessage(kind,text,error=false){const msg=document.querySelector("#cms-message-"+kind);if(msg){msg.textContent=text;msg.classList.toggle("error-banner",error)}}
function resetCms(kind){delete cmsEditing[kind];if(kind==="thanks")renderThanksImage(null);if(kind==="posts"){postImageDraft=[];clearPostPreviews();renderPostImageDraft()}if(kind==="friends"){friendImageDraft="";clearFriendPreview();renderFriendImageDraft()}document.querySelector("#cms-form-"+kind).reset();document.querySelector("#cms-submit-"+kind).textContent="新增"+cmsConfig[kind].label;document.querySelector("#cms-cancel-"+kind).hidden=true}
function refreshCms(kind){document.querySelector("#cms-list-"+kind).innerHTML=cmsAdminList(kind)}
function editCms(kind,id){if(!Object.hasOwn(cmsConfig,kind))return;const item=cmsRows(kind).find(r=>r.id===id);if(!item)return;const form=document.querySelector("#cms-form-"+kind);cmsEditing[kind]=id;if(kind==="thanks"){form.elements.image.value="";form.elements.removeImage.checked=false;renderThanksImage(item)}if(kind==="posts"){postImageDraft=[...(item.images||[])];form.elements.images.value="";clearPostPreviews();renderPostImageDraft()}if(kind==="friends"){friendImageDraft=item.image||"";form.elements.image.value="";form.elements.imageUrl.value=friendImageDraft.startsWith("https://")?friendImageDraft:"";clearFriendPreview();renderFriendImageDraft()}for(const [key] of cmsConfig[kind].fields)form.elements.namedItem(key).value=item[key]||"";document.querySelector("#cms-submit-"+kind).textContent="儲存"+cmsConfig[kind].label;document.querySelector("#cms-cancel-"+kind).hidden=false;cmsMessage(kind,"正在編輯「"+item[cmsConfig[kind].name]+"」");form.elements[0].focus()}
async function submitCms(kind,event){event.preventDefault();const form=event.currentTarget,btn=document.querySelector("#cms-submit-"+kind),id=cmsEditing[kind];btn.disabled=true;cmsMessage(kind,"儲存中…");try{const {record}=await api("/api/admin/content/"+kind+(id?"/"+id:""),{method:id?"PATCH":"POST",...(kind==="posts"?{body:postFormData(form)}:kind==="friends"?{body:friendFormData(form)}:kind==="thanks"?{body:thanksFormData(form)}:{headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))})});const rows=cmsRows(kind);setCmsRows(kind,id?rows.map(r=>r.id===id?record:r):[record,...rows]);resetCms(kind);refreshCms(kind);cmsMessage(kind,"已儲存，網站內容已更新。")}catch(e){cmsMessage(kind,e.message,true)}finally{btn.disabled=false}}
async function deleteCms(kind,id,btn){if(!Object.hasOwn(cmsConfig,kind))return;const item=cmsRows(kind).find(r=>r.id===id);if(!item||!confirm("確定刪除「"+item[cmsConfig[kind].name]+"」？"))return;btn.disabled=true;try{await api("/api/admin/content/"+kind+"/"+id,{method:"DELETE"});setCmsRows(kind,cmsRows(kind).filter(r=>r.id!==id));if(cmsEditing[kind]===id)resetCms(kind);refreshCms(kind);cmsMessage(kind,"已刪除。")}catch(e){cmsMessage(kind,e.message,true);btn.disabled=false}}
function mountCmsManager(){document.querySelector("#friend-image-file").addEventListener("change",previewFriendFile);document.querySelector("#friend-existing-image").addEventListener("click",e=>{if(e.target.closest("#friend-image-remove")){friendImageDraft="";document.querySelector("#friend-image-url").value="";renderFriendImageDraft()}});document.querySelector("#post-image-files").addEventListener("change",previewPostFiles);document.querySelector("#post-existing-images").addEventListener("click",event=>{const btn=event.target.closest("[data-post-image-remove]");if(btn){postImageDraft.splice(Number(btn.dataset.postImageRemove),1);renderPostImageDraft()}});for(const kind of Object.keys(cmsConfig)){resetCms(kind);document.querySelector("#cms-form-"+kind).addEventListener("submit",e=>submitCms(kind,e));document.querySelector("#cms-cancel-"+kind).addEventListener("click",()=>{resetCms(kind);cmsMessage(kind,"")})}if(/^#cms-(posts|friends|experiences|thanks|achievements)$/.test(location.hash))document.querySelector(location.hash).scrollIntoView({block:"start",behavior:"instant"})}
function newsManager(){return '<section class="panel admin-panel" id="news-admin"><div class="section-head"><div><h2>近期目標管理</h2><p>編輯首頁近期目標卡片的標題與內文。</p></div><a class="link-more" href="/#home">查看首頁</a></div><form class="cms-form" id="news-form"><div class="cms-field-wide"><label for="news-title">近期目標標題</label><input id="news-title" name="title" required maxlength="100" value="'+esc(news.title)+'"></div><div class="cms-field-wide"><label for="news-body">近期目標內文</label><textarea id="news-body" name="body" required maxlength="1500" rows="5">'+esc(news.body)+'</textarea></div><div class="cms-field-wide cms-form-actions"><button class="primary" type="submit">儲存近期目標</button></div></form><p class="form-message" id="news-message" role="status"></p></section>'}
function mountNewsManager(){
 const form=document.querySelector("#news-form"),msg=document.querySelector("#news-message");
 form.addEventListener("submit",async e=>{e.preventDefault();const btn=form.querySelector("button[type=submit]");btn.disabled=true;msg.classList.remove("error-banner");msg.textContent="儲存中…";try{const result=await api("/api/admin/news",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});news=result.news;msg.textContent="已儲存近期目標。"}catch(err){msg.textContent=err.message;msg.classList.add("error-banner")}finally{btn.disabled=false}});
 if(location.hash==="#news-admin")document.querySelector("#news-admin").scrollIntoView({block:"start",behavior:"instant"});
}
const adminSections=[["works-admin","作品與影片"],["categories-admin","作品集分類"],["skill-admin","技能樹"],["banner-admin","背景圖片"],["presentation-admin","Welcome / BGM"],["site-links","網站連結"],["hardware-admin","硬體設備"],["cms-posts","Blog 文章"],["cms-friends","友站"],["cms-experiences","經歷"],["cms-thanks","特別感謝"],["news-admin","近期目標"],["cms-achievements","成就"],["phrase-admin","首頁短語"],["comment-admin","留言管理"]];
function adminSectionKey(hash){const key=String(hash||"").replace(/^#/,"");return adminSections.some(([id])=>id===key)?key:key==="works-library"?"works-admin":""}
function adminShortcuts(){return '<div class="admin-shortcuts" aria-label="管理區導覽">'+adminSections.map(([id,label])=>'<a class="secondary" data-admin-select="'+id+'" href="#'+id+'">'+label+'</a>').join("")+'</div><p class="admin-select-hint" id="admin-select-hint">選擇上方的管理區塊。</p>'}
function selectAdminSection(hash=location.hash){
 const selected=adminSectionKey(hash),shell=document.querySelector(".admin-shell");
 if(!shell)return;
 shell.querySelectorAll("[data-admin-section]").forEach(panel=>panel.hidden=panel.dataset.adminSection!==selected);
 shell.querySelectorAll("[data-admin-select]").forEach(link=>{const active=link.dataset.adminSelect===selected;link.classList.toggle("active",active);if(active)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current")});
 document.getElementById("admin-select-hint").hidden=!!selected;
}
function mountAdminSections(){
 const shell=document.querySelector(".admin-shell");
 for(const node of shell.children){const key=node.id==="works-library"?"works-admin":adminSectionKey(node.id);if(key)node.dataset.adminSection=key}
 selectAdminSection();
}

const hardwareCategories={cpu:["處理器","CPU"],gpu:["顯示卡","GPU"],ram:["記憶體","RAM"],os:["作業系統","OS"],motherboard:["主機板","MB"],storage:["儲存裝置","SSD"],power:["電源供應器","PSU"],cooling:["散熱設備","COOLING"],case:["機殼","CASE"],monitor:["螢幕","DISPLAY"],keyboard:["鍵盤","KEYBOARD"],mouse:["滑鼠","MOUSE"],audio:["音訊設備","AUDIO"],camera:["攝影器材","CAMERA"],network:["網路設備","NETWORK"],other:["其他設備","OTHER"]};
function hardwareType(key){return Object.hasOwn(hardwareCategories,key)?hardwareCategories[key]:hardwareCategories.other}
function groupItems(id){return hardwareItems.filter(item=>item.groupId===id)}
function hardwareRow(item){
 const type=hardwareType(item.category);
 return '<div class="hardware-spec-row"><dt>'+esc(type[0])+' <span class="hardware-short">'+esc(type[1])+'</span></dt><dd><strong>'+esc(item.name)+'</strong>'+(item.details?'<span class="hardware-detail">'+esc(item.details)+'</span>':'')+'</dd></div>';
}
function hardwarePage(groupId){
 const header='<div class="portfolio-head">'+head("HARDWARE","硬體設備","我目前使用的電腦硬體與周邊設備。")+(canManageLinks?'<a class="secondary" href="/admin#hardware-admin">管理設備</a>':'')+'</div>';
 if(!loaded)return header+'<p class="panel">讀取設備中…</p>';
 if(portfolioError)return header+'<p class="error-banner">'+esc(portfolioError)+'</p>';
 const group=hardwareGroups.find(g=>g.id===groupId)||hardwareGroups[0];
 if(!group)return header+'<div class="panel empty"><h3>目前沒有設備群組</h3></div>';
 const list=groupItems(group.id);
 const tabs=hardwareGroups.length>1?'<div class="hardware-tabs" aria-label="設備群組">'+hardwareGroups.map(g=>'<a class="hardware-tab '+(g.id===group.id?"selected":"")+'" href="#hardware/'+esc(g.id)+'" '+(g.id===group.id?'aria-current="page"':'')+'>'+esc(g.name)+'</a>').join("")+'</div>':'';
 return header+tabs+'<section class="hardware-group-panel"><div class="hardware-group-head">'+(group.name==="主機"?'<div class="group-device-icon" aria-hidden="true"><i></i></div>':'')+'<div><h2>'+esc(group.name)+'</h2><p>'+list.length+' 項規格</p></div></div>'+(list.length?'<dl class="hardware-spec-list">'+list.map(hardwareRow).join("")+'</dl>':'<div class="gallery-empty"><div><h3>尚未新增此群組的設備規格</h3></div></div>')+'</section>';
}

function adminPage(){return '<div class="page-head"><p class="eyebrow">ADMIN</p><h1>網站管理後台</h1><p>管理作品、作品集分類、影片、技能樹、頂部照片、網站連結、硬體設備、文章、友站、經歷、首頁短語與留言。</p></div><div id="admin-content" class="panel" aria-live="polite">確認管理員身分中…</div>'}
// GitHub Pages is a read-only public frontend. All mutations and authentication
// stay on the existing backend's own origin; do not send third-party cookies.
const publicApiPaths=new Set(["/api/portfolio","/api/content","/api/guestbook","/api/visits"]);
function pagesMedia(value){
 if(typeof value==="string"&&/^\/media\/[a-f0-9-]{36}\/[a-f0-9-]{36}\.(?:jpg|png|webp|gif|mp3|m4a)$/.test(value))return pagesBackend+value;
 if(Array.isArray(value))return value.map(pagesMedia);
 if(value&&typeof value==="object")return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,pagesMedia(v)]));
 return value
}
async function api(path,opts){
 const method=(opts?.method||"GET").toUpperCase();
 if(pagesBackend&&(!publicApiPaths.has(path)||(method!=="GET"&&!(["/api/guestbook","/api/visits"].includes(path)&&method==="POST"))))throw new Error("請從原站 Admin 或安全登入頁操作。");
 const r=await fetch(pagesBackend?pagesBackend+path:path,pagesBackend?{...opts,credentials:"omit"}:opts);
 let data;try{data=await r.json()}catch{throw new Error("網站回應異常，請重新整理。")}if(!r.ok)throw new Error(data.error||"操作失敗");
 if(pagesBackend){
  data=pagesMedia(data);
  for(const key of ["canManage","canManageLinks"])if(Object.hasOwn(data,key))data[key]=false;
 }
 return data
}
async function loadVisitCount(){
 let id=crypto.randomUUID(),counted=false;
 try{id=sessionStorage.getItem("orbit-visit-id")||id;sessionStorage.setItem("orbit-visit-id",id);counted=sessionStorage.getItem("orbit-visit-counted")===id}catch{}
 try{
  const data=await api("/api/visits",counted?undefined:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
  if(Number.isSafeInteger(data.count)&&data.count>=0){visitCount=data.count;updateVisitPanel();try{sessionStorage.setItem("orbit-visit-counted",id)}catch{}}
 }catch{updateVisitPanel()}
}
async function loadPortfolio(){try{const d=await api("/api/portfolio");applyCategories(d);works=d.works;syncStatus=d.youtube;siteLinks=d.links||[];hardwareItems=d.hardware||[];hardwareGroups=d.hardwareGroups||[];canManageLinks=ownerView&&d.canManageLinks===true;portfolioError=""}catch(e){portfolioError="暫時無法載入作品，請稍後重新整理。"}finally{loaded=true;if(location.pathname!=="/admin"){const page=(location.hash.slice(1)||"home").split("/")[0];if(page==="home"){const section=document.querySelector(".home-portfolio");if(section)section.outerHTML=homePortfolio();observeReveals()}else if(page==="projects"||page==="hardware")render(true);updatePublicLinks()}}}
function formatTime(t){return t?new Date(t).toLocaleString("zh-TW",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}):"尚未執行"}
function syncText(){return '<div class="sync-info"><div><span class="meta">已匯入影片</span><strong>'+works.filter(isVideo).length+' 部</strong></div><div><span class="meta">最後成功同步（台灣時間）</span><strong>'+formatTime(syncStatus?.lastSyncedAt)+'</strong></div></div>'+(syncStatus?.error?'<p class="error-banner">上次同步未完成：'+esc(syncStatus.error)+'。舊影片會保留。</p>':'')}
function adminList(list){return list.length?list.map(w=>'<article class="admin-row">'+(w.src||isVideo(w)?'<img loading="lazy" src="'+esc(isVideo(w)?"https://i.ytimg.com/vi/"+w.id+"/hqdefault.jpg":w.src)+'" alt="">':'<div class="admin-code-cover">'+kindIcon(w.kind)+'</div>')+'<div class="admin-row-info"><span class="meta">'+esc(kinds[w.kind]?.label||"作品")+(w.stack?' · '+esc(w.stack):'')+(isVideo(w)?' · 已同步':' · '+w.fileCount+' 張')+'</span><strong>'+esc(w.title)+'</strong>'+(w.repoUrl?'<p class="meta">已設定開源網址</p>':'')+(w.description?'<p>'+esc(w.description)+'</p>':'')+'</div><div class="admin-row-actions"><button class="secondary" type="button" data-edit="'+esc(w.id)+'">編輯</button>'+(!isVideo(w)?'<button class="danger" type="button" data-remove="'+esc(w.id)+'">刪除</button>':'')+'</div></article>').join(""):'<p class="muted-note">尚未新增作品。</p>'}
function workKindOptions(current=Object.keys(kinds)[0],exclude=""){return Object.entries(kinds).filter(([id])=>id!==exclude).map(([id,k])=>'<option value="'+esc(id)+'"'+(current===id?' selected':'')+'>'+esc(k.label)+'</option>').join("")}
function sourceInputs(prefix,work={}){return '<label for="'+prefix+'-repo">原始碼／開源網址（選填）</label><input type="url" name="repoUrl" id="'+prefix+'-repo" maxlength="2048" placeholder="https://github.com/..." value="'+esc(work.repoUrl||"")+'"><label for="'+prefix+'-demo">展示網址（選填）</label><input type="url" name="demoUrl" id="'+prefix+'-demo" maxlength="2048" placeholder="https://..." value="'+esc(work.demoUrl||"")+'">'}
function codingInputs(prefix,work={}){return sourceInputs(prefix,work)+'<details class="coding-inputs" '+(work.stack||work.snippet?'open':'')+'><summary>技術與程式碼（選填）</summary><label for="'+prefix+'-stack">使用語言／技術</label><input name="stack" id="'+prefix+'-stack" maxlength="120" placeholder="例如 C++、Python、SolidWorks" value="'+esc(work.stack||"")+'"><label for="'+prefix+'-snippet">程式碼片段</label><textarea name="snippet" id="'+prefix+'-snippet" rows="6" maxlength="12000" spellcheck="false" placeholder="貼上要展示的程式碼（純文字，不會執行）">'+esc(work.snippet||"")+'</textarea></details>'}
function syncCodingFields(form){const category=kinds[form.elements.kind.value],file=form.querySelector('input[type="file"]'),details=form.querySelector(".coding-inputs");if(details&&category?.icon==="code")details.open=true;if(file){file.required=!!category?.requiresImage;const label=form.querySelector('label[for="work-files"]');if(label)label.textContent=file.required?"作品圖片":"作品圖片／截圖（選填）"}}
let adminWorks=[],editingLink=null;
function categoryRows(){
 const entries=Object.entries(kinds),videoTarget=resolvedKind("videos");
 return entries.map(([id,c],i)=>'<article class="admin-link-row category-admin-row"><div class="category-admin-info">'+kindIcon(id)+'<div class="admin-link-info"><strong>'+esc(c.label)+'</strong><span class="meta">'+count(id)+' 件'+(id===videoTarget?' · YouTube 自動同步目的地':'')+'</span>'+(c.description?'<p>'+esc(c.description)+'</p>':'')+(c.repoUrl?'<a href="'+esc(c.repoUrl)+'" target="_blank" rel="noopener noreferrer">分類開源網址</a>':'')+'</div></div><div class="admin-row-actions"><button type="button" class="secondary category-order" data-cat-up="'+esc(id)+'" aria-label="將 '+esc(c.label)+' 上移" '+(i===0?'disabled':'')+'>上移</button><button type="button" class="secondary category-order" data-cat-down="'+esc(id)+'" aria-label="將 '+esc(c.label)+' 下移" '+(i===entries.length-1?'disabled':'')+'>下移</button><button type="button" class="secondary" data-cat-edit="'+esc(id)+'">編輯</button><button type="button" class="danger" data-cat-delete="'+esc(id)+'" '+(entries.length===1?'disabled':'')+'>刪除</button></div></article>').join("");
}
function categoryManager(){return '<section class="panel admin-panel" id="categories-admin"><div class="section-head"><div><h2>作品集分類管理</h2><p>此順序同步至首頁及作品集。刪除分類時可將作品與舊連結移至其他分類。</p></div><a class="link-more" href="/#projects">查看作品集</a></div><form id="category-form"><div class="category-form-grid"><div><label for="category-name">分類名稱</label><input id="category-name" name="label" maxlength="40" required placeholder="例如 電子專案、音樂創作"></div><div><label for="category-desc">分類說明（選填）</label><input id="category-desc" name="description" maxlength="160" placeholder="簡短描述此分類"></div></div><label for="category-repo">分類開源網址（選填）</label><input type="url" id="category-repo" name="repoUrl" maxlength="2048" placeholder="https://github.com/..."><div class="category-form-actions"><button class="primary" id="category-submit" type="submit">新增分類</button><button class="secondary" id="category-cancel" type="button" hidden>取消編輯</button></div></form><p id="category-message" class="form-message" role="status"></p><div id="category-list">'+categoryRows()+'</div></section>'}
let editingCategory=null,categoryBusy=false;
function resetCategoryForm(){editingCategory=null;document.querySelector("#category-form").reset();document.querySelector("#category-submit").textContent="新增分類";document.querySelector("#category-cancel").hidden=true}
async function categoryMutation(path,method,data){
 if(categoryBusy)return false;categoryBusy=true;const section=document.querySelector("#categories-admin"),msg=document.querySelector("#category-message");msg.classList.remove("error-banner");msg.textContent="儲存中…";const controls=[...section.querySelectorAll("button,input")].filter(x=>!x.disabled);controls.forEach(x=>x.disabled=true);
 try{const state=await api("/api/admin/categories"+path,{method,headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});applyCategories(state);resetCategoryForm();await refreshAdminList();msg.textContent="分類設定已儲存。";return true}
 catch(e){msg.textContent=e.message;msg.classList.add("error-banner");return false}
 finally{categoryBusy=false;controls.forEach(x=>{if(x.isConnected)x.disabled=false})}
}
function editCategory(id){const c=kinds[id];if(!c)return;editingCategory=id;const form=document.querySelector("#category-form");form.elements.label.value=c.label;form.elements.description.value=c.description||"";form.elements.repoUrl.value=c.repoUrl||"";document.querySelector("#category-submit").textContent="儲存分類";document.querySelector("#category-cancel").hidden=false;form.elements.label.focus()}
function deleteCategory(id){if(Object.keys(kinds).length<=1||!kinds[id])return;dialog.classList.remove("media-dialog");const target=document.querySelector("#detail-content");target.innerHTML='<h2>刪除分類「'+esc(kinds[id].label)+'」</h2><p>此分類的 '+count(id)+' 件作品將移到指定分類，圖片、開源網址與舊連結都會保留。'+(id===resolvedKind("videos")?' 之後同步的新 YouTube 影片也會放到該分類。':'')+'</p><form id="delete-category-form" class="admin-panel"><label for="category-target">移至分類</label><select id="category-target" name="target" required>'+workKindOptions("",id)+'</select><button type="submit" class="danger">確認刪除分類</button><p id="category-delete-error" class="form-message" role="status"></p></form>';dialog.showModal();const form=document.querySelector("#delete-category-form");form.onsubmit=async e=>{e.preventDefault();const btn=form.querySelector("button"),target=form.elements.target.value;btn.disabled=true;if(await categoryMutation("/"+id,"DELETE",{target})){dialog.close()}else{document.querySelector("#category-delete-error").textContent=document.querySelector("#category-message").textContent;btn.disabled=false}}}
function mountCategoryManager(){
 const form=document.querySelector("#category-form");form.onsubmit=e=>{e.preventDefault();categoryMutation(editingCategory?"/"+editingCategory:"",editingCategory?"PATCH":"POST",Object.fromEntries(new FormData(form)))};
 document.querySelector("#category-cancel").onclick=resetCategoryForm;
 document.querySelector("#category-list").onclick=e=>{const btn=e.target.closest("button");if(!btn||btn.disabled||categoryBusy)return;const d=btn.dataset;if(d.catEdit)editCategory(d.catEdit);else if(d.catDelete)deleteCategory(d.catDelete);else if(d.catUp||d.catDown){const order=Object.keys(kinds),i=order.indexOf(d.catUp||d.catDown),j=i+(d.catUp?-1:1);if(j>=0&&j<order.length){[order[i],order[j]]=[order[j],order[i]];categoryMutation("/order","PUT",{order})}}};
 if(location.hash==="#categories-admin")document.querySelector("#categories-admin").scrollIntoView({block:"start",behavior:"instant"})
}
function adminLinksList(){
 return siteLinks.length?siteLinks.map(link=>'<article class="admin-link-row"><div class="admin-link-info"><strong>'+esc(link.name)+'</strong><a href="'+esc(link.url)+'" target="_blank" rel="noopener noreferrer">'+esc(link.url)+'</a></div><div class="admin-row-actions"><button class="secondary" type="button" data-link-edit="'+esc(link.id)+'">編輯</button><button class="danger" type="button" data-link-delete="'+esc(link.id)+'">刪除</button></div></article>').join(""):'<p class="muted-note">尚未新增其他網站連結。</p>';
}
function linkManager(){return '<section class="panel admin-panel" id="site-links"><div class="section-head"><div><h2>網站連結管理</h2><p>新增後會顯示於首頁 Contact 與關於我。</p></div><a class="link-more" href="/#home">查看首頁</a></div><form id="link-form" class="link-form"><div><label for="link-name">網站名稱</label><input id="link-name" name="name" maxlength="60" required placeholder="例如 Instagram、個人作品站"></div><div><label for="link-url">網站網址</label><input id="link-url" name="url" type="url" maxlength="2048" required placeholder="https://example.com"></div><div class="link-form-actions"><button class="primary" type="submit" id="link-submit">新增連結</button><button class="secondary" type="button" id="link-cancel" hidden>取消編輯</button></div></form><p id="link-message" class="form-message" role="status"></p><div id="admin-links-list">'+adminLinksList()+'</div></section>'}
function resetLinkForm(){editingLink=null;document.querySelector("#link-form").reset();document.querySelector("#link-submit").textContent="新增連結";document.querySelector("#link-cancel").hidden=true;}
function editLink(id){const link=siteLinks.find(l=>l.id===id);if(!link)return;editingLink=id;document.querySelector("#link-name").value=link.name;document.querySelector("#link-url").value=link.url;document.querySelector("#link-submit").textContent="儲存連結";document.querySelector("#link-cancel").hidden=false;document.querySelector("#link-message").textContent="正在編輯「"+link.name+"」";document.querySelector("#link-name").focus()}
async function submitLink(e){
 e.preventDefault();const form=e.currentTarget,btn=document.querySelector("#link-submit"),msg=document.querySelector("#link-message"),id=editingLink;
 btn.disabled=true;document.querySelector("#link-cancel").disabled=true;msg.classList.remove("error-banner");msg.textContent="儲存中…";
 try{const result=await api("/api/admin/links"+(id?"/"+id:""),{method:id?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});siteLinks=id?siteLinks.map(link=>link.id===id?result.link:link):[...siteLinks,result.link];document.querySelector("#admin-links-list").innerHTML=adminLinksList();resetLinkForm();msg.textContent=id?"已更新網站連結。":"已新增網站連結。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner")}finally{btn.disabled=false;document.querySelector("#link-cancel").disabled=false}
}
async function deleteLink(id,btn){
 const link=siteLinks.find(l=>l.id===id);if(!link||!confirm("確定刪除「"+link.name+"」的網站連結？"))return;
 btn.disabled=true;const msg=document.querySelector("#link-message");msg.classList.remove("error-banner");try{await api("/api/admin/links/"+id,{method:"DELETE"});siteLinks=siteLinks.filter(l=>l.id!==id);if(editingLink===id)resetLinkForm();document.querySelector("#admin-links-list").innerHTML=adminLinksList();msg.textContent="已刪除網站連結。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner");btn.disabled=false}
}
function mountLinkManager(){editingLink=null;document.querySelector("#link-form").addEventListener("submit",submitLink);document.querySelector("#link-cancel").addEventListener("click",()=>{resetLinkForm();const msg=document.querySelector("#link-message");msg.textContent="";msg.classList.remove("error-banner")});if(location.hash==="#site-links")document.querySelector("#site-links").scrollIntoView({block:"start",behavior:"instant"})}

let editingHardware=null,editingHardwareGroup=null;
function groupOptions(){return hardwareGroups.map(group=>'<option value="'+esc(group.id)+'">'+esc(group.name)+'</option>').join("")}
function adminHardwareGroupList(){return hardwareGroups.map(group=>'<article class="admin-link-row hardware-group-row"><div class="admin-link-info"><strong>'+esc(group.name)+'</strong><span class="meta">'+groupItems(group.id).length+' 項規格</span></div><div class="admin-row-actions"><button type="button" class="secondary" data-group-edit="'+esc(group.id)+'">重新命名</button><button type="button" class="danger" data-group-delete="'+esc(group.id)+'" '+(groupItems(group.id).length||hardwareGroups.length<=1?'disabled title="請先移動設備並保留至少一個群組"':'')+'>刪除群組</button></div></article>').join("")}
function hardwareAdminList(){return hardwareGroups.map(group=>{const items=groupItems(group.id);return '<section class="admin-hardware-group-block"><h3>'+esc(group.name)+'</h3>'+(items.length?items.map(item=>'<article class="admin-link-row"><div class="admin-link-info"><span class="meta">'+esc(hardwareType(item.category)[0])+'</span><strong>'+esc(item.name)+'</strong>'+(item.details?'<p>'+esc(item.details)+'</p>':'')+'</div><div class="admin-row-actions"><button type="button" class="secondary" data-hardware-edit="'+esc(item.id)+'">編輯</button><button type="button" class="danger" data-hardware-delete="'+esc(item.id)+'">刪除</button></div></article>').join(""):'<p class="muted-note">尚未加入設備規格。</p>')+'</section>'}).join("")}
function hardwareManager(){return '<section class="panel admin-panel" id="hardware-admin"><div class="section-head"><div><h2>硬體設備管理</h2><p>依不同機器建立群組，再加入各自的規格與設備。</p></div><a class="link-more" href="/#hardware">查看硬體設備</a></div><div class="hardware-management-block"><h3>設備群組</h3><form id="hardware-group-form" class="hardware-group-form"><div><label for="hardware-group-name">群組名稱</label><input id="hardware-group-name" name="name" maxlength="40" required placeholder="例如 Server、NAS、Laptop"></div><div class="link-form-actions"><button class="primary" type="submit" id="group-submit">新增群組</button><button class="secondary" type="button" id="group-cancel" hidden>取消編輯</button></div></form><p id="group-message" class="form-message" role="status"></p><div id="admin-hardware-groups">'+adminHardwareGroupList()+'</div></div><div class="hardware-management-block"><h3>新增或編輯規格</h3><form id="hardware-form" class="hardware-form"><div><label for="hardware-group">所屬群組</label><select id="hardware-group" name="groupId" required>'+groupOptions()+'</select></div><div><label for="hardware-category">設備類別</label><select id="hardware-category" name="category">'+Object.entries(hardwareCategories).map(([id,type])=>'<option value="'+id+'">'+esc(type[0])+'</option>').join("")+'</select></div><div class="hardware-detail-field"><label for="hardware-name">設備名稱或型號</label><input id="hardware-name" name="name" maxlength="120" required placeholder="例如 Intel Core i3-12100"></div><div class="hardware-detail-field"><label for="hardware-details">規格與說明（選填）</label><textarea id="hardware-details" name="details" maxlength="500" rows="2" placeholder="容量、版本、用途等"></textarea></div><div class="link-form-actions"><button class="primary" type="submit" id="hardware-submit">新增設備</button><button class="secondary" type="button" id="hardware-cancel" hidden>取消編輯</button></div></form><p id="hardware-message" class="form-message" role="status"></p><div id="admin-hardware-list">'+hardwareAdminList()+'</div></div></section>'}
function refreshHardwareUI(preferred){
 const select=document.querySelector("#hardware-group"),selected=preferred||select.value;
 select.innerHTML=groupOptions();if(hardwareGroups.some(g=>g.id===selected))select.value=selected;
 document.querySelector("#admin-hardware-groups").innerHTML=adminHardwareGroupList();
 document.querySelector("#admin-hardware-list").innerHTML=hardwareAdminList();
}
function resetGroupForm(){editingHardwareGroup=null;document.querySelector("#hardware-group-form").reset();document.querySelector("#group-submit").textContent="新增群組";document.querySelector("#group-cancel").hidden=true}
function editHardwareGroup(id){const group=hardwareGroups.find(g=>g.id===id);if(!group)return;editingHardwareGroup=id;document.querySelector("#hardware-group-name").value=group.name;document.querySelector("#group-submit").textContent="儲存群組";document.querySelector("#group-cancel").hidden=false;document.querySelector("#hardware-group-name").focus()}
async function submitHardwareGroup(e){
 e.preventDefault();const form=e.currentTarget,btn=document.querySelector("#group-submit"),cancel=document.querySelector("#group-cancel"),msg=document.querySelector("#group-message"),id=editingHardwareGroup;
 btn.disabled=true;cancel.disabled=true;msg.classList.remove("error-banner");msg.textContent="儲存中…";
 try{const {group}=await api("/api/admin/hardware/groups"+(id?"/"+id:""),{method:id?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});hardwareGroups=id?hardwareGroups.map(g=>g.id===id?group:g):[...hardwareGroups,group];refreshHardwareUI(group.id);resetGroupForm();msg.textContent=id?"群組名稱已更新。":"已新增設備群組，可於下方加入規格。"}catch(err){msg.textContent=err.message;msg.classList.add("error-banner")}finally{btn.disabled=false;cancel.disabled=false}
}
async function deleteHardwareGroup(id,btn){
 const group=hardwareGroups.find(g=>g.id===id);if(!group||groupItems(id).length||!confirm("確定刪除空白群組「"+group.name+"」？"))return;
 btn.disabled=true;const msg=document.querySelector("#group-message");msg.classList.remove("error-banner");try{await api("/api/admin/hardware/groups/"+id,{method:"DELETE"});hardwareGroups=hardwareGroups.filter(g=>g.id!==id);if(editingHardwareGroup===id)resetGroupForm();refreshHardwareUI();msg.textContent="已刪除空白群組。"}catch(err){msg.textContent=err.message;msg.classList.add("error-banner");btn.disabled=false}
}
function resetHardwareForm(preferred){editingHardware=null;document.querySelector("#hardware-form").reset();const select=document.querySelector("#hardware-group");if(preferred&&hardwareGroups.some(g=>g.id===preferred))select.value=preferred;document.querySelector("#hardware-submit").textContent="新增設備";document.querySelector("#hardware-cancel").hidden=true}
function editHardware(id){const item=hardwareItems.find(it=>it.id===id);if(!item)return;editingHardware=id;document.querySelector("#hardware-group").value=item.groupId;document.querySelector("#hardware-category").value=item.category;document.querySelector("#hardware-name").value=item.name;document.querySelector("#hardware-details").value=item.details||"";document.querySelector("#hardware-submit").textContent="儲存設備";document.querySelector("#hardware-cancel").hidden=false;document.querySelector("#hardware-message").textContent="正在編輯「"+item.name+"」";document.querySelector("#hardware-name").focus()}
async function submitHardware(e){
 e.preventDefault();const form=e.currentTarget,btn=document.querySelector("#hardware-submit"),cancel=document.querySelector("#hardware-cancel"),msg=document.querySelector("#hardware-message"),id=editingHardware;
 btn.disabled=true;cancel.disabled=true;msg.classList.remove("error-banner");msg.textContent="儲存中…";
 try{const result=await api("/api/admin/hardware"+(id?"/"+id:""),{method:id?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(form)))});hardwareItems=id?hardwareItems.map(it=>it.id===id?result.item:it):[...hardwareItems,result.item];refreshHardwareUI(result.item.groupId);resetHardwareForm(result.item.groupId);msg.textContent=id?"已更新設備。":"已新增設備。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner")}finally{btn.disabled=false;cancel.disabled=false}
}
async function deleteHardware(id,btn){
 const item=hardwareItems.find(it=>it.id===id);if(!item||!confirm("確定刪除「"+item.name+"」的設備資料？"))return;
 btn.disabled=true;const msg=document.querySelector("#hardware-message");msg.classList.remove("error-banner");try{await api("/api/admin/hardware/"+id,{method:"DELETE"});hardwareItems=hardwareItems.filter(it=>it.id!==id);if(editingHardware===id)resetHardwareForm(item.groupId);refreshHardwareUI();msg.textContent="已刪除設備。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner");btn.disabled=false}
}
function mountHardwareManager(){
 editingHardware=null;editingHardwareGroup=null;
 document.querySelector("#hardware-group-form").addEventListener("submit",submitHardwareGroup);
 document.querySelector("#group-cancel").addEventListener("click",()=>{resetGroupForm();const msg=document.querySelector("#group-message");msg.textContent="";msg.classList.remove("error-banner")});
 document.querySelector("#hardware-form").addEventListener("submit",submitHardware);
 document.querySelector("#hardware-cancel").addEventListener("click",()=>{resetHardwareForm(document.querySelector("#hardware-group").value);const msg=document.querySelector("#hardware-message");msg.textContent="";msg.classList.remove("error-banner")});
 if(location.hash==="#hardware-admin")document.querySelector("#hardware-admin").scrollIntoView({block:"start",behavior:"instant"})
}
async function loadAdmin(){const mount=document.querySelector("#admin-content");if(!mount)return;try{const status=await api("/api/admin/status");if(!ownerView||status.admin!==true){location.replace("/#home");return}
const [d,p,c,g]=await Promise.all([api("/api/admin/works"),api("/api/portfolio"),api("/api/content"),api("/api/admin/comments")]);applyCms(c);phraseDraft=[...terminalPhrases];adminComments=g.comments||[];applyCategories(p);adminWorks=d.works;works=p.works;syncStatus=p.youtube;siteLinks=p.links||[];hardwareItems=p.hardware||[];hardwareGroups=p.hardwareGroups||[];canManageLinks=ownerView&&p.canManageLinks===true;loaded=true;mount.className="admin-shell";
mount.innerHTML='<div class="admin-top"><span class="status">已登入管理員</span><a class="secondary" target="_top" href="/signout-with-chatgpt?return_to=/admin">登出</a></div>'+adminShortcuts()+categoryManager()+'<div class="admin-grid" id="works-admin"><section class="panel admin-panel"><div class="section-head"><div><p class="section-kicker">UPLOAD</p><h2>新增作品</h2></div></div><form id="upload-form"><label for="kind">分類</label><select name="kind" id="kind" required>'+workKindOptions()+'</select><label for="work-title">作品名稱</label><input name="title" id="work-title" maxlength="100" placeholder="輸入作品名稱" required><label for="work-desc">作品說明（選填）</label><textarea name="description" id="work-desc" maxlength="1500" rows="4" placeholder="例如創作過程、使用軟體、拍攝資訊"></textarea>'+codingInputs("work")+'<label for="work-files">作品圖片</label><div class="file-area"><input type="file" name="images" id="work-files" accept="image/jpeg,image/png,image/webp,image/gif" multiple required><p>JPG、PNG、WEBP、GIF；最多 6 張，單張 6 MB，總共 20 MB。第一張為封面。</p><div id="file-preview" class="upload-previews"></div></div><button type="submit" class="primary" id="upload-submit">發布作品</button><p id="upload-message" class="form-message" role="status"></p></form></section><section class="panel admin-panel"><div class="section-head"><div><p class="section-kicker">YOUTUBE</p><h2>影片同步</h2></div></div><a class="profile-link" href="'+channel+'" target="_blank" rel="noopener noreferrer">▶ Rueith 叡靈 <span>@Rueith</span></a><div id="sync-summary">'+syncText()+'</div><p>從公開頻道自動取得新影片，保留既有清單，不會重複加入影片。</p><button type="button" id="sync-now" class="secondary">立即同步</button><p id="sync-message" class="form-message" role="status"></p></section></div><section class="panel admin-panel admin-library" id="works-library"><div class="section-head"><h2>已發布的作品 <span class="meta">'+adminWorks.length+' 件</span></h2><a class="link-more" href="/#projects">前往作品集</a></div><div id="admin-work-list">'+adminList(adminWorks)+'</div><details class="admin-video-details"><summary>已同步 YouTube 影片（<span id="admin-video-count">'+works.filter(isVideo).length+'</span> 部）</summary><div id="admin-video-list">'+adminList(works.filter(isVideo))+'</div></details></section>'+skillManager()+bannerManager()+presentationManager()+linkManager()+hardwareManager()+Object.keys(cmsConfig).map(cmsManager).join("")+newsManager()+phraseManager()+commentManager();
const workForm=document.querySelector("#upload-form");workForm.addEventListener("submit",uploadWork);workForm.elements.kind.addEventListener("change",()=>syncCodingFields(workForm));syncCodingFields(workForm);document.querySelector("#work-files").addEventListener("change",previewFiles);document.querySelector("#sync-now").addEventListener("click",syncNow);mountCategoryManager();mountLinkManager();mountHardwareManager();mountCmsManager();mountNewsManager();mountAdditionalAdmin();mountSkillManager();mountBannerManager();mountPresentationManager();mountAdminSections();window.scrollTo({top:0,behavior:"instant"});
}catch(e){mount.innerHTML='<p class="error-banner">'+esc(e.message)+'</p><button class="secondary" onclick="location.reload()">重新整理</button>'}}
let previewUrls=[];
function clearPreview(){for(const url of previewUrls) URL.revokeObjectURL(url);previewUrls=[];const p=document.querySelector("#file-preview");if(p)p.innerHTML=""}
function previewFiles(){clearPreview();const files=[...document.querySelector("#work-files").files],p=document.querySelector("#file-preview");for(const file of files.slice(0,6)){const url=URL.createObjectURL(file);previewUrls.push(url);const img=document.createElement("img");img.src=url;img.alt=file.name;p.append(img)}if(files.length>6){const warning=document.createElement("p");warning.textContent="請選擇最多 6 張圖片。";p.append(warning)}}
async function refreshAdminList(){const p=await api("/api/portfolio");applyCategories(p);works=p.works;adminWorks=works.filter(w=>!isVideo(w));syncStatus=p.youtube;document.querySelector("#admin-work-list").innerHTML=adminList(adminWorks);document.querySelector("#admin-video-list").innerHTML=adminList(works.filter(isVideo));document.querySelector("#admin-video-count").textContent=works.filter(isVideo).length;document.querySelector(".admin-library .section-head h2 .meta").textContent=adminWorks.length+" 件";document.querySelector("#sync-summary").innerHTML=syncText();document.querySelector("#category-list").innerHTML=categoryRows();const form=document.querySelector("#upload-form"),selected=form.elements.kind.value;form.elements.kind.innerHTML=workKindOptions(resolvedKind(selected));syncCodingFields(form)}
async function uploadWork(e){e.preventDefault();const form=e.currentTarget,btn=document.querySelector("#upload-submit"),msg=document.querySelector("#upload-message");const files=[...form.querySelector("input[type=file]").files];if((kinds[form.elements.kind.value]?.requiresImage&&!files.length)||files.length>6||files.some(f=>f.size>6*1024*1024)||files.reduce((s,f)=>s+f.size,0)>20*1024*1024){msg.textContent="最多 6 張圖片，單張 6 MB、總共 20 MB 以內；需圖片的分類至少附一張。";msg.classList.add("error-banner");return}btn.disabled=true;msg.classList.remove("error-banner");msg.textContent="正在上傳與發布…";try{await api("/api/admin/works",{method:"POST",body:new FormData(form)});form.reset();syncCodingFields(form);clearPreview();await refreshAdminList();msg.textContent="發布成功！作品已加入網站作品集。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner")}finally{btn.disabled=false}}
async function syncNow(){const btn=document.querySelector("#sync-now"),msg=document.querySelector("#sync-message");btn.disabled=true;msg.textContent="正在取得 YouTube 影片…";msg.classList.remove("error-banner");try{const state=await api("/api/sync",{method:"POST"});await refreshAdminList();msg.textContent="同步完成，共 "+state.count+" 部影片（新增 "+state.added+" 部）。"}catch(e){msg.textContent=e.message;msg.classList.add("error-banner");try{await refreshAdminList()}catch{}}finally{btn.disabled=false}}
function editWork(id){
 const work=works.find(w=>w.id===id);if(!work)return;const video=isVideo(work);dialog.classList.remove("media-dialog");
 document.querySelector("#detail-content").innerHTML='<h2>'+ (video?"編輯影片的分類與連結":"編輯作品")+'</h2>'+(video?'<p>'+esc(work.title)+'</p>':'')+'<form id="edit-form" class="admin-panel"><label for="edit-kind">分類</label><select id="edit-kind" name="kind">'+workKindOptions(work.kind)+'</select>'+(video?sourceInputs("edit",work):'<label for="edit-title">作品名稱</label><input required id="edit-title" name="title" maxlength="100" value="'+esc(work.title)+'"><label for="edit-desc">作品說明</label><textarea id="edit-desc" name="description" rows="4" maxlength="1500">'+esc(work.description)+'</textarea>'+codingInputs("edit",work))+'<button class="primary" type="submit">儲存變更</button><p class="form-message" id="edit-message" role="status"></p></form>';
 const form=document.querySelector("#edit-form");syncCodingFields(form);form.elements.kind.addEventListener("change",()=>syncCodingFields(form));dialog.showModal();
 form.onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector("button");btn.disabled=true;try{await api("/api/admin/"+(video?"videos/":"works/")+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(new FormData(f)))});await refreshAdminList();dialog.close()}catch(e){document.querySelector("#edit-message").textContent=e.message;btn.disabled=false}}
}
async function removeWork(id,btn){const work=adminWorks.find(w=>w.id===id);if(!work||!confirm("確定刪除「"+work.title+"」及其圖片？此操作無法復原。"))return;btn.disabled=true;try{await api("/api/admin/works/"+id,{method:"DELETE"});await refreshAdminList()}catch(e){alert(e.message);btn.disabled=false}}
// Skill tree content follows Rueith's own profile and portfolio categories.
const defaultSkillBranches=[
 {id:"mechanical",name:"機械設計",en:"MECHANICAL",position:[26,31,25,25],description:"從機器人結構到 CAD 建模，讓設計從想法變成可製作的零件。",skills:[
  {id:"solidworks",name:"SolidWorks",detail:"使用 SolidWorks 2026 進行 3D 零件與組件建模。",position:[11,12,25,6],link:"#projects/models",linkText:"查看建模作品"},
  {id:"autocad",name:"AutoCAD",detail:"使用 AutoCAD 2026 進行工程圖與 CAD 設計。",position:[31,10,25,14],link:"#projects/models",linkText:"查看建模作品"},
  {id:"frc",name:"FRC 結構",detail:"曾參與 FRC 8584 團隊的結構相關工作。",position:[9.5,42,25,34],link:"#experience",linkText:"查看經歷"}
 ]},
 {id:"coding",name:"程式開發",en:"CODING",position:[73,26,75,25],description:"以 C++ 學習程式設計，持續探索用程式解決問題。",skills:[
  {id:"cpp",name:"C++",detail:"自我介紹中提到的主要程式語言，持續學習與實作。",position:[90,11,75,13],link:"#projects/coding",linkText:"查看程式作品"}
 ]},
 {id:"hardware",name:"電腦硬體",en:"HARDWARE",position:[24,67,25,64],description:"關注電腦零組件、主機配置與組裝。",skills:[
  {id:"pcbuilding",name:"電腦組裝",detail:"喜歡研究電腦零組件，也參與過華碩校園組裝王相關活動。",position:[10,86,25,74],link:"#hardware",linkText:"查看硬體設備"}
 ]},
 {id:"visual",name:"影像創作",en:"VISUAL MEDIA",position:[77,60,75,64],description:"透過照片與影片記錄創作、生活和學習過程。",skills:[
  {id:"photo",name:"攝影",detail:"用相機記錄喜歡的畫面和生活。",position:[91,40,75,74],link:"#projects/photos",linkText:"查看攝影作品"},
  {id:"video",name:"影片創作",detail:"經由 YouTube 頻道分享影片與創作紀錄。",position:[90,83,75,82],link:"#projects/videos",linkText:"查看影片作品"}
 ]},
 {id:"music",name:"音樂創作",en:"MUSIC",position:[50,79,50,87],description:"對 Vocaloid 音樂有興趣，目前正在學習製作歌曲。",skills:[
  {id:"vocaloid",name:"Vocaloid 製作",detail:"目前正在學習用 Vocaloid 製作歌曲。",position:[50,94,50,95],learning:true}
 ]}
];
let skillBranches=structuredClone(defaultSkillBranches);
function graphLayout(){
 const canonical=skillBranches.length===defaultSkillBranches.length&&skillBranches.every((g,i)=>g.id===defaultSkillBranches[i].id&&g.skills.length===defaultSkillBranches[i].skills.length&&g.skills.every((n,j)=>n.id===defaultSkillBranches[i].skills[j].id));
 if(canonical){return {groups:skillBranches.map((g,i)=>({...g,position:defaultSkillBranches[i].position,skills:g.skills.map((n,j)=>({...n,position:defaultSkillBranches[i].skills[j].position}))})),style:"",dynamic:false}}
 const sides=[[],[]];skillBranches.forEach((g,i)=>sides[i%2].push(g));
 const desktopH=Math.max(650,...sides.map(side=>side.reduce((sum,g)=>sum+Math.max(120,g.skills.length*92)+32,84)));
 const mobileH=Math.max(420,...sides.map(side=>side.reduce((sum,g)=>sum+88+g.skills.length*80+32,210)));
 const groups=[];
 sides.forEach((side,index)=>{let y=42,ym=215;
  const branchX=index?70:30,leafX=index?89:11,mx=index?75:25;
  for(const group of side){
   const block=Math.max(120,group.skills.length*92),mid=y+block/2;
   const skills=group.skills.map((node,j)=>({...node,position:[leafX,(y+(block-group.skills.length*92)/2+j*92+46)/desktopH*100,mx,(ym+80+j*80)/mobileH*100]}));
   groups.push({...group,position:[branchX,mid/desktopH*100,mx,ym/mobileH*100],skills});
   y+=block+32;ym+=88+group.skills.length*80+32;
  }
 });
 return {groups,style:"--tree-h:"+desktopH+"px;--tree-mobile-h:"+mobileH+"px;--mobile-core-y:"+(110/mobileH*100)+"%",dynamic:true};
}
function skillPosition(p){return "--sx:"+p[0]+"%;--sy:"+p[1]+"%;--mx:"+p[2]+"%;--my:"+p[3]+"%"}
function skillNode(item,group,branch=false){
 return '<button type="button" class="skill-node '+(branch?'skill-branch':'skill-leaf')+(item.learning?' skill-learning':'')+'" data-skill-id="'+esc(item.id)+'" data-skill-group="'+esc(group.id)+'" style="'+skillPosition(item.position)+'" aria-label="'+esc(item.name+(item.learning?"（學習中）":""))+'"><span class="neuron-dot" aria-hidden="true"></span><span class="skill-node-label">'+esc(item.name)+(branch?'<small>'+esc(item.en)+'</small>':item.learning?'<small>學習中</small>':"")+'</span></button>';
}
function skillsPage(){
 const layout=graphLayout();
 const nodes=layout.groups.map(branch=>skillNode(branch,branch,true)+branch.skills.map(skill=>skillNode(skill,branch)).join("")).join("");
 return '<div class="skill-page"><div class="skill-page-heading">'+head("SKILL TREE","技能樹","點選神經節點，探索我的技能與學習方向。")+(cmsOwner?'<div class="skill-heading-actions"><a class="secondary" href="/admin#skill-admin">管理技能樹</a></div>':"")+'</div><section class="skill-network '+(layout.dynamic?"skill-dynamic":"")+'" style="'+layout.style+'" aria-label="Rueith 的互動技能樹"><canvas class="skill-connections" aria-hidden="true"></canvas><div class="skill-core-halo" aria-hidden="true"></div><div class="skill-core-wrap"><a href="#home" class="chip skill-core" aria-label="收合技能樹並返回首頁" title="返回首頁" data-skill-id="core"><div class="chip-frame wrench-frame">'+wrenchIcon+'<span class="chip-scan"></span></div></a></div>'+nodes+'</section>'+(skillBranches.length?'':'<p class="panel empty">尚未新增技能分支。</p>')+'<div class="skill-legend"><span><i class="legend-neuron"></i> 技能領域</span><span><i class="legend-leaf"></i> 技能節點</span><span><i class="legend-leaf legend-learning"></i> 學習中</span></div></div>';
}
let networkState=null,networkFrame=0,networkObserver=null,networkVisibilityObserver=null,selectedSkill=null;
function networkPath(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,dist=Math.hypot(dx,dy)||1,bend=Math.min(40,dist*.16),nx=-dy/dist,ny=dx/dist;
 return {a,b,c:{x:a.x+dx*.33+nx*bend,y:a.y+dy*.33+ny*bend},d:{x:a.x+dx*.69-nx*bend*.45,y:a.y+dy*.69-ny*bend*.45}};
}
function networkPoint(p,t){const u=1-t;return {x:u*u*u*p.a.x+3*u*u*t*p.c.x+3*u*t*t*p.d.x+t*t*t*p.b.x,y:u*u*u*p.a.y+3*u*u*t*p.c.y+3*u*t*t*p.d.y+t*t*t*p.b.y}}
function measureSkillNetwork(){
 const n=networkState;if(!n||!n.board.isConnected)return;
 const rect=n.board.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,liteMotion?1:1.25,Math.sqrt(3000000/Math.max(1,rect.width*rect.height)));
 n.w=rect.width;n.h=rect.height;n.canvas.width=Math.round(n.w*ratio);n.canvas.height=Math.round(n.h*ratio);n.ctx.setTransform(ratio,0,0,ratio,0,0);
 const location=id=>{const el=n.board.querySelector('[data-skill-id="'+id+'"]'),b=el.getBoundingClientRect();return {x:b.left+b.width/2-rect.left,y:b.top+b.height/2-rect.top}};
 n.edges=[];for(const group of skillBranches){n.edges.push({parent:"core",child:group.id,group:group.id,path:networkPath(location("core"),location(group.id)),root:true});for(const skill of group.skills)n.edges.push({parent:group.id,child:skill.id,group:group.id,path:networkPath(location(group.id),location(skill.id)),root:false})}
 drawSkillNetwork(performance.now());
}
function drawSkillNetwork(now){
 const n=networkState;if(!n||!n.board.isConnected)return;const {ctx,w,h,edges}=n;if(!w||!h)return;
 ctx.clearRect(0,0,w,h);const rgb=document.body.classList.contains("light")?"64,166,240":"255,48,48",chosen=selectedSkill;
 const stroke=(p)=>{ctx.beginPath();ctx.moveTo(p.a.x,p.a.y);ctx.bezierCurveTo(p.c.x,p.c.y,p.d.x,p.d.y,p.b.x,p.b.y);ctx.stroke()};
 for(let i=0;i<edges.length;i++){
  const edge=edges[i],p=edge.path,active=chosen&&(chosen.id===edge.child||chosen.id===edge.group||chosen.group===edge.group&&edge.root);
  const fade=chosen&&!active ? .38 : 1;
  ctx.shadowColor="rgba("+rgb+",.45)";ctx.shadowBlur=liteMotion?0:active?8:edge.root?4:2;ctx.lineWidth=edge.root?1.8:1.15;
  ctx.strokeStyle="rgba("+rgb+","+(active ? .85 : edge.root ? .43 : .34)*fade+")";stroke(p);ctx.shadowBlur=0;
  // Delicate offshoots ending in little synaptic dots, branching off the primary neurites.
  if(edge.root){
   for(let j=0;j<2;j++){const q=networkPoint(p,.40+j*.22),r=networkPoint(p,.48+j*.22),vx=r.x-q.x,vy=r.y-q.y,mag=Math.hypot(vx,vy)||1,side=j%2===0?1:-1,len=Math.min(27,Math.hypot(p.b.x-p.a.x,p.b.y-p.a.y)*.15),end={x:q.x-vy/mag*len*side,y:q.y+vx/mag*len*side};ctx.lineWidth=.8;ctx.strokeStyle="rgba("+rgb+","+.25*fade+")";ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.quadraticCurveTo(q.x+vx*.4,q.y+vy*.4,end.x,end.y);ctx.stroke();ctx.fillStyle="rgba("+rgb+","+.54*fade+")";ctx.beginPath();ctx.arc(end.x,end.y,2,0,Math.PI*2);ctx.fill()}
  }
  if(motionOn&&!liteMotion&&visualsAllowed()&&n.visible){const t=((now*(edge.root ? .00017 : .00025)+i*.191)%1+1)%1,pt=networkPoint(p,t);ctx.shadowColor="rgb("+rgb+")";ctx.shadowBlur=12;ctx.fillStyle="rgba("+rgb+","+(active?1:.78)*fade+")";ctx.beginPath();ctx.arc(pt.x,pt.y,edge.root?2.7:2.2,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0}
 }
}
function stopSkillNetwork(clear=true){if(networkFrame)clearTimeout(networkFrame);networkFrame=0;if(clear){networkObserver?.disconnect();networkVisibilityObserver?.disconnect();networkVisibilityObserver=null;networkObserver=null;networkState=null;selectedSkill=null}}
function animateSkillNetwork(){
 if(!networkState?.visible||!networkState.board.isConnected||liteMotion||!motionOn||!visualsAllowed()||networkFrame)return;
 const tick=()=>{networkFrame=0;if(!networkState?.visible||!networkState.board.isConnected||liteMotion||!motionOn||!visualsAllowed())return;drawSkillNetwork(performance.now());networkFrame=setTimeout(tick,50)};
 networkFrame=setTimeout(tick,50)
}
function mountSkillNetwork(){
 stopSkillNetwork();
 const board=content.querySelector(".skill-network");if(!board)return;
 const canvas=board.querySelector("canvas"),ctx=canvas.getContext("2d");if(!ctx)return;
 const bounds=board.getBoundingClientRect();networkState={board,canvas,ctx,w:0,h:0,edges:[],visible:bounds.bottom>0&&bounds.top<innerHeight};
 board.classList.toggle("network-in-view",networkState.visible);
 measureSkillNetwork();if("ResizeObserver" in window){networkObserver=new ResizeObserver(measureSkillNetwork);networkObserver.observe(board)}
 if("IntersectionObserver" in window){networkVisibilityObserver=new IntersectionObserver(entries=>{if(!networkState||networkState.board!==board)return;networkState.visible=entries[0].isIntersecting;board.classList.toggle("network-in-view",networkState.visible);if(networkState.visible){drawSkillNetwork(performance.now());animateSkillNetwork()}else stopSkillNetwork(false)},{threshold:0});networkVisibilityObserver.observe(board)}
 animateSkillNetwork();
}
function selectSkill(id){
 const board=content.querySelector(".skill-network");if(!board)return;
 if(id==="core"){selectedSkill=null;board.classList.remove("has-skill-selection");board.querySelectorAll(".skill-node").forEach(el=>el.classList.remove("skill-selected","skill-connected"));drawSkillNetwork(performance.now());return}
 const branch=skillBranches.find(g=>g.id===id||g.skills.some(s=>s.id===id));if(!branch)return;
 const item=branch.id===id?branch:branch.skills.find(s=>s.id===id),isBranch=branch.id===id;
 selectedSkill={id,group:branch.id};board.classList.add("has-skill-selection");board.querySelectorAll(".skill-node").forEach(el=>{el.classList.toggle("skill-selected",el.dataset.skillId===id);el.classList.toggle("skill-connected",el.dataset.skillGroup===branch.id)});
 drawSkillNetwork(performance.now());dialog.classList.remove("media-dialog");
 document.querySelector("#detail-content").innerHTML='<article class="article-content skill-detail"><p class="eyebrow">'+esc(branch.en)+'</p><h2>'+esc(item.name)+'</h2><p>'+esc(isBranch?item.description:item.detail)+'</p>'+(item.learning?'<p class="skill-learning-note">目前學習中</p>':"")+(isBranch?'<div class="skill-detail-list">'+branch.skills.map(s=>'<button type="button" class="secondary" data-dialog-skill="'+esc(s.id)+'">'+esc(s.name)+'</button>').join("")+'</div>':item.link?'<a href="'+esc(item.link)+'" class="secondary" data-skill-navigate>'+esc(item.linkText)+'</a>':"")+'</article>';
 if(!dialog.open)dialog.showModal();
}
dialog.addEventListener("click",event=>{const target=event.target.closest("[data-dialog-skill],[data-skill-navigate]");if(!target)return;if(target.hasAttribute("data-dialog-skill"))selectSkill(target.dataset.dialogSkill);else dialog.close()});
let currentPageTransition=null,returningSkill=false,homeSkillAnchor=null,pendingHomeSkillAnchor=null,currentSkillFlight=null;
// Keep the two CPU positions in viewport coordinates, independently of the
// large homepage banner and of the skill network's responsive dimensions.
function anchorScrollTop(rect,screenY,scrollY,maxScroll){return Math.max(0,Math.min(maxScroll,scrollY+rect.top+rect.height/2-screenY))}
function captureHomeSkillAnchor(){
 const dock=content.querySelector(".chip-dock"),chip=content.querySelector(".skill-entry");
 if(!dock||!chip)return null;
 const r=dock.getBoundingClientRect(),headerBottom=document.querySelector("header").getBoundingClientRect().bottom;
 const center=r.top+r.height/2,visible=r.bottom>headerBottom&&r.top<innerHeight;
 return {screenY:visible?center:innerHeight/2,viewportHeight:innerHeight};
}
function positionCpu(selector,screenY=innerHeight/2){
 const cpu=content.querySelector(selector);if(!cpu)return;
 let rect=cpu.getBoundingClientRect();
 const skillPage=selector===".skill-core-wrap"?content.querySelector(".skill-page"):null;
 // A short or top-aligned custom skill tree can need extra room to center,
 // especially on a tall mobile display. Only add space when necessary.
 if(skillPage){
  const wanted=window.scrollY+rect.top+rect.height/2-screenY;
  if(wanted<0){skillPage.style.paddingTop=Math.ceil(-wanted)+"px";rect=cpu.getBoundingClientRect()}
  const remaining=window.scrollY+rect.top+rect.height/2-screenY-Math.max(0,document.documentElement.scrollHeight-innerHeight);
  if(remaining>0){skillPage.style.paddingBottom=Math.ceil(remaining)+"px";rect=cpu.getBoundingClientRect()}
 }
 const maxScroll=Math.max(0,document.documentElement.scrollHeight-innerHeight);
 window.scrollTo({top:anchorScrollTop(rect,screenY,window.scrollY,maxScroll),behavior:"instant"});
}
function returnCpuY(anchor,viewportHeight){return anchor?anchor.screenY*viewportHeight/Math.max(1,anchor.viewportHeight):viewportHeight/2}
// Native shared-element transitions are used on full-motion browsers. On
// mobile/lite and browsers without them, animate only a fixed-size CPU clone.
function captureCpuFlight(){
 const cpu=content.querySelector(".skill-entry,.skill-core");if(!cpu)return null;
 const r=cpu.getBoundingClientRect();
 if(!r.width||!r.height||r.bottom<=0||r.top>=innerHeight||r.right<=0||r.left>=innerWidth)return null;
 const clone=cpu.cloneNode(true);clone.removeAttribute("id");clone.removeAttribute("href");clone.removeAttribute("data-skill-id");clone.setAttribute("aria-hidden","true");clone.tabIndex=-1;clone.classList.add("skill-flight");
 Object.assign(clone.style,{top:r.top+"px",left:r.left+"px",width:r.width+"px",height:r.height+"px"});
 return {clone,r};
}
function cancelSkillFlight(){
 if(!currentSkillFlight)return;
 const {clone,flight,arrival}=currentSkillFlight;currentSkillFlight=null;flight.cancel();arrival?.cancel();clone.remove();
}
function playCpuFlight(source){
 const target=content.querySelector(".skill-entry,.skill-core");
 if(!source||!target||typeof source.clone.animate!=="function"){document.documentElement.classList.remove("skill-flying");return false}
 const end=target.getBoundingClientRect(),{clone,r}=source;
 if(!end.width||!end.height){document.documentElement.classList.remove("skill-flying");return false}
 const duration=liteMotion?460:640;
 document.body.append(clone);
 const flight=clone.animate([
  {transform:"translate3d(0,0,0) scale(1)",opacity:1,offset:0},
  {transform:"translate3d("+(end.left-r.left)+"px,"+(end.top-r.top)+"px,0) scale("+(end.width/r.width)+","+(end.height/r.height)+")",opacity:1,offset:.78},
  {transform:"translate3d("+(end.left-r.left)+"px,"+(end.top-r.top)+"px,0) scale("+(end.width/r.width)+","+(end.height/r.height)+")",opacity:0,offset:1}
 ],{duration,easing:"cubic-bezier(.2,.75,.25,1)",fill:"forwards"});
 const arrival=target.animate([{opacity:0,offset:0},{opacity:0,offset:.68},{opacity:1,offset:1}],{duration,fill:"both"});
 const active={clone,flight,arrival};currentSkillFlight=active;
 flight.finished.catch(()=>{}).finally(()=>{if(currentSkillFlight!==active)return;currentSkillFlight=null;clone.remove();arrival.cancel();document.documentElement.classList.remove("skill-flying")});
 return true;
}
content.addEventListener("click",event=>{
 if(event.target.closest(".skill-entry")&&event.button===0&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey)pendingHomeSkillAnchor=captureHomeSkillAnchor();
},true);
function changePage(){
 if(location.pathname==="/admin"&&document.querySelector(".admin-shell")){selectAdminSection();window.scrollTo({top:0,behavior:"instant"});return}
 dismissWelcomeForNavigation();
 const wasHome=!!content.querySelector(".skill-entry"),wasSkill=!!content.querySelector(".skill-network"),next=(location.hash.slice(1)||"home").split("/")[0];
 const special=(wasHome&&next==="skills")||(wasSkill&&next==="home");
 if(wasHome&&next==="skills")homeSkillAnchor=pendingHomeSkillAnchor||captureHomeSkillAnchor();
 pendingHomeSkillAnchor=null;
 if(wasSkill&&next!=="home")homeSkillAnchor=null;
 returningSkill=wasSkill&&next==="home";
 const scrollTarget=next==="skills"?"skill":returningSkill?"home-cpu":null;
 currentPageTransition?.skipTransition();cancelSkillFlight();document.documentElement.classList.remove("skill-flying");
 const update=()=>{render(false,scrollTarget);returningSkill=false};
 if(motionOn&&!liteMotion&&typeof document.startViewTransition==="function"){
  document.documentElement.classList.toggle("skill-transitioning",special);document.documentElement.classList.toggle("site-switching",!special);
  const transition=document.startViewTransition(update);currentPageTransition=transition;
  transition.finished.catch(()=>{}).finally(()=>{if(currentPageTransition!==transition)return;currentPageTransition=null;document.documentElement.classList.remove("skill-transitioning","site-switching")});
 }else{
  currentPageTransition=null;document.documentElement.classList.remove("skill-transitioning","site-switching");
  const source=motionOn&&special?captureCpuFlight():null;
  if(source)document.documentElement.classList.add("skill-flying");
  update();
  const flew=source&&playCpuFlight(source);
  if(motionOn&&!flew){content.classList.remove("page-switch-fallback");void content.offsetWidth;content.classList.add("page-switch-fallback")}
 }
}

const pages={home,about,skills:skillsPage,experience,projects:projectPage,hardware:hardwarePage,blog,friends,thanks,guestbook,admin:adminPage};
function render(refresh=false,scrollTarget=null){const oldCore=content.querySelector(".skill-core-wrap"),oldCoreRect=refresh&&oldCore?oldCore.getBoundingClientRect():null,wasCentered=oldCoreRect&&Math.abs(oldCoreRect.top+oldCoreRect.height/2-innerHeight/2)<70;stopSkillNetwork();stopAchievements();renderSiteBanner();const [page,category]=(location.pathname==="/admin"?"admin":(location.hash.slice(1)||"home")).split("/");const key=page==="admin"?(ownerView&&location.pathname==="/admin"?"admin":"home"):Object.hasOwn(pages,page)?page:"home";content.innerHTML=key==="projects"?projectPage(category):key==="hardware"?hardwarePage(category):pages[key]();document.querySelectorAll("nav a").forEach(a=>{const active=a.dataset.page===key;a.classList.toggle("active",active);if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});document.querySelector("header").classList.remove("open");document.querySelector("#menu").setAttribute("aria-expanded","false");if(key==="skills"&&(scrollTarget==="skill"||wasCentered||(!refresh&&!scrollTarget)))positionCpu(".skill-core-wrap");
else if(key==="home"&&scrollTarget==="home-cpu")positionCpu(".chip-dock",returnCpuY(homeSkillAnchor,innerHeight));
else if(!refresh)window.scrollTo({top:0,behavior:"instant"});
mountMotion(key);if(key==="home"){mountAchievements();mountArticleWheel()}if(key==="admin")loadAdmin();else if(key==="guestbook")loadGuestbook();else if(key==="skills")mountSkillNetwork();}
function show(p){if(!p)return;dialog.classList.remove("media-dialog");document.querySelector("#detail-content").innerHTML='<article class="article-content">'+(p.images?.length?'':thumb(p))+'<p class="meta">'+esc(postMeta(p))+'</p><h2>'+esc(p.title)+'</h2><div class="article-body">'+esc(p.body)+'</div>'+(p.images?.length?'<div class="post-article-images">'+p.images.map((src,i)=>'<a href="'+esc(src)+'" target="_blank" rel="noopener noreferrer"><img src="'+esc(src)+'" alt="'+esc(p.title)+' — 圖片 '+(i+1)+'" loading="lazy"></a>').join('')+'</div>':'')+'</article>';dialog.showModal()}
content.addEventListener("error",e=>{if(e.target.matches?.("img[data-friend-image]")){const cover=e.target.closest(".friend-cover");if(cover)cover.hidden=true;else e.target.hidden=true}},true);
content.addEventListener("click",e=>{const btn=e.target.closest("button");if(!btn)return;if(btn.id==="copy-friend-template"){copyFriendTemplate();return}if(btn.hasAttribute("data-skill-id")){selectSkill(btn.dataset.skillId);return}if(btn.hasAttribute("data-cms-edit"))editCms(btn.dataset.cmsKind,btn.dataset.cmsEdit);if(btn.hasAttribute("data-cms-delete"))deleteCms(btn.dataset.cmsKind,btn.dataset.cmsDelete,btn);if(btn.hasAttribute("data-group-edit"))editHardwareGroup(btn.dataset.groupEdit);if(btn.hasAttribute("data-group-delete"))deleteHardwareGroup(btn.dataset.groupDelete,btn);if(btn.hasAttribute("data-hardware-edit"))editHardware(btn.dataset.hardwareEdit);if(btn.hasAttribute("data-hardware-delete"))deleteHardware(btn.dataset.hardwareDelete,btn);if(btn.hasAttribute("data-link-edit"))editLink(btn.dataset.linkEdit);if(btn.hasAttribute("data-link-delete"))deleteLink(btn.dataset.linkDelete,btn);if(btn.hasAttribute("data-edit"))editWork(btn.dataset.edit);if(btn.hasAttribute("data-remove"))removeWork(btn.dataset.remove,btn);if(btn.hasAttribute("data-post"))show(posts.find(p=>p.id===btn.dataset.post));if(btn.hasAttribute("data-work"))showWork(works[Number(btn.dataset.work)]);if(btn.hasAttribute("data-filter")){document.querySelectorAll(".filter").forEach(b=>b.classList.toggle("selected",b===btn));document.querySelector("#blog-posts").innerHTML=postList(posts.filter(p=>btn.dataset.filter===""||p.category===btn.dataset.filter));observeReveals()}});
dialog.querySelector(".close").onclick=()=>dialog.close();dialog.addEventListener("close",()=>{document.querySelector("#detail-content").innerHTML="";dialog.classList.remove("media-dialog")});dialog.addEventListener("click",e=>{if(e.target===dialog)dialog.close()});
document.querySelector("#menu").onclick=()=>{const open=document.querySelector("header").classList.toggle("open");document.querySelector("#menu").setAttribute("aria-expanded",String(open))};
const theme=document.querySelector("#theme");function applyTheme(light){document.body.classList.toggle("light",light);theme.textContent=light?"☾":"☼";theme.setAttribute("aria-label",light?"切換黑紅主題":"切換白藍主題");theme.title=light?"切換黑紅主題":"切換白藍主題";document.querySelector('meta[name="theme-color"]').content=light?"#f1f8ff":"#08080a"};let light=false;try{light=localStorage.getItem("orbit-theme")==="light"}catch{}applyTheme(light);theme.onclick=()=>{light=!light;applyTheme(light);try{localStorage.setItem("orbit-theme",light?"light":"dark")}catch{}};
// Motion layer: progressive enhancement, no external dependencies.
const motionPreference=window.matchMedia("(prefers-reduced-motion: reduce)");
const litePreference=window.matchMedia("(max-width: 850px), (pointer: coarse)");
let liteMotion=litePreference.matches;
function visualsAllowed(){return !document.hidden&&welcome.hidden&&!dialog.open&&location.pathname!=="/admin"}
const motionToggle=document.querySelector("#motion-toggle");
const particleCanvas=document.querySelector("#particles");
const particleCtx=particleCanvas.getContext("2d");
let motionMode="auto";
const motionModeStatus=document.querySelector("#motion-mode-status");
try{const saved=localStorage.getItem("orbit-motion");if(["auto","full","lite","off"].includes(saved))motionMode=saved;else if(saved==="on")motionMode="auto"}catch{}
function motionSettings(mode,reduce,mobile){return {on:mode!=="off"&&(mode!=="auto"||!reduce),lite:mode==="lite"||(mode==="auto"&&mobile)}}
let motionOn=false,particleFrame=0,particles=[],viewW=0,viewH=0,lastParticleTime=0;
const finePointer=window.matchMedia("(hover: hover) and (pointer: fine)");
function resizeParticles(){
 if(liteMotion||!particleCtx)return;
 const w=window.innerWidth,h=window.innerHeight,ratio=Math.min(window.devicePixelRatio||1,1.25);
 viewW=w;viewH=h;particleCanvas.width=Math.round(w*ratio);particleCanvas.height=Math.round(h*ratio);
 particleCtx.setTransform(ratio,0,0,ratio,0,0);
 const size=Math.min(28,Math.max(12,Math.ceil(w*h/50000)));
 particles=Array.from({length:size},()=>({x:Math.random()*w,y:Math.random()*h,vx:(Math.random()-.5)*.24,vy:(Math.random()-.5)*.24,r:Math.random()*.8+.6}));
}
function particleTick(){
 particleFrame=0;if(!motionOn||liteMotion||!visualsAllowed()||!particleCtx)return;
 const time=performance.now(),step=lastParticleTime?Math.min(4,(time-lastParticleTime)/16.67):1;lastParticleTime=time;
 particleCtx.clearRect(0,0,viewW,viewH);
 const rgb=document.body.classList.contains("light")?"64,166,240":"255,48,48";
 particleCtx.fillStyle="rgba("+rgb+",.55)";
 for(const p of particles){p.x=(p.x+p.vx*step+viewW)%viewW;p.y=(p.y+p.vy*step+viewH)%viewH;particleCtx.beginPath();particleCtx.arc(p.x,p.y,p.r,0,Math.PI*2);particleCtx.fill()}
 for(let i=0;i<particles.length;i++)for(let j=i+1;j<particles.length;j++){
  const a=particles[i],b=particles[j],dx=a.x-b.x,dy=a.y-b.y,distanceSquared=dx*dx+dy*dy;
  if(distanceSquared<11025){particleCtx.beginPath();particleCtx.moveTo(a.x,a.y);particleCtx.lineTo(b.x,b.y);particleCtx.strokeStyle="rgba("+rgb+","+(1-Math.sqrt(distanceSquared)/105)*.2+")";particleCtx.stroke()}
 }
 particleFrame=setTimeout(particleTick,50);
}
function stopParticles(){if(particleFrame)clearTimeout(particleFrame);particleFrame=0;lastParticleTime=0;if(particleCtx&&viewW&&viewH)particleCtx.clearRect(0,0,viewW,viewH);if(liteMotion){particleCanvas.width=1;particleCanvas.height=1;viewW=viewH=0;particles=[]}}
function startParticles(){if(!particleCtx||!motionOn||liteMotion||!visualsAllowed()||particleFrame)return;if(viewW!==innerWidth||viewH!==innerHeight||!particles.length)resizeParticles();lastParticleTime=0;particleFrame=setTimeout(particleTick,50)}
const revealObserver="IntersectionObserver" in window?new IntersectionObserver(entries=>{
 for(const e of entries){if(e.isIntersecting){e.target.classList.remove("motion-pending");e.target.classList.add("motion-visible");revealObserver.unobserve(e.target)}}
},{threshold:.08}):null;
function observeReveals(){
 if(!motionOn||!revealObserver)return;
 content.querySelectorAll(".category-card,.gallery-card,.hardware-group-panel,.post:not(.article-wheel .post),.friend-card,.thanks-card,.experience-entry,.sidebar .panel,.about-grid .panel,.gallery-empty").forEach((el,i)=>{
  if(el.classList.contains("motion-visible")||el.classList.contains("motion-pending"))return;
  el.style.setProperty("--reveal-delay",Math.min(i%6,4)*65+"ms");
  if(el.getBoundingClientRect().top<window.innerHeight*.95){el.classList.add("motion-visible")}else{el.classList.add("motion-pending");revealObserver.observe(el)}
 });
}
// The processor is raised before it seats into its socket. On narrow screens,
 // defer the one-shot landing until the circuit board actually enters view.
let landingObserver=null,heroBoardObserver=null;
function mountLanding(){
 const board=content.querySelector(".hero .board");
 if(!board||!motionOn)return;
 const land=()=>{board.classList.remove("chip-awaiting");board.classList.add("chip-is-landing");landingObserver?.disconnect();landingObserver=null};
 const bounds=board.getBoundingClientRect(),visible=Math.min(bounds.bottom,window.innerHeight)-Math.max(bounds.top,0);
 if(visible>=Math.min(bounds.height*.30,85)||!("IntersectionObserver" in window)){land();return}
 board.classList.add("chip-awaiting");
 landingObserver=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>=.25))land()},{threshold:.25});
 landingObserver.observe(board);
}
// Terminal greeting: type, hold, erase, then move onto the next line.
let terminalPhrases=["HELLO, WORLD.","SYSTEM ONLINE.","CODE & CREATE.","BUILD. CREATE.","KEEP EXPLORING.","MAKE IT REAL.","STAY CURIOUS."];
let terminalTimer=0,terminalObserver=null;
function setTerminalPhrases(phrases){if(JSON.stringify(phrases)===JSON.stringify(terminalPhrases))return;terminalPhrases=[...phrases];mountTypewriter()}
function stopTypewriter(){clearTimeout(terminalTimer);terminalTimer=0}
function mountTypewriter(){
 stopTypewriter();terminalObserver?.disconnect();terminalObserver=null;
 const output=content.querySelector(".typed-text");if(!output)return;
 output.textContent=terminalPhrases[0];const reader=content.querySelector(".typewriter-reader");if(reader)reader.textContent=terminalPhrases[0];
 if(!motionOn||!visualsAllowed())return;
 let phrase=0,position=0,deleting=false;
 const schedule=delay=>{terminalTimer=setTimeout(step,delay)};
 function step(){
  terminalTimer=0;if(!output.isConnected||!motionOn||!visualsAllowed())return;
  const line=Array.from(terminalPhrases[phrase]);
  if(!deleting){position++;output.textContent=line.slice(0,position).join("");if(position===line.length){deleting=true;schedule(liteMotion?6500:4500)}else schedule(liteMotion?105:82)}
  else{position--;output.textContent=line.slice(0,position).join("");if(position===0){deleting=false;phrase=(phrase+1)%terminalPhrases.length;schedule(320)}else schedule(liteMotion?65:42)}
 }
 const begin=()=>{if(terminalTimer||!visualsAllowed())return;phrase=0;position=0;deleting=false;output.textContent="";schedule(300)};
 if("IntersectionObserver" in window){terminalObserver=new IntersectionObserver(entries=>{const visible=entries[0].isIntersecting;output.closest(".typewriter")?.classList.toggle("terminal-in-view",visible);if(visible)begin();else{stopTypewriter();output.textContent=terminalPhrases[phrase]||terminalPhrases[0]}},{threshold:0});terminalObserver.observe(output.closest(".typewriter"))}else begin();
}
function mountMotion(key){
 mountTypewriter();
 heroBoardObserver?.disconnect();heroBoardObserver=null;
 const board=content.querySelector(".board");
 if(board){const bounds=board.getBoundingClientRect();board.classList.toggle("board-in-view",bounds.bottom>0&&bounds.top<innerHeight);if("IntersectionObserver" in window){heroBoardObserver=new IntersectionObserver(entries=>board.classList.toggle("board-in-view",entries[0].isIntersecting),{threshold:0});heroBoardObserver.observe(board)}}

 landingObserver?.disconnect();landingObserver=null;
 if(revealObserver)revealObserver.disconnect();
 updateProgress();if(!motionOn||key==="admin")return;
 if(!returningSkill)content.querySelector(".hero")?.classList.add("hero-enter");if(key==="home"&&!returningSkill)mountLanding();
 content.querySelector(".page-head")?.classList.add("page-enter");
 observeReveals();
}
function syncVisualActivity(){
 const active=visualsAllowed();document.body.classList.toggle("visual-paused",!active);
 if(active&&motionOn){startParticles();mountTypewriter();animateSkillNetwork()}
 else{stopParticles();stopTypewriter();stopSkillNetwork(false);stopBanner()}
}
function setMotion(){
 const priorLite=liteMotion,settings=motionSettings(motionMode,motionPreference.matches,litePreference.matches);liteMotion=settings.lite;motionOn=settings.on;
 document.documentElement.classList.toggle("motion-explicit",motionMode==="full"||motionMode==="lite");
 document.body.classList.toggle("motion-on",motionOn);
 document.body.classList.toggle("motion-off",!motionOn);
 document.body.classList.toggle("motion-lite",liteMotion);
 motionToggle.value=motionMode;motionModeStatus.textContent=motionMode==="auto"?(motionOn?(liteMotion?"（省電）":"（完整）"):"（系統減少動態）"):"";
 if(priorLite!==liteMotion){stopParticles();stopSkillNetwork(false);if(networkState)measureSkillNetwork()}
 if(!motionOn){stopHoliday();if(!welcome.hidden)closeWelcome();stopSkillNetwork(false);drawSkillNetwork(performance.now());landingObserver?.disconnect();landingObserver=null;content.querySelectorAll(".chip-awaiting,.chip-is-landing").forEach(el=>el.classList.remove("chip-awaiting","chip-is-landing"));revealObserver?.disconnect();content.querySelectorAll(".motion-pending").forEach(el=>el.classList.remove("motion-pending"))}
 else observeReveals();
 syncVisualActivity();
 if(!motionOn){const output=content.querySelector(".typed-text");if(output)output.textContent=terminalPhrases[0]}
}
motionToggle.addEventListener("change",()=>{motionMode=motionToggle.value;try{localStorage.setItem("orbit-motion",motionMode)}catch{}setMotion()});
motionPreference.addEventListener("change",setMotion);litePreference.addEventListener("change",setMotion);
let resizeTimer=0;window.addEventListener("resize",()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(motionOn&&!liteMotion&&visualsAllowed())resizeParticles();updateProgress()},120)},{passive:true});
document.addEventListener("visibilitychange",syncVisualActivity);
if("MutationObserver" in window)new MutationObserver(syncVisualActivity).observe(dialog,{attributes:true,attributeFilter:["open"]});
content.addEventListener("pointermove",event=>{
 if(!motionOn||liteMotion||!finePointer.matches)return;
 const card=event.target.closest(".gallery-card,.post,.hero");
 if(!card)return;const rect=card.getBoundingClientRect();
 card.style.setProperty("--spot-x",event.clientX-rect.left+"px");
 card.style.setProperty("--spot-y",event.clientY-rect.top+"px");
},{passive:true});
const progressBar=document.querySelector(".scroll-progress span"),siteHeader=document.querySelector("header"),backToTop=document.querySelector("#back-to-top");
backToTop.addEventListener("click",()=>{window.scrollTo({top:0,behavior:motionOn?"smooth":"instant"});content.focus({preventScroll:true})});
let scrollFrame=0,lastProgress=-1;function updateProgress(){
 const height=document.documentElement.scrollHeight-window.innerHeight,scroll=Math.max(0,window.scrollY);
 const progress=height>0?Math.max(0,Math.min(1,scroll/height)):0;
 const showTop=scroll>240;if(backToTop.hidden===showTop)backToTop.hidden=!showTop;
 const floating=scroll>55;if(siteHeader.classList.contains("header-floating")!==floating)siteHeader.classList.toggle("header-floating",floating);
 if(progress!==lastProgress){progressBar.style.transform="scaleX("+progress+")";lastProgress=progress}
}
const queueProgress=()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;updateProgress()})};
window.addEventListener("scroll",queueProgress,{passive:true});
if("ResizeObserver" in window){new ResizeObserver(queueProgress).observe(document.body)}
setMotion();
mountHolidayDecorations();
document.querySelector("#year").textContent=new Date().getFullYear();theme.addEventListener("click",()=>drawSkillNetwork(performance.now()));if("scrollRestoration" in history)history.scrollRestoration="manual";window.addEventListener("hashchange",changePage);window.addEventListener("pageshow",event=>{if(event.persisted)dismissWelcomeForNavigation()});render();loadPortfolio();if(location.pathname!=="/admin"){loadCms();loadVisitCount()}
