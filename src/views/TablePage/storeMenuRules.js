/**
 * 门店菜单数据本身的规则（POS-1108）：开价菜、哪些消费类型能改成自助。
 * 权威是门店 PHP（收银端的菜和消费类型都从门店本机读）；云端同一套规则在 aaden-spring3-cloud-service 的
 * menumirror/MenuRules（也是照抄 PHP），点菜平板在 menu-compose 的 StoreMenuRules。改这里要几处一起改。
 */

/**
 * 开价菜：菜号区分大小写包含 "ea"。门店 PHP 加菜时按它直接用传进来的价格
 * （CommonOrderUtils.php / Complex.php 的 str_contains($code, 'ea')），收银端照它弹开价 / 称重框。
 */
export function isOpenPriceDish (code) {
  return (code ?? '').includes('ea')
}

/**
 * 能改成自助的消费类型：1 店内、5 扫码，其余（外带 2、自助 / 火锅类型）不能。
 * 门店 PHP 改自助接口只允许这两种（Complex.php setOrderToBuffet 前的「Nur In-Haus oder Scan Bestellung ist veränderbar」）。
 */
export function canChangeToBuffet (consumeTypeId) {
  return [1, 5].includes(parseInt(consumeTypeId))
}
