const chapters = import.meta.glob('./night[3-8]/index.js')

export async function loadNight(n) {
  const load = chapters[`./night${n}/index.js`]
  if (!load) throw new Error('章节暂未收录')
  return load()
}

export function mountNight(chapter, ctx) {
  const model = ctx.world.mount(chapter.area, chapter.build)
  try {
    return chapter.create({ ...ctx, model })
  } catch (error) {
    ctx.world.clear()
    throw error
  }
}
