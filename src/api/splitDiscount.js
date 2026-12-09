import hillo from 'hillo'
import i18n from '@/i18n'
import DishDocker from 'aaden-base-model/lib/Models/DishDocker'
import { round } from 'lodash-es'

/**
 * 分单时给分出去的部分单独打整单折扣（POS-1195 / POS-1258）。
 * 门店 PHP 新版本在 Complex.php?op=capabilities 里回 splitDiscount: true；老 PHP 没有这个 op，就不显示入口，
 * 分单照旧（不传 splitDiscountStr，老 PHP 也不认它）。
 */
let supported = null
export async function isSplitDiscountSupported () {
  if (supported === null) {
    supported = hillo.silentGet('Complex.php', { op: 'capabilities' })
      .then(res => res?.content?.splitDiscount === true)
      .catch(() => false)
  }
  const ok = await supported
  // 没拿到（门店没连上、老版本）下次进点菜页再问一次：门店升级以后不用重启收银机
  if (!ok) supported = null
  return ok
}

/** 分出去的部分按自己的折扣算出的应付（和门店 PHP 一样：减金额直接减，百分比按比例） */
export function splitPriceWithDiscount (total, splitDiscountStr) {
  return round(DishDocker.calculatePriceWithDiscount(total, splitDiscountStr), 2)
}

/** 折扣串给人看：10p → -10%，5 → -5 */
export function splitDiscountLabel (discountStr) {
  return '-' + String(discountStr ?? '').replace('p', '%')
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
