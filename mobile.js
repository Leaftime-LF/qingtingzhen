/* ============================================================
   手机端互动 · 长按 / 摇一摇 / 游戏内来电 / 震动
   只在窄屏或粗指针设备启用，功能均可关闭或跳过
   ============================================================ */
(function(){
  'use strict'

  const CALL_KEY = 'qingting_fakecall_seen'
  const CALL_DELAY = 8000

  let callTimer = null
  let callEl = null
  let callMissTimer = null
  let callEndTimer = null
  let callMode = 'ringing'
  let callShown = false

  let lastTapVibe = 0
  let motionEnabled = false
  let motionFallback = false
  let motionListening = false
  let lastShake = 0

  let pressTimer = null
  let pressStart = null
  let pressTarget = null
  let suppressClick = false

  function narrow(){
    try{
      if(window.matchMedia && window.matchMedia('(pointer:coarse)').matches) return true
    }catch(e){}
    return window.innerWidth <= 600
  }
  function getStateSafe(){
    try{ return window.getState ? window.getState() : null }catch(e){ return null }
  }
  function hapticsOn(){
    const s = getStateSafe()
    return !s || s.haptics !== false
  }
  function saveNow(){
    try{ if(typeof save === 'function') save() }catch(e){}
  }
  function pad(n){ return (n < 10 ? '0' : '') + n }
  function clockNow(){
    const d = new Date()
    return pad(d.getHours()) + ':' + pad(d.getMinutes())
  }
  function reduceMotion(){
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }

  function vibrate(kind){
    if(!narrow() || !hapticsOn() || !navigator.vibrate) return
    try{
      if(navigator.userActivation && navigator.userActivation.hasBeenActive === false) return
    }catch(e){}
    try{
      if(kind === 'ring'){ navigator.vibrate([420, 180, 420, 180, 420]); return }
      if(kind === 'double'){ navigator.vibrate([26, 55, 26]); return }
      if(kind === 'long'){ navigator.vibrate([18, 40, 18]); return }
      const now = Date.now()
      if(now - lastTapVibe < 260) return
      lastTapVibe = now
      navigator.vibrate(14)
    }catch(e){}
  }

  /* ---------------- 震动开关 ---------------- */
  function updateHapticToggle(){
    const b = document.getElementById('hapticToggle')
    if(!b) return
    const on = hapticsOn()
    b.textContent = '震动反馈 · ' + (on ? '开' : '关')
    b.setAttribute('aria-pressed', on ? 'true' : 'false')
  }

  document.addEventListener('click', function(e){
    const b = e.target.closest('#hapticToggle')
    if(!b) return
    e.preventDefault()
    const s = getStateSafe()
    if(!s) return
    s.haptics = s.haptics === false
    saveNow()
    updateHapticToggle()
    if(s.haptics) vibrate('tap')
  }, true)

  /* ---------------- 游戏内来电 ---------------- */
  function callSeen(){
    if(callShown) return true
    try{ return sessionStorage.getItem(CALL_KEY) === '1' }catch(e){ return false }
  }
  function markCallSeen(){
    callShown = true
    try{ sessionStorage.setItem(CALL_KEY, '1') }catch(e){}
  }
  function stopCallTimer(){
    clearTimeout(callTimer)
    callTimer = null
  }
  function startCallTimer(screen){
    stopCallTimer()
    if(callSeen()) return
    callTimer = setTimeout(function(){
      callTimer = null
      const s = getStateSafe()
      if(!narrow() || !s || s.screen !== screen) return
      if(document.getElementById('fakeCall')) return
      if(document.getElementById('dialup') || document.querySelector('.screen-loading')) return
      showFakeCall()
    }, CALL_DELAY)
  }

  function showFakeCall(){
    if(callEl || callSeen()) return
    markCallSeen()
    callMode = 'ringing'
    callEl = document.createElement('div')
    callEl.id = 'fakeCall'
    callEl.className = 'fake-call'
    callEl.tabIndex = -1
    callEl.setAttribute('role', 'dialog')
    callEl.setAttribute('aria-modal', 'true')
    callEl.setAttribute('aria-label', '游戏内来电')
    callEl.innerHTML =
      '<div class="call-top"><span>' + clockNow() + '</span><span>游戏内来电 · 不会拨出</span></div>' +
      '<div class="call-mid">' +
        '<div class="call-avatar" aria-hidden="true">📞</div>' +
        '<div class="call-status" id="callStatus">来电</div>' +
        '<div class="call-name">未知号码</div>' +
        '<div class="call-sub" id="callSub">青汀镇 · 归属地未知</div>' +
        '<div class="call-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
      '</div>' +
      '<div class="call-actions">' +
        '<button type="button" class="call-btn decline" data-call="decline"><span class="call-ico">✕</span><span>拒接</span></button>' +
        '<button type="button" class="call-btn accept" data-call="accept"><span class="call-ico">✓</span><span>接听</span></button>' +
      '</div>' +
      '<div class="call-hint">轻触接听或拒接</div>'
    document.body.appendChild(callEl)

    const s = getStateSafe()
    if(s){ s.watched = (s.watched || 0) + 1; saveNow() }
    vibrate('ring')
    if(window.SFX && window.SFX.ring) window.SFX.ring()

    callEl.querySelector('[data-call="decline"]').addEventListener('click', declineOrHangup)
    callEl.querySelector('[data-call="accept"]').addEventListener('click', acceptCall)
    callEl.addEventListener('keydown', function(e){
      if(e.key === 'Escape'){ e.preventDefault(); declineOrHangup() }
    })
    try{ callEl.focus() }catch(e){}
    callMissTimer = setTimeout(function(){
      if(callMode === 'ringing') missCall()
    }, 14000)
  }

  function acceptCall(){
    if(!callEl || callMode !== 'ringing') return
    callMode = 'active'
    clearTimeout(callMissTimer)
    const status = document.getElementById('callStatus')
    const sub = document.getElementById('callSub')
    if(status) status.textContent = '通话中'
    if(sub) sub.textContent = '听筒里只有雨声'
    callEl.classList.add('is-active')
    const decline = callEl.querySelector('[data-call="decline"]')
    const accept = callEl.querySelector('[data-call="accept"]')
    if(decline){ const label = decline.querySelector('span:last-child'); if(label) label.textContent = '挂断' }
    if(accept) accept.style.display = 'none'
    vibrate('tap')
    callEndTimer = setTimeout(function(){
      endCall('通话结束', '时长 00:06 · 没有声音')
    }, 3600)
  }

  function declineOrHangup(){
    if(callMode === 'active'){
      endCall('通话结束', '时长 00:03 · 你挂断了')
    }else{
      endCall('未接来电', '1 个未接来电 · 未知号码')
    }
  }
  function missCall(){
    endCall('未接来电', '1 个未接来电 · 未知号码')
  }
  function endCall(title, body){
    clearTimeout(callMissTimer)
    clearTimeout(callEndTimer)
    try{
      if(navigator.vibrate && !(navigator.userActivation && navigator.userActivation.hasBeenActive === false)) navigator.vibrate(0)
    }catch(e){}
    if(callEl && callEl.parentNode) callEl.parentNode.removeChild(callEl)
    callEl = null
    callMode = 'ringing'
    if(window.showPopup) window.showPopup(title, body, '手机')
  }

  /* ---------------- 长按 ---------------- */
  function clearPress(){
    clearTimeout(pressTimer)
    pressTimer = null
    if(pressTarget) pressTarget.classList.remove('is-pressing')
    pressTarget = null
    pressStart = null
  }
  document.addEventListener('pointerdown', function(e){
    if(!narrow()) return
    const target = e.target.closest('[data-longpress]')
    if(!target) return
    clearPress()
    pressTarget = target
    pressStart = { x: e.clientX, y: e.clientY }
    target.classList.add('is-pressing')
    pressTimer = setTimeout(function(){
      const pressed = pressTarget
      if(!pressed) return
      suppressClick = true
      setTimeout(function(){ suppressClick = false }, 700)
      vibrate('long')
      if(pressed.getAttribute('data-longpress') === 'ghost'){
        if(window.showPopup) window.showPopup('删除全家福.jpg', '长按删除 · 失败<br>文件正在被另一程序使用', '系统')
      }
      clearPress()
    }, 650)
  }, { passive: true })
  document.addEventListener('pointermove', function(e){
    if(!pressTarget || !pressStart) return
    if(Math.abs(e.clientX - pressStart.x) > 10 || Math.abs(e.clientY - pressStart.y) > 10) clearPress()
  }, { passive: true })
  document.addEventListener('pointerup', clearPress, { passive: true })
  document.addEventListener('pointercancel', clearPress, { passive: true })
  document.addEventListener('contextmenu', function(e){
    if(!narrow()) return
    if(e.target.closest('[data-longpress]')){
      e.preventDefault()
      e.stopPropagation()
    }
  }, true)
  document.addEventListener('click', function(e){
    if(suppressClick && e.target.closest('[data-longpress]')){
      e.preventDefault()
      e.stopPropagation()
      suppressClick = false
    }
  }, true)

  /* ---------------- 摇一摇 ---------------- */
  function setupMotionPanel(){
    const note = document.getElementById('motionNote')
    const btn = document.getElementById('motionBtn')
    if(!note || !btn) return
    if(motionEnabled){
      note.textContent = '晃动手机，或轻触按钮，系统会记下这次晃动'
      btn.textContent = '轻触代替摇一摇'
      btn.disabled = false
      attachMotion()
      return
    }
    if(motionFallback){
      note.textContent = '没有拿到晃动权限，可以轻触代替'
      btn.textContent = '轻触代替摇一摇'
      btn.disabled = false
      return
    }
    if(!('DeviceMotionEvent' in window)){
      note.textContent = '这台设备没有晃动感应，可以轻触代替'
      btn.textContent = '轻触代替摇一摇'
      btn.disabled = false
      return
    }
    if(typeof window.DeviceMotionEvent.requestPermission === 'function'){
      note.textContent = '这台设备需要你允许，才能读取晃动'
      btn.textContent = '允许晃动感应'
    }else{
      note.textContent = '这台设备可以读取晃动，是否开启由你决定'
      btn.textContent = '开启晃动感应'
    }
    btn.disabled = false
  }

  function onMotion(e){
    if(!narrow()) return
    const a = e.accelerationIncludingGravity || e.acceleration
    if(!a) return
    const x = a.x || 0, y = a.y || 0, z = a.z || 0
    const mag = Math.sqrt(x * x + y * y + z * z)
    const threshold = e.accelerationIncludingGravity ? 26 : 16
    if(mag < threshold) return
    triggerShake(false)
  }
  function attachMotion(){
    if(motionListening) return
    window.addEventListener('devicemotion', onMotion, { passive: true })
    motionListening = true
  }
  function stopMotion(){
    if(!motionListening) return
    window.removeEventListener('devicemotion', onMotion)
    motionListening = false
  }
  function onMotionButton(){
    if(!narrow()) return
    if(motionEnabled || motionFallback || !('DeviceMotionEvent' in window)){
      triggerShake(true)
      return
    }
    const req = window.DeviceMotionEvent && window.DeviceMotionEvent.requestPermission
    if(typeof req === 'function'){
      req.call(window.DeviceMotionEvent).then(function(res){
        if(res === 'granted'){
          motionEnabled = true
          setupMotionPanel()
          vibrate('tap')
        }else{
          motionFallback = true
          setupMotionPanel()
        }
      }).catch(function(){
        motionFallback = true
        setupMotionPanel()
      })
    }else{
      motionEnabled = true
      setupMotionPanel()
      vibrate('tap')
    }
  }
  document.addEventListener('click', function(e){
    if(!e.target.closest('#motionBtn')) return
    e.preventDefault()
    onMotionButton()
  }, true)

  function triggerShake(manual){
    const s = getStateSafe()
    if(!narrow() || !s || s.screen !== 'meta') return
    const now = Date.now()
    if(now - lastShake < 1500) return
    lastShake = now
    s.watched = (s.watched || 0) + 1
    saveNow()
    const count = document.getElementById('watchCount')
    if(count) count.textContent = String(s.watched)
    vibrate('double')
    if(!reduceMotion()){
      document.body.classList.add('shake-hit')
      setTimeout(function(){ document.body.classList.remove('shake-hit') }, 420)
    }
    if(window.showPopup){
      window.showPopup('📱 晃动已记录', '系统记下了这次晃动，第 ' + s.watched + ' 次<br>别摇了，我在看着', '系统')
    }
  }

  /* ---------------- 入口 ---------------- */
  function enter(screen){
    if(!narrow()){
      stopCallTimer()
      stopMotion()
      return
    }
    if(screen === 'thread' || screen === 'diary') startCallTimer(screen)
    else stopCallTimer()
    if(screen === 'meta') setupMotionPanel()
    else stopMotion()
    updateHapticToggle()
  }

  function ready(){
    const s = getStateSafe()
    if(s) enter(s.screen)
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', ready)
  }else{
    ready()
  }

  window.MobileFX = {
    enter: enter,
    vibrate: vibrate,
    showCall: showFakeCall
  }
})()
