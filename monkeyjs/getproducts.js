// ==UserScript==
// @name         美团医药搜索列表数据监听
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  监听美团医药搜索列表接口，提取商品数据并转换为指定格式
// @author       You
// @match        https://yiyao.meituan.com/*
// @grant        none
// @run-at       document-start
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

    /**
     * 处理美团医药搜索列表数据
     * @param {Object} responseData - 接口返回的原始数据
     * @param {string} source - 数据来源 (fetch/xhr)
     */
    function processMeituanSearchData(responseData, source = 'unknown') {
        let { locData, categoryMap, dataSet } = JSON.parse(localStorage.getItem('caolin_project_handle') || '{"locData":[],"categoryMap":{},"dataSet":[]}')
        dataSet = new Set(dataSet)
        try {
            // 检查响应数据格式是否正确
            if (responseData && responseData.code === 0 && responseData.data && responseData.data.productList) {
                const productList = responseData.data.productList;

                // 转换为指定格式
                const newData = productList.filter(project => !dataSet.has(project.wmProductSkus[0].id)).map(project => {
                    dataSet.add(project.wmProductSkus[0].id)
                    // 获取categoryIdPath中的第二个ID
                    let categoryId = '';
                    if (project.categoryIdPath) {
                        const parts = project.categoryIdPath.split(',');
                        categoryId = parts[2] || ''; // 获取第二个元素
                    }
                    if (!categoryMap[categoryId]) {
                        categoryMap[categoryId] = project.categoryNamePath.split(',')[1] || ''
                    }

                    // 构建shopIds数组（使用sku的id）
                    const shopIds = project.wmProductSkus && project.wmProductSkus.length > 0
                        ? [project.wmProductSkus[0].id]
                        : [];

                    return {
                        sku: project.wmProductSkus && project.wmProductSkus.length > 0
                            ? project.wmProductSkus[0].upcCode || ''
                            : '',
                        locatorCode: project.wmProductSkus && project.wmProductSkus.length > 0
                            ? project.wmProductSkus[0].locatorCode || ''
                            : '',
                        name: project.name || '',
                        imageUrl: project.marketingPictureUrl || project.picture || '',
                        shopIds: shopIds,
                        categoryId: categoryId,
                        safeStock: 1
                    };
                });
                locData.push(...newData)

                // 在控制台输出结果
                console.log(`【美团医药】${source}拦截到searchListPageV2接口数据`);
                console.log('转换后的数据:', newData);

                // 触发自定义事件，方便页面其他脚本监听
                const event = new CustomEvent('meituanSearchData', {
                    detail: {
                        source: source,
                        original: responseData,
                        transformed: newData
                    }
                });
                window.dispatchEvent(event);
                localStorage.setItem('caolin_project_handle', JSON.stringify({ locData, categoryMap, dataSet: [...dataSet] }))
                return newData;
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
            if (typeof url === 'string' && url.includes('/reuse/health/product/retail/r/searchListPageV2')) {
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
        if (this._url && typeof this._url === 'string' && this._url.includes('/reuse/health/product/retail/r/searchListPageV2')) {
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

    console.log('【美团医药】脚本已加载，正在监听searchListPageV2接口...');
})();