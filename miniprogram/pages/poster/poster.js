// pages/poster/poster.js
const app = getApp();
const { showLoading, hideLoading, showToast, getSystemInfo } = require('../../utils/util');

Page({
  data: {
    // 拼图数据
    puzzleData: null,
    imageUrl: '',
    blessing: '',
    
    // 相框：欢乐新年、白色枫木、古朴金属、绚烂钻石（边框宽度固定）
    frames: [
      { id: 'newyear', name: '欢乐新年', borderWidth: 24 },
      { id: 'maple', name: '白色枫木', borderWidth: 24 },
      { id: 'metal', name: '古朴金属', borderWidth: 24 },
      { id: 'diamond', name: '绚烂钻石', borderWidth: 24 }
    ],
    selectedFrame: 'newyear',
    
    // 页面状态
    step: 1,  // 1: 展示祝福语, 2: 选择相框, 3: 保存海报
    
    // Canvas相关
    canvasWidth: 0,
    canvasHeight: 0,
    
    // 弹窗
    showSaveModal: false
  },

  onLoad: function (options) {
    const currentPuzzle = app.globalData.currentPuzzle;
    
    if (!currentPuzzle) {
      showToast('数据异常');
      wx.navigateBack();
      return;
    }

    this.setData({
      puzzleData: currentPuzzle,
      imageUrl: currentPuzzle.imageTempPath,
      blessing: currentPuzzle.blessing || '时光里的你，愿你永远快乐！'
    });

    // 计算Canvas尺寸
    this.calculateCanvasSize();
  },

  /**
   * 计算Canvas尺寸
   */
  calculateCanvasSize: function () {
    const systemInfo = getSystemInfo();
    const screenWidth = systemInfo.windowWidth;
    const maxWidth = screenWidth - 60; // 留边距
    const maxHeight = screenWidth * 1.2;

    this.setData({
      canvasWidth: maxWidth,
      canvasHeight: maxHeight
    });
  },

  /**
   * 下一步 - 选择相框
   */
  handleNextStep: function () {
    this.setData({ step: 2 });
    wx.setNavigationBarTitle({ title: '选择相框' });
  },

  /**
   * 选择相框
   */
  handleSelectFrame: function (e) {
    const frameId = e.currentTarget.dataset.frame;
    this.setData({ selectedFrame: frameId });
  },

  /**
   * 完成 - 生成最终海报
   */
  handleComplete: function () {
    this.setData({ step: 3 });
    wx.setNavigationBarTitle({ title: '保存海报' });
  },

  /**
   * 保存到相册
   */
  handleSave: function () {
    const that = this;
    
    // 检查相册权限
    wx.getSetting({
      success: (res) => {
        if (res.authSetting['scope.writePhotosAlbum']) {
          that.generateAndSavePoster();
        } else {
          wx.authorize({
            scope: 'scope.writePhotosAlbum',
            success: () => {
              that.generateAndSavePoster();
            },
            fail: () => {
              wx.showModal({
                title: '提示',
                content: '需要您授权保存图片到相册',
                confirmText: '去设置',
                success: (res) => {
                  if (res.confirm) {
                    wx.openSetting();
                  }
                }
              });
            }
          });
        }
      }
    });
  },

  /**
   * 生成并保存海报
   */
  generateAndSavePoster: function () {
    const that = this;
    showLoading('生成海报中...');

    const { canvasWidth, canvasHeight, imageUrl, blessing, selectedFrame, frames } = this.data;
    const frameConfig = frames.find(f => f.id === selectedFrame);
    const borderWidth = frameConfig.borderWidth;

    // 使用Canvas 2D
    const query = wx.createSelectorQuery();
    query.select('#posterCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) {
          hideLoading();
          showToast('生成失败');
          return;
        }

        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        
        // 设置Canvas尺寸
        const dpr = wx.getSystemInfoSync().pixelRatio;
        canvas.width = canvasWidth * dpr;
        canvas.height = canvasHeight * dpr;
        ctx.scale(dpr, dpr);

        // 绘制背景（相框）
        that.drawFrame(ctx, canvasWidth, canvasHeight, frameConfig);

        // 加载并绘制图片
        const img = canvas.createImage();
        img.onload = () => {
          // 计算图片绘制区域
          const imgX = borderWidth;
          const imgY = borderWidth;
          const imgWidth = canvasWidth - borderWidth * 2;
          const imgHeight = canvasHeight - borderWidth * 2 - 60; // 留出祝福语空间

          ctx.drawImage(img, imgX, imgY, imgWidth, imgHeight);

          // 绘制祝福语背景
          const textBgY = canvasHeight - borderWidth - 50;
          ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
          ctx.beginPath();
          ctx.roundRect(borderWidth + 10, textBgY, imgWidth - 20, 40, 20);
          ctx.fill();

          // 绘制祝福语文字
          ctx.fillStyle = '#ffffff';
          ctx.font = '14px PingFang SC';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(blessing, borderWidth + 25, textBgY + 20);

          // 导出图片
          wx.canvasToTempFilePath({
            canvas: canvas,
            success: (res) => {
              // 保存到相册
              wx.saveImageToPhotosAlbum({
                filePath: res.tempFilePath,
                success: () => {
                  hideLoading();
                  that.setData({ showSaveModal: true });
                },
                fail: (err) => {
                  hideLoading();
                  console.error('保存失败:', err);
                  showToast('保存失败');
                }
              });
            },
            fail: (err) => {
              hideLoading();
              console.error('生成图片失败:', err);
              showToast('生成失败');
            }
          });
        };

        img.onerror = () => {
          hideLoading();
          showToast('图片加载失败');
        };

        img.src = imageUrl;
      });
  },

  /**
   * 绘制相框：欢乐新年、白色枫木、古朴金属、绚烂钻石
   * 相框整体随画布尺寸缩放，边框宽度固定
   */
  drawFrame: function (ctx, width, height, frameConfig) {
    const borderWidth = frameConfig.borderWidth;
    const id = frameConfig.id;

    if (id === 'newyear') {
      this._drawFrameNewyear(ctx, width, height, borderWidth);
    } else if (id === 'maple') {
      this._drawFrameMaple(ctx, width, height, borderWidth);
    } else if (id === 'metal') {
      this._drawFrameMetal(ctx, width, height, borderWidth);
    } else if (id === 'diamond') {
      this._drawFrameDiamond(ctx, width, height, borderWidth);
    } else {
      ctx.fillStyle = '#e8dcc8';
      ctx.fillRect(0, 0, width, height);
    }

    // 内部白色区域（照片区）
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(borderWidth, borderWidth, width - borderWidth * 2, height - borderWidth * 2);
  },

  /** 欢乐新年：红金喜庆、节日感 */
  _drawFrameNewyear: function (ctx, width, height, borderWidth) {
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#c41e3a');
    g.addColorStop(0.2, '#d42828');
    g.addColorStop(0.4, '#b71c1c');
    g.addColorStop(0.5, '#c41e3a');
    g.addColorStop(0.7, '#d42828');
    g.addColorStop(1, '#8b0000');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // 金色细纹
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < width + height; i += 12) {
      ctx.beginPath();
      ctx.moveTo(-height, i);
      ctx.lineTo(width + height, i - width);
      ctx.stroke();
    }
    // 内缘金线
    ctx.strokeStyle = 'rgba(255, 215, 0, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(borderWidth, borderWidth, width - borderWidth * 2, height - borderWidth * 2);
    // 外缘金点装饰
    const r = 2;
    const step = 14;
    ctx.fillStyle = 'rgba(255, 215, 0, 0.7)';
    const topN = Math.ceil((width - borderWidth * 2) / step);
    const sideN = Math.ceil((height - borderWidth * 2) / step);
    for (let i = 0; i <= topN; i++) {
      const x = borderWidth + (width - borderWidth * 2) * (i / topN);
      ctx.beginPath();
      ctx.arc(x, borderWidth * 0.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, height - borderWidth * 0.5, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i <= sideN; i++) {
      const y = borderWidth + (height - borderWidth * 2) * (i / sideN);
      ctx.beginPath();
      ctx.arc(borderWidth * 0.5, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(width - borderWidth * 0.5, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  },

  /** 白色枫木：浅色木纹、细腻纹理、哑光，带木纹花纹 */
  _drawFrameMaple: function (ctx, width, height, borderWidth) {
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#f5efe6');
    g.addColorStop(0.3, '#ebe0d4');
    g.addColorStop(0.5, '#e8dcc8');
    g.addColorStop(0.7, '#ebe0d4');
    g.addColorStop(1, '#f0e6dc');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // 主木纹：斜向条纹
    ctx.strokeStyle = 'rgba(160, 140, 120, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = -height; i < width + height; i += 10) {
      ctx.beginPath();
      ctx.moveTo(i, -20);
      ctx.lineTo(i + height * 0.6, height + 20);
      ctx.stroke();
    }
    // 次木纹：交叉细线
    ctx.strokeStyle = 'rgba(180, 160, 140, 0.2)';
    ctx.lineWidth = 1;
    for (let i = -height; i < width + height; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, height + 20);
      ctx.lineTo(i + width, -20);
      ctx.stroke();
    }
    // 木节纹：小椭圆
    ctx.fillStyle = 'rgba(140, 120, 100, 0.2)';
    const knots = [[width * 0.15, height * 0.2], [width * 0.85, height * 0.75], [width * 0.5, height * 0.4]];
    knots.forEach(function (p) {
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], 8, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  /** 古朴金属：参照复古铜框，深古铜色、浮雕卷草纹、内缘珠点、金属光泽 */
  _drawFrameMetal: function (ctx, width, height, borderWidth) {
    const bw = borderWidth;
    const inner = bw;
    const outer = 0;

    // 底：深古铜渐变（暖棕铜 + 深色凹陷感）
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#3d2e26');
    g.addColorStop(0.15, '#5c4033');
    g.addColorStop(0.35, '#6b4a35');
    g.addColorStop(0.5, '#4a3528');
    g.addColorStop(0.65, '#5c4435');
    g.addColorStop(0.85, '#6b5040');
    g.addColorStop(1, '#3d2e26');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    // 拉丝金属感（横纹）
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let y = 0; y < height; y += 2) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 内缘珠点饰条（贴内框一圈小圆点）
    const beadR = 1.8;
    const beadStep = 6;
    ctx.fillStyle = 'rgba(180, 150, 120, 0.7)';
    ctx.strokeStyle = 'rgba(220, 190, 160, 0.35)';
    ctx.lineWidth = 0.8;
    const nTop = Math.max(2, Math.ceil((width - inner * 2) / beadStep));
    const nSide = Math.max(2, Math.ceil((height - inner * 2) / beadStep));
    for (let i = 0; i <= nTop; i++) {
      const x = inner + (width - inner * 2) * (i / nTop);
      ctx.beginPath();
      ctx.arc(x, inner, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i <= nTop; i++) {
      const x = inner + (width - inner * 2) * (i / nTop);
      ctx.beginPath();
      ctx.arc(x, height - inner, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i <= nSide; i++) {
      const y = inner + (height - inner * 2) * (i / nSide);
      ctx.beginPath();
      ctx.arc(inner, y, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i <= nSide; i++) {
      const y = inner + (height - inner * 2) * (i / nSide);
      ctx.beginPath();
      ctx.arc(width - inner, y, beadR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 四角卷草纹（简化：弧形高光）
    const cornerR = bw * 1.2;
    const corners = [[inner, inner], [width - inner, inner], [width - inner, height - inner], [inner, height - inner]];
    const rotations = [0, 0.5 * Math.PI, Math.PI, 1.5 * Math.PI];
    ctx.strokeStyle = 'rgba(220, 190, 160, 0.4)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    corners.forEach(function (c, i) {
      const rot = rotations[i];
      ctx.save();
      ctx.translate(c[0], c[1]);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.arc(0, 0, cornerR, 0, Math.PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cornerR * 0.3, cornerR * 0.3, cornerR * 0.4, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    });

    // 四边中点装饰（小对称卷纹）
    const midPoints = [[width / 2, inner + 2], [width / 2, height - inner - 2], [inner + 2, height / 2], [width - inner - 2, height / 2]];
    midPoints.forEach(function (p, i) {
      ctx.save();
      ctx.translate(p[0], p[1]);
      if (i === 0) ctx.rotate(0.5 * Math.PI);
      if (i === 1) ctx.rotate(-0.5 * Math.PI);
      if (i === 2) ctx.rotate(0);
      if (i === 3) ctx.rotate(Math.PI);
      ctx.strokeStyle = 'rgba(200, 170, 140, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-4, -4, 0, 0);
      ctx.quadraticCurveTo(4, 4, 6, 0);
      ctx.stroke();
      ctx.restore();
    });

    // 边框内侧一道深槽（增强浮雕感）
    ctx.strokeStyle = 'rgba(20, 15, 12, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(inner + 0.5, inner + 0.5, width - inner * 2 - 1, height - inner * 2 - 1);
  },

  /** 绚烂钻石：多切面、高光折射、切面花纹 */
  _drawFrameDiamond: function (ctx, width, height, borderWidth) {
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, '#d8ecfc');
    g.addColorStop(0.25, '#e8f4fc');
    g.addColorStop(0.4, '#fff8f8');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.6, '#f0f8ff');
    g.addColorStop(0.75, '#e0f0ff');
    g.addColorStop(1, '#c0dcec');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    // 切面线：菱形/三角分割
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    const step = 18;
    for (let x = 0; x <= width + step; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height * 0.5, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height + step; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y - width * 0.3);
      ctx.stroke();
    }
    // 高光条
    const h = ctx.createLinearGradient(0, 0, width * 0.5, 0);
    h.addColorStop(0, 'rgba(255,255,255,0)');
    h.addColorStop(0.25, 'rgba(255,255,255,0.6)');
    h.addColorStop(0.5, 'rgba(255,255,255,0.25)');
    h.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = h;
    ctx.fillRect(0, 0, width * 0.55, height);
    // 闪光点
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const sparkles = [[width * 0.2, height * 0.15], [width * 0.8, height * 0.25], [width * 0.3, height * 0.8], [width * 0.75, height * 0.7]];
    sparkles.forEach(function (p) {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 3, 0, Math.PI * 2);
      ctx.fill();
    });
  },

  /**
   * 关闭保存成功弹窗
   */
  closeSaveModal: function () {
    this.setData({ showSaveModal: false });
  },

  /**
   * 完成
   */
  handleFinish: function () {
    this.closeSaveModal();
    // 返回首页
    wx.reLaunch({
      url: '/pages/upload/upload'
    });
  },

  /**
   * 分享
   */
  onShareAppMessage: function () {
    return {
      title: '我收到了一份特别的祝福，你也来创建一个吧！',
      path: '/pages/upload/upload',
      imageUrl: this.data.imageUrl
    };
  }
});
