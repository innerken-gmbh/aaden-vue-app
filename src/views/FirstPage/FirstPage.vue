<template>
  <div>
    <v-app-bar
        class="pt-1"
        color="transparent"
        dark
        elevation="0"
        height="56"
    >
      <restaurant-logo-display></restaurant-logo-display>
      <v-spacer></v-spacer>
      <v-item-group
          v-model="currentView"
          class="align-self-center"
          mandatory
          style="width: max-content"
      >
        <div style="display: grid;grid-gap: 8px;grid-auto-flow: column">
          <v-item #default="{active,toggle}">
            <div
                :class="active?' active':''"
                class="navigationPillItem"
                @click="toggle"
            >
              <v-icon left>mdi-silverware</v-icon>
              {{ $t('DineIn') }}
              <trailing-number>
                {{ activeList.length }}
              </trailing-number>
            </div>
          </v-item>
          <v-item #default="{active,toggle}">
            <div
                :class="active?' active':''"
                class="navigationPillItem"
                @click="toggle"
            >
              <v-icon left>mdi-truck-fast</v-icon>
              {{ $t('PickUpAndDeliveryService') }}
              <trailing-number>
                {{ takeawayList.length }}
              </trailing-number>
            </div>
          </v-item>
          <v-item #default="{active,toggle}">
            <div
                :class="active?' active':''"
                class="navigationPillItem"
                @click="toggle"
            >
              <v-icon left>mdi-account</v-icon>
              <span style="padding: 2px 4px">{{ $t('Employees') }}</span>
            </div>
          </v-item>
        </div>
      </v-item-group>
      <v-spacer></v-spacer>
      <div
          class="d-flex align-center justify-end"
          style="min-width: 200px"
      >
        <v-btn
            v-if="dineOpenVisible.length > 0 || dineManualChecks.length > 0"
            :color="dineOpenVisible.length > 0 ? 'amber darken-2' : 'error'"
            class="mr-2 dineOpenPill"
            depressed
            rounded
            small
            @click="SHOW_DINE_OPEN_LIST(true)"
        >
          <v-icon left small>{{ dineManualChecks.length > 0 ? 'mdi-alert-circle' : 'mdi-table-chair' }}</v-icon>
          {{ $t('DineOpenRequests') }} {{ dineOpenVisible.length }}
        </v-btn>
        <div>
          <time-display></time-display>
        </div>
        <v-btn
            icon
            @click="checkStaffStatus"
        >
          <v-icon>mdi-cards</v-icon>
        </v-btn>
        <v-btn
            icon
            @click="openDrawerWithPW"
        >
          <v-icon>mdi-lock-open</v-icon>
        </v-btn>
        <language-switcher
            :active="changeLanguage"
            :current-locale-code="currentLocaleCode"
            :locales="localeList"
            @language-change="changeLanguage"
        />
      </div>
    </v-app-bar>

    <v-card
        class="mt-2"
        color="transparent"
        elevation="0"
        height="calc(100vh - 64px)"
        rounded
    >
      <v-card style="border-radius: 12px 12px 0px 0px !important;overflow: hidden">
        <v-tabs-items
            v-model="currentView"
            touchless
        >

          <!--        堂食-->
          <v-tab-item style="position: relative">
            <table-blue-print
                :out-side-table-list="tableList"
                @need-refresh="slowRefreshTable"
                @table-clicked="tableClicked"
            />
          </v-tab-item>
          <!--      外卖-->
          <v-tab-item>
            <div
                class="pa-4 grey lighten-4"
                style="display: grid;grid-template-columns: repeat(4,calc(25% - 12px));
        height: 100%;grid-gap: 16px;"
            >
              <v-card
                  class="pa-4 d-flex flex-column"
                  color="grey lighten-3"
                  elevation="0"
                  height="calc(100vh - 96px)"
                  style="border-radius: 12px"
                  width="100%"
              >
                <div class="text-subtitle-2">{{ $t('NotReceivedOrders') }}
                  <trailing-number>
                    {{ notAccepted.length }}
                  </trailing-number>
                </div>
                <div
                    class="mt-4"
                    style="display: grid;grid-gap: 12px;overflow-y: scroll;
                    max-height:calc(100vh - 150px) ;"
                >
                  <takeaway-order-item
                      v-for="t in notAccepted"
                      :key="t.tableName"
                      :big-card="true"
                      :table-info="t"
                      @accept="acceptOrder"
                      @address="showAddress"
                      @click="openOrEnterTable(t.tableName)"
                      @reject="rejectOrder"
                  />
                </div>

              </v-card>
              <v-card
                  class="pa-4 d-flex flex-column"
                  color="grey lighten-3"
                  elevation="0"
                  height="calc(100vh - 96px)"
                  style="border-radius: 12px"
                  width="100%"
              >
                <div class="text-subtitle-2">{{ $t('ReceivedOrders') }}
                  <trailing-number>
                    {{ accepted.length }}
                  </trailing-number>
                </div>
                <div
                    class="mt-4"
                    style="display: grid;grid-gap: 12px;overflow-y: scroll;
                    max-height:calc(100vh - 150px) ;"
                >
                  <takeaway-order-item
                      v-for="t in accepted"
                      :key="t.tableName"
                      :big-card="true"
                      :table-info="t"
                      @address="showAddress"
                      @checkout="checkoutForTable(t.tableId,t.totalPrice)"
                      @click="openOrEnterTable(t.tableName)"
                      @click-ok="updateStatus(t.id)"
                  />
                </div>

              </v-card>
              <v-card
                  class="pa-4"
                  color="grey lighten-3"
                  elevation="0"
                  height="calc(100vh - 96px)"
                  style="border-radius: 12px"
              >
                <div class="text-subtitle-2">{{ $t('CanBePickedUp') }}
                  <trailing-number>{{ picked.length }}</trailing-number>
                </div>
                <div
                    class="mt-4"
                    style="display: grid;grid-gap: 12px;overflow-y: scroll;
                    max-height:calc(100vh - 150px) ;"
                >
                  <takeaway-order-item
                      v-for="t in picked"
                      :key="t.tableName"
                      :big-card="true"
                      :table-info="t"
                      @address="showAddress"
                      @checkout="checkoutForTable(t.tableId,t.totalPrice)"
                      @click="openOrEnterTable(t.tableName)"
                  />
                </div>

              </v-card>
              <div
                  class="d-flex flex-column"
                  style="height: calc(100vh - 96px)"
              >
                <v-card
                    class="pa-4"
                    color="success"
                    dark
                    elevation="0"
                    style="border-radius: 12px"
                    @click="takeawayClicked"
                >
                  <div class="text-subtitle-2 d-flex align-center">
                    <v-icon class="mr-2">mdi-truck-fast</v-icon>
                    {{ $t('AddTakeawayOrders') }}
                    <v-spacer></v-spacer>
                    <v-icon>mdi-plus</v-icon>
                  </div>

                </v-card>

                <v-card
                    class="pa-4 mt-4"
                    color="white"
                    elevation="0"
                    style="border-radius: 12px"
                >
                  <div class="text-subtitle-2 d-flex">{{ $t('TakeawayWebsiteSetting') }}
                    <v-spacer></v-spacer>
                    <template v-if="loading">
                      <v-progress-circular indeterminate></v-progress-circular>
                    </template>
                    <template v-else>
                      <v-chip
                          class="ml-2 d-flex align-center"
                          color="white"
                          label
                          small
                      >
                        <v-icon
                            color="success"
                            left
                        >mdi-checkbox-marked-circle
                        </v-icon>
                        <span>
                  {{ $t('Synchronized') }}
                             </span>
                      </v-chip>
                    </template>
                  </div>
                  <div class="text-body-1">
                    <div class="py-2 mt-4 d-flex align-center">
                      <div>
                        {{ $t('AcceptExternalOrders') }}
                        <div class="caption">
                          {{ $t('IfThisOptionIsTurnedOffTheTakeawaySiteWillBeTemporarilyClosed') }}
                        </div>
                      </div>

                      <v-spacer></v-spacer>
                      <v-switch
                          v-model="takeawayEnabled"
                          class="mt-0"
                          :disabled="switchDisabled"
                          hide-details
                      ></v-switch>
                    </div>
                    <v-btn :loading="loading" @click="saveTakeawayInfo" elevation="0" width="100%">{{ $t('save') }}
                    </v-btn>
                  </div>

                </v-card>

                <v-card
                    class="pa-4 flex-grow-1 mt-4"
                    color="grey lighten-3"
                    elevation="0"
                    style="border-radius: 12px"
                >
                  <div class="text-subtitle-2">{{ $t('NonTodayOrders') }}
                    <trailing-number>
                      0
                    </trailing-number>
                  </div>

                </v-card>
              </div>

            </div>

          </v-tab-item>
          <!--      跑堂-->
          <v-tab-item>
            <v-card
                v-dragscroll
                class="flex-grow-1 d-flex"
                color="#f5f6fa"
                height="calc(100vh - 64px)"
                style="overflow: scroll"
            >
              <template v-for="servant in servantWithTable">
                <v-card
                    :key="servant.id"
                    color="transparent"
                    elevation="0"
                    height="calc(100vh - 64px);"
                >
                  <v-toolbar
                      class="flex-grow-0 ml-1 mb-1 mt-1"
                      color="blue lighten--4"
                      dark
                      dense
                      elevation="0"
                      style="width: 196px;"
                  >
                    <v-toolbar-title
                        class="d-flex align-center"
                        style="width: 100%"
                    >
                      <div>{{ servant.name }}</div>
                    </v-toolbar-title>
                  </v-toolbar>
                  <div
                      v-dragscroll
                      style="height: calc(100vh - 120px);overflow: scroll;display: grid;grid-auto-rows: 64px;
                 grid-template-columns: 100%;grid-gap: 4px"
                  >
                    <template v-for="table in servant.tables">
                      <table-list-item
                          :consume-type-ids="consumeTypeIds"
                          :key="table.id"
                          :table-info="table"
                          @click="openOrEnterTable(table.tableName)"
                      >
                      </table-list-item>
                    </template>
                  </div>

                </v-card>

              </template>
            </v-card>
            <v-card
                class="pa-2"
                style="position: fixed;right: 0;bottom:0;width: 320px;z-index: 15"
            >
              <v-text-field
                  v-model="buffer"
                  :append-icon="showKeyboard?'mdi-keyboard-close':'mdi-keyboard'"
                  :autofocus="Config.getFocus"
                  :placeholder=" $t('EnterTableNumber')"
                  class="ma-2 pt-1"
                  hide-details
                  style="font-size: 24px"
                  @click:append="showKeyboard=!showKeyboard"
              />
              <keyboard-layout
                  v-if="showKeyboard"
                  :keys="keyboardLayout"
                  @input="numberInput"
              />
            </v-card>
          </v-tab-item>
          <!--        预定-->

        </v-tabs-items>
        <v-card
            v-if="buffer"
            class="pa-4"
            style="position:fixed;top: 0;right: 0;
            margin: auto;
            left: 0;bottom: 0;
            min-width: 300px;
            max-width:calc(100vw - 200px);
            text-align: center;
            border-radius: 12px;
            z-index: 15;width: fit-content;height: fit-content"
        >
          <div>
            <h1>{{ buffer }}</h1>
          </div>
          <div
              class="text-caption text--secondary"
              style="font-size: 14px !important;"
          >
            {{ $t('PressESCToEnterWindow') }}<br>
            {{ $t('PressESCToCloseWindow') }}
          </div>

        </v-card>

      </v-card>

    </v-card>
    <v-dialog v-model="showServantStatus" max-width="800px">
      <v-card
          class="text-body-1 pa-6"
          elevation="0"
          style="overflow: visible;">
        <div class="d-flex  mb-4">
          <div class="text-h5 font-weight-bold">
            {{ restaurantInfo?.displayName }}
          </div>
          <v-spacer/>
          <div>
            <v-btn
                icon
                @click="showServantStatus = false"
            >
              <v-icon large>
                mdi-close
              </v-icon>
            </v-btn>
          </div>
        </div>
        <div class="mt-8" style="display: grid;
                    grid-auto-rows:200px;
                    grid-template-columns: repeat(5,minmax(0,1fr));
                    grid-gap: 12px">
          <v-card v-for="item in servantList"
                  :key="item.id"
                  class="d-flex flex-column text-body-1"
                  color="grey lighten-2"
                  elevation="0" outlined @click="changeWorkStatus(item)">
            <v-img :src="checkStaffPhoto(item.photo) ? photoPath(item.photo) : defaultStaffImg"></v-img>
            <div v-if="item.clockedIn" class="d-flex justify-center align-center text-h5"
                 style="background-color: green; color: white">{{ item.name }}
            </div>
            <div v-else class="d-flex justify-center align-center text-h5">{{ item.name }}</div>
          </v-card>
        </div>
      </v-card>
    </v-dialog>
    <v-dialog v-model="staffChangeWorkStatus" max-width="400px">
      <v-card class="pa-4">
        <div class="d-flex align-center justify-center">
          <v-spacer></v-spacer>
          <v-btn icon @click="staffChangeWorkStatus = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </div>
        <template v-if="!servant?.clockedIn">
          <div class="d-flex mt-4 justify-center align-center">
            <v-text-field v-model="note" :placeholder="$t('note')" hide-details outlined/>
          </div>
          <div class="d-flex align-center justify-center mt-4">
            <v-btn :loading="staffBtnLoading" class="success" width="100%" @click="gotoWork">{{ $t('checkIn') }}</v-btn>
          </div>
        </template>
        <template v-else>
          <div v-for="item in servantWorkInfo" :key="item.id">
            <div class="d-flex mt-2">
              <div>{{ item.display }}:</div>
              <v-spacer></v-spacer>
              <div>{{ item.value }}</div>
            </div>
          </div>
          <div class="d-flex mt-4 justify-center align-center">
            <v-text-field v-model="note" :placeholder="$t('note')" hide-details outlined/>
          </div>
          <div class="d-flex align-center justify-center mt-8">
            <v-btn :loading="staffBtnLoading" class="success" width="100%" @click="endWorks">{{
                $t('checkOut')
              }}
            </v-btn>
          </div>
        </template>
      </v-card>
    </v-dialog>
    <v-dialog
        v-model="noNetwork"
        fullscreen
    >
      <v-card tile>
        <v-card
            class="pa-4"
            height="100vh"
            width="100vw"
        >
          <no-content-display
              :desc="$t('CheckNetworkOrCallCustomerService')"
              :title="$t('NoConnectionLocalOrRemote')"
              icon="mdi-wifi-sync"
          >
            <v-btn
                class="mt-4"
                elevation="0"
                @click="reload"
            >
              <v-icon left>mdi-refresh</v-icon>
              {{ $t('reload') }}
            </v-btn>
            <div class="mt-4 text-body-2">
              Current setting IP: {{ Config && Config.Base ? Config.Base : 'N/A' }}
            </div>
            <v-btn
                class="mt-2"
                elevation="0"
                text
                small
                color="grey darken-1"
                @click="openResetIpDialog"
            >
              <v-icon left small>mdi-cog-refresh</v-icon>
              Reset IP
            </v-btn>
          </no-content-display>
        </v-card>
      </v-card>
    </v-dialog>
    <v-dialog
        v-model="showAddressDialog"
        max-width="400"
    >
      <v-card
          class="pa-4"
          rounded="lg"
      >
        <addresses-card
            v-if="currentAddress"
            :raw-address-info="currentAddress"
        ></addresses-card>
      </v-card>

    </v-dialog>

    <!-- Reset IP Dialog -->
    <v-dialog
        v-model="showResetIpDialog"
        max-width="420"
    >
      <v-card class="pa-4" rounded="lg">
        <div class="text-h6 mb-2">Reset IP</div>
        <div class="text-body-2 mb-2">Enter the server IP or host (optionally with port), e.g. 192.168.1.100 or
          example.com:8080
        </div>
        <v-text-field
            v-model="newBaseInput"
            label="Server IP / Host"
            :error-messages="newBaseError ? [newBaseError] : []"
            hide-details="auto"
            outlined
            dense
        />
        <div class="d-flex justify-end mt-4">
          <v-btn text class="mr-2" @click="cancelResetIpDialog">Cancel</v-btn>
          <v-btn color="primary" @click="saveNewBase">Save</v-btn>
        </div>
      </v-card>
    </v-dialog>

  </div>
