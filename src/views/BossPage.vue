<template>
  <iframe
      :src="iframeSrc"
      style="height: 100vh"
      width="100%"
  ></iframe>
</template>

<script>
import GlobalConfig, { storeHost, storeOrigin } from '@/oldjs/LocalGlobalSettings'
import { getCurrentDeviceId } from '@/api/VIPCard/VIPCloudApi'

export default {
  name: 'BossPage',
  data: function () {
    return {
      Config: GlobalConfig,
      endPoint: GlobalConfig.adminEndpoint,
      deviceId: null,
      base: GlobalConfig.Base
    }
  },
  props: {
    password: {}
  },
  computed: {
    iframeSrc () {
      // 结尾带 /：不带的话 Apache 先回 301 跳到带 / 的地址
      return storeOrigin(this.base) + '/' + this.endPoint + '/' +
          '?Base=' + storeHost(this.base) +
          '&chaos=' + this.Config.startUpTimestamp +
          '&pw=' + this.password
    }
  },
  async mounted () {
    this.base = GlobalConfig.Base
    this.deviceId = await getCurrentDeviceId()
  },
  async activated () {
    this.deviceId = await getCurrentDeviceId()
  }
}
</script>

<style scoped>

</style>
