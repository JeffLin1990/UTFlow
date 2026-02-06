/**
 * 通用工具函数
 */

/**
 * 生成唯一ID
 * @returns {string} - 唯一ID
 */
const generateId = () => {
  return 'xxxxxxxxxxxx4xxxyxxxxxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

/**
 * 格式化日期
 * @param {Date} date - 日期对象
 * @param {string} format - 格式字符串
 * @returns {string} - 格式化后的日期字符串
 */
const formatDate = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hours)
    .replace('mm', minutes)
    .replace('ss', seconds);
};

/**
 * 计算过期时间（7天后）
 * @param {Date} createDate - 创建日期
 * @returns {Date} - 过期日期
 */
const calculateExpireDate = (createDate = new Date()) => {
  const expireDate = new Date(createDate);
  expireDate.setDate(expireDate.getDate() + 7);
  return expireDate;
};

/**
 * 检查是否过期
 * @param {Date|string} expireDate - 过期日期
 * @returns {boolean} - 是否过期
 */
const isExpired = (expireDate) => {
  return new Date() > new Date(expireDate);
};

/**
 * 显示加载提示
 * @param {string} title - 提示文字
 */
const showLoading = (title = '加载中...') => {
  wx.showLoading({
    title: title,
    mask: true
  });
};

/**
 * 隐藏加载提示
 */
const hideLoading = () => {
  wx.hideLoading();
};

/**
 * 显示提示信息
 * @param {string} title - 提示文字
 * @param {string} icon - 图标类型
 */
const showToast = (title, icon = 'none') => {
  wx.showToast({
    title: title,
    icon: icon,
    duration: 2000
  });
};

/**
 * 显示确认弹窗
 * @param {string} title - 标题
 * @param {string} content - 内容
 * @returns {Promise<boolean>} - 用户是否确认
 */
const showConfirm = (title, content) => {
  return new Promise((resolve) => {
    wx.showModal({
      title: title,
      content: content,
      success: (res) => {
        resolve(res.confirm);
      },
      fail: () => {
        resolve(false);
      }
    });
  });
};

/**
 * 获取系统信息
 * @returns {object} - 系统信息
 */
const getSystemInfo = () => {
  try {
    return wx.getSystemInfoSync();
  } catch (e) {
    console.error('获取系统信息失败', e);
    return {};
  }
};

/**
 * rpx转px
 * @param {number} rpx - rpx值
 * @returns {number} - px值
 */
const rpxToPx = (rpx) => {
  const systemInfo = getSystemInfo();
  return rpx * (systemInfo.windowWidth / 750);
};

/**
 * px转rpx
 * @param {number} px - px值
 * @returns {number} - rpx值
 */
const pxToRpx = (px) => {
  const systemInfo = getSystemInfo();
  return px * (750 / systemInfo.windowWidth);
};

module.exports = {
  generateId,
  formatDate,
  calculateExpireDate,
  isExpired,
  showLoading,
  hideLoading,
  showToast,
  showConfirm,
  getSystemInfo,
  rpxToPx,
  pxToRpx
};
