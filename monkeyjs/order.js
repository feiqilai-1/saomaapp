// ==UserScript==
// @name         监听订单
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  监听美团医药搜索列表接口，提取商品数据并转换为指定格式
// @author       You
// @match        https://yiyao.meituan.com/*
// @grant        GM_xmlhttpRequest
// @connect      localhost
// @connect      127.0.0.1
// @connect      localhost:3000
// @connect      192.168.*
// @run-at       document-end
// ==/UserScript==

(function () {
    'use strict';

    /**
     * 拦截指定接口的响应数据
     * 目标接口: /reuse/health/product/retail/r/searchListPageV2
     * 数据转换格式:
     * {
     *   sku: project.wmProductSkus.locatorCode,
     *   name: project.name,
     *   imageUrl: project.marketingPictureUrl,
     *   shopIds: [project.wmProductSkus.id],
     *   categoryId: categoryIdPath.split(',')[1],
     *   safeStock: 1
     * }
     */

    const CONFIG = {
        // 本地服务器推送地址
        serverUrl: 'http://localhost:3000/api/inventory/deduct',

        // 订单列表接口路径关键字（用于识别目标请求）
        orderListPath: '/gw/api/unified/r/order/list/page/unprocessed',
        history: '/gw/api/unified/r/order/list/page/history',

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
         * 推送单条数据
         * @param {Object} data - 推送数据
         * @returns {Promise<boolean>} 是否成功
         */
    function pushSingle(data) {
        if (data.length === 0) {
            return
        }
        console.log(data)
        return new Promise((resolve) => {
            GM_xmlhttpRequest({
                method: 'POST',
                url: CONFIG.serverUrl,
                headers: {
                    'Content-Type': 'application/json',
                    'X-Source': 'meituan-pharma-listener'
                },
                data: JSON.stringify(data),
                timeout: 10000,  // 10秒超时
                onload: (response) => {
                    if (response.status >= 200 && response.status < 300) {
                        console.log(`🚀 推送成功: ${data.length}`);
                        resolve(true);
                    } else {
                        console.log(`⚠️ 推送失败 HTTP ${response.status}`);
                        resolve(false);
                    }
                },
                onerror: (err) => {
                    console.log(`⚠️ 推送网络错误: `, err);
                    localStorage.setItem(CONFIG.storageKeys.orderList, JSON.stringify(data))
                    resolve(false);
                },
                ontimeout: () => {
                    console.log(`⏱️ 推送超时: `);
                    resolve(false);
                }
            });
        });
    }

    /**
     * 处理订单数据
     * @param {Object} responseData - 接口返回的原始数据
     * @param {string} source - 数据来源 (fetch/xhr)
     */
    function processMeituanSearchData(responseData, source = 'unknown') {
        try {
            // 检查响应数据格式是否正确
            if (responseData && responseData.code === 0 && responseData.data && responseData.data.orderList) {
                const orderList = []
                responseData.data.orderList.forEach(item => {
                    const detail = JSON.parse(item?.orderInfo || {})
                    const commonDetail = JSON.parse(item?.commonInfo || {})
                    if (![4, 8].includes(detail.unifiedBasicInfo.orderStatus)) {
                        return
                    }

                    let products = []
                    detail.orderFoodBlockBO?.cartDetailVOs?.forEach(({ details }) => {
                        details?.forEach(item => products.push({
                            name: item.foodName,
                            id: item.foodId,
                            quantity: item.count
                        }));
                    })
                    orderList.push({
                        orderId: detail.unifiedBasicInfo.wmOrderViewId,
                        orderTime: commonDetail.order_time,
                        shopIndex: CONFIG.shopMap[detail.unifiedBasicInfo.wmPoiId],
                        shopName: detail.unifiedBasicInfo.wmPoiId,
                        status: commonDetail.orderStatus,
                        products,
                        daySeq: commonDetail.wm_poi_order_dayseq,
                        customerPay: detail.orderChargeBlockBO.userPayTotalAmount,
                        actualAmount:detail.orderChargeBlockBO.finalSettlementAmount,
                        // 5 代表平台抽取佣金数据项 数据为展示文本￥41.50，需要截取
                        platformCommission: detail.orderChargeBlockBO?.settlementItems?.find(item => item.type === 5).priceText?.slice(2) || '',

                    })
                })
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

    // 保存原始fetch方法
    const originalFetch = window.fetch;

    // 重写fetch方法以拦截响应
    window.fetch = function (...args) {
        return originalFetch.apply(this, args).then(response => {
            // 检查是否是目标接口
            const url = args[0];
            if (typeof url === 'string' && (url.includes(CONFIG.orderListPath) || url.includes(CONFIG.history))) {
                // 克隆响应以便多次读取
                const clonedResponse = response.clone();

                // 解析响应数据
                clonedResponse.json().then(data => {
                    // 调用统一处理方法
                    processMeituanSearchData(data, 'fetch');
                }).catch(error => {
                    console.error('【美团医药】解析fetch响应数据失败:', error);
                });
            }
            return response;
        });
    };

    // 同时也拦截XMLHttpRequest
    const originalXHROpen = XMLHttpRequest.prototype.open;
    const originalXHRSend = XMLHttpRequest.prototype.send;
    const originalXHRSetRequestHeader = XMLHttpRequest.prototype.setRequestHeader;

    // 保存请求头
    XMLHttpRequest.prototype.setRequestHeader = function (header, value) {
        if (!this._requestHeaders) this._requestHeaders = {};
        this._requestHeaders[header] = value;
        return originalXHRSetRequestHeader.apply(this, arguments);
    };

    // 重写open方法
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
        this._url = url;
        this._method = method;
        return originalXHROpen.apply(this, [method, url, ...rest]);
    };

    // 重写send方法
    XMLHttpRequest.prototype.send = function (...args) {
        if (this._url && typeof this._url === 'string' && (this._url.includes(CONFIG.orderListPath) || this._url.includes(CONFIG.history))) {
            this.addEventListener('load', function () {
                try {
                    if (this.status === 200) {
                        const data = JSON.parse(this.responseText);
                        // 调用统一处理方法
                        processMeituanSearchData(data, 'xhr');
                    }
                } catch (e) {
                    console.error('【美团医药】处理XHR响应失败:', e);
                }
            });
        }
        return originalXHRSend.apply(this, args);
    };

    console.log(`【美团医药】脚本已加载，正在监听${CONFIG.orderListPath}，${CONFIG.history}接口...`);
})();