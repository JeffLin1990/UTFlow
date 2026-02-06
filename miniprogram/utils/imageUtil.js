/**
 * 图片工具函数
 */

/**
 * 压缩图片
 * @param {string} tempFilePath - 图片临时路径
 * @param {number} quality - 压缩质量 0-100
 * @param {number} maxSize - 最大文件大小（字节），默认2MB
 * @returns {Promise<object>} - 返回压缩后的图片信息
 */
const compressImage = (tempFilePath, quality = 80, maxSize = 2 * 1024 * 1024) => {
  return new Promise((resolve, reject) => {
    // 先获取图片信息
    wx.getFileInfo({
      filePath: tempFilePath,
      success: (fileInfo) => {
        console.log('原图大小:', (fileInfo.size / 1024 / 1024).toFixed(2), 'MB');
        
        // 如果图片已经小于目标大小，直接返回
        if (fileInfo.size <= maxSize) {
          wx.getImageInfo({
            src: tempFilePath,
            success: (imageInfo) => {
              resolve({
                tempFilePath: tempFilePath,
                size: fileInfo.size,
                width: imageInfo.width,
                height: imageInfo.height
              });
            },
            fail: reject
          });
          return;
        }

        // 需要压缩
        wx.compressImage({
          src: tempFilePath,
          quality: quality,
          success: (res) => {
            wx.getFileInfo({
              filePath: res.tempFilePath,
              success: (compressedInfo) => {
                console.log('压缩后大小:', (compressedInfo.size / 1024 / 1024).toFixed(2), 'MB');
                
                // 如果还是太大，递归压缩
                if (compressedInfo.size > maxSize && quality > 20) {
                  compressImage(res.tempFilePath, quality - 20, maxSize)
                    .then(resolve)
                    .catch(reject);
                } else {
                  wx.getImageInfo({
                    src: res.tempFilePath,
                    success: (imageInfo) => {
                      resolve({
                        tempFilePath: res.tempFilePath,
                        size: compressedInfo.size,
                        width: imageInfo.width,
                        height: imageInfo.height
                      });
                    },
                    fail: reject
                  });
                }
              },
              fail: reject
            });
          },
          fail: reject
        });
      },
      fail: reject
    });
  });
};

/**
 * 选择图片
 * @param {number} maxSize - 最大允许的原图大小（字节），默认30MB
 * @returns {Promise<object>} - 返回选择并压缩后的图片信息
 */
const chooseImage = (maxSize = 30 * 1024 * 1024) => {
  return new Promise((resolve, reject) => {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['original'],
      success: (res) => {
        const tempFile = res.tempFiles[0];
        
        // 检查文件大小
        if (tempFile.size > maxSize) {
          reject(new Error(`图片大小超过${maxSize / 1024 / 1024}MB限制`));
          return;
        }

        // 压缩图片到2MB以内
        compressImage(tempFile.tempFilePath)
          .then(resolve)
          .catch(reject);
      },
      fail: (err) => {
        if (err.errMsg.indexOf('cancel') === -1) {
          reject(err);
        }
      }
    });
  });
};

/**
 * 上传图片到云存储
 * @param {string} tempFilePath - 图片临时路径
 * @param {string} cloudPath - 云存储路径
 * @returns {Promise<string>} - 返回云文件ID
 */
const uploadToCloud = (tempFilePath, cloudPath) => {
  return new Promise((resolve, reject) => {
    wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: tempFilePath,
      success: (res) => {
        console.log('上传成功，fileID:', res.fileID);
        resolve(res.fileID);
      },
      fail: (err) => {
        console.error('上传失败:', err);
        reject(err);
      }
    });
  });
};

/**
 * 获取云存储文件临时链接
 * @param {string} fileID - 云文件ID
 * @returns {Promise<string>} - 返回临时链接
 */
const getTempFileURL = (fileID) => {
  return new Promise((resolve, reject) => {
    wx.cloud.getTempFileURL({
      fileList: [fileID],
      success: (res) => {
        if (res.fileList && res.fileList[0] && res.fileList[0].tempFileURL) {
          resolve(res.fileList[0].tempFileURL);
        } else {
          reject(new Error('获取临时链接失败'));
        }
      },
      fail: reject
    });
  });
};

module.exports = {
  compressImage,
  chooseImage,
  uploadToCloud,
  getTempFileURL
};
