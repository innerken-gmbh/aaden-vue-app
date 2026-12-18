import { collection, deleteDoc, getDocs } from 'firebase/firestore'
import { db } from '@/firebase'
import GlobalConfig from '@/oldjs/LocalGlobalSettings'
import hillo from 'hillo'

const cartFireStoreName = 'qr-cart'

export function getCollectionRef (tableName) {
  return collection(db, cartFireStoreName, GlobalConfig.DeviceId.toString(), tableName)
}

export async function clearGlobalCart (tableName) {
  try {
    (await getDocs(getCollectionRef(tableName))).docs.forEach(it => deleteDoc(it.ref))
  } catch (e) {
    console.log(e)
  }
}

// 会话级缓存（按 DeviceId）：该请求走外网，DNS 异常时可能十几秒才返回
const activeCodesCache = new Map()

export async function getActiveCodes () {
  const deviceId = GlobalConfig.DeviceId.toString()
  if (activeCodesCache.has(deviceId)) return activeCodesCache.get(deviceId)
  const codes = await hillo.get('https://cloud-v2.aaden.io/subscriptions/activeProductCodes/' + deviceId)
  const result = codes ?? []
  activeCodesCache.set(deviceId, result)
  return result
}
