// ==UserScript==
// @name         自动更改价格
// @namespace    http://tampermonkey.net/
// @version      2026-03-22
// @description  try to take over the world!
// @author       You
// @match        https://yiyao.meituan.com/main/frame
// @icon         https://www.google.com/s2/favicons?sz=64&domain=meituan.com
// @grant        none
// ==/UserScript==

(function () {
    'use strict';


    const selectorMap = {
        zhanweifu: '${caolin_zhanweifu}',
        // 行路径 行号从2开始
        rowPath: '#root div.roo-tabs-content .roo-tableNew-container  table > tbody > tr:nth-child(${caolin_zhanweifu})',
        // upc 路径
        upcCode: 'td:nth-child(4) > div > div:nth-child(2) > div:nth-child(2)',
        // 该店原来的活动价格
        oldPrice: 'td:nth-child(5) > div > div:nth-child(3) > div',
        // 商品名称
        name: 'td:nth-child(4) > div > div.act-manage-product-skuname > div',
        // 打开弹窗的按钮
        openDialog: 'td.roo-tableNew-cell.roo-tableNew-cell-fix-right.roo-tableNew-cell-fix-right-first > div > div > button:nth-child(1)',

        // 下面是弹窗相关
        // 修改活动生效日期的按钮
        date: '.roo-modal-dialog .roo-modal-content .roo-modal-body #dateSelectWrap .quick-select-date-wrap .roo-btn-normal:last-child',
        // 切换为活动价格的按钮
        switchPrice: '.roo-modal-dialog .roo-modal-content .roo-modal-body form > div:nth-child(8) > div > div > div:nth-child(1) > div > label:nth-child(2)',
        // 改动价格
        priceInput: '.roo-modal-dialog .roo-modal-content .roo-modal-body form > div:nth-child(8) > div > div > div:nth-child(2) > div > input',

        confirm: '.roo-modal-dialog .roo-modal-content .roo-modal-footer.roo-modal-footer-right > div > button.roo-btn.roo-btn-primary.roo-btn-normal',
        cancel: '.roo-modal-dialog .roo-modal-content .roo-modal-footer.roo-modal-footer-right > div > button.roo-btn.roo-btn-default.roo-btn-normal',

    }
    const getMyElement = (selectorKey, { rowPath, other } = {}) => {
        let selector = selectorMap[selectorKey]
        let ele
        if (other) {
            selector = selector.replace(selectorMap.zhanweifu, other)
        }
        if (rowPath) {
            ele = rowPath.querySelector(selector)
        } else {
            ele = document.querySelector('#hashframe').contentDocument.querySelector(selector)
        }
        if (!ele) {
            throw new Error(`${selectorKey}--${other}\n 该元素未找到`)
        }
        return ele
    }

    const wait = (time = 300) => {
        return new Promise((resolve) => {
            const random = Math.ceil(Math.random() * 200)
            requestAnimationFrame(() => {
                setTimeout(resolve, random + time);
            });
        })
    }


    const changePrice = (row, prices) => {
        const rowPath = getMyElement('rowPath', { other: row })
        const upcCode = getMyElement('upcCode', { rowPath }).innerText
        const oldPrice = getMyElement('oldPrice', { rowPath }).innerText.slice(1)

        const upcCodeArr = JSON.parse(localStorage.getItem('caolin_upcs')) || []

        if (!prices[upcCode] || Number.isNaN(Number(prices[upcCode]))) {
            const name = getMyElement('name', { rowPath }).innerText
            upcCodeArr.push(name)
            localStorage.setItem('caolin_upcs', JSON.stringify(upcCodeArr))
            console.log('未识别到对应商品', name)
            return
        }

        if ((Number(oldPrice)) < prices[upcCode]) {
            console.log('-----价格已更改过')
            return
        }

        getMyElement('openDialog', { rowPath }).click()

        wait().then(() => {
            getMyElement('date').click()
            return wait(100)
        }).then(() => {
            getMyElement('switchPrice').click()
            return wait()
        }).then(async () => {

            function changeReactInputValue(inputDom, newValue) {
                let lastValue = inputDom.value;
                inputDom.focus();
                inputDom.value = newValue;

                let event = new Event("input", { bubbles: true });
                let tracker = inputDom._valueTracker;
                if (tracker) tracker.setValue(lastValue);

                inputDom.dispatchEvent(event);
            }

            let reactInput = getMyElement('priceInput')
            changeReactInputValue(reactInput, prices[upcCode]);



        }).then(() => {
            wait(5000)
            getMyElement('confirm').click()
            return wait(5000)
        })
    }

    const too100 = async () => {
        const { locData } = JSON.parse(localStorage.getItem('caolin_project_handle1'))
        const obj = {}
        locData.forEach(item => {
            obj[item.sku] = item.price
        })
        for (let i = 2; i < 3; i++) {
            await changePrice(i, obj)
        }
    }
    window.myChangePrice = too100
})();