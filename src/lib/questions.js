// 问卷题目与选项的统一定义（填写页、后台表格、CSV 导出共用）

// 李克特 7 档选项：文字 → 分值 1~7
export const likertOptions = [
  { label: '非常不同意', value: 1 },
  { label: '不同意', value: 2 },
  { label: '比较不同意', value: 3 },
  { label: '一般', value: 4 },
  { label: '比较同意', value: 5 },
  { label: '同意', value: 6 },
  { label: '非常同意', value: 7 },
]

// 11 道量表题：key 是数据库列名，short 用于后台表格表头，label 是完整题干（问卷+CSV 用）
export const questions = [
  { key: 'q_hungry_easily', short: '易饥饿', label: '最近两天我很容易感受到饥饿' },
  { key: 'q_full_easily', short: '易饱', label: '最近两天在进餐的时候我很容易就饱了' },
  { key: 'q_want_to_eat', short: '想吃东西', label: '最近两天我会经常想吃东西' },
  { key: 'q_enjoy_eating', short: '享受进食', label: '最近两天我很享受吃东西的过程' },
  { key: 'q_hungry_fast', short: '饿得快', label: '最近两天我感到饿的很快' },
  { key: 'q_large_appetite', short: '饭量大', label: '最近两天我饭量比较大' },
  { key: 'q_hungry_now', short: '现在饿', label: '我现在很饿' },
  { key: 'q_full_now', short: '现在饱', label: '我现在很饱' },
  { key: 'q_thirsty_now', short: '现在渴', label: '我现在很渴' },
  { key: 'q_mood_good', short: '心情好', label: '我现在心情很好' },
  { key: 'q_mood_bad', short: '心情差', label: '我现在心情很差' },
]
