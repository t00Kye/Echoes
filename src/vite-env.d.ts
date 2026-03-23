/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** OpenAI 兼容 API 根路径，如 https://api.deepseek.com/v1 或同源代理 /api */
  readonly VITE_API_BASE_URL?: string
  /** 可选：使用 Vercel 等服务端代理转发时，可不设，由服务端注入密钥 */
  readonly VITE_API_KEY?: string
  /** 可选，默认 deepseek-chat；支持视觉的模型才可识别聊天里发送的图片 */
  readonly VITE_CHAT_MODEL?: string
  /**
   * 设为 true 或 1 时，带图消息会以 OpenAI 多模态格式（image_url）发送。
   * 默认关闭：多数兼容接口只接受纯文本，否则会 HTTP 400。
   */
  readonly VITE_CHAT_SUPPORTS_VISION?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
