import { useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { questions, likertOptions } from '../lib/questions.js'

const totalSteps = questions.length + 1 // 第 1 页（姓名+正餐摄入情况）+ 11 道题
const AUTO_ADVANCE_DELAY = 300 // 选完后自动跳下一题的延迟（毫秒）

export default function FillPage() {
  const [name, setName] = useState('')
  const [mealStatus, setMealStatus] = useState('')
  const [answers, setAnswers] = useState({})
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  const currentQuestion = step >= 1 ? questions[step - 1] : null
  const advanceTimer = useRef(null)

  useEffect(() => {
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
    }
  }, [])

  function clearAdvanceTimer() {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current)
      advanceTimer.current = null
    }
  }

  function setAnswer(key, value) {
    setAnswers((prev) => ({ ...prev, [key]: value }))
  }

  function handleQuestionSelect(key, value) {
    setAnswer(key, value)
    // 除了最后一题，选完后自动跳到下一题
    if (step < totalSteps - 1) {
      clearAdvanceTimer()
      advanceTimer.current = setTimeout(() => {
        advanceTimer.current = null
        setStep(step + 1)
      }, AUTO_ADVANCE_DELAY)
    }
  }

  async function submit() {
    if (!isSupabaseConfigured) {
      setError('后台尚未配置，请先按说明填写 .env 中的 Supabase 配置。')
      return
    }

    const payload = { name: name.trim(), meal_status: mealStatus }
    for (const q of questions) {
      payload[q.key] = answers[q.key]
    }

    setSubmitting(true)
    const { error: insertError } = await supabase
      .from('responses')
      .insert([payload])
    setSubmitting(false)

    if (insertError) {
      setError('提交失败：' + insertError.message)
      return
    }

    setDone(true)
  }

  async function handleNext(e) {
    if (e) e.preventDefault()
    clearAdvanceTimer()
    setError('')

    if (step === 0) {
      if (!name.trim()) {
        setError('请填写姓名。')
        return
      }
      if (!mealStatus) {
        setError('请选择正餐摄入情况。')
        return
      }
      setStep(1)
      return
    }

    if (answers[currentQuestion.key] == null) {
      setError('请先选择一项。')
      return
    }

    if (step === totalSteps - 1) {
      await submit()
    } else {
      setStep(step + 1)
    }
  }

  function handlePrev() {
    clearAdvanceTimer()
    setError('')
    setStep(step - 1)
  }

  function resetForm() {
    clearAdvanceTimer()
    setDone(false)
    setName('')
    setMealStatus('')
    setAnswers({})
    setStep(0)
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
        <p className="subtitle">
          第 {step + 1} 页 / 共 {totalSteps} 页
        </p>

        <div className="progress">
          <div
            className="progress-bar"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>

        <form onSubmit={handleNext}>
          {step === 0 ? (
            <>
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
            </>
          ) : (
            <div className="field">
              <span className="question-text">{currentQuestion.label}</span>
              <div className="radio-list">
                {likertOptions.map((opt) => (
                  <label className="radio-option" key={opt.value}>
                    <input
                      type="radio"
                      name={currentQuestion.key}
                      value={opt.value}
                      checked={answers[currentQuestion.key] === opt.value}
                      onChange={() => handleQuestionSelect(currentQuestion.key, opt.value)}
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
          )}

          {error && <p className="error">{error}</p>}

          <div className="step-actions">
            {step > 0 && (
              <button className="btn" type="button" onClick={handlePrev}>
                上一页
              </button>
            )}
            <button className="btn btn-primary" type="submit" disabled={submitting}>
              {step === totalSteps - 1
                ? submitting
                  ? '提交中…'
                  : '提交'
                : '下一页'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
