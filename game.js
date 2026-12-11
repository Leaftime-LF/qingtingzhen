/* ============================================================
   青汀镇 · 时光回廊  —  web puzzle psychological-horror game
   千禧年风格 · 浅绿主页 · 多结局 · 逻辑解谜 · 现实互动
   名称、地名、学校、公司均为虚构，仅与现实相似，并非真实存在
   彩蛋：所给图片制作者 叶时 (YESHI)
   ============================================================ */

'use strict'

/* ---------------- 状态 ---------------- */
const SAVE_KEY = 'qingting_corridor_save_v1'

const DEFAULT_STATE = {
  screen: 'title',
  flags: {},          // 证据 evidence
  solved: {},         // 已解谜题
  choices: {},        // 关键选择
  achievements: [],   // 成就 id
  endings: [],        // 已解锁结局
  visits: {},         // 重访计数（不可靠叙事）
  attempts: {},       // 尝试次数
  watched: 0,         // 被注视计数
  lastVisit: null
}

let state = load()

function load(){
  try{
    const raw = localStorage.getItem(SAVE_KEY)
    if(raw){ return Object.assign({}, DEFAULT_STATE, JSON.parse(raw)) }
  }catch(e){}
  return JSON.parse(JSON.stringify(DEFAULT_STATE))
}
function save(){
  try{ localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }catch(e){}
}
function resetGame(){
  state = JSON.parse(JSON.stringify(DEFAULT_STATE))
  save(); go('title')
}

/* ---------------- 工具 ---------------- */
function esc(s){
  return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
function go(screen){
  state.screen = screen
  state.visits[screen] = (state.visits[screen]||0)+1
  save(); render(); window.scrollTo(0,0)
}
function addEvidence(key){ if(!state.flags[key]){ state.flags[key]=true; save(); } }
function markSolved(key){ if(!state.solved[key]){ state.solved[key]=true; save(); } }
function evidenceCount(){
  return ['pua','bully','cyber','social','diary','photo','chat','meta','time','qr','notepad','keyword','lock','truth']
    .filter(k=>state.flags[k]).length
}
const PUZZLE_KEYS = ['keyword','caesar','time','qr','notepad','lock','cheat','yeshi']
function solvedCount(){ return PUZZLE_KEYS.filter(k=>state.solved[k]).length }
function allPuzzlesSolved(){ return PUZZLE_KEYS.every(k=>state.solved[k]) }
function norm(s){ return String(s||'').replace(/\s+/g,'').toLowerCase() }

/* ---------------- 成就 / 弹窗 ---------------- */
const ACHIEVEMENTS = {
  start:    {name:'起夜', desc:'从极度日常的场景切入，发现异常'},
  diary:    {name:'翻开日记', desc:'读到周宁的私人记录'},
  keyword:  {name:'雾里的灯', desc:'用关键词打开了隐藏页'},
  caesar:   {name:'MIST', desc:'解开了 MIST 谜题'},
  birthday: {name:'生日祝福', desc:'输入生日 / birthday / Birthday, 打开叶时与析雨生贺彩蛋'},
  time:     {name:'三点三十三', desc:'改动时钟，在 03:33 见到了它'},
  qr:       {name:'二维之门', desc:'用二维码带走了一串字'},
  notepad:  {name:'看不见的字', desc:'在记事本里找到隐藏内容并粘回'},
  cheat:    {name:'看源码的人', desc:'按下 F12，看见了页面藏起的东西'},
  lock:     {name:'四三二', desc:'解开了三位数字锁'},
  pua:      {name:'家的另一面', desc:'收集到家庭留话的痕迹'},
  bully:    {name:'角落里的推搡', desc:'收集到校园霸凌的痕迹'},
  cyber:    {name:'匿名的刀', desc:'收集到网络霸凌的痕迹'},
  social:   {name:'三次元的重压', desc:'看见社会层面的压力'},
  meta:     {name:'你正在被看着', desc:'察觉到打破第四面墙的异常'},
  truth:    {name:'拼出全貌', desc:'把散落的线索拼成真相'},
  yeshi:    {name:'找到叶时', desc:'解锁了作者留下的隐藏彩蛋'},
  end_good: {name:'把手伸过去', desc:'达成好结局'},
  end_normal:{name:'合上档案', desc:'达成一般结局'},
  end_bad:  {name:'留下空位', desc:'达成坏结局'},
  end_fake: {name:'温暖的假象', desc:'达成假结局'},
  end_true: {name:'看见整张网', desc:'达成真结局'}
};
function unlockAchievement(id){
  if(!ACHIEVEMENTS[id]) return
  if(state.achievements.includes(id)) return
  state.achievements.push(id); save()
  const a = ACHIEVEMENTS[id]
  showPopup('🏆 成就解锁 · ' + esc(a.name), esc(a.desc), '成就')
}

function showPopup(title, body, kind){
  const layer = document.getElementById('popup-layer')
  if(!layer) return
  const el = document.createElement('div')
  el.className = 'popup'
  el.innerHTML =
    '<div class="titlebar"><span>' + esc(kind||'系统') + '</span>' +
    '<span class="tbtns"><span class="close">×</span></span></div>' +
    '<div class="body"><b>' + title + '</b><br>' + body + '</div>'
  layer.appendChild(el)
  const close = ()=>{ if(el.parentNode) el.parentNode.removeChild(el); }
  el.querySelector('.close').addEventListener('click', close)
  setTimeout(close, 5200)
}

/* ---------------- 防作弊 / F12 ---------------- */
let cheatCooldown = false
function onCheat(){
  state.watched = (state.watched||0)+1; save()
  if(cheatCooldown) return
  cheatCooldown = true; setTimeout(()=>cheatCooldown=false, 1500)
  const first = !state.solved.cheat
  markSolved('cheat'); addEvidence('meta')
  unlockAchievement('cheat')
  unlockAchievement('meta')
  showPopup(
    '👁 你看到了不该看的东西',
    '系统已记下你的视线，' + (first
      ? '源码里藏着关键词：<b>雾里灯</b>、<b>叶时</b> / <b>YESHI</b>、<b>QINGTING-0333</b>，这可能是线索'
      : '已经记下'),
    '系统'
  )
  render()
}
window.addEventListener('keydown', function(e){
  const k = e.key || ''
  if(k === 'F12'){ onCheat() }
  else if((e.ctrlKey||e.metaKey) && e.shiftKey && (k==='I'||k==='i'||k==='J'||k==='j'||k==='C'||k==='c')){ onCheat() }
  else if((e.ctrlKey||e.metaKey) && (k==='U'||k==='u')){ onCheat() }
})
document.addEventListener('contextmenu', function(){ state.watched=(state.watched||0)+1; save(); })

/* ---------------- 谜题工具 ---------------- */

function utf8Bytes(s){
  const bytes=[]; s=String(s)
  for(let i=0;i<s.length;i++){
    let code=s.charCodeAt(i)
    if(code<0x80){ bytes.push(code) }
    else if(code<0x800){ bytes.push(0xC0|(code>>6),0x80|(code&0x3F)) }
    else if(code>=0xD800 && code<=0xDBFF && i+1<s.length){
      const hi=code, lo=s.charCodeAt(++i)
      const cp=0x10000+((hi&0x3FF)<<10)+(lo&0x3FF)
      bytes.push(0xF0|(cp>>18),0x80|((cp>>12)&0x3F),0x80|((cp>>6)&0x3F),0x80|(cp&0x3F))
    } else { bytes.push(0xE0|(code>>12),0x80|((code>>6)&0x3F),0x80|(code&0x3F)) }
  }
  return bytes
}
function qrSVG(text){
  try{
    if(typeof qrcode!=='undefined'){
      qrcode.stringToBytes = utf8Bytes
      if(qrcode.stringToBytesFuncs){ qrcode.stringToBytesFuncs['UTF-8']=utf8Bytes; qrcode.stringToBytesFuncs['utf-8']=utf8Bytes }
    }
    const q = qrcode(0, 'M')
    q.addData(String(text), 'Byte'); q.make()
    return q.createSvgTag(5, 2)
  }catch(e){ return '<div class="small">二维码生成失败：' + esc(e.message||e) + '</div>' }
}
/* removed. */

/* ---------------- 真实时间互动 ---------------- */
function pad(n){ return (n<10?'0':'')+n }
function nowStr(){ const d=new Date(); return pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()) }

/* ---------------- 记事本隐藏内容 ---------------- */
const NP_VISIBLE = '青汀镇 临时笔记\n买牛奶\n记得在 03:33 回头看一眼\n（这份文件里藏着看不见的字，用记事本打开后全选复制，）'
const NP_TOKEN = 'NPTOKEN-7'
const ZWSP='\u200B', ZWNJ='\u200C', ZWJ='\u200D'
function notepadContent(){
  return NP_VISIBLE + '\n' + ZWSP + ZWNJ + NP_TOKEN + ZWJ + ZWSP + '   \n' + ZWSP + '雾里灯' + ZWNJ
}
function downloadNotepad(){
  const blob = new Blob([notepadContent()], {type:'text/plain;charset=utf-8'})
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = 'note.txt'
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(()=>URL.revokeObjectURL(url), 1000)
}
window.downloadNotepad = downloadNotepad
window.resetGame = resetGame
window.getState = () => state

/* ---------------- 导航 ---------------- */
const NAV = [
  ['title','首页'], ['home','桌面'], ['forum','贴吧'], ['diary','日记'],
  ['achievements','成就']
]
function renderNav(){
  const nav = document.getElementById('nav')
  nav.innerHTML = NAV.map(n=>'<a href="#" data-go="' + n[0] + '">' + n[1] + '</a>').join(' · ')
  nav.querySelectorAll('[data-go]').forEach(a=>a.addEventListener('click',function(e){ e.preventDefault(); go(a.getAttribute('data-go')); }))
  const hit=document.getElementById('hitcount')
  if(hit) hit.textContent = String(100000 + (Object.keys(state.visits||{}).length*7 + (state.watched||0)) ).padStart(6,'0')
}
document.addEventListener('click', function(e){
  const p = e.target.closest('[data-page]')
  if(p){ e.preventDefault(); state.forumPage=parseInt(p.getAttribute('data-page'),10)||1; save(); render(); return }
})
document.addEventListener('click', function(e){
  const g = e.target.closest('[data-go]')
  if(g && !e.target.closest('#nav')){
    e.preventDefault()
    const target = g.getAttribute('data-go')
    if(g.hasAttribute('data-topic')){
      if(target==='fluff'){ state.fluffTopic=g.getAttribute('data-topic')||''; state.fluffBody=g.getAttribute('data-body')||'' }
      if(target==='socialPost'){ state.socialTopic=g.getAttribute('data-topic')||''; state.socialBody=g.getAttribute('data-body')||'' }
      save()
    }
    go(target)
  }
})

