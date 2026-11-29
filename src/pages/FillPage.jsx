import { useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

export default function FillPage() {
  const [name, setName] = useState('')
  const [mealStatus, setMealStatus] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!isSupabaseConfigured) {
      setError('后台尚未配置，请先按说明填写 .env 中的 Supabase 配置。')
      return
    }

    const trimmedName = name.trim()

    if (!trimmedName) {
      setError('请填写姓名。')
      return
    }
    if (!mealStatus) {
      setError('请选择正餐摄入情况。')
      return
    }

    setSubmitting(true)
    const { error: insertError } = await supabase
      .from('responses')
      .insert([{ name: trimmedName, meal_status: mealStatus }])
    setSubmitting(false)

    if (insertError) {
      setError('提交失败：' + insertError.message)
      return
    }

    setDone(true)
  }

  function resetForm() {
    setDone(false)
    setName('')
    setMealStatus('')
    setError('')
  }

  if (done) {
    return (
      <div className="page">
        <div className="card">
          <h1>✅ 提交成功</h1>
          <p className="subtitle">感谢你的填写！</p>
          <button className="btn btn-primary" type="button" onClick={resetForm}>
            再填一份
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="card">
        <h1>问卷调查</h1>

        <form onSubmit={handleSubmit} style={{ marginTop: '18px' }}>
          <label className="field">
            <span>姓名</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="请输入姓名"
              autoComplete="name"
            />
          </label>

          <div className="field">
            <span>正餐摄入情况</span>
            <div className="radio-group">
              <label className="radio-option">
                <input
                  type="radio"
                  name="meal_status"
                  value="吃饭前"
                  checked={mealStatus === '吃饭前'}
                  onChange={(e) => setMealStatus(e.target.value)}
                />
                吃饭前
              </label>
              <label className="radio-option">
                <input
                  type="radio"
                  name="meal_status"
                  value="吃饭后"
                  checked={mealStatus === '吃饭后'}
                  onChange={(e) => setMealStatus(e.target.value)}
                />
                吃饭后
              </label>
            </div>
          </div>

          {error && <p className="error">{error}</p>}

          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>
      </div>
    </div>
  )
}
