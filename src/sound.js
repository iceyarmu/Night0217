// Build the audio graph lazily, on the first gesture.
const BASE_URL = (import.meta.env && import.meta.env.BASE_URL) || '/'

let context
let limiter
let master
let cutGate
let ambienceBus
let room
let reverbNode
let hallReverb
let suspense
let noise
let muted = false
let intensity = 0
let foot = 1
let setting = 'rain'
let rainBus
let rainFilter
let poolBus
let diveBus
let hallEcho
let surfaceFilter
let muffleHum
let muffled = false
let showerBus
let showerActive = false
let dripTimer = null
let dripActive = false
let cutRestoreTimer = null
let pianoTimer = null
let pianoBus = null
let pianoActive = false
let activeOneShotNodes = []

// Voice playback pipeline
let speech
let speechSource
let voiceFilterNode
let voiceDryGain
let voiceWetGain
let voiceMaster
let voiceStaticNode
let voiceStaticGain
let speaking = false
let currentVoiceId = null
let currentVoiceFilter = 'normal'
let currentVoiceListeners = []

// BGM / Ending Theme playback pipeline (auto-ducks under voice, honors hardCut & muffle)
let musicEl
let musicSource
let musicVolGain
let musicDuckGain
let musicStopTimer = null
let currentMusicId = null
let currentMusicTitle = ''
let musicTargetVol = 0.36
let musicListeners = []
let mediaPrimed = false
let pendingMusicResume = false

const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'

function gain(level, output) {
  const node = context.createGain()
  node.gain.value = level
  node.connect(output)
  return node
}

function buffer(seconds, channels, fill, rate = context.sampleRate) {
  const data = context.createBuffer(channels, Math.ceil(seconds * rate), rate)
  for (let channel = 0; channel < channels; channel++) fill(data.getChannelData(channel))
  return data
}

function oscillator(hz, output, type = 'sine') {
  const source = context.createOscillator()
  source.type = type
  source.frequency.value = hz
  source.connect(output)
  return source
}

function centeredNoise() {
  return Math.random() * 2 - 1
}

function rainAmbience() {
  rainBus = gain(0, ambienceBus)
  rainFilter = context.createBiquadFilter()
  rainFilter.type = 'lowpass'
  rainFilter.frequency.value = 6200
  rainFilter.Q.value = 0.7
  rainFilter.connect(rainBus)

  // Three densities of rain: distant wash, window glass impacts, and subtle wind-frame rumble.
  const rate = 16000
  const rain = context.createBufferSource()
  rain.buffer = buffer(
    9.47,
    2,
    (samples) => {
      let near = 0
      let far = 0
      let low = 0
      for (let i = 0; i < samples.length; i++) {
        const value = centeredNoise()
        near += (value - near) * 0.68
        far += (value - far) * 0.15
        low += (value - low) * 0.032
        samples[i] = (near - far) * 0.019 + (far - low) * 0.048 + low * 0.022
      }
      for (let drop = 0; drop < 1380; drop++) {
        const start = Math.floor(Math.random() * samples.length)
        const frequency = ((620 + Math.random() * 2400) * 2 * Math.PI) / rate
        const size = Math.random() ** 4 * 0.095
        const length = Math.floor(rate * (0.008 + Math.random() * 0.038))
        for (let i = 0; i < length; i++) {
          const t = i / length
          const decay = (1 - t) * (1 - t)
          samples[(start + i) % samples.length] +=
            size *
            decay *
            decay *
            (1 - t) *
            (Math.sin(i * frequency * (1 + t * 0.14)) + centeredNoise() * 0.25)
        }
      }
    },
    rate,
  )
  const gust = gain(0.88, rainFilter)
  oscillator(0.074, gain(0.14, gust.gain)).start()
  rain.loop = true
  rain.connect(gust)
  rain.start()

  scheduleStorm()
}

function setRainTone(tone = 'warm') {
  if (!context || !rainFilter || !rainBus) return
  const now = context.currentTime
  if (tone === 'warm') {
    rainFilter.frequency.setTargetAtTime(3400, now, 0.45)
    rainBus.gain.setTargetAtTime(setting === 'rain' ? 0.85 : 0, now, 0.45)
  } else if (tone === 'cold') {
    rainFilter.frequency.setTargetAtTime(6800, now, 0.45)
    rainBus.gain.setTargetAtTime(setting === 'rain' ? 1.05 : 0, now, 0.45)
  } else if (tone === 'storm') {
    rainFilter.frequency.setTargetAtTime(9200, now, 0.35)
    rainBus.gain.setTargetAtTime(setting === 'rain' ? 1.25 : 0, now, 0.35)
  } else if (tone === 'dawn') {
    rainFilter.frequency.setTargetAtTime(1900, now, 0.8)
    rainBus.gain.setTargetAtTime(setting === 'rain' ? 0.28 : 0, now, 0.8)
  }
}

function scheduleStorm() {
  setTimeout(
    () => {
      if (!context || context.state === 'closed') return
      const isEndingTheme = currentMusicId === 'n1_ending_theme'
      if (setting === 'rain' && !muted && !pianoActive && !isEndingTheme && context.state === 'running') {
        play('thunder')
      }
      scheduleStorm()
    },
    22000 + Math.random() * 36000,
  )
}

function ensureShowerBus() {
  if (showerBus || !context) return
  showerBus = gain(0, ambienceBus)
  const src = context.createBufferSource()
  src.buffer = noise
  src.loop = true
  const bp = context.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.value = 1650
  bp.Q.value = 0.55
  const lp = context.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 3400
  const pan = context.createStereoPanner()
  pan.pan.value = -0.32
  src.connect(bp).connect(lp).connect(pan).connect(showerBus)
  src.start()
}

function setShower(on) {
  showerActive = Boolean(on)
  if (!context) return
  if (showerActive) ensureShowerBus()
  if (!showerBus) return
  const now = context.currentTime
  showerBus.gain.setTargetAtTime(showerActive ? 0.14 : 0, now, showerActive ? 0.35 : 0.45)
}

function scheduleNextDrip() {
  clearTimeout(dripTimer)
  if (!dripActive) return
  dripTimer = setTimeout(
    () => {
      if (!dripActive) return
      if (context && !muted && context.state === 'running' && setting === 'rain') {
        play('drip')
      }
      scheduleNextDrip()
    },
    2400 + Math.random() * 2400,
  )
}

