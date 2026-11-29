const ITEMS = [
  ['1f600', 'Vui vẻ'],
  ['1f602', 'Cười vui'],
  ['1f60d', 'Yêu thích'],
  ['1f970', 'Ấm áp'],
  ['1f60e', 'Tự tin'],
  ['1f914', 'Suy nghĩ'],
  ['1f622', 'Buồn'],
  ['1f62d', 'Khóc'],
  ['1f44d', 'Đồng ý'],
  ['1f44f', 'Vỗ tay'],
  ['1f64f', 'Cảm ơn'],
  ['1f4aa', 'Cố lên'],
  ['2764_fe0f', 'Yêu thương'],
  ['1f389', 'Chúc mừng'],
  ['1f60a', 'Mỉm cười'],
  ['1f634', 'Buồn ngủ'],
  ['1f601', 'Cười rạng rỡ happy smile'],
  ['1f603', 'Hào hứng vui smile'],
  ['1f604', 'Cười tươi happy'],
  ['1f605', 'Cười ngượng sweat'],
  ['1f606', 'Cười lớn laugh'],
  ['1f923', 'Cười lăn lộn laugh'],
  ['1f609', 'Nháy mắt wink'],
  ['1f60b', 'Ngon miệng yummy'],
  ['1f618', 'Gửi nụ hôn kiss'],
  ['1f617', 'Hôn kiss'],
  ['1f61c', 'Trêu đùa playful'],
  ['1f61d', 'Tinh nghịch playful'],
  ['1f911', 'Tiền money'],
  ['1f917', 'Ôm hug an ủi'],
  ['1f92d', 'Che miệng bất ngờ'],
  ['1f92b', 'Giữ yên lặng quiet'],
  ['1f910', 'Giữ bí mật secret'],
  ['1f928', 'Hoài nghi nghi ngờ'],
  ['1f610', 'Bình thường neutral'],
  ['1f611', 'Không cảm xúc'],
  ['1f636', 'Không nói nên lời'],
  ['1f60f', 'Cười mỉm smirk'],
  ['1f612', 'Không vui unhappy'],
  ['1f644', 'Đảo mắt'],
  ['1f62c', 'Ngượng ngùng'],
  ['1f925', 'Nói dối'],
  ['1f60c', 'Nhẹ nhõm bình yên calm'],
  ['1f614', 'Trầm tư buồn sad'],
  ['1f924', 'Thèm thuồng'],
  ['1f637', 'Đeo khẩu trang mask'],
  ['1f912', 'Ốm sốt sick'],
  ['1f915', 'Bị thương'],
  ['1f922', 'Buồn nôn'],
  ['1f92e', 'Nôn'],
  ['1f927', 'Hắt hơi sneeze'],
  ['1f975', 'Nóng hot'],
  ['1f976', 'Lạnh cold'],
  ['1f974', 'Chóng mặt'],
  ['1f635', 'Choáng váng'],
  ['1f92f', 'Bùng nổ bất ngờ'],
  ['1f920', 'Cao bồi cowboy'],
  ['1f973', 'Tiệc chúc mừng party'],
  ['1f913', 'Chăm học kính nerd'],
  ['1f9d0', 'Tò mò curious'],
  ['1f615', 'Bối rối confused'],
  ['1f61f', 'Lo lắng worried'],
  ['1f62e', 'Ngạc nhiên surprise'],
  ['1f62f', 'Sửng sốt'],
  ['1f632', 'Kinh ngạc'],
  ['1f633', 'Đỏ mặt shy'],
  ['1f97a', 'Năn nỉ please'],
  ['1f626', 'Lo sợ'],
  ['1f628', 'Sợ hãi fear'],
  ['1f630', 'Lo âu anxiety'],
  ['1f625', 'Thất vọng buồn'],
  ['1f631', 'Hoảng sợ scream'],
  ['1f616', 'Khó chịu'],
  ['1f623', 'Cố gắng kiên trì'],
  ['1f61e', 'Thất vọng'],
  ['1f613', 'Mệt mỏi sweat'],
  ['1f629', 'Kiệt sức tired'],
  ['1f62b', 'Mệt tired'],
  ['1f971', 'Ngáp buồn ngủ yawn'],
  ['1f624', 'Quyết tâm'],
  ['1f621', 'Tức giận angry'],
  ['1f620', 'Giận angry'],
  ['1f92c', 'Bực bội'],
  ['1f47b', 'Ma ghost'],
  ['1f916', 'Robot'],
  ['1f63a', 'Mèo vui cat'],
  ['1f638', 'Mèo cười cat'],
  ['1f639', 'Mèo cười vui cat'],
  ['1f63b', 'Mèo yêu cat love'],
  ['1f63c', 'Mèo tinh nghịch cat'],
  ['1f63d', 'Mèo hôn cat kiss'],
  ['1f640', 'Mèo bất ngờ cat'],
  ['1f63f', 'Mèo buồn cat'],
  ['1f44b', 'Vẫy tay chào hello bye'],
  ['1f44c', 'Ổn rồi okay'],
  ['1f44e', 'Không đồng ý'],
  ['1f64c', 'Hoan hô hooray'],
  ['1f91d', 'Bắt tay hợp tác'],
  ['1f525', 'Lửa nhiệt huyết fire'],
  ['1f496', 'Trái tim lấp lánh love'],
  ['1f494', 'Tan vỡ buồn heartbreak'],
]
export const CHAT_MEDIA = ITEMS.map(([id, label]) => ({ id, label }))
const normalizeSearch = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .toLowerCase()
export function searchChatMedia(query) {
  const terms = normalizeSearch(query.trim()).split(/\s+/)
  return CHAT_MEDIA.filter((item) =>
    terms.every((term) => normalizeSearch(item.label).includes(term)),
  )
}
export function chatMediaUrl(id, kind) {
  if (!ITEMS.some(([code]) => code === id) || !['sticker', 'gif'].includes(kind)) return null
  return `https://fonts.gstatic.com/s/e/notoemoji/latest/${id}/${kind === 'gif' ? '512.gif' : '512.png'}`
}
export function encodeChatMedia(id, kind) {
  if (!chatMediaUrl(id, kind)) throw new Error('Nội dung không hợp lệ')
  return JSON.stringify({ type: 'chat-media', version: 1, id, kind })
}
export function parseChatMedia(body) {
  try {
    const media = JSON.parse(body)
    const url =
      media?.type === 'chat-media' && media.version === 1 && chatMediaUrl(media.id, media.kind)
    return url ? { ...media, url, label: ITEMS.find(([id]) => id === media.id)[1] } : null
  } catch {
    return null
  }
}
