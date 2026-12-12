/* ============================================================
   声音层 · 全部由 WebAudio 实时合成, 不依赖音频文件, 可离线
   只做贴合场景的声音: 房间底噪 / 雨 / 钟摆滴答 / 点击 / 打字 / 提示音
   ============================================================ */
(function(){
  'use strict'

  const KEY = 'qingting_audio_muted'
  const AC = window.AudioContext || window.webkitAudioContext
  let ctx = null
  let master = null
  let noise = null
  let roomGain = null
  let rainGain = null
  let scene = ''
  let muted = false
  let booted = false
  let tickTimer = null
  let lastType = 0
  let lastName = 'title'
  let lastEnding = null

  try { muted = localStorage.getItem(KEY) === '1' } catch(e){}

  function ensureContext(){
    if(!AC) return null
    if(ctx) return ctx
    try{
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = muted ? 0 : 0.45
      master.connect(ctx.destination)
      noise = buildNoise(3)
      buildBed()
      scene = ''
      applyScene(lastName, lastEnding)
    }catch(e){ ctx = null }
    return ctx
  }

  function buildNoise(seconds){
    const len = Math.max(1, Math.floor(ctx.sampleRate * seconds))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    let brown = 0
    for(let i=0;i<len;i++){
      const white = Math.random() * 2 - 1
      brown = (brown + 0.02 * white) / 1.02
      data[i] = white * 0.5 + brown * 1.8
    }
    return buf
  }

  function loopSource(){
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    return src
  }

  function buildBed(){
    // 房间底噪
    const room = loopSource()
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 260
    lp.Q.value = 0.4
    roomGain = ctx.createGain()
    roomGain.gain.value = 0
    room.connect(lp).connect(roomGain).connect(master)
    room.start()

    // 极轻的空气声, 让底噪不闷
    const air = loopSource()
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1100
    bp.Q.value = 0.3
    const airGain = ctx.createGain()
    airGain.gain.value = 0.005
    air.connect(bp).connect(airGain).connect(master)
    air.start()

    // 雨
    const rain = loopSource()
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 450
    const rlp = ctx.createBiquadFilter()
    rlp.type = 'lowpass'
    rlp.frequency.value = 3400
    rainGain = ctx.createGain()
    rainGain.gain.value = 0
    rain.connect(hp).connect(rlp).connect(rainGain).connect(master)
    rain.start()
  }

  function applyScene(name, endingKey){
    const wantRain = name === 'ending' && (endingKey === 'normal' || endingKey === 'bad')
    const wantTick = name === 'time'
    const key = (wantRain ? 'rain' : 'room') + (wantTick ? '+tick' : '')
    if(key === scene) return
    scene = key
    stopTick()
    if(ctx){
      const t = ctx.currentTime
      roomGain.gain.setTargetAtTime(wantRain ? 0.016 : 0.038, t, 0.7)
      rainGain.gain.setTargetAtTime(wantRain ? 0.07 : 0, t, 0.8)
    }
    if(wantTick) startTick()
  }

  function setScene(name, endingKey){
    lastName = name || 'title'
    lastEnding = endingKey || null
    if(!ctx) return
    applyScene(lastName, lastEnding)
  }

  /* ---------- 一次性音效 ---------- */
  function click(){
    if(!ctx || muted) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1500
    bp.Q.value = 0.8
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055)
    src.connect(bp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.06)
  }

  function type(){
    if(!ctx || muted) return
    const t = ctx.currentTime
    if(t - lastType < 0.03) return
    lastType = t
    const src = ctx.createBufferSource()
    src.buffer = noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 2600 + Math.random() * 600
    bp.Q.value = 1.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.035, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03)
    src.connect(bp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.04)
  }

  function tick(){
    if(!ctx || muted) return
    const t = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 2400
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.025, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045)
    src.connect(hp).connect(g).connect(master)
    src.start(t)
    src.stop(t + 0.05)
  }

  function startTick(){
    if(!ctx) return
    stopTick()
    tick()
    tickTimer = setInterval(tick, 1000)
  }

  function stopTick(){
    if(tickTimer){ clearInterval(tickTimer); tickTimer = null }
  }

  function chime(){
    if(!ctx || muted) return
    const t = ctx.currentTime
    const notes = [880, 1318.5]
    notes.forEach(function(freq, i){
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = freq
      const g = ctx.createGain()
      const at = t + i * 0.09
      g.gain.setValueAtTime(0.0001, at)
      g.gain.linearRampToValueAtTime(0.045, at + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42)
      o.connect(g).connect(master)
      o.start(at)
      o.stop(at + 0.5)
    })
  }

  function tone(freq, at, dur, level, shape){
    const o = ctx.createOscillator()
    o.type = shape || 'sine'
    o.frequency.value = freq
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(level, at + 0.012)
    g.gain.setValueAtTime(level, at + dur - 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    o.connect(g).connect(master)
    o.start(at)
    o.stop(at + dur + 0.03)
  }

  function noiseBurst(at, dur, level, freq, q){
    const src = ctx.createBufferSource()
    src.buffer = noise
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = freq
    bp.Q.value = q || 0.8
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(level, at + 0.01)
    g.gain.setValueAtTime(level, at + dur - 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    src.connect(bp).connect(g).connect(master)
    src.start(at)
    src.stop(at + dur + 0.03)
  }

  function dialup(){
    if(!ctx || muted) return
    const t = ctx.currentTime
    tone(350, t, 0.28, 0.025)
    tone(440, t, 0.28, 0.025)
    const dtmf = [[697,1209],[770,1477],[697,1477],[941,1336],[941,1336]]
    dtmf.forEach(function(f, i){
      const at = t + 0.32 + i * 0.09
      tone(f[0], at, 0.07, 0.016)
      tone(f[1], at, 0.07, 0.016)
    })
    noiseBurst(t + 0.85, 0.16, 0.02, 1200, 0.7)
    tone(2100, t + 1.0, 0.1, 0.014, 'triangle')
    tone(1500, t + 1.12, 0.1, 0.014, 'triangle')
    noiseBurst(t + 1.24, 0.38, 0.017, 900, 0.5)
    tone(1000, t + 1.28, 0.05, 0.012, 'triangle')
    tone(1800, t + 1.42, 0.05, 0.012, 'triangle')
  }

  function ring(){
    if(!ctx || muted) return
    const t = ctx.currentTime
    ;[0, 0.62].forEach(function(offset){
      const at = t + offset
      tone(440, at, 0.34, 0.028)
      tone(480, at, 0.34, 0.022)
    })
  }

  /* ---------- 首次交互解锁 ---------- */
  function unlock(){
    const c = ensureContext()
    if(!c) return
    if(c.state === 'suspended'){ try{ c.resume() }catch(e){} }
    if(!booted){
      booted = true
      scene = ''
      applyScene(lastName, lastEnding)
    }
  }
  ;['pointerdown','keydown','touchstart'].forEach(function(ev){
    window.addEventListener(ev, unlock, {capture:true, passive:true})
  })

  /* ---------- 交互挂钩 ---------- */
  document.addEventListener('click', function(e){
    const el = e.target.closest('button, .btn, a, .close, [data-go], [data-page]')
    if(el) click()
  }, true)

  document.addEventListener('input', function(e){
    const t = e.target
    if(t && t.tagName === 'TEXTAREA') type()
  }, true)

  /* ---------- 开关 ---------- */
  function mountToggle(){
    if(document.getElementById('soundToggle')) return
    const b = document.createElement('button')
    b.id = 'soundToggle'
    b.type = 'button'
    b.className = 'sound-toggle'
    b.title = '声音开关'
    b.setAttribute('aria-label', '声音开关')
    b.setAttribute('aria-pressed', muted ? 'false' : 'true')
    b.textContent = muted ? '🔇' : '🔊'
    if(muted) b.classList.add('is-muted')
    b.addEventListener('click', function(){
      const c = ensureContext()
      if(c && c.state === 'suspended'){ try{ c.resume() }catch(e){} }
      muted = !muted
      try { localStorage.setItem(KEY, muted ? '1' : '0') } catch(e){}
      if(master && ctx){
        master.gain.setTargetAtTime(muted ? 0 : 0.45, ctx.currentTime, 0.1)
      }
      b.textContent = muted ? '🔇' : '🔊'
      b.classList.toggle('is-muted', muted)
      b.setAttribute('aria-pressed', muted ? 'false' : 'true')
    })
    document.body.appendChild(b)
  }
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', mountToggle)
  }else{
    mountToggle()
  }

  window.SFX = {
    setScene: setScene,
    click: click,
    type: type,
    chime: chime,
    dialup: dialup,
    ring: ring,
    get muted(){ return muted }
  }
})()