function setDrip(on) {
  const next = Boolean(on)
  if (next === dripActive) return
  dripActive = next
  clearTimeout(dripTimer)
  if (dripActive) scheduleNextDrip()
}

function waterAmbience() {
  poolBus = gain(0, ambienceBus)
  diveBus = gain(0, ambienceBus)

  const hall = context.createConvolver()
  hall.buffer = buffer(2.6, 2, (samples) => {
    const decay = Math.exp(-7 / samples.length)
    let amplitude = 1
    for (let i = Math.floor(0.06 * context.sampleRate); i < samples.length; i++) {
      samples[i] = centeredNoise() * amplitude
      amplitude *= decay
    }
  })
  room.connect(hall)
  hallEcho = gain(0, master)
  hall.connect(hallEcho)

  const rate = 12000
  const ripples = context.createBufferSource()
  ripples.buffer = buffer(
    12.73,
    2,
    (samples) => {
      let current = 0
      let rumble = 0
      for (let i = 0; i < samples.length; i++) {
        current += (centeredNoise() - current) * 0.15
        rumble += (current - rumble) * 0.042
        samples[i] = 0.032 * current + 0.062 * rumble
      }
      for (let i = 0; i < 440; i++) {
        const start = Math.floor(Math.random() * samples.length)
        const size = Math.random()
        const length = Math.floor(rate * (0.045 + 0.11 * size))
        const pitch = (2 * Math.PI * (1250 - size * 1050)) / rate
        const level = 0.009 + Math.random() * 0.033
        for (let j = 0; j < length; j++) {
          const t = j / length
          const phase = pitch * j * (1 + t * 0.43)
          samples[(start + j) % samples.length] += level * (1 - t) ** 2 * Math.sin(phase)
        }
      }
    },
    rate,
  )
  ripples.loop = true
  const lapping = gain(0.81, poolBus)
  oscillator(0.21, gain(0.19, lapping.gain)).start()
  ripples.connect(lapping)
  oscillator(100, gain(0.005, poolBus)).start()

  const deep = context.createBiquadFilter()
  deep.frequency.value = 190
  deep.Q.value = 3
  oscillator(0.17, gain(80, deep.frequency)).start()
  ripples.connect(deep).connect(gain(1.75, diveBus))
  oscillator(64, gain(0.015, diveBus)).start()
  oscillator(64.32, gain(0.009, diveBus)).start()
  ripples.start()
}

function environment(name) {
  if (name === setting || !['rain', 'pool', 'dive'].includes(name)) return
  setting = name
  if (context) mixEnvironment(name)
}

function updateSurfaceCutoff() {
  if (!context || !surfaceFilter) return
  const now = context.currentTime
  const submerged = setting === 'dive'
  if (muffled) {
    surfaceFilter.frequency.setTargetAtTime(380, now, 0.06)
    surfaceFilter.Q.setTargetAtTime(1.4, now, 0.06)
  } else if (submerged) {
    surfaceFilter.frequency.setTargetAtTime(690, now, 0.045)
    surfaceFilter.Q.setTargetAtTime(-3, now, 0.06)
  } else {
    surfaceFilter.frequency.setTargetAtTime(20000, now, 0.18)
    surfaceFilter.Q.setTargetAtTime(0.7, now, 0.12)
  }
}

function mixEnvironment(name) {
  if (name === 'rain' && !rainBus) rainAmbience()
  if (name !== 'rain' && !poolBus) waterAmbience()
  const now = context.currentTime
  const submerged = name === 'dive'
  rainBus?.gain.setTargetAtTime(name === 'rain' ? 1 : 0, now, 0.12)
  poolBus?.gain.setTargetAtTime(name === 'pool' ? 1 : 0, now, 0.1)
  diveBus?.gain.setTargetAtTime(submerged ? 1 : 0, now, 0.12)
  hallEcho?.gain.setTargetAtTime(name === 'pool' ? 0.72 : 0, now, 0.09)
  updateSurfaceCutoff()
}

function setMuffle(on, withHit = false) {
  const next = Boolean(on)
  if (next === muffled && !withHit) return
  muffled = next
  if (!context) return
  const now = context.currentTime
  updateSurfaceCutoff()
  if (muffleHum) {
    muffleHum.gain.setTargetAtTime(muffled ? 0.032 : 0, now, muffled ? 0.08 : 0.25)
  }
  if (withHit && muffled) {
    play('submergeHit')
  }
}

// Hard silence beat-drop: abruptly cuts ambience, BGM, and tension bed for dramatic suspense vacuum
function hardCut(durationMs = 620) {
  clearTimeout(cutRestoreTimer)
  if (!context || !cutGate || muted || context.state !== 'running') return
  const now = context.currentTime
  cutGate.gain.cancelScheduledValues(now)
  cutGate.gain.setValueAtTime(cutGate.gain.value, now)
  cutGate.gain.linearRampToValueAtTime(0.0001, now + 0.015)

  activeOneShotNodes.forEach((n) => {
    try {
      n.stop?.(now + 0.015)
    } catch {}
  })
  activeOneShotNodes = []

  cutRestoreTimer = setTimeout(() => {
    if (!context || !cutGate) return
    const t = context.currentTime
    cutGate.gain.cancelScheduledValues(t)
    cutGate.gain.setValueAtTime(0.0001, t)
    cutGate.gain.exponentialRampToValueAtTime(1, t + 0.28)
  }, Math.max(120, durationMs))
}

