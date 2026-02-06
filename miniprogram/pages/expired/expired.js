// pages/expired/expired.js
Page({
  data: {},

  onLoad: function (options) {},

  /**
   * 创建新拼图
   */
  handleCreate: function () {
    wx.reLaunch({
      url: '/pages/upload/upload'
    });
  },

  /**
   * 分享
   */
  onShareAppMessage: function () {
    return {
      title: '时光里的你 - 用拼图传递祝福',
      path: '/pages/upload/upload'
    };
  }
});