/* ---------------- 渲染 ---------------- */
const app = ()=>document.getElementById('app')

const PUZZLE_PAGE = { keyword:'hidden', caesar:'caesar', time:'time', qr:'qr', notepad:'notepad', lock:'lock', cheat:'meta', yeshi:'secret' }
function officialAnnouncementButton(screen){
  if(screen==='title' || screen==='achievements') return ''
  if(screen==='offer') return ''
  const perPuzzle = Object.keys(PUZZLE_PAGE).some(k=>PUZZLE_PAGE[k]===screen && state.solved[k])
  if(!perPuzzle && !allPuzzlesSolved()) return ''
  return `<div class="official-announcement-bar"><button class="btn" data-go="offer">官方公告</button></div>`
}

function render(){
  renderNav()
  const s = state.screen
  let html = ''
  switch(s){
    case 'title': html = screenTitle(); break
    case 'prologue': html = screenPrologue(); break
    case 'home': html = screenHome(); break
    case 'forum': html = screenForum(); break
    case 'thread': html = screenThread(); break
    case 'diary': html = screenDiary(); break
    case 'hidden': html = screenHiddenKeyword(); break

    case 'caesar': html = screenCaesar(); break
    case 'fluff': html = screenFluff(); break
    case 'socialPost': html = screenSocialPost(); break
    case 'photo': html = screenPhoto(); break
    case 'chat': html = screenChat(); break
    case 'family': html = screenFamily(); break
    case 'school': html = screenSchool(); break
    case 'cyber': html = screenCyber(); break
    case 'social': html = screenSocial(); break
    case 'choice1': html = screenChoice1(); break
    case 'time': html = screenTime(); break
    case 'qr': html = screenQR(); break
    case 'notepad': html = screenNotepad(); break
    case 'meta': html = screenMeta(); break
    case 'lock': html = screenLock(); break
    case 'offer': html = screenOffer(); break
    case 'truth': html = screenTruth(); break
    case 'final': html = screenFinal(); break
    case 'ending': html = screenEnding(); break
    case 'birthday': html = screenBirthday(); break
    case 'secret': html = screenSecretYeshi(); break
    case 'achievements': html = screenAchievements(); break
    default: html = screenTitle()
  }
  app().innerHTML = html + officialAnnouncementButton(s)
  bindScreen(s)
}

/* ----- 标题 ----- */
function screenTitle(){
  return `
  <div class="win"><div class="titlebar"><span>青汀镇 · 时光回廊</span><span class="tbtns"><span>_</span><span>□</span><span>×</span></span></div>
  <div class="body">
    <h2>你的妹妹周宁失踪了</h2>
    <p>昨晚，你把她那台老电脑收进书房，今天，你发现它还亮着，停在本地论坛</p>
    <p>这看起来是极度日常的开始，之后的每一步，都会更靠近那些本该被忘掉的事</p>
    <p class="small">游戏里的地名、人名、学校、公司均为虚构，仅与现实相似</p>
    <hr>
    <button class="btn" data-go="prologue">开始 · 进入那间还亮着的房间</button>
    <button class="btn" data-go="forum">跳过序章 · 直接打开青汀贴吧</button>
    <button class="btn" data-go="achievements">查看成就</button>
    <p class="small">进度自动保存在本机浏览器， <a href="#" id="reset">重新开始</a></p>
  </div></div>`
}

/* ----- 序章 ----- */
function screenPrologue(){
  unlockAchievement('start')
  return `
  <div class="win"><div class="titlebar"><span>序章 · 二十二点四十七分</span></div><div class="body">
    <p>二十二点四十七分，雨敲着窗，你回到家，灯还亮着</p>
    <p>周宁说要去网吧查资料，今早没回消息，手机关机，门没锁</p>
    <p>书房里那台老电脑开着，屏幕停在本地论坛“青汀贴吧”，右下角闪着新消息</p>
    <div class="marquee"><span>有人正在查看本页 · 有人正在查看本页 · 有人正在查看本页 · </span></div>
    <p class="small">先别急着搜什么超自然的东西，问题可能出在更熟悉的地方</p>
    <button class="btn" data-go="home">走进书房</button>
  </div></div>`
}

/* ----- 桌面 ----- */
/* ----- 桌面 ----- */
function screenHome(){
  return `
  <div class="win"><div class="titlebar"><span>周宁的电脑 · 桌面</span><span class="tbtns"><span>_</span><span>□</span><span>×</span></span></div><div class="body">
    <div class="shot"><div class="bar">我的电脑</div><div class="in">
      📁 青汀贴吧　📁 照片　📄 note.txt　📄 日记.txt　📄 readme.txt　🎵 歌单.m3u
    </div></div>
    <div class="panel green">
      <b>readme.txt</b><br>
      <span class="small">给周辞：我可能会离开一会儿，别怪妈妈，也别怪学校，真相在这台电脑里<br>
      如果你看到这里，请别把我做过的事都算在我头上，有些人一直在给我压力<br>
      —— 周宁 2024-03-30</span>
    </div>
    <button class="btn" data-go="forum">打开 青汀贴吧</button>
    <button class="btn" data-go="diary">打开 日记.txt</button>
    <button class="btn" data-go="photo">打开 照片</button>
    <button class="btn" onclick="downloadNotepad(); return false">下载 note.txt（记事本线索）</button>
    <button class="btn" data-go="notepad">查看记事本谜题</button>
    <button class="btn" data-go="qr">查看二维码</button>
    <button class="btn" data-go="time">查看钟</button>
    <button class="btn" data-go="caesar">前往何处</button>
    <button class="btn" data-go="choice1">做出选择</button>
    <hr>
    <div class="panel"><b>系统时间</b> <span id="clock">${nowStr()}</span>　<span class="small">有些页面只在特定时间打开</span>
      <button class="btn" data-go="time">去看那扇钟</button></div>
  </div></div>`;
}

