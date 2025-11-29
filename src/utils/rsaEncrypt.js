import JSEncrypt from 'jsencrypt'
import axios from 'axios'

// 缓存公钥
let publicKey = ''

// 获取公钥（实际项目中从后端接口获取）
export const getPublicKey = async () => {
  if (publicKey) return publicKey
  
  try {
    // 模拟后端接口返回公钥
    const response = await axios.get('/api/login/public-key')
    //从response.data中提取公钥
    publicKey = response.data.data.publicKey
    // 打印公钥
    console.log('获取到的公钥:', publicKey)
    return publicKey
  } catch (error) {
    console.error('获取公钥失败:', error)
    throw new Error('获取公钥失败，请稍后重试')
  }
}

// RSA加密方法
export const rsaEncrypt = (text) => {
  if (!text) return ''
  
  try {
    const encryptor = new JSEncrypt()
    encryptor.setPublicKey(publicKey)
    
    // 直接加密，不需要分块（密码通常很短）
    const encrypted = encryptor.encrypt(text)
    if (!encrypted) {
      throw new Error('RSA加密失败')
    }
    
    return encrypted
  } catch (error) {
    console.error('RSA加密失败:', error)
    throw error
  }
}

// 初始化获取公钥
getPublicKey().catch(err => console.error('初始化公钥失败:', err))