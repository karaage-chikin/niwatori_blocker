const $=id=>document.getElementById(id);
const root=document.documentElement;
const STORAGE={theme:"nb_theme",bookmarks:"nb_bookmarks",history:"nb_history",tabs:"nb_tabs"};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const save=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
let tabs=read(STORAGE.tabs,[{id:1,url:"",title:"新しいタブ",stack:[]}]);
if(!Array.isArray(tabs)||!tabs.length)tabs=[{id:1,url:"",title:"新しいタブ",stack:[]}];
let activeId=tabs[0].id,bookmarks=read(STORAGE.bookmarks,[]),historyItems=read(STORAGE.history,[]);
let activePanel="home";
function activeTab(){return tabs.find(t=>t.id===activeId)||tabs[0]}
function setTheme(theme){root.classList.toggle("light",theme==="light");localStorage.setItem(STORAGE.theme,theme);$("theme").textContent=theme==="light"?"☼":"◐"}
setTheme(localStorage.getItem(STORAGE.theme)||"dark");
$("theme").addEventListener("click",()=>setTheme(root.classList.contains("light")?"dark":"light"));
function normalize(raw){
 let value=raw.trim();if(!value)return null;
 if(!/^[a-z][a-z0-9+.-]*:/i.test(value)){
   value=value.includes(".")&&!value.includes(" ")? "https://"+value:"https://duckduckgo.com/?q="+encodeURIComponent(value);
 }
 try{const url=new URL(value);if(!["http:","https:"].includes(url.protocol))return null;return url.href}catch{return null}
}
function hostTitle(url){try{return new URL(url).hostname.replace(/^www\./,"")}catch{return "新しいタブ"}}
function saveTabs(){save(STORAGE.tabs,tabs)}
function showView(name){
 $("homeView").hidden=name!=="home";$("webView").hidden=name!=="web";$("listView").hidden=!["bookmarks","history"].includes(name);$("statsView").hidden=name!=="stats";
}
function renderTabs(){
 const nav=$("tabs");nav.replaceChildren();
 tabs.forEach(tab=>{
  const button=document.createElement("button");button.className="tab"+(tab.id===activeId?" active":"");button.type="button";
  const label=document.createElement("span");label.className="tab-label";label.textContent=tab.title||"新しいタブ";button.append(label);
  const close=document.createElement("span");close.className="tab-close";close.textContent="×";close.setAttribute("role","button");close.setAttribute("aria-label","タブを閉じる");
  close.addEventListener("click",e=>{e.stopPropagation();closeTab(tab.id)});button.append(close);button.addEventListener("click",()=>switchTab(tab.id));nav.append(button);
 });
 const add=document.createElement("button");add.className="tab-add";add.textContent="＋";add.title="新しいタブ";add.addEventListener("click",newTab);nav.append(add);
}
function switchTab(id){activeId=id;const tab=activeTab();$("url").value=tab.url||"";if(tab.url){showWeb(tab.url,false)}else{showView("home")}renderTabs();saveTabs()}
function newTab(){const id=Math.max(0,...tabs.map(t=>Number(t.id)||0))+1;tabs.push({id,url:"",title:"新しいタブ",stack:[]});activeId=id;renderTabs();showView("home");$("url").value="";$("heroUrl").focus();saveTabs()}
function closeTab(id){
 if(tabs.length===1){tabs[0]={id:tabs[0].id,url:"",title:"新しいタブ",stack:[]};switchTab(tabs[0].id);return}
 const index=tabs.findIndex(t=>t.id===id);tabs=tabs.filter(t=>t.id!==id);if(activeId===id)activeId=tabs[Math.max(0,index-1)].id;switchTab(activeId)
}
function recordHistory(url){historyItems.unshift({url,title:hostTitle(url),time:Date.now()});historyItems=historyItems.filter((item,i,arr)=>arr.findIndex(x=>x.url===item.url)===i).slice(0,100);save(STORAGE.history,historyItems)}
function showWeb(url,push=true){
 const tab=activeTab();if(push&&tab.url&&tab.url!==url)tab.stack.push(tab.url);tab.url=url;tab.title=hostTitle(url);saveTabs();renderTabs();
 $("url").value=url;$("pageAddress").textContent=url;$("pageTitle").textContent=tab.title;
 $("pageFrame").hidden=false;$("frameFallback").hidden=true;$("pageFrame").src=url;showView("web");
 if(push)recordHistory(url);
}
function go(raw){const url=normalize(raw);if(!url){$("message")?.replaceChildren();alert("有効な http / https のURLまたは検索ワードを入力してください。");return}showWeb(url,true)}
$("search").addEventListener("submit",e=>{e.preventDefault();go($("url").value)});
$("heroSearch").addEventListener("submit",e=>{e.preventDefault();go($("heroUrl").value)});
$("newTab").addEventListener("click",newTab);
$("focusAddress").addEventListener("click",()=>$("url").focus());
$("openDirect").addEventListener("click",()=>{const url=normalize($("heroUrl").value);if(url)window.open(url,"_blank","noopener,noreferrer");else $("heroUrl").focus()});
$("homeButton").addEventListener("click",e=>{e.preventDefault();showView("home");$("url").value=""});
document.querySelectorAll(".quick-card").forEach(btn=>btn.addEventListener("click",()=>go(btn.dataset.url)));
$("bookmark").addEventListener("click",()=>{
 const url=activeTab().url||normalize($("url").value);if(!url){$("url").focus();return}
 const exists=bookmarks.some(x=>x.url===url);
 bookmarks=exists?bookmarks.filter(x=>x.url!==url):[{url,title:hostTitle(url),time:Date.now()},...bookmarks].slice(0,100);
 save(STORAGE.bookmarks,bookmarks);$("bookmark").textContent=exists?"☆":"★";$("bookmark").title=exists?"ブックマークに追加":"ブックマーク済み";if(activePanel==="bookmarks")renderList("bookmarks")
});
function renderList(type){
 const list=$("listItems");list.replaceChildren();const items=type==="bookmarks"?bookmarks:historyItems;
 $("listTitle").textContent=type==="bookmarks"?"ブックマーク":"閲覧履歴";$("clearList").textContent=type==="bookmarks"?"すべて削除":"履歴を消去";
 if(!items.length){const empty=document.createElement("div");empty.className="empty";empty.textContent="まだ登録されていません。";list.append(empty);return}
 items.forEach(item=>{
  const row=document.createElement("div");row.className="list-item";const icon=document.createElement("b");icon.textContent=type==="bookmarks"?"☆":"◷";
  const info=document.createElement("div");info.className="item-text";const title=document.createElement("b");title.textContent=item.title||hostTitle(item.url);const url=document.createElement("small");url.textContent=item.url;info.append(title,url);
  const open=document.createElement("button");open.textContent="開く";open.addEventListener("click",()=>go(item.url));row.append(icon,info,open);
  if(type==="bookmarks"){const del=document.createElement("button");del.textContent="削除";del.addEventListener("click",()=>{bookmarks=bookmarks.filter(x=>x.url!==item.url);save(STORAGE.bookmarks);renderList(type)});row.append(del)}
  list.append(row)
 })
}
document.querySelectorAll(".side-link").forEach(btn=>btn.addEventListener("click",()=>{
 document.querySelectorAll(".side-link").forEach(x=>x.classList.toggle("active",x===btn));
 activePanel=btn.dataset.panel;
 if(activePanel==="home")showView("home");
 if(activePanel==="bookmarks"||activePanel==="history"){renderList(activePanel);showView(activePanel)}
 if(activePanel==="stats")showView("stats");
 $("side").classList.remove("open")
}));
$("clearList").addEventListener("click",()=>{
 if(activePanel==="bookmarks"){if(confirm("ブックマークをすべて削除しますか？")){bookmarks=[];save(STORAGE.bookmarks);renderList("bookmarks")}}
 else if(confirm("閲覧履歴をすべて削除しますか？")){historyItems=[];save(STORAGE.history);renderList("history")}
});
$("back").addEventListener("click",()=>{const tab=activeTab();if(tab.stack?.length){const previous=tab.stack.pop();tab.url="";showWeb(previous,false)}else{showView("home")}});
$("forward").addEventListener("click",()=>{alert("この簡易ブラウザではページ内の進む操作に対応していません。URLを再入力してください。")});
$("reload").addEventListener("click",()=>{const frame=$("pageFrame");if(!activeTab().url){showView("home");return}frame.src=activeTab().url});
$("openExternal").addEventListener("click",()=>{const url=activeTab().url;if(url)window.open(url,"_blank","noopener,noreferrer")});
$("fallbackOpen").addEventListener("click",()=>{const url=activeTab().url;if(url)window.open(url,"_blank","noopener,noreferrer")});
$("pageFrame").addEventListener("error",()=>{$("pageFrame").hidden=true;$("frameFallback").hidden=false});
$("menuToggle").addEventListener("click",()=>$("side").classList.toggle("open"));
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="l"){e.preventDefault();$("url").focus();$("url").select()}if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="t"){e.preventDefault();newTab()}});
renderTabs();switchTab(activeId);

if("serviceWorker" in navigator && location.protocol.startsWith("http")){window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}))}
