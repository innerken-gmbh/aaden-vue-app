<template>
  <v-dialog
      max-width="400px"
      v-model="realShow"
  >
    <v-card>
      <v-toolbar
          tile
          color="primary"
          dark
          elevation="0"
      >
        <v-toolbar-title> {{ $t('PleaseEnterDiscount2') }}</v-toolbar-title>
      </v-toolbar>
      <v-card-text>
        <v-text-field
            :label="$t('AmountOrPercentage')"
            :error-count="inputTips.length"
            :messages="inputTips"
            v-model="localDiscountStr"
        ></v-text-field>
      </v-card-text>
      <v-card-actions>
        <div class="d-flex flex-wrap">
          <template v-for="d in predefinedDiscount">
            <v-btn
                @click="submitDiscount(d)"
                :key="d"
            >-{{ d.replace('p', '%') }}
            </v-btn>
          </template>
        </div>
        <v-spacer></v-spacer>
      </v-card-actions>
      <keyboard-layout
          :keys="keyboardLayout"
          @input="numberInput"
      />
    </v-card>
  </v-dialog>
</template>

<script>
import hillo from 'hillo'
import GlobalConfig from '@/oldjs/LocalGlobalSettings'
import { loadingComplete } from '@/oldjs/common'
import KeyboardLayout from '@/components/Base/Keyboard/KeyboardLayout'
import { sum } from 'lodash-es'
import DishDocker from 'aaden-base-model/lib/Models/DishDocker'
import IKUtils from 'innerken-js-utils'
import { optionalAuthorizeAsync } from '@/oldjs/api'

const keyboardLayout =
    [

      '7', '8', '9', 'C',
      '4', '5', '6', '',
      '1', '2', '3', '$',
      'mdi-close-box', '0', '.', '%'
    ]