function start() {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    context = new Audio()
    limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -10
    limiter.knee.value = 8
    limiter.ratio.value = 10
    limiter.connect(context.destination)

    master = gain(0, limiter)
    master.gain.setTargetAtTime(muted ? 0 : 0.92, context.currentTime, 0.08)

    surfaceFilter = context.createBiquadFilter()
    surfaceFilter.type = 'lowpass'
    surfaceFilter.frequency.value = 20000
    surfaceFilter.Q.value = 0.7
    surfaceFilter.connect(master)

    cutGate = gain(1, surfaceFilter)
    ambienceBus = gain(1, cutGate)

    room = gain(1, surfaceFilter)
    reverbNode = context.createConvolver()
    reverbNode.buffer = buffer(0.86, 2, (samples) => {
      for (let i = Math.floor(0.014 * context.sampleRate); i < samples.length; i++) {
        samples[i] = centeredNoise() * (1 - i / samples.length) ** 4.6
      }
    })
    room.connect(reverbNode)
    reverbNode.connect(gain(0.28, surfaceFilter))

    hallReverb = context.createConvolver()
    hallReverb.buffer = buffer(2.8, 2, (samples) => {
      const decay = Math.exp(-5.4 / samples.length)
      let amp = 0.9
      for (let i = Math.floor(0.025 * context.sampleRate); i < samples.length; i++) {
        samples[i] = centeredNoise() * amp
        amp *= decay
      }
    })
    hallReverb.connect(gain(0.42, master))

    noise = buffer(2, 1, (samples) => {
      for (let i = 0; i < samples.length; i++) samples[i] = centeredNoise()
    })

    muffleHum = gain(0, master)
    oscillator(66, muffleHum).start()
    oscillator(132.4, gain(0.35, muffleHum)).start()

    suspense = gain(intensity, ambienceBus)
    const swell = gain(0.022, suspense)
    oscillator(0.104, gain(0.009, swell.gain)).start()
    oscillator(49, swell).start()
    oscillator(73.5, swell).start()
    oscillator(98.35, gain(0.4, swell)).start()

    pianoBus = gain(0.75, master)
    pianoBus.connect(hallReverb)

    mixEnvironment(setting)
    if (showerActive) setShower(true)
    if (muffled) setMuffle(true)
  }
  if (context.state !== 'running') return context.resume()
}

function masterLevel() {
  if (muted) return 0
  return speaking ? 0.44 : 0.92
}

function syncMaster(tau = 0.08) {
  if (master && context) master.gain.setTargetAtTime(masterLevel(), context.currentTime, tau)
  if (musicDuckGain && context) {
    musicDuckGain.gain.setTargetAtTime(speaking ? 0.38 : 1.0, context.currentTime, speaking ? 0.14 : 0.38)
  }
}

function mute(value) {
  muted = !!value
  syncMaster(0.015)
  if (voiceMaster && context) {
    voiceMaster.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.015)
  }
  if (speech) {
    speech.muted = muted
    if (muted) stopVoice()
  }
  if (musicEl) {
    musicEl.muted = muted
  }
}

// ===== Dedicated Music Engine (Act 1 Afterglow BGM + Act 5 Bilingual Ending Theme) =====
function emitMusicState() {
  const state = getMusicState()
  musicListeners.forEach((fn) => {
    try {
      fn(state)
    } catch {}
  })
}

function getMusicState() {
  const active = Boolean(currentMusicId && musicEl && !musicEl.ended)
  const paused = Boolean(!musicEl || musicEl.paused)
  return {
    active,
    playing: active && !paused,
    paused,
    id: currentMusicId,
    title: currentMusicTitle,
  }
}

function onMusicChange(fn) {
  musicListeners.push(fn)
  return () => {
    musicListeners = musicListeners.filter((f) => f !== fn)
  }
}

function ensureMusicGraph() {
  if (!musicEl) {
    musicEl = new Audio()
    musicEl.preload = 'auto'
    musicEl.playsInline = true
    musicEl.setAttribute('playsinline', '')
    musicEl.onplay = emitMusicState
    musicEl.onpause = emitMusicState
    musicEl.onended = emitMusicState
  }
  if (!context || musicSource) return
  try {
    musicSource = context.createMediaElementSource(musicEl)
    musicVolGain = gain(0.0001, cutGate)
    musicDuckGain = gain(speaking ? 0.38 : 1.0, cutGate)
    musicVolGain.disconnect()
    musicSource.connect(musicVolGain)
    musicVolGain.connect(musicDuckGain)
  } catch {
    musicSource = null
  }
}

function primeAudioEl(el) {
  if (!el || el.getAttribute('src')) return
  try {
    el.muted = true
    el.src = SILENT_WAV
    const p = el.play()
    if (p && typeof p.then === 'function') {
      p.then(() => {
        if (el.getAttribute('src') === SILENT_WAV) {
          el.pause()
          el.removeAttribute('src')
          el.muted = muted
        }
      }).catch(() => {
        if (el.getAttribute('src') === SILENT_WAV) {
          el.removeAttribute('src')
          el.muted = muted
        }
      })
    }
  } catch {
    el.muted = muted
  }
}

function unlock() {
  start()
  ensureMusicGraph()
  ensureVoiceGraph()
  if (!mediaPrimed) {
    mediaPrimed = true
    primeAudioEl(musicEl)
    primeAudioEl(speech)
  }
  if (pendingMusicResume && musicEl && currentMusicId && !muted && musicEl.paused && !musicEl.ended) {
    pendingMusicResume = false
    musicEl.play().then(emitMusicState).catch(() => {
      pendingMusicResume = true
    })
  }
}

function playMusic(id, { volume = 0.38, loop = true, fadeInMs = 1600, title = '' } = {}) {
  if (!id) return
  clearTimeout(musicStopTimer)
  musicStopTimer = null
  start()
  ensureMusicGraph()
  musicTargetVol = Math.max(0.02, Math.min(1, volume))
  if (title) currentMusicTitle = title

  const alreadySame = currentMusicId === id && musicEl && !musicEl.paused && !musicEl.ended
  currentMusicId = id
  musicEl.loop = Boolean(loop)
  musicEl.muted = muted

  const fadeSec = Math.max(0.04, fadeInMs / 1000)

  if (alreadySame) {
    if (musicVolGain && context) {
      const now = context.currentTime
      musicVolGain.gain.cancelScheduledValues(now)
      musicVolGain.gain.setValueAtTime(Math.max(0.0001, musicVolGain.gain.value), now)
      musicVolGain.gain.linearRampToValueAtTime(musicTargetVol, now + fadeSec)
    } else if (musicEl) {
      musicEl.volume = musicTargetVol
    }
    emitMusicState()
    return
  }

  musicEl.pause()
  musicEl.src = BASE_URL + 'music/' + id + '.mp3'
  musicEl.currentTime = 0

  if (musicVolGain && context) {
    const now = context.currentTime
    musicVolGain.gain.cancelScheduledValues(now)
    musicVolGain.gain.setValueAtTime(0.0001, now)
    musicVolGain.gain.linearRampToValueAtTime(musicTargetVol, now + fadeSec)
    musicEl.volume = 1
  } else {
    musicEl.volume = musicTargetVol
  }

  pendingMusicResume = false
  musicEl
    .play()
    .then(emitMusicState)
    .catch(() => {
      if (currentMusicId === id && !muted) pendingMusicResume = true
    })
}

