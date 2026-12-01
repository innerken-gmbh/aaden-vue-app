import { AadenBaseConfig } from 'aaden-base-model/lib/AadenSettingManager'
import i18n from '@/i18n'

import dayjs from 'dayjs'
import { goHome } from '@/oldjs/StaticModel'
import { getAdminSettingConfig } from '@/api/api'
import IKUtils from 'innerken-js-utils'
import hillo from 'hillo'

const fix = require('@/assets/FixedConfig.json')
const defaultConfig = require('@/assets/AadenConfig.json')
let GlobalConfig = Object.assign({}, defaultConfig, fix)

export let NeededKeys = []

/**
 * 门店后端地址（协议 + 主机，不带结尾斜杠），所有拼门店地址的地方都用它：
 * - Base 已经带了 http:// 或 https://：原样用，不再加前缀（以前会拼成 http://https//…）；
 * - 不带协议：页面是 https（线上 app.aaden.io）就用 https，否则照旧 http（桌面版 app://、本机 http、局域网都不变）。
 * https 页面上 Base 是局域网 IP 时本来就连不了（证书 / 混合内容），这里不特殊处理
 */
export function storeOrigin (base = GlobalConfig.Base) {
  const b = String(base ?? '').trim().replace(/\/+$/, '')
  if (/^https?:\/\//i.test(b)) return b
  const https = typeof location !== 'undefined' && location.protocol === 'https:'
  return (https ? 'https://' : 'http://') + b
}

/** Base 去掉协议和结尾斜杠，给只要主机名的地方（传给后台页面的 ?Base=） */
export function storeHost (base = GlobalConfig.Base) {
  return String(base ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '')
}

export async function loadConfig () {
  try {
    GlobalConfig = Object.assign(GlobalConfig, await AadenBaseConfig(defaultConfig), fix)
    NeededKeys = GlobalConfig.neededKeys
    GlobalConfig.getBaseUrl = function () {
      return storeOrigin() + '/'
    }
    hillo.initial(GlobalConfig.getBaseUrl() + 'PHP/')
    GlobalConfig.startUpTimestamp = dayjs().utcOffset()
    refreshGetter()
    window.Config = GlobalConfig
    console.log(GlobalConfig.lang)
  } catch (e) {
    console.log(e)
  }
}

export async function getAdminSetting () {
  const settingsConfig = [
    { key: 'searchIncludesCode', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    { key: 'openCashBoxByPw', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    { key: 'deleteOneKeys', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    {
      key: 'activeReservation',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp,Reservation'
    },
    { key: 'closePlaySound', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    {
      key: 'useTableColorSetting',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp',
      configKey: 'userTableColor'
    },
    {
      key: 'usefulKey',
      defaultValue: 'E,F,B,R',
      value: 'E,F,B,R',
      type: 'string',
      options: '',
      tagList: 'basic,FrontApp'
    },
    {
      key: 'discountWithPassword',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp'
    },
    { key: 'hideDiscountBtn', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    {
      key: 'bigDiscountRatio',
      defaultValue: '0.7',
      value: '0.7',
      type: 'string',
      options: '',
      tagList: 'basic,FrontApp'
    },
    { key: 'googleMapCountry', defaultValue: 'DE', value: 'DE', type: 'string', options: '', tagList: 'basic,FrontApp' },
    { key: 'escBackToHome', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    { key: 'enterToOrder', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    { key: 'defaultPassword', defaultValue: '111', value: '111', type: 'string', options: '', tagList: 'basic,FrontApp' },
    { key: 'numberFirst', defaultValue: '0', value: '0', type: 'boolean', options: '', tagList: 'basic,FrontApp' },
    {
      key: 'language',
      defaultValue: 'de',
      value: 'de',
      type: 'string',
      options: '',
      tagList: 'basic,FrontApp',
      configKey: 'lang'
    },
    {
      key: 'printZwichenBonWithTakeawayOrder',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp'
    },
    {
      key: 'jumpToHomeWhenOrder',
      defaultValue: '1',
      value: '1',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp'
    },
    {
      key: 'returnDishWithoutPassword',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp'
    },
    {
      key: 'hideOrderWithoutPrintBtn',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp'
    },
    {
      key: 'tableDisplayKeys',
      defaultValue: 'createTimestamp|servantName',
      value: 'createTimestamp|servantName',
      type: 'string',
      options: '',
      tagList: 'basic,FrontApp'
    },
    {
      key: 'showFreeDish',
      defaultValue: '0',
      value: '0',
      type: 'boolean',
      options: '',
      tagList: 'basic,FrontApp'
    }
  ]

  const results = await Promise.all(
    settingsConfig.map(setting =>
      getAdminSettingConfig(
        setting.key,
        setting.value,
        setting.defaultValue,
        setting.type,
        setting.options,
        setting.tagList
      )
    )
  )
  results.forEach((result, index) => {
    const setting = settingsConfig[index]
    const configKey = setting.configKey || setting.key

    if (setting.key === 'activeReservation') {
      GlobalConfig[configKey] = result === '1'
    } else if (setting.key === 'tableDisplayKeys') {
      GlobalConfig[configKey] = result.split('|')
    } else {
      GlobalConfig[configKey] = result
    }
  })
  console.log(GlobalConfig, 'config')
}

export function refreshGetter () {
  GlobalConfig.getTableInfoKeys = () => {
    return GlobalConfig.tableInfoDisplayOrder
      ? GlobalConfig.tableInfoDisplayOrder.split(',')
      : GlobalConfig.tableInfoKeys
  }
}

window.useCurrentConfig = useCurrentConfig
window.hardReload = hardReload
window.setDeviceId = setDeviceId

export function isWeb () {
  return !process.env.IS_WEB
}

export function reload () {
  if (!isWeb()) {
    const { ipcRenderer } = require('electron')
    ipcRenderer.send('reload')
  } else {
    window.location.reload(true)
  }
}

export async function useCurrentConfig () {
  await goHome()
  setTimeout(() => {
    GlobalConfig.useCurrentConfig(GlobalConfig)
  }, 400)
}

export function hardReload () {
  GlobalConfig.hardReload()
}

export function setDeviceId (id) {
  GlobalConfig.updateSettings('DeviceId', id)
  reload()
}

export async function changeLanguage (lang) {
  const l = lang.toLowerCase()
  const backServerLang = ['de', 'zh', 'en']
  if (backServerLang.includes(l)) {
    GlobalConfig.updateSettings('lang', l)
  } else {
    GlobalConfig.updateSettings('lang', 'de')
  }
  i18n.locale = l
  await IKUtils.wait(50)
}

export default GlobalConfig