export default {
  name: 'discountDialog',
  components: { KeyboardLayout },
  props: {
    discountModelShow: {
      default: false
    },
    id: {},
    initialUI: {
      default: () => () => {
      }
    },
    totalPriceWithoutAnyDiscount: {},
    totalPrice: {},
    orderId: {},
    dishesItems: {},
    useDishesDiscount: {
      style: Boolean,
      default: false
    },
    discountRatio: {
      default: 0
    },
    // 选中的行里有几行是活动行：单菜打折不打它们（POS-1131），框里提示一句
    skippedPromoCount: {
      default: 0
    },
    // 分单时给分出去的部分整单打折（POS-1258）：只把折扣串交给 submitSplitDiscount，不发请求，结账时一起传给门店
    splitMode: {
      type: Boolean,
      default: false
    },
    // 收下分单折扣（null = 取消分单折扣），返回 false 表示没收下（金额不对、没输老板密码），框不关
    submitSplitDiscount: {
      type: Function,
      default: async () => false
    },
    // 分单打折打开时先填上的折扣（主单是百分比时就是它，店员可以改）
    initialDiscountStr: {
      default: ''
    }
  },
  data: function () {
    return {
      localDiscountStr: '',
      localDiscountType: '',
      predefinedDiscount: [],
      keyboardLayout
    }
  },
  methods: {
    numberInput (key) {
      if (this.localDiscountStr == null) {
        this.localDiscountStr = ''
      }
      switch (key) {
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
        case '7':
        case '8':
        case '9':
        case '0':
        case '.':
          this.localDiscountStr += key
          break
        case 'mdi-close-box':
          this.realShow = false
          break
        case '%':
          this.localDiscountType = 1
          this.submitDiscount()
          break
        case '$':
          this.localDiscountType = 0
          this.submitDiscount()
          break
        case 'C':
          this.localDiscountStr = ''
          break
      }
    },
    async getAllPredefinedDiscount () {
      this.predefinedDiscount = (await GlobalConfig.getSettings('predefinedDiscount') ?? '').split(',').filter(t => t !== '')
      // console.log(this.predefinedDiscount, 'Discount')
    },
    async addNewPredefinedDiscount (str) {
      await this.getAllPredefinedDiscount()
      if (!this.predefinedDiscount.includes(str)) {
        this.predefinedDiscount.push(str)
        if (this.predefinedDiscount.length > 10) {
          this.predefinedDiscount.shift()
        }
        // console.log(this.predefinedDiscount.join(','))
        GlobalConfig.updateSettings('predefinedDiscount', this.predefinedDiscount.join(','))
        this.getAllPredefinedDiscount()
      }
    },
    /** 分单打折：输入框空着按 $ / % 就是取消分单折扣；带着 10pk / 10pg 这种完整的折扣串按哪个键都原样用 */
    async submitSplit (discountStr) {
      const input = String(discountStr ?? this.localDiscountStr ?? '').trim()
      const str = discountStr == null && this.localDiscountType === 1 && !input.includes('p') ? input + 'p' : input
      if (!(await this.submitSplitDiscount(input === '' ? null : str))) return
      if (input !== '') await this.addNewPredefinedDiscount(str)
      this.realShow = false
    },
    async submitDiscount (discountStr = null) {
      if (this.splitMode) {
        await this.submitSplit(discountStr)
        return
      }
      if (discountStr == null) {
        discountStr = this.localDiscountStr + (this.localDiscountType === 1 ? 'p' : '')
      }
      const discountPattern = /^([0-9]+(\.[0-9]+)?)?((p)+([kg])?)?$/
      const priceBefore = this.dishesItems.length === 0 ? this.totalPriceWithSingle : this.totalPriceWithDiscount
      let priceAfter = priceBefore
      if (this.dishesItems.length > 0) {
        const subPrice = sum(this.dishesItems.map(it => DishDocker.calculateDiscountPrice(it.count *
            parseFloat(it.price), discountStr)))
        priceAfter = priceBefore - subPrice
      } else {
        priceAfter = DishDocker.calculatePriceWithDiscount(priceBefore, discountStr)
      }
      if (!discountPattern.test(discountStr)) {
        IKUtils.toast(this.$t('Error'), this.$t('error'))
        return
      }
      const realSubmitDiscount = async () => {
        await this.addNewPredefinedDiscount(discountStr)
        await this.sendDiscount(discountStr)
        this.localDiscountStr = ''
        this.localDiscountType = 0
      }
      const ratio = (priceBefore - priceAfter) / priceBefore
      if (ratio > 1) {
        IKUtils.showError(this.$t('DiscountShouldNotGreaterThanOriginalPrice'))
        return
      }
      const password = await optionalAuthorizeAsync('boss',
        GlobalConfig.bigDiscountRatio > 0 &&
          ratio > GlobalConfig.bigDiscountRatio,
        '',
        true, this.id)
      // 用户取消密码输入，不提交折扣
      if (password == null) {
        return
      }

      await realSubmitDiscount()
    },
    async sendDiscount (discountStr) {
      if (this.useDishesDiscount) {
        // 没有可以打折的行（选中的全是活动行）就不发请求
        if (this.dishesItems.length === 0) return
        const res = await hillo.post('Dishes.php?op=setDiscountToDishes', {
          discountStr: discountStr,
          orderId: this.orderId,
          dishes: JSON.stringify(this.dishesItems)
        })
        if (res) {
          loadingComplete()
          this.initialUI()
        }
      } else {
        await hillo.post('Complex.php?op=setDiscount', {
          tableId: this.id,
          discountStr
        })
        this.initialUI()
      }
    }
  },

  watch: {
    realShow (val) {
      if (val) {
        this.getAllPredefinedDiscount()
      }
      this.localDiscountStr = ''
      this.localDiscountType = 0
      // 分单打折：先填上主单的百分比或上次设的值，店员按 % / $ 确认或改。k / g（只打酒水以外 / 只打酒水）连着 p 一起留着
      const initial = String(this.initialDiscountStr ?? '')
      if (val && this.splitMode && initial !== '') {
        this.localDiscountStr = /p[kg]$/.test(initial) ? initial : initial.replace('p', '')
        this.localDiscountType = initial.includes('p') ? 1 : 0
      }
    }
  },
  computed: {
    /**
     * 输入框下面的小字：原来的用法提示一直在；选中的行里有活动行时再加一行「活动价的菜已跳过」（POS-1131）。
     * 两行都放在输入框自己的提示区里（error-count 跟着行数，不然 Vuetify 只显示第一条）
     */
    inputTips () {
      const tips = [this.$t(this.splitMode ? 'SplitBillDiscountTips' : 'CashDiscountUseTips')]
      if (this.useDishesDiscount && this.skippedPromoCount > 0) tips.push(this.$t('PosPromoDishDiscountSkipped'))
      return tips
    },
    realShow: {
      get: function () {
        return this.discountModelShow
      },
      set: function (val) {
        this.$emit('visibility-changed', val)
      }
    },
    totalPriceNoDiscount () {
      return sum([...this.totalPriceWithoutAnyDiscount, ...this.dishesItems].map(it => parseFloat(it.price) * it.count))
    },
    totalPriceWithDiscount () {
      return sum([...this.dishesItems].map(it => parseFloat(it.price) * it.count * (1 - this.discountRatio))).toFixed(2)
    },
    totalPriceWithSingle () {
      return sum([...this.totalPriceWithoutAnyDiscount, ...this.dishesItems]
        .map(it => parseFloat(it.realPrice) * it.count))
    }
  }
}
</script>

<style scoped>

</style>