/* ----- 贴吧 ----- */
const BBS_PAGE_SIZE = 8
const BBS_POSTS = [
  {tag:'吧务',author:'吧务',time:'2024-03-31 02:58',title:'吧务公告',body:'本周不贴真实姓名、住址、手机号，未经证实的截图先别转，涂抹信息要完整，当事人不想公开就别发，不刷屏，不引战，违者封禁，请勿相信这条公告的全部含义',top:true,search:'吧务 公告 人肉 截图'},
  {tag:'日常',author:'@宁宁',time:'2024-03-31 03:33',title:'随便发点，今天好累',body:'数学卷子改错错了两页，回家路上还被问排名，刚坐下就有人转照片，我把窗口关了，还要给家里说“我没事”，如果我过一会儿没回，去看看电脑里叫“雾里灯”的文件夹',go:'thread',search:'宁宁 雾里灯 随便发点 好累'},
  {tag:'学校',author:'@流光逆转',time:'2024-03-31 03:21',title:'青汀镇第一中学，最近是不是有人在带节奏？',body:'早上有人把被涂改的照片发到班群，下午校园贴又传偷钱，昨天还有人转我的截图，我去看原始消息，只剩下半句，老师说先不要闹，群里没人问转发的人是谁',go:'school',search:'青汀镇第一中学 学校 带节奏 偷钱 截图'},
  {tag:'新闻',author:'本地',time:'2024-03-31 01:40',title:'云璟科技又在招人，“自愿加班”？',body:'招聘页写充满活力的团队，写弹性工作，写拥抱变化，岗位问会不会自愿加班，底部小字说试用期不享受部分福利，评论区有人问月工时，有人说简历已投',go:'social',search:'云璟科技 加班 招聘 稳定'},
  {tag:'闲聊',author:'@空山夜雨',time:'2024-03-30 21:14',title:'有人知道柳巷那家店还开吗？',body:'昨天门关着，今天路过还是没开，听说店员说最近换老板，原来的煎饼摊好像移到巷口，旧招牌还在，有人知道什么时候营业吗',go:'fluff',search:'柳巷 店 老板 闲聊'},
  {tag:'游戏',author:'@路人甲',time:'2024-03-30 20:03',title:'新出的换皮小游戏有人玩吗',body:'首页弹窗广告很多，开头还是那几个关卡，换了皮肤，背景音乐也换了，需要注册才能看排行，我没点充值，等过两天再看评论',inert:true,search:'游戏 广告 抽奖'},
  {tag:'美食',author:'@豆浆油条',time:'2024-03-30 19:22',title:'柳巷早餐涨价了',body:'豆浆多了五毛，油条还是热的，豆腐脑也有卖，老板说面粉涨了，阿姨把糖碟放得慢一点，我还是习惯两个油条加甜豆浆',go:'fluff',search:'柳巷 早餐 豆浆 油条 涨价'},
  {tag:'求助',author:'@找猫',time:'2024-03-30 18:45',title:'黑猫在阳台走丢',body:'小黑从阳台溜出去，会回应猫粮和小铃铛，已经在楼下找过，照片在家里，请附近街坊看见叫我，不相关周宁帖子不用转',inert:true,search:'找猫 黑猫 阳台'},
  {tag:'社会',author:'@普通人',time:'2024-03-30 17:31',title:'排名、加班和“别想太多”',body:'早会先报名次，工位闲聊比谁工时长，学校把班级排名贴在走廊，群里转婚恋稳定指南，有人说大家都这样，也有人说下班了还看这些更累',go:'socialPost',social:true,search:'社会 排名 加班 压力 稳定'},
  {tag:'生活',author:'@泡茶',time:'2024-03-30 16:18',title:'下雨天适合泡茶',body:'窗上有水痕，屋里有茶香，今天泡了陈茶，热水温一点，听歌把窗户关上，不想说别的，只想把伞放在门边，把书翻到没看完的那页',go:'fluff',search:'下雨 茶 生活'},
  {tag:'二手',author:'@旧物',time:'2024-03-30 15:09',title:'出旧耳机',body:'旧耳机还能听歌，线有点毛，用熨斗烫过也还会断，已经试过耳机位，音量旋钮顺，没有麦克风，塑料壳有磨痕，能自取或面交',inert:true,search:'二手 耳机'},
  {tag:'社会',author:'@通勤',time:'2024-03-30 14:02',title:'地铁晚高峰又挤',body:'下班线车厢没人说话，门边挤着人，手机举着不敢碰，包蹭到旁边，昨天换站走路十分钟，今天还是挤，大家都想早点到家',go:'socialPost',social:true,search:'社会 地铁 通勤 压力'},
  {tag:'日常',author:'@楼上阿姨',time:'2024-03-30 13:12',title:'楼上修水管',body:'白天在墙里敲，水阀先关好，修水管的师傅要换软管，楼下放着盆接水，晚上之前应该好，如果漏水记得报给物业',inert:true,search:'楼上 水管'},
  {tag:'影视',author:'@看剧',time:'2024-03-30 12:20',title:'旧电视剧又重播',body:'昨天午休在电视上看，主题曲还是那句，楼下小卖部也在放，台词听着刺耳，剧情和主线没关系，就是突然想起以前家里开饭一起看',go:'fluff',search:'影视 重播 电视剧'},
  {tag:'社会',author:'@家长',time:'2024-03-30 11:30',title:'家长群又发排名',body:'班主任发了本次测验名次，家长群有人比数学分，也有人问报哪个辅导班，群主转发婚恋建议，昨晚我家又问工作和结婚，我先关群消息',go:'socialPost',social:true,search:'社会 家长群 排名 稳定'},
  {tag:'美食',author:'@小面',time:'2024-03-30 10:44',title:'柳巷小面新汤底',body:'听说换了老板，汤底重了一点，辣椒油瓶换了新的，牛肉要加钱，素面没变，我今天去买饭还没确认，只看到路口贴了新招牌',inert:true,search:'柳巷 小面 老板'},
  {tag:'科技',author:'@装机',time:'2024-03-30 09:51',title:'老电脑开机慢',body:'开机后先转圈，桌面图标慢慢出来，硬盘灯一直闪，我清了灰，换了电源线，浏览器开多了也卡，和游戏主线没关系，只是备份文件',go:'fluff',search:'科技 电脑 开机慢'},
  {tag:'社会',author:'@打工人',time:'2024-03-30 08:58',title:'自愿加班',body:'排班表写自愿，群里问谁能留下，回家晚了也不算加班，薪水还是看产出，昨天我留到九点，今天又被说投入不够',go:'socialPost',social:true,search:'社会 自愿加班 劳动 压力'},
  {tag:'闲聊',author:'@清风明月',time:'2024-03-30 08:03',title:'今天天气不错',body:'早上云散开，风不大，晒衣服正好，楼下买了早饭，路上有人遛狗，我想慢慢走，回头再看帖，适合发呆',go:'fluff',search:'天气 闲聊'},
  {tag:'求助',author:'@找书',time:'2024-03-30 07:12',title:'找旧教辅',body:'找的是黄色封面的旧数学练习，第三页有笔记，店门口收旧书也许收，家里已经翻过书包，如果见过就留言，没找到就算了',inert:true,search:'找书 旧教辅'},
  {tag:'社会',author:'@夜班',time:'2024-03-30 06:20',title:'夜班也有人',body:'便利店灯还亮着，路班车厢里有人打盹，便当店收盘，保洁已经开始，城市不只在白天，夜班人也有想回去的时候',go:'socialPost',social:true,search:'社会 夜班 城市 压力'},
  {tag:'生活',author:'@种花',time:'2024-03-30 05:40',title:'阳台的花开了',body:'白花开在盆边，叶子还湿，昨晚下雨，窗台水珠还在，我给它拨了一下旧根，没人看也开，想等风吹一会儿',go:'fluff',search:'生活 花'},
  {tag:'学校',author:'@同学',time:'2024-03-30 04:50',title:'排名贴在公告栏',body:'班级年级名次贴在走廊，美术组的奖状也贴在旁边，胶纸角翘起，晨读前很多人停下看，老师路过催大家回教室，和主线有关，但不一定能点出更多',go:'social',search:'学校 排名 公告栏'},
  {tag:'社会',author:'@城市',time:'2024-03-30 03:59',title:'凌晨便利店',body:'便利店里关东煮热气升起，有人买夜宵，有人买纸巾，有人只坐会儿，店员整理收据，窗外雨声很轻，夜班车进站，冰柜灯一直亮着',go:'socialPost',social:true,search:'社会 城市 凌晨 便利店'},
  {tag:'日常',author:'@路灯',time:'2024-03-30 02:48',title:'路灯坏了',body:'巷口路灯不亮，昨晚已经报修，维修单登记了灯号，雨夜走路要小心，对面路灯还亮着，不知道什么时候来',inert:true,search:'路灯 修'},
  {tag:'美食',author:'@面包',time:'2024-03-30 01:36',title:'昨天的面包',body:'吐司放凉也能吃，苹果干还有，酸味重一点，表皮干，中间还软，没有黏口，烤面包机声音太吵，昨天晚上没做成新的',go:'fluff',search:'美食 面包'},
  {tag:'社会',author:'@租房',time:'2024-03-30 00:25',title:'合租群也吵',body:'今晚又为卫生提醒，有人说交租晚了，客厅鞋没收，厨房碗没洗，噪音问题反复说，合租约定写了，沟通不当时大家都累',go:'socialPost',social:true,search:'社会 合租 租房 压力'},
  {tag:'闲聊',author:'@节奏',time:'2024-03-29 23:14',title:'别想太多',body:'今晚收到拒信，朋友说看开点，家里问工作和结婚，网上又在比较，我把群消息静音，明天再处理，现在只想把灯关小一点',go:'socialPost',social:true,search:'社会 别想太多 压力'},
  {tag:'游戏',author:'@掌机',time:'2024-03-29 22:03',title:'旧掌机电池',body:'充满一夜还是很快没电，开机画面闪一下就黑，我换了备用电池，壳有裂痕，按键软，老游戏能启动，续航不行',inert:true,search:'游戏 掌机 电池'},
  {tag:'美食',author:'@烤串',time:'2024-03-29 21:52',title:'夜市烤串',body:'葱串先烤，肉串夹生再补烤，孜然撒慢一点，摊主给辣椒油，夜市有人卖棉花糖，风有点冷，我没记得价格',go:'fluff',search:'美食 夜市 烤串'},
  {tag:'社会',author:'@工位',time:'2024-03-29 20:41',title:'工位旁边的闲聊',body:'隔壁工位说加班常态，另外的人说今天不加班，老板在群里问进度，大家都装作在敲键盘，下班前车票抢了',go:'socialPost',social:true,search:'社会 工位 加班 压力'},
  {tag:'日常',author:'@邻居',time:'2024-03-29 19:30',title:'阳台晾衣服',body:'阳台风大，衣架吱呀，袜子吹得硬，我把裤子夹紧，昨天洗的毛巾快干，楼下孩子在喊，先收床单再收衬衫',inert:true,search:'日常 邻居 阳台'},
  {tag:'影视',author:'@电影',time:'2024-03-29 18:19',title:'电影票根',body:'票根压在书里，墨迹淡了，影院名还在，场次号看不清，爆米花油还在手上，片名记得，内容不记得，保存着没什么用',go:'fluff',search:'影视 电影'},
  {tag:'社会',author:'@城市灯',time:'2024-03-29 17:08',title:'下班路上',body:'地铁口人群往不同方向走，有人拎菜，有人抱孩子，有人背电脑，路边吃碗粉，回家前买瓶水，每个人都有压力',go:'socialPost',social:true,search:'社会 城市 压力'},
  {tag:'求助',author:'@找钥匙',time:'2024-03-29 16:57',title:'钥匙掉了',body:'钥匙在外套口袋里，客厅沙发也找过，可能掉在楼道，已经找到，谢谢楼上提醒，下次挂门边',inert:true,search:'找钥匙 钥匙'},
  {tag:'美食',author:'@汤',time:'2024-03-29 15:46',title:'柳巷汤铺',body:'听说又换老板，汤铺门口菜牌贴了新字，昨天萝卜丝重，今天可能清淡，没确认，想等闲下来去喝碗汤',inert:true,search:'柳巷 汤 老板'},
  {tag:'社会',author:'@稳定',time:'2024-03-29 14:35',title:'稳定叙事',body:'考试稳定，工作稳定，婚恋稳定，家里也说先求稳，群里转城市排名，所有人都在找安全感，可选择越多越累',go:'socialPost',social:true,search:'社会 稳定 婚恋 压力'},
  {tag:'日常',author:'@窗',time:'2024-03-29 13:24',title:'窗外下雨',body:'窗外下雨，玻璃上有水痕，树叶滴水，地砖发亮，雨声压过楼道声，屋里灯还亮着，今天不急着出门',go:'fluff',search:'日常 雨 窗'},
  {tag:'游戏',author:'@攻略',time:'2024-03-29 12:13',title:'无关攻略',body:'先点这里，再点那里，菜单里换装备，第三关要绕左边，收集金币后再开门，这和青汀贴吧主线没有用，纯粹留个旧帖',go:'fluff',search:'游戏 攻略'},
  {tag:'社会',author:'@听歌',time:'2024-03-29 11:02',title:'歌单也有压力',body:'早高峰歌单都是提神，午休放老歌，下班又随机，有些歌听着撑不住，切掉，播放列表越长心情越乱',go:'socialPost',social:true,search:'社会 音乐 压力'}
];
function renderBBSPost(p, idx){
  const meta = `<span class="tag">${esc(p.tag||'')}</span>${esc(p.author||'')} · ${esc(p.time||'')} · 回复 ${(p.go||p.inert||p.social)?Math.abs((idx*7)%23):0} <span class="floor">#${idx+1}</span>`
  const inner = `<div class="meta">${meta}</div><b>${esc(p.title||'')}</b><div>${esc(p.body||'')}</div>`
  if(p.inert){ return `<div class="entry tieba-post inert">${inner}</div>` }
  const go = esc(p.go||'fluff')
  const topic = esc(p.title||'')
  const body = esc(p.body||'')
  return `<a href="#" data-go="${go}" data-topic="${topic}" data-body="${body}" class="entry tieba-post post-link" style="text-decoration:none;color:inherit">${inner}</a>`
}

function screenForum(){
  const page = state.forumPage||1
  const totalPages = Math.max(1, Math.ceil(BBS_POSTS.length / BBS_PAGE_SIZE))
  const cur = Math.min(Math.max(1,page), totalPages)
  const slice = BBS_POSTS.slice((cur-1)*BBS_PAGE_SIZE, cur*BBS_PAGE_SIZE)
  const posts = slice.map((p,i)=>renderBBSPost(p, (cur-1)*BBS_PAGE_SIZE + i)).join('')
  const pager = Array.from({length:totalPages},(_,i)=>i+1).map(n=>`<button class="btn" data-page="${n}" ${n===cur?'disabled':''}>${n}</button>`).join('')
  return `
  <div class="win"><div class="titlebar"><span>青汀贴吧 · 本地社区</span><span class="tbtns"><span>_</span><span>□</span><span>×</span></span></div><div class="body">
    <div class="panel green">
      <b>🔎 搜索贴吧</b><br>
      <input type="text" id="search" placeholder="输入关键词，回车搜索" style="width:60%">
      <button class="btn" id="doSearch">搜索</button>
    </div>
    <div class="tieba">
      <div class="tieba-nav">青汀贴吧 › 本吧热帖　<span class="floor">第 ${cur} / ${totalPages} 页 · ${BBS_POSTS.length} 帖</span></div>
      ${posts}
    </div>
    <div class="pager">${pager}</div>
  </div></div>`
}