</template>

<script>
import { version } from '../../../package.json'
import { getConsumeTypeList, openOrEnterTable, popAuthorize, requestOutTable } from '@/oldjs/common'
import Swal from 'sweetalert2'
import { dragscroll } from 'vue-dragscroll'

import GlobalConfig, { changeLanguage } from '../../oldjs/LocalGlobalSettings'
import LanguageSwitcher from '@/views/Widget/LanguageSwitcher'

import { getServantList, getTableListWithCells, openDrawer } from '@/oldjs/api'

import { mapActions, mapGetters, mapMutations, mapState } from 'vuex'
import { TableFixedSectionId } from '@/api/tableService'

import {
  acceptOrder,
  forceGetSystemSetting,
  getBuffetPriceDishes,
  loadRestaurantInfo,
  readyToPick,
  rejectOrder,
  showSuccessMessage,
  syncTakeawaySettingToCloud,
  updateNewSetting
} from '@/api/api'
import { Remember } from '@/api/remember'
import KeyboardLayout from '@/components/Base/Keyboard/KeyboardLayout'
import TrailingNumber from '@/views/FirstPage/widget/TrailingNumber'
import TableBluePrint from '@/views/FirstPage/Table/Table/TableBluePrint'
import TimeDisplay from '@/components/Base/TimeDisplay'
import TakeawayOrderItem from '@/views/FirstPage/Table/Table/Item/TakeawayOrderItem'
import TableListItem from '@/views/FirstPage/Table/Table/Item/TableListItem'
import NoContentDisplay from '@/views/FirstPage/widget/NoContentDisplay.vue'
import { addToQueue } from '@/oldjs/poolJobs'
import { endWork, startWork } from '@/api/servantRecords'
import dayjs from 'dayjs'
import IKUtils from 'innerken-js-utils'
import RestaurantLogoDisplay from '@/components/RestaurantLogoDisplay.vue'
import { checkout } from '@/api/Repository/OrderInfo'
import AddressesCard from '@/views/TablePage/Address/AddressesCard.vue'
import { getRestaurantInfo } from '@/api/restaurantInfoService'
import store from '@/store'
import i18n, { localeMetaList } from '@/i18n'
import { uniq } from 'lodash'

