/** 用字符串键安全读取配置表（消除模板中的 TS7053） */
export function pickCfg<T extends Record<string, unknown>>(
  cfg: T,
  key: string,
): T[keyof T] | undefined {
  if (Object.prototype.hasOwnProperty.call(cfg, key)) {
    return cfg[key as keyof T]
  }
  return undefined
}
