<template>
  <div
      class="gradient"
  >
    <v-navigation-drawer
        app
        color="transparent"
        dark
        mini-variant
        mini-variant-width="72"
        permanent
        stateless
    >
      <div
          class="d-flex flex-column py-4 pt-3"
          style="height: 100vh"
      >
        <div style="display: grid;grid-auto-flow: row;;grid-gap: 24px;align-content: center">
          <logo-display/>
          <nav-button
              v-for="m in currentMenu"
              :key="m.icon"
              :color="m.color"
              :icon="m.icon"
              :is-active="false"
              :loading="isSendingRequest"
              :text="m.title"
              @click="m.action"
          >
          </nav-button>
        </div>
        <v-spacer/>
      </div>
    </v-navigation-drawer>

    <v-main app>
      <v-app-bar
          color="transparent"
          dark
          elevation="0"
          tile
      >
        <restaurant-logo-display></restaurant-logo-display>
        <v-spacer/>

        <template v-if="!globalLoading">
          <div style="display: grid;grid-gap: 8px;grid-auto-flow: column">
            <v-card
                v-for="m in menu"
                :key="m.name"
                :class="currentView===m.name?' active':''"
                :disabled="m.disable()"
                class="navigationPillItem"
                color="transparent"
                flat
                @click="currentView=m.name"
            >
              <v-icon left>{{ m.icon }}</v-icon>
              {{ $t(m.name) }}
            </v-card>
          </div>
          <v-spacer></v-spacer>
          <dine-open-strip
              :table-name="currentTableName"
              :table-open="haveOrder"
          />
          <v-icon class="mr-2">mdi-map-marker-radius</v-icon>
          <div class=" text-capitalize mr-6">
            {{ currentTableName }}
          </div>
          <div class="text-body-2 d-flex align-center">

            <template v-if="haveOrder">
              <v-icon>mdi-office-building-marker</v-icon>
              <div
                  class="ml-2  text-truncate"
                  @click="consumeTypeDialogShow=true"
              >
                {{ findConsumeTypeById(realConsumeTypeId) }}
              </div>

              <v-icon class="mr-2 ml-6">mdi-account-circle</v-icon>
              <div>
                {{ tableDetailInfo?.order?.servant }}
              </div>
            </template>
          </div>
        </template>
        <template v-else>
          <div style="width: 200px"></div>
        </template>

      </v-app-bar>
      <div>
        <v-card
            v-cloak
            class="flex-grow-1 flex-column"
            color="grey lighten-4"
            elevation="0"
            rounded="lg"
            style="height: calc(100vh - 64px);grid-template-columns: 1fr 330px;display: grid"
        >
          <div>
            <template v-if="currentView==='Menu'">
              <menu-fragement
                  :consume-type-id="consumeTypeId"
                  :override-consume-type-id="overrideConsumeTypeId"
                  @dish-add="findAndOrderDish"
                  @order-add="orderAdd"
                  @dish-detail="(dish)=>showModification(dish,1,null)"
              />
            </template>
            <template v-else-if="currentView==='Delivery'">
              <loading-provider :loading="takeawayShow">
                <address-page
                    v-if="consumeTypeId===2"
                    :consume-type-status-id="consumeTypeStatusId"
                    :raw-address-info="realAddressInfo"
                    class="mr-2"
                    @address-change="submitRawAddressInfo"
                />
              </loading-provider>
            </template>
            <template v-else-if="currentView==='Reservation'">
              <reservation-list-page
                  :id="id"
                  :reservation-list="reservations"
                  @need-refresh="refreshReservation"
              />
            </template>
          </div>
          <v-card
              class="d-flex justify-space-between flex-shrink-0 flex-column fill-height"
              color="grey lighten-5"
              rounded="lg"
              style="height: calc(100vh - 64px)"
          >
            <template v-if="!globalLoading">
              <keep-alive>
                <dish-card-list
                    v-if="cartListModel.list.length === 0"
                    :click-callback="addToSplit"
                    :default-expand="cartListModel.list.length === 0"
                    :discount-ratio="mainListDiscountRatio"
                    :dish-list-model="orderListModel"
                    :source-marks="sourceMarks"
                    :title="$t('DishesInBasket')"
                    @removeAllFromSplit="removeAllFromSplitOrder"
                    @discount-clear="discountClear"
                >
                  <template
                      v-if="canOperate"
                      #action
                  >
                    <v-btn
                        :loading="isSendingRequest"
                        class="grey lighten-4 mr-2"
                        elevation="0"
                        icon
                        @click="zwitchenBon"
                    >
                      <v-icon>mdi-receipt-text-clock</v-icon>
                    </v-btn>
                    <v-btn
                        :loading="isSendingRequest"
                        class="grey lighten-4 mr-2"
                        elevation="0"
                        icon
                        v-if="showDiscountBtn"
                        :disabled="splitDiscountSupported && splitOrderListModel.list.length > 0"
                        @click="discountShow"
                    >
                      <v-icon>mdi-sale</v-icon>
                    </v-btn>
                  </template>
                  <template v-slot:default="{ total }">
                    <pos-promo-panel :rows="orderListModel.list"/>
                    <div class="pa-2">
                      <v-btn
                          :disabled="!canOperate || splitOrderListModel.list.length > 0"
                          block
                          color="green lighten-4 black--text"
                          elevation="0"
                          height="64"
                          rounded
                          @click="jumpToPayment()"
                      >
                        <v-icon
                            class="mr-6"
                            left
                            size="28"
                        >mdi-wallet
                        </v-icon>
                        <span class="text-h5">{{ total | priceDisplay }}</span>
                      </v-btn>
                    </div>
                  </template>
                </dish-card-list>
              </keep-alive>
              <dish-card-list
                  v-if="cartListModel.list.length > 0"
                  ref="cartList"
                  :click-callback="removeDish"
                  :default-expand="true"
                  :dish-list-model="cartDisplayModel"
                  :reset-current-expand-index="true"
                  :reverse="true"
                  :show-edit="true"
                  :show-number="true"
                  :title="$t('New')"
                  color="primary"
              >
                <template #action>
                  <v-btn
                      v-if="Config.hideOrderWithoutPrintBtn !== '1'"
                      :loading="isSendingRequest"
                      class="primary mr-2"
                      dark
                      elevation="0"
                      icon
                      @click="orderDish(cartListModel.list,false)"
                  >
                    <v-icon> mdi-printer-off</v-icon>
                  </v-btn>
                  <v-btn
                      class="error lighten-4 mr-2"
                      elevation="0"
                      icon
                      @click="cartListModelClear"
                  >
                    <v-icon> mdi-trash-can</v-icon>
                  </v-btn>
                </template>
                <template v-slot:default="{ total }">
                  <pos-promo-panel
                      :cart="true"
                      :rows="cartDisplayModel.list"
                  />
                  <div class="pa-2">
                    <v-btn
                        :loading="isSendingRequest"
                        block
                        color="amber lighten-4 black--text"
                        elevation="0"
                        height="64"
                        rounded
                        @click="orderDish(cartListModel.list)"
                    >
                      <v-icon
                          class="mr-6"
                          left
                          size="28"
                      >mdi-printer
                      </v-icon>
                      <span class="text-h5">{{ total | priceDisplay }}</span>
                    </v-btn>
                  </div>
                </template>
              </dish-card-list>
            </template>

          </v-card>
        </v-card>
      </div>
    </v-main>
    <template v-if="splitOrderListModel.list.length > 0">
      <div
          v-cloak
          id="splitOrderContainer"
          class="d-flex justify-end align-end"
          style="
            position: fixed;
            background: rgba(0, 0, 0, 0.4);
            top: 0;
            height: 100vh;
            z-index: 1;
            left: 0;
            width: calc(100vw - 330px);
          "
          @click="removeAllFromSplitOrder"
      >
        <div
            class="d-flex "
            style="width: 400px;height: calc(100vh - 64px)"
            @click.stop
        >
          <div
              class="pa-4 pt-4 gradient"
              style="display: grid;grid-auto-flow: row;grid-auto-rows: min-content;
                grid-gap: 24px"
          >
            <nav-button
                color="grey"
                icon="mdi-close"
                text="Cancel"
                @click="removeAllFromSplitOrder()"
            ></nav-button>
            <nav-button
                color="pink"
                icon="mdi-minus"
                text="DishCancel"
                @click="showDeleteDishDialog()"
            ></nav-button>
            <nav-button
                v-if="showDiscountBtn"
                color="orange darken-3"
                icon="mdi-sale"
                text="GiveDishADiscount"
                @click="dishesSetDiscount()"
            ></nav-button>
            <nav-button
                v-if="showDiscountBtn && splitDiscountSupported"
                color="deep-orange darken-2"
                icon="mdi-ticket-percent"
                text="SplitBillDiscount"
                :loading="splitDiscountLoading"
                @click="splitSetDiscount()"
            ></nav-button>
            <nav-button
                color="indigo"
                icon="mdi-inbox-arrow-up"
                text="tableChange"
                @click="dishesChangeTable()"
            ></nav-button>
            <nav-button
                color="blue"
                icon="mdi-receipt-text-arrow-left"
                text="TemporaryBill"
                @click="printZwichenBon()"
            ></nav-button>
          </div>
          <v-card
              height="calc(100vh - 64px)"
              tile
              width="330"
          >
            <dish-card-list
                :click-callback="removeFromSplitOrder"
                :default-expand="true"
                :discount-ratio="splitDiscountStr != null ? 0 : discountRatio"
                :dish-list-model="splitOrderListModel"
                :title="$t('operation')"
                class="flex-grow-1"
                extra-height="48px"
            >
              <template v-slot:default="{ total }">
                <div
                    v-if="splitDiscountStr != null"
                    class="px-4 pt-2 d-flex align-center text-body-2"
                >
                  <span class="text-truncate">{{ $t('SplitBillDiscount') }}</span>
                  <v-spacer/>
                  <b class="mr-1">{{ splitDiscountLabel(splitDiscountStr) }}</b>
                  <v-btn
                      icon
                      small
                      :title="$t('Cancel')"
                      @click="setSplitDiscount(null)"
                  >
                    <v-icon small>mdi-close</v-icon>
                  </v-btn>
                </div>
                <div class="pa-2">
                  <v-btn
                      :disabled="consumeTypeStatusId <= 1 || splitDiscountLoading"
                      block
                      color="warning lighten-4 black--text"
                      elevation="0"
                      height="64"
                      rounded
                      @click="needSplitOrder()"
                  >
                    <v-icon
                        class="mr-6"
                        left
                        size="28"
                    >mdi-receipt-text-plus
                    </v-icon>
                    <span
                        v-if="splitDiscountStr != null && splitPayTotal == null"
                        class="text-h5"
                    >—</span>
                    <span
                        v-else
                        class="text-h5"
                    >{{ (splitDiscountStr != null ? splitPayTotal : total) | priceDisplay }}</span>
                  </v-btn>
                </div>
              </template>
            </dish-card-list>
          </v-card>
        </div>
      </div>
    </template>

    <!--      right panel-->

    <v-dialog
        v-model="extraDishShow"
        max-width="400"
    >
      <v-card>
        <v-card-title class="font-weight-bold">
          {{ currentDish.name }}
        </v-card-title>
        <v-card-text class="mt-4">
          <v-text-field
              v-model="currentDish.currentPrice"
              :label="$t('Price')"
              autofocus
              outlined
          />
          <v-text-field
              v-model="currentDish.currentName"
              :label="currentDish?.code?.startsWith('eag') ? 'Code' : $t('name')"
              outlined
          />
          <v-btn
              block
              class="amber lighten-4 black--text"
              elevation="0"
              large
              @click="addExtraDish"
          >{{ $t('submit') }}
          </v-btn>
        </v-card-text>

      </v-card>
    </v-dialog>

    <v-dialog
        v-model="extraWeighingDishShow"
        max-width="400"
    >
      <v-card>
        <v-card-title class="font-weight-bold">
          {{ currentDish.name }}
        </v-card-title>
        <v-card-text class="mt-4">
          <v-text-field
              v-model="currentDish.currentWeight"
              :label="$t('Weight')"
              autofocus
              outlined
          />
          <v-btn
              block
              class="amber lighten-4 black--text"
              elevation="0"
              large
              @click="addExtraWeighingDish"
          >{{ $t('submit') }}
          </v-btn>
        </v-card-text>

      </v-card>
    </v-dialog>

    <v-dialog
        v-model="depositListShow"
        max-width="800"
        scrollable
    >
      <v-card class="pa-0 deposit-list-dialog">
        <v-card-title class="primary white--text py-4 px-6">
          <span class="text-h5">{{ currentDish.name }}</span>
          <v-spacer></v-spacer>
          <v-btn
              icon
              dark
              @click="depositListShow = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="pa-6">
          <v-text-field
              v-model="depositNoteFilter"
              label="Filter by Note"
              prepend-icon="mdi-magnify"
              clearable
              class="mb-4"
              hide-details
          ></v-text-field>
          <div class="deposit-grid">
            <v-hover v-for="item in filteredDepositList" :key="item.id" v-slot="{ hover }">
              <v-card
                  @click="addDeposit(item)"
                  :elevation="hover ? 8 : 2"
                  :class="{'on-hover': hover}"
                  class="deposit-card transition-swing"
                  outlined
              >
                <v-card-text class="pa-4">
                  <div class="d-flex align-center mb-2">
                    <v-chip color="primary" small label class="mr-2">ID: {{ item.id }}</v-chip>
                    <v-spacer></v-spacer>
                    <div class="text-h6 primary--text font-weight-bold">{{ item.totalPrice | priceDisplay }}</div>
                  </div>

                  <v-divider class="my-2"></v-divider>

                  <div class="d-flex align-center my-2">
                    <v-icon small color="grey darken-1" class="mr-1">mdi-note-text-outline</v-icon>
                    <span class="grey--text text--darken-1 text-caption mr-2">Note:</span>
                    <div class="text-body-2 text-truncate">{{ readJson(item.rawAddressInfo) }}</div>
                  </div>

                  <div class="d-flex align-center mt-2">
                    <v-icon small color="grey darken-1" class="mr-1">mdi-clock-outline</v-icon>
                    <div class="text-caption grey--text text--darken-1">
                      {{ item.createTimestamp | timeDisplay }}
                    </div>
                  </div>
                </v-card-text>
              </v-card>
            </v-hover>
          </div>
        </v-card-text>

        <v-card-actions class="pa-4 grey lighten-4">
          <v-spacer></v-spacer>
          <v-btn
              color="grey darken-1"
              text
              @click="depositListShow = false"
          >
            {{ $t('Cancel') }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <discount-dialog
        :id="id"
        ref="discount"
        :discount-model-show="discountModelShow"
        :dishesItems="discountDishes"
        :skipped-promo-count="discountSkippedPromoCount"
        :initial-u-i="initialUI"
        :discount-ratio="discountRatio"
        :orderId="currentOrderId"
        :total-price="totalPrice"
        :total-price-without-any-discount="orderListModel.list"
        :useDishesDiscount="useDishesDiscount"
        :split-mode="splitDiscountMode"
        :initial-discount-str="splitDiscountInitial"
        :submit-split-discount="setSplitDiscount"
        @visibility-changed="(val) => (this.discountModelShow = val)"
    />

    <modification-drawer
        ref="modification"
        :dish="dish"
        :mod="submitModification"
        :modification-show="modificationShow"
        :old-mod="oldMod"
        :password="password"
        @visibility-changed="changeModification"
    />

    <buffet-start-dialog
        :id="currentOrderId"
        :buffet-dialog-show="buffetDialogShow"
        :initial-u-i="initialUI"
        @visibility-changed="(val) => (this.buffetDialogShow = val)"
    ></buffet-start-dialog>

    <v-dialog
        v-model="showConfirmDialog"
        max-width="600"
    >
      <v-card class="pa-6 d-flex align-center justify-center flex-column">
        <v-icon
            color="error lighten-2"
            size="64"
        >
          mdi-alert-box
        </v-icon>
        <div class="text-body-2 mt-6">
          当前消费并没有到达定金消费金额！
        </div>
        <div class="d-flex align-center justify-center">
          <v-btn
              class="amber lighten-4 black--text mt-4"
              elevation="0"
              @click="confirmCheckout"
          >
            {{ $t('Confirm') }}
          </v-btn>
          <v-btn
              class="primary mt-4 ml-4"
              elevation="0"
              @click="showConfirmDialog = false"
          >
            {{ $t('Cancel') }}
          </v-btn>
        </div>

      </v-card>
    </v-dialog>

    <v-dialog
        v-model="deleteDishReasonDialog"
        max-width="600px"
    >
      <v-card class="pa-4">
        <div class="text-body-1 font-weight-bold">
          {{ $t('RevocationDishReason') }}
        </div>
        <v-text-field
            v-model="deleteDishReason"
            :placeholder="
              reasons.length > 0 ? reasons[0] : $t('RevocationDishReason')
            "
            autofocus
            class="mt-4"
            hide-details
            outlined
        />
        <div
            class="mt-2"
            style="
              display: grid;
              grid-template-columns: repeat(4, minmax(0, 1fr));
              grid-gap: 4px;
            "
        >
          <v-card
              v-for="r in reasons"
              :key="r"
              class="d-flex align-center justify-center"
              color="#f6f6f6"
              elevation="0"
              style="height: 48px"
              @click="submitReason(r)"
          >
            {{ r }}
          </v-card>
        </div>
        <div class="d-flex">
          <v-spacer></v-spacer>
          <v-btn
              block
              class="primary mt-4 lighten-4 black--text"
              elevation="0"
              large
              rounded
              @click="submitReason()"
          >
            {{ $t('Confirm') }}
          </v-btn>
        </div>
      </v-card>
    </v-dialog>
    <v-dialog
        v-model="consumeTypeDialogShow"
        max-width="600"
    >
      <v-card class="pa-4">
        <div class="text-h5 font-weight-black">
          {{ $t('SelectConsumeType') }}
        </div>
        <v-card
            v-for="ct of consumeTypeList"
            :key="ct.id + 'consumeType'"
            :class="realConsumeTypeId===ct.id?'active':''"
            class="mt-2 pa-4 text-body-1"
            color="grey lighten-4"
            flat
            rounded="lg"
            @click="overrideConsumeTypeId = ct.id;consumeTypeDialogShow=false"
        >
          {{ ct.name }}
        </v-card>
      </v-card>
    </v-dialog>

    <member-selection-dialog
        v-model="showMemberSelectionDialog"
        :current-member-id="currentMemberId"
        @update="e=>currentMemberId=e"
    />
  </div>
</template>

<script>
import {
  consumeTypeList,
  fastSweetAlertRequest,
  findConsumeTypeById,
  getConsumeTypeList,
  informOpenTable,
  loadingComplete,
  logError,
  logErrorAndPop,
  popAuthorize,
  setGlobalTableId,
  showConfirmAsyn,
  showTableSelector,
  showTimedAlert,
  toast
} from '@/oldjs/common'
import hillo from 'hillo'
import { canChangeToBuffet, isOpenPriceDish } from '@/views/TablePage/storeMenuRules'
import { optionalAuthorizeAsync, printZwichenBonPost } from '@/oldjs/api'
import { dragscroll } from 'vue-dragscroll'

import { findDish, goHome, setDefaultValueForApply } from '@/oldjs/StaticModel'
import { printNow } from '@/oldjs/Timer'
import GlobalConfig from '../../oldjs/LocalGlobalSettings'

import IKUtils from 'innerken-js-utils'

import {
  acceptOrder,
  deleteDish,
  getOrderPaymentStatusDetail,
  getUUidByOrderId,
  removeDiscountStr,
  reprintOrder,
  safeRequest,
  showSuccessMessage,
  writeCompanyInfo
} from '@/api/api'

import i18n from '../../i18n'
import dayjs from 'dayjs'
import { TableFilter } from '@/api/tableService'
import BuffetStartDialog from '@/views/TablePage/Dialog/BuffetStartDialog'
import AddressPage from '@/views/TablePage/Address/AddressFragment.vue'
import DiscountDialog from '@/views/TablePage/Dialog/DiscountDialog'
import ModificationDrawer from '@/views/TablePage/Dialog/ModificationDrawer'
import DishCardList from '@/views/TablePage/Dish/DishCardList'
import uniqBy from 'lodash-es/uniqBy'
import MemberSelectionDialog from '@/views/TablePage/Dialog/MemberSelectionDialog.vue'
import { checkout, getAllDepositList, getCurrentOrderInfo } from '@/api/Repository/OrderInfo'
import { DishDocker } from 'aaden-base-model/lib'
import { getOrderInfo } from '@/api/aaden-base-model/api'
import LogoDisplay from '@/components/LogoDisplay.vue'
import { cartListFactory } from '@/views/TablePage/cart'
import MenuFragement from '@/views/TablePage/OrderFragment/MenuFragement.vue'
import NavButton from '@/components/navigation/NavButton.vue'
import RestaurantLogoDisplay from '@/components/RestaurantLogoDisplay.vue'
import { mapActions, mapMutations, mapState } from 'vuex'
import DineOpenStrip from '@/views/TablePage/DineOpenStrip.vue'
import { addDishesRefusedText, confirmCheckoutDuringOnlinePayment } from '@/api/dineOnlinePayment'
import { getReservationsByTableId } from '@/api/ReservationService'
import ReservationListPage from '@/views/TablePage/ReservationList/ReservationListPage.vue'
import {
  setCartListInFirebase,
  setCheckOutStatusInFirebase,
  setOrderListInFirebase,
  setUuidInFirebase
} from '@/api/customerDiaplay'
import { round } from 'lodash-es'
import { isSplitDiscountSupported, loadDishFlags, loadSplitKeepsLinePrice, splitDiscountLabel } from '@/api/splitDiscount'
import { calcBill, splitDiscountProblem } from '@/views/TablePage/splitDiscountMath'
import router from '@/router'
import { clearGlobalCart, getActiveCodes } from '@/api/scanQr'
import LoadingProvider from '@/views/Widget/LoadingProvider.vue'
import PosPromoPanel from '@/views/TablePage/Dish/PosPromoPanel.vue'
import {
  awaitFresh,
  customerDisplayRows,
  loadMenuBadges,
  offlineWithExtras,
  onCartChanged,
  posPromoState,
  pricedRows,
  promoLang,
  removeExtraRow,
  resetPosPromo,
  splitByPromo,
  submitPayload,
  unclaimedGift
} from '@/views/TablePage/posPromo'
import Swal from 'sweetalert2'

const checkoutFactory = DishDocker.StandardDishesListFactory()
const splitOrderFactory = DishDocker.StandardDishesListFactory()
const orderListFactory = DishDocker.StandardDishesListFactory()

const defaultCurrentDish = {
  currentName: '',
  currentPrice: '',
  currentWeight: ''
}

const key = 'reason'

function saveReason (reason) {
  let currentReasonList = getReason()
  currentReasonList.unshift(reason)

  if (currentReasonList.includes(reason)) {
    currentReasonList = uniqBy(currentReasonList)
  }
  if (currentReasonList.length > 12) {
    currentReasonList.pop()
  }
  localStorage.setItem(key, JSON.stringify(currentReasonList))
  return getReason()
}

function getReason () {
  const str = localStorage.getItem(key) ?? '[]'
  return JSON.parse(str) ?? []
}

// endregion
export default {
  name: 'TablePage',
  directives: {
    dragscroll
  },
  components: {
    PosPromoPanel,
    LoadingProvider,
    ReservationListPage,
    RestaurantLogoDisplay,
    NavButton,
    MenuFragement,
    LogoDisplay,
    MemberSelectionDialog,
    BuffetStartDialog,
    DineOpenStrip,
    AddressPage,
    DiscountDialog,
    ModificationDrawer,
    DishCardList
  },
  props: {
    id: {
      type: String
    }
  },
  data: function () {
    return {
      extraWeighingDishShow: false,
      takeawayShow: false,
      addCurrentRfDish: false,
      showConfirmDialog: false,
      allDepositList: [],
      depositNoteFilter: '',
      depositListShow: false,
      globalLoading: true,
      reasons: getReason(),
      deleteDishReason: '',
      deleteDishReasonDialog: false,
      useDishesDiscount: false,
      extraDishShow: false,
      modificationShow: false,
      discountModelShow: null,
      buffetDialogShow: false,
      consumeTypeDialogShow: false,
      isSendingRequest: false,
      oldMod: null,
      currentView: 'Menu',
      discountRatio: 1,
      discountStr: null,
      // 分单时给分出去的部分单独打的折扣（POS-1258）：null = 没设，结账时不传，门店照旧按主单折扣继承 / 分摊
      splitDiscountStr: null,
      splitDiscountMode: false,
      splitDiscountSupported: false,
      splitDiscountLoading: false,
      // 菜品表上的押金 / 定金标记，开分单折扣框时读（loadDishFlags）
      dishFlags: null,
      // 门店分单时自由价菜按单上的价挪（POS-1625），没有就是会多加一次配料的老门店；和 dishFlags 一起读，付款前再读一次
      splitKeepsLinePrice: false,
      // 这次分单折扣已经放行到多大的比例（大额折扣要老板密码）
      splitDiscountRatioOk: 0,
      overrideConsumeTypeId: null,
      dish: {},
      consumeTypeList: [],
      count: 1,
      Config: GlobalConfig,
      //* */
      splitOrderListModel: splitOrderFactory,
      orderListModel: orderListFactory,
      cartListModel: cartListFactory,
      tableDetailInfo: null,
      currentDish: defaultCurrentDish,
      password: '',
      /* new input */
      currentMemberId: null,
      deviceId: -1,
      checkoutId: [],
      showMemberSelectionDialog: null,
      reservations: [],
      servantPw: ''
    }
  },
  created () {
    this.deviceId = GlobalConfig.DeviceId
  },
  methods: {
    addDeposit (item) {
      const dish = IKUtils.deepCopy(this.currentDish)
      dish.currentPrice = '-' + item.totalPrice
      dish.originPrice = '-' + item.totalPrice
      dish.price = dish.originPrice
      dish.forceFormat = true
      dish.name = this.readJson(item.rawAddressInfo)
      dish.downPaymentRefId = item.id
      this.depositListShow = false
      this.currentDish = {
        currentName: '',
        originPrice: ''
      }
      this.addDish(dish)
    },
    readJson (item) {
      return JSON.parse(item)?.note ?? ''
    },
    orderAdd () {
      if (this.cartListModel.list.length > 0 && GlobalConfig.enterToOrder === '1') {
        this.orderDish(this.cartListModel.list)
      }
    },
    handleKeydown (event) {
      if (event.key === 'Escape') {
        if (location.hash.includes('table')) {
          router.push({ path: '/' })
        }
      }
    },
    async deleteAndSaveReason (note) {
      if (note) {
        saveReason(note)
      }
      await deleteDish(this.id, this.splitOrderListModel.list, note, this.servantPw)
    },
    async showDeleteDishDialog () {
      const res = await optionalAuthorizeAsync(
        'boss',
        GlobalConfig.returnDishWithoutPassword !== '1'
      )
      this.servantPw = res
      this.reasons = getReason()
      this.deleteDishReason = ''
      this.deleteDishReasonDialog = true
    },
    async submitReason (item) {
      const note = item ?? (this.deleteDishReason || this.reasons[0])
      if (!note) {
        IKUtils.showError('')
        return
      }
      await removeDiscountStr(this.id)
      await this.deleteAndSaveReason(note)
      showSuccessMessage(i18n.t('Success'))
      await this.initialUI()
      this.deleteDishReasonDialog = false
    },
    findConsumeTypeById (id) {
      return findConsumeTypeById(id).name
    },
    async submitRawAddressInfo (addressInfo) {
      await hillo.post('Orders.php?op=updateRawAddressInfo', {
        orderId: this.currentOrderId,
        rawAddressInfo: JSON.stringify(addressInfo)
      })
      await this.getTableDetail()
      toast()
    },
    async changeServant () {
      const res = await fastSweetAlertRequest(
        this.$t('WaiterPagePasswordPrompt'),
        'password',
        'Orders.php?op=changeServantForTable',
        'pw',
        { tableId: this.id },
        'POST'
      )
      if (res) {
        await goHome()
      }
    },
    changeModification: function (val) {
      this.modificationShow = val
    },

    async getOrderedDish () {
      try {
        if (
          this.splitOrderListModel.count() === 0 &&
            this.cartListModel.count() === 0
        ) {
          let discountRatio = 0
          const result = await getOrderInfo(
            this.id,
            false
          )
          const lkDish = result
            .find((d) => d.code === 'lk')
          if (lkDish) {
            lkDish.originPrice = lkDish.price
          }

          //* mark by ju
          const discountInfo = result.filter((r) => r.code === '-1')
          const noDiscount = result.filter((r) => r.code !== '-1')
          // 收银台活动（POS-1106）：不同活动（或同一活动的不同角色）的行不能按菜合并，按活动分开
          noDiscount.forEach(d => {
            if (d.promotionKey) d.uid = d.promotionKey + '|' + (d.promotionRowKind ?? '')
          })
          this.orderListModel.loadTTDishList(noDiscount)
          if (discountInfo.length > 0) {
            const [discount] = discountInfo
            discountRatio =
                Math.abs(parseFloat(discount.price)) /
                this.orderListModel.total()
          }
          this.discountRatio = discountRatio
          await this.setOrderListByTableNameInFirebase(
            this.orderListModel.list
          )
        }
      } catch (e) {
        this.orderListModel.loadTTDishList([])
        this.discountRatio = 0
        console.log(e)
      }
    },
    async discountShow () {
      if (GlobalConfig?.discountWithPassword === '1') {
        await optionalAuthorizeAsync('boss', true)
      } else {
        await optionalAuthorizeAsync('', false)
      }
      this.splitDiscountMode = false
      this.discountModelShow = true
      this.useDishesDiscount = false
    },
    async findAndOrderDish (code, count = 1) {
      setTimeout(() => {
        document.activeElement.blur()
      }, 10)
      if (count < 1) {
        return
      }
      const dish = findDish(code)
      if (dish) {
        if (
          parseInt(GlobalConfig.oneStepOrderNumber) !== -1 &&
            count > GlobalConfig.oneStepOrderNumber
        ) {
          const res = await showConfirmAsyn(
            this.$t('AreYouSure'),
            this.$tc('AreYouSureToOrderDish', 1, { n: count })
          )
          if (!res?.value) {
            showTimedAlert('warning', i18n.t('Cancel'))
          }
        }
        dish.name = dish.dishName
        dish.name =
            dish.name.length > 28
              ? dish.name.substring(0, 28) + '...'
              : dish.name
        if (dish.haveMod > 0) {
          const apply = setDefaultValueForApply(dish.modInfo, [])
          this.submitModification(apply, dish, count)
          return
        }
        if (isOpenPriceDish(dish.code)) {
          if (dish.name.includes('-')) {
            try {
              const [name, priceInfo] = dish.name.split('-')
              const [unitPrice, unit] = priceInfo.split('/')
              const [unitBase, unitName] = unit.split(' ')
              const unitCount = await IKUtils.showInput(
                i18n.t('PleaseEnter') + ' ' + unitName + ' ' + i18n.t('AmountOfProductMeasured')
              )
              if (!unitCount) {
                return
              }
              dish.currentPrice = (unitCount / unitBase) * unitPrice
              dish.currentName = `${name} ${unitPrice}/${unit} | ${unitCount}${unitName}`

              dish.originPrice = dish.currentPrice.toString().replace(',', '.')
              dish.price = dish.originPrice
              dish.forceFormat = true
              dish.name = dish.currentName
            } catch (e) {
              console.warn(e)
              this.showExtraDish(dish)

              return
            }
          } else {
            this.showExtraDish(dish)

            return
          }
        }
        this.addDish(dish, parseInt(count))
      }
    },
    async showExtraDish (dish) {
      if (dish.code === 'eaDl') {
        this.allDepositList = await getAllDepositList()
        this.currentDish = Object.assign({}, defaultCurrentDish, dish)
        this.depositListShow = true
      } else {
        this.currentDish = Object.assign({}, defaultCurrentDish, dish)
        this.extraDishShow = true
      }
    },
    async showExtraWeighingDish (dish) {
      this.currentDish = Object.assign({}, defaultCurrentDish, dish)
      this.extraWeighingDishShow = true
    },
    showModification (dish, count, mod = null, overrideConsumeTypeId = null) {
      this.dish = dish
      this.count = count
      if (mod) {
        this.oldMod = mod
      } else {
        this.oldMod = null
      }
      setTimeout(() => {
        document.activeElement.blur()
      }, 10)
      // this.overrideConsumeTypeId = overrideConsumeTypeId
      this.modificationShow = true
    },
    removeFromSplitOrder: function (dish) {
      const realItem = IKUtils.deepCopy(dish)
      this.splitOrderListModel.add(realItem, -1)
      this.orderListModel.add(realItem, 1)
    },
    removeAllFromSplitOrder: function () {
      while (this.splitOrderListModel.list.length > 0) {
        this.removeFromSplitOrder(this.splitOrderListModel.list[0])
      }
      this.splitDiscountStr = null
    },
    dishesSetDiscount: async function () {
      // 活动行（套餐、赠品、换购、分到满减的行）不能再单独打折（POS-1131）：全是活动行就不开折扣框
      const { plain, promo } = this.selectedByPromo
      if (promo.length > 0 && plain.length === 0) {
        await Swal.fire({ title: this.$t('PosPromoNoDishDiscount'), icon: 'info' })
        return
      }
      const password = await optionalAuthorizeAsync('', GlobalConfig.discountWithPassword === '1')
      if (password == null) return
      this.splitDiscountMode = false
      this.discountModelShow = true
      this.useDishesDiscount = true
    },
    /** 给分出去的这部分整单打折（POS-1258）：折扣框只把折扣串交回来，结账时随分单一起传给门店 */
    splitSetDiscount: async function () {
      if (this.splitDiscountLoading) return
      const password = await optionalAuthorizeAsync('', GlobalConfig.discountWithPassword === '1')
      if (password == null) return
      this.splitDiscountLoading = true
      try {
        [this.dishFlags, this.splitKeepsLinePrice] = await Promise.all([loadDishFlags(), loadSplitKeepsLinePrice()])
      } catch (e) {
        console.log(e)
        IKUtils.showError(this.$t('SplitDiscountDishUnknown'))
        return
      } finally {
        this.splitDiscountLoading = false
      }
      // 等的时候把菜都放回去了：不开框
      if (this.splitOrderListModel.list.length === 0) return
      this.splitDiscountMode = true
      this.useDishesDiscount = false
      this.discountModelShow = true
    },
    splitDiscountLabel,
    /** 分出去的菜按 discountStr 打整单折扣是多少，和门店记的账单一样 */
    calcSplitBill (split, discountStr) {
      return calcBill(split, discountStr, this.dishFlags, true, this.splitKeepsLinePrice)
    },
    /** 设分单折扣（null = 取消）。算不出或超了就提示、不收，返回 false */
    async setSplitDiscount (discountStr) {
      if (discountStr != null) {
        const split = this.splitOrderListModel.list
        const problem = splitDiscountProblem({ split, discountStr, flags: this.dishFlags, keepsLinePrice: this.splitKeepsLinePrice })
        if (problem) {
          IKUtils.showError(this.$t(problem))
          return false
        }
        this.splitDiscountRatioOk = 0
        if (!(await this.authorizeSplitRatio(this.calcSplitBill(split, discountStr).ratio))) return false
      }
      this.splitDiscountStr = discountStr
      return true
    },
    /** 大额折扣要老板密码：设折扣时查一次，付款前按当时分出去的菜再查，比例没超过已放行的就不重复问 */
    async authorizeSplitRatio (ratio) {
      const password = await optionalAuthorizeAsync('boss',
        GlobalConfig.bigDiscountRatio > 0 && ratio > GlobalConfig.bigDiscountRatio && ratio > this.splitDiscountRatioOk + 1e-6,
        '', true, this.id)
      if (password == null) return false
      this.splitDiscountRatioOk = Math.max(this.splitDiscountRatioOk, ratio)
      return true
    },
    addToSplit: function (dish) {
      console.log(dish)
      const item = IKUtils.deepCopy(dish)
      if (item.code === '-1') {
        logErrorAndPop(this.$t('DiscountDishCanNotBeAddedIntoSplitBill'))
        return
      }
      this.orderListModel.add(item, -1)
      this.splitOrderListModel.add(item, 1)
    },
    addRfDish (dish) {
      if (dish.currentPrice === '') {
        dish.currentPrice = 0
      }
      dish.originPrice = dish.currentPrice.toString().replace(',', '.')
      dish.price = dish.originPrice
      dish.forceFormat = true
      dish.name = dish.currentName
      this.extraDishShow = false
      this.currentDish = {
        currentName: '',
        originPrice: ''
      }
      this.addDish(dish)
    },
    addExtraDish () {
      const dish = IKUtils.deepCopy(this.currentDish)
      if (dish.currentPrice === '') {
        dish.currentPrice = 0
      }
      dish.originPrice = dish.currentPrice.toString().replace(',', '.')
      dish.price = dish.originPrice
      dish.forceFormat = true
      dish.name = dish.currentName
      this.extraDishShow = false
      this.currentDish = {
        currentName: '',
        originPrice: ''
      }
      this.addDish(dish)
    },
    addExtraWeighingDish () {
      const dish = IKUtils.deepCopy(this.currentDish)
      if (dish.currentWeight === '') {
        dish.currentPrice = 0
      } else {
        const unitPrice = dish.name.replace(',', '.').match(/(\d+(?:\.\d+)?)\s*\/\s*\d+(?:\.\d+)?\s*kg/)[1]
        dish.currentPrice = parseFloat(unitPrice) * parseFloat(dish.currentWeight)
        dish.currentName = dish.name + ' | ' + dish.currentWeight + 'kg'
      }
      dish.originPrice = dish.currentPrice.toString().replace(',', '.')
      dish.price = dish.originPrice
      dish.forceFormat = true
      this.extraWeighingDishShow = false
      this.currentDish = {
        currentName: '',
        originPrice: '',
        currentWeight: ''
      }
      this.addDish(dish)
    },
    addDish: async function (dish, count = 1) {
      if (parseInt(this.realConsumeTypeId) !== parseInt(this.consumeTypeId)) {
        dish.overrideConsumeTypeId = this.realConsumeTypeId
        dish.forceFormat = true
      }
      setTimeout(() => {
        this.cartListModel.add(dish, count)
      }, 1)
    },
    removeDish: function (dish) {
      // 收银台活动（POS-1106）：赠品 / 换购那一份去掉这份；算好价的行减回购物车原行
      if (removeExtraRow(dish)) return
      this.cartListModel.add(dish.promoSource ?? dish, -1)
    },
    /**
     * 收银台活动（POS-1106）：下单前等这一次报价（配了活动的店最多 7 秒，没配的不等）。
     * 还有赠品没选：问一句，去选就不下单；离线时已经选好的换购 / 赠品按原价 / 0 元一起下单，也先问一句。
     * 返回 false = 这次不下单
     */
    async confirmPosPromo (order) {
      await awaitFresh(order)
      const gift = unclaimedGift()
      if (gift) {
        const res = await Swal.fire({
          title: this.$t('PosPromoRemindTitle'),
          icon: 'info',
          showDenyButton: true,
          confirmButtonText: this.$t('PosPromoRemindChoose'),
          denyButtonText: this.$t('PosPromoRemindOrder')
        })
        if (res.isConfirmed) {
          posPromoState.picker = gift
          return false
        }
        if (!res.isDenied) return false
      }
      if (offlineWithExtras()) {
        const res = await Swal.fire({
          title: this.$t('PosPromoOffline'),
          html: this.$t('PosPromoOfflineExtras'),
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: this.$t('PosPromoOfflineExtrasOrder'),
          cancelButtonText: this.$t('Cancel')
        })
        if (!res.isConfirmed) return false
      }
      return true
    },
    submitModification: function (_mod, dish, count, saveInfo) {
      if (this.count !== 1) {
        count = this.count
      }
      dish.apply = _mod
      dish.forceFormat = true

      if (isOpenPriceDish(dish.code)) {
        const rule = dish.name.match(/(\d+(?:\.\d+)?)\s*\/\s*\d+(?:\.\d+)?\s*kg/)
        if (rule) {
          this.showExtraWeighingDish(dish)
        } else {
          this.showExtraDish(dish)
        }
      } else {
        this.addDish(dish, count ?? parseInt(this.count))
      }
      dish.edit = () => {
        this.showModification(dish, 1, saveInfo)
      }
    },
    cancel: function () {
      this.modificationShow = false
    },
    async initialUI () {
      this.takeawayShow = true
      this.discountModelShow = false
      this.buffetDialogShow = false
      this.overrideConsumeTypeId = null
      this.cartListModel.clear()
      this.removeAllFromSplitOrder()
      isSplitDiscountSupported().then(ok => { this.splitDiscountSupported = ok })
      await this.getTableDetail()
      try {
        if (this.consumeTypeStatusId < 2 && this.consumeTypeId === 2) {
          this.currentView = this.menu[1].name
        } else {
          this.currentView = this.menu[0].name
        }
      } catch (e) {

      }
      this.takeawayShow = false
      setGlobalTableId(this.id)
    },
    back () {
      if (this.discountModelShow) {
        this.discountModelShow = false
      } else if (this.buffetDialogShow) {
        this.buffetDialogShow = false
      } else if (this.modificationShow) {
        this.cancel()
      } else if (this.splitOrderListModel.list.length > 0) {
        this.removeAllFromSplitOrder()
      } else if (this.cartListModel.list.length > 0) {
        setCartListInFirebase({}, this.deviceId)
        this.cartListModel.clear()
      } else {
        setCartListInFirebase({}, this.deviceId)
        setOrderListInFirebase({}, this.deviceId)
        goHome()
      }
    },
    discountClear () {
      this.submitDiscount('')
    },

    async getTableDetail () {
      try {
        this.tableDetailInfo = await getCurrentOrderInfo(this.id)
        // 每次读桌都重新赋值，不能留着上一桌的折扣
        this.discountStr = this.tableDetailInfo?.order?.discountStr || null
        if (!this.tableDetailInfo.tableName && !this.tableDetailInfo.tableId) {
          await goHome()
          return
        }
        if (this.tableDetailInfo.isActive) {
          this.tableDetailInfo.consumeTypeName = findConsumeTypeById(this.tableDetailInfo.consumeTypeId).name
        }
        this.refreshReservation()
        await this.getOrderedDish()
      } catch (e) {
        console.log(e, 'error on table')
      }
    },
    async refreshReservation () {
      this.reservations = await getReservationsByTableId(this.id)
    },
    async orderDish (order, print = true) {
      if (this.isSendingRequest) return
      this.isSendingRequest = true
      try {
        if (!(await this.confirmPosPromo(order))) return
        // 配了收银台活动：按报价算好的行提交（每行带减额和活动字段）；没配就是购物车原样
        const payload = submitPayload(order)
        if (!this.haveOrder) {
          const password = await optionalAuthorizeAsync('', GlobalConfig.usePassword, null, false, this.id)
          // 用户取消了密码输入，直接终止下单
          if (password == null) return
          IKUtils.showLoading()
          await informOpenTable(password, this.id)
        } else {
          try {
            const paymentStatus = await getOrderPaymentStatusDetail(this.currentOrderId)
            if (paymentStatus === '1') {
              const res = await IKUtils.showConfirmAsyn(i18n.t('alreadyCheckOutOpenTableAgain'), 'Ooops！')
              if (res.isConfirmed) {
                const password = await optionalAuthorizeAsync('', GlobalConfig.usePassword, null, false, this.id)
                if (password == null) return
                await informOpenTable(password, this.id)
              } else {
                await goHome()
                await this.initialUI()
                return
              }
            }
          } catch (e) {
            console.log(e, 'e')
          }

          IKUtils.showLoading()
        }
        await hillo.post(
          'Complex.php?op=addDishesToTable&_servantPw=' + GlobalConfig.defaultPassword,
          {
            params: JSON.stringify(payload),
            tableId: this.id,
            printingKitchenBon: print ? 1 : 0,
            // POS-659：显式传出单意图。下单 = 现在出（now），「下单不打印」= 永远不出（never）。
            // 老门店后端不读这个字段，仍按上面的 printingKitchenBon 走。
            kitchenBon: print ? 'now' : 'never'
          }
        )
        if (GlobalConfig.printZwichenBonWithTakeawayOrder === '1' && this.consumeTypeId === 2) {
          await reprintOrder(this.currentOrderId, 0)
        }
        showSuccessMessage(i18n.t('Success'))
        printNow()
        this.isSendingRequest = false
        if (GlobalConfig.jumpToHomeWhenOrder !== '1') {
          await this.initialUI()
        } else {
          await goHome()
          await this.initialUI()
        }
      } catch (e) {
        logError(this.$t('JSTableOrderFailed') + addDishesRefusedText(e?.data?.info))
      } finally {
        this.isSendingRequest = false
      }
      if (GlobalConfig.useCustomerDisplay) {
        await setOrderListInFirebase({}, this.deviceId)
        await setCartListInFirebase({}, this.deviceId)
      }
    },
    ...mapMutations(['showErrorDialog']),
    confirmCheckout () {
      this.addCurrentRfDish = true
      if (this.resolveConfirm) {
        this.resolveConfirm() // 手动触发 resolve
      }
      this.showConfirmDialog = false
    },
    async jumpToPayment (paymentType = 'checkOut') {
      // 客人正在手机上线上付款（POS-1067）：先问服务员，再走输密码和付款
      const online = await confirmCheckoutDuringOnlinePayment(this.id, this.tableDetailInfo?.tableName)
      if (!online.proceed) {
        return
      }
      try {
        const paymentStatus = await getOrderPaymentStatusDetail(this.currentOrderId)
        if (paymentStatus === '1') {
          const res = await IKUtils.showConfirmAsyn(i18n.t('alreadyCheckOut'), 'Ooops！')
          if (res.isConfirmed) {
            await goHome()
            await this.initialUI()
            return
          } else {
            await goHome()
            await this.initialUI()
            return
          }
        }
      } catch (e) {
        console.log('e', e)
      }

      const realCheckOut = async (pw) => {
        checkoutFactory.clear()
        checkoutFactory.loadTTDishList(
          paymentType === 'checkOut'
            ? this.orderListModel.list
            : this.splitOrderListModel.list)
        const includesEaDl = checkoutFactory.list.find(it => it.code === 'eaDl') ?? null
        // 分单单独打折（POS-1258）：分出去的部分按自己的折扣、照门店的算法算；没设照旧按主单折扣比例
        const splitDiscountStr = paymentType === 'splitOrder' ? this.splitDiscountStr : null
        const splitTotal = splitDiscountStr != null
          ? this.calcSplitBill(checkoutFactory.list, splitDiscountStr).total
          : null
        const priceTotal = splitTotal ?? round(checkoutFactory.total() * (1 - this.discountRatio), 2)
        if (includesEaDl && priceTotal < 0) {
          this.showConfirmDialog = true
          this.confirmPromise = new Promise((resolve) => {
            this.resolveConfirm = resolve // 存储 resolve
          })
          await this.confirmPromise
          const dish = findDish('eaRf')
          const dishDefault = IKUtils.deepCopy(dish)
          dishDefault.currentPrice = -priceTotal
          dishDefault.originPrice = dishDefault.currentPrice.toString().replace(',', '.')
          dishDefault.price = dishDefault.originPrice
          dishDefault.forceFormat = true
          dishDefault.name = dishDefault.currentName
          checkoutFactory.add(dishDefault, 1)
        }
        this.checkOutModel = {
          total: checkoutFactory.total(),
          count: checkoutFactory.count(),
          list: checkoutFactory.list
        }
        this.checkoutId = this.checkOutModel.list.map(it => it.code)
        const includesEaDp = this.checkOutModel.list.find(it => it.code === 'eaDp') ?? null
        const currentPrice = splitTotal ?? round(this.checkOutModel.total * (1 - this.discountRatio), 2)
        // 待人工处理的线上付款（POS-1096）：结账键盘上出「线上付款」，预填客人已付的金额
        const checkoutInfo = await this.doCheckout({ amount: currentPrice, onlinePay: online.onlinePay })
        const shouldGoHome = paymentType === 'checkOut' && checkoutInfo.returnHome
        IKUtils.showLoading()
        if (checkoutInfo.billType === 1) {
          await writeCompanyInfo({
            orderId: this.currentOrderId,
            reasonOfVisit: checkoutInfo.companyBillInfo.reasonOfVisit,
            companyOrPersonName: checkoutInfo.companyBillInfo.companyOrPersonName,
            locationAndDate: checkoutInfo.companyBillInfo.locationAndDate,
            companyLocation: checkoutInfo.companyBillInfo.companyLocation
          })
        }
        if (includesEaDp) {
          await this.submitRawAddressInfo({ note: includesEaDp.currentName })
        }
        const res = await checkout(Object.assign({
          tableId: this.id,
          dishes: checkoutFactory.list,
          password: pw,
          checkOutType: paymentType,
          splitDiscountStr
        }, checkoutInfo))
        // 订阅了 scanToOrder 时清一下 qr-cart，仅此而已：不阻塞结账/跳转，失败静默
        const tableNameForCart = this.tableDetailInfo?.tableName
        getActiveCodes()
          .then(activeCodes => {
            if ((activeCodes ?? []).includes('scanToOrder') && tableNameForCart) {
              return clearGlobalCart(tableNameForCart)
            }
          })
          .catch(() => {})
        if (res.success) {
          showSuccessMessage(i18n.t('Success'))
        }
        if (shouldGoHome) {
          await goHome()
        }
        if (checkoutInfo.printType === 1) {
          const uuid = await getUUidByOrderId(paymentType === 'checkOut'
            ? this.currentOrderId : res.id)
          await setUuidInFirebase(uuid)
          this.showBillDetailQRDialog({ code: uuid })
        }
        if (paymentType !== 'checkOut' || !checkoutInfo.returnHome) {
          await this.initialUI()
          if (this.orderListModel.count() === 0) {
            if (checkoutInfo.returnHome) {
              await goHome()
            }
          }
        }

        printNow()
      }
      setTimeout(async () => {
        const pw = await optionalAuthorizeAsync(
          '',
          GlobalConfig.checkOutUsePassword,
          '',
          true,
          this.id
        )
        console.log(pw, 'pw')
        // 用户取消密码输入，放弃结账
        if (pw == null) {
          return
        }
        await realCheckOut(pw)
      }, 20)
    },
    ...mapActions(['doCheckout']),
    ...mapMutations(['showBillDetailQRDialog']),
    async cartListModelClear () {
      this.cartListModel.clear()
    },
    async mergeTable () {
      const password = await popAuthorize(
        GlobalConfig.mergeTableUseBossPassword ? 'boss' : ''
      )
      if (password) {
        const tableName = await showTableSelector((t) => TableFilter.activeFilter(t, this.tableDetailInfo.tableName))
        if (!tableName) return
        await safeRequest(async () => {
          const res = await hillo.post('Tables.php?op=mergeTables', {
            oldTableName: this.tableDetailInfo.tableName,
            newTableName: tableName
          })

          if (res) {
            goHome()
          }
        })
      }
    },
    async changeTable () {
      const password = await popAuthorize(
        GlobalConfig.changeTableUseBossPassword ? 'boss' : ''
      )
      if (password) {
        const tableName = await showTableSelector(TableFilter.notActiveFilter)
        if (!tableName) return
        console.log(this.tableDetailInfo.tableName)
        const res = await hillo.post('Tables.php?op=change', {
          oldTableName: this.tableDetailInfo.tableName,
          newTableName: tableName
        })
        if (res) {
          goHome()
        }
      }
    },
    dishesChangeTable: async function () {
      const password = await popAuthorize(
        GlobalConfig.changeTableUseBossPassword ? 'boss' : ''
      )
      if (password) {
        const tableName = await showTableSelector()
        if (!tableName) return
        const res = await hillo.post('Complex.php?op=dishesChangeTable', {
          oldTableName: this.tableDetailInfo.tableName,
          newTableName: tableName,
          dishes: JSON.stringify(this.splitOrderListModel.list)
        })
        if (res) {
          loadingComplete()
          await this.initialUI()
        }
      }
    },
    ...mapActions(['showOrderAcceptDialog']),
    async acceptOrder (reason = 'ok') {
      let time = null
      if (this.consumeTypeId === 2) {
        const t = await this.showOrderAcceptDialog()
        const addressInfo = this.realAddressInfo
        let timeReal = dayjs()
        if (addressInfo) {
          if (addressInfo.date && addressInfo.time) {
            timeReal = dayjs(
              addressInfo.date + ' ' + addressInfo.time,
              'YYYY-MM-DD HH:mm'
            )
          }
        }
        timeReal = timeReal.add(t, 'm')
        time = timeReal.format('DD.MM.YYYY HH:mm')
      }
      await acceptOrder(time ?? reason, this.id)
      await this.initialUI()
    },
    async rejectOrder () {
      const res = await fastSweetAlertRequest(
        i18n.t('RevocationDishReason'),
        'text',
        'Orders.php?op=rejectTakeAwayOrder',
        'reason',
        { tableId: this.id }
      )
      if (res) {
        await goHome()
      }
    },
    async reprintOrder () {
      this.isSendingRequest = true
      try {
        const res = await IKUtils.showConfirmAsyn(this.$t('AreYouSureToContinue'), this.$t('ReprintAllDishes'))
        if (res.isConfirmed) {
          await hillo.post('Printer.php?op=questReprintOrder', {
            orderId: this.currentOrderId
          })
        }
        toast()
      } catch (e) {
      } finally {
        this.isSendingRequest = false
      }
    },
    async zwitchenBon () {
      this.isSendingRequest = true
      try {
        await reprintOrder(this.currentOrderId, 0)
        toast()
      } catch (e) {
      } finally {
        this.isSendingRequest = false
      }
    },
    printZwichenBon: function () {
      printZwichenBonPost(this.id, this.splitOrderListModel.list)
    },
    async submitDiscount (discountStr = null) {
      if (this.$refs.discount) {
        await this.$refs.discount.submitDiscount(discountStr)
      }
    },
    needSplitOrder: async function () {
      // 设了分单折扣（POS-1258）：菜全分出去了、折扣超了、主单剩下的菜不够减主单的折扣，都先拦下，选的菜和折扣留着
      if (this.splitDiscountStr != null) {
        if (this.splitDiscountLoading) return
        // 门店可能在设完折扣以后升级了（POS-1625）：付款前再问一次按哪种价挪，键盘上的数才和账单一样
        this.splitDiscountLoading = true
        try {
          this.splitKeepsLinePrice = await loadSplitKeepsLinePrice()
        } catch (e) {
          console.log(e)
          IKUtils.showError(this.$t('SplitDiscountDishUnknown'))
          return
        } finally {
          this.splitDiscountLoading = false
        }
        // 等的时候把菜都放回去了：不结账
        if (this.splitOrderListModel.list.length === 0) return
      }
      // 等的时候折扣可能被取消、菜也可能又选了：按现在的状态判断，取消了折扣就走普通分单 / 整桌结账
      if (this.splitDiscountStr != null) {
        const split = this.splitOrderListModel.list
        const problem = splitDiscountProblem({
          split,
          rest: this.orderListModel.list,
          discountStr: this.splitDiscountStr,
          mainDiscountStr: this.discountStr,
          flags: this.dishFlags,
          keepsLinePrice: this.splitKeepsLinePrice
        })
        if (problem) {
          IKUtils.showError(this.$t(problem))
          return
        }
        if (!(await this.authorizeSplitRatio(this.calcSplitBill(split, this.splitDiscountStr).ratio))) return
      }
      if (this.orderListModel.count() === 0) {
        this.orderListModel.loadTTDishList(this.splitOrderListModel.list)
        this.splitOrderListModel.clear()
        this.jumpToPayment()
      } else {
        this.jumpToPayment('splitOrder')
      }
    },

    async setOrderListByTableNameInFirebase (orderListModelList) {
      // upload orderList to Firebase
      const constData = {}
      let number = 1
      if (orderListModelList.length > 0) {
        orderListModelList.forEach(orderItem => {
          const result = {}
          Object.keys(orderItem).filter(key => {
            return key !== 'change' && key !== 'displayApply'
          }).forEach(key => {
            result[key] = orderItem[key]
          })
          const dishKey = 'dish_' + orderItem.dishesId + number
          number++
          constData[dishKey] = result
        })
      }
      await setOrderListInFirebase(constData, this.deviceId)
    },
    async setCartListByTableNameInFirebase (dishList) {
      const constData = {}
      let number = 1
      if (dishList.length > 0) {
        dishList.forEach(dish => {
          const result = {}
          Object.keys(dish).filter(key => {
            return (key !== 'change' && key !== 'edit' &&
                key !== 'apply' &&
                key !== 'langs' && key !== 'langsDesc' &&
                key !== 'modInfo' && key !== 'options')
          }).forEach(key => {
            result[key] = dish[key]
          })

          result.hasAppend = false

          if (result.displayApply.length > 0) {
            const aNameArr = []
            const priceInfoArr = []
            result.displayApply.forEach(i => {
              aNameArr.push((i.groupName + ':' + i.value))
              priceInfoArr.push(i.priceInfo)
            })

            result.aNameArr = aNameArr
            result.priceInfoArr = priceInfoArr
            result.hasAppend = true
          }

          const dishKey = 'cart_' + dish.code + number
          number++

          constData[dishKey] = result
        })
      }

      await setCartListInFirebase(constData, this.deviceId)
    }

  },
  computed: {
    ...mapState(['dineOpenDoneSeq']),
    showDiscountBtn () {
      return this.Config.hideDiscountBtn !== '1'
    },
    /** 选中的行按能不能单菜打折分开（POS-1131，口径见 posPromo 的 isPromoRow）：{ plain, promo } */
    selectedByPromo () {
      return splitByPromo(this.splitOrderListModel.list)
    },
    /** 单菜打折只打在没有活动的行上；整单打折照旧把选中的行原样传给折扣框 */
    discountDishes () {
      return this.useDishesDiscount ? this.selectedByPromo.plain : this.splitOrderListModel.list
    },
    /** 分单按钮上的金额（设了分单折扣时）：和门店算出的账单一样；现在不能这样分单（折扣超了等）就显示 —，不显示错的数 */
    splitPayTotal () {
      const query = { split: this.splitOrderListModel.list, discountStr: this.splitDiscountStr, flags: this.dishFlags, keepsLinePrice: this.splitKeepsLinePrice }
      return splitDiscountProblem(query) ? null : this.calcSplitBill(query.split, query.discountStr).total
    },
    /**
     * 右边主单列表的折扣比例：设了分单折扣时主单的折扣全部留在剩下的菜上（12-04 拍板 1-B），按剩下的菜照门店的算法重算；
     * 没设照旧
     */
    mainListDiscountRatio () {
      if (this.splitDiscountStr == null) return this.discountRatio
      const bill = calcBill(this.orderListModel.list, this.discountStr, this.dishFlags, false)
      const rest = this.orderListModel.total()
      if (!bill || rest === 0) return 0
      const off = rest - (bill.exceeds ? 0 : bill.total)
      return Math.abs(off) < 0.005 ? 0 : off / rest
    },
    /** 分单打折框先填的值：设过就用设过的，主单是百分比就填主单的（12-04 拍板 2-A，店员可改） */
    splitDiscountInitial () {
      if (this.splitDiscountStr != null) return this.splitDiscountStr
      return String(this.discountStr ?? '').includes('p') ? this.discountStr : ''
    },
    discountSkippedPromoCount () {
      return this.useDishesDiscount ? this.selectedByPromo.promo.length : 0
    },
    menu () {
      const menu = [{
        icon: 'mdi-book-open',
        name: 'Menu',
        disable: () => this.haveOrder && this.consumeTypeStatusId < 1
      }]
      if (this.consumeTypeId === 2) {
        menu.push({
          icon: 'mdi-map-clock',
          name: 'Delivery',
          disable: () => this.haveOrder && this.consumeTypeStatusId < 1
        })
      }
      menu.push(
        {
          icon: 'mdi-calendar-blank-outline',
          name: 'Reservation',
          disable: () => (this.haveOrder && this.consumeTypeStatusId < 1) || this.reservations.length === 0
        }
      )
      return menu
    },
    currentOrderId () {
      return this.tableDetailInfo
        ?.order?.id
    },
    currentTableName () {
      return this.tableDetailInfo
        ?.tableName
    },
    canOperate () {
      return this.haveOrder && this.consumeTypeStatusId > 1
    },
    haveOrder () {
      return !!this.currentOrderId
    },
    sourceMarks: function () {
      return this.tableDetailInfo?.order?.sourceMarks ?? []
    },
    totalPrice: function () {
      return this.tableDetailInfo?.order?.totalPrice ?? 0
    },
    realAddressInfo () {
      if (this.tableDetailInfo?.order.rawAddressInfo?.length > 0) {
        try {
          return JSON.parse(this.tableDetailInfo.order.rawAddressInfo)
        } catch (e) {
          return null
        }
      } else {
        return null
      }
    },
    consumeTypeId () {
      return parseInt(this.tableDetailInfo?.order?.consumeTypeId ?? 1)
    },
    realConsumeTypeId () {
      return this.overrideConsumeTypeId && this.overrideConsumeTypeId !== this.consumeTypeId
        ? this.overrideConsumeTypeId
        : this.consumeTypeId ?? 1
    },
    consumeTypeStatusId () {
      return parseInt(this.tableDetailInfo?.order?.consumeTypeStatusId ?? 2)
    },
    currentMenu () {
      const normalActions = []
      if (this.canOperate) {
        normalActions.push({
          title: 'reprint',
          icon: 'mdi-printer',
          color: 'red',
          action: () => {
            this.reprintOrder()
          }
        })
        if (this.consumeTypeId !== 2) {
          normalActions.push({
            title: 'tableChange',
            icon: 'mdi-swap-horizontal',
            color: 'indigo',
            action: () => {
              this.changeTable()
            }
          })
          normalActions.push({
            title: 'tableMerge',
            icon: 'mdi-merge',
            color: 'green',
            action: () => {
              this.mergeTable()
            }
          })
        }
        normalActions.push({
          title: 'WaiterTransfer',
          icon: 'mdi-account',
          color: 'deep-orange',
          action: () => {
            this.changeServant()
          }
        })
        if (canChangeToBuffet(this.consumeTypeId)) {
          normalActions.push({
            title: 'ChangeToBuffet',
            icon: 'mdi-silverware',
            color: 'deep-orange',
            action: () => {
              this.buffetDialogShow = true
            }
          })
        }
      } else if (this.consumeTypeStatusId < 2) {
        normalActions.push({
          icon: 'mdi-check',
          color: 'success',
          title: 'Accept',
          action: () => {
            this.acceptOrder()
          }
        })
        normalActions.push({
          icon: 'mdi-close',
          color: 'error',
          title: 'Reject',
          action: () => {
            this.rejectOrder()
          }
        })
      }
      return [
        {
          title: 'Return',
          icon: 'mdi-arrow-left',
          color: 'grey',
          action: () => {
            this.back()
          }
        },
        ...normalActions
      ]
    },
    /** 购物车显示：配了收银台活动就是算好价的行（POS-1106），没配就是购物车原样 */
    cartDisplayModel () {
      const rows = pricedRows(this.cartListModel.list)
      if (!rows) return this.cartListModel
      return {
        list: rows,
        total: () => rows.reduce((t, r) => t + r.realPrice * r.count, 0),
        count: () => rows.reduce((t, r) => t + r.count, 0)
      }
    },
    /** 收银台活动报价看的东西：每行的份数、规格、用餐方式、手动折扣，加上这一单的用餐方式 */
    posPromoInput () {
      return JSON.stringify([this.consumeTypeId, this.cartListModel.list.map(it => [
        it.hash, it.count, it.overrideConsumeTypeId, it.tempDiscountStr, (it.apply ?? []).map(a => a.selectId)
      ])])
    },
    menuBadgeKey () {
      return [parseInt(this.realConsumeTypeId) === 2, promoLang(), this.id]
    },
    /**
     * 客显同步的购物车：配了收银台活动就同步算好价的行（折后价、赠品、换购，离线时是原价），和快消版 SecondScreenCart 一样；
     * 没配就是购物车原样（POS-1106）
     */
    customerDisplayCart () {
      const model = this.cartDisplayModel
      return model === this.cartListModel
        ? this.cartListModelHash.map(it => it.allInfo)
        : customerDisplayRows(model.list)
    },
    cartListModelHash () {
      return this.cartListModel.list.map(it => {
        return {
          name: it.name,
          count: it.count,
          allInfo: it
        }
      })
    },
    checkoutShow () {
      return this.$store.state.showCheckoutDialog
    },
    orderListModelList () {
      return this.orderListModel.list
    },
    filteredDepositList () {
      if (!this.depositNoteFilter) {
        return this.allDepositList
      }
      return this.allDepositList.filter(item => {
        const note = this.readJson(item.rawAddressInfo).toLowerCase()
        return note.includes(this.depositNoteFilter.toLowerCase())
      })
    }
  },
  watch: {
    /** 在这一桌上确认了扫码请求（POS-883）：云端可能开了桌、改了人数和类型，重新读这一桌 */
    dineOpenDoneSeq () {
      if (this.$route.name === 'table') this.getTableDetail()
    },
    async checkoutShow (val) {
      if (!val) {
        this.checkoutId = []
      }
      await setCheckOutStatusInFirebase(val, this.deviceId, this.checkoutId)
    },
    posPromoInput () {
      if (this.cartListModel.list.length === 0) resetPosPromo()
      else onCartChanged(this.cartListModel.list, this.consumeTypeId)
    },
    menuBadgeKey ([takeaway]) {
      loadMenuBadges(takeaway)
    },
    customerDisplayCart (val) {
      this.setCartListByTableNameInFirebase(val)
    },
    orderListModelList (val) {
      this.setOrderListByTableNameInFirebase(val)
    },
    /** 分单的菜都放回去了，分单折扣也一起清掉（POS-1258） */
    'splitOrderListModel.list.length' (n) {
      if (n === 0) this.splitDiscountStr = null
    }
  },
  async activated () {
    // keep-alive 缓存后重新进入时，清除可能残留的请求中状态
    this.isSendingRequest = false
    this.globalLoading = true
    try {
      await this.initialUI()
    } catch (e) {
      IKUtils.showError(e.message)
      console.log(e)
    }
    // 收银台活动角标（POS-1106）：进点菜页读一次，5 分钟内同一种用餐方式和语言不重读
    loadMenuBadges(parseInt(this.realConsumeTypeId) === 2)

    this.globalLoading = false
    this.currentMemberId = null
  },
  beforeDestroy () {
    // 移除事件监听器
    window.removeEventListener('keydown', this.handleKeydown)
  },
  async mounted () {
    this.globalLoading = true
    try {
      await getConsumeTypeList()
      this.consumeTypeList = consumeTypeList
      await this.initialUI()
      if (GlobalConfig.escBackToHome === '1') {
        window.addEventListener('keydown', this.handleKeydown)
      }
    } catch (e) {
      IKUtils.showError(e.message)
      console.log(e)
    }

    this.globalLoading = false
  }
}
</script>

<style scoped>

.gradient {
  background: #3a7bd5; /* fallback for old browsers */
  background: linear-gradient(to bottom, #3e3e3e, #341d33); /* W3C, IE 10+/ Edge, Firefox 16+, Chrome 26+, Opera 12+, Safari 7+ */

}

.navigationPillItem {
  border-radius: 12px;
  display: flex;
  color: white;
  align-items: center;
  padding: 8px 16px;
}

.navigationPillItem.active {
  background: rgba(255, 255, 255, 0.2) !important;
  font-weight: bold;
}

.v-navigation-drawer >>> .v-navigation-drawer__border {
  display: none
}

/* Deposit List Dialog Styles */
.deposit-list-dialog {
  border-radius: 8px;
  overflow: hidden;
}

.subtitle-background {
  background-color: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
}

.deposit-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  grid-gap: 16px;
}

.deposit-card {
  border-radius: 8px;
  transition: all 0.3s ease;
  cursor: pointer;
  border: 1px solid #e0e0e0;
}

.deposit-card.on-hover {
  border-color: var(--v-primary-base);
  transform: translateY(-4px);
}

.deposit-card .v-card__text {
  padding: 16px !important;
}

.deposit-card:hover {
  background-color: #fafafa;
}

</style>
