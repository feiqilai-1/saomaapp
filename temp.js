const CONFIG = {
  // 本地服务器推送地址
  serverUrl: 'http://localhost:3000/api/inventory/deduct',

  // 订单列表接口路径关键字（用于识别目标请求）
  orderListPath: '/gw/api/unified/r/order/list/page/unprocessed',

  // localStorage 存储键名
  storageKeys: {
    processed: 'meituan_processed_orders_v2',  // 已处理订单ID
    orderList: 'meituan_order_queue_v2'      // 待推送订单
  },
  shopMap: {
    '23838655': 0, // 爱洽店铺id
    '25009268': 1, // 可爱兽店铺id
  }
};



/**
     * 处理订单数据
     * @param {Object} responseData - 接口返回的原始数据
     * @param {string} source - 数据来源 (fetch/xhr)
     */
    function processMeituanSearchData(responseData, source = 'unknown') {
        try {
            const orderSet = new Set(JSON.parse(localStorage.getItem(CONFIG.storageKeys.processed)) || [])

            // 检查响应数据格式是否正确
            if (responseData && responseData.code === 0 && responseData.data && responseData.data.productList) {
                const orderList = []
                responseData.data.orderList.forEach(item => {
                    const detail = JSON.parse(item?.orderInfo || {})
                    if (orderSet.has(detail.unifiedBasicInfo.wmOrderViewId || detail.unifiedBasicInfo.orderStatus !== 8)) {
                        return
                    }

                    let projects = []
                    detail.orderFoodBlockBO?.cartDetailVOs?.forEach(({ details }) => {
                        details?.forEach(item => projects.push({
                            foodName: item.foodName,
                            foodId: item.foodId,
                            count: item.count
                        }));
                    })
                    orderList.push({
                        id: detail.unifiedBasicInfo.wmOrderViewId,
                        time: detail.unifiedBasicInfo.orderTimeFmt,
                        shopIndex: CONFIG.shopMap[detail.unifiedBasicInfo.unifiedBasicInfo.wmPoiId],
                        status: detail.unifiedBasicInfo.orderStatus,
                        projects
                    })

                    orderSet.add(detail.unifiedBasicInfo.wmOrderViewId)
                })
                localStorage.setItem(CONFIG.storageKeys.processed, JSON.stringify([...orderSet]))

                const allOrder = JSON.parse(localStorage.getItem(CONFIG.storageKeys.orderList)) || []
                pushSingle([...allOrder, ...orderList]).then(() => {
                    localStorage.setItem(CONFIG.storageKeys.orderList, '[]')
                }).catch(err => {
                    localStorage.setItem(CONFIG.storageKeys.orderList, JSON.stringify([...allOrder, ...orderList]))
                })
            }
        } catch (error) {
            console.error(`【美团医药】${source}处理响应数据失败:`, error);
        }
        return null;
    }
