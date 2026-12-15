import { sound } from './sound.js'
import { loadNight } from './controller.js'
import { nights, label } from './chapters.js'

const $ = (id) => document.getElementById(id)
const pieces = {
  card: ['0719 泳馆卡', '床头柜', '夹在床头旧书里的蓝绿旧卡，背面铅笔记着「B3 泳馆 · 0719 停电后取」。'],
  key: ['0719 黄铜钥匙', '搬家纸箱', '前租客遗留杂物箱底翻出的旧钥匙，红牌印着 0719，属于 B3 储物柜。'],
  oldphone: ['加密旧手机', '衣柜', '许川藏在 704 衣柜里的碎屏工作机，密码 1904，存着“老K”催货短信与 9021 举报名单草稿。'],
  whistle: ['旧救生哨与工牌', '救生椅', '救生椅夹缝里的金属哨与原教练周野旧工牌：证件照是个圆脸中年大叔，7 月 19 日已离职。'],
  plan: ['旧拳击绷带与泳道图', '0719 柜', '0719 储物柜里藏着半年前留着干涸暗渍的旧拳击缠手绷带、前拳手「周凛」旧名片，以及标出池底 7 号检修口的泳道图。'],
  goggles: ['水底黑泳镜与铁证袋', '池底', '深水区沉底黑泳镜拴绳指向 7 号口防水袋：里面封着老K买通裁判下黑手栽赃周凛的加密 U 盘与塑封监控截帧。'],
}
const pages = [
  [
    ['card', 'plan', '704 翻出的 0719 泳馆卡，正引向 B3 泳馆 0719 储物柜里的 7 号水下检修图——许川与周凛查的竟是同一条老K地下洗钱链。'],
    ['key', 'goggles', '704 纸箱里的 0719 红牌钥匙打开了许川留给周凛的暗格便签，而池底黑泳镜标记的防水袋里，黑拳赌盘账本与暗算证据同样指向幕后头目「老K」。'],
    ['oldphone', 'whistle', '旧手机短信早在五周前就预警“条子在暗查 B3 泳馆、迟早停业清场”，难怪 7 月 19 日起冒名顶替原教练周野躲进地下三层的周凛，赶在停业前夕连夜转移 U 盘！'],
  ],
  [
    ['n3a', 'n4a', '钥匙皮套里那张凭条的另一半，在星河酒店的旅行箱里。取车人是林澈。'],
    ['n3b', 'n4b', '夜场电影散场后的第一份早餐，送给了七排十八座的客人。'],
    ['n3c', 'n4c', '门卡上的星轨正好穿过戒指的缺口。两个人住了七年，登记簿上每天都是新婚。'],
  ],
  [
    ['n5a', 'n6a', '伞柄上蓝丝带的另一端，贴在顾言那张湿透的车票背面。'],
    ['n5b', 'n6b', '把照片放大，后视镜里的人戴着陆沉的表。它快了七分钟。'],
    ['n5c', 'n6c', '登记表上林澈的住址，正是断绳门禁卡能打开的那一扇门。'],
  ],
  [
    ['n7a', 'n8a', '工牌背面的交班条，和医院值班簿上陈屿多签的那一次到吻合。'],
    ['n7b', 'n8b', '左脚的黄线曾用来缝住腕带。两位病人都给林澈留过一双拖鞋。'],
    ['n7c', 'n8c', '把退租副本贴在磁带盒上，撕裂的两边刚好接成完整的七月十九日。'],
  ],
]
const secrets = [
  '【夜城暗网卷宗 01】7 月暴雨夜许川追查的「老K」地下洗钱网，与半年前拒打假赛遭暗算栽赃、7 月 19 日后冒名躲进 B3 泳馆藏身的拳手周凛面对的是同一伙幕后黑手。老K 曾将冷清的 B3 泳馆 0719 失物柜用作线下暗线死信箱，许川与周凛的命运也因此跨夜交汇。',
  '江述「你那边天亮了吗？」沈川「他还在睡。你再绕一圈吧。等他醒了，我就把车还你。」',
  '陆沉「你车里几个人？」顾言「两个。」陆沉「可你刚才送回来的那把伞，还在我手里滴水。」',
  '陈屿「七个人，七份认领书。那第八份给谁？」江临「给他自己。这次，我们都别替他选。」',
]
let page = 0,
  links = pages[0],
  version = 0
const cases = [
  ['附近的人', '许川 · 兰庭公寓', 'night', ['card', 'key', 'oldphone']],
  ['夜泳', '周野 · 地下三层', 'nightpool', ['whistle', 'plan', 'goggles']],
]
const titles = [
  ['局中人', '天亮之前，别回头', '白日清场'],
  ['沉底', '水面之下，别出声', '天亮前上岸'],
]
const dialog = $('archive')
const saved = new Set()
const prefix = 'nightcity.1.'
let selection
let persistent = true
export function found(id) {
  if (saved.has(id)) return true
  try {
    return localStorage.getItem(prefix + id) === '1'
  } catch {
    persistent = false
    return false
  }
}
export function record(id) {
  if (found(id)) return
  saved.add(id)
  try {
    localStorage.setItem(prefix + id, '1')
  } catch {
    persistent = false
  }
  $('files').classList.add('new')
}

