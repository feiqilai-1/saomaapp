商品列表
货架码：wmProductSkus -> locatorCode
商品图片： marketingPictureUrl
与订单商品如何对应：wmProductSkus -> id 与订单商品的foodId一致
商品名称： name nameWithoutSupplement
分类：()
- categoryNamePath 第二个参数 ,分隔  "成人用品(药),男用器具,阴臀倒模"
- categoryIdPath 第三个参数 ,分隔  ",200000947,200000957,200000958,"

订单商品数据foodId

{sku: project.wmProductSkus.locatorCode, name: project.name, imageUrl: project.marketingPictureUrl, shopIds: [project.wmProductSkus.id], categoryId: categoryIdPath.split(',')[1],safeStock: 1}