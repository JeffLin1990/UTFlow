// pages/puzzle/puzzle.js
const app = getApp();
const { generatePuzzlePieces, shufflePuzzle, swapPieces, isPuzzleComplete, getDifficultyConfig } = require('../../utils/puzzleUtil');
const { getTempFileURL } = require('../../utils/imageUtil');
const { showLoading, hideLoading, showToast, isExpired } = require('../../utils/util');

Page({
  data: {
    // 拼图数据
    puzzleId: '',
    puzzleData: null,
    pieces: [],
    gridSize: 3,
    
    // 图片信息
    imageUrl: '',
    imageWidth: 0,
    imageHeight: 0,
    
    // 游戏状态
    isLoading: true,
    isCompleted: false,
    selectedIndex: -1,  // 当前选中的拼图块索引
    
    // 布局信息
    boardWidth: 0,      // 拼图板宽度
    boardHeight: 0,     // 拼图板高度
    pieceWidth: 0,      // 单个拼图块宽度
    pieceHeight: 0      // 单个拼图块高度
  },

  onLoad: function (options) {
    const that = this;
    const puzzleId = options.puzzleId;

    if (!puzzleId) {
      // 没有puzzleId，检查是否是创建者预览
      const currentPuzzle = app.globalData.currentPuzzle;
      if (currentPuzzle) {
        this.initFromGlobal(currentPuzzle);
      } else {
        showToast('无效的拼图链接');
        setTimeout(() => {
          wx.redirectTo({ url: '/pages/expired/expired' });
        }, 1500);
      }
      return;
    }

    this.setData({ puzzleId: puzzleId });
    this.loadPuzzleData(puzzleId);
  },

  /**
   * 从全局数据初始化（创建者预览）
   */
  initFromGlobal: function (puzzleData) {
    const config = getDifficultyConfig(puzzleData.difficulty);
    
    this.setData({
      puzzleData: puzzleData,
      imageUrl: puzzleData.imageTempPath,
      imageWidth: puzzleData.imageWidth,
      imageHeight: puzzleData.imageHeight,
      gridSize: config.gridSize,
      isLoading: false
    });

    this.calculateLayout();
    this.initPuzzle();
  },

  /**
   * 从云数据库加载拼图数据
   */
  loadPuzzleData: function (puzzleId) {
    const that = this;
    showLoading('加载中...');

    const db = wx.cloud.database();
    db.collection('puzzles')
      .where({ puzzleId: puzzleId })
      .get()
      .then((res) => {
        if (res.data.length === 0) {
          hideLoading();
          showToast('拼图不存在');
          setTimeout(() => {
            wx.redirectTo({ url: '/pages/expired/expired' });
          }, 1500);
          return;
        }

        const puzzleData = res.data[0];
        
        // 检查是否过期
        if (isExpired(puzzleData.expireAt)) {
          hideLoading();
          wx.redirectTo({ url: '/pages/expired/expired' });
          return;
        }

        // 获取图片临时链接
        return getTempFileURL(puzzleData.imageFileId).then((tempUrl) => {
          const config = getDifficultyConfig(puzzleData.difficulty);
          
          that.setData({
            puzzleData: puzzleData,
            imageUrl: tempUrl,
            imageWidth: puzzleData.imageWidth,
            imageHeight: puzzleData.imageHeight,
            gridSize: config.gridSize,
            isLoading: false
          });

          // 保存到全局用于后续页面
          app.globalData.currentPuzzle = {
            ...puzzleData,
            imageTempPath: tempUrl
          };

          hideLoading();
          that.calculateLayout();
          that.initPuzzle();
        });
      })
      .catch((err) => {
        hideLoading();
        console.error('加载拼图数据失败:', err);
        showToast('加载失败');
      });
  },

  /**
   * 计算布局尺寸
   * 逻辑：
   * 1. 拼图边框高度不超过（屏幕高度-40px），确保按钮和拼图在同一屏幕内
   * 2. 如果照片高度 > (屏幕高度-40px)，限制高度为(屏幕高度-40px)，宽度按比例适配
   * 3. 如果照片高度 < (屏幕高度-40px)，宽度按屏幕宽度取最大，高度灵活适配
   */
  calculateLayout: function () {
    const systemInfo = wx.getSystemInfoSync();
    const screenWidth = systemInfo.windowWidth;
    const screenHeight = systemInfo.windowHeight;
    const { gridSize, imageWidth, imageHeight } = this.data;
    
    // 预留80px给按钮区域，确保按钮和拼图在同一屏幕内，并保持一定间距
    const buttonReservedHeight = 80;
    const maxBoardHeight = screenHeight - buttonReservedHeight;
    
    // #region agent log
    console.log('[DEBUG] calculateLayout - screenWidth:', screenWidth, 'screenHeight:', screenHeight, 'maxBoardHeight:', maxBoardHeight);
    console.log('[DEBUG] calculateLayout - imageWidth:', imageWidth, 'imageHeight:', imageHeight);
    // #endregion
    
    // 计算图片原始宽高比
    const imageRatio = imageHeight / imageWidth;
    
    // 先按屏幕宽度计算，看高度是否超出限制
    const widthBasedBoardWidth = screenWidth;
    const widthBasedBoardHeight = screenWidth * imageRatio;
    
    let boardWidth, boardHeight;
    
    if (widthBasedBoardHeight > maxBoardHeight) {
      // 情况1：按屏幕宽度显示时，高度会超出限制
      // 限制高度为 maxBoardHeight，宽度按比例适配
      boardHeight = maxBoardHeight;
      boardWidth = maxBoardHeight / imageRatio;
      
      // #region agent log
      console.log('[DEBUG] calculateLayout - 高度受限模式: boardHeight=', boardHeight, 'boardWidth=', boardWidth);
      // #endregion
    } else {
      // 情况2：高度不超出限制，宽度按屏幕宽度取最大
      boardWidth = widthBasedBoardWidth;
      boardHeight = widthBasedBoardHeight;
      
      // #region agent log
      console.log('[DEBUG] calculateLayout - 宽度最大模式: boardWidth=', boardWidth, 'boardHeight=', boardHeight);
      // #endregion
    }
    
    // 使用 Math.floor 确保整数像素，避免小数精度问题
    // 先计算单个拼图块尺寸，再反推拼图板尺寸，确保完全匹配
    const pieceWidth = Math.floor(boardWidth / gridSize);
    const pieceHeight = Math.floor(boardHeight / gridSize);
    boardWidth = pieceWidth * gridSize;
    boardHeight = pieceHeight * gridSize;

    // #region agent log
    console.log('[DEBUG] calculateLayout - final: gridSize:', gridSize, 'pieceWidth:', pieceWidth, 'pieceHeight:', pieceHeight, 'boardWidth:', boardWidth, 'boardHeight:', boardHeight);
    // #endregion

    this.setData({
      boardWidth: boardWidth,
      boardHeight: boardHeight,
      pieceWidth: pieceWidth,
      pieceHeight: pieceHeight
    });
  },

  /**
   * 初始化拼图
   */
  initPuzzle: function () {
    const { gridSize, imageWidth, imageHeight } = this.data;
    
    // #region agent log
    console.log('[DEBUG] initPuzzle - gridSize:', gridSize, 'imageWidth:', imageWidth, 'imageHeight:', imageHeight, 'expectedPieces:', gridSize * gridSize);
    // #endregion
    
    // 生成拼图块
    let pieces = generatePuzzlePieces(gridSize, imageWidth, imageHeight);
    
    // #region agent log
    console.log('[DEBUG] initPuzzle - pieces generated:', pieces.length, 'first:', pieces[0], 'last:', pieces[pieces.length-1]);
    // #endregion
    
    // 打乱拼图
    pieces = shufflePuzzle(pieces);

    this.setData({ pieces: pieces });
  },

  /**
   * 点击拼图块
   */
  handlePieceTap: function (e) {
    if (this.data.isCompleted) return;

    const index = e.currentTarget.dataset.index;
    const { selectedIndex, pieces } = this.data;

    // #region agent log
    console.log('[DEBUG] handlePieceTap - tappedIndex:', index, 'currentSelectedIndex:', selectedIndex, 'piecesCount:', pieces.length);
    // #endregion

    if (selectedIndex === -1) {
      // 没有选中的，选中当前块
      // #region agent log
      console.log('[DEBUG] handlePieceTap - selecting piece:', index);
      // #endregion
      this.setData({ selectedIndex: index });
    } else if (selectedIndex === index) {
      // 点击同一个，取消选中
      this.setData({ selectedIndex: -1 });
    } else {
      // 交换两个拼图块
      const newPieces = swapPieces(pieces, selectedIndex, index);
      
      // #region agent log
      console.log('[DEBUG] handlePieceTap - swapping pieces from:', selectedIndex, 'to:', index);
      // #endregion

      this.setData({
        pieces: newPieces,
        selectedIndex: -1
      });

      // 检查是否完成
      if (isPuzzleComplete(newPieces)) {
        this.handleComplete();
      }
    }
  },

  /**
   * 拼图完成
   */
  handleComplete: function () {
    this.setData({ isCompleted: true });
    
    // 显示成功动画
    wx.showModal({
      title: '🎉 恭喜！',
      content: '拼图完成！快去查看专属祝福吧~',
      showCancel: false,
      confirmText: '查看祝福',
      success: () => {
        wx.redirectTo({
          url: '/pages/poster/poster'
        });
      }
    });
  },

  /**
   * 模拟完成（用于测试）
   */
  handleSimulateComplete: function () {
    const { pieces } = this.data;
    
    // 将所有拼图块归位
    const completedPieces = pieces.map(piece => ({
      ...piece,
      currentIndex: piece.correctIndex
    })).sort((a, b) => a.currentIndex - b.currentIndex);

    this.setData({
      pieces: completedPieces
    });

    setTimeout(() => {
      this.handleComplete();
    }, 500);
  },

  /**
   * 分享
   */
  onShareAppMessage: function () {
    const { puzzleData, puzzleId } = this.data;
    
    return {
      title: '有人给你准备了一份惊喜，快来拼图解锁吧！',
      path: `/pages/puzzle/puzzle?puzzleId=${puzzleId || puzzleData?.puzzleId}`,
      imageUrl: this.data.imageUrl
    };
  }
});
