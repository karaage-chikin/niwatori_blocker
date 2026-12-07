(() => {
"use strict";
const APP_VERSION = "0.2.2";
for (const id of ["versionBadge","appVersion"]) { const el=document.getElementById(id); if(el) el.textContent="v"+APP_VERSION; }
const $ = id => document.getElementById(id);
const root = document.documentElement;
const STORAGE = {theme:"nb_theme",bookmarks:"nb_bookmarks",history:"nb_history",tabs:"nb_tabs"};
const safeGet = (key, fallback) => { try { const value=localStorage.getItem(key); return value===null?fallback:JSON.parse(value); } catch { return fallback; } };
const safeSet = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; } };
let tabs=safeGet(STORAGE.tabs,[{id:1,url:"",title:"新しいタブ",stack:[]}]);
if(!Array.isArray(tabs)||!tabs.length) tabs=[{id:1,url:"",title:"新しいタブ",stack:[]}];
tabs=tabs.filter(t=>t&&typeof t==="object").map((t,i)=>({id:Number(t.id)||i+1,url:typeof t.url==="string"?t.url:"",title:typeof t.title==="string"?t.title:"新しいタブ",stack:Array.isArray(t.stack)?t.stack.filter(x=>typeof x==="string"):[]}));
if(!tabs.length) tabs=[{id:1,url:"",title:"新しいタブ",stack:[]}];
let activeId=tabs[0].id;
let bookmarks=safeGet(STORAGE.bookmarks,[]); if(!Array.isArray(bookmarks)) bookmarks=[];
let historyItems=safeGet(STORAGE.history,[]); if(!Array.isArray(historyItems)) historyItems=[];
let activePanel="home";
const activeTab=()=>tabs.find(t=>t.id===activeId)||tabs[0];
const saveTabs=()=>safeSet(STORAGE.tabs,tabs);
function setTheme(theme){root.classList.toggle("light",theme==="light");try{localStorage.setItem(STORAGE.theme,theme)}catch{}const button=$("theme");if(button)button.textContent=theme==="light"?"☼":"◐";}
setTheme((()=>{try{return localStorage.getItem(STORAGE.theme)||"dark"}catch{return "dark"}})());
$("theme").addEventListener("click",()=>setTheme(root.classList.contains("light")?"dark":"light"));
function normalize(raw){let value=String(raw||"").trim();if(!value)return null;if(!/^[a-z][a-z0-9+.-]*:/i.test(value))value=value.includes(".")&&!value.includes(" ")?"https://"+value:"https://duckduckgo.com/?q="+encodeURIComponent(value);try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)?u.href:null}catch{return null}}
const hostTitle=url=>{try{return new URL(url).hostname.replace(/^www\./,"")}catch{return "新しいタブ"}};
function showView(name){$("homeView").hidden=name!=="home";$("webView").hidden=name!=="web";$("listView").hidden=!["bookmarks","history"].includes(name);$("statsView").hidden=name!=="stats";}
function renderTabs(){const nav=$("tabs");nav.replaceChildren();tabs.forEach(tab=>{const b=document.createElement("button");b.className="tab"+(tab.id===activeId?" active":"");b.type="button";const label=document.createElement("span");label.className="tab-label";label.textContent=tab.title;b.append(label);const close=document.createElement("span");close.className="tab-close";close.textContent="×";close.setAttribute("role","button");close.setAttribute("aria-label","タブを閉じる");close.addEventListener("click",e=>{e.stopPropagation();closeTab(tab.id)});b.append(close);b.addEventListener("click",()=>switchTab(tab.id));nav.append(b)});const add=document.createElement("button");add.className="tab-add";add.type="button";add.textContent="＋";add.title="新しいタブ";add.addEventListener("click",newTab);nav.append(add)}
function switchTab(id){activeId=id;const tab=activeTab();$("url").value=tab.url||"";if(tab.url)showWeb(tab.url,false);else showView("home");renderTabs();saveTabs()}
function newTab(){const id=Math.max(0,...tabs.map(t=>t.id))+1;tabs.push({id,url:"",title:"新しいタブ",stack:[]});activeId=id;renderTabs();showView("home");$("url").value="";$("heroUrl").focus();saveTabs()}
function closeTab(id){if(tabs.length===1){tabs[0]={id:tabs[0].id,url:"",title:"新しいタブ",stack:[]};switchTab(tabs[0].id);return}const i=tabs.findIndex(t=>t.id===id);tabs=tabs.filter(t=>t.id!==id);if(activeId===id)activeId=tabs[Math.max(0,i-1)].id;switchTab(activeId)}
function recordHistory(url){historyItems.unshift({url,title:hostTitle(url),time:Date.now()});historyItems=historyItems.filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i).slice(0,100);safeSet(STORAGE.history,historyItems)}
let frameTimer=0;
function showFrameFallback(){if(!$("webView").hidden){$("pageFrame").hidden=true;$("frameFallback").hidden=false}}
function showWeb(url,push=true){const tab=activeTab();if(push&&tab.url&&tab.url!==url)tab.stack.push(tab.url);tab.url=url;tab.title=hostTitle(url);saveTabs();renderTabs();$("url").value=url;$("pageAddress").textContent=url;$("pageTitle").textContent=tab.title;$("pageFrame").hidden=false;$("frameFallback").hidden=true;showView("web");$("pageFrame").src=url;clearTimeout(frameTimer);frameTimer=setTimeout(showFrameFallback,5500);if(push)recordHistory(url)}
function go(raw){const url=normalize(raw);if(!url){alert("有効なURLまたは検索ワードを入力してください。");return}showWeb(url,true)}
$("search").addEventListener("submit",e=>{e.preventDefault();go($("url").value)});
$("heroSearch").addEventListener("submit",e=>{e.preventDefault();go($("heroUrl").value)});
$("newTab").addEventListener("click",newTab);
$("focusAddress").addEventListener("click",()=>$("url").focus());
$("openDirect").addEventListener("click",()=>{const url=normalize($("heroUrl").value);if(url)window.open(url,"_blank","noopener,noreferrer");else $("heroUrl").focus()});
$("homeButton").addEventListener("click",e=>{e.preventDefault();showView("home");$("url").value=""});
document.querySelectorAll(".quick-card").forEach(b=>b.addEventListener("click",()=>go(b.dataset.url)));
$("bookmark").addEventListener("click",()=>{const url=activeTab().url||normalize($("url").value);if(!url){$("url").focus();return}const exists=bookmarks.some(x=>x.url===url);bookmarks=exists?bookmarks.filter(x=>x.url!==url):[{url,title:hostTitle(url),time:Date.now()},...bookmarks].slice(0,100);safeSet(STORAGE.bookmarks,bookmarks);$("bookmark").textContent=exists?"☆":"★";if(activePanel==="bookmarks")renderList("bookmarks")});
function renderList(type){const list=$("listItems");list.replaceChildren();const items=type==="bookmarks"?bookmarks:historyItems;$("listTitle").textContent=type==="bookmarks"?"ブックマーク":"閲覧履歴";$("clearList").textContent=type==="bookmarks"?"すべて削除":"履歴を消去";if(!items.length){const e=document.createElement("div");e.className="empty";e.textContent="まだ登録されていません。";list.append(e);return}items.forEach(item=>{const row=document.createElement("div");row.className="list-item";const icon=document.createElement("b");icon.textContent=type==="bookmarks"?"☆":"◷";const info=document.createElement("div");info.className="item-text";const title=document.createElement("b");title.textContent=item.title||hostTitle(item.url);const url=document.createElement("small");url.textContent=item.url;info.append(title,url);const open=document.createElement("button");open.textContent="開く";open.addEventListener("click",()=>go(item.url));row.append(icon,info,open);if(type==="bookmarks"){const del=document.createElement("button");del.textContent="削除";del.addEventListener("click",()=>{bookmarks=bookmarks.filter(x=>x.url!==item.url);safeSet(STORAGE.bookmarks,bookmarks);renderList(type)});row.append(del)}list.append(row)})}
document.querySelectorAll(".side-link").forEach(btn=>btn.addEventListener("click",()=>{document.querySelectorAll(".side-link").forEach(x=>x.classList.toggle("active",x===btn));activePanel=btn.dataset.panel;if(activePanel==="home")showView("home");if(["bookmarks","history"].includes(activePanel)){renderList(activePanel);showView(activePanel)}if(activePanel==="stats")showView("stats");$("side").classList.remove("open")}));
$("clearList").addEventListener("click",()=>{if(activePanel==="bookmarks"){if(confirm("ブックマークをすべて削除しますか？")){bookmarks=[];safeSet(STORAGE.bookmarks,bookmarks);renderList("bookmarks")}}else if(confirm("閲覧履歴をすべて削除しますか？")){historyItems=[];safeSet(STORAGE.history,historyItems);renderList("history")}});
$("back").addEventListener("click",()=>{const t=activeTab();if(t.stack.length){const p=t.stack.pop();t.url="";showWeb(p,false)}else showView("home")});
$("forward").addEventListener("click",()=>alert("この簡易画面では進む操作に対応していません。"));
$("reload").addEventListener("click",()=>{if(activeTab().url)showWeb(activeTab().url,false);else showView("home")});
const external=()=>{const u=activeTab().url;if(u)window.open(u,"_blank","noopener,noreferrer")};
$("openExternal").addEventListener("click",external);$("fallbackOpen").addEventListener("click",external);
// iframeのloadイベントは埋め込み拒否時にも発生するため、タイムアウト判定を維持する。
$("pageFrame").addEventListener("error",showFrameFallback);
$("menuToggle").addEventListener("click",()=>$("side").classList.toggle("open"));
document.addEventListener("keydown",e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="l"){e.preventDefault();$("url").focus();$("url").select()}if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="t"){e.preventDefault();newTab()}});
renderTabs();switchTab(activeId);
if("serviceWorker" in navigator&&location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).then(reg=>reg.update()).catch(()=>{}));
})();