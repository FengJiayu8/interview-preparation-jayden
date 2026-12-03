export const statusMeta = {
  applied: { label: '已投递', tone: 'blue' },
  phone: { label: '电话沟通', tone: 'amber' },
  interview: { label: '正式面试', tone: 'violet' },
  offer: { label: 'Offer', tone: 'green' },
  closed: { label: '无后续', tone: 'gray' },
}

export const statusOptions = Object.entries(statusMeta).map(([value, meta]) => ({
  value,
  label: meta.label,
  tone: meta.tone,
}))