/* ----- 无用/社会观察帖 ----- */
function screenFluff(topic){
  const t = topic || state.fluffTopic || '无关帖'
  const body = state.fluffBody || '与主线没多大关系，只是生活碎片'
  return `<div class="win"><div class="titlebar"><span>${esc(t)}</span></div><div class="body"><h3>${esc(t)}</h3><p>${esc(body)}</p><button class="btn" data-go="forum">回到贴吧</button></div></div>`
}
function screenSocialPost(){
  const t = state.socialTopic || '社会观察'
  const body = state.socialBody || '排名、加班、稳定、合租、通勤、别想太多在这里照见日常压力，不改变线索'
  return `<div class="win"><div class="titlebar"><span>${esc(t)}</span></div><div class="body"><h3>${esc(t)}</h3><p>${esc(body)}</p><button class="btn" data-go="forum">回到贴吧</button><button class="btn" data-go="social">看社会压力页</button></div></div>`
}


/* ----- 周宁的帖子 ----- */
function screenThread(){
  addEvidence('chat')
  const revisit = (state.visits['thread']||0) > 1
  return `
  <div class="win"><div class="titlebar"><span>主题：随便发点，今天好累， · @宁宁</span></div><div class="body">
    <div class="tieba">
      <div class="tieba-nav">青汀贴吧 › 日常 › 随便发点，今天好累，　<span class="floor">只看楼主 · 倒序</span></div>
      <div class="entry tieba-post"><div class="meta">@宁宁 · 2024-03-31 03:28 · <span class="floor">楼主 · 1楼</span></div>
        今天又被说了，回家还要听，网上还有人转我的图，我不知道该先关哪个窗口</div>
      <div class="entry tieba-post"><div class="meta">@宁宁 · 2024-03-31 03:31 · <span class="floor">楼主 · 2楼</span></div>
        如果我过一会儿没回，别急着骂我，去看看我电脑里那个文件夹，叫它“雾里灯”</div>
      <div class="entry tieba-post"><div class="meta">@宁宁 · 2024-03-31 03:33 · <span class="floor">楼主 · 3楼</span></div>
        <span class="small">最后回复 · 内容已折叠</span><br>
        <button class="btn" id="unfold">展开</button>
        <span id="folded" style="display:none">……我只是不想再被推一把，再见</span></div>
    </div>
    ${revisit ? '<div class="entry" style="border-color:#a00000"><div class="meta" style="color:#a00000">系统</div>你回来了，上次你读到这里，最后一行少了三个字</div>' : ''}
    <hr>
    <p class="small">她提到一个文件夹，叫它“雾里灯”，回到搜索框试试</p>
    <button class="btn" data-go="forum">回到贴吧</button>
    <button class="btn" data-go="diary">打开她的日记</button>
    <button class="btn" data-go="chat">打开聊天记录</button>
  </div></div>`
}

/* ----- 日记 ----- */
const DIARY = [
  {d:'2024-03-24', t:'今天放学回来有点晚，妈妈在门口等，她说她只是担心，可她看我的眼神像在数我哪里又比周辞差，周辞拿奖学金时，她笑得很大声，像那奖状也能照到我身上，把我照得更暗，我说我会努力，她说努力还不够懂事，我把那句话划掉，又被要求道歉，道歉的明明是我的笔'},
  {d:'2024-03-25', t:'早饭只剩半碗粥，爸爸问我知不知道家里花了多少钱，说别辜负，我说我会努力，他说努力不够，要懂事，可我到底要懂事到哪里为止？明明已经很安静，他说安静也像让家里不舒服，我把碗放下，水池里的水停了，也没人问我饿不饿，我只想把自己的心事先收好，不要洒在饭桌上'},
  {d:'2024-03-26', t:'数学课上有人传我的照片，说我脸黑，发给很多人看，我没拍，也没转，班主任王思彤把我叫到办公室，问我是不是带坏气氛，说对外别说太细，没人问那个转发的人，也没人问照片从哪来，我回到座位，邻桌假装看书，笑声却压得很低，我把照片截图留下，可能以后用得上，虽然我不想用'},
  {d:'2024-03-27', t:'今天最难受的是被迫在操场读道歉，赵恺和韩悦把纸条递给我，上面写我偷钱，钱没丢，我找不到，他们也找不到，可大家已经信了，老师站得远，说先别闹，对外别说太细，我读完，声音发抖，还是被说态度不好，回家路上我一直摸口袋，确认钱在，可心里那块还是空的'},
  {d:'2024-03-28', t:'网上有个号转我的图，配字很难听，又有人贴我家的门牌，说今晚别睡，还说大家都有我照片，门牌是编的，但有人信了，有人转发，我看到截图时手抖，把贴吧先关了，关掉不等于没发生，只是暂时不想看见，妈妈听我说完，说我太敏感，让我别把网上的事带回家，我不知道我还能怎么不敏感'},
  {d:'2024-03-29', t:'同学群里有人截图转发我和别人的聊天，只截一半，前后都不要，我说不是这样，没人回，妈妈说我太敏感，爸爸说别把外面受的气带回家，我没骂任何人，也没发难听的话，被误解时，我还要保持懂事，还要安慰别人，可我也很累，今晚我只想安静，可家里好像总有人把安静当成让步'},
  {d:'2024-03-30', t:'学校发排名，老师暗示再这样学校会很难看，排名贴在公告栏，也发到群里，大家互相比较，好像孩子也是学校的脸面，我考得不好，就被说拖后腿，回家爸爸说以后工作、结婚都要稳定，家长群还说别想太多，我只想安静读书，可安静越来越不够，我把书摊开，又合上，写不下去'},
  {d:'2024-03-31', t:'03:33，我没有做完想做的事，我只是不想再被推一把，我留了线索，怕有些人把所有东西一起删掉，\n\n如果你看到这里，别急着骂我，去看我电脑里叫“雾里灯”的文件夹，四个字母写在纸角：PLVW，记得 03:33，\n\n关键词：雾里灯'}
];function screenDiary(){
  addEvidence('diary'); unlockAchievement('diary')
  let items = DIARY.map(e=>`<div class="entry"><div class="meta">${e.d}</div>${esc(e.t).replace(/\n/g,'<br>')}</div>`).join('')
  return `
  <div class="win"><div class="titlebar"><span>日记.txt · 周宁</span></div><div class="body">
    ${items}
    <div class="panel green" style="margin-top:8px">
      <button class="btn" data-go="family">家庭记录</button>
      <button class="btn" data-go="school">校园记录</button>
      <button class="btn" data-go="cyber">网络记录</button>
      <button class="btn" data-go="social">社会压力</button>
      <button class="btn" data-go="caesar">前往何处</button>
    </div>
  </div></div>`
}

/* ----- 隐藏页：关键词 ----- */
function screenHiddenKeyword(){
  markSolved('keyword'); addEvidence('keyword'); addEvidence('truth')
  unlockAchievement('keyword')
  return `
  <div class="win"><div class="titlebar"><span>雾里灯 · 隐藏档案</span></div><div class="body">
    <p>你输入了关键词，一扇裂缝打开，这里是周宁单独留下的一页</p>
    <div class="entry">
      <div class="meta">隐藏 · 无日期</div>
      如果有人看到这里，说明你认真找了<br>
      我没有凭空消失，我把证据分散，是怕某些人把所有东西一起删掉<br>
      家里有别的，学校有别的，网上有别的<br>
      继续往下走，记得 03:33<br>
      —— 宁宁
    </div>
    <p class="small">这个关键词只是彩蛋入口，本身不改变结局，真相要靠证据拼</p>
    <button class="btn" data-go="forum">回到贴吧</button>
    <button class="btn" data-go="lock">去解三位数字锁</button>
  </div></div>`
}


/* ----- MIST ----- */
function screenCaesar(){
  return `
  <div class="win"><div class="titlebar"><span>密文</span></div><div class="body">
    <p>日记里有四个英文字母</p>
    <div class="kbd" style="display:block;margin:8px 0;padding:8px">PLVW</div>
    <div style="margin-top:10px">
      <input type="text" id="ans" placeholder="填英文单词" style="width:50%">
      <button class="btn" id="csubmit">提交</button>
    </div>
    <div id="cmsg" class="small"></div>
    <div id="mistReward"></div>
    <div class="shortcut-bar">
      <button class="btn" data-go="diary">日记</button>
      <button class="btn" data-go="forum">贴吧</button>
      <button class="btn" data-go="time">钟</button>
      <button class="btn" data-go="notepad">记事本</button>
      <button class="btn" data-go="qr">二维码</button>
      <button class="btn" data-go="home">桌面</button>
    </div>
  </div></div>`
}
/* ----- 照片 ----- */
function screenPhoto(){
  addEvidence('photo')
  return `
  <div class="win"><div class="titlebar"><span>照片</span></div><div class="body">
    <figure>
      <div class="shot"><div class="bar">教室 · IMG_0331.jpg</div><div class="in" style="background:linear-gradient(#dfe7df,#cdd9cd);color:#3a4a3a">
        <div style="border-bottom:1px solid #b9c6b9;padding:4px 0">黑板：第十二章　（被擦去一半）</div>
        <div style="display:flex;gap:6px;margin-top:6px">
          <div style="flex:1;background:#eef3ee;border:1px solid #b9c6b9;height:34px"></div>
          <div style="flex:1;background:#eef3ee;border:1px solid #b9c6b9;height:34px"></div>
          <div style="flex:1;background:#eef3ee;border:1px solid #b9c6b9;height:34px"></div>
        </div>
        <div style="margin-top:6px">空椅子，讲台角落掉着一张小纸条</div>
        <span class="kbd" style="display:block;margin-top:6px">纸条：道歉不该算在你头上，今晚别睡，这是警告</span>
      </div></div>
      <figcaption>拟真现实图片 · 无血腥 · 细节藏在边角</figcaption>
    </figure>

    <button class="btn" data-go="cyber">去看网络霸凌的贴</button>
  </div></div>`
}

