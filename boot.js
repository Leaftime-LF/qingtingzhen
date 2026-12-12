/* ============================================================
   开机动画 · 桌面待机
   只在每个标签页会话第一次打开时出现, 可随时跳过
   ============================================================ */
(function(){
  'use strict'

  const boot = document.getElementById('boot')
  const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  let done = false
  let phaseTimer = null
  let endTimer = null

  let idleTimer = null
  let saver = null
  let lastBump = 0

  function bump(){
    const now = Date.now()
    if(saver) hideSaver()
    if(now - lastBump < 1000) return
    lastBump = now
    clearTimeout(idleTimer)
    idleTimer = setTimeout(showSaver, 300000)
  }

  function showSaver(){
    if(saver || document.hidden || document.getElementById('dialup')){ bump(); return }
    saver = document.createElement('div')
    saver.id = 'screensaver'
    saver.setAttribute('aria-hidden', 'true')
    saver.innerHTML = '<div class="saver-text">青汀镇 · 时光回廊</div>' +
      '<div class="saver-hint">移动鼠标或轻触屏幕继续</div>'
    document.body.appendChild(saver)
  }

  function hideSaver(){
    if(saver && saver.parentNode) saver.parentNode.removeChild(saver)
    saver = null
  }

  function finishBoot(){
    if(done) return
    done = true
    clearTimeout(phaseTimer)
    clearTimeout(endTimer)
    try { sessionStorage.setItem('qingting_booted', '1') } catch(e){}
    if(boot){
      boot.classList.add('out')
      setTimeout(function(){
        if(boot.parentNode) boot.parentNode.removeChild(boot)
      }, reduce ? 0 : 420)
    }
    bump()
  }

  if(!boot){
    bump()
  }else{
    let seen = false
    try { seen = sessionStorage.getItem('qingting_booted') === '1' } catch(e){}
    if(seen){
      if(boot.parentNode) boot.parentNode.removeChild(boot)
      bump()
    }else{
      try { sessionStorage.setItem('qingting_booted', '1') } catch(e){}
      if(reduce){
        boot.classList.add('phase-w7')
        endTimer = setTimeout(finishBoot, 900)
      }else{
        phaseTimer = setTimeout(function(){ boot.classList.add('phase-w7') }, 1300)
        endTimer = setTimeout(finishBoot, 2800)
      }
      window.addEventListener('keydown', finishBoot, {capture:true})
      window.addEventListener('pointerdown', finishBoot, {capture:true})
      window.addEventListener('touchstart', finishBoot, {capture:true, passive:true})
    }
  }

  ;['pointerdown','keydown','mousemove','touchstart','wheel'].forEach(function(ev){
    window.addEventListener(ev, bump, {passive:true})
  })

  document.addEventListener('visibilitychange', function(){
    if(document.hidden){
      clearTimeout(idleTimer)
      hideSaver()
    }else{
      bump()
    }
  })
})()
