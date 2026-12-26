/**
 * 分单整单折扣的算钱部分（POS-1258）：照门店 PHP 的算法重写，收银机显示和收的钱要和账单一分不差。
 * 只有纯函数，不依赖界面和网络，可以直接用 node 跑对比。对应的 PHP：
 * - Utils.php getDiscountByOrderId（折扣）、apply_changes_to_dishes_order（总价）、calc_temp_discount（单菜折扣）
 * - Utils.php orderDiscountExceedsDiscountable、Complex.php split_order（什么时候拒绝）
 * - CommonOrderUtils.php add_dish_to_order（菜挪到新单时按什么价记）
 * 只管含税定价的店：不含税定价的店固定金额口径不同，不显示入口（见 api/splitDiscount.js）。
 */

const DISCOUNT_PATTERN = /^([0-9]+(\.[0-9]+)?)?((p)+([kg])?)?$/
/** 酒水的分类类型（PHP 的 $DISCOUNT_MAPPING['drink']） */
const DRINK_CATEGORY_TYPE = 9

function roundHalfAway (v) {
  return v >= 0 ? Math.floor(v + 0.5) : Math.ceil(v - 0.5)
}

/** PHP 7 的 round()：先按 15 位有效数字舍入一次再取位，.5 远离 0，和 lodash 的 round 不一样 */
export function phpRound (value, places) {
  if (!Number.isFinite(value) || value === 0) return value
  const precision = 14 - Math.floor(Math.log10(Math.abs(value)))
  const scale = Math.pow(10, places)
  let tmp
  if (precision > places && precision - 15 < places) {
    tmp = precision >= 0 ? value * Math.pow(10, precision) : value / Math.pow(10, -precision)
    tmp = roundHalfAway(tmp) / Math.pow(10, precision - places)
  } else {
    tmp = value * scale
    if (Math.abs(tmp) >= 1e15) return value
  }
  return roundHalfAway(tmp) / scale
}

/** 写进 decimal(10,2) 的列：PHP 先转成 14 位有效数字，MySQL 再四舍五入。返回分 */
function toCents (value) {
  const [int, frac] = Number(Math.abs(value).toPrecision(14)).toFixed(12).split('.')
  const cents = parseInt(int) * 100 + parseInt(frac.slice(0, 2)) + (frac[2] >= '5' ? 1 : 0)
  return value < 0 ? -cents : cents
}

const num = v => {
  const n = parseFloat(v)
  return isNaN(n) ? 0 : n
}

/** 折扣串拆开：{ value, percent, scope }，scope 是 k（酒水以外）/ g（只有酒水）/ null（全部）。格式不对返回 null */
export function parseDiscount (discountStr) {
  const m = DISCOUNT_PATTERN.exec(String(discountStr ?? '').trim())
  if (!m) return null
  return { value: num(m[1]), percent: m[4] === 'p', scope: m[5] ?? null }
}

/** 单菜折扣（PHP calc_temp_discount，负数） */
function tempDiscountCents (discountStr, price) {
  const s = String(discountStr ?? '')
  return s.indexOf('p') > 0 ? toCents(0 - price * (num(s.slice(0, s.indexOf('p'))) / 100)) : toCents(0 - num(s))
}

/**
 * 收银机上的一行 → 算钱用的行。flags 是门店菜品表上的标记（loadDishFlags），没有这道菜返回 null（判断不了，不能猜）。
 * moved = true：菜挪到分单上，PHP 会重新记价；false：留在主单上，价就是单上现在的价。
 * keepsLinePrice（POS-1625）：自由价菜（ea）、称重菜的 price 是单上的价，已经含加价配料。修好的门店照这个价挪；
 * 老门店会再加一次配料，账单就是那个数，显示和收的钱也要跟着它。
 * 修好的门店对没带 dodIds 的行仍用老算法（给没更新的 App 留的），这里同一个条件；桌上读来的行都带 dodIds
 */
function billLine (dish, flags, moved, keepsLinePrice) {
  const flag = flags?.[dish.dishesId]
  if (!flag) return null
  const code = dish.code ?? ''
  const noDiscount = flag.pfand || flag.downPayment
  let price = num(dish.price)
  if (moved && !['gel', 'gk', 'lk'].includes(code)) {
    const free = dish.isFree === true || dish.isFree === '1'
    const openPrice = code.includes('ea') || dish.productAmount != null
    if (free || !openPrice || !keepsLinePrice || !dish.dodIds) {
      price = (free ? 0 : openPrice ? price : num(dish.originPrice)) + num(dish.addPrice)
    }
  }
  const cents = toCents(price)
  let temp = 0
  if (moved) {
    if (!noDiscount) temp = tempDiscountCents(dish.tempDiscountStr, cents / 100)
  } else {
    temp = toCents(num(dish.tempDiscountMod))
  }
  return {
    price: cents / 100,
    temp: temp / 100,
    unitCents: cents + temp,
    count: parseInt(dish.count),
    voucher: code === 'gel',
    drink: parseInt(dish.categoryTypeId) === DRINK_CATEGORY_TYPE,
    discountable: code !== 'gel' && !noDiscount
  }
}

