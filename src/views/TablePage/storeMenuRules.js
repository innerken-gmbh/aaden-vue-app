/**
 * 门店菜单数据本身的规则（POS-1108）：开价菜、哪些消费类型能改成自助。
 * 收银端的菜和消费类型都从门店本机读，口径以门店 PHP 为准，出处写在各函数上。
 */

/**
 * 开价菜：菜号区分大小写包含 "ea"。照门店 PHP 加菜算价的路径（CommonOrderUtils.php
 * str_contains($dish_info['code'], 'ea')，按传进来的价格记），收银端照它弹开价 / 称重 / 押金框。
 * PHP 其他路径用的是开头为 ea（打印 Utils.php str_starts_with($info['code'], 'ea')、超市模式 Dishes.php），
 * 现有门店的开价菜都是 ea 开头，两种写法结果一样。
 */
export function isOpenPriceDish (code) {
  return (code ?? '').includes('ea')
}

/**
 * 能改成自助的消费类型：1 店内、5 扫码，其余（外带 2、自助 / 火锅类型）不能。
 * 照抄门店 PHP 改自助的检查：DineAdjustOrder.php DINE_ADJUST_A_LA_CARTE_TYPES = [1, 5]、
 * Complex.php 改自助前的「Nur In-Haus oder Scan Bestellung ist veränderbar」。
 */
export function canChangeToBuffet (consumeTypeId) {
  return [1, 5].includes(parseInt(consumeTypeId))
}
