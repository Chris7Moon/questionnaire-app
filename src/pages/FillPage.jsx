import { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'

export default function FillPage() {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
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
    const ageNum = Number(age)

    if (!trimmedName) {
      setError('请填写姓名。')
      return
    }
    if (age === '' || Number.isNaN(ageNum)) {
      setError('请填写年龄（必须是数字）。')
      return
    }
    if (!Number.isInteger(ageNum) || ageNum < 0 || ageNum > 150) {
      setError('年龄必须是 0 到 150 之间的整数。')
      return
    }

    setSubmitting(true)
    const { error: insertError } = await supabase
      .from('responses')
      .insert([{ name: trimmedName, age: ageNum }])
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
    setAge('')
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
          <p className="footer-link">
            <Link to="/admin">管理后台</Link>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="card">
        <h1>问卷调查</h1>
        <p className="subtitle">请填写以下信息（匿名填写，无需登录）</p>

        <form onSubmit={handleSubmit}>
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

          <label className="field">
            <span>年龄</span>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              max="150"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="请输入年龄"
            />
          </label>

          {error && <p className="error">{error}</p>}

          <button className="btn btn-primary" type="submit" disabled={submitting}>
            {submitting ? '提交中…' : '提交'}
          </button>
        </form>

        <p className="footer-link">
          <Link to="/admin">管理后台</Link>
        </p>
      </div>
    </div>
  )
}