const keyboardLayout =
    [
      '7', '8', '9', 'C',
      '4', '5', '6', 'mdi-cash-lock-open',
      '1', '2', '3', '',
      'W', '0', '.', 'OK'
    ]

export default {
  name: 'FirstPage',
  directives: {
    dragscroll
  },
  components: {
    AddressesCard,
    RestaurantLogoDisplay,
    NoContentDisplay,
    KeyboardLayout,
    TakeawayOrderItem,
    TrailingNumber,
    TableListItem,
    TableBluePrint,
    TimeDisplay,
    LanguageSwitcher
  },
  props: {
    refresh: {
      type: Number
    }
  },
  data: function () {
    return {
      switchDisabled: false,
      staffBtnLoading: false,
      staffChangeWorkStatus: false,
      clockStatus: false,
      note: '',
      servantWorkStatus: null,
      servant: {},
      showServantStatus: false,

      noNetwork: false,
      storeListOfId: [],
      showKeyboard: false,
      keyboardLayout: keyboardLayout,

      restaurantInfo: null,
      takeawayEnabled: null,

      servantList: [],
      version: version,

      buffer: '',
      ins: {},
      Config: GlobalConfig,
      tableList: [],
      currentView: parseInt(Remember.currentView),
      showOtherOrder: Remember.showOtherOrder,
      loading: false,
      lock: false,

      currentAddress: null,
      showAddressDialog: false,

      // Reset IP dialog states
      showResetIpDialog: false,
      newBaseInput: '',
      newBaseError: '',
      consumeTypeIds: []

    }
  },
  watch: {
    showServantStatus (val) {
      if (!val) {
        this.note = ''
      }
    },
    currentView (val) {
      Remember.currentView = val
    },
    showOtherOrder: function (val) {
      Remember.showOtherOrder = val
      this.refreshTables()
    }
  },
  computed: {
    // 固定引用：LanguageSwitcher 里用 `currentLocale === item` 做身份比较，不能每次返回新数组
    localeList () {
      return localeMetaList
    },
    servantWorkHour () {
      return parseFloat(this.servantWorkMinutes / 60).toFixed(2)
    },
    defaultStaffImg () {
      return require('@/assets/staff.png')
    },
    servantWorkMinutes () {
      return dayjs(dayjs().format('YYYY-MM-DD HH:mm:ss')).diff(dayjs(this.servant.lastRecord?.fromDateTime), 'minute') ?? 0
    },
    servantWorkInfo () {
      return [{
        value: this.servant?.name,
        display: this.$t('Employees'),
        id: 1
      },
      {
        value: this.servant.lastRecord?.fromDateTime,
        display: this.$t('StartsWorkingAt'),
        id: 2
      },
      {
        value: this.servantWorkMinutes + '/' + this.servantWorkHour,
        display: this.$t('workTimeMinHour'),
        id: 3
      },
      {
        value: this.servant.lastRecord?.currentHourlyWage,
        display: this.$t('HourlyWage'),
        id: 4
      },
      {
        value: this.servant?.lastRecord?.correction === '1' ? this.$t('yes') : this.$t('No'),
        display: this.$t('IsThisReplacementCard'),
        id: 5
      }]
    },
    activeTables () {
      return this.tableList.filter(t => t.usageStatus === '1')
    },
    servantWithTable () {
      return this.servantList.map(s => {
        s.tables = this.activeTables.filter(t => t.servantId === s.id)
        return s
      }).filter(s => s.tables.length > 0)
    },
    currentLocaleCode () {
      return this.$i18n.locale
    },
    activeList: function () {
      return this.tableList.filter(TableFixedSectionId.notTogoFilter)
        .filter(t => t.usageStatus === '1')
    },

    takeawayList: function () {
      return this.tableList.filter(TableFixedSectionId.togoFilter)
    },
    picked: function () {
      return this.takeawayList.filter(it => it.consumeTypeStatusId >= 2 &&
          it.pickStatus !== '0')
    },
    accepted: function () {
      return this.takeawayList.filter(it => it.consumeTypeStatusId >= 2 &&
          it.pickStatus === '0')
    },
    notAccepted: function () {
      return this.takeawayList.filter(it => it.consumeTypeStatusId < 2)
    },
    ...mapState(['showOrderAcceptDialog', 'dineOpenAdjustments']),
    /** 待开桌和已开桌上待确认的请求（POS-883），去掉了拒绝过、过期、已结账的 */
    ...mapGetters(['dineOpenVisible']),
    /** 按确认改单后要在收银机上人工核对的桌（POS-901）：只有这些时角标也要露出来 */
    dineManualChecks () {
      return this.dineOpenAdjustments.filter(a => a.manualCheck)
    }
  },
  methods: {
    async saveTakeawayInfo () {
      const info = await loadRestaurantInfo()
      info.currentlyOpening = this.takeawayEnabled ? 1 : 0
      this.loading = true
      this.switchDisabled = true
      await syncTakeawaySettingToCloud(info)
      await this.loadRestaurantInfo()
      this.loading = false
      setTimeout(() => {
        this.switchDisabled = false
      }, 1000 * 10)
    },
    photoPath (item) {
      return GlobalConfig.getBaseUrl() + 'Resource/servantImg/' + (item ?? '')
    },
    /** 有没有照片文件名（带扩展名）。门店里没传过照片的服务员这一列是 NULL，按没有照片用默认头像（POS-1132） */
    checkStaffPhoto (item) {
      return typeof item === 'string' && !!item.split('.')[1]
    },
    async changeWorkStatus (item) {
      this.servant = item
      this.staffChangeWorkStatus = true
    },
    showAddress (addressInfo) {
      console.log(addressInfo)
      this.currentAddress = addressInfo
      this.showAddressDialog = true
    },
    async gotoWork () {
      this.staffBtnLoading = true
      await startWork(this.servant.id, this.note)
      IKUtils.toast(this.$t('SuccessfullyCommitted'))
      await this.reloadStaffInfo()
      this.staffBtnLoading = false
      this.staffChangeWorkStatus = false
    },
    async endWorks () {
      this.staffBtnLoading = true
      await endWork(this.servant.id, this.note)
      await this.reloadStaffInfo()
      this.staffBtnLoading = false
      this.staffChangeWorkStatus = false
      IKUtils.toast(this.$t('SuccessfullyStampedOutShiftIsOver'))
    },
    async reloadStaffInfo () {
      this.note = ''
      this.servant = {}
      this.servantList = (await getServantList())
    },
    async checkStaffStatus () {
      this.showServantStatus = true
    },
    async findServant (pw) {
      if (this.servantList.length > 0) {
        return this.servantList.find(s => s.password === pw)
      }
    },
    async updateStatus (orderId) {
      await readyToPick(orderId)
      await this.refreshTables()
    },
    async openDrawerWithPW () {
      if (GlobalConfig.openCashBoxByPw === '1') {
        const pw = await popAuthorize('', true)
        const servant = await this.findServant(pw)
        if (servant.permission === '1') {
          openDrawer()
        }
      } else {
        openDrawer()
      }
      showSuccessMessage(i18n.t('Success'))
    },

    async acceptOrder (reason = 'ok', id) {
      await acceptOrder(reason, id)
      await this.refreshTables()
    },
    async rejectOrder (id) {
      await rejectOrder(id)
      await this.refreshTables()
    },

    async changeLanguage (locale) {
      await forceGetSystemSetting({
        section: 'FrontApp',
        sKey: 'language',
        sValue: 'de',
        defaultValue: 'de',
        sType: 'string',
        minimumVersion: '1.7.825',
        sOptions: '',
        tagList: 'basic,FrontApp,language'
      })
      await updateNewSetting([{
        section: 'FrontApp',
        sKey: 'language',
        sValue: locale,
        defaultValue: 'de',
        sType: 'string',
        minimumVersion: '1.7.825',
        sOptions: '',
        tagList: 'basic,FrontApp,language'
      }])
      await changeLanguage(locale)
      location.reload()
    },

    numberInput (key) {
      if (!this.buffer) {
        this.buffer = ''
      }
      switch (key) {
        default:
          this.buffer += key
          break
        case 'C':
          this.buffer = ''
          break
        case 'mdi-cash-lock-open':
          this.openDrawer()
          break
        case 'OK':
          this.insDecode(this.readBuffer())
          this.buffer = ''
          break
      }
      this.input = this.buffer
    },

    async takeawayClicked () {
      const res = await popAuthorize() ?? GlobalConfig.defaultPassword
      try {
        if (res) {
          await requestOutTable(res)
        }
      } catch (e) {
      }
    },
    openOrEnterTable: openOrEnterTable,
    /**
     * 客人在这一桌请服务员开桌（POS-275 / POS-883）：
     * 没开的桌直接弹开桌确认框（POS-1490，原来先弹三选一，餐期步骤太多；「拒绝」在确认框里，「只开桌」在顶栏「待开桌」列表里）；
     * 已开的桌照常进单，不打断加菜，单页顶上有一条确认 / 拒绝
     */
    tableClicked (tableName) {
      // 服务员拒绝过的、过期的不拦（和角标一样）：不排除的话这张桌进不去
      const request = this.dineOpenVisible.find(r => r.tableName === tableName)
      const inUse = this.tableList.find(t => t.tableName === tableName)?.usageStatus === '1'
      if (request && !request.open && !inUse) {
        this.OPEN_DINE_REQUEST(request)
      } else {
        this.openOrEnterTable(tableName)
      }
    },
    ...mapMutations(['HIDE_AUTHORIZE_DIALOG', 'OPEN_DINE_REQUEST', 'SHOW_DINE_OPEN_LIST', 'SET_DINE_POS_TABLES']),
    initialUI () {
      if (this.$refs.ins) {
        this.$refs.ins.focus()
      }
      this.buffer = ''
      this.HIDE_AUTHORIZE_DIALOG()
    },
    async refreshTables () {
      try {
        this.tableList = await getTableListWithCells()
        this.SET_DINE_POS_TABLES(this.tableList)
      } catch (e) {
        this.noNetwork = true
        console.log('No network detected!')
        console.log(e)
        setTimeout(() => {
          if (!this.showResetIpDialog) {
            location.reload()
          }
        }, 5 * 1000)
      }
    },
    async slowRefreshTable () {
      this.tableList = []
      await IKUtils.wait(50)
      await this.refreshTables()
    },

    listenKeyDown (e) {
      if (this.$route.path === '/') {
        if (Swal.isVisible()) {
          Swal.clickConfirm()
          return
        }
        switch (e.key) {
          case 'Backspace':
            this.buffer = ''
            break
          case 'Escape':
            this.back()
            break
          case 'Enter':
            this.insDecode(this.readBuffer())
            break
          default:
            if (e.target.nodeName === 'BODY' && e.key?.length < 3) {
              this.buffer += e.key
            }
        }
      }
    },
    back () {
      this.initialUI()
    },
    readBuffer: function (clear = true) {
      const ins = this.buffer
      if (clear) {
        this.buffer = ''
      }
      return ins
    },
    async insDecode (t) {
      if (this.anyMenuOpen()) {
        return
      }
      if (t !== '') {
        if (t.toLowerCase() === 'w') {
          const pw = await popAuthorize('')
          await requestOutTable(pw)
        } else {
          await this.openOrEnterTable(t)
        }
      }
    },
    anyMenuOpen () {
      return Swal.isVisible()
    },
    ...mapActions(['doCheckout']),
    async checkoutForTable (tableId, totalPrice) {
      const info = await this.doCheckout(totalPrice)
      const res = await checkout(Object.assign({
        tableId,
        dishes: [],
        password: GlobalConfig.defaultPassword,
        checkOutType: 'checkOut'

      }, info))
      if (res.success) {
        await this.refreshTables()
      }
    },

    async loadRestaurantInfo () {
      this.restaurantInfo = await loadRestaurantInfo()
      this.takeawayEnabled = this.restaurantInfo.currentlyOpening === '1'
    },
    async initPage () {
      window.onkeydown = this.listenKeyDown
      if (!this.lock) {
        this.lock = true
        try {
          this.restaurantInfo = await getRestaurantInfo()
          try {
            store.commit('editTableColor', this.restaurantInfo.tableColor)
          } catch (e) {

          }

          this.takeawayEnabled = this.restaurantInfo.currentlyOpening === '1'
          this.servantList = await getServantList()
          await getConsumeTypeList()
          await this.refreshTables()
          addToQueue('firstPageTables', this.refreshTables)
        } catch (e) {
          this.noNetwork = true
          console.log('No network detected!')
          console.log(e)
          setTimeout(() => {
            if (!this.showResetIpDialog) {
              location.reload()
            }
          }, 15 * 1000)
        } finally {
          this.lock = false
        }
      }
    },
    // Open Reset IP dialog
    openResetIpDialog () {
      this.newBaseError = ''
      this.newBaseInput = this.Config && this.Config.Base ? String(this.Config.Base) : ''
      this.showResetIpDialog = true
    },
    // Cancel Reset IP dialog
    cancelResetIpDialog () {
      this.showResetIpDialog = false
      this.newBaseError = ''
    },
    // Basic host/IP validation
    validateHost (v) {
      if (!v || !v.trim()) {
        return 'Please enter a valid host/IP'
      }
      // very light validation: disallow spaces
      if (v.includes(' ')) {
        return 'Host/IP should not contain spaces'
      }
      return ''
    },
    // Save new Base (IP/host)
    saveNewBase () {
      const v = (this.newBaseInput || '').trim()
      const err = this.validateHost(v)
      if (err) {
        this.newBaseError = err
        return
      }
      try {
        GlobalConfig.updateSettings('Base', v)
        IKUtils.toast(this.$t ? this.$t('Success') : 'Saved')
        this.showResetIpDialog = false
        setTimeout(() => {
          location.reload()
        }, 300)
      } catch (e) {
        console.error(e)
        this.newBaseError = 'Failed to save. Try again.'
      }
    },
    reload () {
      location.reload()
    }

  },
  activated () {
    this.initPage()
  },
  mounted: async function () {
    await this.initPage()
    this.consumeTypeIds = uniq((await getBuffetPriceDishes()).map(it => it.consumeTypeId))
  }
}
</script>

<style scoped>
.navigationPillItem {
  border-radius: 12px;
  display: flex;
  color: white;
  align-items: center;
  padding: 4px 16px;
}

.navigationPillItem.active {
  background: rgba(255, 255, 255, 0.2);
  font-weight: bold;
}

</style>
