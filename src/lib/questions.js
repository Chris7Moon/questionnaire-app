// 问卷题目与选项的统一定义（填写页、后台表格、CSV 导出共用）

// 0~10 整数评分选项
export const scaleValues = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

// 6 道题（第 6 题仅餐后显示）
export const questions = [
  { key: 'hunger', num: 1, short: '饿', label: '此刻，您感到多饿？', left: '完全不饿', right: '饿得不能再饿了' },
  { key: 'fullness', num: 2, short: '饱', label: '此刻，您感到多饱？', left: '完全不饱', right: '饱得不能再饱了' },
  { key: 'thirst', num: 3, short: '口渴', label: '此刻，您感到多口渴？', left: '完全不渴', right: '渴得不能再渴了' },
  { key: 'desire_to_eat', num: 4, short: '想吃', label: '此刻，您有多想吃东西？', left: '完全不想吃', right: '非常想吃' },
  { key: 'mood', num: 5, short: '心情', label: '此刻，您的心情如何？', left: '非常差', mid: '中性', right: '非常好' },
  { key: 'meal_enjoyment', num: 6, short: '愉悦度', label: '刚才这一餐，进食过程让您感到多愉悦？', left: '非常不愉悦', right: '非常愉悦', postOnly: true },
]

// 根据餐前/餐后返回应显示的题目
export function questionsFor(mealStatus) {
  const isPost = mealStatus === '吃饭后'
  return questions.filter((q) => !q.postOnly || isPost)
}
