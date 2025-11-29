// 从localStorage获取并解析userInfo
export const getUserInfo = () => {
  // 1. 从本地存储获取保存的JSON字符串
  const userInfoStr = localStorage.getItem('userInfo');
  
  // 2. 判断是否存在，如果存在则解析为对象
  if (userInfoStr) {
    try {
      const userInfo = JSON.parse(userInfoStr);
      return userInfo;
    } catch (error) {
      console.error('解析userInfo失败:', error);
      return null;
    }
  }
  
  // 如果不存在，返回null
  return null;
};