function lines() {
  const box = $('threads')
  box.replaceChildren()
  if (!dialog.open || !$('cases').childElementCount) return
  const area = box.getBoundingClientRect()
  for (const [left, right] of links) {
    if (!found('tie-' + left)) continue
    const a = $(left + 'Pin').getBoundingClientRect()
    const b = $(right + 'Pin').getBoundingClientRect()
    const strand = document.createElement('i')
    const dx = b.x - a.x,
      dy = b.y - a.y
    Object.assign(strand.style, {
      left: a.x - area.x + a.width / 2 + 'px',
      top: a.y - area.y + a.height / 2 + 'px',
      width: Math.hypot(dx, dy) + 'px',
      transform: 'rotate(' + Math.atan2(dy, dx) + 'rad)',
    })
    box.append(strand)
  }
}
function counts() {
  const collected = links.flatMap(([a, b]) => [a, b]).filter(found).length
  const tied = links.filter(([id]) => found('tie-' + id)).length
  $('stats').textContent =
    '线索 ' + collected + '/6　连线 ' + tied + '/3' + (persistent ? '' : '　仅本次有效')
  $('tape').hidden = tied !== links.length
}
function pick(id) {
  const [title, place, desc] = pieces[id]
  const detail = $('detail')
  sound.play('click')
  if (!found(id)) {
    detail.textContent = '尚未取得。去调查「' + place + '」。'
    return
  }
  const previous = selection
  selection = previous === id ? null : id
  const tie = links.find((pair) => pair.includes(id) && pair.includes(previous) && previous !== id)
  detail.textContent = title + '  /  ' + desc
  if (tie) {
    record('tie-' + tie[0])
    sound.play('unlock')
    detail.textContent = tie[2]
    selection = null
    counts()
    lines()
  } else if (
    previous &&
    selection &&
    cases[page * 2][3].includes(id) !== cases[page * 2][3].includes(previous)
  ) {
    detail.textContent = '线索对不上。已改选「' + title + '」。' + desc
  }
  for (const button of $('cases').querySelectorAll('[data-id]')) {
    button.setAttribute('aria-pressed', button.dataset.id === selection)
  }
}
export function openArchive() {
  $('files').classList.remove('new')
  dialog.showModal()
  showCases(Math.floor((Number(document.body.dataset.chapter) - 1) / 2))
}
const paging = document.createElement('nav')
paging.id = 'archivePages'
dialog.querySelector('header').after(paging)
pages.forEach((group, i) => {
  const button = document.createElement('button')
  button.textContent = label(i * 2 + 1) + ' · ' + label(i * 2 + 2)
  button.onclick = () => showCases(i)
  paging.append(button)
})
async function showCases(index) {
  const request = ++version
  selection = null
  for (const [i, b] of Array.from(paging.children).entries()) b.setAttribute('aria-pressed', i === index)
  const first = index * 2
  if (!cases[first]) {
    try {
      const pair = await Promise.all([loadNight(first + 1), loadNight(first + 2)])
      if (request !== version || !dialog.open) return
      pair.forEach(({ clues, endings }, j) => {
        const i = first + j
        const [name, , person, place] = nights[i]
        for (const [id, ...info] of clues) pieces[id] = info
        const ids = clues.map((c) => c[0])
        if (j === 1) ids.unshift(ids.pop())
        cases[i] = [name, person + ' · ' + place, 'night' + (i + 1), ids]
        titles[i] = endings.map((e) => e[0])
      })
    } catch {
      $('detail').textContent = '档案加载失败，点击上方章节重试。'
      return
    }
  }
  page = index
  links = pages[page]
  $('cases').replaceChildren()
  cases.forEach(([name, person, image, ids], i) => {
    if (i < first || i > first + 1) return
    const row = document.createElement('section')
    const summary = document.createElement('div')
    const complete = [0, 1, 2].filter((n) => found('ending' + (i + 1) + n))
    summary.innerHTML =
      '<img alt="" src="' + image + '.webp"><h3>' + name + '</h3><small>' + person + '</small>'
    const review = document.createElement('button')
    review.className = 'caseReview'
    review.textContent = '结局 ' + complete.length + ' / 3 ›'
    review.setAttribute('aria-label', name + '结局记录')
    review.onclick = () => {
      $('detail').textContent =
        name +
        '　' +
        titles[i]
          .map((title, n) => (complete.includes(n) ? '《' + title + '》' : '未解锁'))
          .join('　·　')
    }
    summary.append(review)
    row.append(summary)
    for (const id of ids) {
      const button = document.createElement('button')
      button.dataset.id = id
      button.setAttribute('aria-pressed', 'false')
      const label = found(id) ? pieces[id][0] : pieces[id][1]
      button.innerHTML =
        '<i id="' +
        id +
        'Pin"></i>' +
        (found(id) ? '<img alt="" src="' + id + '.webp">' : '<span>?</span>') +
        '<b>' +
        label +
        '</b>'
      button.onclick = () => pick(id)
      row.append(button)
    }
    $('cases').append(row)
  })
  $('detail').textContent = '分别点选两夜中有关联的物件，接好三根红线，解锁隐藏对话。'
  counts()
  lines()
}
new ResizeObserver(lines).observe($('cork'))
$('files').onclick = openArchive
$('closeArchive').onclick = () => dialog.close()
$('tape').onclick = () => {
  sound.play('knock')
  $('detail').textContent = '02:17 · 对话修复　' + secrets[page]
  record(page ? 'transcript' + page : 'transcript')
}
dialog.onclose = () => $('files').classList.remove('new')
