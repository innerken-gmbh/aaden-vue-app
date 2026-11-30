<template>
  <iframe
    width="100%"
    :src="'http://'+Config.Base+'/'+endPoint+'/?Base='+Config.Base+'&lang='+Config.lang+'&chaos='+Config.startUpTimestamp"
    style="height: 100vh"
  />
</template>

<script>
import GlobalConfig from '@/oldjs/LocalGlobalSettings'

export default {
  name: 'BossPage',
  data: function () {
    return {
      Config: GlobalConfig,
      // 和桌面收银（base1.0-rc 的 adminEndpoint）一样打开 AppCenter/Admin：
      // 根目录 /Admin 只有全量包才会更新，门店上停在很老的构建（1311 是 2024-09 的），
      // 遇到新的支付方式 id 会整张表渲染失败（POS-1188）。
      endPoint: GlobalConfig.useEdgeAdmin ? 'Admin-Edge' : 'AppCenter/Admin'
    }
  }
}
</script>

<style scoped>

</style>
