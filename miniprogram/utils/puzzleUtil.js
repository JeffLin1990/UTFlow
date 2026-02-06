/**
 * 拼图游戏工具函数
 */

/**
 * 生成拼图块数据
 * @param {number} gridSize - 网格大小（如3表示3x3）
 * @param {number} imageWidth - 图片宽度
 * @param {number} imageHeight - 图片高度
 * @returns {Array} - 拼图块数组
 */
const generatePuzzlePieces = (gridSize, imageWidth, imageHeight) => {
  const pieces = [];
  const pieceWidth = imageWidth / gridSize;
  const pieceHeight = imageHeight / gridSize;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const index = row * gridSize + col;
      pieces.push({
        id: index,
        correctIndex: index,
        currentIndex: index,
        row: row,
        col: col,
        // 背景位置（百分比）
        bgPositionX: (col / (gridSize - 1)) * 100,
        bgPositionY: (row / (gridSize - 1)) * 100,
        // 像素位置
        offsetX: col * pieceWidth,
        offsetY: row * pieceHeight,
        width: pieceWidth,
        height: pieceHeight
      });
    }
  }

  return pieces;
};

/**
 * 计算逆序数
 * @param {Array} arr - 数组
 * @returns {number} - 逆序数
 */
const countInversions = (arr) => {
  let inversions = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      if (arr[i] > arr[j]) {
        inversions++;
      }
    }
  }
  return inversions;
};

/**
 * 检查拼图是否可解
 * 对于交换式拼图，任何排列都是可解的
 * 对于滑动式拼图，需要检查逆序数
 * 这里我们使用交换式，所以总是可解的
 * @param {Array} pieces - 拼图块数组
 * @returns {boolean} - 是否可解
 */
const isSolvable = (pieces) => {
  // 交换式拼图总是可解的
  return true;
};

/**
 * Fisher-Yates 洗牌算法
 * @param {Array} array - 要打乱的数组
 * @returns {Array} - 打乱后的数组
 */
const shuffle = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/**
 * 打乱拼图
 * @param {Array} pieces - 拼图块数组
 * @returns {Array} - 打乱后的拼图块数组
 */
const shufflePuzzle = (pieces) => {
  // 获取所有位置索引
  const positions = pieces.map((_, index) => index);
  
  // 打乱位置
  const shuffledPositions = shuffle(positions);
  
  // 更新每个拼图块的当前位置
  const shuffledPieces = pieces.map((piece, index) => ({
    ...piece,
    currentIndex: shuffledPositions[index]
  }));

  // 按当前位置排序，方便渲染
  return shuffledPieces.sort((a, b) => a.currentIndex - b.currentIndex);
};

/**
 * 交换两个拼图块的位置
 * @param {Array} pieces - 拼图块数组
 * @param {number} index1 - 第一个拼图块的当前索引
 * @param {number} index2 - 第二个拼图块的当前索引
 * @returns {Array} - 交换后的拼图块数组
 */
const swapPieces = (pieces, index1, index2) => {
  const newPieces = [...pieces];
  
  // 找到两个位置上的拼图块
  const piece1 = newPieces.find(p => p.currentIndex === index1);
  const piece2 = newPieces.find(p => p.currentIndex === index2);
  
  if (piece1 && piece2) {
    // 交换它们的当前索引
    const temp = piece1.currentIndex;
    piece1.currentIndex = piece2.currentIndex;
    piece2.currentIndex = temp;
  }
  
  // 按当前位置排序
  return newPieces.sort((a, b) => a.currentIndex - b.currentIndex);
};

/**
 * 检查拼图是否完成
 * @param {Array} pieces - 拼图块数组
 * @returns {boolean} - 是否完成
 */
const isPuzzleComplete = (pieces) => {
  return pieces.every(piece => piece.correctIndex === piece.currentIndex);
};

/**
 * 获取难度配置
 * @param {string} difficulty - 难度字符串（如 '3x3'）
 * @returns {object} - 难度配置
 */
const getDifficultyConfig = (difficulty) => {
  const configs = {
    '3x3': { gridSize: 3, pieces: 9, name: '简单' },
    '5x5': { gridSize: 5, pieces: 25, name: '中等' },
    '6x6': { gridSize: 6, pieces: 36, name: '困难' },
    '9x9': { gridSize: 9, pieces: 81, name: '变态' },
    '12x12': { gridSize: 12, pieces: 144, name: '地狱' }
  };
  return configs[difficulty] || configs['3x3'];
};

module.exports = {
  generatePuzzlePieces,
  shufflePuzzle,
  swapPieces,
  isPuzzleComplete,
  getDifficultyConfig,
  countInversions,
  isSolvable
};
