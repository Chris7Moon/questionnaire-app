// 问卷题目与选项的统一定义（填写页、后台表格、CSV 导出共用）

// 6 道题，每题 7 个选项（从左到右记 1~7 分）。第 6 题仅餐后显示。
export const questions = [
  { key: 'hunger', num: 1, short: '饿', label: '此刻，您感到多饿？', options: ['完全不饿', '不饿', '不是很饿', '一般', '比较饿', '饿', '非常饿'] },
  { key: 'fullness', num: 2, short: '饱', label: '此刻，您感到多饱？', options: ['完全不饱', '不饱', '不是很饱', '一般', '比较饱', '饱', '非常饱'] },
  { key: 'thirst', num: 3, short: '口渴', label: '此刻，您感到多口渴？', options: ['完全不渴', '不渴', '不是很渴', '一般', '比较渴', '渴', '非常渴'] },
  { key: 'desire_to_eat', num: 4, short: '想吃', label: '此刻，您有多想吃东西？', options: ['完全不想吃', '不想吃', '不是很想吃', '一般', '比较想吃', '想吃', '非常想吃'] },
  { key: 'mood', num: 5, short: '心情', label: '此刻，您的心情如何？', options: ['非常差', '差', '比较差', '中性', '比较好', '好', '非常好'] },
  { key: 'meal_enjoyment', num: 6, short: '愉悦度', label: '刚才这一餐，进食过程让您感到多愉悦？', options: ['非常不愉悦', '不愉悦', '比较不愉悦', '中性', '比较愉悦', '愉悦', '非常愉悦'], postOnly: true },
  { key: 'meal_amount', num: 7, short: '食量', label: '与您参加本研究前平时的午/晚餐相比，您今天这顿午/晚餐相对而言一共吃了多少？', options: ['吃的少很多', '吃的少一些', '吃的差不多', '吃的多一些', '吃的多很多'], postOnly: true },
]

// 根据餐前/餐后返回应显示的题目
export function questionsFor(mealStatus) {
  const isPost = mealStatus === '吃饭后'
  return questions.filter((q) => !q.postOnly || isPost)
}