function setMusicVolume(volume, fadeMs = 900) {
  if (!currentMusicId || !musicEl) return
  musicTargetVol = Math.max(0.01, Math.min(1, volume))
  if (musicVolGain && context) {
    const now = context.currentTime
    musicVolGain.gain.cancelScheduledValues(now)
    musicVolGain.gain.setValueAtTime(Math.max(0.0001, musicVolGain.gain.value), now)
    musicVolGain.gain.linearRampToValueAtTime(musicTargetVol, now + Math.max(0.04, fadeMs / 1000))
  } else {
    musicEl.volume = musicTargetVol
  }
}

function stopMusic(fadeOutMs = 900) {
  clearTimeout(musicStopTimer)
  musicStopTimer = null
  const hadTrack = Boolean(currentMusicId)
  currentMusicId = null
  currentMusicTitle = ''
  if (!musicEl) {
    if (hadTrack) emitMusicState()
    return
  }
  const hard = fadeOutMs <= 60
  if (musicVolGain && context) {
    const now = context.currentTime
    musicVolGain.gain.cancelScheduledValues(now)
    musicVolGain.gain.setValueAtTime(Math.max(0.0001, musicVolGain.gain.value), now)
    musicVolGain.gain.linearRampToValueAtTime(0.0001, now + (hard ? 0.025 : fadeOutMs / 1000))
  }
  const finalize = () => {
    if (currentMusicId) return // A new track started in the meantime
    musicEl.pause()
    musicEl.currentTime = 0
    emitMusicState()
  }
  if (hard) {
    musicStopTimer = setTimeout(finalize, 35)
  } else {
    musicStopTimer = setTimeout(finalize, fadeOutMs + 40)
  }
  emitMusicState()
}

function toggleMusicPause() {
  if (!musicEl || !currentMusicId) return false
  if (musicEl.paused) {
    start()
    pendingMusicResume = false
  musicEl
    .play()
    .then(emitMusicState)
    .catch(() => {
      if (currentMusicId === id && !muted) pendingMusicResume = true
    })
    return true
  }
  musicEl.pause()
  emitMusicState()
  return false
}

// Keep muting legacy outdated Edge TTS draft clips (`n1_*`);
// all new Doubao Seed TTS 3.0 Chapter 1 clips use `n1v_*` and play normally.
const MUTE_OUTDATED_N1_TTS = true

function hasVoice(id) {
  if (!id) return false
  if (MUTE_OUTDATED_N1_TTS && id.startsWith('n1_')) return false
  return true
}

function ensureVoiceGraph() {
  if (!speech) {
    speech = new Audio()
    speech.preload = 'auto'
    speech.playsInline = true
    speech.setAttribute('playsinline', '')
  }
  if (!context || speechSource) return
  try {
    speechSource = context.createMediaElementSource(speech)
    voiceFilterNode = context.createBiquadFilter()
    voiceFilterNode.type = 'allpass'
    voiceMaster = gain(muted ? 0 : 1.0, limiter)
    voiceDryGain = gain(1, voiceMaster)
    voiceWetGain = gain(0, hallReverb)

    speechSource.connect(voiceFilterNode)
    voiceFilterNode.connect(voiceDryGain)
    voiceFilterNode.connect(voiceWetGain)

    // Subtle crackle/hiss bed used ONLY during cracked-phone voice memo (`filter: 'phone'`)
    voiceStaticGain = gain(0, voiceMaster)
    voiceStaticNode = context.createBufferSource()
    voiceStaticNode.buffer = noise
    voiceStaticNode.loop = true
    const sbp = context.createBiquadFilter()
    sbp.type = 'bandpass'
    sbp.frequency.value = 1800
    sbp.Q.value = 1.6
    voiceStaticNode.connect(sbp).connect(voiceStaticGain)
    voiceStaticNode.start()
  } catch {
    speechSource = null
  }
}

function applyVoiceFilter(preset = 'normal') {
  currentVoiceFilter = preset || 'normal'
  if (!context || !voiceFilterNode) return
  const now = context.currentTime
  if (voiceStaticGain) voiceStaticGain.gain.setTargetAtTime(0, now, 0.04)

  if (preset === 'bathroom') {
    voiceFilterNode.type = 'lowpass'
    voiceFilterNode.frequency.setValueAtTime(2450, now)
    voiceFilterNode.Q.setValueAtTime(0.9, now)
    voiceDryGain.gain.setValueAtTime(0.84, now)
    voiceWetGain.gain.setValueAtTime(0.32, now)
  } else if (preset === 'phone') {
    voiceFilterNode.type = 'bandpass'
    voiceFilterNode.frequency.setValueAtTime(1450, now)
    voiceFilterNode.Q.setValueAtTime(0.85, now)
    voiceDryGain.gain.setValueAtTime(1.18, now)
    voiceWetGain.gain.setValueAtTime(0.06, now)
    if (voiceStaticGain) voiceStaticGain.gain.setTargetAtTime(0.018, now, 0.05)
  } else if (preset === 'door') {
    voiceFilterNode.type = 'lowpass'
    voiceFilterNode.frequency.setValueAtTime(1750, now)
    voiceFilterNode.Q.setValueAtTime(0.8, now)
    voiceDryGain.gain.setValueAtTime(0.92, now)
    voiceWetGain.gain.setValueAtTime(0.14, now)
  } else if (preset === 'corridor') {
    voiceFilterNode.type = 'lowpass'
    voiceFilterNode.frequency.setValueAtTime(2200, now)
    voiceFilterNode.Q.setValueAtTime(0.7, now)
    voiceDryGain.gain.setValueAtTime(0.82, now)
    voiceWetGain.gain.setValueAtTime(0.46, now)
  } else {
    voiceFilterNode.type = 'lowshelf'
    voiceFilterNode.frequency.setValueAtTime(180, now)
    voiceFilterNode.gain.setValueAtTime(1.6, now)
    voiceDryGain.gain.setValueAtTime(1.0, now)
    voiceWetGain.gain.setValueAtTime(0.05, now)
  }
}

