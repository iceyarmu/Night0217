// Build the audio graph lazily, on the first gesture.
let context
let master
let room
let suspense
let noise
let muted = false
let intensity = 0
let foot = 1
let setting = 'rain'
let rainBus
let poolBus
let diveBus
let hallEcho
let surfaceFilter
let speech
let speaking = false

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

function oscillator(hz, output) {
  const source = context.createOscillator()
  source.frequency.value = hz
  source.connect(output)
  return source
}

function centeredNoise() {
  return Math.random() * 2 - 1
}

function rainAmbience() {
  rainBus = gain(0, master)
  // Two densities of rain: a filtered wash outside and individual impacts on glass.
  const rate = 16000
  const rain = context.createBufferSource()
  rain.buffer = buffer(
    8.71,
    2,
    (samples) => {
      let near = 0
      let far = 0
      let low = 0
      for (let i = 0; i < samples.length; i++) {
        const value = centeredNoise()
        near += (value - near) * 0.68
        far += (value - far) * 0.15
        low += (value - low) * 0.036
        samples[i] = (near - far) * 0.017 + (far - low) * 0.045
      }
      for (let drop = 0; drop < 1150; drop++) {
        const start = Math.floor(Math.random() * samples.length)
        const frequency = ((670 + Math.random() * 2200) * 2 * Math.PI) / rate
        const size = Math.random() ** 4 * 0.085
        const length = Math.floor(rate * (0.009 + Math.random() * 0.04))
        for (let i = 0; i < length; i++) {
          const t = i / length
          const decay = (1 - t) * (1 - t)
          samples[(start + i) % samples.length] +=
            size *
            decay *
            decay *
            (1 - t) *
            (Math.sin(i * frequency * (1 + t * 0.12)) + centeredNoise() * 0.25)
        }
      }
    },
    rate,
  )
  const gust = gain(0.88, rainBus)
  oscillator(0.074, gain(0.13, gust.gain)).start()
  rain.loop = true
  rain.connect(gust)
  rain.start()

  scheduleStorm()
}

function scheduleStorm() {
  setTimeout(
    () => {
      if (context.state === 'closed') return
      if (setting === 'rain' && !muted && context.state === 'running') play('thunder')
      scheduleStorm()
    },
    18000 + Math.random() * 34000,
  )
}

