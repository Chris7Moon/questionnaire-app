import { useEffect, useRef, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { questions, likertOptions } from '../lib/questions.js'

const totalSteps = questions.length + 1 // 第 1 页（姓名+正餐摄入情况）+ 11 道题
const AUTO_ADVANCE_DELAY = 300 // 选完后自动跳下一题的延迟（毫秒）

function getChineseVoice() {
  if (!('speechSynthesis' in window)) return null
  const voices = window.speechSynthesis.getVoices() || []
  return (
    voices.find((v) => v.lang && v.lang.toLowerCase() === 'zh-cn') ||
    voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('zh')) ||
    null
  )
}

function speakText(text) {
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'zh-CN'
  const voice = getChineseVoice()
  if (voice) u.voice = voice
  window.speechSynthesis.speak(u)
}

function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}

// 选中选项的音效
let audioCtx = null

function playTapSound() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    if (!audioCtx) audioCtx = new Ctx()
    if (audioCtx.state === 'suspended') audioCtx.resume()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 800
    gain.gain.setValueAtTime(0.5, audioCtx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.08)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start(audioCtx.currentTime)
    osc.stop(audioCtx.currentTime + 0.08)
  } catch (e) {
    // 忽略音频错误
  }
}

export default function FillPage() {
  const [name, setName] = useState('')
  const [mealStatus, setMealStatus] = useState('')
  const [answers, setAnswers] = useState({})
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)

  const currentQuestion = step >= 1 ? questions[step - 1] : null
  const advanceTimer = useRef(null)

  // 预加载系统语音 + 卸载时清理计时器和朗读
  useEffect(() => {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices()
        window.speechSynthesis.onvoiceschanged = () => {
          window.speechSynthesis.getVoices()
        }
      } catch (e) {
        // 忽略
      }
    }
    return () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current)
      stopSpeaking()
    }
  }, [])

  // 跳转到题目页时朗读题干
  useEffect(() => {
    if (!voiceEnabled || step < 1) return
    const q = questions[step - 1]
    if (!q) return
    speakText(q.label)
    return () => stopSpeaking()
  }, [step, voiceEnabled])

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
    playTapSound()
    // 除了最后一题，选完后自动跳到下一题
    if (step < totalSteps - 1) {
      clearAdvanceTimer()
      advanceTimer.current = setTimeout(() => {
        advanceTimer.current = null
        setStep(step + 1)
      }, AUTO_ADVANCE_DELAY)
    }
  }

  function toggleVoice() {
    if (voiceEnabled) stopSpeaking()
    setVoiceEnabled(!voiceEnabled)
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

    stopSpeaking()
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
        <div className="card-header">
          <h1>问卷调查</h1>
          <button
            className="voice-toggle"
            type="button"
            onClick={toggleVoice}
            title={voiceEnabled ? '关闭朗读' : '开启朗读'}
            aria-label={voiceEnabled ? '关闭朗读' : '开启朗读'}
          >
            {voiceEnabled ? '🔊' : '🔇'}
          </button>
        </div>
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
                  <label className={`radio-option${mealStatus === '吃饭前' ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      name="meal_status"
                      value="吃饭前"
                      checked={mealStatus === '吃饭前'}
                      onChange={(e) => { setMealStatus(e.target.value); playTapSound() }}
                    />
                    吃饭前
                  </label>
                  <label className={`radio-option${mealStatus === '吃饭后' ? ' selected' : ''}`}>
                    <input
                      type="radio"
                      name="meal_status"
                      value="吃饭后"
                      checked={mealStatus === '吃饭后'}
                      onChange={(e) => { setMealStatus(e.target.value); playTapSound() }}
                    />
                    吃饭后
                  </label>
                </div>
              </div>
            </>
          ) : (
            <div className="field" key={currentQuestion.key}>
              <span className="question-text">{currentQuestion.label}</span>
              <div className="radio-list">
                {likertOptions.map((opt) => {
                  const checked = answers[currentQuestion.key] === opt.value
                  return (
                    <label
                      className={`radio-option${checked ? ' selected' : ''}`}
                      key={opt.value}
                    >
                      <input
                        type="radio"
                        name={currentQuestion.key}
                        value={opt.value}
                        checked={checked}
                        onChange={() => handleQuestionSelect(currentQuestion.key, opt.value)}
                      />
                      {opt.label}
                    </label>
                  )
                })}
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