function emitVoiceState(isPlaying, id) {
  currentVoiceListeners.forEach((fn) => {
    try {
      fn(isPlaying, id)
    } catch {}
  })
}

function onVoiceChange(fn) {
  currentVoiceListeners.push(fn)
  return () => {
    currentVoiceListeners = currentVoiceListeners.filter((f) => f !== fn)
  }
}

function stopVoice() {
  if (speech) {
    speech.onplaying = speech.onended = speech.onerror = speech.onloadedmetadata = speech.ontimeupdate = null
    speech.pause()
    speech.currentTime = 0
  }
  if (voiceStaticGain && context) {
    voiceStaticGain.gain.setTargetAtTime(0, context.currentTime, 0.04)
  }
  if (speaking) {
    speaking = false
    syncMaster(0.18)
    emitVoiceState(false, currentVoiceId)
  }
}

function speak(id, opts = {}) {
  stopVoice()
  if (!id || muted || !hasVoice(id)) return false
  start()
  ensureVoiceGraph()
  currentVoiceId = id
  applyVoiceFilter(opts.filter || 'normal')

  speech.muted = muted
  speech.volume = 0.98
  speech.src = BASE_URL + 'voice/' + id + '.mp3'

  const finish = () => {
    if (voiceStaticGain && context) {
      voiceStaticGain.gain.setTargetAtTime(0, context.currentTime, 0.06)
    }
    if (speaking) {
      speaking = false
      syncMaster(0.24)
      emitVoiceState(false, id)
    }
    opts.onEnd?.()
  }

  speech.onloadedmetadata = () => {
    if (Number.isFinite(speech.duration) && speech.duration > 0) {
      opts.onDuration?.(speech.duration)
    }
  }
  speech.ontimeupdate = () => {
    opts.onTimeUpdate?.(speech.currentTime, speech.duration || 0)
  }
  speech.onplaying = () => {
    speaking = true
    syncMaster(0.1)
    emitVoiceState(true, id)
    opts.onStart?.(speech.duration || 0)
  }
  speech.onended = finish
  speech.onerror = finish
  speech.play().catch(finish)
  return true
}

function replayVoice(opts = {}) {
  if (!currentVoiceId) return false
  return speak(currentVoiceId, { filter: currentVoiceFilter, ...opts })
}

function tension(value) {
  const level = Math.max(0, Math.min(1, value))
  if (level === intensity) return
  intensity = level
  if (suspense && context) suspense.gain.setTargetAtTime(level, context.currentTime, 0.8)
}

// ===== Ending Minimalist Night Piano Engine (bridges dialogue cleanly before bilingual ED enters) =====
function playPianoNote(midi, delaySec, velocity = 0.24, holdSec = 2.8) {
  if (!context || !pianoBus || muted) return
  const now = context.currentTime + delaySec
  const freq = 440 * 2 ** ((midi - 69) / 12)

  const noteEnv = context.createGain()
  noteEnv.gain.setValueAtTime(0.0001, now)
  noteEnv.gain.linearRampToValueAtTime(velocity, now + 0.014)
  noteEnv.gain.exponentialRampToValueAtTime(velocity * 0.36, now + 0.48)
  noteEnv.gain.exponentialRampToValueAtTime(0.0001, now + holdSec)

  const toneFilter = context.createBiquadFilter()
  toneFilter.type = 'lowpass'
  toneFilter.frequency.setValueAtTime(Math.min(3400, freq * 5.2), now)
  toneFilter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 1.8), now + holdSec * 0.75)

  const pan = context.createStereoPanner()
  pan.pan.value = Math.max(-0.45, Math.min(0.45, (midi - 60) * 0.02))

  noteEnv.connect(toneFilter).connect(pan).connect(pianoBus)

  const partials = [
    [1, 1.0, 'triangle'],
    [2, 0.34, 'sine'],
    [3, 0.11, 'sine'],
  ]
  for (const [mult, amp, type] of partials) {
    const osc = context.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(freq * mult, now)
    const g = gain(amp, noteEnv)
    osc.connect(g)
    osc.start(now)
    osc.stop(now + holdSec + 0.05)
  }

  const hammer = context.createBufferSource()
  hammer.buffer = noise
  const hbp = context.createBiquadFilter()
  hbp.type = 'bandpass'
  hbp.frequency.value = Math.min(2600, freq * 2.4)
  hbp.Q.value = 1.4
  const hg = context.createGain()
  hg.gain.setValueAtTime(velocity * 0.14, now)
  hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)
  hammer.connect(hbp).connect(hg).connect(pan)
  hammer.start(now, Math.random())
  hammer.stop(now + 0.04)
}