function waterAmbience() {
  poolBus = gain(0, master)
  diveBus = gain(0, master)

  // A long, diffuse reflection from the tiled walls above the waterline.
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

  // Shared stereo field of ripples, with the low rush audible on both sides of the surface.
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

function mixEnvironment(name) {
  if (name === 'rain' && !rainBus) rainAmbience()
  if (name !== 'rain' && !poolBus) waterAmbience()
  const now = context.currentTime
  const submerged = name === 'dive'
  rainBus?.gain.setTargetAtTime(name === 'rain' ? 1 : 0, now, 0.12)
  poolBus?.gain.setTargetAtTime(name === 'pool' ? 1 : 0, now, 0.1)
  diveBus?.gain.setTargetAtTime(submerged ? 1 : 0, now, 0.12)
  hallEcho?.gain.setTargetAtTime(name === 'pool' ? 0.72 : 0, now, 0.09)
  surfaceFilter.frequency.setTargetAtTime(submerged ? 690 : 20000, now, 0.045)
}

function start() {
  if (!context) {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    context = new Audio()
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.knee.value = 8
    limiter.ratio.value = 10
    limiter.connect(context.destination)
    master = gain(0, limiter)
    master.gain.setTargetAtTime(muted ? 0 : 0.9, context.currentTime, 0.08)
    surfaceFilter = context.createBiquadFilter()
    surfaceFilter.frequency.value = 20000
    surfaceFilter.Q.value = -3
    surfaceFilter.connect(master)
    room = gain(1, surfaceFilter)
    const reverb = context.createConvolver()
    reverb.buffer = buffer(0.76, 2, (samples) => {
      for (let i = Math.floor(0.014 * context.sampleRate); i < samples.length; i++) {
        samples[i] = centeredNoise() * (1 - i / samples.length) ** 5
      }
    })
    room.connect(reverb)
    reverb.connect(gain(0.27, surfaceFilter))
    noise = buffer(2, 1, (samples) => {
      for (let i = 0; i < samples.length; i++) samples[i] = centeredNoise()
    })
    suspense = gain(intensity, master)
    const swell = gain(0.022, suspense)
    oscillator(0.104, gain(0.009, swell.gain)).start()
    oscillator(49, swell).start()
    oscillator(73.5, swell).start()
    oscillator(98.35, gain(0.4, swell)).start()
    mixEnvironment(setting)
  }
  if (context.state !== 'running') return context.resume()
}

function masterLevel() {
  if (muted) return 0
  return speaking ? 0.36 : 0.9
}

function syncMaster(tau = 0.08) {
  if (master && context) master.gain.setTargetAtTime(masterLevel(), context.currentTime, tau)
}

function mute(value) {
  muted = !!value
  syncMaster(0.015)
  if (speech) {
    speech.muted = muted
    if (muted) stopVoice()
  }
}

// Night 1 script was rewritten into short-drama format & 4-phrase peephole duel;
// mute outdated draft n1_*.mp3 clips until the unified Chinese acting TTS pack is recorded
// so audio never contradicts subtitles or 404-ducks ambient rain.
const MUTE_OUTDATED_N1_TTS = true

function hasVoice(id) {
  if (!id) return false
  if (MUTE_OUTDATED_N1_TTS && id.startsWith('n1_')) return false
  return true
}

function stopVoice() {
  if (speech) {
    speech.onplaying = speech.onended = speech.onerror = null
    speech.pause()
    speech.currentTime = 0
  }
  if (speaking) {
    speaking = false
    syncMaster(0.18)
  }
}

function speak(id) {
  stopVoice()
  if (!id || muted || !hasVoice(id)) return
  if (!speech) speech = new Audio()
  speech.muted = muted
  speech.volume = 0.96
  speech.src = '/voice/' + id + '.mp3'
  const finish = () => {
    if (speaking) {
      speaking = false
      syncMaster(0.25)
    }
  }
  speech.onplaying = () => {
    speaking = true
    syncMaster(0.12)
  }
  speech.onended = finish
  speech.onerror = finish
  speech.play().catch(finish)
}

function tension(value) {
  const level = Math.max(0, Math.min(1, value))
  if (level === intensity) return
  intensity = level
  if (suspense) suspense.gain.setTargetAtTime(level, context.currentTime, 0.8)
}

function play(name) {
  if (!context || muted || context.state !== 'running') return
  const now = context.currentTime
  const output = context.createStereoPanner()
  output.connect(room)

  // Unless a band width is supplied, sweep a sine tone instead of filtered noise.
  function voice(delay, hz, endHz, level, seconds, attack, resonance) {
    const time = now + delay
    const envelope = gain(0, output)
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
      source = oscillator(hz, envelope)
      pitch = source.frequency
    }
    pitch.setValueAtTime(hz, time)
    pitch.exponentialRampToValueAtTime(endHz, time + seconds * 0.65)
    source.start(time, resonance ? Math.random() : 0)
    source.stop(time + seconds + 0.01)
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
      for (const delay of [0, 0.21]) {
        voice(delay, 141, 152, 0.088, 0.2, 0.1)
        voice(delay, 280, 301, 0.036, 0.19, 0.1)
        voice(delay, 610, 540, 0.2, 0.15, 0.07, 1.8)
      }
      voice(0.06, 740, 739, 0.049, 0.64, 0.01)
      voice(0.2, 1109, 1106, 0.032, 0.8, 0.01)
      break
    case 'send':
      voice(0, 416, 976, 0.045, 0.24, 0.03)
      break
    case 'phone':
      voice(0, 490, 240, 0.049, 0.19, 0.012)
      voice(0, 3000, 1240, 0.08, 0.2, 0.03, 0.9)
      break
    case 'step':
      foot = -foot
      output.pan.value = foot * 0.16
      voice(0, 106 + centeredNoise() * 9, 49, 0.071, 0.3, 0.009)
      voice(0, 270, 108, 0.37, 0.35, 0.01, 0.8)
      voice(0.053, 1410, 680, 0.09 + Math.random() * 0.06, 0.29, 0.02, 0.9)
      break
    case 'knock':
      output.pan.value = 0.28
      tap(0, 0.95)
      tap(0.32, 1.03)
      tap(0.95, 0.97)
      break
    case 'cabinet':
      tap(0, 0.74)
      voice(0.09, 525, 198, 0.23, 1.1, 0.25, 24)
      voice(0.07, 195, 102, 0.44, 1.3, 0.29, 3.1)
      voice(0.78, 125, 76, 0.1, 0.31, 0.009)
      break
    case 'click':
      voice(0, 1390, 610, 0.16, 0.07, 0.001, 1.7)
      break
    case 'shock':
      voice(0, 93, 30, 0.18, 2.4, 0.024)
      voice(0, 400, 87, 0.68, 1.9, 0.04, 1.3)
      voice(0, 1130, 2430, 0.14, 2.3, 0.18, 11)
      break
    case 'squeezeOnce':
    case 'squeezeTwice':
      voice(0.18, 154, 58, 0.28, 0.34, 0.04)
      if (name === 'squeezeTwice') voice(0.68, 154, 58, 0.28, 0.34, 0.04)
      break
    case 'heartbeat':
      voice(0, 78, 39, 0.13, 0.32, 0.023)
      voice(0.17, 90, 46, 0.088, 0.28, 0.015)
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
      voice(0, 3100, 1900, 0.18, 0.04, 0.001, 3.2)
      voice(0.06, 2200, 980, 0.22, 0.055, 0.002, 2.5)
      voice(0.32, 2700, 1400, 0.16, 0.045, 0.001, 3.0)
      break
    case 'ding':
      voice(0, 880, 878, 0.14, 1.35, 0.006)
      voice(0.01, 1760, 1756, 0.06, 0.95, 0.006)
      voice(0.02, 2640, 2630, 0.025, 0.55, 0.008)
      break
    case 'creak':
      voice(0, 190, 128, 0.24, 0.42, 0.04, 6.5)
      voice(0.12, 340, 215, 0.16, 0.38, 0.05, 8.2)
      break
    case 'wipe':
      voice(0, 920 + Math.random() * 240, 580, 0.09, 0.16, 0.02, 2.2)
      break
    case 'buzz':
      for (const delay of [0, 0.44]) {
        voice(delay, 92, 86, 0.2, 0.3, 0.02)
        voice(delay, 184, 172, 0.09, 0.28, 0.02)
      }
      break
    case 'recall':
      voice(0, 620, 310, 0.08, 0.16, 0.008)
      break
    case 'siren':
      voice(0, 660, 920, 0.07, 0.9, 0.12)
      voice(0.9, 920, 640, 0.07, 0.9, 0.12)
      break
  }
}

function isSpeaking() {
  return speaking
}

export const sound = { start, mute, tension, play, environment, speak, stopVoice, isSpeaking, hasVoice }
