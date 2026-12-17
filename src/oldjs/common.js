import Swal from 'sweetalert2'
import router from '../router'
import hillo from 'hillo'
import i18n from '../i18n'
import GlobalConfig, { storeHost, storeOrigin } from './LocalGlobalSettings'
import store from './../store'
import { clearAllTimer } from '@/oldjs/Timer'
import dayjs from 'dayjs'
import { optionalAuthorizeAsync } from '@/oldjs/api'
import IKUtils from 'innerken-js-utils'

const Config = GlobalConfig

export let TableId = null
const TOASTTIME = 700

export const consumeTypeList = []

export function tryToReport () {
  getData(storeOrigin() + '/PHP/AccessLog.php?op=reportStatus')
    .then(res => {
      if (res.status === 'good') {
        // console.info('reportGood', res)
      } else {
        console.error('reportBad', res)
      }
    }).catch(err => {
      console.error('reportBad', err)
    })
}

const lock = false

export async function getConsumeTypeList () {
  if (consumeTypeList.length === 0 && !lock) {
    const res = await hillo.get('Complex.php', {
      op: 'showAllConsumeTypeInfo',
      chaos: timeStampNow()
    })
    res.content.forEach(ct => {
      ct.name = getCurrentLangObj(ct.langs).name
      consumeTypeList.push(ct)
    })
  }
}

function getCurrentLangObj (langs) {
  return findNameByLang(Object.values(langs), GlobalConfig.lang)
}

function findNameByLang (langs, lang) {
  return langs?.find(l => l.lang.toUpperCase() === lang.toUpperCase()) ?? { name: '' }
}

export function findConsumeTypeById (id) {
  for (const i of consumeTypeList) {
    if (parseInt(i.id) === parseInt(id)) {
      return i
    }
  }
  return { name: '' }
}

export async function resetTableStatus (tableId) {
  return await hillo.get('Complex.php', {
    op: 'resetTableCallStatus',
    tableId: tableId,
    chaos: timeStampNow()
  })
}

export function jumpToTable (tableId, tableName) {
  resetTableStatus(tableId)
  const params = Object.assign({
    id: tableId.toString(),
    tableId,
    tableName
  })
  jumpTo('table', params)
}

export function setGlobalTableId (id) {
  TableId = id
}

// return password
export async function popAuthorize (type = '', force = false, tableId = null) {
  const typeIsBoss = type === 'boss'
  if (!force && ((typeIsBoss && !GlobalConfig.UseBossPassword) || (!typeIsBoss && !GlobalConfig.usePassword))) {
    return GlobalConfig.defaultPassword
  }
  return new Promise(resolve => {
    store.commit('START_AUTHORIZE', {
      typeIsBoss,
      force,
      tableId,
      resolve
    })
  })
}

export async function showTableSelector (filter = null, requiredTableKey = 'tableName') {
  return new Promise(resolve => {
    store.commit('START_TABLE_PICK', {
      tableFilter: filter,
      resolve,
      requiredTableKey
    })
  })
}

export async function openOrEnterTable (number) {
  try {
    const table = (await hillo.silentGet('Tables.php', { name: number })).content[0]
    await optionalAuthorizeAsync('', GlobalConfig.useEnterTablePermissionCheck,
      null, false, table.id)
    jumpToTable(table.id, table.name)
  } catch (e) {
    if (number.includes('.')) {
      const pw = await popAuthorize('')
      if (pw == null) return
      const res = (await forceOpenTable(number, pw)).content
      jumpToTable('' + res.tableId, res.tableName)
    } else {
      logErrorAndPop(e)
    }
  }
}

export async function forceOpenTable (tableName, pw) {
  return await hillo.post('Complex.php?op=forceOpenTable', {
    tableName,
    pw
  })
}

export async function informOpenTable (password = '', tableId,
  personCount = 1, childCount = 0) {
  try {
    await hillo.post('Complex.php?op=openTable', {
      tableId: tableId,
      pw: password,
      personCount: personCount,
      childCount: childCount
    })
  } catch (e) {
    console.log(e)
    logErrorAndPop(i18n.t('JSIndexRequestOutTableFailed') + e?.data?.info)
  }
}