function playEndingPiano(mood = 'warm') {
  stopEndingPiano(true)
  start()
  if (!context || !pianoBus) return
  pianoActive = true
  const now = context.currentTime
  pianoBus.gain.cancelScheduledValues(now)
  pianoBus.gain.setValueAtTime(0.001, now)
  pianoBus.gain.linearRampToValueAtTime(0.76, now + 1.1)

  const patterns = {
    warm: [
      [45, 0.0, 0.2, 4.2],
      [52, 0.55, 0.15, 3.5],
      [59, 1.15, 0.16, 3.2],
      [64, 1.85, 0.19, 3.6],
      [60, 2.75, 0.15, 2.9],

      [41, 4.2, 0.2, 4.2],
      [48, 4.75, 0.15, 3.5],
      [57, 5.35, 0.16, 3.2],
      [64, 6.05, 0.18, 3.4],
      [62, 6.95, 0.15, 2.8],

      [48, 8.4, 0.19, 4.2],
      [55, 8.95, 0.15, 3.5],
      [59, 9.55, 0.15, 3.2],
      [62, 10.25, 0.18, 3.6],
      [67, 11.2, 0.16, 3.2],

      [43, 12.6, 0.18, 4.4],
      [50, 13.2, 0.14, 3.6],
      [57, 13.85, 0.15, 3.4],
      [60, 14.55, 0.17, 3.8],
      [59, 15.6, 0.15, 3.2],
    ],
    cool: [
      [50, 0.0, 0.18, 4.2],
      [57, 0.65, 0.14, 3.4],
      [64, 1.35, 0.17, 3.4],
      [65, 2.3, 0.15, 3.0],

      [46, 4.2, 0.18, 4.2],
      [53, 4.85, 0.14, 3.4],
      [62, 5.55, 0.16, 3.4],
      [60, 6.5, 0.15, 3.0],

      [43, 8.4, 0.17, 4.2],
      [50, 9.05, 0.14, 3.4],
      [58, 9.75, 0.16, 3.4],
      [57, 10.8, 0.15, 3.2],

      [45, 12.6, 0.18, 4.5],
      [52, 13.3, 0.14, 3.6],
      [61, 14.1, 0.15, 3.8],
      [64, 15.2, 0.14, 3.4],
    ],
    dark: [
      [36, 0.0, 0.22, 4.5],
      [48, 0.55, 0.15, 3.6],
      [55, 1.15, 0.16, 3.4],
      [62, 1.9, 0.17, 3.6],
      [63, 2.85, 0.15, 3.0],

      [44, 4.4, 0.2, 4.4],
      [51, 5.0, 0.15, 3.5],
      [58, 5.65, 0.16, 3.4],
      [60, 6.55, 0.17, 3.4],

      [41, 8.6, 0.2, 4.4],
      [48, 9.2, 0.15, 3.6],
      [56, 9.85, 0.16, 3.4],
      [62, 10.7, 0.17, 3.4],

      [43, 12.8, 0.21, 4.8],
      [50, 13.45, 0.15, 3.8],
      [55, 14.15, 0.15, 3.6],
      [59, 15.05, 0.16, 3.8],
    ],
  }

  const seq = patterns[mood] || patterns.warm
  const loopMs = 17400

  function runLoop() {
    if (!pianoActive) return
    for (const [midi, d, v, h] of seq) {
      playPianoNote(midi, d, v, h)
    }
    pianoTimer = setTimeout(runLoop, loopMs)
  }
  runLoop()
}

function stopEndingPiano(immediate = false) {
  pianoActive = false
  clearTimeout(pianoTimer)
  pianoTimer = null
  if (context && pianoBus) {
    const now = context.currentTime
    pianoBus.gain.cancelScheduledValues(now)
    if (immediate) {
      pianoBus.gain.setValueAtTime(0.0001, now)
    } else {
      pianoBus.gain.setTargetAtTime(0.0001, now, 0.35)
    }
  }
}

