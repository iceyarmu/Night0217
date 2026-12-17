import { sound } from './sound.js'
import { frostedWindow } from './window.js'
import { runAfterglowSnap } from './minigames/afterglowSnap.js'
import { runCameraInspect } from './minigames/cameraInspect.js'
import { runPryBaseboard } from './minigames/pryBaseboard.js'
import { runCrackedPhone } from './minigames/crackedPhone.js'
import { runDarkDoorHold } from './minigames/darkDoorHold.js'

const $ = (id) => document.getElementById(id)

const AFTERGLOW_BGM = {
  id: 'n1_afterglow',
  volume: 0.34,
  loop: true,
  fadeInMs: 2200,
  title: '704 Afterglow · 事后余温',
}

const ENDING_THEME = {
  id: 'n1_ending_theme',
  volume: 0.5,
  loop: false,
  fadeInMs: 1400,
  title: '《雨停之前 · Three Hundred Meters》',
}

export function night1({
  world,
  room,
  inspect,
  view,
  chat,
  respond,
  message,
  setPhoneTime,
  distance,
  playCinema,
  stopCinema,
  closeMini,
  setMiniCleanup,
  setStoryClock,
  stopThreatClock,
  record,
  openArchive,
  home,
  next,
}) {
  let state = {
    stage: 'afterglow', // afterglow | investigate | phone | door
    foundBath: false,
    foundCamera: false,
    foundCloset: false,
    unlockedPhone: false,
    askedAct: false,
    askedWound: false,
    clockTime: '01:15',
    clockLabel: '兰庭公寓 704 · 雨夜',
    clockUrgent: false,
  }

  function updateHudClock() {
    setStoryClock(state.clockTime, state.clockLabel, state.clockUrgent)
  }

  function objective() {
    if (state.stage === 'investigate') {
      const done =
        (state.foundBath ? 1 : 0) + (state.foundCamera ? 1 : 0) + (state.foundCloset ? 1 : 0)
      const left = []
      if (!state.foundBath) left.push('浴室')
      if (!state.foundCamera) left.push('床头相机')
      if (!state.foundCloset) left.push('衣柜底板')
      if (!left.length) return '线索齐了……手机好像要响了'
      return `屋里安静得发毛……去看看${left.join('、')}（${done} / 3）`
    }
    if (state.stage === 'door') return '走到入户门前，透过猫眼看看门外'
    return '兰庭公寓 704'
  }

  function target() {
    if (state.stage === 'investigate') {
      if (!state.foundBath) return 'bathroom'
      if (!state.foundCamera) return 'bed'
      if (!state.foundCloset) return 'closet'
      return null
    }
    return 'door'
  }

  function setStage(stage) {
    state.stage = stage
    $('objective').textContent = objective()
    const tensions = { afterglow: 0.08, investigate: 0.36, phone: 0.62, door: 0.88 }
    sound.tension(tensions[stage] ?? 0.2)
    if (stage === 'afterglow') {
      sound.setRainTone('warm')
      sound.setDrip(false)
      sound.setMuffle(false)
    } else if (stage === 'investigate') {
      state.clockTime = '01:48'
      state.clockLabel = '兰庭公寓 704 · 人走后的冷房间'
      state.clockUrgent = false
      sound.setRainTone('cold')
      sound.setShower(false)
      sound.setDrip(true)
      sound.stopMusic(200)
    } else if (stage === 'phone') {
      sound.setRainTone('storm')
      sound.setDrip(false)
      sound.stopMusic(200)
    } else if (stage === 'door') {
      state.clockTime = '02:26'
      state.clockLabel = '走廊有人敲门 · 离两点半还剩 4 分钟'
      state.clockUrgent = true
      sound.setRainTone('storm')
      sound.setDrip(false)
      sound.stopMusic(200)
    }
    updateHudClock()
  }

  // ==========================================================================
  // ACT 1: 事后余温（01:15 · 兰庭公寓 704）
  // ==========================================================================
  function begin() {
    closeMini()
    stopCinema()
    sound.resetNight1Audio()
    $('messages').replaceChildren()
    setPhoneTime('01:15')
    distance('300 m')
    setStage('afterglow')

    playCinema({
      portrait: 'n1r-afterglow.jpg',
      steps: [
        {
          bg: 'n1r-afterglow.jpg',
          darkBg: true,
          fx: 'dark',
          layout: 'cinema',
          mood: 'warm',
          rainTone: 'warm',
          sfx: 'lighter',
          tension: 0.05,
          scene: '01:15 · 兰庭公寓 704',
          text: '窗外暴雨拍着玻璃。黑暗里{sfx:咔哒}一声，金属打火机弹开，又合上，没点火。',
        },
        {
          bg: 'n1r-afterglow.jpg',
          cam: 'zoom-out',
          layout: 'cinema',
          mood: 'warm',
          music: AFTERGLOW_BGM,
          tension: 0.06,
          scene: '01:15 · 事后卧室',
          text: '暖暗床头灯亮着。对面楼的红霓虹切进窗帘缝，落在凌乱的深灰床单上。',
        },
        {
          bg: 'n1r-afterglow.jpg',
          cam: 'closeup',
          layout: 'cinema',
          mood: 'warm',
          scene: '01:15 · 事后卧室',
          text: '一个高大男人背对我坐在床沿，刚套上黑长裤，光着上半身。大片深灰纹身顺着左肩覆过肋骨，皮肤上还挂着薄汗。',
        },
        {
          bg: 'n1r-afterglow.jpg',
          layout: 'cinema',
          mood: 'warm',
          scene: '兰庭公寓 704 · 入住第三天',
          text: '今晚暴雨无聊，划了附近的人——三百米内跳出个黑T背影头像，昵称就一个字母：{em:C.}。聊了不到半小时，我脑子一热，把地址发了过去。',
        },
        {
          bg: 'n1r-afterglow.jpg',
          cam: 'zoom-in',
          layout: 'whisper',
          mood: 'warm',
          sfx: 'heartbeat',
          who: '许川',
          role: 'name',
          portrait: 'n1r-afterglow.jpg',
          voice: 'n1v_xc_01',
          text: '床垫轻轻陷下去一点。他叼着没点的烟回头看我：「盯半天了，看不够？屋里纸箱还没拆完就敢带陌生人回来，胆子挺肥啊。」',
          choices: [
            {
              label: '「你头像藏得严严实实，我还怕开盲盒翻车呢。结果还行，不亏。」',
              branch: [
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_01a',
                  text: '「你头像藏得严严实实，我还怕开盲盒翻车呢。结果还行，不亏。」',
                },
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '许川',
                  role: 'name',
                  portrait: 'n1r-afterglow.jpg',
                  sfx: 'heartbeat',
                  voice: 'n1v_xc_02a',
                  text: '「就{em:还行}？刚才嗓子哑成那样，抓着我肩膀不撒手的是谁？」',
                },
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_02a',
                  text: '「……滚去冲澡，一身汗。」',
                },
              ],
            },
            {
              label: '「主要看脸。长你这样，就算图点什么，我也认了。」',
              branch: [
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_01b',
                  text: '「主要看脸。长你这样，就算图点什么，我也认了。」',
                },
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '许川',
                  role: 'name',
                  portrait: 'n1r-afterglow.jpg',
                  sfx: 'heartbeat',
                  voice: 'n1v_xc_02b',
                  text: '「嘴挺甜。就不怕我真是坏人，睡完顺手把你家搬空？」',
                },
                {
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_02b',
                  text: '「穷摄影师一个，最值钱的就床头那台相机，你拿得走算你本事。」',
                },
              ],
            },
          ],
        },
        {
          bg: 'n1r-afterglow.jpg',
          cam: 'closeup',
          mood: 'warm',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_03',
          text: '我撑起身，顺手摸过床头那台复古旁轴相机，举起来对着他后背：「别动。窗外红光刚好打在你纹身上，借我拍一张。」',
        },
        {
          bg: 'n1r-afterglow.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '许川',
          role: 'name',
          portrait: 'n1r-afterglow.jpg',
          voice: 'n1v_xc_03',
          text: '他偏过半张脸看镜头，没躲：「刚睡完就拍背影？我看你主页翻到底全是空马路、空楼道。怎么，平时不拍人？」',
          choices: [
            {
              label: '「最近单身，床上没人可拍。怎么，哥你想当我专属模特？」',
              branch: [
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_04a',
                  text: '「最近单身，床上没人可拍。怎么，哥你想当我专属模特？」',
                },
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '许川',
                  role: 'name',
                  portrait: 'n1r-afterglow.jpg',
                  sfx: 'heartbeat',
                  voice: 'n1v_xc_04a',
                  text: '「嗤。专属模特可不便宜，一晚上一张照片，{em:你付得起}？」',
                },
                {
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_05a',
                  text: '「那就先记账。反正你住三百米内，跑得了和尚跑不了庙。」',
                },
              ],
            },
            {
              label: '「普通人拍着没意思。但你这身材——我破个例，免单。」',
              branch: [
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '林澈',
                  role: 'me',
                  voice: 'n1v_lc_04b',
                  text: '「普通人拍着没意思。但你这身材——我破个例，免单。」',
                },
                {
                  layout: 'whisper',
                  mood: 'warm',
                  who: '许川',
                  role: 'name',
                  portrait: 'n1r-afterglow.jpg',
                  sfx: 'heartbeat',
                  voice: 'n1v_xc_04b',
                  text: '「行啊，眼光不错。那我配合点，拍丑了可不算数。」',
                },
              ],
            },
          ],
        },
      ],
      onDone: () => launchAfterglowSnap(false),
    })
  }

  function launchAfterglowSnap(replayMode = false) {
    closeMini()
    if (replayMode) sound.playMusic(AFTERGLOW_BGM.id, AFTERGLOW_BGM)
    setMiniCleanup(
      runAfterglowSnap({
        overlay: $('miniOverlay'),
        sound,
        onComplete: () => {
          closeMini()
          if (replayMode) {
            sound.stopMusic(600)
            return ending(0, true)
          }
          act1AfterSnap()
        },
      }),
    )
  }

  function act1AfterSnap() {
    playCinema({
      portrait: 'n1r-afterglow.jpg',
      steps: [
        {
          bg: 'n1r-snap-wound.jpg',
          cam: 'zoom-in',
          layout: 'cinema',
          mood: 'warm',
          musicVolume: 0.28,
          sfx: 'heartbeat',
          tension: 0.14,
          scene: '01:22 · 卧室床边',
          text: '他顺势压过来，单手撑在我枕头边，整个人罩着我。嘴角还带笑，眼神却沉了一下。',
        },
        {
          bg: 'n1r-snap-wound.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '许川',
          role: 'name',
          portrait: 'n1r-afterglow.jpg',
          voice: 'n1v_xc_05',
          text: '「行了，够你回味一阵了。我去冲个凉。」',
        },
        {
          bg: 'n1r-afterglow.jpg',
          darkBg: true,
          cam: 'zoom-out',
          layout: 'cinema',
          mood: 'cold',
          musicVolume: 0.16,
          musicFadeMs: 1400,
          shower: true,
          sfx: 'click',
          tension: 0.18,
          scene: '01:28 · 浴室水声',
          text: '他起身进了浴室。门没关严，没两秒就听见{sfx:哒}一声干脆的开关响，热水直接落了下来。',
        },
        {
          bg: 'n1r-afterglow.jpg',
          darkBg: true,
          layout: 'whisper',
          mood: 'cold',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_os1',
          text: '等等……这破房子的热水器要往左拧到底再回调两格才出热水，我自己摸索了两天。而且浴室总灯开关藏在门框后面，他连问都没问我一句。',
        },
        {
          bg: 'n1r-afterglow.jpg',
          darkBg: true,
          mood: 'cold',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_06',
          text: '「喂，你挺熟门熟路啊，连开关藏门后都知道？」',
        },
        {
          bg: 'n1r-afterglow.jpg',
          darkBg: true,
          mood: 'cold',
          who: '许川',
          role: 'name',
          portrait: 'n1r-afterglow.jpg',
          voice: 'n1v_xc_06',
          voiceFilter: 'bathroom',
          text: '水声里传出他漫不经心的声音：「老公寓都这德行。我住对面那栋，户型跟这儿一模一样。」',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          darkBg: true,
          fx: 'dark',
          layout: 'cinema',
          mood: 'cold',
          musicVolume: 0.1,
          musicFadeMs: 1200,
          shower: false,
          drip: true,
          sfx: 'drip',
          tension: 0.3,
          scene: '01:42 · 十五分钟后',
          text: '折腾了大半宿，我迷迷糊糊差点睡着。浴室水声早停了，只剩偶尔落下一滴水。卧室一片死寂。',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          cam: 'pulse',
          layout: 'impact',
          mood: 'cold',
          drip: false,
          music: false,
          musicFadeMs: 35,
          hardCut: 640,
          sfx: 'pry',
          sfxDelay: 300,
          tension: 0.44,
          scene: '01:42 · 漆黑衣柜旁',
          text: '衣柜那边突然传来极轻的一声——{sfx:咔哒}。像是木板被指甲抠松了一下。',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          cam: 'zoom-in',
          layout: 'cinema',
          mood: 'cold',
          sfx: 'heartbeat',
          text: '我猛地睁开眼。卧室灯关着，许川已经穿回黑T，正从衣柜边直起身。',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          mood: 'cold',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_07',
          text: '「……穿好衣服了？站衣柜边干嘛？」',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          mood: 'cold',
          who: '许川',
          role: 'name',
          portrait: 'n1r-wardrobe-crouch.jpg',
          voice: 'n1v_xc_07',
          text: '「手机没电了，找插座呢。」',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          mood: 'cold',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_08',
          text: '「插座在床头啊，衣柜边哪有。」',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          cam: 'closeup',
          layout: 'cinema',
          mood: 'danger',
          sfx: 'buzz',
          tension: 0.54,
          scene: '01:44 · 骤冷',
          text: '他裤袋里突然急促震了一下。扫了眼屏幕——就那一秒，脸上所有笑意全没了。下颌线绷得发死，冷得像换了个人。',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          mood: 'danger',
          who: '许川',
          role: 'name',
          portrait: 'n1r-wardrobe-crouch.jpg',
          voice: 'n1v_xc_08',
          text: '「临时有点事，我得走了。」',
        },
        {
          bg: 'n1-ep-door.jpg',
          cam: 'zoom-out',
          layout: 'cinema',
          mood: 'cold',
          sfx: 'step',
          text: '他大步走到玄关，手搭上门把，视线往下扫了一眼我刚换的新黄铜锁芯。',
        },
        {
          bg: 'n1-ep-door.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '许川',
          role: 'name',
          portrait: 'n1r-wardrobe-crouch.jpg',
          voice: 'n1v_xc_09',
          text: '他回头看我，嘴角又扯回那点笑，却没到眼底：「锁换得挺新啊。今晚挺爽的。明晚有空，{em:还约吗}？」',
        },
        {
          bg: 'n1-ep-door.jpg',
          darkBg: true,
          layout: 'cinema',
          mood: 'cold',
          rainTone: 'cold',
          music: false,
          musicFadeMs: 30,
          drip: true,
          sfx: 'doorSlam',
          shake: true,
          tension: 0.34,
          scene: '01:48 · 人走之后',
          text: '防盗门{sfx:砰}地合上。走廊声控灯灭了。刚才那点热乎气散得一干二净，屋里安静得发毛。',
        },
      ],
      onDone: enterAct2ColdRoom,
    })
  }

  // ==========================================================================
  // ACT 2: 冷下来的 704（3D 自由排查三个异常点）
  // ==========================================================================
  function enterAct2ColdRoom() {
    setStage('investigate')
    room('屋里安静得发毛……用 WASD / 摇杆去浴室、床头相机和衣柜底板看看')
  }

  function checkAct2Complete() {
    $('objective').textContent = objective()
    if (state.foundBath && state.foundCamera && state.foundCloset) {
      act2Realization()
    } else {
      room()
    }
  }

  function visitBathroom() {
    if (state.foundBath) {
      return inspect(
        '浴室  /  洗手台死角',
        '两滴擦漏的暗红血渍',
        [
          '白色瓷砖背光缝里留着两滴干涸的暗红血渍，还有一抹被水冲淡的粉红痕迹。',
          '这不是我的血。他冲澡时伤口裂开了，擦过洗手台，但太急漏了死角。',
        ],
        [['返回卧室', () => room()]],
        'n1r-bath-blood.jpg',
      )
    }
    sound.play('click')
    sound.play('drip')
    view('wipe')
    frostedWindow(
      () => {
        state.foundBath = true
        record('card')
        sound.play('shock')
        sound.speak('n1v_lc_os2')
        inspect(
          '浴室  /  洗手台死角',
          '瓷砖缝里的血',
          [
            '水雾散开。冷白灯底下，白色瓷砖背光缝里蹭着几道淡红水痕。',
            '洗手台下沿干着两滴暗红的血。{red:这不是我的血。}',
            '刚才抓拍到的那块防水贴底下，八成是冲澡时裂开了。他急着擦过，却漏了这个死角。',
          ],
          [['压下心跳，回卧室继续看', checkAct2Complete]],
          'n1r-bath-blood.jpg',
        )
      },
      { mode: 'mirror' },
    )
  }

  function visitCamera() {
    if (state.foundCamera) {
      return inspect(
        '床头相机  /  照片与交友主页',
        '刀伤，以及就在 704 拍的背影照',
        [
          '刚才抓拍的那张里，他左肋纹身底下是一道两寸长的窄口刀伤，防水贴翘起一角，还在渗红。',
          '更吓人的是他交友主页那张黑T背影照——窗框、窗帘缺角、窗外竖直的红霓虹，全都在我这间 704 里。他就是前租客！',
        ],
        [
          ['重新看照片对照', () => openCameraInspect(true)],
          ['返回卧室', () => room()],
        ],
        'n1r-snap-wound.jpg',
      )
    }
    openCameraInspect(false)
  }

  function openCameraInspect(replayMode = false) {
    closeMini()
    setMiniCleanup(
      runCameraInspect({
        overlay: $('miniOverlay'),
        sound,
        onComplete: () => {
          closeMini()
          state.foundCamera = true
          record('card')
          if (replayMode) return room()
          checkAct2Complete()
        },
      }),
    )
  }

  function visitCloset() {
    if (state.stage === 'door') {
      return openCrackedPhone(true)
    }
    if (state.foundCloset) {
      return inspect(
        '衣柜底板  /  暗格夹层',
        '带血纱布与黑折刀',
        [
          '松动的底板下面塞着一团发硬的带血纱布，和一把合起来的黑色折叠刀。',
          '刀柄刻纹里卡着干透的血痂，刀背还有个小豁口。纱布底下似乎还压着什么黑东西，我吓得没敢伸手去翻。',
        ],
        [['返回卧室', () => room()]],
        'n1r-knife-floorboard.jpg',
      )
    }
    closeMini()
    setMiniCleanup(
      runPryBaseboard({
        overlay: $('miniOverlay'),
        sound,
        onComplete: () => {
          closeMini()
          world.unlock()
          state.foundCloset = true
          record('key')
          checkAct2Complete()
        },
      }),
    )
  }

  function act2Realization() {
    sound.setDrip(false)
    playCinema({
      portrait: 'n1r-knife-floorboard.jpg',
      steps: [
        {
          bg: 'n1r-knife-floorboard.jpg',
          cam: 'zoom-in',
          layout: 'cinema',
          mood: 'cold',
          sfx: 'heartbeatRise',
          tension: 0.58,
          scene: '02:14 · 兰庭公寓 704',
          text: '我整个人僵在原地，手背瞬间起了鸡皮疙瘩。',
        },
        {
          bg: 'n1r-knife-floorboard.jpg',
          layout: 'impact',
          mood: 'danger',
          hardCut: 560,
          muffle: true,
          muffleHit: true,
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_os4',
          scene: '02:14 · 死寂',
          text: '这房子不是普通退租。{red:这里出过血案。}',
        },
        {
          bg: 'n1r-bath-blood.jpg',
          cam: 'closeup',
          layout: 'cinema',
          mood: 'cold',
          muffle: false,
          text: '半小时前，那个满身纹身、带着新刀伤的男人，还睡在我床上。我搬进来第一天就换了新门锁，他打不开门。',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          cam: 'pulse',
          mood: 'danger',
          sfx: 'riser',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_os5',
          text: '所以他才在软件上精准钓我，借着上床溜进来，想趁我睡着把底板下的东西偷走！',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          layout: 'cinema',
          mood: 'cold',
          text: '刚才那通电话打断了他，他没来得及拿……所以临走前才会问我，{soft:明晚还约吗}。',
        },
        {
          bg: 'n1r-knife-floorboard.jpg',
          cam: 'pulse',
          layout: 'impact',
          mood: 'danger',
          hardCut: 580,
          sfx: 'buzz',
          sfxDelay: 280,
          shake: true,
          tension: 0.68,
          scene: '02:17 · 手机骤响',
          text: '就在我伸手拿手机准备报警的那一秒——掌心的手机{sfx:嗡——}地疯狂震动起来！',
        },
      ],
      onDone: act3MidnightChat,
    })
  }

  // ==========================================================================
  // ACT 3: 凌晨 02:17 · 手机猫鼠试探 + 4.2秒撤回 + 碎屏旧机录音反转
  // ==========================================================================
  function act3MidnightChat() {
    setStage('phone')
    const phoneEl = $('phone')
    sound.play('thunder')
    sound.play('phone')
    sound.play('distWarn')
    setPhoneTime('02:17')
    distance('80 m')
    $('messages').replaceChildren()
    if (phoneEl) {
      phoneEl.classList.remove('phone-storm')
      void phoneEl.offsetWidth
      phoneEl.classList.add('phone-storm')
    }

    function recallClimax(replyLine) {
      chat(
        [
          ...replyLine,
          {
            text: '衣柜底板下的东西别碰，等我上来。',
            recall: true,
            recallMs: 4200,
            sender: 'C.',
            typingMs: 900,
            distWarn: 'distWarnCritical',
            sfx: 'heartbeatRise',
            onShow: () => distance('15 m · 就在楼下'),
          },
          { text: '发错了。', typingMs: 750 },
          { text: '听话，把门反锁死，谁敲门都别开。', typingMs: 900 },
          { text: '除了我。', typingMs: 620 },
          {
            side: 'os',
            text: '他真在找衣柜底板下的东西！我根本没提过底板，他自己说漏嘴了……等等，什么叫“谁敲门都别开”？',
          },
          {
            side: 'timeskip',
            text: '嗡——嗡—— 衣柜底板里，那团带血纱布下面压着的黑东西，突然震起来了！',
            sfx: 'buzz',
          },
        ],
        [['咬牙掀开带血纱布，摸出底下震动的旧手机 →', () => openCrackedPhone(false)]],
        { immediateChoices: true },
      )
    }

    chat(
      [
        { side: 'timeskip', text: '凌晨 02:17 · 暴雨' },
        { text: '睡了吗？', typingMs: 700 },
        {
          text: '刚发现表好像落你床头了。',
          typingMs: 950,
          distWarn: 'distWarnClose',
          onShow: () => distance('35 m'),
        },
        { text: '我正好折回你楼下了，雨太大，开个门让我上去拿一下？', typingMs: 850 },
        {
          side: 'os',
          text: '放屁。他今晚根本没戴表。他现在就在我楼下。',
        },
      ],
      [
        respond('你今晚没戴表吧？落的是别的东西？', () => {
          recallClimax([
            { text: '……', typingMs: 1100 },
            { text: '你翻了？', typingMs: 820 },
          ])
        }),
        respond('我刚躺下，明天白天放前台给你吧。', () => {
          recallClimax([
            { text: '明天来不及。', typingMs: 800 },
            { text: '别装睡，我看见七楼灯还亮着。', typingMs: 950 },
          ])
        }),
      ],
    )
  }

  function openCrackedPhone(replayMode = false) {
    closeMini()
    setMiniCleanup(
      runCrackedPhone({
        overlay: $('miniOverlay'),
        sound,
        alreadyUnlocked: state.unlockedPhone,
        onUnlock: () => {
          state.unlockedPhone = true
          record('oldphone')
        },
        onFinish: () => {
          closeMini()
          if (replayMode) return room()
          act3TwistTransition()
        },
      }),
    )
  }

  function act3TwistTransition() {
    setStage('door')
    playCinema({
      portrait: 'n1r-knife-floorboard.jpg',
      steps: [
        {
          bg: 'n1r-knife-floorboard.jpg',
          cam: 'zoom-out',
          layout: 'whisper',
          mood: 'cold',
          tension: 0.76,
          scene: '02:25 · 语音停了',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_os6',
          text: '我盯着手里那把带豁口的黑折刀，又看了一眼屏幕里的录音时间：「那把刀不是他用来杀人的。是他被人捅了一刀，反手抢下来保命的。」',
        },
        {
          bg: 'n1r-wardrobe-crouch.jpg',
          darkBg: true,
          layout: 'cinema',
          mood: 'cold',
          text: '他借着约炮溜回 704，本来是想趁我睡着把机子拿走，不让我沾上这摊命案。结果刚才那通电话，告诉他老K的人查到这儿来了。',
        },
        {
          bg: 'n1-ep-door.jpg',
          cam: 'pulse',
          layout: 'impact',
          mood: 'danger',
          hardCut: 540,
          sfx: 'ding',
          sfxDelay: 280,
          sfx2: 'stepsApproach',
          sfx2Delay: 760,
          tension: 0.88,
          scene: '02:26 · 走廊电梯响了',
          text: '走廊深处，电梯{sfx:叮}地响了一声。一阵又急又轻的脚步冲到 704 门口停住。',
        },
        {
          bg: 'n1-ep-door.jpg',
          layout: 'impact',
          mood: 'danger',
          sfx: 'knock',
          shake: true,
          scene: '02:26 · 704 门外',
          text: '{sfx:咚、咚、咚}——三声极克制的敲门声。',
        },
      ],
      onDone: act4PeepholeConfront,
    })
  }

  // ==========================================================================
  // ACT 4: 02:26 · 猫眼对峙与终局抉择
  // ==========================================================================
  function act4PeepholeConfront() {
    state.askedAct = false
    state.askedWound = false
    playCinema({
      portrait: 'n1r-peephole-bleed.jpg',
      steps: [
        {
          bg: 'n1r-peephole-bleed.jpg',
          cam: 'zoom-in',
          layout: 'cinema',
          mood: 'danger',
          sfx: 'heartbeat',
          tension: 0.9,
          scene: '02:26 · 黄铜猫眼外',
          text: '我攥紧旧手机贴上猫眼。幽暗声控灯下，许川单手撑在门框上，黑T彻底被雨浇透。另一只手死死捂着左肋——{red:暗红的血正顺着雨水，从指缝里往外渗。}',
        },
        {
          bg: 'n1r-peephole-bleed.jpg',
          cam: 'closeup',
          mood: 'danger',
          who: '许川',
          role: 'name',
          portrait: 'n1r-peephole-bleed.jpg',
          voice: 'n1v_xc_10',
          voiceFilter: 'door',
          text: '他脸色白得吓人，嘴角还硬撑着一点笑：「知道你没睡。楼下刚进电梯那帮人带了家伙。」',
        },
        {
          bg: 'n1r-peephole-bleed.jpg',
          mood: 'danger',
          who: '许川',
          role: 'name',
          portrait: 'n1r-peephole-bleed.jpg',
          voice: 'n1v_xc_11',
          voiceFilter: 'door',
          text: '「把衣柜底下的旧手机从门缝塞给我，你锁死门别出声。我往消防梯跑，把他们引走。」',
        },
        {
          bg: 'n1r-peephole-bleed.jpg',
          cam: 'pulse',
          mood: 'danger',
          sfx: 'ding',
          sfx2: 'stepsApproach',
          sfx2Delay: 380,
          shake: true,
          scene: '02:27 · 另一部电梯停在七楼',
          who: '门外走廊',
          role: 'who',
          voice: 'n1v_thug_01',
          voiceFilter: 'corridor',
          voiceDelay: 520,
          text: '远处电梯再次{sfx:叮}了一声！杂乱沉重的脚步拐进走廊，夹着一声低骂：「七楼！查 704！」',
        },
      ],
      onDone: doorDecisionHub,
    })
  }

  function doorDecisionHub() {
    const choices = []
    if (!state.askedAct) {
      choices.push({
        label: '质问他：「从软件上勾我，到刚才上床——全都是演的？」',
        action: () => {
          state.askedAct = true
          playCinema({
            portrait: 'n1r-peephole-bleed.jpg',
            steps: [
              {
                bg: 'n1r-peephole-bleed.jpg',
                mood: 'danger',
                scene: '02:28 · 脚步逼近中',
                who: '林澈',
                role: 'me',
                voice: 'n1v_lc_09',
                text: '「从软件上勾我，到刚才上床——全都是演的？」',
              },
              {
                bg: 'n1r-peephole-bleed.jpg',
                cam: 'closeup',
                mood: 'danger',
                sfx: 'heartbeat',
                who: '许川',
                role: 'name',
                portrait: 'n1r-peephole-bleed.jpg',
                voice: 'n1v_xc_12',
                voiceFilter: 'door',
                text: '「……一开始是。你换了锁，我进不来，又不想撬门惊动人。」',
              },
              {
                bg: 'n1r-peephole-bleed.jpg',
                layout: 'whisper',
                mood: 'warm',
                sfx: 'heartbeat',
                who: '许川',
                role: 'name',
                portrait: 'n1r-peephole-bleed.jpg',
                voice: 'n1v_xc_13',
                voiceFilter: 'door',
                text: '「{em:但后来真没演。}行了，别这时候算账，快把机子给我！」',
              },
              {
                bg: 'n1r-peephole-bleed.jpg',
                layout: 'impact',
                mood: 'danger',
                sfx: 'metalScrape',
                shake: true,
                scene: '02:28 · 走廊深处',
                text: '沉重脚步越逼越近，铁棍刮过墙面发出刺耳的{sfx:滋啦}声！',
              },
            ],
            onDone: doorDecisionHub,
          })
        },
      })
    }
    if (!state.askedWound) {
      choices.push({
        label: '质问他：「录音我听了。你流这么多血，出去就是送死！」',
        action: () => {
          state.askedWound = true
          playCinema({
            portrait: 'n1r-peephole-bleed.jpg',
            steps: [
              {
                bg: 'n1r-peephole-bleed.jpg',
                mood: 'danger',
                scene: '02:28 · 走廊声控灯骤亮',
                who: '林澈',
                role: 'me',
                voice: 'n1v_lc_10',
                text: '「录音我听了。你流这么多血，出去就是送死！」',
              },
              {
                bg: 'n1r-peephole-bleed.jpg',
                cam: 'closeup',
                mood: 'danger',
                sfx: 'heartbeat',
                who: '许川',
                role: 'name',
                portrait: 'n1r-peephole-bleed.jpg',
                voice: 'n1v_xc_14',
                voiceFilter: 'door',
                text: '「死不了。总比把你一个无辜租客牵扯进来强。」',
              },
              {
                bg: 'n1r-peephole-bleed.jpg',
                mood: 'danger',
                sfx: 'stepsApproach',
                shake: true,
                who: '门外陌生男声',
                role: 'who',
                voice: 'n1v_thug_02',
                voiceFilter: 'corridor',
                text: '「地上有湿脚印，还有血点子！人就在这层！」',
              },
            ],
            onDone: doorDecisionHub,
          })
        },
      })
    }

    choices.push(
      {
        label: '关掉屋里所有灯，拉开门把许川拽进来！',
        action: () => launchDoorHold(false),
      },
      {
        label: '挂死防盗链，把录像发给 9021，拨通 110 开免提举到门缝！',
        action: () => ending(1),
      },
      {
        label: '把门开条缝，按他说的把旧手机塞出去，撇清关系。',
        action: () => ending(2),
      },
    )

    playCinema({
      portrait: 'n1r-peephole-bleed.jpg',
      steps: [
        {
          bg: 'n1r-peephole-bleed.jpg',
          cam: 'pulse',
          mood: 'danger',
          sfx: 'riser',
          sfx2: 'heartbeatRise',
          sfx2Delay: 420,
          tension: 0.94,
          scene: '02:29 · 最后几秒',
          who: '林澈',
          role: 'me',
          text: '脚步已经拐过走廊转角。门外是浑身湿透渗血的许川，后面是带着铁器冲上来的追兵——',
          choices,
        },
      ],
    })
  }

  function launchDoorHold(replayMode = false) {
    closeMini()
    setMiniCleanup(
      runDarkDoorHold({
        overlay: $('miniOverlay'),
        sound,
        onSurvive: () => {
          closeMini()
          ending(0, true)
        },
        onCaught: () => {
          closeMini()
          if (replayMode) ending(0, true)
          else ending(2)
        },
      }),
    )
  }

  // ==========================================================================
  // ACT 5: 三结局（门后心跳 / 十厘米边界 / 局中人）+ 片尾主题曲《雨停之前》
  // ==========================================================================
  const endingScripts = [
    {
      title: '门后心跳',
      subtitle: '黑暗里贴着门板，分不清哪一声心跳是怕，哪一声是上头。',
      steps: [
        {
          bg: 'n1-ep-door.jpg',
          cam: 'zoom-out',
          fx: 'dark',
          layout: 'cinema',
          mood: 'cold',
          muffle: false,
          sfx: 'step',
          tension: 0.2,
          scene: '02:31 · 门外脚步远去',
          text: '杂乱的脚步骂骂咧咧冲向楼梯间。走廊灯啪地灭了。',
        },
        {
          bg: 'n1-ep-door.jpg',
          cam: 'zoom-in',
          fx: 'dark',
          layout: 'whisper',
          mood: 'warm',
          sfx: 'heartbeat',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_os7',
          text: '黑暗里，只剩我们俩贴在门板上，急促又压抑的呼吸。',
        },
        {
          bg: 'n1-end1.jpg',
          video: 'video/n1-v4-end1.mp4',
          layout: 'cinema',
          mood: 'warm',
          rainTone: 'warm',
          endingPiano: 'warm',
          tension: 0.08,
          scene: '02:34 · 门后余温',
          text: '他的手掌还捂在我嘴上，掌心全是冷雨和淡淡的血味。我的手死死按在他肋侧的伤口上，掌心滚烫。',
        },
        {
          bg: 'n1-end1.jpg',
          layout: 'cinema',
          mood: 'warm',
          text: '过了很久，他慢慢松开手，额头抵着我的肩膀，极轻地笑了一声。',
        },
        {
          bg: 'n1-end1.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '许川',
          role: 'name',
          portrait: 'n1r-peephole-bleed.jpg',
          voice: 'n1v_xc_e0_1',
          text: '「胆子是真大啊，林澈。刚还怀疑我是杀人犯，转头就敢放我进门？」',
        },
        {
          bg: 'n1-end1.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_e0_1',
          text: '「少废话。坐地上，我去拿药箱。」',
        },
        {
          bg: 'n1-end1.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '许川',
          role: 'name',
          portrait: 'n1r-peephole-bleed.jpg',
          voice: 'n1v_xc_e0_2',
          text: '「……药箱在哪？」',
        },
        {
          bg: 'n1-end1.jpg',
          layout: 'whisper',
          mood: 'warm',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_e0_2',
          text: '「洗手台底下。反正这间房你比我熟，自己摸？」',
        },
        {
          bg: 'n1-ep-dawnkey.jpg',
          cam: 'pan-left',
          layout: 'cinema',
          mood: 'dawn',
          rainTone: 'dawn',
          sfx: 'unlock',
          tension: 0.02,
          scene: '05:30 · 天快亮了',
          text: '暴雨停了，窗外泛起发青的晨光。卧室里空无一人，沙发上搭着他半干的黑外套。',
        },
        {
          bg: 'n1-ep-dawnkey.jpg',
          cam: 'closeup',
          layout: 'whisper',
          mood: 'dawn',
          who: '茶几上的字条',
          role: 'doc',
          voice: 'n1v_xc_e0_note',
          insert: {
            img: 'n1-ep-dawnkey.jpg',
            tag: '704 茶几 · 凌晨留条',
            title: '旧钥匙 & 0719 红牌',
            body: '旧钥匙早打不开你的新锁了，留给你当抵押。外套回头来取。下次敲你门，不带伤，也不演戏。—— 许川',
          },
          text: '旧钥匙早打不开你的新锁了，留给你当抵押。外套回头来取。下次敲你门，不带伤，也不演戏。—— {name:许川}',
        },
        {
          bg: 'n1-ep-dawnkey.jpg',
          layout: 'cinema',
          mood: 'dawn',
          endingPiano: false,
          music: ENDING_THEME,
          text: '字条底下压着那枚 {code:B3 泳馆 · 0719} 红牌。背面用圆珠笔添了一行小字：「别去查 B3，水太深。等我处理完。」',
        },
      ],
    },
    {
      title: '十厘米边界',
      subtitle: '睡完就报警，清醒得不留余地，却偏偏留了张通往 B3 的红牌。',
      steps: [
        {
          bg: 'n1-chain-door.jpg',
          cam: 'zoom-in',
          layout: 'impact',
          mood: 'danger',
          sfx: 'chainLock',
          shake: true,
          tension: 0.84,
          scene: '02:29 · 挂死防盗链',
          text: '{sfx:哗啦}一声，沉重的金属防盗链彻底扣进卡槽。{code:9021} 进度条瞬间走满。',
        },
        {
          bg: 'n1-chain-door.jpg',
          cam: 'pulse',
          mood: 'danger',
          sfx: 'send',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_e1_1',
          text: '下一秒，我拨通 {code:110} 点开免提，把听筒贴近门缝：「兰庭公寓七楼 704！门外有人持械闯入，请立刻派警！」',
        },
        {
          bg: 'n1-chain-door.jpg',
          mood: 'danger',
          sfx: 'shock',
          shake: true,
          who: '门外打手',
          role: 'who',
          voice: 'n1v_thug_04',
          voiceFilter: 'corridor',
          text: '「妈的，屋里报警开免提了！撤！快撤！」凌乱的脚步瞬间掉头狂奔进安全通道。',
        },
        {
          bg: 'n1-chain-door.jpg',
          cam: 'closeup',
          layout: 'cinema',
          mood: 'cold',
          fx: 'siren',
          sfx: 'siren',
          endingPiano: 'cool',
          tension: 0.22,
          scene: '02:33 · 门缝十厘米',
          text: '三分钟后，红蓝警灯穿过雨幕映亮窗帘。我扣着防盗链把门拉开十厘米——许川正站在门缝外看我。',
        },
        {
          bg: 'n1-chain-door.jpg',
          layout: 'whisper',
          mood: 'cold',
          who: '许川',
          role: 'name',
          portrait: 'n1-chain-door.jpg',
          voice: 'n1v_xc_e1_1',
          voiceFilter: 'door',
          text: '红蓝光掠过他带血的侧脸，他挑了下眉笑了：「睡完就顺手报警，林澈，你挺狠啊。」',
        },
        {
          bg: 'n1-chain-door.jpg',
          mood: 'cold',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_e1_2',
          text: '「彼此彼此。拿一夜情当幌子溜进我家，你也没多干净。」',
        },
        {
          bg: 'n1-chain-door.jpg',
          mood: 'cold',
          sfx: 'step',
          who: '许川',
          role: 'name',
          portrait: 'n1-chain-door.jpg',
          voice: 'n1v_xc_e1_2',
          voiceFilter: 'door',
          text: '楼下传来整齐急促的脚步声。他把那枚 {code:0719} 红牌隔门缝滑进地板：「东西交给便衣。至于 B3——别一个人往里凑。」',
        },
        {
          bg: 'n1-ep-dawnkey.jpg',
          cam: 'zoom-out',
          layout: 'cinema',
          mood: 'cold',
          endingPiano: false,
          music: ENDING_THEME,
          tension: 0.06,
          scene: '02:35 · 暗影散去',
          text: '他转身隐进楼梯间黑暗里。我低头拾起地板上冰凉的红牌，警灯照得上面的 {code:0719} 格外刺眼。',
        },
      ],
    },
    {
      title: '局中人',
      subtitle: '门刚拧开一条缝，你就再也回不到局外了。',
      steps: [
        {
          bg: 'n1-end0.jpg',
          cam: 'pulse',
          mood: 'danger',
          sfx: 'shock',
          shake: true,
          tension: 0.94,
          scene: '02:29 · 门缝失守',
          who: '林澈',
          role: 'me',
          voice: 'n1v_lc_e2_1',
          text: '我颤着手把门拧开一条缝，想把旧手机直接塞出去：「拿走！别再找我！」',
        },
        {
          bg: 'n1-end0.jpg',
          mood: 'danger',
          sfx: 'doorBang',
          shake: true,
          who: '门外打手',
          role: 'who',
          voice: 'n1v_thug_05',
          voiceFilter: 'corridor',
          text: '拐角一声暴喝，两道拎铁器的黑影冲到跟前：「门开了！里头还有个生面孔！」',
        },
        {
          bg: 'n1-end0.jpg',
          cam: 'closeup',
          mood: 'danger',
          sfx: 'doorBang',
          shake: true,
          who: '许川',
          role: 'name',
          portrait: 'n1-end0.jpg',
          voice: 'n1v_xc_e2_1',
          text: '门板被狠踹开！许川闷哼一声用肩膀顶住门框，反手死死攥住我手腕：「他们看见你的脸了！现在报警来不及了！」',
        },
        {
          bg: 'n1-end0.jpg',
          layout: 'impact',
          mood: 'danger',
          who: '许川',
          role: 'name',
          portrait: 'n1-end0.jpg',
          voice: 'n1v_xc_e2_2',
          scene: '02:30 · 破门',
          text: '「想活命，跟我翻消防梯！」',
        },
        {
          bg: 'night.webp',
          darkBg: true,
          cam: 'zoom-out',
          layout: 'cinema',
          mood: 'cold',
          sfx: 'thunder',
          music: ENDING_THEME,
          tension: 0.25,
          scene: '02:32 · 暴雨夜城',
          text: '暴雨灌进敞开的逃生窗。他拉着我跳进湿冷的黑夜里，身后是冲进 704 的怒吼。这一夜过后，我再也回不到局外了。',
        },
      ],
    },
  ]

  function ending(index) {
    stopThreatClock()
    closeMini()
    record('ending1' + index)
    const data = endingScripts[index]
    const actions = [
      ['回到门口终极抉择', doorDecisionHub, true],
      ['重玩第一幕 · 事后床边抓拍', () => launchAfterglowSnap(true), false],
      ['重玩第二幕 · 浴室与衣柜查房', enterAct2ColdRoom, false],
      ['重玩第三幕 · 凌晨 02:17 手机猫鼠', act3MidnightChat, false],
      ['重玩门后屏息躲藏', () => launchDoorHold(true), false],
      ['前往第二夜 · 夜泳', next, false],
      ['返回封面', home, false],
    ]
    playCinema({
      portrait: index === 1 ? 'n1-chain-door.jpg' : 'n1r-peephole-bleed.jpg',
      tag: '第一夜  ·  结局 ' + ['一', '二', '三'][index] + ' / 三',
      title: data.title,
      subtitle: data.subtitle,
      steps: data.steps,
      actions,
      cardMusic: ENDING_THEME,
    })
  }

  function notes() {
    const lines = [
      '三天前刚搬进兰庭公寓 704，第一天就换了新防盗门锁。今晚在软件上约了三百米内的 C.（许川）回家。',
    ]
    if (state.foundBath) {
      lines.push('浴室洗手台背光瓷砖缝里有擦漏的暗红血滴——不是我的血，是他冲澡时伤口裂开留下的。')
    }
    if (state.foundCamera) {
      lines.push('床头相机拍到他左肋纹身底下有道新刀伤；他交友主页那张黑T背影照就在我 704 落地窗前拍的——他就是前租客。')
    }
    if (state.foundCloset) {
      lines.push('衣柜松动的底板夹层里，塞着发硬的带血纱布和一把带豁口的黑折刀。')
    }
    if (state.unlockedPhone) {
      lines.push('底板旧手机（红牌 0719）里的录音揭示了真相：十天前他在 B3 泳馆偷拍老K交易时中刀夺刀，今晚折回门外是为了引开两点半上楼清场的追兵。')
    }
    inspect('林澈  /  手记', '第一夜 · 附近的人', lines, [
      ['继续', () => room()],
      ['打开档案馆', openArchive],
    ])
  }

  function visit(id) {
    if (id === 'bathroom') return visitBathroom()
    if (id === 'bed') return visitCamera()
    if (id === 'closet') return visitCloset()
    if (id === 'door') {
      if (state.stage === 'door') return act4PeepholeConfront()
      return inspect('入户门', '新换的黄铜锁芯', [
        '搬进来第一天就请人换了新锁芯。他刚才临走前，视线在锁孔上停了两秒。',
      ])
    }
    if (id === 'window') {
      return inspect('落地窗', '暴雨与对面红霓虹', [
        '窗外暴雨越下越大，对面楼那道竖直的红霓虹隔着雨幕发亮。',
        state.foundCamera
          ? '和他交友主页那张黑T背影照里的窗景一模一样。'
          : '先看看浴室、床头相机和衣柜底板吧。',
      ])
    }
    if (id === 'desk') {
      return inspect('书桌', '合着的笔记本电脑', [
        '修图用的笔记本电脑合着，桌角堆着两卷还没拆封的胶卷。现在没心思修图。',
      ])
    }
    if (id === 'boxes') {
      return inspect('未拆纸箱', '刚搬进来的杂物', [
        '三天前搬家还没来得及拆完的纸箱，里面都是书和换季衣服。',
      ])
    }
  }

  return {
    begin,
    visit,
    notes,
    target,
    objective,
    keepClock: true,
    onView(screen) {
      if (screen === 'room' && (state.stage === 'investigate' || state.stage === 'door')) {
        updateHudClock()
      } else {
        stopThreatClock()
      }
    },
    stop() {
      closeMini()
      stopCinema()
      stopThreatClock()
      sound.resetNight1Audio()
    },
  }
}