let data = {
  "code": 0,
  "msg": "success",
  "serverTime": 1773822595,
  "data": {
    "orderList": [
      {
        "businessType": 300,
        "commonInfo": "{\"wm_poi_order_dayseq\":5,\"wm_order_id_view\":302041253938248777,\"wmOrderViewIdStr\":\"302041253938248777\",\"order_time\":1773809841,\"delivery_btime\":0,\"estimateArrivalTime\":1773811944,\"poiPushDay\":0,\"orderStatus\":4,\"flashOrder\":false,\"payStatus\":0,\"logisticsStatus\":0,\"isLogisticsAbnormal\":false,\"foodDoneStatus\":0,\"pickType\":0,\"wmOrderPayType\":0,\"estimateArrivalTimeLeft\":0,\"estimateArrivalTimeRight\":0,\"jointOrder\":false,\"hasRemark\":false,\"shippingNoThreshold\":false,\"transferOrder\":false,\"isPreOrder\":false,\"isPreSale\":false,\"logisticsCode\":\"0000\",\"logisticsScene\":0,\"shippingService\":2010,\"estimatedDeliveryTime\":0,\"estimateArrivalTimeV2\":0,\"isFlowerTransferOrder\":false,\"gbOrder\":0,\"gbFeedBackStatus\":-1,\"gbWaitFeedBackTag\":0,\"findMedicinePending\":false,\"findMedicineVerified\":false,\"selfNoPickUp\":false,\"selfPickUp\":false,\"tbOrder\":0,\"orderSoundType\":0,\"shenZhenSubsidyOrder\":0,\"preSale\":false,\"preOrder\":false}",
        "orderInfo": "{\"orderChargeBlockBO\":{\"giftDetails\":[{\"typeDesc\":\"满赠优惠\",\"name\":\"收藏店铺送好礼\",\"priceText\":\"¥4.0\",\"num\":1,\"totalPriceText\":\"¥4.00\"}],\"settlementItems\":[{\"type\":2,\"name\":\"打包费\",\"priceText\":\"￥1.00\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":false,\"type\":0,\"title\":null,\"formulaDesc\":null,\"desc\":null,\"details\":null,\"priceText\":null,\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":0.0,\"tipsContent\":null},{\"type\":3,\"name\":\"小计\",\"priceText\":\"￥222.90\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":false,\"type\":0,\"title\":null,\"formulaDesc\":null,\"desc\":null,\"details\":null,\"priceText\":null,\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":0.0,\"tipsContent\":null},{\"type\":4,\"name\":\"商家活动支出\",\"priceText\":\"-￥136.80\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":true,\"type\":1,\"title\":\"活动支出详情\",\"formulaDesc\":null,\"desc\":null,\"details\":[{\"name\":\"购买情趣用品玩具1盒装原价79.0元现价19.0元\",\"priceText\":\"-￥60.00\",\"subDetails\":null},{\"name\":\"购买【小仙女初体验】亲肤仿真阳具用肉色手动小号(13*3cm)*1只/盒原价48.0元现价15.8元\",\"priceText\":\"-￥32.20\",\"subDetails\":null},{\"name\":\"购买大胆爱吧润滑避孕套10只【超值Love】亲密薄放心爱套原价38.0元现价25.9元\",\"priceText\":\"-￥12.10\",\"subDetails\":null},{\"name\":\"购买【水润超滑】弱酸性配方润滑油剂极润盈嫩人体润滑液200ml原价15.0元现价6.8元\",\"priceText\":\"-￥8.20\",\"subDetails\":null},{\"name\":\"购买G点大颗粒型玻尿酸避孕套3只冰火259大颗粒成人高潮套BY原价9.0元现价2.8元\",\"priceText\":\"-￥6.20\",\"subDetails\":null},{\"name\":\"购买【花式高潮】吮吸强震动三跳蛋潮嗨潮跳蛋(USB直插+三跳)(紫色)1只/袋原价29.9元现价23.8元\",\"priceText\":\"-￥6.10\",\"subDetails\":null},{\"name\":\"满减配送费满68.0元减1.0元\",\"priceText\":\"-￥1.00\",\"subDetails\":null},{\"name\":\"用户使用了商家代金券减7元\",\"priceText\":\"-￥7.00\",\"subDetails\":null},{\"name\":\"满30.0元赠收藏店铺送好礼*1\",\"priceText\":\"-￥4.00\",\"subDetails\":null}],\"priceText\":\"-￥136.80\",\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":0.0,\"tipsContent\":null},{\"type\":5,\"name\":\"佣金\",\"priceText\":\"-￥7.06\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":true,\"type\":2,\"title\":\"佣金\",\"formulaDesc\":null,\"desc\":null,\"details\":[{\"name\":\"计算规则详见协议和对账单\",\"priceText\":null,\"subDetails\":null}],\"priceText\":null,\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":0.0,\"tipsContent\":null},{\"type\":8,\"name\":\"店铺环保捐赠\",\"priceText\":\"-￥0.01\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":true,\"type\":2,\"title\":null,\"formulaDesc\":null,\"desc\":\"商家参与青山捐助计划，每单将捐献一定金额助力环保\",\"details\":null,\"priceText\":null,\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":0.0,\"tipsContent\":null},{\"type\":9,\"name\":\"顾客支付配送费\",\"priceText\":\"￥1.00\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":false,\"type\":0,\"title\":null,\"formulaDesc\":null,\"desc\":null,\"details\":null,\"priceText\":null,\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":0.0,\"tipsContent\":null},{\"type\":17,\"name\":\"本单顾客实际支付（已支付）\",\"priceText\":\"￥88.10\",\"nameTag\":null,\"tipsInfo\":{\"isShow\":false,\"type\":0,\"title\":null,\"formulaDesc\":null,\"desc\":null,\"details\":null,\"priceText\":null,\"detailUrl\":null,\"priceTextGreyDisplayKeyword\":null},\"subSettlementItems\":null,\"price\":88.1,\"tipsContent\":null}],\"settlementAmounts\":[{\"type\":5,\"name\":\"本单预计收入\",\"priceText\":\"￥81.03\",\"heighlight\":false,\"tipsInfo\":null,\"price\":0.0,\"leftSettlementInfo\":null}],\"finalSettlementAmount\":81.03,\"userPayTotalAmount\":88.1},\"orderFoodBlockBO\":{\"foodKindsAndNum\":\"共6件商品\",\"cartDetailVOs\":[{\"cartName\":\"1号口袋\",\"details\":[{\"foodName\":\"【花式高潮】吮吸强震动三跳蛋潮[谜姬]嗨潮跳蛋(USB直插+三跳 紫色)1只/袋 (USB款-三跳蛋)\",\"count\":1,\"originFoodPrice\":\"￥29.90\",\"foodId\":34260087263,\"detailId\":\"7253219189138\",\"totalFoodPrice\":\"￥29.90\",\"cartId\":0,\"foodRealPayTotalPrice\":\"￥22.02\",\"unit\":\"份\",\"foodNameTags\":null},{\"foodName\":\"[名流]G点大颗粒型玻尿酸避孕套3只冰火259大颗粒成人高潮套BY (52mm*3只/盒 “福利款不点亮店铺右上角⭐视为无效哈~”)\",\"count\":1,\"originFoodPrice\":\"￥9.00\",\"foodId\":24536845183,\"detailId\":\"7253219189202\",\"totalFoodPrice\":\"￥9.00\",\"cartId\":0,\"foodRealPayTotalPrice\":\"￥2.59\",\"unit\":\"份\",\"foodNameTags\":null},{\"foodName\":\"【水润超滑】弱酸性配方润滑油剂[独爱]极润盈嫩人体润滑液200ml (200ml/瓶)\",\"count\":1,\"originFoodPrice\":\"￥15.00\",\"foodId\":24535392782,\"detailId\":\"7253219189266\",\"totalFoodPrice\":\"￥15.00\",\"cartId\":0,\"foodRealPayTotalPrice\":\"￥6.29\",\"unit\":\"份\",\"foodNameTags\":null},{\"foodName\":\"[LILO]情趣用品玩具1盒装\",\"count\":1,\"originFoodPrice\":\"￥79.00\",\"foodId\":24536804876,\"detailId\":\"7253219189330\",\"totalFoodPrice\":\"￥79.00\",\"cartId\":0,\"foodRealPayTotalPrice\":\"￥17.61\",\"unit\":\"份\",\"foodNameTags\":null},{\"foodName\":\"【小仙女初体验】亲肤仿真阳具用[慕欢]肉色手动小号(13*3cm)*1只/盒 (1只/盒)\",\"count\":1,\"originFoodPrice\":\"￥48.00\",\"foodId\":34259210884,\"detailId\":\"7253219189394\",\"totalFoodPrice\":\"￥48.00\",\"cartId\":0,\"foodRealPayTotalPrice\":\"￥14.62\",\"unit\":\"份\",\"foodNameTags\":null},{\"foodName\":\"[杜蕾斯]大胆爱吧润滑避孕套10只【超值Love】亲密薄放心爱套 (52mm*10只/盒)\",\"count\":1,\"originFoodPrice\":\"￥38.00\",\"foodId\":24537164432,\"detailId\":\"7253219189458\",\"totalFoodPrice\":\"￥38.00\",\"cartId\":0,\"foodRealPayTotalPrice\":\"￥23.97\",\"unit\":\"份\",\"foodNameTags\":null}]}],\"remarkInfo\":{\"remark\":\"\"},\"invoiceInfo\":{\"isShow\":false,\"invoiceTitle\":null,\"invoiceTaxpayerId\":null,\"uploadBtn\":null,\"content\":null},\"foodRealPayExtInfo\":{\"foodRealPayShowType\":1,\"foodRealPayNoticeMsg\":\"拟计算为用户实付价格 仅供参考\"}},\"orderRefundBlockBO\":{\"refundTitle\":null,\"refundGoodsInfoList\":[],\"refundDescUrl\":\"https://page.meituan.net/html/1706845048743_ee4899/index.html\"},\"orderCansunBlockBO\":{\"isShow\":false,\"canSunRecords\":null,\"cansunInfoList\":[],\"poiInGray\":true},\"unifiedBasicInfo\":{\"wmOrderViewId\":\"302041253938248777\",\"dayseq\":\"5\",\"orderTag\":0,\"orderStatusDesc\":\"骑手已送达\",\"wmPoiId\":23838655,\"wmPoiCityName\":\"遂宁市\",\"wmPoiName\":\"爱洽情趣成人用品（船山店·避孕套·飞机杯·跳蛋）\",\"orderTimeFmt\":\"03-18 12:57\",\"showConfirmButton\":false,\"cancelButton\":{\"isShow\":true,\"content\":\"取消订单并退款\",\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0,\"canClick\":true,\"dialogTitle\":null,\"dialogContent\":null,\"type\":0,\"notClickToast\":null},\"confirmTime\":1773809847,\"expectTimeVO\":{\"expectPrefix\":\"建议 \",\"expectTimeFmt\":\"13:32\",\"expectSuffix\":\" 前送达\",\"cycleOrderDescForNew\":\"\",\"cycleOrderDescForHistory\":\"\",\"cycleOrderDescForProcessing\":\"\",\"expectType\":0,\"showTips\":false,\"suggestDeliveryTimeVO\":null,\"etaTips\":null},\"postSellerId\":0,\"orderModifyInfo\":null,\"topBannerInfoList\":[{\"type\":3,\"text\":\"订单将于 03-18 17:12 时自动完成并在当日生成账单；如用户确认收货，订单将立即完成\",\"highlightText\":null,\"clickType\":0,\"url\":null,\"timer\":{\"isShow\":false,\"showType\":0,\"showTime\":0,\"prefix\":null,\"suffix\":null,\"fixedTimeDesc\":null,\"serverTime\":1773822595,\"fixedTimeDescTips\":null}}],\"wordLabels\":[],\"iconWordLabels\":[],\"insuranceList\":null,\"showPrintButton\":true,\"showCustomerServiceButton\":false,\"poiName\":\"爱洽情趣成人用品（船山店·避孕套·飞机杯·跳蛋）\",\"cityName\":\"遂宁市\",\"showGPRSAutoConfirmBtn\":false,\"medicareTag\":0,\"b2cOrder\":false,\"orderTimeDateInfo\":null,\"preDays\":0,\"orderStatus\":4,\"orderTime\":0,\"showDiffPriceRefundButton\":false,\"partRefundButton\":{\"isShow\":true,\"content\":\"部分退款\",\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0,\"canClick\":true,\"dialogTitle\":null,\"dialogContent\":null,\"type\":0,\"showType\":0,\"styleType\":0},\"printInfo\":null,\"isCycleOrder\":false,\"supportFlexibleRefund\":false,\"isPreOrder\":false,\"isPreSaleOrder\":false,\"orderCycleInfo\":null,\"bottomDescriptionInfo\":null,\"phoneButton\":{\"isShow\":false,\"phoneType\":null,\"content\":null,\"contentHighlightList\":null},\"estimateArrivalTime\":0,\"estimateArrivalTimeLeft\":0,\"estimateArrivalTimeRight\":0,\"jointOrder\":false,\"virtualOrder\":false,\"thirdOrderName\":null,\"thirdOrderId\":null,\"deliveryBtime\":0,\"printCnt\":\"\",\"showCopyOrderButton\":true,\"orderCopyContent\":\"3月18日  #5号单#  爱洽情趣成人用品（船山店·避孕套·飞机杯·跳蛋）  刘(先生)  为保护顾客隐私，电话及地址已隐藏  【花式高潮】吮吸强震动三跳蛋潮[谜姬]嗨潮跳蛋(USB直插+三跳 紫色)1只/袋 (USB款-三跳蛋) 1份  [名流]G点大颗粒型玻尿酸避孕套3只冰火259大颗粒成人高潮套BY (52mm*3只/盒 “福利款不点亮店铺右上角⭐视为无效哈~”) 1份  【水润超滑】弱酸性配方润滑油剂[独爱]极润盈嫩人体润滑液200ml (200ml/瓶) 1份  [LILO]情趣用品玩具1盒装 1份  【小仙女初体验】亲肤仿真阳具用[慕欢]肉色手动小号(13*3cm)*1只/盒 (1只/盒) 1份  [杜蕾斯]大胆爱吧润滑避孕套10只【超值Love】亲密薄放心爱套 (52mm*10只/盒) 1份  合计：88.1元 (已付款)  在线支付订单\",\"newLabelSwitch\":true,\"orderTypeLabels\":\"[]\",\"orderMark\":\"\",\"orderBizLabels\":\"[]\",\"showTracingCodeButton\":false,\"orderCommonTip\":\"\"},\"unifiedUserInfo\":{\"wmUserId\":4604582210,\"recipientName\":\"刘(先生)\",\"recipientPhoneVO\":{\"appRecipientPhoneVO\":null,\"pcRecipientPhoneVO\":{\"phoneTips\":\"\",\"pcPhoneVOS\":[{\"type\":2,\"name\":\"隐私号码\",\"phoneShow\":\"17882959926 转 9169\",\"queryPrivacyPhoneButtonVO\":{\"isShow\":false,\"content\":null,\"canClick\":true,\"type\":0,\"clickDialogVO\":null}},{\"type\":2,\"name\":\"备用号码1\",\"phoneShow\":\"18582488419 转 7839\",\"queryPrivacyPhoneButtonVO\":{\"isShow\":false,\"content\":null,\"canClick\":true,\"type\":0,\"clickDialogVO\":null}},{\"type\":1,\"name\":\"顾客电话\",\"phoneShow\":\"手机尾号9590\",\"queryPrivacyPhoneButtonVO\":{\"isShow\":false,\"content\":null,\"canClick\":true,\"type\":2,\"clickDialogVO\":null}}],\"realNameAuthPrompt\":null}},\"customerAddressVO\":{\"isShow\":true,\"showAddress\":true,\"recipientAddress\":\"一刻入梦·怀采·柔式SPA(滨江北路5店) (662)\",\"isHide\":true,\"distanceText\":\"3.25km\",\"showMapBtn\":true,\"showMapDeadline\":0,\"distanceAndAddressVO\":{\"inArea\":0,\"addressLatitude\":30527724,\"addressLongitude\":105569416,\"poiLatitude\":30504301,\"poiLongitude\":105584801,\"orderDistance\":3252.0},\"mapInfo\":null,\"distance\":3252.0},\"noFaceDeliveryVO\":null,\"showIMBtn\":true,\"customerLabels\":[{\"type\":2,\"text\":\"下单8次\"},{\"type\":3,\"text\":\"收藏门店\"}],\"preMakerInfo\":null,\"userModifyVO\":null,\"rxOrder\":false,\"userTipVoList\":null},\"unifiedMealInfo\":{\"isShow\":true,\"foodDoneButtonVO\":{\"isShow\":false,\"content\":\"拣货完成\",\"canClickButtonTime\":0,\"needHighlight\":false},\"foodLackButtonVO\":null,\"productRealPicVO\":null,\"foodLackReplaceVO\":null,\"suggestPickTimeText\":\"\",\"scanGunPickText\":null,\"autoDeliveryPickTimer\":null,\"pickTimeInfo\":{\"isShow\":false,\"showType\":0,\"showTime\":0,\"prefix\":null,\"suffix\":null,\"fixedTimeDesc\":null,\"serverTime\":1773822595,\"fixedTimeDescTips\":null},\"statusDesc\":\"未上报拣货\",\"orderSnInfoVO\":null,\"uploadBarVO\":null,\"uploadActiveVO\":null,\"foodDoneUIVersion\":0,\"foodTransitionalColor\":null},\"unifiedLogisticsInfo\":{\"isShow\":true,\"logisticsTitleVO\":{\"isShow\":true,\"text\":\"订单已送达\",\"isShowDetail\":true},\"tagVO\":null,\"logisticsHistoryVO\":{\"lastTimeFormat\":\"13:12\",\"lastStatusDesc\":\"已送达\",\"showDetail\":false},\"evaluateDispatcherButtonVO\":{\"isShow\":false,\"content\":null,\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0,\"iconType\":2,\"orderType\":0},\"logisticsRightVO\":{\"isShow\":false,\"rightsIcon\":null,\"rightsContent\":null,\"rightsColor\":null,\"rightsBgColor\":null,\"rightsValid\":false},\"poiShippingFeeVO\":null,\"cancelDeliveryButtonVO\":{\"isShow\":false,\"content\":\"取消配送\",\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0,\"canClickTime\":0,\"cancelLogisticStatus\":0,\"pcCancelDispatchToast\":null},\"uploadSelfDeliveryButtonVO\":{\"isShow\":false,\"content\":\"\",\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0},\"addFeeButtonVO\":{\"isShow\":false,\"content\":\"\",\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0},\"reportExceptionButtonVO\":{\"isShow\":false,\"content\":\"上报异常\",\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0},\"dispatcherInfoVO\":{\"dispatcherId\":\"0\",\"isShow\":true,\"dispatcherName\":\"自配送\"},\"ptTimeShowVO\":{\"show\":false,\"estimatedAllocationDesc\":null},\"logisticsAbnormalVO\":{\"isShow\":false,\"logisticsAbnormalType\":0,\"logisticsAbnormalDesc\":null,\"isShowLogisticsReport\":0,\"logisticsReportDesc\":null,\"dispatchExceptionType\":0,\"autoConfirmDeadline\":0,\"cancelButtonVO\":null,\"confirmButtonVO\":null,\"isContainsOperationalButton\":false,\"suggestOperationRemindInfo\":null,\"suggestButton\":null,\"resendShowContent\":null},\"waitLogisticsTimer\":{\"isShow\":false,\"showTime\":0,\"isLogisticsAbnormal\":false},\"delayPushVO\":{\"isShow\":false,\"delayPushTitle\":null,\"delayPushMin\":0,\"unit\":null},\"dispatcherLocationButton\":{\"isShow\":false,\"content\":null,\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0},\"delayAutoSendDeliveryVO\":{\"isShow\":false,\"deadline\":0},\"unifiedDeliveryButtons\":[],\"phoneIconVO\":{\"isShow\":true,\"isInvalidOrder\":false,\"privacyOutOfTime\":0,\"content\":\"查看骑手电话\"},\"riderName\":\"自配送\",\"showType\":null,\"selfLogisticsVO\":null,\"warningTipVO\":{\"preOrderPressureInfo\":\"\",\"slowOrderPressureInfo\":\"\",\"isShow\":false},\"optionalDispatcherEvaluations\":null,\"pickCodeVO\":null,\"dispatcherEstimateArriveInfoVO\":null,\"selfDeliveryArrivedButtonVO\":null,\"urgeFetchFoodButtonVO\":null,\"returnInfo\":{\"returnRecordList\":[]},\"changeToSelfWindow\":null,\"basicInfo\":{\"logisticsCode\":null,\"alreadyFourWheelDeliveryOrder\":false,\"logisticsStatus\":0,\"completedTime\":0,\"dispatchOrderId\":0,\"payType\":null,\"logisticsId\":0,\"secondLogisticsName\":null,\"bizTagUavDelivery\":0,\"logisticsStatusDegrade\":false,\"canBlockRider\":false,\"useLogisticsScene\":0,\"animationType\":-1,\"logisticsType\":0,\"queryDynamicInfo\":null,\"isEstimateOrder\":false},\"modifyLogisticsButtonVO\":null,\"cycleDeliveryVO\":null,\"fourWheelDeliveryButtonVO\":{\"show\":false,\"type\":0,\"content\":null,\"subContent\":null,\"linkUrl\":null,\"btnDisplay\":null,\"displayToast\":null},\"expressDeliveryVO\":null,\"responsibilityInfo\":null,\"deliveryFeeVO\":null,\"logisticsStatusPicEntrance\":{\"isShow\":false,\"content\":null,\"linkUrl\":null,\"buttonType\":0,\"buttonTips\":null,\"bgStyle\":null,\"eventVO\":null,\"textVO\":null,\"btnCountDown\":0},\"qingyunDetailButton\":null,\"dispatcherPhoneInfo\":null,\"healthPcSelfLogisticsVO\":{\"isShow\":false,\"statusDesc\":null,\"expressInfoVO\":null},\"healthPcDeliveryFeeVO\":null,\"showShippingFee\":false,\"logisticsCode\":\"0000\",\"logisticsStatus\":40,\"logisticsId\":1,\"ptGray\":false,\"isKS\":false,\"hasJuheAndZB\":false,\"shippingService\":2010,\"tipAmount\":0.0,\"shippingFeeErrorMsg\":null,\"deliveryTipAmount\":0.0,\"deliveryShippingFee\":5.9,\"ownRights\":false,\"tagList\":[{\"isShow\":true,\"name\":\"商家自配\",\"isCanClick\":false,\"styleType\":3}],\"logisticsDescVO\":null,\"uploadGovOrderSelfDeliveryBannerVO\":null,\"orderPressureInfo\":null,\"returnRecordDetail\":null,\"dispatcherLessReason\":\"\",\"addFeeVo\":{\"isShow\":false,\"title\":null,\"tipFee\":0.0,\"unit\":null,\"isShowTryButton\":false,\"show\":false},\"codeVoList\":null,\"tipFeeVersion\":1,\"changeRiderButtonVo\":{\"isShow\":false,\"content\":null,\"displayType\":0,\"availableTime\":0,\"displayToast\":null,\"version\":0},\"manageExpectationsVo\":{\"isShow\":false,\"currentMessage\":null,\"allMessages\":null},\"stdWarningTipVo\":{\"newExpectionIntervalSwitch\":true,\"warningTipDescBg\":null,\"warningTipDesc\":null,\"warningTipResendShip\":null,\"warningTipSuggest\":null,\"warningTipOperationRemind\":null,\"setWarningTipDesc\":false,\"setWarningTipResendShip\":false,\"setWarningTipSuggest\":false,\"setWarningTipOperationRemind\":false,\"setWarningTipDescBg\":false,\"setNewExpectionIntervalSwitch\":true}},\"unifiedReminderInfo\":{\"reminderRecordList\":null},\"verificationInfo\":null,\"selfPickUpInfo\":null}"
      }
    ],
    "orderIndex": null,
    "pageInfo": {
      "mode": 1,
      "totalCount": 1,
      "pageCount": 1,
      "pageNum": 1,
      "pageSize": 10,
      "pagePoint": 0,
      "nextLabel": null,
      "lastLabel": null,
      "labelInfo": null,
      "hasMore": false,
      "cursor": null
    },
    "extData": {
      "supportSortByEta": true,
      "supportSortByEtd": false,
      "supportOrderDownload": false,
      "news": null,
      "changes": null,
      "orderSynCtime": 0,
      "orderSynUtime": 0,
      "thresholdValue": 0,
      "supportSortByApplyTime": false,
      "supportSortByRemainReviewTime": false,
      "serverTime": 0,
      "labelInfo": null,
      "processCount": 0,
      "cancelCount": 0,
      "finishCount": 0
    }
  }
}
processMeituanSearchData(data)