export async function requestOutTable (pw = null) {
  const res = await hillo.post('Complex.php?op=openTakeawayTable', {
    pw: pw ?? Config.defaultPassword
  })
  if (goodRequest(res)) {
    jumpToTable(res.content.tableId, res.content.tableName)
  } else {
    console.log(res)
    logErrorAndPop(i18n.t('JSIndexRequestOutTableFailed') + res.info)
  }
}

export function showConfirmAsyn (str, title = i18n.t('AreYouSure')) {
  return Swal.fire({
    title: title,
    html: str,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#3085d6',
    cancelButtonColor: '#d33',
    confirmButtonText: i18n.t('yesIAm'),
    cancelButtonText: i18n.t('Cancel')
  })
}

/** timer：显示多久（毫秒），不传是平常的短提示 */
export function toast (str = 'Ok', callback, type, timer = TOASTTIME) {
  const Toast = Swal.mixin({
    toast: true,
    position: 'top',
    showConfirmButton: false,
    timer,
    timerProgressBar: true,
    onOpen: (toast) => {
      toast.addEventListener('mouseenter', Swal.stopTimer)
      toast.addEventListener('mouseleave', Swal.resumeTimer)
    },
    onAfterClose () {
      if (callback) {
        callback()
      }
    }
  })
  Toast.fire({
    title: str,
    icon: type
  })
}

export function loadingComplete () {
  toast(i18n.t('Loading SuccessFully'))
}

export function getData (url, data) {
//  console.log(url, data)
  url = new URL(url)
  const defaultData = {
    chaos: timeStampNow()
  }
  data = Object.assign(defaultData, data)
  url.search = url.search + '&' + new URLSearchParams(data).toString()
  return fetch(url).then(res => {
    return res.json().catch(err => {
      console.log(err, res, url)
    })
  })
}

export async function showInput (title, body = '', input = 'text', inputValue = '', allowEmpty = false) {
  const result = await Swal.fire({
    title: title,
    html: body,
    input: input,
    inputAttributes: {
      autocapitalize: 'off'
    },
    inputValue: inputValue,
    showCancelButton: true,
    confirmButtonText: i18n.t('Confirm'),
    showLoaderOnConfirm: true,
    preConfirm: (data) => {
      return !(!data && !allowEmpty)
    },
    allowOutsideClick: () => !Swal.isLoading()
  })
  if (result.value || allowEmpty) {
    return result.value
  } else {
    return false
  }
}

/**
 * @param {string} title
 * @param {string} input
 * @param {*} url
 * @param {string|number} dataName
 * @param {*} dataObj
 * @param {string} method
 * @param {boolean} allowEmpty
 * @param body
 * @param inputValue
 */
export async function fastSweetAlertRequest (title, input, url, dataName, dataObj, method = 'POST', allowEmpty = false, body = null, inputValue = '') {
  dataObj[dataName] = ''
  const callBack = function (method, data) {
    const request = method === 'POST' ? hillo.post : hillo.silentGet
    dataObj[dataName] = data
    return request(url, dataObj, { silent: true })
      .then(response => {
        return response
      })
      .catch(error => {
        Swal.showValidationMessage(`Request failed: ${error?.data?.info ?? 'Error'}`)
      })
  }

  const result = await Swal.fire({
    title: title,
    html: body,
    input: input,
    inputAttributes: {
      autocapitalize: 'off'
    },
    inputValue: inputValue,
    showCancelButton: true,
    confirmButtonText: i18n.t('Confirm'),
    cancelButtonText: i18n.t('Cancel'),
    showLoaderOnConfirm: true,
    preConfirm: (data) => {
      if (!data && !allowEmpty) {
        return false
      }
      return callBack(method, data)
    },
    allowOutsideClick: () => !Swal.isLoading()
  })
  if (result.value || allowEmpty) {
    result.value.originalData = dataObj[dataName]
    return result.value
  } else {
    return false
  }
}

