// pages/upload/upload.js
const app = getApp();
const { chooseImage, uploadToCloud } = require('../../utils/imageUtil');
const { generateId, showLoading, hideLoading, showToast } = require('../../utils/util');

Page({
  data: {
    // 图片相关
    imageInfo: null,      // 图片信息 { tempFilePath, width, height, size }
    hasImage: false,      // 是否已选择图片
    
    // 难度选择
    difficulties: [
      { key: '3x3', label: '3×3', pieces: 9 },
      { key: '5x5', label: '5×5', pieces: 25 },
      { key: '6x6', label: '6×6', pieces: 36 },
      { key: '9x9', label: '9×9', pieces: 81 },
      { key: '12x12', label: '12×12', pieces: 144 }
    ],
    selectedDifficulty: '5x5',  // 默认选中5x5
    
    // 状态
    isUploading: false
  },

  onLoad: function (options) {
    // 页面加载
  },

  onShow: function () {
    // 页面显示
  },

  /**
   * 选择图片
   */
  handleChooseImage: function () {
    const that = this;
    
    chooseImage(30 * 1024 * 1024)  // 最大30MB
      .then((imageInfo) => {
        console.log('选择并压缩后的图片信息:', imageInfo);
        
        // 预先格式化图片大小字符串，避免在 WXML 中使用 .toFixed() 导致报错
        imageInfo.sizeStr = imageInfo.size > 1024 * 1024 
          ? (imageInfo.size / 1024 / 1024).toFixed(2) + 'MB' 
          : (imageInfo.size / 1024).toFixed(0) + 'KB';

        that.setData({
          imageInfo: imageInfo,
          hasImage: true
        });
        showToast('图片已压缩', 'success');
      })
      .catch((err) => {
        console.error('选择图片失败:', err);
        if (err.message) {
          showToast(err.message);
        }
      });
  },

  /**
   * 替换图片
   */
  handleReplaceImage: function () {
    this.handleChooseImage();
  },

  /**
   * 选择难度
   */
  handleSelectDifficulty: function (e) {
    const difficulty = e.currentTarget.dataset.difficulty;
    this.setData({
      selectedDifficulty: difficulty
    });
  },

  /**
   * 点击下一步 - 上传图片并跳转
   */
  handleNext: function () {
    if (!this.data.hasImage || !this.data.imageInfo) {
      showToast('请先选择图片');
      return;
    }

    if (this.data.isUploading) {
      return;
    }

    const that = this;
    const { imageInfo, selectedDifficulty } = this.data;
    
    this.setData({ isUploading: true });
    showLoading('上传中...');

    // 生成云存储路径
    const puzzleId = generateId();
    const fileExt = imageInfo.tempFilePath.split('.').pop() || 'jpg';
    const cloudPath = `puzzles/${puzzleId}/image.${fileExt}`;

    // 上传到云存储
    uploadToCloud(imageInfo.tempFilePath, cloudPath)
      .then((fileID) => {
        hideLoading();
        that.setData({ isUploading: false });

        // 保存到全局数据
        app.globalData.currentPuzzle = {
          puzzleId: puzzleId,
          imageFileId: fileID,
          imageTempPath: imageInfo.tempFilePath,
          imageWidth: imageInfo.width,
          imageHeight: imageInfo.height,
          difficulty: selectedDifficulty,
          blessing: ''
        };

        // 跳转到祝福语编辑页
        wx.navigateTo({
          url: '/pages/blessing/blessing'
        });
      })
      .catch((err) => {
        hideLoading();
        that.setData({ isUploading: false });
        console.error('上传失败:', err);
        showToast('上传失败，请重试');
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