/** 折扣金额（PHP getDiscountByOrderId，负数）。明细一份一行，每行先取 3 位，合计再取 2 位 */
function discountOf (lines, { value, percent, scope }) {
  if (!percent) return phpRound(0 - value, 2)
  let acc = 0
  lines.forEach(l => {
    if (!l.discountable || (scope === 'k' && l.drink) || (scope === 'g' && !l.drink)) return
    const one = phpRound((l.price + l.temp) * 1 * (value / 100), 3)
    for (let i = 0; i < l.count; i++) acc -= one
  })
  return phpRound(acc, 2)
}

/** 总价（PHP apply_changes_to_dishes_order）：折扣摊到每份取 2 位，差额补在第一份上；代金券不摊。返回分 */
function totalOf (lines, discount) {
  const units = []
  lines.forEach(l => { for (let i = 0; i < l.count; i++) units.push(l) })
  const before = units.reduce((t, l) => t + (l.voucher ? 0 : l.unitCents), 0) / 100
  if (before < 0) discount = Math.abs(discount)
  let ratio = Math.abs((before + discount) / before)
  if (!Number.isFinite(ratio)) ratio = 1
  const cents = units.map(l => toCents(l.voucher ? l.price : (l.price + l.temp) * ratio))
  if (units.length > 0) {
    const spread = units.reduce((t, l, i) => t + (l.voucher ? 0 : cents[i]), 0)
    cents[0] = toCents((units[0].price + units[0].temp) * ratio + (before + discount - spread / 100))
  }
  return cents.reduce((t, c) => t + c, 0)
}

/**
 * 一组菜按一个整单折扣算：{ total 应付, discount 折扣（正数）, discountable 能打折的菜的合计, ratio 折扣比例（老板密码用）, exceeds }。
 * 折扣串格式不对、百分比超过 100、或者有菜判断不了能不能打折，返回 null。
 * keepsLinePrice 只管挪到分单上的菜（moved = true），取自 loadSplitKeepsLinePrice
 */
export function calcBill (dishes, discountStr, flags, moved = true, keepsLinePrice = false) {
  const discount = parseDiscount(discountStr)
  if (!discount || (discount.percent && discount.value > 100)) return null
  const lines = dishes.map(d => billLine(d, flags, moved, keepsLinePrice))
  if (lines.includes(null)) return null
  // 差额补在单上第一份：分单按提交的顺序，主单在这里看不出先后，代金券都是后加的，排到最后
  if (!moved) lines.sort((a, b) => a.voucher - b.voucher)
  const signed = discountOf(lines, discount)
  const amount = Math.abs(signed)
  const discountable = lines.reduce((t, l) => t + (l.discountable ? l.unitCents * l.count : 0), 0) / 100
  return {
    total: totalOf(lines, signed) / 100,
    discount: amount,
    discountable,
    ratio: discount.percent ? discount.value / 100 : (amount === 0 ? 0 : amount / discountable),
    exceeds: amount > discountable + 0.005
  }
}

/**
 * 能不能按这个折扣分单，不能就返回要提示的文案 key。
 * split：分出去的菜。付款前再传 rest（留在主单上的菜）和 mainDiscountStr（主单的折扣），一起查主单那边
 */
export function splitDiscountProblem ({ split, rest, discountStr, mainDiscountStr, flags, keepsLinePrice }) {
  const parsed = parseDiscount(discountStr)
  if (!parsed || (parsed.percent && parsed.value > 100)) return 'SplitDiscountInvalid'
  const bill = calcBill(split, discountStr, flags, true, keepsLinePrice)
  if (!bill) return 'SplitDiscountDishUnknown'
  if (bill.exceeds) return 'SplitDiscountExceedsSplitTotal'
  if (bill.total < 0) return 'SplitDiscountNegativeTotal'
  if (!rest) return null
  // 没有菜留在主单上就成了整桌结账，门店不认分单折扣
  if (rest.length === 0) return 'SplitDiscountAllDishes'
  // 主单是固定金额：折扣全部留在剩下的菜上，剩下的菜不够减门店会拒绝
  const main = parseDiscount(mainDiscountStr)
  if (main && !main.percent && main.value > 0) {
    const restBill = calcBill(rest, mainDiscountStr, flags, false)
    if (!restBill) return 'SplitDiscountDishUnknown'
    if (restBill.exceeds) return 'MainDiscountExceedsRemaining'
  }
  return null
}
