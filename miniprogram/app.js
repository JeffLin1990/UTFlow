// app.js
App({
  globalData: {
    userInfo: null,
    openId: null,
    // 当前拼图数据
    currentPuzzle: null
  },

  onLaunch: function () {
    // 初始化云开发
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: 'cloud1-3g37qex5fc977b9a', // 替换为你的云开发环境ID
        traceUser: true,
      });
    }

    // 获取用户登录态
    this.login();
  },

  // 用户登录
  login: function () {
    const that = this;
    wx.cloud.callFunction({
      name: 'login',
      data: {},
      success: res => {
        console.log('[云函数] [login] 调用成功', res);
        that.globalData.openId = res.result.openid;
      },
      fail: err => {
        console.error('[云函数] [login] 调用失败', err);
      }
    });
  },

  // 获取用户信息
  getUserProfile: function (callback) {
    const that = this;
    wx.getUserProfile({
      desc: '用于完善用户资料',
      success: (res) => {
        that.globalData.userInfo = res.userInfo;
        if (callback) callback(res.userInfo);
      },
      fail: (err) => {
        console.error('获取用户信息失败', err);
        if (callback) callback(null);
      }
    });
  }
});