function play(name) {
  if (!context || muted || context.state !== 'running') return
  const now = context.currentTime
  const output = context.createStereoPanner()
  output.connect(room)

  function voice(delay, hz, endHz, level, seconds, attack, resonance, target = output, wave = 'sine') {
    const time = now + delay
    const envelope = gain(0, target)
    envelope.gain.setValueAtTime(0, time)
    envelope.gain.linearRampToValueAtTime(level, time + attack)
    envelope.gain.exponentialRampToValueAtTime(0.00001, time + seconds)
    let source
    let pitch
    if (resonance) {
      source = context.createBufferSource()
      source.buffer = noise
      source.loop = true
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = resonance
      source.connect(filter).connect(envelope)
      pitch = filter.frequency
    } else {
      source = oscillator(hz, envelope, wave)
      pitch = source.frequency
    }
    pitch.setValueAtTime(hz, time)
    pitch.exponentialRampToValueAtTime(endHz, time + seconds * 0.65)
    source.start(time, resonance ? Math.random() : 0)
    source.stop(time + seconds + 0.02)
    return source
  }

  function tap(delay, scale) {
    voice(delay, 175 * scale, 138 * scale, 0.17, 0.29, 0.004)
    voice(delay, 395 * scale, 290 * scale, 0.48, 0.23, 0.002, 2.1)
    voice(delay, 920, 550, 0.31, 0.11, 0.002, 1.7)
  }

  function bubbles(count, duration) {
    for (let i = 0; i < count; i++) {
      const pitch = 125 + Math.random() * 375
      const delay = ((i + Math.random()) * duration) / count
      voice(delay, pitch, pitch * 2.3, 0.027 + Math.random() * 0.048, 0.13, 0.007)
    }
  }

  function heartBeatAt(delay, vol = 1) {
    voice(delay, 68, 34, 0.2 * vol, 0.32, 0.02)
    voice(delay, 130, 52, 0.07 * vol, 0.16, 0.014, 1.8)
    voice(delay + 0.17, 84, 42, 0.14 * vol, 0.26, 0.015)
  }

  switch (name) {
    case 'splash':
      voice(0, 185, 55, 0.92, 1.34, 0.038, 0.65)
      voice(0.027, 1450, 295, 0.46, 1.54, 0.083, 0.86)
      voice(0.17, 3450, 1250, 0.19, 1.42, 0.16, 1.32)
      bubbles(15, 0.78)
      break
    case 'bubble':
      output.pan.value = centeredNoise() * 0.35
      bubbles(9, 0.55)
      break
    case 'swim':
      foot = -foot
      output.pan.value = foot * 0.34
      voice(0, 210, 68, 0.55, 1.1, 0.145, 0.94)
      voice(0.07, 910, 260, 0.18, 0.8, 0.095, 1.3)
      bubbles(4, 0.41)
      break
    case 'whistle':
      output.pan.value = -0.42
      voice(0, 1750, 1890, 0.15, 1.37, 0.09, 13)
      voice(0.025, 1755, 1810, 0.036, 0.97, 0.15)
      voice(0.036, 1781, 1829, 0.021, 0.86, 0.11)
      break
    case 'gasp':
      voice(0, 465, 950, 0.45, 1.19, 0.15, 1.6)
      voice(0.064, 1100, 2140, 0.26, 1.06, 0.19, 2.1)
      voice(0.48, 640, 310, 0.24, 1.38, 0.15, 1.3)
      break
    case 'notify':
      voice(0, 784, 783, 0.09, 0.42, 0.008)
      voice(0, 1568, 1564, 0.028, 0.28, 0.006)
      voice(0.11, 1175, 1172, 0.085, 0.56, 0.008)
      voice(0.11, 2349, 2342, 0.022, 0.35, 0.006)
      voice(0, 130, 110, 0.06, 0.14, 0.02)
      break
    case 'send':
      voice(0, 420, 990, 0.048, 0.22, 0.025)
      break
    case 'phone':
      voice(0, 490, 240, 0.055, 0.19, 0.012)
      voice(0, 3000, 1240, 0.08, 0.2, 0.03, 0.9)
      break
    case 'step':
      foot = -foot
      output.pan.value = foot * 0.16
      voice(0, 106 + centeredNoise() * 9, 49, 0.071, 0.3, 0.009)
      voice(0, 270, 108, 0.37, 0.35, 0.01, 0.8)
      voice(0.053, 1410, 680, 0.09 + Math.random() * 0.06, 0.29, 0.02, 0.9)
      break
    case 'stepsApproach':
      ;[0, 0.28, 0.54, 0.78, 1.0].forEach((d, idx) => {
        const sc = 0.42 + idx * 0.15
        output.pan.value = (idx % 2 === 0 ? 1 : -1) * 0.22 + 0.18
        voice(d, 112, 48, 0.09 * sc, 0.24, 0.006)
        voice(d, 320, 120, 0.34 * sc, 0.22, 0.008, 1.1)
        voice(d + 0.03, 1380, 620, 0.1 * sc, 0.18, 0.01, 1.3)
      })
      break
    case 'knock':
      output.pan.value = 0.26
      tap(0, 0.94)
      tap(0.32, 1.02)
      tap(0.68, 0.96)
      break
    case 'doorBang':
      output.pan.value = 0.14
      ;[0, 0.44].forEach((d, idx) => {
        const p = idx === 0 ? 1 : 0.88
        voice(d, 96, 30, 0.46 * p, 0.52, 0.004)
        voice(d, 220, 72, 0.75 * p, 0.42, 0.003, 1.2)
        voice(d + 0.01, 680, 240, 0.42 * p, 0.24, 0.003, 2.0)
        voice(d + 0.05, 1950, 920, 0.15 * p, 0.16, 0.006, 4.5)
      })
      break
    case 'doorSlam':
      output.pan.value = 0.22
      voice(0, 115, 29, 0.56, 0.65, 0.004)
      voice(0.01, 360, 88, 0.85, 0.46, 0.004, 1.0)
      voice(0.02, 1100, 310, 0.34, 0.26, 0.004, 1.8)
      voice(0.13, 2550, 1100, 0.26, 0.08, 0.002, 2.8)
      voice(0.15, 1480, 620, 0.22, 0.12, 0.002, 2.2)
      break
    case 'cabinet':
      tap(0, 0.74)
      voice(0.09, 525, 198, 0.23, 1.1, 0.25, 24)
      voice(0.07, 195, 102, 0.44, 1.3, 0.29, 3.1)
      voice(0.78, 125, 76, 0.1, 0.31, 0.009)
      break
    case 'click':
      voice(0, 1390, 610, 0.14, 0.065, 0.001, 1.7)
      break
    case 'shock':
      voice(0, 93, 28, 0.24, 2.4, 0.02)
      voice(0, 400, 84, 0.72, 1.9, 0.035, 1.3)
      voice(0, 1130, 2430, 0.14, 2.2, 0.16, 11)
      break
    case 'submergeHit':
      voice(0, 128, 36, 0.42, 1.15, 0.018)
      voice(0.02, 240, 85, 0.36, 0.9, 0.04, 1.5)
      break
    case 'squeezeOnce':
    case 'squeezeTwice':
      voice(0.18, 154, 58, 0.28, 0.34, 0.04)
      if (name === 'squeezeTwice') voice(0.68, 154, 58, 0.28, 0.34, 0.04)
      break
    case 'heartbeat':
      heartBeatAt(0, 1)
      break
    case 'heartbeatRise': {
      let t = 0
      const gaps = [0.64, 0.52, 0.42, 0.34, 0.28, 0.24]
      gaps.forEach((g, idx) => {
        heartBeatAt(t, 0.72 + idx * 0.16)
        t += g
      })
      break
    }
    case 'riser': {
      const dur = 2.7
      const rOut = gain(0.0001, ambienceBus)
      rOut.gain.setValueAtTime(0.0001, now)
      rOut.gain.exponentialRampToValueAtTime(0.24, now + dur * 0.88)
      rOut.gain.linearRampToValueAtTime(0.0001, now + dur)

      const bp = context.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(240, now)
      bp.frequency.exponentialRampToValueAtTime(2950, now + dur * 0.92)
      bp.Q.setValueAtTime(2.4, now)
      bp.connect(rOut)

      const freqs = [
        [146.8, 220],
        [220.4, 329.6],
        [293.1, 466.2],
        [440.5, 698.5],
      ]
      for (const [f0, f1] of freqs) {
        const osc = context.createOscillator()
        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(f0, now)
        osc.frequency.exponentialRampToValueAtTime(f1, now + dur * 0.94)
        osc.connect(bp)
        osc.start(now)
        osc.stop(now + dur + 0.03)
        activeOneShotNodes.push(osc)
      }
      const nSrc = context.createBufferSource()
      nSrc.buffer = noise
      nSrc.loop = true
      const nhp = context.createBiquadFilter()
      nhp.type = 'bandpass'
      nhp.frequency.setValueAtTime(420, now)
      nhp.frequency.exponentialRampToValueAtTime(4200, now + dur * 0.94)
      nhp.Q.value = 3.2
      nSrc.connect(nhp).connect(rOut)
      nSrc.start(now, Math.random())
      nSrc.stop(now + dur + 0.03)
      activeOneShotNodes.push(nSrc)
      break
    }
    case 'distWarn':
      voice(0, 880, 876, 0.09, 0.45, 0.005)
      voice(0, 110, 82, 0.14, 0.52, 0.015)
      break
    case 'distWarnClose':
      voice(0, 1046, 1042, 0.1, 0.34, 0.004)
      voice(0.18, 1046, 1042, 0.11, 0.42, 0.004)
      voice(0, 96, 62, 0.2, 0.62, 0.012)
      break
    case 'distWarnCritical':
      voice(0, 1175, 1170, 0.12, 0.24, 0.003)
      voice(0.15, 1175, 1170, 0.13, 0.24, 0.003)
      voice(0.3, 1318, 1290, 0.14, 0.55, 0.003)
      voice(0, 84, 34, 0.34, 0.95, 0.01)
      break
    case 'shutterBoom':
      voice(0, 3200, 1100, 0.34, 0.04, 0.001, 2.4)
      voice(0.045, 2250, 740, 0.3, 0.055, 0.001, 2.0)
      tap(0.015, 1.2)
      voice(0.085, 92, 26, 0.62, 1.95, 0.014)
      voice(0.085, 190, 48, 0.48, 1.35, 0.018, 0.9)
      voice(0.095, 620, 160, 0.22, 0.72, 0.02, 1.6)
      break
    case 'drip': {
      output.pan.value = (Math.random() - 0.5) * 0.68
      const baseHz = 860 + Math.random() * 440
      voice(0, baseHz, baseHz * 2.45, 0.075, 0.055, 0.003)
      voice(0.006, baseHz * 1.9, baseHz * 2.8, 0.028, 0.08, 0.004)
      break
    }
    case 'pry':
    case 'creak':
      output.pan.value = -0.18
      voice(0, 185, 112, 0.26, 0.46, 0.035, 7.2)
      voice(0.11, 345, 205, 0.19, 0.42, 0.045, 9.0)
      voice(0.24, 620, 460, 0.1, 0.24, 0.02, 12.0)
      break
    case 'woodCrack':
      output.pan.value = -0.14
      voice(0, 2150, 420, 0.48, 0.09, 0.001, 1.9)
      voice(0.01, 320, 95, 0.55, 0.26, 0.003, 1.5)
      voice(0.08, 1550, 380, 0.3, 0.075, 0.001, 2.2)
      voice(0.09, 130, 52, 0.26, 0.24, 0.006)
      break
    case 'metalScrape':
      output.pan.value = 0.34
      voice(0, 2450, 1680, 0.14, 0.78, 0.06, 18)
      voice(0.04, 3420, 2890, 0.09, 0.72, 0.08, 22)
      voice(0.12, 1180, 820, 0.12, 0.65, 0.08, 10)
      break
    case 'chainLock':
      output.pan.value = 0.16
      ;[0, 0.07, 0.15, 0.24].forEach((d, i) => {
        voice(d, 3100 + i * 240, 1700, 0.16, 0.065, 0.001, 4.5)
      })
      voice(0.32, 2200, 960, 0.34, 0.12, 0.002, 2.8)
      voice(0.32, 420, 180, 0.26, 0.16, 0.002, 2.0)
      break
    case 'handleWrench':
      output.pan.value = 0.2
      voice(0, 2600, 1120, 0.32, 0.08, 0.002, 3.0)
      voice(0.05, 520, 190, 0.52, 0.24, 0.004, 1.8)
      voice(0.24, 2100, 980, 0.28, 0.09, 0.002, 3.4)
      voice(0.29, 145, 58, 0.36, 0.32, 0.006)
      break
    case 'gauzeTear':
      voice(0, 2400, 1250, 0.16, 0.42, 0.04, 1.4)
      voice(0.14, 3800, 1950, 0.11, 0.32, 0.03, 2.1)
      break
    case 'thunder':
      output.pan.value = centeredNoise() * 0.46
      voice(0, 97, 40, 0.83, 5, 0.28, 0.72)
      voice(0.61, 70, 49, 0.67, 5.7, 0.57, 1.3)
      voice(1.96, 155, 85, 0.23, 3.7, 0.33, 0.9)
      break
    case 'unlock':
      voice(0, 2800, 1500, 0.21, 0.19, 0.006, 1.3)
      voice(0.093, 1810, 860, 0.34, 0.16, 0.004, 2)
      tap(0.25, 1.3)
      break
    case 'camera':
      voice(0, 2600, 920, 0.28, 0.045, 0.001, 2.2)
      voice(0.055, 1900, 680, 0.24, 0.06, 0.001, 1.8)
      tap(0.02, 1.15)
      break
    case 'scan':
      voice(0, 520, 1180, 0.14, 0.34, 0.02, 1.6)
      voice(0.14, 780, 1560, 0.1, 0.36, 0.02, 1.8)
      break
    case 'lighter':
      voice(0, 3100, 1900, 0.2, 0.042, 0.001, 3.2)
      voice(0.06, 2200, 980, 0.24, 0.055, 0.002, 2.5)
      voice(0.36, 2700, 1400, 0.18, 0.048, 0.001, 3.0)
      break
    case 'ding':
      voice(0, 880, 878, 0.15, 1.45, 0.006)
      voice(0.01, 1760, 1756, 0.065, 1.0, 0.006)
      voice(0.02, 2640, 2630, 0.028, 0.55, 0.008)
      break
    case 'wipe':
      voice(0, 920 + Math.random() * 240, 580, 0.09, 0.16, 0.02, 2.2)
      break
    case 'buzz':
      for (const delay of [0, 0.44]) {
        voice(delay, 92, 86, 0.22, 0.32, 0.018)
        voice(delay, 184, 172, 0.1, 0.28, 0.018)
      }
      break
    case 'recall':
      voice(0, 720, 290, 0.09, 0.18, 0.008)
      break
    case 'siren':
      voice(0, 660, 920, 0.075, 0.9, 0.12)
      voice(0.9, 920, 640, 0.075, 0.9, 0.12)
      break
    case 'showerStart':
      play('click')
      setShower(true)
      break
    case 'showerStop':
      setShower(false)
      break
  }
}

function resetNight1Audio() {
  clearTimeout(cutRestoreTimer)
  if (context && cutGate) {
    cutGate.gain.cancelScheduledValues(context.currentTime)
    cutGate.gain.setTargetAtTime(1, context.currentTime, 0.08)
  }
  setShower(false)
  setDrip(false)
  setMuffle(false)
  stopEndingPiano()
  stopMusic(450)
  setRainTone('warm')
}

function isSpeaking() {
  return speaking
}

export const sound = {
  start,
  unlock,
  mute,
  tension,
  play,
  environment,
  speak,
  replayVoice,
  stopVoice,
  isSpeaking,
  hasVoice,
  onVoiceChange,
  hardCut,
  setMuffle,
  setShower,
  setDrip,
  setRainTone,
  playEndingPiano,
  stopEndingPiano,
  playMusic,
  setMusicVolume,
  stopMusic,
  toggleMusicPause,
  getMusicState,
  onMusicChange,
  resetNight1Audio,
}
