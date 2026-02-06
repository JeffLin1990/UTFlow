// 云函数入口文件 - 清理过期拼图数据
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 云函数入口函数
exports.main = async (event, context) => {
  const now = new Date();
  
  try {
    // 查询所有过期的拼图
    const expiredPuzzles = await db.collection('puzzles')
      .where({
        expireAt: _.lt(now),
        status: 'active'
      })
      .limit(100)  // 每次最多处理100条
      .get();

    if (expiredPuzzles.data.length === 0) {
      return {
        success: true,
        message: '没有需要清理的过期数据',
        count: 0
      };
    }

    // 收集需要删除的文件ID
    const fileIds = expiredPuzzles.data
      .map(puzzle => puzzle.imageFileId)
      .filter(id => id);

    // 删除云存储中的图片
    if (fileIds.length > 0) {
      await cloud.deleteFile({
        fileList: fileIds
      });
      console.log(`已删除${fileIds.length}个图片文件`);
    }

    // 更新拼图状态为已过期
    const puzzleIds = expiredPuzzles.data.map(puzzle => puzzle._id);
    
    for (const id of puzzleIds) {
      await db.collection('puzzles').doc(id).update({
        data: {
          status: 'expired',
          cleanedAt: db.serverDate()
        }
      });
    }

    return {
      success: true,
      message: `成功清理${puzzleIds.length}条过期数据`,
      count: puzzleIds.length,
      deletedFiles: fileIds.length
    };

  } catch (error) {
    console.error('清理过期数据失败:', error);
    return {
      success: false,
      message: '清理失败',
      error: error.message
    };
  }
};