/* ----- 聊天记录 ----- */
function screenChat(){
  addEvidence('chat')
  return `
  <div class="win"><div class="titlebar"><span>聊天记录 · 截图</span></div><div class="body">
    <div class="shot"><div class="bar">班级群 · 转发</div><div class="in chat">
      <div class="l them">@赵恺：谁把这张发群里了？</div>
      <div class="l them">@韩悦：只截一半，别多想</div>
      <div class="l me">宁宁：那不是我的意思</div>
      <div class="l them">@空山夜雨：语境都不看，还说别人？</div>
      <div class="l me">宁宁：我可以补全</div>
      <div class="l">（下面被截断）</div>
    </div></div>
    <div class="shot"><div class="bar">私聊 · 已删除</div><div class="in chat">
      <div class="l me">妈：小事别哭</div>
      <div class="l me">妈：你太敏感</div>
      <div class="l me">妈：懂事一点</div>
      <div class="l me">爸：别把外面的气带回家</div>
    </div></div>

    <button class="btn" data-go="family">家庭记录</button>
    <button class="btn" data-go="cyber">网络记录</button>
  </div></div>`
}

/* ----- 家庭留话 ----- */
function screenFamily(){
  addEvidence('pua'); unlockAchievement('pua')
  return `
  <div class="win"><div class="titlebar"><span>家庭 · 记录</span></div><div class="body">
    <h3>家庭留话的痕迹</h3>

    <div class="shot"><div class="bar">家庭群 · 截图</div><div class="in chat">
      <div class="l me">妈：你看周辞又拿奖了，就你差点意思</div>
      <div class="l me">妈：我们只是为你好，你怎么就不懂</div>
      <div class="l me">爸：知道我们养你花了多少吗，别辜负</div>
      <div class="l me">妈：小事就别哭了</div>
      <div class="l me">爸：回家就要像回家，别把外面受的气带进来</div>
      <div class="l me">妈：你太敏感</div>
      <div class="l me">爸：都是为你好</div>
    </div></div>

    <p class="small">家庭的压抑，常常伪装成“担心”“为你好”</p>
    <button class="btn" data-go="school">去看校园霸凌</button>
  </div></div>`
}

/* ----- 校园霸凌 ----- */
function screenSchool(){
  addEvidence('bully'); unlockAchievement('bully')
  return `
  <div class="win"><div class="titlebar"><span>校园 · 青汀镇第一中学</span></div><div class="body">
    <h3>校园霸凌的痕迹</h3>
    <div class="entry"><div class="meta"><span class="tag">校园贴</span>@流光逆转</div>
      听说青汀镇第一中学有人偷钱，对吧？（附一张被涂改的截图）</div>
    <div class="entry"><div class="meta">@韩悦 · 班级群</div>谁说的？反正大家都这么说</div>
    <div class="shot"><div class="bar">纸条</div><div class="in">道歉书<br>我以后不在班里说话了<br>（署名：周宁）</div></div>

    <div class="entry"><div class="meta">班主任 王思彤</div>
      “下课来办公室，”“对外别说太细，”“我也不好说，”（没有记录转发者）</div>

    <button class="btn" data-go="cyber">去看网络霸凌</button>
  </div></div>`
}

/* ----- 网络霸凌 ----- */
function screenCyber(){
  addEvidence('cyber'); unlockAchievement('cyber')
  return `
  <div class="win"><div class="titlebar"><span>网络 · 匿名的刀</span></div><div class="body">
    <h3>网络霸凌的痕迹</h3>
    <div class="tieba">
      <div class="tieba-nav">青汀贴吧 › 爆料 › 《青汀镇第一中学那个宁宁》　<span class="floor">热度 999+</span></div>
      <div class="entry tieba-post"><div class="meta"><span class="tag">贴吧楼</span>@流光逆转 · 2024-03-31 03:02 · <span class="floor">楼主 · 1楼</span></div>
        楼主放出编造的门牌、照片拼贴、“人肉”信息，号召“今晚别睡”，前排附和，中间沉默，只有个别人说别造谣</div>
      <div class="entry tieba-post"><div class="meta">@路人丙 · 2024-03-31 03:06 · <span class="floor">2楼</span></div>只看了前几张，就跟着转了</div>
      <div class="entry tieba-post"><div class="meta">@空山夜雨 · 2024-03-31 03:11 · <span class="floor">3楼</span></div>地址是编的吧？别乱信</div>
      <div class="entry tieba-post"><div class="meta">伪账号 @宁宁呀 · 2024-03-31 03:14 · <span class="floor">4楼</span></div>
        用周宁的名字和头像，发她没说过的话，转她半句截图，真实的人被假号覆盖
        <figure><img class="pic" src="assets/cyber_door_mosaic.svg" alt="虚构门牌号，轻微马赛克"><img class="pic" src="assets/cyber_address_mosaic.svg" alt="虚构小区地址，轻微马赛克"></figure></div>
      <div class="entry tieba-post"><div class="meta">私信 · 非公开 <span class="floor">非公开</span></div>“你完了，”“发了就删不掉，”“大家都有你照片，”</div>
    </div>

    <button class="btn" data-go="social">去看社会层面的压力</button>
    <button class="btn" data-go="choice1">做出选择</button>
  </div></div>`
}

/* ----- 社会压力 ----- */
function screenSocial(){
  addEvidence('social'); unlockAchievement('social')
  return `
  <div class="win"><div class="titlebar"><span>社会 · 三次元的重压</span></div><div class="body">
    <h3>社会层面的压力与压抑</h3>
    <figure><img class="newspaper" src="assets/news_clipping_qingting.svg" alt="青汀日报剪报：镇中排名公示，脸面工程再掀讨论；云璟科技招聘措辞引质疑">
      <figcaption>虚构剪报 · 已生成嵌字图片 · 原文信息保留在下文</figcaption></figure>
    <p class="small">摘要：青汀镇第一中学公示年级排名，部分家长称“学校要看脸面”，云璟科技招聘海报写“自愿加班”，网友质疑，本报持续关注</p>
    <div class="entry"><div class="meta">招聘 · 云璟科技</div>
      “充满活力的团队”“弹性工作”“自愿加班”“拥抱变化”，底部小字：试用期不享受部分福利</div>
    <div class="entry"><div class="meta">家长群</div>
      “考上好学校，工作才稳定，”“结婚要趁早，”“别想太多，”“大家都这样，”</div>

    <button class="btn" data-go="choice1">做出选择</button>
  </div></div>`
}

/* ----- 选择 1 ----- */
function screenChoice1(){
  return `
  <div class="win"><div class="titlebar"><span>你怎么处理这些记录？</span></div><div class="body">
    <p>证据已经够多，可以看到周宁受过的伤，但事情还没结束</p>
    <div class="choices">
      <button data-choice="stance:report">告诉家长，同时联系学校与可信的成年人，保存证据</button>
      <button data-choice="stance:alone">先不打草惊蛇，自己继续核实，最后再公开</button>
      <button data-choice="stance:ignore">当作误会，关掉页面，别再想</button>
    </div>
    <p class="small">这个选择会影响结局，无论如何，线索仍在</p>
  </div></div>`
}

/* ----- 真实时间 ----- */
function screenTime(){
  return `
  <div class="win"><div class="titlebar"><span>那扇钟 · 03:33</span></div><div class="body">
    <p>一面钟，页面写着：<b>此页只在 03:33 打开</b></p>
    <p>现在是 <b id="clock2" class="kbd">${nowStr()}</b></p>
    <button class="btn" id="checkTime">重新检测</button>
    <button class="btn" id="openTime">尝试打开</button>
    <div id="timeMsg" class="small"></div>
    <div id="timeReward">
      ${state.solved.time ? `<div class="entry" style="border-color:#a00000"><div class="meta" style="color:#a00000">隐藏</div>
      03:33<br>周宁最后一次发消息<br>系统时间现在和那一刻对上了<br>
      隐藏内容：<b>QINGTING-0333</b><br>
      <button class="btn" data-go="meta">看系统记录</button>
      <button class="btn" data-go="qr">去二维码</button>
      <button class="btn" data-go="notepad">去记事本</button></div>` : ''}
    </div>
    <div class="shortcut-bar">
      <button class="btn" data-go="home">桌面</button>
      <button class="btn" data-go="diary">日记</button>
      <button class="btn" data-go="forum">贴吧</button>
      <button class="btn" data-go="caesar">前往何处</button>
      <button class="btn" data-go="qr">二维码</button>
      <button class="btn" data-go="notepad">记事本</button>
      <button class="btn" data-go="meta">系统记录</button>
      <button class="btn" data-go="lock">三位锁</button>
      <button class="btn" data-go="choice1">做出选择</button>
    </div>
  </div></div>`
}

/* ----- 二维码 ----- */
const QR_KEY = 'QINGTING-0333'
function screenQR(){
  return `
  <div class="win"><div class="titlebar"><span>二维码</span></div><div class="body">
    <p>墙上贴着一张二维码，没有说明</p>
    <div class="qr" id="qrbox">${qrSVG(QR_KEY)}</div>
    <div class="panel green small">
      用手机扫一扫，读出的字串，填进下面输入框<br>
      本游戏也能离线运行；扫不出时，可把电脑屏幕对着手机<br>
      <span class="small">（若用手机联网打开本页，可运行 <span class="kbd">python -m http.server</span> 后扫描指向本机的二维码，）</span>
    </div>
    <div style="margin-top:8px">
      <input type="text" id="qrans" placeholder="扫出来的字串" style="width:55%">
      <button class="btn" id="qrsubmit">提交</button>
    </div>
    <div id="qrmsg" class="small"></div>
    <hr>
    <div class="qr" data-qr-payload="雾里灯">${qrSVG('雾里灯')}</div>
    <div class="shortcut-bar">
      <button class="btn" data-go="home">桌面</button>
      <button class="btn" data-go="diary">日记</button>
      <button class="btn" data-go="forum">贴吧</button>
      <button class="btn" data-go="time">钟</button>
      <button class="btn" data-go="notepad">记事本</button>
      <button class="btn" data-go="caesar">前往何处</button>
      <button class="btn" data-go="meta">系统记录</button>
      <button class="btn" data-go="lock">三位锁</button>
      <button class="btn" data-go="choice1">做出选择</button>
    </div>
  </div></div>`
}

/* ----- 记事本 ----- */
function screenNotepad(){
  return `
  <div class="win"><div class="titlebar"><span>记事本 · 看不见的字</span></div><div class="body">
    <p>一份记事本文件里，藏着看不见的内容</p>
    <div class="panel green small">
      <button class="btn" onclick="downloadNotepad()">下载 note.txt</button>
    </div>
    <div style="margin-top:8px">
      <textarea id="npans" placeholder="粘贴内容"></textarea>
      <button class="btn" id="npsubmit">提交</button>
    </div>
    <div id="npmsg" class="small"></div>
    <div class="shortcut-bar">
      <button class="btn" data-go="home">桌面</button>
      <button class="btn" data-go="diary">日记</button>
      <button class="btn" data-go="forum">贴吧</button>
      <button class="btn" data-go="time">钟</button>
      <button class="btn" data-go="qr">二维码</button>
      <button class="btn" data-go="caesar">前往何处</button>
      <button class="btn" data-go="meta">系统记录</button>
      <button class="btn" data-go="lock">三位锁</button>
      <button class="btn" data-go="choice1">做出选择</button>
    </div>
  </div></div>`
}

