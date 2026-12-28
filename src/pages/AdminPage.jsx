import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { questions } from '../lib/questions.js'

const TABLE = 'responses'

export default function AdminPage() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  // 登录表单状态
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  // 数据状态
  const [rows, setRows] = useState([])
  const [dataError, setDataError] = useState('')

  // 编辑记录状态
  const [editRow, setEditRow] = useState(null)
  const [editName, setEditName] = useState('')
  const [editMealStatus, setEditMealStatus] = useState('')
  const [editSaving, setEditSaving] = useState(false)
  const [editError, setEditError] = useState('')

  // 初始化：读取当前登录会话，并监听登录/退出变化
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  // 登录后：先订阅实时新增，再加载全部数据
  useEffect(() => {
    if (!session || !isSupabaseConfigured) return
    let cancelled = false

    const channel = supabase
      .channel('realtime-responses')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: TABLE },
        (payload) => {
          setRows((prev) => [payload.new, ...prev])
        }
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: TABLE },
        (payload) => {
          setRows((prev) => prev.filter((r) => r.id !== payload.old.id))
        }
      )
      .subscribe()

    async function load() {
      const { data, error } = await supabase
        .from(TABLE)
        .select('*')
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (error) {
        setDataError('读取数据失败：' + error.message)
      } else {
        setRows(data || [])
        setDataError('')
      }
    }
    load()

    return () => {
      cancelled = true
      supabase.removeChannel(channel)
    }
  }, [session])

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setAuthLoading(false)
    if (error) setAuthError('登录失败：' + error.message)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setRows([])
  }

  async function handleDelete(id) {
    if (!window.confirm('确定删除这条记录吗？')) return
    const { error } = await supabase.from(TABLE).delete().eq('id', id)
    if (error) {
      setDataError('删除失败：' + error.message)
      return
    }
    setRows((prev) => prev.filter((r) => r.id !== id))
  }

  function openEdit(row) {
    setEditRow(row)
    setEditName(row.name ?? '')
    setEditMealStatus(row.meal_status ?? '')
    setEditError('')
  }

  function closeEdit() {
    setEditRow(null)
    setEditSaving(false)
    setEditError('')
  }

  async function handleSaveEdit() {
    const trimmedName = editName.trim()
    if (!trimmedName) {
      setEditError('姓名不能为空。')
      return
    }
    if (!editMealStatus) {
      setEditError('请选择进餐情况。')
      return
    }
    if (!window.confirm('确定保存这次修改吗？')) return

    setEditSaving(true)
    setEditError('')
    const { error } = await supabase
      .from(TABLE)
      .update({ name: trimmedName, meal_status: editMealStatus })
      .eq('id', editRow.id)
    setEditSaving(false)

    if (error) {
      setEditError('保存失败：' + error.message)
      return
    }

    setRows((prev) =>
      prev.map((r) =>
        r.id === editRow.id ? { ...r, name: trimmedName, meal_status: editMealStatus } : r
      )
    )
    closeEdit()
  }

  function csvEscape(value) {
    const s = String(value ?? '')
    if (/[",\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"'
    }
    return s
  }

  function mealLabel(mealStatus) {
    return mealStatus === '吃饭前' ? '餐前' : mealStatus === '吃饭后' ? '餐后' : (mealStatus ?? '')
  }

  function exportCsv() {
    if (rows.length === 0) return
    const header = [
      '姓名',
      '进餐情况',
      ...questions.map((q) => q.label),
      '填写时间',
    ]
    const lines = rows.map((r) => [
      r.name,
      mealLabel(r.meal_status),
      ...questions.map((q) => r[q.key]),
      r.created_at ? new Date(r.created_at).toLocaleString('zh-CN') : '',
    ])
    const csv = [header, ...lines]
      .map((row) => row.map(csvEscape).join(','))
      .join('\n')
    // 加 BOM，让 Excel 正确识别中文
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `问卷数据_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="page">
        <div className="card">
          <p className="subtitle">加载中…</p>
        </div>
      </div>
    )
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="page">
        <div className="card">
          <h1>后台尚未配置</h1>
          <p className="subtitle">
            请先按说明填写 .env 中的 Supabase 配置，再刷新页面。
          </p>
          <p className="footer-link">
            <Link to="/">返回填写页</Link>
          </p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="page">
        <div className="card">
          <h1>管理登录</h1>
          <p className="subtitle">仅管理员可查看数据</p>
          <form onSubmit={handleLogin}>
            <label className="field">
              <span>邮箱</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="username"
                required
              />
            </label>
            <label className="field">
              <span>密码</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                autoComplete="current-password"
                required
              />
            </label>
            {authError && <p className="error">{authError}</p>}
            <button className="btn btn-primary" type="submit" disabled={authLoading}>
              {authLoading ? '登录中…' : '登录'}
            </button>
          </form>
          <p className="footer-link">
            <Link to="/">返回填写页</Link>
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="card wide">
        <div className="admin-header">
          <div>
            <h1>后台数据</h1>
            <p className="subtitle">共 {rows.length} 条记录（实时更新）</p>
          </div>
          <div className="admin-actions">
            <button className="btn" onClick={exportCsv} disabled={rows.length === 0}>
              导出 CSV
            </button>
            <button className="btn btn-ghost" onClick={handleLogout}>
              退出登录
            </button>
          </div>
        </div>

        {dataError && <p className="error">{dataError}</p>}

        {rows.length === 0 ? (
          <p className="empty">暂无数据，等待填写者提交…</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>姓名</th>
                  <th>进餐情况</th>
                  {questions.map((q) => (
                    <th key={q.key} className="num">{q.short}</th>
                  ))}
                  <th>填写时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name}</td>
                    <td>{mealLabel(r.meal_status)}</td>
                    {questions.map((q) => (
                      <td key={q.key} className="num">{r[q.key]}</td>
                    ))}
                    <td>
                      {r.created_at
                        ? new Date(r.created_at).toLocaleString('zh-CN')
                        : ''}
                    </td>
                    <td>
                      <button
                        className="btn-link accent"
                        onClick={() => openEdit(r)}
                      >
                        编辑
                      </button>
                      <button
                        className="btn-link"
                        onClick={() => handleDelete(r.id)}
                      >
                        删除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="footer-link">
          <Link to="/">返回填写页</Link>
        </p>
      </div>

      {editRow && (
        <div className="modal-overlay" onClick={closeEdit}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>编辑记录</h2>
            <label className="field">
              <span>姓名</span>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                autoComplete="off"
              />
            </label>
            <div className="field">
              <span>进餐情况</span>
              <div className="radio-group">
                <label className={`radio-option${editMealStatus === '吃饭前' ? ' selected' : ''}`}>
                  <input
                    type="radio"
                    name="edit_meal"
                    value="吃饭前"
                    checked={editMealStatus === '吃饭前'}
                    onChange={(e) => setEditMealStatus(e.target.value)}
                  />
                  吃饭前
                </label>
                <label className={`radio-option${editMealStatus === '吃饭后' ? ' selected' : ''}`}>
                  <input
                    type="radio"
                    name="edit_meal"
                    value="吃饭后"
                    checked={editMealStatus === '吃饭后'}
                    onChange={(e) => setEditMealStatus(e.target.value)}
                  />
                  吃饭后
                </label>
              </div>
            </div>
            {editError && <p className="error">{editError}</p>}
            <div className="step-actions">
              <button className="btn" type="button" onClick={closeEdit}>
                取消
              </button>
              <button
                className="btn btn-primary"
                type="button"
                onClick={handleSaveEdit}
                disabled={editSaving}
              >
                {editSaving ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
