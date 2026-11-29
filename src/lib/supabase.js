import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// 是否已在 .env 中填写 Supabase 配置（填写后即为 true）
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

// 只有配置完成后才创建客户端，避免空配置时报错
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null