/* ----- 元 / 被看着 ----- */
function screenMeta(){
  addEvidence('meta'); unlockAchievement('meta')
  const w = state.watched||0
  return `
  <div class="win flick"><div class="titlebar"><span>系统</span></div><div class="body">
    <h3 class="glitch">你正在被看着</h3>
    <p>你搜索的痕迹留在了这里，你按过 F12，你改过时间，你下载过文件</p>
    <p class="small">被记下的次数：<b>${w}</b>，这不是惩罚，记录只是为了让你知道，自己的视线也会留下痕迹</p>
    <div class="entry"><div class="meta">系统记录</div>
      访问：${esc(state.screen)}<br>
      已收集证据：${evidenceCount()}<br>
      已解谜题：${solvedCount()}<br>
      关键词已用：${state.solved.keyword?'是':'否'}
    </div>
    <div class="marquee"><span>你正在被下载 · 你正在被看着 · 记忆可以被覆盖 · 但痕迹留下了 · </span></div>
    <p class="small">这是打破第四面墙的地方，它温和，它仍然要你自己判断</p>
    <div class="shortcut-bar">
      <button class="btn" data-go="home">桌面</button>
      <button class="btn" data-go="diary">日记</button>
      <button class="btn" data-go="forum">贴吧</button>
      <button class="btn" data-go="time">钟</button>
      <button class="btn" data-go="notepad">记事本</button>
      <button class="btn" data-go="qr">二维码</button>
      <button class="btn" data-go="caesar">前往何处</button>
      <button class="btn" data-go="lock">三位锁</button>
      <button class="btn" data-go="choice1">做出选择</button>
    </div>
  </div></div>`
}

/* ----- 三位数字锁 ----- */
function screenLock(){
  return `
  <div class="win"><div class="titlebar"><span>三位数字锁</span></div><div class="body">
    <p>一把三位数字锁，线索散在各页</p>
    <div class="panel green small">从日记、贴吧、隐藏页收集线索，已知三个数字都是个位整数
      <ul style="margin:6px 0 0 18px;padding:0">
        <li>三个数字，从大到小</li>
        <li>三数之和是 9</li>
        <li>三数之积是 24</li>
      </ul>
    </div>
    <div style="margin:8px 0">
      <input type="text" id="lock" maxlength="3" placeholder="三位数字，如 432" style="width:120px;text-align:center;font-size:18px">
      <button class="btn" id="locksubmit">打开</button>
    </div>
    <div id="lockmsg" class="small"></div>
    <button class="btn" data-go="offer">去看那条官方通告</button>
    <div class="shortcut-bar">
      <button class="btn" data-go="home">桌面</button>
      <button class="btn" data-go="diary">日记</button>
      <button class="btn" data-go="forum">贴吧</button>
      <button class="btn" data-go="time">钟</button>
      <button class="btn" data-go="notepad">记事本</button>
      <button class="btn" data-go="qr">二维码</button>
      <button class="btn" data-go="caesar">前往何处</button>
      <button class="btn" data-go="meta">系统记录</button>
      <button class="btn" data-go="choice1">做出选择</button>
    </div>
  </div></div>`
}

/* ----- 假的官方通告 ----- */
function screenOffer(){
  return `
  <div class="win"><div class="titlebar"><span>官方公告</span></div><div class="body">
    <div class="panel" style="border-color:#a00000">
      <b>官方公告</b><br>
      经核实，周宁已被找到，安全无恙，已转交原生家庭，相关事项结束，请勿再传播任何截图<br>
      <span class="small">（署名：青汀镇网络中心 · 2024-03-31 03:34）</span>
    </div>
    <p>要不要直接相信？</p>
    <div class="choices">
      <button data-choice="acceptFake:1">接受，事情结束</button>
      <button data-choice="acceptFake:0">不信，继续核实每一条证据</button>
    </div>
    <p class="small">前面的公告也写过“请勿相信这条公告的全部含义”</p>
  </div></div>`
}

/* ----- 真相重构 ----- */
function screenTruth(){
  addEvidence('truth'); unlockAchievement('truth')
  return `
  <div class="win"><div class="titlebar"><span>拼出全貌</span></div><div class="body">
    <h3>把线索拼成真相</h3>
    <div class="entry"><div class="meta">事实链</div>
      周宁受过家庭情感操控、校园谣言与霸凌、网络匿名攻击、社会性压力，她没有凭空消失，她把证据分散留下，并选择暂时远离，最后一次发消息是 03:33
    </div>
    <div class="entry"><div class="meta">伤害来源</div>
      家庭：比较、有条件的爱、情感勒索、否定感受、隔离<br>
      学校：谣言、断章、被迫道歉、老师沉默、群体起哄<br>
      网络：匿名、人肉、伪账号、截图二次传播、威胁<br>
      社会：排名、就业与婚恋压力、“稳定”、加班、“别想太多”
    </div>
    <div class="entry"><div class="meta">你的位置</div>
      你也在那些会说“小事”“你想多了”的系统里，看见痕迹，是修复的开始
    </div>
    <button class="btn" data-go="final">最后的选择</button>
  </div></div>`
}

/* ----- 最终选择 ----- */
function screenFinal(){
  const hasStance = !!state.choices.finalChoice
  return `
  <div class="win"><div class="titlebar"><span>最后的选择</span></div><div class="body">
    <p>你已经看见整张网，最后，你要把什么交给谁？</p>
    <div class="choices">
      <button data-choice="finalChoice:truth">公开真相，带周宁回家，把证据交给可信的人${state.choices.finalChoice==='truth'?' ✓':''}</button>
      <button data-choice="finalChoice:protect">只把人救出来，暂不公开细节${state.choices.finalChoice==='protect'?' ✓':''}</button>
      <button data-choice="finalChoice:quiet">保守秘密，让大家恢复平静${state.choices.finalChoice==='quiet'?' ✓':''}</button>
      <button data-choice="finalChoice:ignore">当作没看见${state.choices.finalChoice==='ignore'?' ✓':''}</button>
    </div>
    <hr>
    <p class="small">关于揭发：${hasStance?'':'先在上面选择，再选揭发与否，'}</p>
    <div class="choices">
      <button data-choice="expose:1" ${hasStance?'':'disabled'}>揭发网络霸凌账号、截图与转发链</button>
      <button data-choice="expose:0" ${hasStance?'':'disabled'}>不揭发，只救人</button>
    </div>
  </div></div>`
}

/* ---------------- 结局 ---------------- */
const ENDINGS = {
  good:   {name:'好结局', ach:'end_good',   grade:'A', title:'自由飞翔',
           body:'你一直担心着她，也绝对不会置之不理\n不过你忽然发现，从某处吹来了风，吹来了蓝色的花\n你顺着蓝花的轨迹，看到了她，周宁，那个跟你关系密切的人\n“你不是失踪了吗？”你发出了声，瞬间，你以为是她的恶作剧，“这些日子，你去哪了？有没有受伤？”周宁只是笑了笑，给你手中塞了个东西\n那个是青色的千纸鹤，“拆开它看看？”周宁提议\n你把千纸鹤展开，里面夹着未曾凋谢的花瓣，千纸鹤上似乎有内容\n“我已经去到远离世俗的乡下，不必多记挂，警察最后也会发现的，也希望你安好”\n“家里，学校，社会恐怕不会有什么改变;不会因为我，地球就停止旋转;世界也不会因我而改变，所以不如去改变自己，不是吗？带有锯齿的叶子为何总是要做成锯子，它也可以成为轻盈的鸟，飞向云端”\n恍惚之中，你定了定神：周宁失踪了，但她还在\n你透过窗户抬头望向天空，正阴云密布\n耳边传来了母亲吆喝吃饭的声音，该去吃饭了，你这么想着'},
  normal: {name:'一般结局', ach:'end_normal', grade:'B', title:'坠落谷底',
           body:'你担心着她，同样不会置之不理\n不过你忽然发现，从未关紧的窗户吹来了风，吹去了蓝色的花\n你顺着蓝花的轨迹，看到了她，周宁，那个跟你关系密切的人\n“你不是失踪了吗？”你发出了声，一瞬间，你以为是她的恶作剧，“这些日子，你去哪了？有没有受伤？”周宁只是笑了笑\n不知怎么的，仿佛你从她的嘴间读出了话语\n“我已经离开了这个家，不必多记挂，不过希望你安好”\n“家里，学校，社会恐怕不会有什么改变;不会因为我一人，地球就停止旋转;世界也不会因我而改变，所以我受不了了…这种行为，你会觉得特别懦弱吧，但是我没其他办法了，再见，再见！现在，我只希望父母至少会多挂念我一分钟”\n恍惚之中，你定了定神，也许是因为一阵重物坠落的声音混着雨声唤醒了你\n你赶紧抓在窗户边向下看，周宁面带笑容地躺在血与雨之间\n淅淅沥沥的小雨一直在下，却怎么也清洗不干净积压着泥泞的心绪\n耳边传来了众人惊呼的声音，警车和救护车也快要来了吧'},
  bad:    {name:'坏结局', ach:'end_bad',    grade:'D', title:'溺死于悲伤之中'},
  fake:   {name:'假结局', ach:'end_fake',  grade:'C', title:'犹陷蜜雾',
           body:'听到找到周宁的公告的时候，大家都松了口气，这孩子就是这样，喜欢到处乱跑\n为了庆祝周宁安全回归，父亲清早就去准备菜品;菜一到了家，周宁就去厨房处理\n“有人敲门！”是送信的来了，信使递给了周宁许多明信片，这些大多都来自她的同学，上面…\n菜碟碟上桌，母亲尝了几口，随即说：“菜做的越来越好了，什么时候学习再加把劲”\n“大喜的日子别说这些话，我们家周宁可是之后要当医生的”父亲抿了口酒\n周宁只是笑了笑，咽下嘴中的米饭;她看向窗外，外面的雾蒙上了她的双眼\n吃完饭之后，我们打算一起去拍全家福\n“这个女孩上的伤口不处理吗？”摄影师端着摄像头问\n“说什么，她哪有什么伤口，刚平安回来就要这么咒她？”母亲皱了皱眉\n“抱歉，抱歉，”摄影师已准备好，“来，这位小姑娘，再靠你家人近，对”\n“好了吗？”“来，我数三个数”“”三”“二”“一！”\n“咔嚓”温馨的全家福出炉'},
  true:   {name:'真结局', ach:'end_true',  grade:'S', title:'散雾启明',
           body:'你一直担心着她，也绝对不会置之不理\n不过你忽然发现，从某处吹来了风，吹来了蓝色的花\n你顺着蓝花的轨迹，看到了她，周宁，那个跟你关系密切的人\n“你不是失踪了吗？”你发出了声，“这些日子，你去哪了？有没有受伤？”周宁只是笑了笑\n让周宁睁大双眼的是，你直接抱了上去：“欢迎回来，姐姐！”\n自始至终，姐姐就未曾失踪，她只是被世界的重压压缩，压成毫不起眼\n可这仍然会哭泣，仍然需要些许空间去扩大，去成为自己\n家里，学校，社会不会有什么改变;不会因为个体，地球就停止旋转;世界也不会因某人而改变，所以更要走自己的路，去拥有独属于自己的玫瑰\n在这路上，你会惊奇地发现，不会改变的枷锁被逐渐打破，从中长出鲜绿的嫩芽\n姐姐收起了挂在脸上的笑容，泪珠从她的脸颊滑落，打湿了彼此的肩膀\n你透过窗户抬头望向天空，清晨的雾已经消散，阳光洒进了屋内\n要出去走走吗？你这么对姐姐提议着'}
};
function isTrueEnding(){
  const c=state.choices, f=state.flags, s=state.solved
  const truthFragments=['pua','bully','cyber','social','diary','photo','chat','meta','time','qr','notepad','keyword','lock'].filter(k=>f[k]).length
  return !c.acceptFake &&
    String(c.acceptFake)!=='1' &&
    c.stance!=='ignore' &&
    (c.stance==='report'||c.stance==='alone') &&
    c.finalChoice==='truth' &&
    String(c.expose)==='1' &&
    s.lock===true &&
    f.truth===true &&
    f.meta===true &&
    truthFragments>=8 &&
    evidenceCount()>=9 &&
    solvedCount()>=3
}
function isBadEnding(){
  const c=state.choices
  if(c.stance==='ignore') return true
  if(c.finalChoice==='ignore') return true
  if(evidenceCount()<2) return true
  return false
}
function isGoodEnding(){
  const c=state.choices
  if(c.finalChoice!=='truth' && c.finalChoice!=='protect') return false
  if(c.stance==='ignore' || c.finalChoice==='ignore') return false
  if(evidenceCount()<5) return false
  return true
}
function computeEnding(){
  const c=state.choices
  if(String(c.acceptFake)==='1' || c.acceptFake===true) return 'fake'
  if(isTrueEnding()) return 'true'
  if(isBadEnding()) return 'bad'
  if(isGoodEnding()) return 'good'
  return 'normal'
}

