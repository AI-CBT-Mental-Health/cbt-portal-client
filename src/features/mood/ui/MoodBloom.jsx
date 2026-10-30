import { NEUTRAL_TONE } from '../domain/moods'

const PETALS = 6

/**
 * Bloom "State of Mind": các cánh hoa mở rộng và đổi màu theo mức tâm trạng.
 * Chỉ dùng `transform`/`opacity` để chạy trên compositor; khi kéo thanh trượt
 * bloom đi theo 1:1 vì không có delay nào chen vào giữa.
 *
 * @param {{ mood: { value: number, emoji: string, light: string, deep: string } | null }} props
 */
export function MoodBloom({ mood }) {
  const tone = mood ?? NEUTRAL_TONE
  const spread = mood ? 10 + mood.value * 7 : 14
  const scale = mood ? 0.82 + mood.value * 0.06 : 0.8

  return (
    <div
      aria-hidden="true"
      className="relative mx-auto flex h-52 w-52 items-center justify-center sm:h-60 sm:w-60"
    >
      <div
        className="absolute inset-4 rounded-full opacity-60 blur-2xl transition-colors duration-500"
        style={{ backgroundColor: tone.light }}
      />
      <div
        className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{ transform: `scale(${scale})` }}
      >
        {Array.from({ length: PETALS }, (_, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-1/2 h-24 w-24 -ml-12 -mt-12 rounded-full opacity-70 mix-blend-multiply transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-28 sm:w-28 sm:-ml-14 sm:-mt-14"
            style={{
              transform: `rotate(${(360 / PETALS) * i}deg) translateY(-${spread}px)`,
              backgroundImage: `radial-gradient(circle at 50% 30%, ${tone.light}, ${tone.deep})`,
            }}
          />
        ))}
      </div>
      <span
        className={`relative text-6xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-7xl ${
          mood ? 'scale-100' : 'scale-90 opacity-40 grayscale'
        }`}
      >
        {mood ? mood.emoji : '🙂'}
      </span>
    </div>
  )
}
