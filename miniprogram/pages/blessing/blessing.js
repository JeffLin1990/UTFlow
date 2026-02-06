// pages/blessing/blessing.js
const app = getApp();
const { showLoading, hideLoading, showToast, calculateExpireDate } = require('../../utils/util');

Page({
  data: {
    // 图片信息
    imageTempPath: '',
    previewStyle: '',  // 预览区域样式
    
    // 祝福语
    blessingPrefix: '时光里的你，',
    blessingContent: '',
    maxLength: 20,
    
    // 状态
    isSaving: false,
    showShareModal: false
  },

  onLoad: function (options) {
    // 获取全局数据
    const currentPuzzle = app.globalData.currentPuzzle;
    if (!currentPuzzle) {
      showToast('请先上传图片');
      wx.navigateBack();
      return;
    }

    // 计算预览区域的自适应尺寸
    this.calculatePreviewSize(currentPuzzle);
  },

  /**
   * 计算预览区域尺寸，保持图片宽高比
   */
  calculatePreviewSize: function (puzzleData) {
    const systemInfo = wx.getSystemInfoSync();
    const screenWidth = systemInfo.windowWidth;
    // 预览区域最大宽度（减去容器padding和卡片padding）
    const maxWidth = screenWidth - 30 * 2 / 750 * screenWidth - 20 * 2 / 750 * screenWidth;
    // 预览区域最大高度
    const maxHeight = 400;
    
    const imgWidth = puzzleData.imageWidth;
    const imgHeight = puzzleData.imageHeight;
    const imgRatio = imgWidth / imgHeight;
    
    let previewWidth, previewHeight;
    
    // 根据图片比例计算预览尺寸
    if (imgRatio > maxWidth / maxHeight) {
      // 图片较宽，以宽度为基准
      previewWidth = maxWidth;
      previewHeight = maxWidth / imgRatio;
    } else {
      // 图片较高，以高度为基准
      previewHeight = maxHeight;
      previewWidth = maxHeight * imgRatio;
    }

    this.setData({
      imageTempPath: puzzleData.imageTempPath,
      previewStyle: `width: ${previewWidth}px; height: ${previewHeight}px;`
    });
  },

  /**
   * 输入祝福语
   */
  handleInput: function (e) {
    const value = e.detail.value;
    this.setData({
      blessingContent: value
    });
  },

  /**
   * 点击确认
   */
  handleConfirm: function () {
    if (this.data.isSaving) {
      return;
    }

    const that = this;
    const currentPuzzle = app.globalData.currentPuzzle;
    
    if (!currentPuzzle) {
      showToast('数据异常，请重试');
      return;
    }

    // 组合完整祝福语
    const fullBlessing = this.data.blessingPrefix + this.data.blessingContent;
    
    this.setData({ isSaving: true });
    showLoading('保存中...');

    // 保存到云数据库
    const db = wx.cloud.database();
    const now = new Date();
    
    db.collection('puzzles').add({
      data: {
        puzzleId: currentPuzzle.puzzleId,
        creatorOpenId: app.globalData.openId,
        imageFileId: currentPuzzle.imageFileId,
        imageWidth: currentPuzzle.imageWidth,
        imageHeight: currentPuzzle.imageHeight,
        difficulty: currentPuzzle.difficulty,
        blessing: fullBlessing,
        createdAt: db.serverDate(),
        expireAt: calculateExpireDate(now),
        status: 'active'
      }
    }).then((res) => {
      hideLoading();
      that.setData({ isSaving: false });
      
      // 更新全局数据
      app.globalData.currentPuzzle.blessing = fullBlessing;
      app.globalData.currentPuzzle.dbId = res._id;
      
      // 显示分享弹窗
      that.setData({ showShareModal: true });
    }).catch((err) => {
      hideLoading();
      that.setData({ isSaving: false });
      console.error('保存失败:', err);
      showToast('保存失败，请重试');
    });
  },

  /**
   * 关闭分享弹窗
   */
  closeShareModal: function () {
    this.setData({ showShareModal: false });
  },

  /**
   * 稍后再说
   */
  handleLater: function () {
    this.closeShareModal();
    showToast('可在分享菜单中转发');
  },

  /**
   * 分享给好友
   */
  onShareAppMessage: function () {
    const currentPuzzle = app.globalData.currentPuzzle;
    
    return {
      title: '有人给你准备了一份惊喜，快来拼图解锁吧！',
      path: `/pages/puzzle/puzzle?puzzleId=${currentPuzzle.puzzleId}`,
      imageUrl: currentPuzzle.imageTempPath
    };
  }
});