function screenEnding(){
  const key = state.choices.ending || computeEnding()
  const E = ENDINGS[key] || ENDINGS.normal
  let body
  if(key==='fake'){
    body = `
      <div class="ending">
        <div class="name">${E.name}</div><div class="grade">${E.grade}</div>
        <h3 style="margin:6px 0">${esc(E.title)}</h3>
      </div>
      <div class="panel" style="text-align:left;white-space:pre-line;margin-top:12px">${esc(E.body||'').replace(/\n/g,'<br>')}</div>`
  }else if(key==='bad'){
    body = `
      <div class="ending">
        <div class="name">${E.name}</div><div class="grade">${E.grade}</div>
        <h3 style="margin:6px 0">${esc(E.title)}</h3>
      </div>
      <article class="official-document">
        <div class="official-document-title">青汀镇公安通告</div>
        <p>2026年12月8日7时20分许，青汀镇派出所接到群众报警称，在青汀镇XX河下游河段水面发现疑似尸体，接警后，民警立即赶赴现场，会同120急救人员及消防救援力量开展处置，经现场确认该人员已无生命体征</p>
        <p>经初步核查，死者系周宁（女，17岁，青汀镇居民），公安机关已第一时间通知其家属到场，并对现场进行了封闭勘验，目前，青汀镇派出所已联合刑侦技术部门成立调查组，围绕死者生前活动轨迹、社会关系及事发水域周边监控开展全面调查</p>
        <p>针对未成年人非正常死亡警情，公安机关按照“慎断死因”原则，参照命案标准提级研判，现场勘查、尸表检验、视频追踪及走访调查等工作正在同步进行，在调查结论作出前，请广大居民不传播未经证实的信息，不扩散现场影像，避免对死者家属造成二次伤害</p>
        <p>后续调查进展及善后处置情况，公安机关将依法依规及时向社会通报</p>
        <div class="official-sign">青汀镇派出所<br>2026年12月10日</div>
        <hr>
        <div class="official-document-title">附：后续通报</div>
        <div class="official-document-title">青汀镇派出所警情续报</div>
        <p>现将周宁（女，17岁）在XX河水域死亡一事调查进展情况通报如下：</p>
        <p>经现场勘查、法医检验、视频查证及走访调查，周宁体表未发现致命机械性损伤，毒化检验未检出常见毒物成分，死亡特征符合溺水所致，综合其生前独自活动轨迹、沿途视频监控及社会关系排查，<strong><em>未发现其有与他人产生矛盾纠纷或被他人侵害的情形，排除刑事案件可能</em></strong></p>
        <p>调查过程中，公安机关已多次向家属通报进展，并协调属地镇街及教育部门做好心理疏导与善后帮扶工作，相关善后事宜正在有序推进，在此提醒广大民众，注意雷暴雨带来的土地松散问题，非常时期，减少出门次数，感谢广大群众对调查工作的理解与支持，恳请社会各界尊重逝者与家属隐私，不信谣、不传谣，共同维护清朗网络空间</p>
        <div class="official-sign">青汀镇派出所</div>
      </article>`
  }else{
    body = `
      <div class="ending">
        <div class="name">${E.name}</div><div class="grade">${E.grade}</div>
        <h3 style="margin:6px 0">${esc(E.title)}</h3>
        <p style="text-align:left;white-space:pre-line">${esc(E.body||'').replace(/\n/g,'<br>')}</p>
      </div>`
  }
  return `
  <div class="win"><div class="titlebar"><span>结局 · ${E.name}</span></div><div class="body">
    ${body}
    <div class="panel green small">
      <b>成绩信息</b><br>
      结局名：<b>${E.name}</b>　成就名：<b>${ACHIEVEMENTS[E.ach].name}</b><br>
      评级：<b>${E.grade}</b>　得分：<b>${score()}</b>　证据：${evidenceCount()}　已解：${solvedCount()}
    </div>
    <hr>
    <button class="btn" data-go="ending">再看一次</button>
    <button class="btn" data-go="title">返回首页</button>
    <button class="btn" data-go="achievements">查看成就</button>
    <button class="btn" onclick="resetGame()">重新开始</button>
  </div></div>`
}

function score(){
  const base = evidenceCount()*10 + solvedCount()*15 + (state.solved.lock?20:0)
  const choiceBonus =
    (state.choices.stance==='report'?10:0) +
    (state.choices.stance==='alone'?5:0) +
    (String(state.choices.expose)==='1'?10:0) +
    (state.choices.finalChoice==='truth'?15:0) +
    (state.solved.yeshi?5:0)
  return base + choiceBonus
}

/* ----- 生日彩蛋 ----- */
function screenBirthday(){
  markSolved('birthday'); addEvidence('birthday'); unlockAchievement('birthday');
  return `
  <div class="win"><div class="titlebar"><span>生日彩蛋 · Birthday</span></div><div class="body">
    <div class="thanks-yeshi birthday-page">
      <p>如果你能看到这里，一定是根据我的关键词找过来的吧</p>
      <p>整个网页都是饺子，只有这个以及另外一个彩蛋是醋</p>
      <p>请先不要吐槽质量，我并没有很多时间进行打磨，最后token也差不多用光</p>
      <p>想法都是突发的，过程都是艰辛的，如你们所见，这是给叶时，也是给我的生贺（还有析雨）</p>
      <p>因为小说不在身边，所以本来想做成互动或者视觉小说的计划泡汤，只好用Plan B</p>
      <p>至于为什么说外面内容有点过于无趣，一是没时间准备相应的文本，二是不想用什么xie教或者怪物的戏码来做剧情（外面都是饺子）;没充钱的AI无论画图还是视频都有点堪忧，而我本人对这些也不熟练，最终决定做个网页游戏</p>
      <hr>
      <h3>好，前言说完，接下来是感谢部分</h3>
      <p>本网页目前不考虑外传，只在mp和qq的群开放，你们会是最早看到这个网页的人，而能看到这篇文章的人，就都是我想感谢的对象…谢谢你们</p>
      <p>宽容，陪伴，关心，呵护，我都能接收到，在茫茫互联网能够在mp/qq相遇，想必也是有缘，正是如此，又让我倍感珍惜;我是不会很能独处的人，害怕回归小学到高中时期的孤独;你们可能觉得不怎么样，可是我把这种互动当作宝藏，你们会理解吗？</p>
      <p>所以我也很满意AI自动跑出来的关键词“雾里灯”，你们就是我的“雾里灯”</p>
      <p>之后，小说在身边之后，会尝试互动或者视觉小说的！</p>
      <p>祝我和叶时（还有析雨）生日快乐！</p>
      <hr>
      <h3>最后，让我以《苦儿流浪记》里的那不勒斯小调作为结尾</h3>
      <h4>《Fenesta vascia》</h4>
      <pre class="birthday-song">Fenesta vascia 'e padrona crudele
Quanta suspire mm'haje fatto jettare
Mm'arde stu core, comm'a na cannela
Bella, quanno te sento annommenare
Oje piglia la 'sperienza de la neve
La neve è fredda e se fa maniare
E tu comme si' tanta aspra e crudele?
Muorto mme vide e nun mme vuó' ajutare?
Vorría addeventare no picciuotto
Co na langella a ghire vennenn'acqua
Pe' mme ne jí da' chisti palazzuotte
Belli ffemmene meje a chi vó' acqua
Se vota na nennella da llá 'ncoppa
Chi è 'sto ninno ca va vennenn'acqua?
E io responno, co parole accorte
Só' lacreme d'ammore e non è acqua</pre>
      <h4>翻译</h4>
      <p>哦，虚情假意，冷酷负心的女人，</p>
      <p>多少次啊，我发出过绝望的叹息；</p>
      <p>为什么我那烧枯的心哪，</p>
      <p>象圣殿的蜡烛又燃起摇摆的火焰？</p>
      <p>哦，美貌无双的夫人，只因我耳边又</p>
      <p>响起您的名字，</p>
      <p>哦，如果您是白雪，</p>
      <p>白雪冰冷，犹能饮吞；</p>
      <p>您啊，一个狠心的女人，</p>
      <p>看着我死去也不会有半点怜悯</p>
      <p>我多么希望，</p>
      <p>希望是一个普通的男孩，</p>
      <p>提着水罐，远离王宫；</p>
      <p>去叫卖这水晶般发亮的清水，</p>
      <p>我大声呼喊：“高贵的夫人，谁要水？”</p>
      <p>如果我遇上的是一个普通的姑娘，</p>
      <p>她问：“卖水的孩子，你是谁？”</p>
      <p>那我就安静地回答：</p>
      <p>“这是爱情的眼泪！”</p>
    </div>
    <button class="btn" data-go="forum">回到贴吧</button>
  </div></div>`;
}

