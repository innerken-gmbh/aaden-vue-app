import hillo from 'hillo'
import i18n from '@/i18n'
import { parseDiscount } from '@/views/TablePage/splitDiscountMath'

/**
 * 分单时给分出去的部分单独打整单折扣（POS-1195 / POS-1258）。
 * 门店 PHP 新版本在 Complex.php?op=capabilities 里回 splitDiscount: true；老 PHP 没有这个 op，就不显示入口，
 * 分单照旧（不传 splitDiscountStr，老 PHP 也不认它）。
 * 不含税定价的店（RestaurantInfo.taxExclusiveMode）也不显示：门店把固定金额当税前金额再加税，和收银机显示的对不上；
 * 这个设置读不到时同样不显示。
 */
let supported = null
export async function isSplitDiscountSupported () {
  if (supported === null) {
    supported = Promise.all([
      hillo.silentGet('Complex.php', { op: 'capabilities' }),
      hillo.silentGet('Restaurant.php', { op: 'view' })
    ])
      .then(([res, info]) => res?.content?.splitDiscount === true && String(info?.content?.[0]?.taxExclusiveMode) === '0')
      .catch(() => false)
  }
  const ok = await supported
  // 没拿到（门店没连上、老版本）下次进点菜页再问一次：门店升级以后不用重启收银机
  if (!ok) supported = null
  return ok
}

/**
 * 门店分单时，带加价配料的自由价菜 / 称重菜是不是按单上的价挪（POS-1625）。没有这个标志的老门店会多加一次配料。
 * 不缓存：门店后端会在收银页开着的时候升级，设分单折扣和付款前都现问一次。连不上门店就抛错，不猜
 */
export async function loadSplitKeepsLinePrice () {
  return (await hillo.silentGet('Complex.php', { op: 'capabilities' }))?.content?.splitKeepsLinePrice === true
}

/**
 * 门店菜品表上决定能不能打整单折扣的两个标记，按菜 id：{ [dishesId]: { pfand, downPayment } }。
 * 桌上的菜（op=dishesInTable）只带明细行自己的 isPfand，门店打折看的是菜品表的 isPfandDish / isDownPayment，
 * 菜单接口又不含押金菜，所以单独读一次整张菜品表（含停用和已删除的菜）。读不到或缺列就抛错，不猜
 */
export async function loadDishFlags () {
  const dishes = (await hillo.silentGet('DCache.php', { op: 'showDCacheProperty', lang: 'DE' }))?.content
  if (!Array.isArray(dishes) || dishes.length === 0) throw new Error('dish flags missing')
  const flags = {}
  dishes.forEach(d => {
    if (d.isPfandDish == null || d.isDownPayment == null) throw new Error('dish flags missing')
    flags[d.id] = { pfand: String(d.isPfandDish) !== '0', downPayment: String(d.isDownPayment) !== '0' }
  })
  return Object.freeze(flags)
}

/** 折扣串给人看：10p → -10%，5 → -5，10pk → -10%（不含酒水），10pg → -10%（仅酒水） */
export function splitDiscountLabel (discountStr) {
  const d = parseDiscount(discountStr)
  if (!d) return ''
  const scope = { k: 'SplitDiscountNoDrinks', g: 'SplitDiscountDrinksOnly' }[d.scope]
  return '-' + d.value + (d.percent ? '%' : '') + (scope ? ' ' + i18n.t(scope) : '')
}

const SPLIT_DISCOUNT_REFUSED = {
  SPLIT_DISCOUNT_INVALID: 'SplitDiscountInvalid',
  SPLIT_DISCOUNT_EXCEEDS_SPLIT_TOTAL: 'SplitDiscountExceedsSplitTotal',
  MAIN_DISCOUNT_EXCEEDS_REMAINING: 'MainDiscountExceedsRemaining'
}

/** 门店拒绝分单打折时的错误码翻成店员看得懂的话，别的错误返回 null */
export function splitDiscountErrorText (info) {
  const key = SPLIT_DISCOUNT_REFUSED[(info ?? '').trim()]
  return key ? i18n.t(key) : null
}