export function toastError (str) {
  IKUtils.showError(str)
}

export function toManage () {
  oldJumpTo('admin/index.html', {
    DeviceId: GlobalConfig.DeviceId,
    lang: GlobalConfig.lang,
    Base: storeHost()
  })
}

export function goodRequest (res) { // Return Res.status==good
  return res.status !== undefined && res.status === 'good'
}

function timeStampNow () {
  return new Date().getTime()
}

export function remove (arr, index) {
  arr.splice(index, 1)
}

export function jumpTo (url, params) {
  clearAllTimer()
  if (router.currentRoute.name !== url || router.currentRoute.params !== params) {
    router.replace({
      name: url,
      params
    })
  }
}

export function oldJumpTo (url, params) {
  let nUrl = url
  console.log(params)
  if (params) {
    nUrl += '?'
    const paramArray = []
    for (const i of Object.keys(params)) {
      const param = i + '=' + params[i]
      paramArray.push(param)
    }
    nUrl += paramArray.join('&')
  }

  window.location.href = nUrl
}

export function showTime () {
  const date = dayjs()

  return date.format('MM-DD HH:mm')
}

export function logError (t) {
  //   M.toast({html: t, classes:'rounded', displayLength:3000});
  toastError(t)
  console.error(t)
}

export function logErrorAndPop (t) {
  console.log(t)
  const info = t?.data?.info
  toastError(info ?? t)
  console.error(t)
}

export function showTimedAlert (type, title, time = 1000, callback = null) {
  let timerInterval
  Swal.fire({
    title: title,
    allowOutsideClick: false,
    html: 'This window will close in <strong></strong> milliseconds.',
    timer: time,
    icon: type,
    onBeforeOpen: () => {
      Swal.showLoading()
      timerInterval = setInterval(() => {
        Swal.getContent().querySelector('strong').textContent = Swal.getTimerLeft()
      }, 100)
    },
    onDestroy () {
      clearInterval(timerInterval)
    }
  }).then((result) => {
    if (/* Read more about handling dismissals below */
      result.dismiss === Swal.DismissReason.timer) {
      if (callback) {
        callback()
      }
    }
  })
}

export async function reportToCloud (data) {
  const defaultData = {
    name: '', ip: '', uuid: '', version: '', frontendType: '', deviceId: ''
  }
  const {
    name,
    ip,
    uuid,
    version,
    frontendType,
    deviceId
  } = Object.assign({}, defaultData, data)
  const frontendLogDTO = {
    name,
    ip,
    uuid,
    version,
    frontendType,
    deviceId,
    timestamp: dayjs().valueOf(),
    ...electronPlatformAndChannel()
  }
  await hillo.jsonPost('https://cloud-v2.aaden.io/api/frontend-logs/save', frontendLogDTO)
}

// 桌面版在 Electron 里运行：Linux 是 snap，Windows 是 GitHub Releases 安装包
function electronPlatformAndChannel () {
  const nodeProcess = window.process
  if (!nodeProcess?.versions?.electron) {
    return { platform: 'web' }
  }
  if (nodeProcess.platform === 'win32') {
    return { platform: 'electron-win', channel: 'win-releases' }
  }
  return { platform: 'electron-linux', channel: nodeProcess.env?.SNAP ? 'snap-stable' : undefined }
}

// 桌面版主进程的自动更新状态（POS-130），写进云端设备事件
export function forwardDesktopUpdateEvents (deviceId) {
  if (!window.process?.versions?.electron || !deviceId) {
    return
  }
  const { ipcRenderer } = require('electron')
  ipcRenderer.on('update-event', (event, content) => {
    fetch('https://cloud-v2.aaden.io/deviceLog/createEvent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, content, type: '系统生成', operator: 'aaden-desktop' })
    }).catch(() => {})
  })
  ipcRenderer.send('update-event-ready')
}