/* ----- 叶时隐藏 ----- */
function screenSecretYeshi(){
  markSolved('yeshi'); unlockAchievement('yeshi')
  return `
  <div class="win"><div class="titlebar"><span>隐藏档案 · 叶时 / YESHI</span></div><div class="body">
    <p>你输入了 <b>叶时</b> 或 <b>YESHI</b>，隐藏入口打开</p>
    <div class="entry"><div class="meta">小文章 · 署名：叶时</div>
      我做过旧时代质感的图，只想留一点旧照片的味道<br>
      如果你在这里，说明你愿意翻到最里面，谢谢你认真玩，—— 叶时
      <span class="thanks-yeshi">“感谢您的游玩，也感谢对我生日的助力”</span></div>
    <figure><img class="newspaper" src="assets/news_clipping_yeshi.svg" alt="青汀日报剪报：网络档案整理志愿者招募，联系署名叶时"></figure>

    <figure><img class="pic" src="assets/yeshi_1.jpg" alt="叶时提供的图片"><figcaption>所给图片 · 制作者 叶时</figcaption></figure>
    <div class="panel green small">🏆 已解锁成就：<b>找到叶时</b>，这个彩蛋对真结局没有直接关系（无论文本或图片）</div>
    <button class="btn" data-go="forum">回到贴吧</button>
  </div></div>`
}

/* ----- 成就 ----- */
function screenAchievements(){
  const ids = Object.keys(ACHIEVEMENTS)
  const items = ids.map(id=>{
    const a=ACHIEVEMENTS[id]; const got=state.achievements.includes(id)
    if(!got){ return `<span class="badge locked"><b>???</b><br><span class="small"></span></span>` }
    return `<span class="badge unlocked">🏆 ${esc(a.name)}<br><span class="small">${esc(a.desc)}</span></span>`
  }).join('')
  return `
  <div class="win"><div class="titlebar"><span>成就</span></div><div class="body">
    <p>已解锁 ${state.achievements.length} / ${ids.length}，每解锁一个结局，会弹出成绩信息</p>
    ${items}
    <hr><p class="small">已达成结局：${state.endings.length?state.endings.map(k=>(ENDINGS[k]||{}).name||k).join('、'):'尚无'}</p>
  </div></div>`
}

/* ---------------- 选择处理 ---------------- */
document.addEventListener('click', function(e){
  const b = e.target.closest('[data-choice]')
  if(!b) return
  const raw = b.getAttribute('data-choice')
  const idx = raw.indexOf(':')
  const k = idx<0 ? raw : raw.slice(0,idx)
  const v = idx<0 ? '' : raw.slice(idx+1)
  if(k==='stance'){ state.choices.stance=v; save(); go('time') }
  else if(k==='acceptFake'){ state.choices.acceptFake = (v==='1'); save()
    if(v==='1'){ finishEnding('fake'); } else { go('truth'); } }
  else if(k==='finalChoice'){ state.choices.finalChoice=v; save(); render() }
  else if(k==='expose'){
    if(!state.choices.finalChoice){ return }
    state.choices.expose=v; save()
    finishEnding(computeEnding())
  }
})

function finishEnding(key){
  state.choices.ending = key
  if(!state.endings.includes(key)) state.endings.push(key)
  save()
  const E=ENDINGS[key]||ENDINGS.normal
  unlockAchievement(E.ach)
  showPopup(
    '🏁 ' + esc(E.name),
    '结局名：<b>' + esc(E.name) + '</b><br>成就名：<b>' + esc(ACHIEVEMENTS[E.ach].name) + '</b><br>' +
    '评级：<b>' + E.grade + '</b>　得分：<b>' + score() + '</b>',
    '成绩信息'
  )
  go('ending')
}

/* ---------------- 事件绑定 ---------------- */
function bindScreen(s){
  const reset = document.getElementById('reset')
  if(reset) reset.addEventListener('click', function(e){ e.preventDefault(); if(confirm('清除进度，重新开始？')) resetGame(); })

  const search = document.getElementById('search')
  const doSearch = document.getElementById('doSearch')
  if(search && doSearch){
    const run = ()=>doSearchFn(search.value)
    doSearch.addEventListener('click', run)
    search.addEventListener('keydown', e=>{ if(e.key==='Enter') run(); })
  }

  const unfold = document.getElementById('unfold')
  if(unfold) unfold.addEventListener('click', ()=>{ const f=document.getElementById('folded'); if(f) f.style.display='inline'; })


  const csubmit=document.getElementById('csubmit')
  if(csubmit) csubmit.addEventListener('click', ()=>{
    const ans=document.getElementById('ans').value.trim().toUpperCase()
    const msg=document.getElementById('cmsg')
    if(ans==='MIST'){
      markSolved('caesar'); addEvidence('diary'); addEvidence('keyword'); unlockAchievement('caesar')
      msg.textContent='解开了，'; msg.className='small'; msg.style.color='#2f6b3f'
      const reward=document.getElementById('mistReward')
      if(reward) reward.innerHTML=`<div class="panel green" style="margin-top:8px"><b>雾口的回响</b><br>四个字母读对了，页面多开了一格：<br><button class="btn" data-go="lock">三位数字锁</button><button class="btn" data-go="hidden">隐藏档案</button></div>`
    } else { msg.textContent='还不对，'; msg.style.color='#a00000' }
  })

  const checkTime=document.getElementById('checkTime')
  if(checkTime) checkTime.addEventListener('click', timeCheck)
  const openTime=document.getElementById('openTime')
  if(openTime) openTime.addEventListener('click', timeCheck)

  const tick=()=>{ const c1=document.getElementById('clock'); const c2=document.getElementById('clock2'); const t=document.querySelector('.win7-clock'); if(c1)c1.textContent=nowStr(); if(c2)c2.textContent=nowStr(); if(t)t.textContent=nowStr(); }
  if(s==='time'||s==='home'){ setIntervalSafe(tick) }

  const qrsubmit=document.getElementById('qrsubmit')
  if(qrsubmit) qrsubmit.addEventListener('click', ()=>{
    const ans=norm(document.getElementById('qrans').value)
    const msg=document.getElementById('qrmsg')
    if(ans===norm(QR_KEY)||ans==='雾里灯'){
      markSolved('qr'); addEvidence('qr'); unlockAchievement('qr'); msg.textContent='二维之门打开了，'; msg.style.color='#2f6b3f'; render()
    } else { msg.textContent='字串不对，'; msg.style.color='#a00000' }
  })

  const npsubmit=document.getElementById('npsubmit')
  if(npsubmit) npsubmit.addEventListener('click', ()=>{
    const raw=document.getElementById('npans').value
    const msg=document.getElementById('npmsg')
    const hasToken=raw.includes(NP_TOKEN)
    const hasZW=/[\u200B\u200C\u200D\uFEFF]/.test(raw)
    if(hasToken){
      markSolved('notepad'); addEvidence('notepad'); unlockAchievement('notepad')
      msg.textContent='找到了看不见的字，' + (hasZW?'（含零宽字符）':'') + (raw.includes('雾里灯')?' 还发现了关键词雾里灯，':'')
      msg.style.color='#2f6b3f'; render()
    } else { msg.textContent='没找到隐藏 token，确认全选复制，包含空行，'; msg.style.color='#a00000' }
  })

  const locksubmit=document.getElementById('locksubmit')
  if(locksubmit) locksubmit.addEventListener('click', ()=>{
    const v=document.getElementById('lock').value.replace(/\D/g,'')
    const msg=document.getElementById('lockmsg')
    state.attempts.lock=(state.attempts.lock||0)+1; save()
    if(v==='432'){ markSolved('lock'); addEvidence('lock'); unlockAchievement('lock'); msg.textContent='锁开了，4 3 2，'; msg.style.color='#2f6b3f'; render() }
    else { msg.textContent='不对，再看看线索，'; msg.style.color='#a00000' }
  })
}

function timeCheck(){
  const now=new Date()
  const ok=now.getHours()===3 && now.getMinutes()===33
  if(ok){
    markSolved('time'); addEvidence('time'); addEvidence('meta'); unlockAchievement('time')
    render()
  }else{
    const msg=document.getElementById('timeMsg')
    if(msg){ msg.textContent='当前检测：' + nowStr() + ' · 还不是 03:33'; msg.style.color='#a00000' }
  }
}

let _interval=null
function setIntervalSafe(fn){ if(_interval) clearInterval(_interval); _interval=setInterval(fn,1000); fn() }

/* ---------------- 搜索 ---------------- */
function doSearchFn(q){
  const k=norm(q)
  if(k==='') return
  if(k==='生日'||k==='birthday'){ go('birthday'); return }
  if(k==='叶时'||k==='yeshi'){ go('secret'); return }
  if(k==='雾里灯'||k.includes('雾里灯')){ go('hidden'); return }
  if(k==='mist'){ go('caesar'); return }
  if(k===norm(QR_KEY)){ markSolved('qr'); addEvidence('qr'); unlockAchievement('qr'); go('qr'); return }
  const map={
    '宁宁':'thread','周宁':'thread','家庭':'family','pua':'family','霸凌':'school','学校':'school','网络':'cyber','贴吧':'forum','社会':'social','排名':'social','云璟科技':'social','时间':'time','03:33':'time','3:33':'time','二维码':'qr','记事本':'notepad','日记':'diary','系统':'meta','锁':'lock'
  }
  for(const key in map){ if(k.includes(key.toLowerCase())||k===key.toLowerCase()){ go(map[key]); return; } }
  const hit = BBS_POSTS.find(p=>norm([p.title,p.body,p.author,p.tag,p.search].join(' ')).includes(k))
  if(hit){
    if(hit.inert){ state.screen='forum'; save(); render(); showPopup('搜索','找到了，但这帖不能点开','系统'); return }
    if(hit.go){ go(hit.go); return }
    go('forum'); return
  }
  showPopup('搜索','没有直接命中，试试从日记或帖子里提取词','系统')
}

/* ---------------- 启动 ---------------- */
render()
