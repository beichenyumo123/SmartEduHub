import { jwtDecode } from "jwt-decode";

// 移除模块级的 token 变量缓存

export const decodeJwtToken = (token) => {
  if (!token) {
    return null;
  }
  try {
    console.log('JWT解码前:', token);
    console.log('JWT解码后:', jwtDecode(token));
    return jwtDecode(token);
  } catch (error) {
    console.error('JWT解码失败:', error);
    return null;
  }
}

export const getUserRoleFromToken = () => {
  const token = localStorage.getItem('token'); // 每次调用都实时获取最新 token
  const decoded = decodeJwtToken(token);
  return decoded ? decoded.role : null;
}

export const getUserIdFromToken = () => {
  const token = localStorage.getItem('token'); // 每次调用都实时获取最新 token
  const decoded = decodeJwtToken(token);
  return decoded ? decoded.userId : null;
}